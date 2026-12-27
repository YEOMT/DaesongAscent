import milk from '../data071/milk071.json'
import visual from '../data07/visual07.json'
import festival from '../data06/visual06.json'
import { atRest, type FrameState } from '../ui/mintCassette/integration/mint'

export const durations = {
  ...festival.fxDurationMs,
  ...visual.fxDurationMs,
  kick071: 70,
  ring071: 148,
  pop071: 125,
}
export const milkMs = milk.poseMs
const milkMotion = {
  fx: 'kick071',
  anchorY: 226,
  contactMs: milkMs.kick,
  windupEndMs: milkMs.windup,
  recoverMs: milkMs.recover,
  exitMs: milkMs.exit,
}
export type Stroke = keyof typeof durations
type Motion = (typeof visual.motions)[keyof typeof visual.motions]
export function motion07(id: string): Motion | undefined {
  if (id === milk.actor) return milkMotion
  return Object.hasOwn(visual.motions, id) ? visual.motions[id as keyof typeof visual.motions] : undefined
}
export function subjectStroke(id: string) {
  const subject = id
    .split('_')
    .find((part) => Object.hasOwn(visual.subjects, part.slice(0, 2)))
    ?.slice(0, 2)
  return subject ? (visual.subjects[subject as keyof typeof visual.subjects].fx as Stroke) : undefined
}

function eased(value: number) {
  const n = Math.max(0, Math.min(1, value))
  return n * n * (3 - 2 * n)
}
// The weight shift uses the foot of the original drawing as pivot. Only the
// source crop changes when the extended arm, camera or clapper comes forward.
export function attack07(
  id: string,
  timing: Motion,
  ms: number,
  impact: number,
  pulse: number,
  reduced: boolean,
): FrameState {
  const f = atRest()
  const wind = impact === timing.contactMs ? timing.windupEndMs : Math.round(impact * 0.52)
  const end = impact === timing.contactMs ? timing.recoverMs : 240
  if (ms <= 0 || ms >= end) return f
  f.pose = ms >= wind && ms < end - 54 ? 'attack' : 'idle'
  if (reduced) return f
  const gather = Math.sin(Math.PI * Math.min(ms / wind, 1))
  const hit = eased((ms - wind) / (impact - wind)) * (1 - eased((ms - impact - 45) / (end - impact - 45)))
  const accent = eased((ms - impact + 18) / 18) * (1 - eased((ms - impact - 42) / 55))
  const drive = id === 'ethics' ? 9 : id === 'gradeHead' ? 7 : id === 'homeEc' ? 5 : 4
  const lean = id === 'social' ? 6 : id === 'gradeHead' ? 4 : id === 'lastBell' ? 8 : 2.7
  f.x = 3 * gather - drive * hit + 2 * pulse
  f.y = -2 * gather + 2 * accent + (id === 'social' ? 3 * hit : id === 'lastBell' ? -5 * hit : 0)
  f.rotate = lean * (0.62 * gather - hit) + 2 * pulse
  f.sy = 1 - 0.04 * accent
  return f
}
export function hit07(id: string, timing: Motion, ms: number, fatal: boolean, reduced: boolean): FrameState {
  const f = atRest()
  if (id === milk.actor) {
    f.pose = ms < milkMs.hurt ? 'hurt' : 'idle'
    const t = fatal ? eased((ms - milkMs.hurt) / milkMs.exit) : 0
    f.opacity = 1 - eased((t - 0.7) / 0.3)
    if (reduced) return f
    const hop = Math.sin(Math.PI * Math.min(1, ms / milkMs.hurt))
    f.x = 6 * hop + 53 * t
    f.y = -11 * hop - 47 * Math.sin(Math.PI * t) + 6 * t
    f.rotate = 9 * hop + 16 * t
    f.sx = f.sy = 1 - 0.86 * t
    return f
  }
  const t = eased((ms - 45) / timing.exitMs)
  const retreat = fatal && ms >= 90
  const object = id === 'gradCamera' || id === 'gradBanner' || id === 'lateSheets'
  const bell = id === 'lastBell'
  f.pose = retreat && !object ? 'idle' : 'hurt'
  if (fatal)
    f.opacity = reduced ? (ms < 45 ? 1 : ms >= 45 + timing.exitMs ? 0 : 0.38) : 1 - eased((t - 0.48) / 0.52)
  if (reduced) return f
  const recoil = eased(ms / 21) * (1 - eased((ms - 48) / 86))
  f.x = 4 * recoil
  f.sy = 1 - 0.04 * recoil
  f.rotate = (bell ? -7 : 3.4) * recoil
  if (!fatal) return f
  if (bell) {
    f.y = -255 * t
    f.rotate -= 6 * Math.sin(2 * Math.PI * t)
  } else if (object) {
    f.y = 18 * t
    f.sx = f.sy = 1 - 0.15 * t
    f.rotate += t * (id === 'gradBanner' ? -10 : 7)
  } else if (retreat) {
    const step = eased((ms - 90) / (timing.exitMs - 45))
    f.x = 18 * step
    f.y = -3 * Math.sin(Math.PI * step)
    f.rotate = -5 * Math.sin(Math.PI * step)
  }
  return f
}
