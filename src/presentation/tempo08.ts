import data from '../data08/impact.json'
import type { Cut } from './timeline'
import type { FrameState } from '../ui/mintCassette/integration/mint'
import { flightMs073 } from './choreography073'
import { contacts073 } from './contact073'
import { attackPace } from './attackPace'

import type { Tier08 } from './impactFeedback'
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const base = data.meleeBaseMs

// Only the new campaign remaps the 0.7.6 storyboard. Enemy choreography and
// the flight from release to target retain their old 1x duration. No speed
// factor is applied here. The playback clock in scene.ts is the only scaler.
export function tempo08(cuts: readonly Cut[], duration: number) {
  const points = [{ frame: 0, time: 0 }]
  function span(frame: number, ms?: number) {
    const prev = points[points.length - 1]
    if (frame > prev.frame) points.push({ frame, time: prev.time + (ms ?? frame - prev.frame) })
  }
  for (const cut of cuts) {
    if (
      !cut.hits.some((h) => h.raw > h.disrupted) ||
      (cut.action.type !== 'CARD_PLAYED' && cut.action.type !== 'ENEMY_ACTED')
    )
      continue
    const groups = contacts073(cut, '')
    if (!groups.length) continue
    const { start, impact, end } = cut
    span(start)
    const first = groups[0],
      last = groups.at(-1)!
    if (cut.action.type === 'ENEMY_ACTED') {
      const old = attackPace([{ ...cut, start: 0, end: end - start }], end - start)
      if (cut.impact === 105 && cut.firstHit === 1) {
        span(first.at, 190)
        for (const group of groups.slice(1)) span(group.at, 130)
        span(last.at + 135, 210)
      } else span(end, old.duration)
      continue
    }
    const melee = first.style === 'melee' && !['PE04', 'PE06'].includes(cut.id)
    const flight = flightMs073(cut.id, 'boy', first.style, impact, groups.length > 1 ? cut.spacing : 0)
    const approach = cut.heavy
      ? 340
      : first.style === 'arc'
        ? 320
        : first.style === 'area'
          ? 300
          : first.style === 'melee'
            ? 250
            : 280
    span(melee ? start + impact * 0.35 : first.at - flight, base.windup)
    span(first.at, melee ? base.dash : (approach * flight) / impact)
    for (const group of groups.slice(1)) span(group.at, 155)
    // A fatal receiver can have a longer exit. It follows the last impact
    // directly; never insert an idle pose before a scripted retirement.
    const tail = Math.min(end - last.at, cut.heavy ? 330 : 135)
    span(last.at + tail * 0.7, base.contactIncludingStop)
    span(last.at + tail, base.return)
    span(end)
  }
  span(duration)
  return {
    duration: points.at(-1)!.time,
    frameAt(time: number) {
      if (time <= 0) return 0
      for (let i = 1; i < points.length; i++) {
        const b = points[i]
        if (time > b.time) continue
        const a = points[i - 1]
        return a.frame + ((time - a.time) * (b.frame - a.frame)) / (b.time - a.time)
      }
      return duration
    },
  }
}

// The first frame on which contact is painted starts real-time feedback.
// Time held is paid back inside the contact window, including on a speed
// change. Public progress never moves backwards or delays the next beat.
export function impactClock08() {
  const clocks = new Map<number, { start: number; held: number; last: number }>()
  function sample(at: number, until: number, ms: number, now: number, freeze: number) {
    let clock = clocks.get(at)
    if (!clock) {
      clock = { start: now, held: 0, last: now }
      clocks.set(at, clock)
    }
    const age = now - clock.start
    const span = until - at
    if (span <= 0 || ms >= until || !freeze) return ms
    if (age <= freeze) {
      clock.held = ms - at
      clock.last = now
      return at
    }
    if (clock.last < clock.start + freeze) {
      const portion = clamp((clock.start + freeze - clock.last) / Math.max(1, now - clock.last))
      clock.held += portion * (ms - at - clock.held)
      clock.last = now
    }
    return at + span * clamp((ms - at - clock.held) / Math.max(0.01, span - clock.held))
  }
  return { sample, age: (at: number, now: number) => now - (clocks.get(at)?.start ?? now) }
}

export function camera08(tier: Tier08, ms: number, width: number, direction: number) {
  const k = tier.decayMs ? clamp(ms / tier.decayMs) : 1
  const scale = width / data.referenceStage[0]
  const fade = (1 - k) ** 2
  return {
    x: direction * tier.shake * scale * fade * Math.cos(6 * Math.PI * k),
    y: -tier.shake * scale * 0.42 * fade * Math.cos(9 * Math.PI * k),
    zoom: 1 + (tier.zoom - 1) * (1 - ease((ms - tier.stopMs) / Math.max(1, tier.decayMs - tier.stopMs))),
  }
}
export type Response08 = {
  tier: Tier08
  age: number
  width: number
  room: number
  unit: number
  fixed: boolean
}
export function recoil08(frame: FrameState, r: Response08, player: boolean, t: number, fatal: boolean) {
  const { tier, room, width, unit, fixed } = r
  if (fatal && t >= 1) return
  const fraction = width / data.referenceStage[0] / Math.max(0.01, unit)
  const distance = Math.min(room, tier.push * fraction * (fixed ? 0.12 : 1))
  const jump = ease(t / 0.3) * (1 - ease((t - 0.32) / 0.51))
  const land = Math.sin(Math.PI * clamp((t - 0.74) / 0.26))
  const squash =
    (tier.minLoss >= 25 ? 0.17 : tier.minLoss >= 15 ? 0.098 : 0.035) * (1 - ease(t / 0.34) + 0.34 * land)
  frame.x = (fatal ? frame.x : 0) + (player ? -1 : 1) * distance * jump
  frame.y =
    (fatal ? frame.y : 0) - tier.lift * fraction * (fixed ? 0.18 : 1) * Math.sin(Math.PI * ease(t / 0.81))
  frame.rotate = (fatal ? frame.rotate : 0) + (player ? -1 : 1) * Math.min(9, distance * 0.09) * jump
  if (!fatal || t < 0.6) {
    frame.sx = 1 + squash
    frame.sy = 1 - squash
  }
}
