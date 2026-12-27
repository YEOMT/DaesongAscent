import { subjects } from '../data06/visual06.json'
import { atRest, recoil, type ActorID, type FrameState } from '../ui/mintCassette/integration/mint'
import { motion07 } from './dawn'
import type { Style073 } from './profiles073'

const clamp = (n: number) => Math.max(0, Math.min(n, 1))
function smooth(t: number) {
  const p = clamp(t)
  return p * p * (3 - 2 * p)
}

/** The actor and the effect share the same release instant, including on a skipped frame. */
export function flightMs073(id: string, actor: string, style: Style073, impact: number, spacing = 0) {
  const timed = motion07(actor)
  const festival = actor === 'math' ? subjects.MA : actor === 'art' ? subjects.AR : undefined
  const duration =
    timed && impact === timed.contactMs
      ? impact - timed.windupEndMs
      : festival && impact === festival.contactMs
        ? impact - festival.anticipationMs
        : actor === 'girl' || actor === 'boy'
          ? Math.round(impact * (style === 'melee' ? 0.44 : id === 'TE02' || style === 'arc' ? 0.69 : 0.62))
          : impact === 190
            ? 100
            : 50
  return Math.max(1, Math.min(duration, impact, spacing > 0 ? spacing - 1 : Infinity))
}

// Pivot at the foot. A few degrees send the shoulder back 3–5 local units
// without sliding the shoes away from the ground.
export function cast073(
  actor: 'boy' | 'girl',
  style: Style073,
  ms: number,
  release: number,
  impact: number,
  rest: number,
  pulse: number,
  reduced: boolean,
): FrameState {
  const f = atRest()
  if (ms <= 0 || ms >= rest) return f
  const guard = style === 'guard'
  const support = style === 'special' || style === 'status'
  const recover = smooth((ms - impact) / Math.max(1, rest - impact))
  if (guard) {
    if (actor === 'girl') f.pose = 'guard'
    if (reduced) return f
    const brace = smooth(ms / impact) * (1 - recover)
    f.sy -= 0.03 * brace
    f.rotate = -2 * brace
    return f
  }
  if (support) {
    f.rotate = reduced ? 0 : 1.8 * Math.sin((Math.PI * ms) / rest)
    return f
  }
  if (reduced) {
    if (ms >= impact && ms < impact + 70) f.pose = 'attack'
    return f
  }
  const lob = style === 'arc'
  const wind = Math.sin(Math.PI * clamp(ms / release))
  const extend = smooth((ms - release * 0.52) / Math.max(1, release * 0.48)) * (1 - recover)
  const snap = Math.sin(Math.PI * clamp((ms - release) / Math.max(1, impact - release + 24)))
  f.pose =
    ms < release
      ? actor === 'girl'
        ? 'windup'
        : 'idle'
      : recover < 0.67
        ? 'attack'
        : actor === 'girl' && recover < 0.91
          ? 'follow'
          : 'idle'
  f.rotate = -(lob ? 6 : 2.6) * wind + (lob ? -5 : 2) * extend - 2.1 * (snap + pulse)
  f.sy += (lob ? 0.033 : 0.012) * extend - 0.035 * wind - 0.018 * pulse
  return f
}

export function recoil073(
  id: ActorID,
  age: number,
  fatal: boolean,
  reduced: boolean,
  exit: number,
  pause: number,
  scale: number,
  style?: Style073,
) {
  const elapsed = fatal || reduced ? age : Math.max(0, age - pause)
  const f = recoil(id, elapsed, fatal, reduced, exit)
  if (!fatal && !reduced) {
    const down = style === 'arc'
    const pressure = style === 'wave'
    f.x *= scale * (down ? 0.54 : pressure ? 1.19 : 1)
    f.sx = 1 + (f.sx - 1) * scale * (down ? 1.5 : pressure ? -1.45 : 1)
    f.sy = 1 + (f.sy - 1) * scale * (down ? 1.82 : pressure ? -0.48 : 1)
  }
  return f
}
