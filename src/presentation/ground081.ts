import { atRest, type FrameState, type Pose } from '../ui/mintCassette/integration/mint'

// Outer soles on the shipped 256-unit girl / boy076 sheets, after src -> dst.
// Use two contacts: the lower shoe changes when the weight moves forward.
type Shoes = Record<Pose, [number, number, number, number]>
const girlSoles: Shoes = {
  idle: [93, 225.68, 149, 225.24],
  windup: [69, 225.68, 197, 225.68],
  attack: [55, 224.36, 187, 225.24],
  follow: [63, 225.68, 181, 225.68],
  guard: [58, 225.68, 183, 225.68],
  hurt: [82, 225.68, 191, 225.68],
}
const boySoles: Shoes = {
  idle: [85, 227, 160, 226.12],
  windup: [55, 227, 168, 224.79],
  attack: [32, 227, 167, 225.67],
  follow: [70, 227, 182, 226.56],
  guard: [66, 227, 183, 224.35],
  hurt: [90, 227, 191, 225.67],
}
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))
export function plant081(f: FrameState, girl: boolean) {
  const soles = girl ? girlSoles : boySoles
  const [ax, ay, bx, by] = soles[f.pose]
  const angle = (f.rotate * Math.PI) / 180
  const y = (x: number, h: number) => (x - 128) * f.sx * Math.sin(angle) + (h - 227) * f.sy * Math.cos(angle)
  f.y = soles.idle[1] - 227 - Math.max(y(ax, ay), y(bx, by))
}

// The reference nib is the extended drawing, even when the wrist retracts.
// Otherwise the pose swap can make the whole body chase a moving endpoint.
export function pen081(
  girl: boolean,
  ms: number,
  impact: number,
  rest: number,
  targetX: number,
  tip: readonly number[],
) {
  const f = atRest()
  if (ms <= 0 || ms >= rest) return f
  const a = ms / impact
  const t = clamp((ms - impact) / (rest - impact))
  const dash = clamp((a - 0.35) / 0.65)
  const load = ease(a / 0.35) * (1 - ease(dash / 0.7))
  const drive = ease(dash) * (1 - ease((t - 0.37) / 0.63))
  const extension = ease((dash - 0.22) / 0.78) * (1 - ease(t / (girl ? 0.48 : 0.35)))
  const snap = ease(t / 0.14) * (1 - ease((t - 0.17) / 0.68))
  const angle = girl ? 2.3 : 3.4
  const wide = girl ? 0.034 : 0.072
  const tuck = girl ? 0.032 : 0.047
  const rad = (angle * Math.PI) / 180
  const nib = 128 + (tip[0] - 128) * (1 + wide) * Math.cos(rad) - (tip[1] - 227) * (1 - tuck) * Math.sin(rad)
  f.pose =
    a < 0.025
      ? 'idle'
      : dash < (girl ? 0.47 : 0.39)
        ? 'windup'
        : t < (girl ? 0.24 : 0.32)
          ? 'attack'
          : t < 0.89
            ? 'follow'
            : 'idle'
  // Leave the hand in front of the enemy silhouette. The arc spans the inset.
  f.x =
    Math.max(0, targetX - nib - (girl ? 57 : 39)) * drive - (girl ? 12 : 19) * load - (girl ? 8 : 14) * snap
  f.rotate = -(girl ? 4.2 : 6.4) * load + angle * extension - (girl ? 1.2 : 2.5) * snap
  f.sx += 0.027 * load + wide * extension - 0.016 * snap
  f.sy -= (girl ? 0.065 : 0.094) * load + tuck * extension - 0.016 * snap
  plant081(f, girl)
  return f
}
