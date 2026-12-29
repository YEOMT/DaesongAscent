import { describe, it, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  runRuleset091,
  playOptions,
  validate,
  type CombatState,
  type Command,
  type RunBattleConfig,
} from '../src/core'
import { projectPlay } from '../src/core/engine'
import { price09 } from '../src/core/lesson09'
import { giftOptions091 } from '../src/core/gifts091'
import { row09, efficiency09 } from '../src/content/cards09'

function room(relics: string[], ids: string[] = [], options: Partial<RunBattleConfig> = {}) {
  const deck = [...ids, ...Array<string>(Math.max(0, 5 - ids.length)).fill('BA02')].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: 0 as const,
  }))
  return createRunBattle({
    ruleset: runRuleset091,
    period: 20,
    encounter: 'EXAM',
    seed: 31,
    hp: 80,
    openingEnergy: 3,
    subject: 'KO',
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
const cost = (s: CombatState, i: number) => price09(s, 'u' + i).paid
const hp = (s: CombatState) => s.enemies[0].hp
describe('시험 선물 · 실제 판정, 재접속과 상한', () => {
  it.each([
    ['B01', 4, 6, 6],
    ['B02', 6, 5, 4],
    ['B03', 3, 7, 7],
    ['B04', 5, 4, 7],
  ] as const)('%s 첫 세 턴 정신력', (id, x, y, z) => {
    const s = room([id])
    const r = end(load(s))
    expect([s.student.energy, r.student.energy, end(r).student.energy]).toEqual([x, y, z])
    expect(room([id], [], { openingEnergy: 6 }).student.energy).toBeLessThanOrEqual(7)
  })
  it('B03 셋이면 그대로, 넷 이상 −1 · 실물 외 행동 제외', () => {
    const s = hand(['B03'], Array(5).fill('BA03'))
    const t = play(play(play(s, 0), 1), 2)
    expect(end(t).student.energy).toBe(5)
    expect(end(play(t, 3)).student.energy).toBe(4)
  })
  it('B05·06·19·20 매 턴 배분과 B19 기준 이름/중복 제외', () => {
    for (const [id, n] of [
      ['B05', 7],
      ['B06', 4],
      ['B20', 4],
    ] as const) {
      const s = room([id], stack())
      expect([s.hand.length, end(s).hand.length]).toEqual([n, n])
    }
    const ids = Object.keys(row09).slice(0, 11)
    const bag = room(['B19'], ids.concat(ids), { bindings091: { B19: ids.slice(0, 2) } })
    expect(bag.hand).toHaveLength(8)
    expect(end(bag).hand).toHaveLength(8)
    expect(room(['B19'], [...ids.slice(0, 2), ...ids.slice(0, 2), ...stack()]).hand).toHaveLength(5)
  })
  it('B06·09·23 참은 뒤 26+24+20+30, 광역은 추가 공격 불가', () => {
    const s = hand(['B06', 'B09', 'B23'], ['PE03', ...basic])
    expect(validate(s, playOptions(s, 'u0')[0])).toBe('CONDITION')
    s.student.hp = 40
    const b = end(s)
    b.hand = ['u0', 'u1', 'u2', 'u3']
    b.draw = ['u4', 'u5']
    b.discard = []
    const r = play(b, 0)
    expect(hp(r)).toBe(60)
    const area = hand(['B09'], ['SC13', ...basic])
    const a = play(area, 0)
    expect(hp(a)).toBe(146)
    expect(validate(a, playOptions(a, 'u1')[0])).toBe('CONDITION')
  })
  it('B06·R66은 같은 소계에 더하고 다단 첫 대상 이후에 재적용하지 않는다', () => {
    const s = hand(['B06', 'R66'], ['SC01', 'SC01', ...basic])
    s.student.hp = 43
    const a = play(s, 0)
    expect(hp(a)).toBe(95)
    expect(hp(play(a, 1))).toBe(53)
  })
  it('B07 지정 실물만 할인하고 다음 턴 해제', () => {
    const s = room(['B07'], ['MA01', 'MA01', ...basic], { bindings091: { B07: ['u1'] } })
    expect(s.hand).toContain('u1')
    expect(s.hand).toHaveLength(4)
    expect([cost(s, 1), cost(s, 0), cost(end(s), 1)]).toEqual([1, 2, 2])
  })
  it('B10 앵콜과 B15가 겹쳐도 재생 한 번, 넷째부터 가산', () => {
    const s = hand(['B10', 'B15'], ['BA02', 'KO02', 'MA02', 'MA02', 'BA02', 'BA01'])
    const t = play(play(s, 0), 1)
    const b = play(t, 2)
    expect(hp(b)).toBe(136)
    expect(b.played).toHaveLength(3)
    expect(cost(b, 3)).toBe(2)
    expect(b.gifts091!.counts).toMatchObject({ B10: 1, B15: 1 })
    expect(hp(play(b, 3))).toBe(124)
  })
  it('B11 전시 원본은 두 턴만 재생하고 직접 사용 수에 넣지 않는다', () => {
    const s = hand(['B11'], basic)
    expect(cost(s, 0)).toBe(3)
    const r = end(play(s, 0)),
      t = end(r)
    expect([hp(r), hp(t), hp(end(t))]).toEqual([146, 139, 139])
    expect(t.played).toEqual([])
  })
  it('B12 세 타 직전 한 번만 지불, 껐다 켜기와 60원 경계', () => {
    const s = room(['B12'], stack(), { cash091: 60 })
    expect(use(use(s, 'B12'), 'B12').spent091).toBe(0)
    const third = end(end(s))
    expect(validate(third, request(third, 'B12'))).toBeTruthy()
    const t = end(third)
    const b = play(play(t, Number(t.hand[0].slice(1))), Number(t.hand[1].slice(1)))
    expect(b.student.block).toBe(24)
    const c = use(b, 'B12')
    expect(c.spent091).toBe(0)
    const r = end(load(c))
    expect(r.student.hp).toBe(b.student.hp - 16)
    expect(r.spent091).toBe(60)
    expect(validate(r, request(r, 'B12'))).toBeTruthy()
    let q = room(['B12'], stack(), { cash091: 300 })
    q = end(use(q, 'B12'))
    q = end(use(q, 'B12'))
    q = end(q)
    expect(validate(q, request(q, 'B12'))).toBeTruthy()
  })
  it('B13 비용 반전 전수 240장과 강화, 식 원가 보존', () => {
    for (const row of Object.values(row09)) {
      const s = room(['B13'], [row.id, ...basic])
      expect(price09(s, 'u0')).toMatchObject({ paid: Math.max(0, 3 - row.cost), base: row.cost })
      s.cards.u0.upgrade = 1
      expect(cost(s, 0)).toBe(Math.max(0, 3 - row.cost - Number(efficiency09(row.id))))
      expect(cost(s, 1)).toBe(2)
    }
    const s = hand(['B13'], ['SC01', ...basic])
    s.student.hp = 17
    s.student.energy = 1
    const a = play(s, 0)
    expect([a.student.hp, a.student.energy, hp(a), a.student.heat]).toEqual([11, 1, 118, 1])
    expect(a.lesson09?.expression).toEqual([3])
  })
  it('B14 비용 0 제외, 한 장인 합동 조건에 사용하고 두 번째 무료 잠금', () => {
    const s = hand(['B14'], ['KO02', 'MA02', 'MA03', 'KO01', 'KO01', 'BA02'])
    expect(cost(s, 3)).toBe(2)
    expect(validate(s, request(s, 'B14', 'u2'))).toBeTruthy()
    const b = use(play(s, 0), 'B14', 'u1')
    expect(cost(b, 1)).toBe(0)
    expect(cost(use(b, 'B14'), 1)).toBe(1)
    const r = play(b, 1)
    expect(hp(r)).toBe(148)
    expect(r.gifts091!.used.B14).toBe(1)
  })
  it('B15 중복 시 낭독이 먼저 복사되면 합동 조건은 한 번만', () => {
    const s = hand(['B15'], ['KO02', 'MA02', 'KO02', 'MA02', 'BA01', 'BA02'])
    const r = play(play(s, 0), 1)
    expect([r.student.block, hp(r)]).toEqual([8, 148])
  })
  it('B16 최대 3장 버리기와 뽑기 잠금, 부품과 복귀', () => {
    const s = hand(['B16', 'R26', 'R15'], ['BA01', 'BA02', 'BA02', 'KO01', ...basic])
    s.student.energy = 4
    const r = use(s, 'B16', 'u0', 'u1', 'u2')
    expect([r.student.parts, r.student.energy, r.played.length, r.hand.length]).toEqual([1, 7, 0, 3])
    expect(play(r, 3).hand).toHaveLength(2)
    expect(end(r).hand).toHaveLength(5)
    expect(validate(r, request(r, 'B16', 'u3'))).toBeTruthy()
  })
  it('B17 교대 드로우, 복귀 타격과 같은 교과 가산', () => {
    const s = hand(['B17'], ['KO01', 'MA02', 'KO01', 'KO01', ...stack()])
    const a = play(s, 0)
    expect(cost(a, 2)).toBe(2)
    const b = play(a, 1)
    expect(b.hand).toHaveLength(5)
    expect(hp(b) - hp(play(b, 2))).toBe(16)
  })
  it('B18 실제 과학 지불만 채점한다. 합산 뒤 1 이상, 미리보기 미소비', () => {
    const s = hand(['B18'], ['SC01', ...basic], 5, { subject: 'SC' })
    s.student.energy = 1
    s.student.hp = 16
    expect(validate(s, request(s, 'B18', 'u0'))).toBeTruthy()
    s.student.hp = 17
    const a = use(s, 'B18', 'u0')
    const c = playOptions(a, 'u0')[0]
    expect(projectPlay(a, c).ok).toBe(true)
    expect(a.student.hp).toBe(17)
    const r = act(a, c)
    expect([r.student.hp, r.student.energy, r.exam09!.facts.paidLife]).toEqual([1, 0, 6])
  })
  it('B20 다음 턴 배분 밖 보관과 1할인, 연속 보관 금지', () => {
    const s = hand(['B20'], ['MA01', 'MA01', ...stack()])
    const t = end(use(s, 'B20', 'u0', 'u1'))
    expect(t.hand).toHaveLength(6)
    expect([cost(t, 0), cost(t, 1)]).toEqual([1, 1])
    expect(giftOptions091(t, 'B20')).not.toContain('u1')
    expect(cost(end(t), 1)).toBe(2)
  })
  it('보관 예약은 파쇄기에서 보호하고 직접 내면 그 카드만 해제한다', () => {
    const s = hand(['B20', 'B21'], ['MA01', 'MA01', 'BA01', ...stack()])
    const a = use(s, 'B20', 'u0', 'u1')
    expect(giftOptions091(a, 'B21')).not.toContain('u1')
    expect(play(a, 0).gifts091!.selected.B20).toEqual(['u1'])
  })
  it('B20 반전된 유료 교과를 보관하고 버린 실물 하나만 예약에서 뺀다', () => {
    const a = hand(['B20', 'B13'], ['MA03', 'SC01', ...basic])
    expect(giftOptions091(a, 'B20')).toEqual(['u0'])
    const b = hand(['B20', 'B16'], ['MA01', 'MA01', ...stack()])
    b.student.energy = 3
    expect(use(use(b, 'B20', 'u0', 'u1'), 'B16', 'u1').gifts091!.selected.B20).toEqual(['u0'])
  })
  it('B21 사용 조건을 만족하지 못하는 공격 카드만 남기는 파쇄 금지', () => {
    const s = hand(['B21'], ['BA01', 'EN10', 'EN10', 'EN10', 'EN10', 'EN10'])
    expect(giftOptions091(s, 'B21')).not.toContain('u0')
  })
  it('B21 마지막 공격원·예약 보호, 소멸 후 2장, 전투당 3회', () => {
    let s = hand(['B21'], ['BA01', ...stack(20)])
    expect(giftOptions091(s, 'B21')).not.toContain('u0')
    for (let i = 0; i < 3; i++) {
      const u = giftOptions091(s, 'B21')[0]
      const r = use(s, 'B21', u)
      expect(r.exhaust).toContain(u)
      expect(r.hand.length).toBe(s.hand.length + 1)
      expect(giftOptions091(r, 'B21')).toHaveLength(0)
      s = end(r)
    }
    expect(giftOptions091(s, 'B21')).toHaveLength(0)
  })
  it('B22 짝의 실물만 찾고 빈 자리로 이송, 기존 순서 보존', () => {
    const s = hand(['B22'], ['KO02', ...basic, 'MA01', 'MA01'], 5, { bindings091: { B22: ['u0', 'u7'] } })
    const r = play(s, 0)
    expect(r.hand).toContain('u7')
    expect(r.draw).toEqual(['u6'])
    expect(cost(r, 7)).toBe(1)
    expect(r.gifts091?.counts.B22).toBe(1)
  })
  it('B24 대표 3명과 인턴 중복 제거, 첫 손 증감은 둘째 턴으로 이월', () => {
    for (const reservedUid of ['u0', 'u3']) {
      const s = room(['B24', 'B05'], ['KO01', 'MA01', 'PE05', 'KO02', ...stack()], {
        reservedUid,
        bindings091: { B24: ['u0', 'u1', 'u2'] },
      })
      expect(s.hand.length).toBe(reservedUid === 'u0' ? 3 : 4)
      expect(end(s).hand).toHaveLength(9)
    }
  })
})
