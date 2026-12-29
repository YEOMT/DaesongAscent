import { test, expect } from 'vitest'
import { atRest } from '../src/ui/mintCassette/integration/mint'
import { pen081, plant081 } from '../src/presentation/ground081'
import { tier08 } from '../src/presentation/impactFeedback'
import { phase081, recoil08, impactClock08, tempo08 } from '../src/presentation/tempo08'
import { contacts073 } from '../src/presentation/contact073'
import type { Cut } from '../src/presentation/timeline'

const fixture = (count: number) =>
  ({
    id: 'BA01',
    start: 0,
    impact: 105,
    end: 240 + (count - 1) * 75,
    spacing: 75,
    firstHit: 1,
    timing08: true,
    lastPart: true,
    heavy: false,
    action: { type: 'CARD_PLAYED', source: 'student', cardId: 'BA01' },
    hits: Array.from({ length: count }, (_, i) => ({
      hit: i + 1,
      raw: 25,
      disrupted: 0,
      blocked: 0,
      dodged: false,
      damage: 25,
      target: 'e1',
      hpAfter: 40,
    })),
  }) as unknown as Cut

test.each([false, true])('pen movement is grounded and returns to rest (girl=%s)', (girl) => {
  const nib = girl ? [212, 197] : [230.6, 108.7]
  const sample = (ms: number) => pen081(girl, ms, 105, 240, 530, nib)
  expect(sample(0)).toEqual(atRest())
  expect(sample(36.75).x).toBeLessThan(-10)
  expect(sample(105).pose).toBe('attack')
  expect(sample(105).x).toBeGreaterThan(200)
  expect(sample(130).x).toBeLessThan(sample(105).x - 5)
  expect(sample(179).pose).toBe('follow')
  expect(sample(240)).toEqual(atRest())
  for (let ms = 0; ms <= 240; ms += 0.5) {
    const f = sample(ms)
    expect(Math.abs(f.y)).toBeLessThan(10)
    const planted = { ...f, y: -80 }
    plant081(planted, girl)
    expect(planted.y).toBeCloseTo(f.y)
  }
})

test.each([30, 60, 120])('no duplicated contact at %i Hz', (hz) => {
  const pace = tempo08([fixture(1)], 240)
  expect(pace.duration).toBe(1060)
  expect(pace.frameAt(420)).toBeCloseTo(105)
  for (const speed of [1, 2])
    for (const damage of [7, 25]) {
      const clock = impactClock08()
      let prior = -1,
        hits = 0
      for (let i = 0; prior < 240 && i < 160; i++) {
        const now = (i * 1000) / hz
        const raw = pace.frameAt(now * speed)
        const f = raw < 105 ? raw : clock.sample(105, 240, raw, now, tier08(damage).stopMs)
        if (prior < 105 && f >= 105) hits++
        expect(f).toBeGreaterThanOrEqual(prior)
        prior = f
      }
      expect(hits).toBe(1)
      expect(prior).toBe(240)
    }
})

test.each([7, 25])('wall-time release, room and full return (%i)', (damage) => {
  const tier = tier08(damage)
  const sample = (age: number, room = 200, fixed = false, player = false) => {
    const f = atRest()
    const phase = phase081(tier, age, tier.stopMs, 0)
    recoil08(f, { tier, age, width: 940, unit: 1, room, fixed }, player, phase, false)
    return f
  }
  const peak = tier.stopMs + (damage === 25 ? 58 : 38)
  expect(sample(0).sy).toBeLessThan(1)
  expect(sample(tier.stopMs).x).toBe(0)
  expect(sample(peak).x).toBeCloseTo(tier.push)
  expect(sample(peak).y).toBeCloseTo(-tier.lift)
  expect(sample(peak, 9).x).toBeCloseTo(9)
  expect(sample(peak, 0).x).toBe(0)
  expect(sample(peak, 200, true).x).toBeCloseTo(tier.push * 0.12)
  expect(sample(peak, 200, false, true).x).toBeCloseTo(-tier.push)
  expect(sample(500)).toEqual(atRest())
})
test('non-final taps leave room for the next hit and preserve the shared profile', () => {
  const [first, last] = contacts073(fixture(2), 'boy')
  expect(first.realtime?.stopMs).toBeLessThanOrEqual(18)
  expect(first.vibration).toBe(0)
  expect(last.realtime?.stopMs).toBe(84)
  expect(tier08(25).stopMs).toBe(84)
})
test('no HP loss, no impulse. Preserve scripted exit and authored tilt', () => {
  const f = { ...atRest(), opacity: 0.6, rotate: -5, x: 40, y: -21 }
  const before = { ...f }
  const r = { tier: tier08(0), age: 0, width: 940, unit: 1, room: 200, fixed: false }
  recoil08(f, r, false, 0.3, false)
  expect(f).toEqual(before)
  recoil08(f, { ...r, tier: tier08(25) }, false, 1, true)
  expect(f).toEqual(before)
  recoil08(f, { ...r, tier: tier08(25) }, false, 0.3, true)
  expect(f.rotate).toBeCloseTo(5)
  expect(f.opacity).toBe(0.6)
  expect(f.x).toBeCloseTo(164)
})
test('the first cut of an interrupted combo cannot trigger the finisher', () => {
  const [first] = contacts073({ ...fixture(1), lastPart: false }, 'boy')
  expect(first.realtime?.stopMs).toBe(18)
  expect(first.vibration).toBe(0)
  expect(tier08(25).vibrationMs).toEqual([45, 26, 27])
})
