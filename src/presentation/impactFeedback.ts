import data from '../data08/impact.json'
import type { FrameState } from '../ui/mintCassette/integration/mint'
import type { Style073 } from './profiles073'

// Distance uses the actor's 256-unit canvas. Camera travel uses CSS pixels.
// Only direct HP loss selects a tier. Guard, overkill and card rarity add nothing.
const tiers = [
  { level: 1, push: 8, flash: 30, light: 0.29, stop: 24, buzz: 8, size: 0.83, pop: 0.06 },
  { level: 2, push: 19, flash: 43, light: 0.5, stop: 36, buzz: 13, size: 1, pop: 0.15 },
  { level: 3, push: 35, flash: 56, light: 0.74, stop: 56, buzz: 25, size: 1.17, pop: 0.28 },
  { level: 4, push: 50, flash: 64, light: 0.92, stop: 64, buzz: 38, size: 1.31, pop: 0.43 },
] as const
export type Tier08 = (typeof data.tiers)[number]
export const tier08 = (loss: number) => data.tiers.findLast((t) => loss >= t.minLoss) ?? data.tiers[0]
export type Impact = {
  level: 1 | 2 | 3 | 4
  push: number
  flash: number
  light: number
  stop: number
  buzz: number
  size: number
  pop: number
}
export function impact08(loss: number): Impact | undefined {
  const tier = tier08(loss),
    shape = impactOf(loss)
  return shape
    ? { ...shape, push: tier.push, flash: tier.flashMs, stop: tier.stopMs, buzz: tier.vibrationMs[0] ?? 0 }
    : undefined
}
export function impactOf(loss: number): Impact | undefined {
  return loss > 0 ? tiers[loss >= 25 ? 3 : loss >= 15 ? 2 : loss >= 7 ? 1 : 0] : undefined
}

const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

// Fade on the struck cutout alone. Keep a dark edge through the brightest frame.
export function hitFlash(impact: Impact, progress: number, last: boolean) {
  const k = (1 - smooth((progress - 0.28) / 0.72)) * impact.light * (last ? 1 : 0.45)
  return `contrast(${1 - 0.75 * k}) brightness(${1 + 1.03 * k}) saturate(${1 - 0.62 * k}) drop-shadow(0 0 ${2.8 * k}px #ff9457)`
}

// Alter the original pose and shadow together. The pose, opacity and retirement
// clock of the milk carton, bosses, etc. still belong to the character sheet.
export function knockback(
  frame: FrameState,
  profile: Impact,
  player: boolean,
  style: Style073 | undefined,
  age: number,
  pause: number,
  windowMs: number,
  fatal: boolean,
  final: boolean,
) {
  const t = (age - pause) / Math.max(1, windowMs - pause)
  if (t <= 0 || t >= 1) return
  const dir = player ? -1 : 1
  const down = style === 'arc' || style === 'area'
  const kick = smooth(t / 0.24) * (1 - smooth((t - 0.28) / 0.72))
  const settle = Math.sin(Math.PI * smooth((t - 0.68) / 0.32))
  const weight = (final ? 1 : 0.56) * (fatal ? 0.48 : 1)
  const distance = profile.push * weight * (down ? 0.87 : 1)
  const lift = Math.sin(Math.PI * smooth(t / 0.77))
  // Preserve the authored hops and exits. Replace the old fixed horizontal
  // displacement during a normal hit so it cannot add up across a combo.
  frame.x = (fatal ? frame.x : 0) + dir * distance * (kick - 0.065 * settle)
  frame.y -= distance * (down ? 0.06 : 0.18) * lift
  frame.rotate += dir * (kick - 0.16 * settle) * profile.push * 0.125 * weight
  const squash = (down ? 0.075 : 0.045) * profile.light * (kick - 0.36 * settle) * weight
  frame.sx += squash
  frame.sy -= squash
}
