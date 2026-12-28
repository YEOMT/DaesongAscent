import { expect, it } from 'vitest'
import { cast073, flightMs073, recoil073 } from '../src/presentation/choreography073'
import { cards073, type Style073 } from '../src/presentation/profiles073'
import { drawTravel073, path073, type Travel073 } from '../src/presentation/travel073'
import { recoil, sheet } from '../src/ui/mintCassette/integration/mint'
import { presets } from '../src/presentation/effects'
import type { Cut } from '../src/presentation/timeline'

const from = { x: 23, y: 173 } as DOMPoint,
  to = { x: 442, y: 82 } as DOMPoint
function flight(id: string, style: Style073, elapsed: number, extra: Partial<Travel073> = {}): Travel073 {
  return {
    id,
    move: id,
    actor: 'girl',
    style,
    from,
    to,
    material: id.slice(0, 2),
    elapsed,
    duration: 80,
    hit: 1,
    spend: 0,
    girl: true,
    ...extra,
  }
}
function render(f: Travel073) {
  const entries: Record<string, number | string>[] = []
  drawTravel073((_, attrs) => entries.push(attrs), f, '#a6e1c7', 1, false)
  return entries
}

it('0.7.3 · 두 학생의 실제 발사 프레임과 접점, 시트 검증', () => {
  for (const actor of ['boy', 'girl'] as const) {
    const sampled = new Set<Style073>()
    for (const [id, k] of Object.entries(cards073)) {
      const style = k!
      const duration = flightMs073(id, actor, style, 105)
      const release = 105 - duration
      const advance = (ms: number, reduced = false) =>
        cast073(actor, style, ms, release, 105, 216, 0, reduced)
      if (!sampled.has(style) && style !== 'melee') {
        sampled.add(style)
        for (const t of [0, release / 2, release, 105, 165, 215]) {
          const frame = advance(t)
          expect(frame.x).toBe(0)
          expect(frame.y).toBe(0)
          expect(sheet(actor, frame.pose).dst).toHaveLength(4)
          expect(advance(t, true)).toMatchObject({ x: 0, y: 0, rotate: 0, sx: 1, sy: 1 })
        }
      }
      if (style === 'guard' || style === 'special') {
        // Both sheets now include a dedicated brace, including the boy's bag.
        expect(advance(105).pose).toBe(style === 'guard' ? 'guard' : 'idle')
        if (style === 'guard') expect(sheet(actor, 'guard').src).not.toEqual(sheet(actor, 'idle').src)
        expect(render(flight(id, style, 0))).toEqual([])
        continue
      }
      if (style !== 'melee') expect(advance(release).pose).toBe('attack')
      const main = presets({ id, action: { type: 'CARD_PLAYED' } } as Cut, actor, false).at(-1)
      const a = flight(id, style, -1, { actor, main, girl: actor === 'girl' })
      const entries = render(a)
      expect(entries.length, id).toBeGreaterThan(0)
      expect(JSON.stringify(entries)).not.toMatch(/NaN|Infinity|undefined|null/)
    }
  }
})

it('0.7.3 · 발사·낙하·사격·국소 궤적의 경계를 구분한다', () => {
  for (const [id, style] of [
    ['SC05', 'shot'],
    ['TE02', 'arc'],
    ['MU01', 'wave'],
    ['MA14', 'area'],
  ] as const) {
    const make = (time: number) => flight(id, style, time)
    expect(path073(make(-81))).toBeUndefined()
    expect(path073(make(-80))?.pos).toEqual(from)
    expect(path073(make(0))?.pos).toEqual(to)
    expect(path073(make(1))).toBeUndefined()
  }
  const shot = path073(flight('SC05', 'shot', -40))!.pos
  const arc = path073(flight('TE02', 'arc', -40))!.pos
  expect((shot.y - from.y) / (to.y - from.y)).toBeCloseTo((shot.x - from.x) / (to.x - from.x))
  expect(arc.y).toBeLessThan(shot.y - 50)
  expect(render(flight('SC05', 'shot', -32)).filter((d) => d.rx === 1.5)).toHaveLength(4)
  const loads = [0, 1, 2].map((spend) => render(flight('TE02', 'arc', -20, { spend })))
  expect(loads.map((entries) => entries.length)).toEqual([2, 3, 4])
  const area = render(flight('MA14', 'area', -22, { floor: { x: 380, y: 202 } as DOMPoint }))
  expect(area[0].transform).toContain(' 202)')
  const arm = flight('TE15', 'melee', 0)
  expect(path073(arm)?.pos).toEqual(from)
  expect(render(arm)[0].transform).toContain('translate(23 173)')
  expect(render({ ...arm, elapsed: 59 })).toEqual([])
  expect(render(flight('burn', 'status', 0))).toEqual([])
})

it('0.7.3 · 교사 고유 준비와 접촉 간격을 지키고, 연타 투사체를 겹치지 않는다', () => {
  expect(flightMs073('dawn', 'social', 'shot', 189)).toBe(189 - 104)
  expect(flightMs073('measure', 'math', 'shot', 195)).toBe(195 - 125)
  expect(flightMs073('question', 'gradeHead', 'area', 293)).toBe(293 - 172)
  expect(flightMs073('cushion', 'hustler', 'arc', 105)).toBe(105 - 55)
  expect(flightMs073('rush', 'senior', 'melee', 190)).toBe(190 - 90)
  expect(flightMs073('dawn', 'history', 'shot', 235)).toBe(235 - 146)
  expect(flightMs073('dawn', 'principal', 'wave', 254)).toBe(254 - 154)
  expect(flightMs073('drop', 'technology', 'arc', 190)).toBe(100)
  expect(flightMs073('TE02', 'girl', 'arc', 190, 90)).toBeLessThan(90)
  const drop = (t: number) => path073(flight('drop', 'arc', t, { actor: 'technology' }))!.pos
  expect(drop(-80)).toEqual(from)
  expect(drop(-25).x).toBe(to.x)
  expect(drop(-25).y).toBeLessThan(to.y)
  expect(drop(0)).toEqual(to)
  const principal = flight('dawn', 'wave', -45, { actor: 'principal', material: 'principal' })
  expect(render(principal).filter((e) => e.stroke === '#97ece7')).toHaveLength(2)
})

it('0.7.3 · 부분 방어는 반동 한 번만 절반으로 줄이고 퇴장 시계는 유지한다', () => {
  const full = recoil('boy', 33, false, false, 395)
  const partial = recoil073('boy', 57, false, false, 395, 24, 0.5, 'shot')
  expect(partial.x).toBe(full.x / 2)
  expect(partial.sy - 1).toBeCloseTo((full.sy - 1) / 2)
  expect(partial.sx - 1).toBeCloseTo((full.sx - 1) / 2)
  expect(Math.abs(recoil073('boy', 24, false, false, 395, 24, 0.5, 'shot').x)).toBe(0)
  expect(recoil073('boy', 57, false, false, 395, 24, 1, 'arc').sy).toBeLessThan(full.sy)
  expect(recoil073('boy', 57, false, true, 395, 24, 1, 'arc').sy).toBe(1)
  for (const ms of [0, 16, 48, 110, 220, 440])
    expect(recoil073('boy', ms, true, false, 395, 56, 0.5, 'arc')).toEqual(
      recoil('boy', ms, true, false, 395),
    )
})
