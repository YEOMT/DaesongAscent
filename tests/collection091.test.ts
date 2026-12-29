import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { activeRelics091, gifts091, normalRelics091, relics091 } from '../src/content/relics091'
import unlocks from '../src/data091/unlocks091.json'
import pool from '../src/data08/pool.json'
import learning from '../src/data08/learning.json'
import { blankProfile, start091 } from '../src/run'
import { snapshot08, snapshot091, steps091 } from '../src/run/unlock08'
import {
  applyStudy08,
  blankStudy08,
  capacity091,
  discover08,
  migrate08,
  route08,
  validateStudy08,
  visible08,
} from '../src/run/study08'
import { migrateRun08, progress08 } from '../src/run/progress08'
import { relicView } from '../src/ui/catalog041'
import { relicArt091, relicCell091 } from '../src/ui/mintCassette/integration/relicArt091'
import { xy08 } from '../src/ui/v08/studyCamera08'

const old = learning.nodes.map((n) => n.id)
const full = { ...blankStudy08(), owned: steps091.map((n) => n.id) }
const relic = (id: string) => 'discovery-v1/relic/' + id
describe('시험 선물, 연구 계통과 학습', () => {
  it('규칙판마다 실제 지참과 해금이 구분된다', () => {
    expect(snapshot08(old).relics).toHaveLength(48)
    expect(snapshot091().relics).toEqual(unlocks.normal.base)
    expect(snapshot091(old).relics).toHaveLength(60)
    const all = snapshot091(full.owned)
    expect(all.carryFrom).toEqual(unlocks.startingCarry)
    expect(new Set(all.relics)).toEqual(new Set(normalRelics091))
    expect(normalRelics091).toHaveLength(66)
    expect(activeRelics091).toHaveLength(108)
    expect(gifts091).toHaveLength(24)
    for (const n of steps091.filter((n) => n.id.endsWith('.relic'))) {
      expect(n.lp).toBe(7)
      expect(n.relics).toHaveLength(4)
    }
    expect(route08(blankStudy08(), 'gp4')).toMatchObject({
      cost: 46,
      remaining: ['gp1', 'gp2', 'gp3', 'gp4'],
    })
    expect(route08(blankStudy08(), 'carry')).toMatchObject({ cost: 56, remaining: ['gp1', 'gp2', 'carry'] })
    for (const key of ['gp3', 'gp4']) {
      const [x, y] = xy08[key]
      for (const [other, [xx, yy]] of Object.entries(xy08))
        if (other !== key) expect(Math.hypot(x - xx, y - yy)).toBeGreaterThanOrEqual(80)
    }
  })
  it.each(Object.entries(unlocks.legacyReplacement))(
    '%s → %s 해금만 승계하고 표시 키와 점수 계통을 분리한다',
    (oldId, id) => {
      const imported = migrate08({ ...blankStudy08(), lp: 300 }, [oldId])
      expect(imported.pending).toEqual([relic(oldId)])
      const paid = route08(imported, relics091[id].gate).remaining.reduce(
        (s, node) => applyStudy08(s, { kind: 'BUY', id: node }),
        imported,
      )
      expect(paid.pending).toHaveLength(0)
      expect(paid.rp).toBe(1)
      expect(visible08(paid).has(id)).toBe(false)
      const both = discover08(paid, [id])
      expect(both.rp).toBe(1)
      expect(both.discoveries).toEqual([relic(oldId), relic(id)])
      expect(visible08(both).has(id)).toBe(true)
      expect(() => validateStudy08({ ...both, rp: 2 })).toThrow()
      validateStudy08(both)
      expect(discover08(discover08(full, [id]), [oldId]).rp).toBe(1)
    },
  )
  it('구판 375점, 표지와 LP를 살리고 421개 실제 기록에서 417점까지만 지급한다', () => {
    const before = discover08(
      { ...full, lp: 43, owned: old },
      [...Object.keys(pool.cards), ...Object.keys(pool.relics)],
      true,
    )
    expect(before.rp).toBe(375)
    const gold = applyStudy08(before, { kind: 'CLAIM', id: 'gold' })
    const expanded = applyStudy08(applyStudy08(gold, { kind: 'BUY', id: 'gp3' }), { kind: 'BUY', id: 'gp4' })
    const current = discover08(expanded, activeRelics091, true)
    expect(capacity091).toBe(417)
    expect(current.discoveries).toHaveLength(421)
    expect(current).toMatchObject({ lp: 17, cover: 'gold', claimed: ['gold'], rp: 417 })
    expect(discover08(current, activeRelics091, true)).toBe(current)
    validateStudy08(current)
    const fresh = discover08(full, [...Object.keys(pool.cards), ...activeRelics091], true)
    expect(fresh.rp).toBe(current.rp)
    expect(fresh.discoveries).toHaveLength(417)
  })
  it('전용 유물은 제안이 아닌 획득으로, 일반 유물은 실제 제시로 발견한다', () => {
    expect(migrate08(blankStudy08(), ['R55']).pending).toEqual([])
    expect(() => validateStudy08({ ...blankStudy08(), pending: [relic('R55')] })).toThrow()
    expect(discover08(full, unlocks.discoverOnAcquire)).toBe(full)
    expect(discover08(full, unlocks.discoverOnAcquire, true).rp).toBe(42)
    expect(discover08(full, normalRelics091).rp).toBe(66)
    const profile = { ...blankProfile('check'), study: full }
    const before = start091(7, 'offer', profile)
    const offer = {
      ...before,
      rev: before.rev + 1,
      phase: 'EXAM_GIFT' as const,
      relicOffer: ['B01', 'B06', 'B18'],
    }
    expect(progress08(profile, before, offer).profile.study?.rp).toBe(0)
    expect(migrateRun08(profile, offer).rp).toBe(0)
    const received = { ...offer, rev: offer.rev + 1, relics: ['B06'] }
    expect(progress08(profile, offer, received).profile.study?.discoveries).toEqual([relic('B06')])
    expect(migrateRun08(profile, received).discoveries).toEqual([relic('B06')])
  })
})
describe('도감과 선물의 108개 그림', () => {
  it('62개 유지와 4개 승계, 26개 카드 전용 변환, 16개 개별 시트를 중복 없이 표시한다', () => {
    const seen = new Set<string>()
    const kinds: Record<string, number> = {}
    for (const id of activeRelics091) {
      const row = relics091[id]
      const ui = relicView(id, 'run-0.9.1')
      expect(ui.displayName).toBe(row.name)
      expect(ui.effectText).not.toMatch(/(?:SP_|[BR]\d{2})/)
      kinds[row.art] = (kinds[row.art] ?? 0) + 1
      const key = relicArt091(id)
      const cell = relicCell091(id)
      if (cell) {
        const [x, y, w, h] = cell.viewBox.split(' ').map(Number)
        expect(x >= 0 && x + w <= cell.width && y >= 0 && y + h <= cell.height).toBe(true)
        expect(w).toBe(h)
        seen.add(cell.path + cell.viewBox)
        continue
      }
      const svg = readFileSync('src/ui/mintCassette/mint/relics/' + key + '.svg', 'utf8')
      expect(svg).toContain('<svg')
      if (row.art === '카드 전환') {
        expect(svg).not.toBe(readFileSync(row.file, 'utf8'))
        expect(svg).not.toMatch(/<(text|image|script)/)
      } else expect(key).toBe(row.origin)
      seen.add(svg)
    }
    expect(kinds).toEqual({ 그대로: 62, '후속 승계': 4, '카드 전환': 26, '신규 시안': 16 })
    expect(seen.size).toBe(108)
    expect(relicView('R25', 'run-0.9.0').effectText).not.toBe(relicView('R25', 'run-0.9.1').effectText)
  })
})
