import { describe, it, expect } from 'vitest'
import {
  advanceRun,
  blankProfile,
  exportRun,
  is092,
  replayRun,
  samePractice,
  start092,
  start093,
  type Run092,
  type RunAction,
} from '../src/run'
import { playOptions } from '../src/core'
import { face09 } from '../src/core/lesson09'
import { activeRelics092 } from '../src/content/relics092'
import {
  applyStudy08,
  blankStudy08,
  blankStudy092,
  capacity092,
  discover08,
  migrateStudy092,
  route08,
  validateStudy08,
  visible08,
  type Study08,
} from '../src/run/study08'
import { steps092 } from '../src/run/unlock08'
import pool from '../src/data08/pool.json'
import research from '../src/data08/research.json'
import progression from '../src/data093/progression093.json'

function step(s: Run092, a: RunAction) {
  const r = advanceRun(s, a)
  if (!r.ok || !is092(r.state))
    throw Error(JSON.stringify([s.ruleset, s.seat091, a, r.ok ? r.state.ruleset : r.error]))
  return r.state
}

function onCourt(s: Run092) {
  const choice = step(s, { kind: 'CHOOSE_SUBJECT', subject: 'PE' })
  const joined = step(choice, { kind: 'COMMIT_COURSE', id: 'PE05', tutorial: false })
  const active =
    joined.phase === 'RELIC'
      ? step(joined, { kind: 'RELIC', id: joined.relicOffer[0], visitId: joined.visitId })
      : joined
  expect(active.phase).toBe('BATTLE')
  return active
}

function resume(raw: string) {
  const restored = replayRun(raw)
  if (!is092(restored)) throw Error('Lost ruleset')
  expect(exportRun(restored)).toBe(raw)
  return restored
}

function learn(s: Study08, goal: string) {
  for (const id of route08(s, goal).remaining) s = applyStudy08(s, { kind: 'BUY', id })
  return s
}

describe('093 profile and replay compatibility', () => {
  it('two active seats resolve the same PE05 slot against their own catalog before and after combat', () => {
    const profile = { ...blankProfile('two-seats'), study: learn({ ...blankStudy092(), lp: 35 }, 'PE') }
    let seed = 0
    while (seed < 100 && !start092(seed, 'try', profile).candidates.includes('PE')) seed++
    const old = onCourt(start092(seed, 'seat1', profile, 'regular', 1))
    const current = onCourt(start093(seed, 'seat2', profile, 'regular', 2))
    const slots = [exportRun(old), exportRun(current)]
    const original = [...slots]
    for (const i of [1, 0]) {
      const s = resume(slots[i])
      expect(s.seat091).toBe(i + 1)
      expect(s.catalogVersion).toBe(i ? '09.4' : '09.3')
      const b = s.battle!
      expect(b.ruleset).toBe(s.ruleset)
      const uid = b.hand.find((u) => b.cards[u].id === 'PE05')!
      expect(face09(b, uid).name).toBe(i ? '토스' : '도움닫기')
      const done = step(s, { kind: 'COMBAT', command: playOptions(b, uid)[0] })
      slots[i] = exportRun(done)
      const restored = resume(slots[i])
      expect(restored.battle!.student.momentum).toBe(i ? 0 : 2)
      expect(restored.battle!.lesson09!.turn.toss093 ?? 0).toBe(i ? 6 : 0)
      expect(samePractice(restored, 'practice' + i)).toMatchObject({
        ruleset: s.ruleset,
        seat091: i + 1,
        unlock08: s.unlock08,
      })
      if (i === 1) expect(slots[0]).toBe(original[0])
    }
    expect(resume(slots[1]).battle?.exhaust).toHaveLength(1)
    expect(resume(original[0]).battle).toEqual(old.battle)
  })
  it('PE and HI purchases affect only newly started maps and do not count as discoveries', () => {
    const base = { ...blankStudy092(), lp: 35 }
    const profile = { ...blankProfile('learner'), study: base }
    const old = exportRun(start092(23, 'old', profile))
    const current = exportRun(start093(23, 'current', profile, 'regular', 2))
    expect(route08(base, 'PE')).toMatchObject({ cost: 10, remaining: ['SO.common', 'PE'] })
    expect(route08(base, 'HI')).toMatchObject({ cost: 25, remaining: ['SC.common', 'SC.advanced', 'HI'] })
    const study = learn(learn(base, 'PE'), 'HI')
    expect(study).toMatchObject({ lp: 0, rp: 0, discoveries: [] })
    const next = start093(23, 'learned', { ...profile, study })
    expect(next.unlock08.subjects).toEqual(expect.arrayContaining(['PE', 'HI']))
    for (const subject of ['PE', 'HI'] as const) {
      const owned = next.unlockedCardIds.filter((id) => id.startsWith(subject))
      expect(owned.sort()).toEqual([...progression.pool[subject].base].sort())
    }
    for (const raw of [old, current]) {
      const s = resume(raw)
      expect(s.unlock08.subjects).toEqual(progression.freeSubjects)
      expect(samePractice(s, 'practice').unlock08).toEqual(s.unlock08)
    }
  })
  it('legacy SO refund, PE/HO/SO19 rights, 418 discoveries and claimed cover survive both seat exports', () => {
    const legacy = discover08(
      { ...blankStudy08(), lp: 9, owned: steps092.map((n) => n.id) },
      [...Object.keys(pool.cards), ...activeRelics092],
      true,
    )
    const migrated = migrateStudy092(legacy)
    const known = discover08(migrated, ['R77'])
    const study = applyStudy08(known, { kind: 'CLAIM', id: research.milestones[0].id })
    const before = structuredClone(study)
    expect(study).toMatchObject({
      lp: 37,
      rp: 418,
      transfer092: { refund: 28, pe: true, ho: true, so19: true },
    })
    expect(visible08(study).size).toBe(capacity092)
    expect(capacity092).toBe(progression.research.max)
    for (const id of ['PE03', 'PE08', 'HI19', 'R16', 'R66', 'SO19'])
      expect(visible08(study).has(id)).toBe(true)
    const profile = { ...blankProfile('legacy'), study }
    for (const run of [start092(72, 'legacy92', profile), start093(72, 'legacy93', profile, 'regular', 2)]) {
      const restored = resume(exportRun(run))
      expect(restored.unlock08).toEqual(run.unlock08)
      expect(restored.unlockedCardIds).toContain('SO19')
      expect(restored.transfer092.refund).toBe(28)
      expect(migrateStudy092(JSON.parse(JSON.stringify(study)))).toEqual(before)
    }
    validateStudy08(study)
    expect(study).toEqual(before)
  })
})
