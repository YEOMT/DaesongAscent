import data from '../data08/impact.json'
import type { Cut } from './timeline'
import type { FrameState } from '../ui/mintCassette/integration/mint'
import { flightMs073 } from './choreography073'
import { contacts073 } from './contact073'
import { responseD, strokeD } from './motionD'
import { facultyD } from './teacherD'
import type { Style073 } from './profiles073'

import type { Tier08 } from './impactFeedback'
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const base = data.meleeBaseMs

// Only the new campaign remaps the 0.7.6 storyboard. Attacks share a single
// clock. A boss has a longer tell and a quick release. No speed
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
    const actor = cut.actingKind ?? ''
    const groups = contacts073(cut, actor)
    if (!groups.length) continue
    const { start, impact, end } = cut
    span(start)
    const first = groups[0],
      last = groups.at(-1)!
    if (cut.action.type === 'ENEMY_ACTED') {
      const boss = facultyD(actor),
        heavy = cut.heavy
      const fly = flightMs073(cut.id, actor, first.style, impact, groups.length > 1 ? cut.spacing : 0)
      const prep = first.style === 'melee' ? impact * 0.35 : Math.max(1, impact - fly)
      const alert = boss ? (heavy ? 405 : 305) : heavy ? 274 : 168
      const travel =
        first.style === 'melee'
          ? 94
          : first.style === 'arc'
            ? 219
            : first.style === 'area'
              ? 193
              : first.style === 'wave'
                ? 185
                : 153
      span(start + prep, cut.firstHit > 1 ? 90 : alert)
      span(first.at, travel)
      for (const group of groups.slice(1)) span(group.at, boss ? 181 : 146)
      const tail = Math.min(end - last.at, heavy ? 330 : Math.max(135, impact))
      if (tail > 0) span(last.at + tail, Math.max(tail, boss ? (heavy ? 495 : 408) : heavy ? 399 : 308))
      span(end)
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
    const kind = strokeD(cut.id)
    const lead = melee
      ? kind === 'pen'
        ? base.windup
        : ['hammer', 'slam'].includes(kind)
          ? 366
          : kind === 'rush'
            ? 232
            : 273
      : first.style === 'shot'
        ? 235
        : first.style === 'arc'
          ? 286
          : first.style === 'wave'
            ? 260
            : base.windup
    span(melee ? start + impact * 0.35 : first.at - flight, lead)
    span(first.at, melee ? base.dash : (approach * flight) / impact)
    for (const group of groups.slice(1)) span(group.at, first.style === 'wave' ? 166 : melee ? 179 : 155)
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
  stopMs?: number
  style?: Style073
  final?: boolean
}

// Pose, dust and the first compression use the same time origin. A real-time
// release avoids slow, weightless knockback. A short combo can compress it.
export function phase081(tier: Tier08, age: number, stop: number, cutProgress: number) {
  const after = Math.max(0, age - stop)
  const peak = tier.minLoss >= 25 ? 58 : tier.minLoss >= 15 ? 48 : 38
  const settle = tier.minLoss >= 25 ? 188 : tier.minLoss >= 15 ? 154 : 124
  const phase = 0.3 * clamp(after / peak) + 0.7 * clamp((after - peak) / settle)
  return Math.max(phase, clamp(cutProgress))
}

export function recoil08(frame: FrameState, r: Response08, player: boolean, t: number, fatal: boolean) {
  const { tier, room, width, unit, fixed } = r
  if (t >= 1 || !tier.minLoss) return
  const fraction = width / data.referenceStage[0] / Math.max(0.01, unit)
  const response = responseD(r.style, r.final)
  const distance = Math.min(Math.max(0, room), tier.push * fraction * (fixed ? 0.12 : 1) * response.slide)
  const sign = player ? -1 : 1
  const heavy = tier.minLoss >= 25
  const force = heavy ? 1 : tier.minLoss >= 15 ? 0.72 : tier.minLoss >= 7 ? 0.46 : 0.28
  const launch = 1 - (1 - clamp(t / 0.3)) ** 2
  const push = launch * (1 - ease((t - 0.3) / 0.7))
  const land = Math.sin(Math.PI * clamp((t - 0.71) / 0.29))
  const lift = launch * (1 - ease((t - 0.3) / 0.48))
  const compress = 1 - ease(t / 0.24)
  const squash = response.compression * force * (0.15 * compress - 0.055 * lift + 0.048 * land)
  // Retain custom rotation and squash (milk, teachers and stage objects).
  // Keep a KO's own flight/exit, including opacity, independent of the kick.
  const tilt = response.lean * (fixed ? 4.5 : 10) * force * (push - 0.22 * land)
  frame.x = (fatal ? frame.x : 0) + sign * distance * push
  frame.y = (fatal ? frame.y : 0) - tier.lift * fraction * (fixed ? 0.18 : response.rise) * lift
  frame.rotate += sign * tilt
  frame.sx *= 1 + squash
  frame.sy *= 1 - squash
}
