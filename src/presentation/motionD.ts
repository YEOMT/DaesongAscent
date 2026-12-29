import type { FrameState } from '../ui/mintCassette/integration/mint'
import type { Style073 } from './profiles073'
import { plant081 } from './ground081'
import { facultyD } from './teacherD'

const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const bell = (x: number) => Math.sin(Math.PI * clamp(x))

// All 28 declared melee cards. The prop and VFX are still owned by the card.
export const strokesD: Readonly<Record<string, string>> = {
  BA01: 'pen',
  BA03: 'slam',
  EN11: 'jab',
  KO01: 'mark',
  KO09: 'sweep',
  AR09: 'slap',
  AR15: 'sweep',
  PE01: 'rush',
  PE04: 'land',
  PE05: 'kick',
  PE06: 'land',
  PE09: 'whip',
  PE14: 'counter',
  PE15: 'kick',
  PE17: 'rush',
  SC04: 'counter',
  SC08: 'slam',
  SC09: 'slam',
  TE15: 'hammer',
  TE18: 'jab',
  HI11: 'mark',
  HO02: 'slap',
  HO03: 'jab',
  HO08: 'sweep',
  ET17: 'counter',
  SO16: 'rush',
  ET_PE: 'jab',
  HI_KO: 'mark',
}
export const strokeD = (id: string) => (Object.hasOwn(strokesD, id) ? strokesD[id] : 'jab')
export function castD(
  f: FrameState,
  girl: boolean,
  style: Style073,
  ms: number,
  release: number,
  impact: number,
  rest: number,
  pulse: number,
) {
  if (ms <= 0 || ms >= rest || !['shot', 'area', 'wave', 'arc'].includes(style)) return
  const wind = ease(ms / Math.max(1, release)) * (1 - ease((ms - release) / Math.max(1, impact - release)))
  const fire = ease((ms - release * 0.7) / Math.max(1, 0.3 * release))
  const recovery = clamp((ms - impact) / (rest - impact))
  const leave = 1 - ease((recovery - 0.09) / 0.79)
  const snap = (bell((ms - release) / Math.max(1, impact - release + 20)) + pulse) * leave
  const front = fire * leave
  const strength = girl ? 0.91 : 1.06
  if (style === 'shot') {
    f.x += (-6 * wind - 11 * snap + 4 * front) * strength
    f.rotate += -2.6 * wind + 3.5 * front - 3.2 * snap
    f.sx += 0.035 * snap
  } else if (style === 'arc') {
    f.x += (-11 * wind + 9 * front - 4 * pulse) * strength
    f.rotate += 4.6 * front - 1.8 * wind + 3 * snap
    f.sy += 0.035 * front - 0.048 * wind
  } else if (style === 'wave') {
    f.x += (-7 * wind + 13 * front - 6 * snap) * strength
    f.rotate += 3.6 * front - 2.4 * wind
    f.sx += 0.036 * front + 0.023 * snap
    f.sy -= 0.044 * wind
  } else {
    const press = bell((ms - impact + 38) / 110)
    f.x += 4 * front - 6 * wind
    f.rotate += -3 * wind + 3.5 * front
    f.sx += 0.044 * press
    f.sy -= 0.072 * press + 0.027 * wind
  }
  plant081(f, girl)
}

export function meleeD(
  f: FrameState,
  id: string,
  girl: boolean,
  ms: number,
  impact: number,
  rest: number,
  pulse: number,
) {
  const mode = strokeD(id)
  const a = ms / impact
  const t = clamp((ms - impact) / Math.max(1, rest - impact))
  const load = ease(a / 0.35) * (1 - ease((a - 0.35) / 0.35))
  const drive = ease((a - 0.4) / 0.6) * (1 - ease(t / 0.65))
  const big = ['slam', 'hammer', 'land'].includes(mode)
  const sweep = ['whip', 'mark', 'sweep', 'slap'].includes(mode)
  f.x -= (big ? 12 : mode === 'counter' ? 16 : 7) * load
  f.rotate += -(sweep ? 4 : big ? 5.3 : 3.4) * load + (sweep ? 5 : mode === 'rush' ? 8 : 3.3) * drive
  f.sx += (big ? 0.063 : 0.033) * drive - 0.022 * pulse
  f.sy -= (big ? 0.053 : 0.024) * load + (big ? 0.064 : 0.016) * drive
  if (mode === 'whip') f.rotate -= 6 * pulse
  if (mode === 'jab' || mode === 'counter') f.rotate += (girl ? 0.4 : 2) * drive
}

// Separate upper-body follow-through from scripted jumps and tool placement.
export function enemyD(
  f: FrameState,
  actor: string,
  style: Style073,
  ms: number,
  impact: number,
  rest: number,
  pulse: number,
) {
  if (ms <= 0 || ms >= rest || !['shot', 'wave', 'arc', 'area', 'melee'].includes(style)) return
  const a = ms / impact
  const t = clamp((ms - impact) / Math.max(1, rest - impact))
  const boss = facultyD(actor)
  const still = ['speaker', 'gradBanner', 'gradCamera', 'lastBell', 'stand'].includes(actor)
  const force = boss ? 1 : 0.66
  const load = bell(a / 0.93) * force
  const throwAt = ease((a - 0.42) / 0.58) * (1 - ease(t / 0.62)) * force
  const recoil = bell(t / 0.52) * force + pulse * 0.56
  const angle = style === 'arc' ? 5.2 : style === 'area' ? 3.8 : style === 'wave' ? 2.4 : 3.2
  f.x += (still ? 0.06 : 1) * (9 * load - 12 * throwAt + 9 * recoil)
  f.rotate += (still ? 0.55 : 1) * (angle * load - angle * throwAt + 2.6 * recoil)
  f.sy -= 0.055 * load + (style === 'area' ? 0.07 : 0.016) * throwAt
  f.sx += 0.032 * load + 0.035 * throwAt - 0.021 * recoil
}

// Class differences are multiplicative and cannot defeat the room or fixed-object bounds.
export function responseD(style: Style073 | undefined, final = true) {
  const tap = final ? 1 : 0.52
  const [slide, rise, lean, compression] =
    style === 'arc'
      ? [0.68, 0.44, 0.75, 1.21]
      : style === 'wave'
        ? [1, 0.26, 0.64, 0.72]
        : style === 'area'
          ? [0.72, 1.24, 0.9, 1.1]
          : style === 'shot'
            ? [0.9, 0.56, 1.13, 0.82]
            : [1, 1, 1, 1]
  return {
    slide: slide * tap,
    rise: rise * tap,
    lean: lean * tap,
    compression: compression * (final ? 1 : 0.72),
  }
}
