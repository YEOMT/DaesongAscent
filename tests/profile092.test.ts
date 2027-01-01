import { describe, expect, it } from 'vitest'
import { activeRelics092 } from '../src/content/relics092'
import pool from '../src/data08/pool.json'
import progression from '../src/data092/progression092.json'
import {
  blankProfile,
  start091,
  start092,
  replayRun,
  exportRun,
  samePractice,
  candidates08,
  type Run092,
} from '../src/run'
import {
  applyStudy08,
  blankStudy08,
  blankStudy092,
  capacity091,
  capacity092,
  discover08,
  migrate08,
  migrateStudy092,
  route08,
  validateStudy08,
  visible08,
  type Study08,
} from '../src/run/study08'
import { snapshot091, snapshot092, steps092, starters092, partner092 } from '../src/run/unlock08'
import { direction08, xy08 } from '../src/ui/v08/studyCamera08'
function unlock(s: Study08, ...goals: string[]) {
  let study = { ...s, lp: 500 }
  for (const goal of goals)
    for (const id of route08(study, goal).remaining) study = applyStudy08(study, { kind: 'BUY', id })
  return study
}
describe('0.9.2 학습 이관과 저장 복습', () => {
  it('1,000개 첫 지도와 21·41·61층 수강을 같은 권리로 재현한다', () => {
    const seen = new Set<string>()
    const profile = { ...blankProfile('new'), study: blankStudy092() }
    for (let seed = 0; seed < 1000; seed++) {
      const s = start092(seed, 'seed' + seed, profile)
      const initial = s.graph[0].map((n) => n.subject)
      expect(s.unlock08.subjects).toEqual(['KO', 'EN', 'MA', 'SO', 'SC'])
      expect(initial).toEqual(s.candidates)
      expect(new Set(initial).size).toBe(3)
      s.candidates.forEach((k) => seen.add(k))
      const raw = exportRun(s)
      expect(exportRun(replayRun(raw))).toBe(raw)
      const enrolled = [s.candidates[0]]
      for (const stage of [2, 3, 4]) {
        const choices = candidates08(seed, stage, s.unlock08.subjects, enrolled)
        expect(choices).toHaveLength(stage === 4 ? 2 : 3)
        enrolled.push(...choices.slice(0, stage === 4 ? 2 : 1))
      }
      expect(new Set(enrolled)).toEqual(new Set(progression.freeSubjects))
    }
    expect([...seen].sort()).toEqual([...progression.freeSubjects].sort())
  }, 30000)
  it('첫 수강 후보와 짝, 사회 준비물은 서로 다른 권리다', () => {
    const blank = blankStudy092()
    expect(route08(blank, 'PE')).toMatchObject({ remaining: ['SO.common', 'PE'], cost: 10 })
    expect(route08(blank, 'HO')).toMatchObject({ remaining: ['SO.common', 'SO.advanced', 'HO'], cost: 23 })
    expect(route08(blank, 'SO.relic')).toMatchObject({ cost: 10 })
    expect(route08(blank, 'SO')).toMatchObject({ remaining: [], cost: 0 })
    expect(xy08.SO).toEqual([134, 0])
    expect(direction08('mind', 'ArrowRight')).toBe('SO')
    expect(direction08('SO', 'ArrowRight')).toBe('SO.common')
    const base = snapshot092()
    for (const k of ['SC', 'SO'] as const) {
      expect(starters092(k)).toHaveLength(3)
      const ids = starters092(k).flatMap((id) => [id, partner092(id)])
      expect(new Set(ids)).toEqual(new Set(base.cards.filter((id) => id.startsWith(k))))
    }
    const learned = unlock(blank, 'SO.relic')
    expect(snapshot092(learned.owned).relics).toEqual(expect.arrayContaining(progression.soRelic))
    expect(visible08(learned).has('R77')).toBe(false)
    expect(learned.rp).toBe(0)
    expect(learned.transfer092).toEqual(blank.transfer092)
  })
  it('기존 체육과 가정의 선행선만 면제하고 유효한 대기 기록만 연다', () => {
    const legacy = unlock(blankStudy08(), 'HO')
    const old = migrate08(legacy, ['SO01', 'SO19'])
    const next = migrateStudy092(old)
    expect(next.transfer092).toEqual({ origin: 'legacy', pe: true, ho: true, refund: 0, so19: false })
    expect(next.pending).toEqual(['discovery-v1/card/SO19'])
    expect(next.discoveries).toEqual(['discovery-v1/card/SO01'])
    expect(next).toMatchObject({ rp: 1, lp: old.lp })
    expect(next.owned).not.toContain('SO.advanced')
    expect(route08(next, 'HO.common')).toMatchObject({ cost: 3, remaining: ['HO.common'] })
    expect(route08(migrateStudy092(blankStudy08()), 'PE.common')).toMatchObject({
      cost: 3,
      remaining: ['PE.common'],
    })
    expect(migrateStudy092(next)).toBe(next)
    expect(old.owned).not.toContain('SO')
  })
  it('사회 구매 복원은 28점 한 번, 구판 희귀만 SO19 영구 보존, 복습에서 고정된 판본 유지', () => {
    const old = unlock(blankStudy08(), 'SO.rare', 'SO.relic')
    const legacy = { ...blankProfile('pe'), study: old }
    const original = start091(0, 'legacy', legacy)
    const raw = exportRun(original)
    const upgraded = migrateStudy092(old)
    expect(upgraded.lp).toBe(old.lp + 28)
    expect(migrateStudy092(upgraded).lp).toBe(old.lp + 28)
    expect(upgraded.transfer092).toEqual({ origin: 'legacy', pe: true, ho: false, so19: true, refund: 28 })
    expect(snapshot091(old.owned).relics).not.toContain('R77')
    const current = start092(0, 'current', { ...legacy, study: upgraded }, 'regular', 2)
    expect(current.unlockedCardIds.filter((id) => ['SO14', 'SO19', 'SO20'].includes(id))).toEqual(['SO19'])
    expect(current.unlockedRelicIds).toContain('R77')
    expect(visible08(upgraded).has('SO19')).toBe(false)
    expect(samePractice(current, 'practice').unlock08).toEqual(current.unlock08)
    expect(samePractice(original, 'oldpract').ruleset).toBe('run-0.9.1')
    expect(exportRun(replayRun(raw))).toBe(raw)
    const rare = unlock(blankStudy092(), 'SO.rare')
    expect(snapshot092(rare.owned).cards).not.toContain('SO19')
    for (const s of [rare, upgraded]) {
      const learned = unlock(s, 'SO.legendary')
      const cards = snapshot092(learned.owned, learned.transfer092).cards
      expect(cards.filter((id) => id === 'SO19')).toHaveLength(1)
      expect(cards.filter((id) => id.startsWith('SO'))).toHaveLength(20)
    }
    const run = replayRun(exportRun(current)) as Run092
    expect(run).toMatchObject({ catalogVersion: '09.3', seat091: 2 })
    expect(() =>
      replayRun(exportRun({ ...current, transfer092: { ...current.transfer092, so19: false } } as Run092)),
    ).toThrow()
  })
  it('구판 417점 보존 및 R77 실제 발견 후에만 418점', () => {
    const all = { ...blankStudy08(), owned: steps092.map((n) => n.id) }
    const prior = discover08(
      all,
      [...Object.keys(pool.cards), ...activeRelics092, 'R05', 'R08', 'R30', 'R34'],
      true,
    )
    expect([prior.rp, capacity091]).toEqual([417, 417])
    const next = migrateStudy092(prior)
    expect(next.rp).toBe(417)
    const complete = discover08(next, ['R77', 'R77'])
    expect([complete.rp, capacity092, complete.discoveries.length]).toEqual([418, 418, 422])
    validateStudy08(complete)
    expect(visible08(complete).has('R77')).toBe(true)
  })
  it('거짓 구매·표지·영수증·대기 기록과 환급 오버플로를 거부한다', () => {
    const old = blankStudy08(),
      fresh = blankStudy092()
    expect(() => migrateStudy092({ ...old, owned: [...old.owned, 'SO'] })).toThrow()
    expect(() => migrateStudy092({ ...old, pending: ['discovery-v1/relic/R77'] })).toThrow()
    expect(() => migrateStudy092({ ...old, claimed: ['gold'] })).toThrow()
    expect(() => migrateStudy092({ ...unlock(old, 'SO'), lp: Number.MAX_SAFE_INTEGER })).toThrow()
    expect(() => migrateStudy092({ ...old, transfer092: fresh.transfer092 })).toThrow()
    expect(() => validateStudy08({ ...fresh, transfer092: { ...fresh.transfer092!, refund: 28 } })).toThrow()
    expect(() => validateStudy08({ ...fresh, owned: [...fresh.owned, 'HO'] })).toThrow()
    expect(() => validateStudy08({ ...fresh, owned: [...fresh.owned, 'PE'] })).toThrow()
    expect(() => validateStudy08({ ...fresh, owned: [...fresh.owned, 'made-up-id'] })).toThrow()
  })
})
