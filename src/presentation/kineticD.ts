import { clamp, g, p, e, ink, paper, coral, gold, mint } from './v076/ink'
import type { Style073 } from './profiles073'
import { teacherD, facultyD } from './teacherD'
import { strokeD } from './motionD'

const pair = (fn: (k: number) => string) => fn(-1) + fn(1)
const line = (d: string, c: string, w: number) => p(d, 'none', ink, w + 2.8) + p(d, 'none', c, w)
const splinter = p('M-7 -3L8 -1 -4 3Z', paper, ink, 1.5)
const arc = (color: string) => p('M-35 -9Q0 13 35 -9Q0 24 -35 -9Z', color, ink, 1.8)

// Ground cues read differently from a shot crossing the torso. They live in
// the effects plane, never on the HUD or in a second damage event.
export function contactD(
  style: Style073,
  id: string,
  t: number,
  level: number,
  beat: number,
  final: boolean,
  reverse: boolean,
) {
  if (
    !level ||
    t < 0 ||
    t >= 0.75 ||
    id === 'BA01' ||
    !['shot', 'arc', 'melee', 'area', 'wave'].includes(style)
  )
    return ''
  const k = clamp(t / 0.75),
    u = k * (2 - k),
    scale = (0.61 + level * 0.095) * (final ? 1 : 0.76)
  const flip = beat % 2 ? -1 : 1
  let body: string
  if (style === 'arc' || style === 'area') {
    const big = style === 'area'
    const r = 12 + u * (big ? 67 : 38)
    body =
      e(0, 0, r, r * 0.23, 'none', big ? gold : paper, 3.8 - 2.3 * k) +
      pair((j) => g(j * (r - 3), -3 - 14 * u, arc(big ? coral : mint), j * (big ? -52 : -28), 0.6, 0.92)) +
      (big
        ? pair((j) => g(j * (16 + u * 26), -6 - 42 * u, splinter, j * 75))
        : g(0, -45 + 19 * u, line('M-8 -8L0 2 8 -8', gold, 3), 0, 0.93))
  } else if (style === 'wave') {
    body = pair((j) => g((13 + 40 * u) * j, 0, line('M-8 -37Q20 0 -8 37', mint, 3.4), 0, j, 0.55 + 0.65 * u))
  } else if (style === 'shot') {
    body =
      pair((j) => g(15 + u * 45, j * (6 + u * 13), splinter, j * 18, 1.38 - u * 0.55)) +
      g(-23 + 20 * u, 0, p('M-25 -1L-1 -4 31 0 -1 4Z', paper, ink, 1.8))
  } else {
    const stroke = strokeD(id)
    const slam = ['slam', 'hammer', 'land'].includes(stroke)
    const cut = ['whip', 'mark', 'sweep', 'slap'].includes(stroke)
    body = slam
      ? g(0, 9 + 10 * u, arc(gold), 0, 0.91 + 0.42 * u) +
        pair((j) => g(j * (18 + 21 * u), -5 - u * 11, splinter, j * 47))
      : cut
        ? g(0, 3, line('M-27 -29Q40 -7 -10 36', coral, 4), flip * (20 + u * 53), 0.74 + 0.39 * u)
        : pair((j) =>
            g(
              -44 + 24 * u,
              j * (12 + u * 10),
              line('M-26 0H6', stroke === 'rush' ? gold : paper, 3),
              -j * 14,
            ),
          )
  }
  return g(0, 0, body, 0, reverse ? -scale : scale, scale, 1 - k)
}

const hard = new Set(['taxi', 'scooter', 'cleat', 'broom', 'senior', 'gradBanner'])
const critter = new Set(['hornet', 'piece', 'candy', 'pollock', 'milk071'])
export function approachD(
  actor: string,
  move: string,
  style: Style073,
  phase: number,
  power: number,
  dx: number,
  dy: number,
  beat: number,
  beforeLaunch = 1,
) {
  if (facultyD(actor)) return teacherD(actor, move, phase, power, dx, dy, beat, beforeLaunch)
  if (phase >= 0 || phase < -1) return ''
  const t = 1 + phase,
    s = clamp(t * 3.4) * clamp((1 - t) * 5.5)
  const c = hard.has(actor) ? coral : critter.has(actor) ? mint : gold
  const body =
    style === 'melee'
      ? pair((j) => g(24 + t * 19, j * 11, line('M0 0H27', c, 3), j * 11))
      : style === 'arc'
        ? g(0, -t * 16, arc(c), 180, 0.64)
        : style === 'wave'
          ? pair((j) => g(-15 - j * 7, 0, line('M2 -13Q-11 0 2 13', c, 2.5)))
          : style === 'area'
            ? g(dx, dy + 30, e(0, 0, 12 + 20 * t, 4 + 5 * t, 'none', c, 3))
            : pair((j) => g(-2, j * (15 - 9 * t), p('M-15 0L6 -4 3 3Z', c, ink, 1.6), -j * 21))
  return g(0, 0, body, 0, 0.86, 0.86, s)
}
