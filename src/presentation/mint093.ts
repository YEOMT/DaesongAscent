import type { CombatState } from '../core'
import type { Cut } from './timeline'
import type { prepare076 } from './v076/stage'
import { box, clamp, coral, e, g, gold, ink, l, mint, p, paper, shadow } from './v076/ink'

type Draw = NonNullable<ReturnType<typeof prepare076>>
type Stroke = {
  x: number
  y: number
  ground: number
  floor: number
  reach: number
  span: number
  t: number
  after: number
  unit: number
  index: number
  broken: boolean
  count: number
  handX: number
  handY: number
  discounted: number
  values: number[]
}
type Art = (beat: Stroke) => string
const chain = (n: number, line: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => line(i)).join('')
const around = (n: number, shape: string) => chain(n, (i) => g(0, 0, shape, (360 * i) / n))
const arch = (t: number) => 4 * t * (1 - t)
const orbit = (r: number, n: number, shape: string) => around(n, g(0, -r, shape))
const ring = (x: number, y: number, r: number, c = gold) =>
  e(x, y, r, 0.28 * r, 'none', ink, 5) + e(x, y, r, 0.28 * r, 'none', c, 2)
const star = p('M0-10L3-3 10 0 3 3 0 10-3 3-10 0-3-3Z', gold, ink, 1.7)
const burst = (t: number, shape = star, n = 5) =>
  t ? g(0, 0, orbit(15 + 27 * t, n, shape), 22 * t, 1, 1, 1 - t) : ''
const ball = (fill = paper) =>
  e(0, 0, 12, 12, fill) + p('M-11-4Q14-5 5 11M0-12Q-5 10-10 5M1 0L11-6', 'none', ink, 1.8)
const volley = ball(mint)
const basket = ball(coral)
const rim =
  p('M-20 0L-10 22H10L20 0M-12 0L5 21M0 0L13 15M10 0L-8 22M0 0L-12 15', paper, ink, 2) + ring(0, 0, 20, coral)
const cone = p('M-12 2L-5-26H5L12 2Z', coral) + l(-7, -12, 7, -12, paper, 5) + box(-15, -2, 30, 6, gold)
const shield =
  p('M-17-12L0-18 17-12V0Q16 12 0 21Q-16 13-17 0Z', mint) +
  p('M-10-7L0-11 10-7V1Q9 7 0 13Q-10 7-10 1Z', paper, ink, 2)
const board =
  box(-22, -26, 44, 52, paper, 4) +
  box(-11, -29, 22, 7, mint) +
  chain(4, (i) => l(-14, i * 8 - 12, i === 3 ? 3 : 14, i * 8 - 12, shadow, 2))
const page =
  box(-20, -23, 40, 46, gold, 3) + chain(4, (i) => l(-12 + 8 * i, -16, -12 + 8 * i, i === 2 ? 5 : 15, ink, 2))
const stamp = box(-10, -10, 20, 20, paper, 2, coral) + p('M-5-7V6H5V-6H0V3M-4-2H5', 'none', coral, 2)
const print = (x: number, y: number, t: number) => (t > 0.68 ? g(x, y, stamp, -15, 1 + (1 - t) * 2) : '')
const ruler =
  box(-40, -6, 80, 12, gold, 1) + chain(15, (i) => l(-35 + i * 5, -5, -35 + i * 5, i % 2 ? 3 : 0, ink, 1.4))
const fence =
  p('M-30 12V-38M30 12V-38M-30-33H30V-8H-30Z', paper) +
  chain(5, (i) => l(i * 10 - 20, -31, i * 10 - 20, -9, shadow, 1.5)) +
  l(-29, -20, 29, -20, shadow, 2)
const track = (x: number, y: number, t: number, height: number, shape: string) =>
  g(x * t, y * t - height * arch(t), shape, t * 310)
const bat = p('M0-7H26Q33-7 33 0Q33 7 26 7H0L-18 3H-32V-3H-18Z', gold) + l(-30, 0, -20, 0, ink, 4)
const arrow = p('M-14 1L0-13 14 1H6V14H-6V1Z', coral)
const shuttle =
  p('M-6 3L-16-17Q-10-26 0-20Q10-26 16-17L6 3Z', paper) +
  p('M0 1L-7-20M0 1L7-20', 'none', shadow, 2) +
  e(0, 4, 8, 7, gold)
const map =
  box(-28, -21, 56, 42, gold, 6) +
  p('M-25 8L-18-3-19-16 0-17 5-8 15-12 24 1 12 14-4 7-12 18Z', mint, shadow, 2)
const stain = e(0, 0, 6, 5, ink) + e(4, 5, 2, 2, ink, 'none')
const fruit = box(-13, -20, 26, 40, paper, 2) + l(-7, -10, 8, -10) + l(-7, -3, 4, -3) + e(1, 10, 6, 6, coral)
const chalk = (v: number) =>
  '<text x="0" y="6" text-anchor="middle" font-size="18" font-weight="900" stroke="none" fill="' +
  ink +
  '">' +
  v +
  '</text>'
const lamp =
  p('M-18 7H18L14-6H-14Z', gold) +
  p('M0-6Q-13-5-9-23L-5-18L0-36Q10-30 7-20L11-25Q14-5 0-6', coral) +
  e(1, -14, 4, 7, gold, 'none')
const waist =
  box(-14, -20, 28, 40, mint) +
  p('M-10-17L10 17H-10L10-17Z', paper) +
  box(-18, -23, 36, 6, gold) +
  box(-18, 17, 36, 6, gold)
const hands =
  box(-12, -6, 24, 20, gold) +
  chain(4, (i) => box(-14 + i * 7, -13, 7, 16, paper, 3, ink, 2)) +
  g(-11, 3, box(-5, -7, 12, 19, paper), 34)
const wheel =
  e(0, 0, 24, 24, coral) + e(0, 0, 18, 18, gold) + around(8, l(0, 0, 0, -18)) + e(0, 0, 6, 6, mint)
const smoke = (t: number, i: number) =>
  g(12 * Math.sin(i + 3 * t), -11 * i - 15 * t, e(0, 0, 6 + i, 5 + i, paper), 0, 1, 1, 1 - i * 0.15)
const quill = p('M-8 12L-5-9Q1-18 11-16L6 2L-8 12', paper) + l(1, -4, -12, 18)
const stampBook = box(-22, -24, 44, 48, shadow, 4) + box(-15, -20, 13, 28, paper, 1) + l(-8, -15, -8, 3)
const sports: Record<string, Art> = {
  PE01: ({ x, y, ground, floor, t, after }) =>
    g(-14, ground, cone) +
    g(x + 14, floor, cone) +
    g(
      x * t,
      ground + (floor - ground) * t - 8,
      p('M-34-5H-10V-13L5 0-10 13V5H-34Z', mint),
      0,
      after > 0.02 ? -1 : 1,
      1,
    ) +
    g(x * (1 - after), y, after ? l(0, 0, x * after, 0, gold, 4) : ''),
  PE02: ({ x, y, t, after }) =>
    g(x, y, board + print(8, 9, t), -10, t) + ring(0, 4, 36 * t + 26 * after, mint),
  PE03: ({ t, after }) =>
    g(14, 5, p('M-20 1L17-6M-18 8L19 1', 'none', ink, 5) + p('M-20 1L17-6M-18 8L19 1', 'none', gold, 2)) +
    track(64, -10, t, 22, volley) +
    g(64, -10, burst(after, star, 3)),
  PE04: ({ x, y, floor, t, after }) =>
    g(x * 0.58, floor, fence) +
    g(
      x * t,
      y * t - 88 * (1 - t),
      l(-33, -28, 2, 0, ink, 8) + l(-33, -28, 2, 0, coral, 4) + g(0, 0, volley, 460 * t),
    ) +
    (after ? ring(x, floor, 65 * after) + g(x, y, burst(after)) : ''),
  PE05: ({ t, after }) =>
    g(7, -70 * (1 - (1 - t) ** 3), g(0, 0, volley, 126 * t) + burst(after, star, 4)) +
    g(7, -22, p('M-3 20Q-8 0 0-17M4 12L7-8', 'none', mint, 4)),
  PE06: ({ x, ground, floor, t, after, broken }) =>
    g(
      x * t,
      ground + (floor - ground) * t - 6,
      chain(6, (i) => g(-i * 9, -Math.sin(i + t) * 9, p('M0 0L-13-15-9 0Z', mint), 20 * i)) +
        l(-48, 0, 7, 0, gold, 5),
    ) + g(x + 45 * after, floor - 15, shield, after * 80, 1, 1, broken ? 1 - after : 1),
  PE07: ({ ground, t, after }) =>
    g(0, ground, box(-55 * t, -5, 110 * t, 10, mint) + e(55 * t, 0, 8, 8, mint)) +
    g(-24, -32 * t, arrow + burst(after)),
  PE08: ({ x, y, t, after }) =>
    g(x, y - 43, box(-15, -15, 30, 27, ink) + box(-6, -10, 12, 18, 'none', 4, t === 1 ? coral : gold)) +
    track(x, y + after * 42, t, 83, basket) +
    g(x, y, rim + burst(after)),
  PE09: ({ x, y, ground, t }) =>
    l(13, ground, 13, ground - 33) +
    l(0, ground, 26, ground) +
    g(0, ground - 35, bat, -85 + 120 * t) +
    g(15 + (x - 15) * t, (ground - 33) * (1 - t) + y * t, l(-42, 0, 0, 0, coral, 5) + ball(), 0, 0.8),
  PE10: ({ x, y, t, after }) => g(x * t, y * t - 100 * (1 - t), shuttle + burst(after, quill, 4), -37),
  PE11: ({ t }) =>
    g(
      0,
      26 * arch(t) - 19 * t,
      hands + chain(2, (i) => l(-5 + i * 10, -22, -5 + i * 10, -34, coral, 5)),
      10,
      1 + t * 0.4,
    ),
  PE12: ({ t }) =>
    g(
      75 - 130 * t,
      -29,
      chain(6, (i) => l(20 + i * 8, 0, 23 + i * 8, 0, ink, 3)) + g(0, 0, ball(coral), t * 280),
    ),
  PE13: ({ handX, handY, t, after }) =>
    g(handX, handY, fruit + burst(after)) +
    g(handX * t, handY * t + 35 * Math.sin(Math.PI * t * 2), ball(gold), t * 540),
  PE14: ({ x, ground, floor, t, after }) =>
    g(0, ground, l(0, -10, 0, 10, ink, 5)) +
    g(x * t * 0.5, ground + ((floor - ground) * t) / 2, ruler, 0, Math.max(0.15, Math.abs(x * t) / 80), 1) +
    g(x * t, floor - 25 - 56 * arch(t), g(0, 0, arrow, 90 + 75 * t) + burst(after)),
  PE15: ({ t, after }) =>
    g(
      66,
      -38,
      box(-18, -20, 36, 40, paper) + box(-18, -20, 36, 10, mint) + l(-9, -24, -9, -15) + l(9, -24, 9, -15),
    ) +
    g(66 * t, -38 * t, box(-4, -19, 9, 38, coral, 4) + l(-4, 11, 4, 11, paper) + burst(after), -45 + 260 * t),
  PE16: ({ x, y, t, after, floor }) =>
    g(x + 10, y + 27, fence) +
    g(x * 0.55, floor - 26, shield) +
    track(x, y, t, 75, ball() + p('M0-6L6-2 4 4-4 4-6-2Z', ink)) +
    g(x, y, burst(after)),
  PE17: ({ t, after }) =>
    g(54, -34, rim) +
    track(50, -38, t, 35, basket) +
    g(50 - 85 * after, -38 + 57 * after, fruit + burst(after), -35 * after, after ? 1 : 0),
  PE18: ({ x, y, floor, t, after, index }) =>
    g(x * 0.6, floor, fence) +
    g(0, 0, bat, t * 84) +
    track(x, y, t, index ? 85 : 61, ball()) +
    g(x, y, burst(after)),
  PE19: ({ x, y, t, after, broken }) =>
    track(x, y + 25 * after, t, 85, basket) +
    g(x, y, rim, after * 24) +
    g(x, y, broken ? burst(after, p('M0 0L13-9 4 8Z', mint), 8) : ''),
  PE20: ({ reach, span, t, after }) =>
    chain(3, (i) => g(25 * i, -22 * (i % 2), box(-8, -8, 16, 16, t * 4 >= i + 1 ? gold : paper, 2), 45)) +
    g(
      reach * t,
      span * t,
      l(-85, 6, 0, 0, coral, 7) +
        l(-60, 13, 0, 0, gold) +
        g(0, 0, ball(), t * 330, 1.3) +
        burst(after, star, 8),
    ),
}
const history: Record<string, Art> = {
  HI01: ({ t, after }) => g(0, 35 * (1 - t), page, -17 * t, t) + g(0, 18, burst(after, stain, 6)),
  HI02: ({ reach, span, t }) =>
    l(0, 0, reach * t, span * t, ink, 8) +
    l(0, 0, reach * t, span * t, gold, 5) +
    e(0, 0, 6, 6, coral) +
    e(reach * t, span * t, 6, 6, coral),
  HI03: ({ t }) => map + g(0, 0, stain + around(5, p('M0 0Q0-9 9-11L13-24Q1-17 1-13Z', ink)), 0, t),
  HI04: ({ t, after }) =>
    page + l(-16, 13, 32 * t - 16, 13, coral, 5) + print(7, 0, t) + g(0, 0, burst(after, stain)),
  HI05: ({ reach, span, t }) =>
    l(0, 0, -19, -25) +
    l(0, 0, reach, span, shadow, 4) +
    g(
      reach * t,
      span * t - 8,
      p('M-17 0H17L8 9H-9ZM-7-3H11L-7-23Z', paper) + l(-8, -25, -8, 1),
      -8 * arch(t),
    ),
  HI06: ({ t }) =>
    g(
      0,
      0,
      box(-36, -21, 72, 42, paper) +
        box(-29, -13, 21, 18, mint) +
        l(0, -13, 26, -13) +
        l(0, -6, 27, -6) +
        l(-28, 12, 27, 12) +
        print(18, 7, t),
      0,
      t,
      1,
    ),
  HI07: ({ t }) => map + g(7, -3, box(-10, -10, 20, 20, coral, 2), 0, t),
  HI08: ({ t }) => g(0, 0, waist + e(0, (1 - t) * 12, 2, 2, gold), 180 * (1 - t) ** 3),
  HI09: ({ t }) => stampBook + g(-20, 0, g(19, 0, page), 0, Math.cos(Math.PI * t), 1),
  HI10: ({ t, after }) =>
    shield + g(0, 0, p('M1-17L-5-3 6 0-2 18', 'none', ink, 4) + burst(after, stain), 0, t),
  HI11: ({ t }) => map + g(0, 0, p('M-26-6L-14-25 10-21 25-3 12 23-12 20Z', 'none', coral, 4), t * 12, t),
  HI12: ({ t }) =>
    g(20, -2, box(-7, -19, 14, 37, coral) + chain(3, (i) => g(0, -25, smoke(t, i)))) +
    g(0, 10, e(0, 0, 19, 19, mint) + orbit(19, 9, box(-4, -5, 8, 9, mint)) + e(0, 0, 7, 7, paper), t * 720),
  HI13: ({ t, index }) => g(0, 0, lamp, 0, clamp(t * 1.8 - index * 0.27)),
  HI14: ({ t, x, y }) =>
    g(x, y, orbit((1 - t) * 58, 4, g(0, 0, stamp, 0, 1 - t)) + g(0, 0, wheel, 350 * t, t)),
  HI15: ({ t }) =>
    g(
      0,
      -17 * (1 - t),
      p('M-26-15Q0-23 26-15V10L7 12-7 21-6 12H-26Z', paper) +
        chain(3, (i) => g(-12 + 12 * i, -1, l(0, -6, 0, 5, ink, 4), 0, t)),
      0,
      1,
      1 - 0.45 * t,
    ),
  HI16: ({ t }) => map + g(0, -38 * (1 - t) ** 2, stamp, -14, 1.75),
  HI17: ({ t, x, y }) =>
    g(
      x * t,
      y * t,
      g(0, 0, shield, 0, t) + g(0, 0, orbit(33 * (1 - t), 5, p('M0-8L11 1-4 10Z', gold)), t * 90, 1 - t),
    ),
  HI18: ({ t }) => g(-17, 0, page + print(0, 0, t), -16, 0.86) + g(17, 0, board + print(0, 0, t), 16, 0.86),
  HI19: ({ t, after }) =>
    g(-17 * t, 0, p('M-18-23H4L-3-9 3 3-4 11 0 23H-18Z', paper) + l(-12, -15, -12, 15), -18 * t) +
    g(17 * t, 0, p('M4-23H18V23H0L-4 11 3 3-3-9Z', paper) + l(11, -15, 11, 15), 18 * t) +
    burst(after, stain),
  HI20: ({ t, after }) =>
    e(0, 0, 26, 26, paper) +
    orbit(21, 12, l(0, -1, 0, 1)) +
    g(0, 0, l(0, 0, 0, -15, coral, 4) + l(0, 0, -10, 2), -720 * t) +
    burst(after, stain),
}
const lessons: Record<string, Art> = {
  KO05: ({ t, x, y }) =>
    g(
      x * t,
      y * t,
      g(-42 + 30 * t, 0, p('M6-22Q-20 0 6 22', 'none', coral, 6)) +
        g(42 - 30 * t, 0, p('M6-22Q-20 0 6 22', 'none', shadow, 6), 180),
    ),
  KO06: ({ t }) => board + g(23 * (1 - t), -29 * (1 - t), quill, 12 * t) + g(0, 0, stamp, 0, t),
  KO14: ({ discounted, t }) =>
    chain(5, (i) =>
      g(
        i * 18 - 36,
        -10,
        box(-9, -10, 18, 20, paper, 1, coral, 2) +
          (i < discounted ? g(0, 0, quill, -38, 1 - t) : l(-3, -4, 3, 4, ink, 3)),
      ),
    ),
  KO19: ({ t, index, count, x, y, after }) =>
    g(
      t * x,
      t * y,
      box(-10, -13, 20, 26, gold) +
        p('M-6-6H2V5H-6ZM7-9V9', 'none', ink, 2) +
        (index === count - 1 ? burst(after) : ''),
      0,
      0.6 + index * 0.22,
    ),
  EN05: ({ t }) => l(-29, 22, 58 * t - 29, 22, coral, 4) + g(0, 0, shield, 0, t),
  EN11: ({ t, x, y }) =>
    g(
      t * x,
      t * y,
      p('M-12-10C-9-33 27-17 6-3Q0 0 0 6', 'none', ink, 6) +
        e(0, 15, 3, 3, coral) +
        g(-14, 8, arrow, -90, t * 0.66),
      -28 * arch(t),
    ),
  EN12: ({ t }) => g(-20, 0, ruler, 0, 0.5, 1) + g(0, 0, g(20, 0, ruler, 0, 0.5, 1), -180 * t),
  EN07: ({ t, values }) =>
    l(0, -12, 0, 26) +
    l(-18, 26, 18, 26) +
    g(
      0,
      0,
      l(-29, 0, 29, 0) +
        g(-25, 0, box(-10, -9, 20, 18, coral) + chalk(values[0])) +
        g(25, 0, box(-10, -9, 20, 18, mint) + chalk(values[0])),
      35 * (1 - t),
    ),
  MA06: ({ x, y, t }) =>
    g(x * t, y * t, board + g(0, 0, e(3, 5, 15, 14, 'none', coral, 4), 0, t) + g(14, 3, quill, 10)),
  MA15: ({ t, values }) =>
    g(40 * t - 20, -22 * arch(t), box(-10, -12, 20, 24, gold) + chalk(values[0])) +
    g(20 - 40 * t, 22 * arch(t), box(-10, -12, 20, 24, mint) + chalk(values[1])),
}
export const motifs093: Readonly<Record<string, Art>> = { ...sports, ...history, ...lessons }
export function ripple093(t: number) {
  return g(
    0,
    0,
    e(0, 0, 37 * t + 6, 17 * t + 5, 'none', ink, 4 * (1 - t)) +
      e(0, 0, 44 * t + 14, 21 * t + 7, 'none', shadow, 2) +
      orbit(28 * t, 5, stain),
    8 * t,
    1,
    0.8,
    1 - t,
  )
}

// Replay the accepted physical command against the existing seekable stage clock.
// There are no effect timers, balance choices or random rolls here.
export function prepare093(cut: Cut, s: CombatState): Draw | undefined {
  const { action, id, hits, entries } = cut
  if (
    (s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') ||
    !motifs093[id] ||
    ('cancelled' in action && action.cancelled) ||
    !(action.type === 'CARD_PLAYED' || (action.type === 'TRIGGERED' && id === 'EN11'))
  )
    return
  const targets = s.enemies.filter((v) => v.hp > 0).map((v) => v.instanceId)
  const marked = entries.filter((e) => e.type === 'ADVANCED' && e.effect === 'POISON').map((e) => e.target)
  const chosen =
    hits[0]?.target ??
    (targets.includes(action.target)
      ? action.target
      : (marked[0] ?? (id.startsWith('HI') ? targets[0] : 'student')))
  const ordered = [chosen, ...targets.filter((k) => k !== chosen)]
  const list = ['HI13', 'HI15', 'HI06', 'HI20'].includes(id)
    ? targets.filter(
        (k) => id === 'HI15' || id === 'HI13' || s.enemies.find((v) => v.instanceId === k)?.poison,
      )
    : [chosen]
  const multiple = id === 'KO19' || id === 'PE18'
  const count = multiple ? Math.max(1, hits.length) : list.length
  const home = (id.startsWith('HI') && id !== 'HI14') || id === 'EN05'
  const values = id === 'MA15' ? (s.lesson09?.expression.slice(-2) ?? []) : [cut.block?.amount ?? 0]
  const discounted = entries.filter((e) => e.type === 'DRAW').length
  return (ms, _girl, _cheap, reduced, unit, source, _pad, origin, receiver, floor, draw) => {
    if (reduced) return
    const pos = origin(cut.start + cut.impact) ?? source
    const foot = floor('student')
    for (let i = 0; i < count; i++) {
      const hit = multiple ? hits[i] : hits.find((h) => h.target === list[i])
      const target = hit?.target ?? list[i] ?? chosen
      const age = ms - cut.start - cut.impact - ((hit?.hit ?? cut.firstHit) - cut.firstHit) * cut.spacing
      const wind = i && multiple ? cut.spacing : cut.impact
      if (age < -wind || age >= 175) continue
      const t = clamp(1 + age / Math.max(1, wind))
      const after = clamp(age / 175)
      const to = target === 'student' ? pos : receiver(target, hit)
      const start = home ? to : pos
      const dest = id === 'HI17' ? pos : to
      const other = ordered[1] ?? chosen
      const far = id === 'PE20' ? (targets.at(-1) ?? other) : other
      const farPoint = far === 'student' ? pos : receiver(far)
      const ground = floor(target)
      const x = (dest.x - start.x) / unit,
        y = (dest.y - start.y) / unit
      const reach = (farPoint.x - start.x) / unit,
        span = (farPoint.y - start.y) / unit
      const body = motifs093[id]({
        x,
        y,
        ground: (foot.y - start.y) / unit,
        floor: (ground.y - start.y) / unit,
        reach,
        span,
        t,
        after,
        unit,
        index: i,
        count,
        broken: !!hit?.blockBefore && !hit.blockAfter,
        handX: 28,
        handY: Math.min(80, (foot.y - start.y) / unit),
        discounted,
        values,
      })
      draw(
        start,
        unit,
        { 'data-motif093': id, 'data-subject093': id.slice(0, 2), 'data-target093': target },
        g(0, 0, body, 0, 1, 1, clamp((1 - after) * 2.6)),
      )
    }
  }
}
