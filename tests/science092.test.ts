import { describe, it, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  runRuleset092,
  playOptions,
  validate,
  type CombatState,
  type Command,
  type RunBattleConfig,
} from '../src/core'
import { start092, advanceRun, blankProfile } from '../src/run'
import { steps092 } from '../src/run/unlock08'
import { blankStudy092 } from '../src/run/study08'
import { availability } from '../src/run/eligibility09'
import { relicEligible091 } from '../src/run/eligibility091'
import { addCard } from '../src/run/term'
import { passed09 } from '../src/core/exam09'
import { price09 } from '../src/core/lesson09'

import { row092, regular092 } from '../src/content/cards092'

function room(relics: string[], ids: string[] = [], options: Partial<RunBattleConfig> = {}) {
  const deck = [...ids, ...Array<string>(Math.max(0, 5 - ids.length)).fill('BA02')].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: 0 as const,
  }))
  return createRunBattle({
    ruleset: runRuleset092,
    period: 20,
    encounter: 'EXAM',
    seed: 31,
    hp: 80,
    openingEnergy: 3,
    subject: 'SC',
    relics,
    deck,
    cash091: 120,
    ...options,
  })
}
const basic = ['BA01', 'BA02', 'BA03', 'BA01', 'BA02']
const stack = (n = 14) => Array<string>(n).fill('BA02')
function hand(relics: string[], ids: string[], n = 5, options: Partial<RunBattleConfig> = {}) {
  const s = room(relics, ids, options)
  s.hand = s.runConfig!.deck.slice(0, n).map((c) => c.uid)
  s.draw = s.runConfig!.deck.slice(n).map((c) => c.uid)
  s.student.energy = 7
  return s
}
const load = (s: CombatState): CombatState => JSON.parse(JSON.stringify(s))
function act(s: CombatState, c: Command) {
  const prev = load(s)
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(JSON.stringify([s.turn, c, r.error]))
  expect(s).toEqual(prev)
  expect(applyCommand(prev, c)).toEqual(r)
  expect(validate(r.state, c)).toBeTruthy()
  return r.state
}
function play(s: CombatState, i: number) {
  const options = playOptions(s, 'u' + i)
  const c = options.find((c) => !validate(s, c))
  if (!c)
    throw Error(JSON.stringify([s.turn, i, s.hand, s.student.energy, options.map((c) => validate(s, c))]))
  return act(s, c)
}
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev })
const request = (s: CombatState, id: string, ...uids: string[]): Command => ({
  kind: 'RELIC_USE',
  id,
  uids,
  rev: s.rev,
})
const use = (s: CombatState, id: string, ...uids: string[]) => act(s, request(s, id, ...uids))

const hp = (s: CombatState) => s.enemies[0].hp
describe('과열과 냉각', () => {
  it.each(Object.values(row092).filter((c) => c.id.startsWith('SC')))(
    '$id 기본·강화, 소멸, 대상, 복원 및 입력 거절',
    (c) => {
      for (const upgrade of [0, 1] as const) {
        const s = hand([], [c.id, ...basic])
        s.student.heat = 3
        s.lesson09!.science092!.last = 3
        s.cards.u0.upgrade = upgrade
        const card = regular092(c.id, upgrade)
        expect(card.text).toEqual(upgrade ? c.upgradedEffect : c.effect)
        expect(card.target).toEqual(c.target)
        expect(price09(s, 'u0').paid).toBe(upgrade ? c.upgradeCost : c.cost)
        expect(validate(s, { kind: 'PLAY', uid: 'u0', rev: s.rev, target: 'unknown' })).toBeTruthy()
        const t = play(s, 0)
        expect(t.student.hp).toBe(80 - c.hpCost)
        expect(t.exhaust.includes('u0')).toBe(c.exhaust)
        expect(t.discard.includes('u0')).toBe(!c.exhaust)
      }
    },
  )
  it('직접 지불과 헌혈을 분리하고 과열로 사망하면 공격 전에 끝난다', () => {
    const s = hand(['B18', 'B12'], ['SC01', ...basic])
    s.student.energy = 1
    s.student.hp = 14
    expect(validate(s, request(s, 'B18', 'u0'))).toBeTruthy()
    s.student.hp = 15
    const r = play(use(s, 'B18', 'u0'), 0)
    expect(r.student.hp).toBe(1)
    expect(r.exam09!.facts.paidLife).toBe(4)
    expect(r.lesson09!.science092!.total).toBe(0)
    const t = end(use(r, 'B12'))
    expect(t.phase).toBe('LOST')
    expect(t.spent091).toBe(0)
  })
  it('단열은 열이 있을 때만 차감하며 과열은 방어·완화·회피를 우회한다', () => {
    const s = hand(['R02', 'R54'], ['SC15', ...stack()])
    s.student.block = 100
    const a = end(play(s, 0))
    expect(a.lesson09!.science092!.insulation).toBe(2)
    a.student.heat = 2
    a.student.block = 100
    const b = end(a)
    expect(b.student.heat).toBe(1)
    expect(b.lesson09!.science092).toMatchObject({ last: 0, insulation: 1 })
    b.student.heat = 5
    b.student.dodge = 1
    const r = end(b)
    expect(r.lesson09!.science092).toMatchObject({ last: 3, total: 3, insulation: 0, balance: 3 })
    expect(r.student.hp).toBe(77)
    expect(r.student.block).toBe(5)
    expect(r.exam09?.pending?.ok).toBe(true)
  })
  it('잔열 5를 남겨 17×2와 24, 잔열 0에서 마무리', () => {
    const s = hand([], ['SC09', 'SC10', ...basic.slice(0, 3)])
    s.student.heat = 5
    const a = end(s)
    expect(a.student.lastLoss).not.toBe(15)
    expect(a.student.heat).toBe(4)
    const r = play(play(a, 0), 1)
    expect(hp(a) - hp(r)).toBe(58)
    expect(r.student.heat).toBe(0)
    expect(r.lesson09!.science092!.last).toBe(5)
  })
  it('R10 첫 본문 이후에만 발열, 자연 냉각은 시험과 소비 유물에서 제외', () => {
    const a = play(hand(['R10', 'R03', 'R11', 'R62'], ['SC08', ...basic]), 0)
    expect(hp(a)).toBe(138)
    expect(a.student.heat).toBe(1)
    const t = end(a)
    expect(t.student.heat).toBe(0)
    expect(t.gifts091!.counts).toEqual({ R10: 1 })
    expect(passed09(t.exam09!)).toBe(false)
  })
  it('R12 누적 손실을 한 번 가산하고 샤워기는 가용 과열 잔액에서만 회복', () => {
    const s = hand(['R12'], ['SC20', 'SC01', ...basic.slice(0, 3)], 5, { major: 'SC', majorRelic: 'SP_SC' })
    s.student.hp = 50
    s.student.heat = 5
    s.lesson09!.science092!.total = 6
    s.lesson09!.science092!.balance = 3
    const a = play(s, 0)
    expect(hp(a)).toBe(160 - 70 - 18)
    expect(a.student.hp).toBe(48)
    expect(a.lesson09!.science092).toMatchObject({ total: 6, balance: 0 })
    expect(a.gifts091!.counts).toMatchObject({ R12: 1, SP_SC: 1 })
    expect(hp(play(a, 1))).toBe(hp(a) - 42)
  })
  it('산소 공급 뒤 빅뱅 단일 대상 126, 열 2 소모와 자연 냉각 분리', () => {
    const s = hand([], ['SC16', 'SC12', ...basic])
    s.student.heat = 1
    const a = play(play(s, 0), 1)
    expect(hp(a)).toBe(34)
    expect(passed09(a.exam09!)).toBe(true)
    const b = play(play(hand(['R03', 'R11', 'R62'], ['SC05', 'SC10', ...basic]), 0), 1)
    expect(hp(b)).toBe(138)
    expect(b.enemies[0].poison).toBe(2)
    expect(b.gifts091!.counts).toMatchObject({ R03: 1, R11: 1, R62: 1 })
  })
  it('세 첫 선택 쌍을 한 과목으로 해결하고 손난로만으로 통과하지 못한다', () => {
    for (const [id, pair, amount] of [
      ['SC04', 'SC02', 22],
      ['SC05', 'SC10', 16],
      ['SC11', 'SC14', 25],
    ] as const) {
      let s = play(hand([], [id, pair, 'BA01', 'BA02', 'BA03']), 0)
      if (id === 'SC11') {
        s = end(s)
        expect(s.student.heat).toBe(2)
      }
      s = play(s, 1)
      if (id === 'SC11') s = play(s, 2)
      expect(hp(s)).toBe(160 - amount)
      expect(passed09(s.exam09!)).toBe(true)
    }
  })
  it('과열 1과 2의 합은 오답, 20×3 독립 판정', () => {
    let s = hand([], basic)
    for (const n of [1, 2, 0]) {
      s.student.heat = n
      s.student.block = 30
      s = end(s)
    }
    expect(s.exam09!.pending?.hits).toEqual([20, 20, 20])
    expect(s.exam09!.facts.overheated).toBe(2)
    const result = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
    expect(result.events.filter((e) => e.type === 'DAMAGE' && e.target === 'student')).toHaveLength(3)
  })
})

function lesson(...ids: string[]) {
  const s = start092(123, 'heat092', {
    ...blankProfile('heat092'),
    study: { ...blankStudy092(), owned: steps092.map((n) => n.id) },
  })
  s.enrolled = ['SC']
  for (const id of ids) addCard(s, id, 'reward')
  return s
}
it('발열 카드가 없으면 재실험이나 손난로만으로 선결제하지 못한다', () => {
  const cold = lesson('SC06', 'SC02')
  cold.relics.push('R10')
  expect(availability(cold, cold.deck).d.capacity).toBe(0)
  const slow = lesson('SC04', 'SC10')
  const { ready, d } = availability(slow, slow.deck)
  expect(d.capacity).toBe(1)
  expect(ready('SC02')).toBe(true)
  expect(ready('SC07')).toBe(false)
  expect(ready('SC12')).toBe(false)
  expect(relicEligible091(slow, 'R10')).toBe(true)
  const hot = lesson('SC11')
  expect(availability(hot, hot.deck).ready('SC12')).toBe(true)
  const flash = lesson('SC16', 'SC03')
  expect(availability(flash, flash.deck).d.capacity).toBe(4)
})
it('과열 패배를 가상의 적 타격 없이 등반 결과로 기록한다', () => {
  const s = lesson('SC04')
  const b = room([], basic)
  b.student.hp = 2
  b.student.heat = 3
  s.hp = 2
  s.phase = 'BATTLE'
  s.battle = b
  const result = advanceRun(s, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: b.rev } })
  expect(result.ok).toBe(true)
  expect(result.state).toMatchObject({ phase: 'RESULT', hp: 0, result: { won: false, source: 'overheat' } })
  expect(result.events.some((e) => e.type === 'ENEMY_ACTED')).toBe(false)
  expect(result.events.filter((e) => e.type === 'RESOURCE_CHANGED' && e.source === 'overheat')).toHaveLength(
    1,
  )
})
it('발열 반응은 첫 타에만, 산소 공급은 광역의 각 대상 첫 타에 적용한다', () => {
  const s = hand([], ['SC05', 'SC16', 'SC13', ...basic])
  s.enemies.push({ ...load(s).enemies[0], instanceId: 'second' })
  const result = play(play(play(s, 0), 1), 2)
  expect(result.enemies.map((e) => 160 - e.hp)).toEqual([27, 21])
  expect(result.student.heat).toBe(5)
})
