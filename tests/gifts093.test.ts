import { describe, it, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  runRuleset093,
  playOptions,
  validate,
  type CombatState,
  type Command,
  type RunBattleConfig,
} from '../src/core'
import { price09 } from '../src/core/lesson09'
import { giftOptions091 } from '../src/core/gifts091'
import { picks09 } from '../src/core/lesson09'

function room(relics: string[], ids: string[] = [], options: Partial<RunBattleConfig> = {}) {
  const deck = [...ids, ...Array<string>(Math.max(0, 5 - ids.length)).fill('BA02')].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: 0 as const,
  }))
  return createRunBattle({
    ruleset: runRuleset093,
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

const hits = (s: CombatState, i: number) => {
  const r = applyCommand(s, playOptions(s, 'u' + i)[0])
  if (!r.ok) throw Error(JSON.stringify(r.error))
  return r.events.flatMap((e) => (e.type === 'DAMAGE' ? [e.raw] : []))
}
const pick = (s: CombatState, uid: string) => act(s, { kind: 'DISCARD', rev: s.rev, uids: [uid] })

describe('093: all 24 principal gifts in the combat engine', () => {
  it.each([
    ['B01', 4, 6, 6],
    ['B02', 6, 5, 4],
    ['B04', 5, 4, 7],
  ] as const)('%s pays actual X by turn', (id, first, second, third) => {
    const s = room([id], Array(15).fill('PE08'))
    const a = end(s)
    const b = end(a)
    for (const [turn, expected] of [
      [s, first],
      [a, second],
      [b, third],
    ] as const) {
      expect(turn.student.energy).toBe(expected)
      const n = Number(turn.hand[0].slice(1))
      expect(hits(turn, n)).toEqual([expected * 13])
      expect(play(turn, n).student.energy).toBe(0)
    }
  })
  it('B03 counter and B12 emergency payment never increase played count', () => {
    const s = hand(['B03', 'B12'], ['EN05', 'EN10', ...stack()], 5, { subject: 'PE' })
    const ready = use(play(play(s, 0), 1), 'B12')
    const next = end(ready)
    expect(next.spent091).toBe(60)
    expect(next.student.energy).toBe(7)
    expect(hp(s) - hp(next)).toBe(5)
    expect(next.student.hp).toBe(s.student.hp)
  })
  it('B05 and B24 opening hands stay out of KO extra draws', () => {
    const ids = ['KO19', 'HI07', 'PE05', ...stack()]
    const s = room(['B05'], ids)
    expect(s.hand).toHaveLength(7)
    expect(s.lesson09!.turn.extra ?? 0).toBe(0)
    const album = room(['B05', 'B24'], ids, { bindings091: { B24: ['u0', 'u1', 'u2'] }, reservedUid: 'u2' })
    expect(album.hand.slice().sort()).toEqual(['u0', 'u1', 'u2'])
    expect(hits(album, 0)).toEqual([1, 2, 3])
    const t = end(album)
    expect(t.hand).toHaveLength(9)
    expect(t.lesson09!.turn.extra ?? 0).toBe(0)
  })
  it('B06 and B23 reserve first direct attack even after decay', () => {
    const s = hand(['B06', 'B23'], ['HI03', 'HI04', ...stack(3), ...Array(8).fill('KO19')])
    const r = play(play(s, 0), 1)
    expect(hp(s) - hp(r)).toBe(5)
    expect(r.gifts091!.attacks).toBe(0)
    expect(r.gifts091!.direct).toBe(false)
    const t = end(r)
    expect(hits(t, 5)).toEqual([50, 2, 3])
    expect(play(t, 5).gifts091!.counts.B06).toBe(1)
  })
  it('B07 reserves X, B22 calls it once without discount or extra draw', () => {
    const ids = ['HI07', ...stack(5), 'PE08', 'PE08']
    const s = room(['B07'], ids, { bindings091: { B07: ['u6'] } })
    expect(s.hand).toHaveLength(4)
    expect(s.hand).toContain('u6')
    expect(cost(s, 6)).toBe(s.student.energy)
    const pair = hand(['B22'], ids, 4, { bindings091: { B22: ['u0', 'u6'] } })
    const t = play(pair, 0)
    expect(t.hand).toContain('u6')
    expect(t.draw).toContain('u7')
    expect(cost(t, 6)).toBe(7)
    expect(t.cards.u6.discount).toBeUndefined()
    expect(t.lesson09!.turn.extra ?? 0).toBe(0)
  })
  it('B08 removed basics never appear as rebound candidates or exam fallback', () => {
    const s = hand(['B08'], ['PE03', 'PE17', 'PE05', 'PE11', 'PE07'])
    expect(validate(s, playOptions(s, 'u1')[0])).toBe('CONDITION')
    expect(picks09(s, 'PE17', 'u1')).toEqual([])
    expect(s.exam09!.threeBasics).toBe(false)
  })
  it('B09 applies to spike but not area; second attack locked', () => {
    const s = hand(['B09'], ['PE05', 'PE04', 'PE20', 'PE09', ...stack()])
    expect(hits(play(s, 0), 1)).toEqual([46])
    expect(hits(s, 2)).toEqual([22])
    const t = play(s, 2)
    expect(validate(t, playOptions(t, 'u3')[0])).toBe('CONDITION')
  })
  it('B10 replays the capped spike without altering its exam proof', () => {
    const s = hand(['B10'], ['PE03', 'PE05', 'PE04', 'PE08', ...stack()], 5, { subject: 'PE' })
    const setup = play(play(s, 0), 1)
    expect(hits(setup, 2)).toEqual([29, 16])
    const p = play(setup, 2)
    expect(p.exam09!.facts.maxSportsHit).toBe(29)
    expect(cost(p, 3)).toBe(p.student.energy)
  })
  it('B11 exhibition is not a new rebound or real-basic proof', () => {
    const s = hand(['B11'], ['BA01', ...stack(4), 'PE17', ...stack()])
    const t = end(play(s, 0))
    expect(hp(s) - hp(t)).toBe(14)
    expect(t.played).toEqual([])
    expect(picks09(t, 'PE17', 'u5')).toEqual([])
    expect(t.exam09!.facts.realBasics).toBe(1)
  })
  it('B13 ignores X and does not count inversion as a discount', () => {
    const s = hand(['B13'], ['PE08', 'PE05', 'PE04', 'MA06', ...stack()])
    expect([cost(s, 0), cost(s, 1), cost(s, 2)]).toEqual([7, 3, 1])
    const played = play(s, 3)
    expect(hp(s) - hp(played)).toBe(6)
    expect(played.festival!.saved).toBe(0)
  })
  it('B14 cannot make X free or surcharge copies; real free spending is zero', () => {
    const s = hand(['B14'], ['PE08', 'PE08', 'PE04', 'PE09', 'PE09'])
    expect(giftOptions091(s, 'B14')).toEqual(['u2'])
    expect(cost(s, 0)).toBe(7)
    expect(cost(s, 3)).toBe(2)
    const t = play(use(s, 'B14', 'u2'), 2)
    expect(t.student.energy).toBe(7)
    expect(t.festival!.saved).toBe(0)
  })
  it('B15 copies only the first crescendo hit and no decline effects', () => {
    const s = hand(['B15'], ['HI07', 'HI04', 'HI04', 'KO19', 'KO19', ...stack()])
    const t = play(play(s, 0), 1)
    expect(t.gifts091!.counts.B15).toBeUndefined()
    expect(hp(s) - hp(t)).toBe(2)
    expect(hits(t, 3)).toEqual([1, 2, 3, 1])
    expect(play(t, 3).gifts091!.counts.B15).toBe(1)
  })
  it('B16 real discard is retrievable but does not allow draws from KO05', () => {
    const s = hand(['B16'], ['PE09', 'KO06', 'KO05', 'KO05', ...stack()])
    s.student.energy = 3
    const start = use(s, 'B16', 'u0')
    expect(start.student.energy).toBe(4)
    const returned = pick(play(start, 1), 'u0')
    expect(returned.hand).toContain('u0')
    expect(cost(returned, 0)).toBe(0)
    const a = play(returned, 2)
    const b = play(a, 3)
    expect(a.student.block).toBe(3)
    expect(hp(a) - hp(b)).toBe(6)
    expect(b.hand.length).toBe(returned.hand.length - 2)
  })
  it('B17 counts the subject change draw and does not surcharge X', () => {
    const s = hand(['B17'], ['PE03', 'HI07', 'PE09', 'PE08', ...stack()])
    const p = play(s, 0)
    expect(cost(p, 3)).toBe(p.student.energy)
    const t = play(p, 1)
    expect(t.lesson09!.turn.extra).toBe(1)
    expect(hits(t, 2)).toEqual([24]) // 9 + receive 3 + mixer 12
  })
  it('B18 cannot pay X and snapshots PE20 after the blood payment', () => {
    const s = hand(['B18'], ['PE08', 'PE20', ...stack()])
    s.student.energy = 2
    s.student.hp = 45
    expect(giftOptions091(s, 'B18')).toEqual(['u1'])
    const t = play(use(s, 'B18', 'u1'), 1)
    expect(t.student.hp).toBe(40)
    expect(hp(s) - hp(t)).toBe(44)
  })
  it('B19 compares permanent IDs, ignoring renames and repeated slots', () => {
    const old = ['PE03', 'PE04', 'HI01']
    const opening = (extra: string[]) =>
      room(['B19'], [...old, ...old, ...extra, ...stack()], { bindings091: { B19: old } })
    expect(opening([]).hand).toHaveLength(5)
    expect(opening(['HI02', 'HI02', 'PE09']).hand).toHaveLength(5)
    expect(opening(['HI02', 'HI03', 'PE09']).hand).toHaveLength(6)
  })
  it('B20 reserves X once and PE15 cannot reserve the same UID', () => {
    const s = hand(['B20'], ['PE08', 'PE01', 'PE15', 'PE09', ...stack()])
    const t = use(s, 'B20', 'u0', 'u1')
    expect(picks09(t, 'PE15', 'u2')).toEqual(['u3'])
    const next = end(pick(play(t, 2), 'u3'))
    expect(next.hand.filter((u) => u === 'u3')).toHaveLength(1)
    expect(cost(next, 0)).toBe(next.student.energy)
    expect(cost(next, 1)).toBe(1)
    expect(cost(next, 3)).toBe(0)
  })
  it('B21 shredded UID cannot be recovered by KO06 or PE17', () => {
    const s = hand(['B21'], ['PE01', 'KO06', 'PE17', 'BA01', 'KO01', ...stack()])
    const t = use(s, 'B21', 'u0')
    expect(t.exhaust).toContain('u0')
    expect(picks09(t, 'PE17', 'u2')).toEqual([])
    expect(picks09(t, 'KO06', 'u1')).toEqual([])
  })
})
