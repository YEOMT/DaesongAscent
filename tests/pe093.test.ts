import { describe, it, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  runRuleset093,
  playOptions,
  validate,
  type CombatState,
  type Command,
} from '../src/core'
import { projectPlay } from '../src/core/engine'
import { row093 } from '../src/content/cards093'
import { passed09 } from '../src/core/exam09'
import { price09, picks09 } from '../src/core/lesson09'
import { giftOptions091 } from '../src/core/gifts091'

const stack = Array<string>(10).fill('BA02')
function room(ids: string[], relics: string[] = [], up = 0) {
  const deck = [...ids, ...stack].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: (i < ids.length ? up : 0) as 0 | 1,
  }))
  const s = createRunBattle({
    ruleset: runRuleset093,
    period: 20,
    encounter: 'EXAM',
    seed: 31,
    hp: 80,
    openingEnergy: 3,
    subject: 'PE',
    relics,
    deck,
    cash091: 120,
  })
  s.hand = deck.slice(0, ids.length).map((c) => c.uid)
  s.draw = deck.slice(ids.length).map((c) => c.uid)
  s.student.energy = 7
  return s
}
function step(s: CombatState, c: Command) {
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(JSON.stringify([s.turn, c, r.error]))
  return r
}
const command = (s: CombatState, i: number) => playOptions(s, 'u' + i)[0]
const play = (s: CombatState, i: number) => step(s, command(s, i)).state
const end = (s: CombatState) => step(s, { kind: 'END_TURN', rev: s.rev }).state
const pick = (s: CombatState, ...ids: number[]) =>
  step(s, { kind: 'DISCARD', rev: s.rev, uids: ids.map((id) => 'u' + id) }).state
const raw = (s: CombatState, i: number) =>
  step(s, command(s, i)).events.flatMap((e) => (e.type === 'DAMAGE' && e.direct ? [e.raw] : []))
const addEnemy = (s: CombatState, id: string) =>
  s.enemies.push({ ...structuredClone(s.enemies[0]), instanceId: id })

describe('093 PE', () => {
  const roster = Object.keys(row093).filter((id) => id.startsWith('PE'))
  it.each(roster)('%s base and upgraded: actual cost, zone, preview, reload and stale command', (id) => {
    for (const up of [0, 1]) {
      let s = room([id, 'PE01', 'BA01'], [], up)
      if (id === 'PE17') s = play(s, 1)
      const c = command(s, 0)
      const expected = price09(s, 'u0').paid
      const preview = projectPlay(s, c)
      if (!preview.ok) throw Error(preview.error)
      const next = step(s, c)
      expect(preview.enemies).toEqual(next.state.enemies)
      expect(preview.student).toEqual(next.state.student)
      expect(next).toEqual(step(JSON.parse(JSON.stringify(s)), c))
      let done = next.state
      if (done.lesson09!.pending) {
        expect(done.hand).toEqual(s.hand)
        expect(done.student.energy).toBe(s.student.energy)
        const pending = done
        const cancelled = pick(pending)
        expect(cancelled.hand).toEqual(s.hand)
        expect(cancelled.student).toEqual(s.student)
        expect(cancelled.gifts091).toEqual(s.gifts091)
        done = pick(JSON.parse(JSON.stringify(pending)), 1)
        expect(done).toEqual(pick(pending, 1))
      }
      expect(s.student.energy - done.student.energy).toBe(expected)
      expect(done[row093[id].exhaust ? 'exhaust' : 'discard']).toContain('u0')
      expect(validate(done, c)).toBe('STALE')
      if (expected > 0) {
        const short = structuredClone(s)
        short.student.energy = 0
        expect(validate(short, c)).toBe('ENERGY')
      }
    }
  })
  it('PE12 shares one real dodge with EN11 and R09, while R18 ignores interrupted volleys', () => {
    const s = room(['EN11', 'PE12', 'PE03', 'PE11', 'PE09'], ['R09', 'R18'])
    const p = end(play(play(s, 0), 1))
    expect(s.enemies[0].hp - p.enemies[0].hp).toBe(18)
    expect(p.gifts091!.counts.R09).toBe(1)
    expect(p.lesson09!.bank.waiting093).toBeUndefined()
    const stopped = play(play(play(s, 2), 3), 4)
    expect(stopped.gifts091!.counts.R18).toBeUndefined()
  })
  it('PE01/02/09/16: max HP floor, shield, piercing and upgrades', () => {
    for (const up of [0, 1]) {
      const s = room(['PE01', 'PE02', 'PE09', 'PE16'], [], up)
      s.student.hp = 39
      s.enemies[0].block = 60
      expect(raw(s, 0)).toEqual([up ? 20 : 16])
      expect(raw(s, 1)).toEqual([up ? 24 : 20])
      expect(raw(s, 2)).toEqual([up ? 12 : 9])
      const p = play(s, 1)
      expect(p.student.block).toBe(10)
      expect(p.exhaust).toContain('u1')
      const kick = play(s, 3)
      expect(kick.enemies[0].block).toBe(60)
      expect(kick.enemies[0].hp).toBe(s.enemies[0].hp - (up ? 21 : 17))
    }
  })
  it('PE03/05/04: first-hit set, R18 transparent toss, real lock after spike', () => {
    const s = room(['PE03', 'PE05', 'PE04', 'BA01', 'BA02', 'KO05'], ['R18'])
    s.student.energy = 3
    const start = play(s, 0)
    expect(start.student.block).toBe(7)
    const set = play(start, 1)
    expect(raw(set, 2)).toEqual([29])
    const spike = play(set, 2)
    expect(spike.student.attackLocked).toBe(true)
    expect(spike.student.energy).toBe(1)
    expect(spike.hand).toHaveLength(4)
    spike.student.energy = 3
    expect(validate(spike, command(spike, 3))).toBe('CONDITION')
    expect(validate(spike, command(spike, 4))).toBeUndefined()
    const block = play(spike, 4)
    block.student.energy = 3
    expect(validate(block, command(block, 5))).toBe('CONDITION')
    expect(end(spike).student.attackLocked).toBe(false)
    expect(passed09(spike.exam09!)).toBe(true)
  })
  it('PE06/10/19: strip before impact, conditional replacement, one flat break', () => {
    const s = room(['PE06', 'PE10', 'PE19'])
    s.enemies[0].block = 12
    expect(raw(s, 1)).toEqual([8])
    const after = play(s, 0)
    expect(s.enemies[0].hp - after.enemies[0].hp).toBe(6)
    expect(raw(after, 1)).toEqual([14])
    expect(raw(after, 2)).toEqual([18])
    s.enemies[0].block = 18
    expect(raw(s, 2)).toEqual([28])
    s.enemies[0].block = 19
    expect(raw(s, 2)).toEqual([18])
    s.enemies[0].openingTurns = 1
    expect(raw(s, 2)).toEqual([37])
  })
  it('PE07/11/14: persistent per-hit strength, only PE14 triples', () => {
    const start = room(['PE11', 'PE14', 'PE07', 'KO04', 'PE03', 'PE05', 'BA01'])
    const s = play(start, 0)
    expect(raw(s, 1)).toEqual([18])
    const buff = play(s, 2)
    expect(buff.student.block).toBe(5)
    expect(buff.exhaust).toEqual(['u0', 'u2'])
    expect(raw(buff, 1)).toEqual([21])
    const loaded = play(play(buff, 4), 5)
    const hits = raw(loaded, 3)
    expect(hits.length).toBeGreaterThan(1)
    expect(hits[0] - hits[1]).toBe(3)
    const many = play(loaded, 3)
    expect(many.lesson09!.turn.toss093).toBe(6)
    expect(raw(many, 6)).toEqual([16])
    const next = end(loaded)
    expect(next.lesson09!.bank.strength093).toBe(3)
    expect(next.lesson09!.turn.toss093).toBeUndefined()
  })
  it('PE08: real X, one expression, no consumed discounts, R17 before R18', () => {
    const s = room(['PE03', 'PE08', 'PE09'], ['R17', 'R18'])
    s.student.energy = 4
    const start = play(s, 0)
    Object.assign(start.lesson09!.turn, { nextOff: 2, ET14: 1, R55: 1, R69: 1 })
    start.dawn!.math = true
    Object.assign(start.gifts091!.selected, { B14: ['u2'], B18: ['u2'] })
    expect(price09(start, 'u1')).toMatchObject({ base: 3, paid: 3, discount: 0 })
    expect(raw(start, 1)).toEqual([42])
    const p = play(start, 1)
    expect(p.lesson09!.expression).toEqual([1, 3])
    expect(p.student.block).toBe(14)
    expect(p.student.energy).toBe(1)
    expect(p.gifts091!.counts).toMatchObject({ R17: 1, R18: 1 })
    expect(p.lesson09!.turn).toMatchObject({ nextOff: 2, ET14: 1, R55: 1, R69: 1 })
    expect(p.dawn!.math).toBe(true)
    expect(p.gifts091!.selected).toMatchObject({ B14: ['u2'], B18: ['u2'] })
    start.student.energy = 0
    expect(validate(start, command(start, 1))).toBe('ENERGY')
  })
  it('R16 skips free PE and X. X bypasses B13/14/18', () => {
    const s = room(['PE05', 'PE08', 'PE10', 'PE01'], ['R16'])
    expect(s.student.momentum).toBe(0)
    const set = play(s, 0)
    expect(price09(set, 'u1').paid).toBe(7)
    expect(price09(set, 'u2').paid).toBe(0)
    const p = play(set, 2)
    expect(p.gifts091!.counts.R16).toBe(1)
    expect(price09(p, 'u3').paid).toBe(2)
    const x = room(['PE08', 'PE05', 'PE04'], ['B13', 'B14', 'B18'])
    x.student.energy = 2
    expect(price09(x, 'u1').paid).toBe(3)
    expect(price09(x, 'u2').paid).toBe(1)
    expect(raw(x, 0)).toEqual([26])
    for (const b of ['B14', 'B18']) expect(giftOptions091(x, b)).not.toContain('u0')
  })
  it('PE12: after deal retrieve attacks only on own successful dodge, no shuffle', () => {
    const s = room(['PE12', 'BA01', 'PE06', 'BA01'], [], 1)
    s.hand = ['u0']
    s.draw = [...s.draw.slice(0, 6), 'u1', 'u2', 'u3', ...s.draw.slice(6)]
    const p = play(s, 0)
    const draw = end(p)
    expect(draw.student.hp).toBe(73) // PE exam 5,7. Only the initial 5 is evaded.
    expect(draw.hand).toEqual(['u4', 'u5', 'u6', 'u7', 'u8', 'u1', 'u2'])
    expect(draw.draw.slice(0, 2)).toEqual(['u9', 'u3'])
    p.student.dodge = 1
    const other = end(p)
    expect(other.hand).toHaveLength(5)
  })
  it('PE13/17: cancel and invalid command do not charge. Only the played physical attack returns once', () => {
    const s = room(['PE13', 'PE01', 'PE17', 'PE08', 'BA01'])
    const choose = play(s, 0)
    expect(choose.lesson09!.pending?.candidates).toEqual(['u1', 'u4'])
    expect(choose.hand).toEqual(s.hand)
    expect(pick(choose).student.energy).toBe(7)
    expect(validate(choose, { kind: 'DISCARD', rev: choose.rev, uids: ['u3'] })).toBe('CHOICE')
    const discounted = pick(JSON.parse(JSON.stringify(choose)), 1)
    expect(price09(discounted, 'u1').paid).toBe(1)
    const played = play(discounted, 1)
    played.discard.push(played.hand.splice(played.hand.indexOf('u4'), 1)[0])
    expect(picks09(played, 'PE17', 'u2')).toEqual(['u1'])
    const returned = pick(play(played, 2), 1)
    expect(returned.hand.filter((u) => u === 'u1')).toHaveLength(1)
    expect(returned.discard).not.toContain('u1')
    expect(price09(returned, 'u1').paid).toBe(1)
    expect(returned.student.energy).toBe(5)
  })
  it('PE15: next deal reserves one slot, excludes X and other stored cards', () => {
    const s = room(['PE15', 'PE01', 'PE08', 'PE02'])
    s.gifts091!.selected.B20 = ['u3']
    expect(picks09(s, 'PE15', 'u0')).toEqual(['u1'])
    delete s.gifts091!.selected.B20
    const stored = pick(play(s, 0), 1)
    expect(stored.hand).not.toContain('u1')
    const next = end(stored)
    expect(next.hand).toHaveLength(5)
    expect(next.hand).toContain('u1')
    expect(price09(next, 'u1').paid).toBe(1)
  })
  it('PE18: excess transfers once, absorbs block without opening, strength or new toss', () => {
    const s = room(['PE05', 'PE18', 'PE11'])
    addEnemy(s, 'second')
    addEnemy(s, 'third')
    s.enemies[0].hp = 9
    s.enemies[0].block = 4
    s.enemies[1].openingTurns = 1
    s.enemies[1].block = 3
    const p = play(play(play(s, 2), 0), 1)
    expect(s.enemies[1].hp - p.enemies[1].hp).toBe(14)
    expect(p.enemies[2].hp).toBe(s.enemies[2].hp)
  })
  it('PE20: B18 payment first. R66 only first target and toss waits for single', () => {
    const s = room(['PE20', 'PE05'], ['R66', 'B18'])
    addEnemy(s, 'second')
    s.student.hp = 41
    expect(raw(s, 0)).toEqual([22, 22])
    s.student.hp = 40
    const ready = play(s, 1)
    expect(raw(ready, 0)).toEqual([52, 44])
    expect(play(ready, 0).lesson09!.turn.toss093).toBe(6)
    s.student.hp = 45
    s.student.energy = 2
    s.gifts091!.selected.B18 = ['u0']
    expect(raw(s, 0)).toEqual([52, 44])
  })
  it('Exam only accepts sports boosted basics and direct PE. SP_PE needs real PE', () => {
    const s = room(['PE05', 'BA01', 'PE04', 'PE20'])
    s.runConfig!.majorRelic = 'SP_PE'
    const basic = play(play(s, 0), 1)
    expect(passed09(basic.exam09!)).toBe(true)
    expect(basic.gifts091!.counts.SP_PE).toBeUndefined()
    s.enemies[0].block = 30
    const spike = play(s, 2)
    expect(spike.gifts091!.counts.SP_PE).toBe(1)
    expect(spike.exam09!.facts.maxSportsHit).toBe(20)
    const non = room(['BA01'], ['B09'])
    expect(passed09(play(non, 0).exam09!)).toBe(false)
  })
})
