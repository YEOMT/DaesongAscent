import { describe, expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  validate,
  runRuleset09,
  type Command,
  type CombatState,
  type Subject07,
} from '../src/core'
import { price09 } from '../src/core/lesson09'

const uid = (i: number) => 'v' + i

// Only v0 varies within a pair. Every choice, draw and enemy action after
// the opening fixture is an engine transition, including the third submission.
function opening(subject: Subject07, ids: string[], hp = 80, group = false) {
  const s = createRunBattle({
    ruleset: runRuleset09,
    seed: 9003,
    period: group ? 25 : 20,
    subject,
    hp,
    openingEnergy: 3,
    encounter: group ? 'BROADCAST' : 'EXAM',
    deck: ids.map((id, i) => ({ id, uid: uid(i), upgrade: 0 })),
  })
  s.hand = ids.slice(0, 5).map((_, i) => uid(i))
  s.draw = ids.slice(5).map((_, i) => uid(i + 5))
  return s
}

function measure(initial: CombatState, turns: number[][], follow = false, reserve = 0) {
  let s = initial
  let incoming = 0,
    self = 0,
    plays = 0,
    spent = 0
  const raw: number[] = []
  const send = (command: Command) => {
    const r = applyCommand(s, command)
    if (!r.ok) throw Error(JSON.stringify(command) + ' ' + r.error)
    if (command.kind === 'PLAY') {
      plays++
      spent += s.student.energy - r.state.student.energy
    }
    for (const e of r.events) {
      if (e.type === 'DAMAGE') {
        if (e.target === 'student') incoming += e.damage
        else raw.push(e.raw)
      }
      if (e.type === 'RESOURCE_CHANGED' && e.resource === 'hp' && e.target === 'student')
        self += Math.max(0, Number(e.before) - Number(e.after))
    }
    s = r.state
  }
  const play = (u: string) => {
    const option = playOptions(s, u).find((c) => !validate(s, c))
    if (!option) throw Error('T' + s.turn + ' ' + s.cards[u].id + ' ' + u)
    send(option)
    if (s.lesson09?.pending?.kind === 'KO14') {
      const uids = s.hand.filter((x) => s.cards[x].id === 'BA03').concat('v1')
      send({ kind: 'DISCARD', rev: s.rev, uids })
    }
  }
  for (let i = 0; i < 3 && s.phase === 'PLAYER'; i++) {
    for (const card of turns[i] ?? []) play(uid(card))
    if (follow) {
      // Spend free basics before the zero-cost hand rotation, then prefer
      // the least expensive legal play. The support slot is never redrawn.
      while (s.phase === 'PLAYER') {
        const [u] = s.hand
          .filter((x) => x !== 'v0' && playOptions(s, x).some((c) => !validate(s, c)))
          .sort(
            (x, y) =>
              price09(s, x).paid - price09(s, y).paid ||
              Number(s.cards[x].id === 'KO11') - Number(s.cards[y].id === 'KO11'),
          )
        if (!u || (i === 0 && s.student.energy - price09(s, u).paid < reserve)) break
        play(u)
      }
    }
    if (s.phase === 'PLAYER') send({ kind: 'END_TURN', rev: s.rev })
  }
  return {
    left: s.enemies.map((e) => e.hp),
    kills: s.enemies.filter((e) => !e.hp).length,
    incoming,
    self,
    student: s.student.hp,
    plays,
    spent,
    heat: s.student.heat,
    exhausted: s.exhaust.includes('v0'),
    raw,
    turn: s.turn,
  }
}

describe('Rev C · 무강화 보상 한 칸을 바꾼 뒤 세 턴', () => {
  const science = (id: string, hp = 80, group = false) =>
    opening('SC', [id, 'BA03', 'BA01', 'SC03', 'SC04'], hp, group)
  it.each([
    ['SC04', 1, 3, 9, 'SC11', [0], 8, 0],
    ['SC08', 2, 4, 22, 'BA01', [0], 7, 0],
    ['SC01', 3, 6, 42, 'BA01', [0, 1], 11, 0],
    ['SC12', 4, 10, 84, 'BA01', [0, 2], 14, 3],
  ] as const)(
    '%s · 같은 예산에서 공격과 체력 지불을 분리한다',
    (id, cost, hp, damage, ref, controls, baseline, heat) => {
      const prep = heat ? [3, 4] : []
      const held = measure(science(id), [prep])
      const candidate = measure(science(id), [prep, [0]])
      const control = measure(science(ref), [prep, [...controls]])
      expect(held.left[0] - candidate.left[0]).toBe(damage)
      expect(held.left[0] - control.left[0]).toBe(baseline)
      expect(candidate.spent - held.spent).toBe(cost)
      expect(control.spent).toBe(candidate.spent)
      expect(candidate.self - held.self).toBe(hp)
      expect(candidate).toMatchObject({ incoming: 24, kills: 0, turn: 4, exhausted: id === 'SC12' })
      expect(control).toMatchObject({ incoming: 24, kills: 0, turn: 4 })
    },
  )
  it('열이 남은 드라이아이스는 16, 준비한 빅뱅은 여러 적에게 각각 52다', () => {
    expect(measure(science('SC08'), [[4], [0]]).raw).toEqual([9, 16])
    const group = measure(science('SC12', 80, true), [[3, 4], [0]])
    expect(group).toMatchObject({ left: [0, 0], incoming: 5, self: 15, spent: 5, turn: 2, exhausted: true })
    expect(group.raw.slice(1)).toEqual([52, 52])
    expect(group.kills).toBe(2)
  })
  it.each([
    ['SC01', 16, [], 'HP_COST'],
    ['SC12', 25, [3, 4], 'HP_COST'],
    ['SC12', 80, [], 'CONDITION'],
  ] as const)('%s · 체력과 열의 경계에서 거절해도 비용과 실물을 보존한다', (id, hp, prep, reason) => {
    let s = science(id, hp)
    for (const n of prep) {
      const cmd = playOptions(s, uid(n))[0]
      const r = applyCommand(s, cmd)
      if (!r.ok) throw Error(r.error)
      s = r.state
    }
    s = applyCommand(s, { kind: 'END_TURN', rev: s.rev }).state
    const before = structuredClone(s)
    const r = applyCommand(s, playOptions(s, 'v0')[0])
    expect(r).toMatchObject({ ok: false, error: reason, state: before, events: [] })
  })
  it.each([
    ['EN04', 0, [], [0], 12, 7],
    ['EN04', 1, [], [0], 4, 7],
    ['EN07', 0, [], [0], 9, 7],
    ['EN02', 1, [1], [0], 8, 7],
    ['EN20', 1, [], [0, 2], 16, 8],
  ] as const)(
    '%s · 적의 타수와 사전 방어에 따른 실제 손실 감소량',
    (id, turn, prep, controls, saved, normal) => {
      const battle = (slot: string) => opening('EN', [slot, 'BA02', 'BA03', 'BA01', 'BA01'])
      const run = (slot: string, cards: readonly number[]) =>
        measure(battle(slot), turn ? [[], [...prep, ...cards]] : [[...prep, ...cards]])
      const held = run(id, [])
      const candidate = run(id, [0])
      const control = run(id === 'EN20' ? 'BA02' : 'EN09', controls)
      expect(candidate.student - held.student).toBe(saved)
      expect(control.student - held.student).toBe(normal)
      expect(candidate.spent).toBe(control.spent)
      expect(candidate).toMatchObject({ self: 0, kills: 0, turn: 4, left: [id === 'EN20' ? 128 : 160] })
    },
  )
  it('국어 지원 · 실제로 사용한 후속 카드만 세고 할인 선택은 추가 행동으로 세지 않는다', () => {
    const run = (id: string, held = false, reserve = 0) =>
      measure(
        opening('KO', [id, 'BA02', 'BA02', 'BA02', 'BA02', 'KO11', ...Array<string>(18).fill('BA03')]),
        held ? [] : [[0]],
        true,
        reserve,
      )
    const control = run('KO02', true)
    const outcomes = ['KO02', 'KO10', 'KO12', 'KO14'].map((id) => run(id))
    const equal = ['KO02', 'KO10', 'KO12', 'KO14'].map((id) => run(id, false, 1))
    expect(equal.map((r) => r.spent)).toEqual([12, 12, 12, 12])
    expect(equal.map((r) => r.plays - 1 - control.plays)).toEqual([1, 1, 1, 3])
    expect(outcomes.map((r) => r.left[0])).toEqual([100, 100, 94, 88])
    expect(outcomes.map((r) => r.incoming)).toEqual([24, 28, 28, 20])
    expect(outcomes.map((r) => r.spent)).toEqual([12, 12, 13, 13])
    expect(control.plays).toBe(11)
    expect(outcomes.map((r) => r.plays - 1 - control.plays)).toEqual([1, 1, 2, 4])
    expect(outcomes.map((r) => r.exhausted)).toEqual([false, true, true, true])
    expect(outcomes.map((r) => r.kills)).toEqual([0, 0, 0, 0])
  })
})
