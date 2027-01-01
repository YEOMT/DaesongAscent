import { describe, expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  validate,
  type CombatState,
  type Command,
  type RunBattleConfig,
} from '../src/core'
import { price09, face09 } from '../src/core/lesson09'
import { passed09 } from '../src/core/exam09'
import { row092 } from '../src/content/cards092'
import { projectPlay } from '../src/core/engine'

function hand(
  ids: string[],
  draw: string[] = ['BA01', 'BA02', 'BA03', 'BA02', 'BA01', 'BA02', 'BA03', 'BA01', 'BA02'],
  relics: string[] = [],
  upgrade: 0 | 1 = 0,
  extra: Partial<RunBattleConfig> = {},
) {
  const deck = [...ids, ...draw].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: i === 0 ? upgrade : (0 as const),
  }))
  const s = createRunBattle({
    ruleset: 'run-0.9.2',
    period: 20,
    encounter: 'EXAM',
    seed: 31,
    hp: 80,
    openingEnergy: 3,
    subject: 'SO',
    enrolled: ['KO', 'TE', 'SO'],
    relics,
    deck,
    cash091: 120,
    ...extra,
  })
  s.hand = deck.slice(0, ids.length).map((c) => c.uid)
  s.draw = deck.slice(ids.length).map((c) => c.uid)
  s.student.energy = 7
  return s
}
function act(s: CombatState, c: Command) {
  const original = JSON.stringify(s)
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(JSON.stringify([c, r.error, s.lesson09!.pending]))
  expect(JSON.stringify(s)).toBe(original)
  expect(applyCommand(JSON.parse(original), c)).toEqual(r)
  expect(validate(r.state, c)).toBeTruthy()
  const t = r.state
  const owned = [...t.hand, ...t.draw, ...t.discard, ...t.exhaust, ...t.resolving]
  expect(new Set(owned).size).toBe(owned.length)
  expect(owned.length).toBe(Object.keys(t.cards).length)
  return t
}
const cmd = (s: CombatState, i: number) => playOptions(s, 'u' + i)[0]
const play = (s: CombatState, i: number) => act(s, cmd(s, i))
const trade = (s: CombatState) => act(s, { kind: 'TRADE092', rev: s.rev })
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev })
const choose = (s: CombatState, ...uids: string[]) => act(s, { kind: 'DISCARD', rev: s.rev, uids })
function complete(s: CombatState) {
  for (let i = 0; i < 7 && s.lesson09?.pending; i++) {
    const p = s.lesson09.pending
    s = choose(s, ...p.candidates.slice(0, p.max))
  }
  expect(s.lesson09!.pending).toBeUndefined()
  return s
}
const cost = (s: CombatState, i: number) => price09(s, 'u' + i).paid
const society = (s: CombatState) => s.lesson09!.society092!
const hp = (s: CombatState) => s.enemies[0].hp
describe('학급회의 · 사회 20장', () => {
  for (const id of Object.keys(row092).filter((x) => x.startsWith('SO')))
    it(id + ' 기본·강화·검증·선택 취소와 복구', () => {
      for (const up of [0, 1] as const) {
        const s = hand([id, 'BA01', 'KO01', 'BA02', 'BA03', 'BA02'], undefined, [], up)
        if (id === 'SO04') s.dawn!.trade = 1
        if (id === 'SO11') s.discard.push(s.draw.shift()!)
        if (id === 'SO18') society(s).vote = { winner: 'attack', loser: 'block', attack: 3, block: 1 }
        const row = row092[id],
          p = cmd(s, 0)
        expect(face09(s, 'u0')).toMatchObject({
          cost: up ? row.upgradeCost : row.cost,
          text: up ? row.upgradedEffect : row.effect,
          kind: 'SKILL',
        })
        expect(validate(s, { ...p, target: s.enemies[0].instanceId })).toBeTruthy()
        if (cost(s, 0) > 0) expect(validate({ ...s, student: { ...s.student, energy: 0 } }, p)).toBe('ENERGY')
        const before = JSON.stringify(s)
        expect(projectPlay(s, p).ok).toBeTruthy()
        expect(JSON.stringify(s)).toBe(before)
        let r = play(s, 0)
        if (r.lesson09!.pending) {
          expect(validate(r, { kind: 'DISCARD', rev: r.rev, uids: ['absent'] })).toBeTruthy()
          const cancel = choose(r)
          expect(cancel).toEqual({ ...s, rev: s.rev + 2 })
          r = complete(r)
        }
        expect(r.played).toEqual(['u0'])
        expect(r.exhaust.includes('u0')).toEqual(row.exhaust)
        expect(r.student.energy).toBe(id === 'SO12' ? 7 : 7 - cost(s, 0))
      }
    })
  it('학급 장터는 실물별, 옛날 동전은 한 번만. 장날에 종류별 무료와 1장 환급', () => {
    const s = hand(
      ['SO01', 'BA03', 'SO01', 'BA03', 'BA01', 'BA01', 'BA02', 'BA03'],
      undefined,
      ['R46', 'R70'],
      0,
      { major: 'SO', majorRelic: 'SP_SO' },
    )
    const a = choose(play(s, 0), 'u1')
    expect(a.dawn!.trade).toBe(2)
    expect(a.student.block).toBe(0)
    const b = choose(play(a, 2), 'u3')
    expect(b.dawn!.trade).toBe(3)
    const m = choose(trade(b), 'market')
    expect(m.dawn!.trade).toBe(3)
    const x = choose(m, 'u4')
    expect(validate(x, { kind: 'DISCARD', rev: x.rev, uids: ['u5'] })).toBeTruthy()
    const y = choose(choose(x, 'u6'), 'u7')
    expect(y.dawn!.trade).toBe(0)
    expect([4, 5, 6, 7].map((i) => cost(y, i))).toEqual([0, 2, 0, 0])
    const z = play(play(y, 4), 6)
    expect(passed09(z.exam09!)).toBe(true)
    expect(z.gifts091!.counts.R70).toBeUndefined()
    expect(end(z).dawn!.trade).toBe(1)
  })
  it('칩을 같은 기본기에만 두 번 할인하면 실지불만 R70과 시험에 기록한다', () => {
    const s = hand(['BA01', 'BA02'], undefined, ['R70'])
    s.dawn!.trade = 3
    const t = choose(trade(choose(trade(s), 'u0')), 'u0')
    expect(cost(t, 0)).toBe(0)
    expect(trade(t).lesson09!.pending!.candidates).not.toContain('u0')
    const b = play(t, 0)
    expect(b.dawn!.trade).toBe(2)
    expect(b.exam09!.facts.socialBasic).toBe(1)
    expect(passed09(play(b, 1).exam09!)).toBe(true)
  })
  it('환승과 세계 일주 겹침 · 첫 실물 후 뽑기와 할인, 같은 턴 완주 뒤 여권 1장', () => {
    const s = hand(['SO02', 'SO14', 'BA01', 'KO01', 'BA01'], undefined, ['R47'])
    const t = play(play(s, 0), 1)
    expect(society(t).routes.map((x) => [x.a, x.b])).toEqual([
      ['u2', 'u4'],
      ['u2', 'u4'],
    ])
    const u = play(t, 3)
    const a = play(u, 2)
    expect(a.hand.length).toBe(u.hand.length)
    expect(cost(a, 4)).toBe(0)
    expect(a.gifts091!.counts.R47).toBeUndefined()
    const b = play(a, 4)
    expect(b.gifts091!.counts.R47).toBe(1)
    expect(passed09(b.exam09!)).toBe(true)
    const n = end(b)
    expect(society(n).routes).toHaveLength(1)
    expect(society(n).routes[0]).toMatchObject({ a: n.hand[0], b: n.hand.at(-1) })
  })
  it('재배치·비사용 이탈이 양끝을 재지정하지 않는다', () => {
    const s = hand(['SO02', 'BA01', 'SO01', 'BA03', 'BA02'], undefined, ['R47'])
    const a = play(s, 0)
    expect(society(a).routes[0].b).toBe('u4')
    const b = choose(play(a, 2), 'u4')
    expect(society(b).routes).toHaveLength(0)
    expect(cost(play(b, 1), 3)).toBe(1)
  })
  it('대륙 횡단은 사이 세 장을 고정하고 다음 기본기 한 장에만 9 가산', () => {
    const s = hand(['SO09', 'BA01', 'SO03', 'BA03', 'KO01', 'BA02'])
    const r = play(play(s, 0), 1)
    expect(hp(s) - hp(r)).toBe(16)
    expect(play(r, 5).student.block).toBe(8)
  })
  it('반장 완장으로 2대2 동률 후 방어 선택·가산, 정권 교체로 양쪽 공격 무료', () => {
    const s = hand(['SO03', 'BA01', 'BA03', 'BA02', 'SO18'], undefined, ['R77'])
    const p = choose(play(s, 0), 'block')
    expect(p.lesson09!.pending?.plan092?.tally).toEqual({ attack: 2, block: 2 })
    expect(society(choose(p)).vote).toBeUndefined()
    const r = choose(p, 'block')
    expect(r.gifts091!.counts.R77).toBe(1)
    const v = play(r, 3)
    expect(v.student.block).toBe(13)
    const x = choose(play(v, 4), 'u1', 'u2')
    expect([cost(x, 1), cost(x, 2)]).toEqual([0, 0])
    expect(passed09(play(x, 1).exam09!)).toBe(true)
  })
  it('국민투표 첫 기본기도 한 표, 물물 교환과 한 번씩만 반복, 실물은 한 장', () => {
    const s = hand(['SO20', 'SO04', 'BA01', 'BA02'])
    s.dawn!.trade = 1
    const a = choose(play(play(s, 0), 1), 'echo')
    const t = play(a, 2)
    expect(t.lesson09!.pending?.plan092?.step).toBe('tie')
    const r = choose(t, 'attack')
    expect(hp(s) - hp(r)).toBe(21)
    expect(r.exam09!.facts.realBasics).toBe(1)
    expect(r.exam09!.facts.socialBasic).toBe(1)
    expect(r.played).toHaveLength(3)
    expect(passed09(r.exam09!)).toBe(false)
  })
  it('사회→기술 환급. 비교 우위 뒤 고무줄 동력차로 교역권을 받고 물물 교환', () => {
    const s = hand(['SO15', 'BA02', 'TE02', 'SO04'], undefined, ['R70'])
    const a = choose(play(s, 0), 'u1')
    expect(choose(a).student.energy).toBe(7)
    const b = choose(a, 'u2')
    expect(cost(b, 2)).toBe(0)
    const x = play(b, 2)
    expect(x.dawn!.trade).toBe(1)
    const y = choose(play(x, 3), 'draw')
    expect(y.dawn!.trade).toBe(0)
    expect(y.hand).toHaveLength(2)
  })
  it('보이지 않는 손은 첫 자발적 버림 하나만 반환한다', () => {
    const s = hand(['SO19', 'SO01', 'BA02', 'SO01', 'BA03'])
    const t = choose(play(play(s, 0), 1), 'u2')
    expect(society(t).waiting).toBe('u2')
    const x = choose(play(t, 3), 'u4')
    expect(x.discard).toContain('u4')
    const y = end(x)
    expect(y.hand[0]).toBe('u2')
    expect(cost(y, 2)).toBe(0)
  })
  it('인플레이션은 다음 내 턴에만, 강화는 첫 장 면제', () => {
    const s = hand(['SO12', 'SO12'], undefined, [], 1)
    const x = end(play(play(s, 0), 1))
    expect(cost(x, 2)).toBe(3)
    expect(cost(play(x, 2), 3)).toBe(4)
  })
  it('규모의 경제는 같은 원본 이름마다 1 할인하고 중복 설치를 거절한다', () => {
    const a = play(hand(['SO08', 'SO08', 'BA01', 'BA01', 'BA01']), 0)
    expect(validate(a, cmd(a, 1))).toBe('CONDITION')
    const b = play(a, 2)
    expect(cost(b, 3)).toBe(1)
    expect(cost(play(b, 3), 4)).toBe(1)
  })
})

describe('한 과목 시험 · 3턴 제출과 독립 타격', () => {
  it.each(['SO01', 'SO02', 'SO03'])('%s → 첫 짝만으로 3턴 제출을 통과한다', (starter) => {
    const ids = [starter, row092[starter].pair, 'BA01', 'BA02', 'BA03']
    const s = hand(ids, undefined, [], 0, { enrolled: ['SO'] })
    s.student.energy = 3
    let a = s
    if (starter === 'SO01') {
      a = choose(play(a, 0), 'u3')
      a = choose(play(a, 1), 'echo')
    } else if (starter === 'SO02') {
      a = choose(choose(play(a, 1), 'u5'), 'left')
      a = play(a, 0)
    } else {
      a = choose(choose(play(a, 1), 'u3'), 'u5')
      a = play(a, 0)
    }
    const b = play(play(a, starter === 'SO02' ? 5 : 2), 4)
    expect(b.exam09!.facts.realBasics).toBe(2)
    expect(passed09(b.exam09!)).toBe(true)
    const graded = end(end(end(b)))
    expect(graded.exam09!.pending).toMatchObject({ ok: true, hits: [6] })
  })
  it('버리기·교역권 획득·일반 드로우는 시험 사회 적용이 아니다', () => {
    const s = hand(['SO01', 'BA01', 'BA02', 'BA03', 'SO04'], undefined, [], 0, { enrolled: ['SO'] })
    const wrong = play(play(choose(play(choose(play(s, 0), 'u2'), 4), 'draw'), 1), 3)
    expect(wrong.exam09!.facts.realBasics).toBe(2)
    expect(wrong.exam09!.facts.socialBasic).toBeUndefined()
    expect(passed09(wrong.exam09!)).toBe(false)
  })
  it('투표만 하고 이긴 편을 쓰지 않으면 다음 턴 20씩 세 타', () => {
    const s = hand(['SO03', 'BA01', 'BA01', 'BA02', 'BA02', 'BA03'], undefined, [], 0, { enrolled: ['SO'] })
    const wrong = play(play(play(s, 0), 3), 4)
    const graded = end(end(end(wrong)))
    expect(graded.exam09!.pending).toMatchObject({ ok: false, hits: [20, 20, 20] })
    const result = applyCommand(graded, { kind: 'END_TURN', rev: graded.rev })
    expect(result.ok).toBe(true)
    expect(
      result.events
        .filter((e) => e.type === 'DAMAGE' && e.target === 'student')
        .map((e) => e.type === 'DAMAGE' && e.raw),
    ).toEqual([20, 20, 20])
  })
})
describe('교역권, 투표, 교과·선물 간 경계', () => {
  it('과반수 찬성 · 반장 완장은 표만 늘린다. 현재 실물 한도까지 고르고 이후 뽑은 펜에는 이월하지 않는다', () => {
    const s = hand(['SO17', 'BA01', 'BA01', 'SO16'], ['BA01'], ['R77'])
    const arm = play(s, 0)
    expect(arm.lesson09!.pending!.candidates).toEqual(['attack', 'pass'])
    const p = choose(arm, 'attack')
    expect(p.lesson09!.pending).toMatchObject({
      candidates: ['u1', 'u2'],
      min: 1,
      max: 2,
      plan092: { tally: { attack: 3, block: 0 } },
    })
    expect(validate(p, { kind: 'DISCARD', rev: p.rev, uids: ['u1', 'u2', 'u4'] })).toBeTruthy()
    expect(validate(p, { kind: 'DISCARD', rev: p.rev, uids: ['u1', 'u1'] })).toBeTruthy()
    const partial = choose(p, 'u1')
    expect([cost(partial, 1), cost(partial, 2)]).toEqual([1, 2])
    const after = play(choose(p, 'u1', 'u2'), 3)
    expect(after.hand).toEqual(['u1', 'u2', 'u4'])
    expect([1, 2, 4].map((i) => cost(after, i))).toEqual([1, 1, 2])
  })
  it('수도권 집중은 두 그룹 순서를 유지하며 중앙 동률을 직접 고른다', () => {
    const s = hand(['SO13', 'KO01', 'BA02', 'TE02', 'KO04'])
    const p = choose(play(s, 0), 'right')
    expect(p.lesson09!.pending!.candidates).toEqual(['u3', 'u4'])
    const after = choose(p, 'u3')
    expect(after.hand).toEqual(['u1', 'u3', 'u4', 'u2'])
    expect(cost(after, 3)).toBe(cost(s, 3) - 1)
    expect(cost(after, 4)).toBe(cost(s, 4))
    expect(after.draw).toEqual(s.draw)
    expect(after.discard).toEqual(['u0'])
  })
  it('여론 조사는 서로 다른 실물만 무작위로 찾고 9장 상한을 지킨다', () => {
    const s = hand(['SO16', 'BA01', 'BA02'], ['KO03', 'BA02', 'BA02', 'BA03'])
    const after = play(s, 0)
    expect(after.hand).toHaveLength(4)
    expect(after.hand).not.toContain('u3')
    expect(after.draw).toContain('u3')
    expect(after.draw).toHaveLength(2)
    const full = hand(['SO16', ...Array<string>(8).fill('BA01')], ['BA02', 'BA02'])
    const a = play(full, 0)
    expect(a.hand).toHaveLength(9)
    expect(a.draw).toHaveLength(1)
  })
  it('기회비용은 뽑을 수 있는 타 교과 원본을 우선하고 없으면 기본기를 최대 두 장 가져온다', () => {
    const s = hand(['SO07', 'BA02', 'BA03'], ['SO07', 'BA01', 'TE02', 'BA03'])
    const p = choose(play(s, 0), 'u1')
    expect(p.lesson09!.pending!.candidates).toEqual(['u5'])
    expect(choose(p, 'u5').hand).toEqual(['u2', 'u5'])
    const a = hand(['SO07', 'BA02', 'BA03'], ['SO07', 'BA01', 'SO02', 'BA03'])
    expect(choose(choose(play(a, 0), 'u1'), 'u4', 'u6').hand).toEqual(['u2', 'u4', 'u6'])
  })
  it('교역권 3을 한 장씩 나누어 써도 주력 유물은 반환하지 않는다', () => {
    const s = hand(['BA01', 'BA02'], undefined, [], 0, { major: 'SO', majorRelic: 'SP_SO' })
    s.dawn!.trade = 3
    const a = choose(trade(choose(trade(choose(trade(s), 'u0')), 'u0')), 'u1')
    expect(a.dawn!.trade).toBe(0)
    expect(end(a).dawn!.trade).toBe(0)
  })
  it('옛날 동전은 첫 획득이 3이어도 횟수 소진, 교역권이 가득 차면 경매 불가', () => {
    const s = hand(['SO10', 'SO10', 'BA01', 'BA02', 'BA03'], undefined, ['R46'], 1)
    const a = choose(play(s, 0), 'u2')
    expect(a.dawn!.trade).toBe(3)
    expect(a.gifts091!.counts.R46).toBe(1)
    expect(validate(a, cmd(a, 1))).toBe('CONDITION')
  })
  it('반장 완장 넘김은 전투 중 한 번, 0표 쪽은 추가 불가', () => {
    const s = hand(['SO03', 'SO17', 'BA01', 'BA01'], undefined, ['R77'])
    const a = play(s, 0)
    expect(a.lesson09!.pending!.candidates).toEqual(['attack', 'pass'])
    const b = choose(a, 'pass')
    expect(b.gifts091!.counts.R77).toBe(1)
    expect(play(b, 1).lesson09!.pending!.plan092!.step).toBe('majority')
  })
  it('승자 쪽 재발동이 오기 전엔 첫 기본기를 반복하지 않는다', () => {
    const s = hand(['SO20', 'BA01', 'BA02', 'BA03'])
    const a = play(play(s, 0), 2)
    expect(a.student.block).toBe(8)
    expect(hp(s) - hp(play(a, 1))).toBe(14)
  })
  it('B16 이후 물물 교환은 뽑기만 잠기고 교통의 발달에 의한 회수는 유지', () => {
    const s = hand(['SO04', 'BA01', 'BA02', 'SO11'], undefined, ['B16'])
    s.student.energy = 4
    s.dawn!.trade = 1
    const a = act(s, { kind: 'RELIC_USE', id: 'B16', rev: s.rev, uids: ['u1'] })
    expect(play(a, 0).lesson09!.pending?.candidates).toEqual(['echo'])
    const b = choose(play(a, 3), 'u1')
    expect(cost(b, 1)).toBe(0)
  })
  it('B09·23의 사용 금지는 장날 무료보다 우선한다', () => {
    for (const gift of ['B23', 'B09']) {
      const s = hand(['BA01', 'BA03', 'BA02', 'BA01'], undefined, [gift])
      s.dawn!.trade = 3
      const r = complete(trade(s))
      const x = gift === 'B23' ? r : play(r, 3)
      expect(cost(x, 0)).toBe(0)
      expect(validate(x, cmd(x, 0))).toBe('CONDITION')
    }
  })
  it('국어→사회 버리기와 기본기 보관, 21층 이후 A→B→A', () => {
    const s = hand(['KO03', 'SO01', 'BA01', 'BA02', 'KO04', 'BA03'], undefined, ['R48'], 0, {
      period: 40,
      enrolled: ['KO', 'SO'],
    })
    const a = choose(play(s, 0), 'u2')
    const b = choose(play(a, 1), 'u3')
    const c = play(b, 4)
    expect(c.gifts091!.counts.R48).toBe(1)
  })
})
