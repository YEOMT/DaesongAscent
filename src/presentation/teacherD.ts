// Local coordinates in the actor's 256-unit frame. The live projectile belongs
// to travel073. This layer only cues the release and punctuates its landing.
import { box, clamp, coral, e, g, gold, ink, mint, p, paper } from './v076/ink'
import type { FrameState } from '../ui/mintCassette/integration/mint'

const blue = '#8DD8F1'
const red = '#F75D56'
const iris = '#C0AEFF'
const chalk = '#F8E9A8'
const rose = '#FFA5B4'
const cyan = '#6EE4D9'
const edge = (d: string, color: string, w = 4) => p(d, 'none', ink, w + 3) + p(d, 'none', color, w)
const pair = (draw: (side: number) => string) => draw(-1) + draw(1)
const turn = (x: number, y: number, body: string, rotation: number, size = 1) => g(x, y, body, rotation, size)
const glint = p('M-7 0L-2 -2 0 -10 2 -2 7 0 2 2 0 10 -2 2Z', paper, ink, 1.7)
const note =
  p('M-6 5V-12L7 -15V1H4V-9L-3 -7V5Z', iris, ink, 2) +
  e(-8, 6, 5, 3.6, paper, ink, 2) +
  e(2, 2, 5, 3.6, iris, ink, 2)
const fragment = p('M-7 -4L6 -6 9 3 -4 6Z', paper, ink, 2) + p('M-3 -1H4', 'none', ink, 1.5)
const scuff = p('M-9 1L-4 -3 8 -1 11 3 -6 4Z', gold, ink, 2)
const high = p('M-7 -1L-2 -5 7 1 -3 7Z', paper, ink, 2)
const ticks = 'M-23 -7V0M-15 -4V0M-7 -4V0M1 -7V0M9 -4V0M17 -4V0M25 -7V0'
const stave = p('M-27 -7H26M-28 0H27M-27 7H26', 'none', ink, 2)
const plume = p('M1 7C-10 5 -4 -5 4 -10Q10 7 1 7Z', mint, ink, 2)
const steam = edge('M-11 4C-21 -3 -3 -10 -12 -18M3 6Q-1 -1 4 -9T3 -22M15 3Q12 -2 17 -11', paper, 3)
const link = edge('M-14 0Q-7 -14 0 0T14 0Q7 -14 0 0T-14 0', mint, 3)
const lock = p('M-6 -10H6L12 0 6 10H-6L-12 0Z', gold, ink, 2) + e(0, 0, 4, 4, paper, ink, 2)
const plate =
  box(-20, -13, 40, 26, paper, 2, ink, 2.5) +
  p('M-13 -6H-7M-13 0H-7M-13 6H-7', 'none', ink, 2) +
  edge('M-2 -1L3 5 13 -7', red, 3)

// An actor's warning and its after-image use the same motif. None of these
// move from the hand to the target: there must only be one apparent missile.
const cues = {
  teacher: [
    blue,
    edge('M-16 -9L-22 -3 -16 3M-6 -12L-12 -6 -6 0', blue) + p('M-16 9H19M-7 15H16', 'none', red, 3),
  ],
  korean: [
    red,
    box(-17, -14, 34, 28, paper, 2, ink, 2) +
      p('M-9 -13V13M0 -13V13M9 -13V13M-16 -5H16M-16 5H16', 'none', rose, 1.7) +
      edge('M-11 0L-3 8 15 -12', red, 3),
  ],
  math: [
    chalk,
    p('M-20 15H19L-20 -16ZM-12 8V-1L-1 8Z', chalk, ink, 2.5) +
      p('M-14 15V10M-7 15V12M0 15V10M7 15V12', 'none', ink, 1.7),
  ],
  science: [
    mint,
    p('M-16 6L-8 -8H8L16 6 8 19H-8Z', 'none', ink, 3) +
      e(-8, -8, 5, 5, mint, ink, 2) +
      e(16, 6, 5, 5, coral, ink, 2) +
      e(-8, 19, 4, 4, paper, ink, 2),
  ],
  technology: [gold, lock + edge('M-17 -12L-22 -19M-22 0H-29M-17 12L-22 19', gold, 3)],
  pe: [coral, edge('M-19 -8L-4 3 9 -8M-19 5L-4 16 9 5', coral, 5)],
  music: [iris, stave + note],
  art: [
    cyan,
    p('M-22 10Q-7 7 -15 -12L-5 -3Q4 -19 14 -15L10 -8 22 -11Q17 -1 0 9Z', cyan, ink, 2) +
      p('M-14 16L9 8', 'none', red, 4) +
      e(18, 7, 4, 4, gold, ink, 2),
  ],
  history: [
    '#E1AE81',
    p('M-18 -9H18V9H-18Z', '#FFEAC2', ink, 2) +
      p('M-15 -13V13M15 -13V13M-9 -3H9M-9 3H1', 'none', ink, 2.5) +
      box(5, 1, 6, 6, red, 1, ink, 1.8),
  ],
  homeEc: [rose, steam + edge('M-19 9Q0 24 19 9', rose)],
  ethics: [mint, g(0, 0, link, 0, 1.35) + p('M-11 6L-16 18M11 6L18 15', 'none', ink, 3)],
  social: [blue, edge('M-23 12L-7 -3 1 2 18 -13M8 -13H18V-3', blue, 4) + p('M-18 16H18', 'none', ink, 2)],
  gradeHead: [coral, plate],
  vice: [rose, edge('M-23 -4L-12 -4 -6 -17 1 16 8 -8 12 2 22 2', rose)],
  principal: [
    cyan,
    p('M-18 -10L-7 -7H9V7H-7L-18 10ZM-3 7H4L1 16H-4Z', cyan, ink, 2.5) +
      edge('M-24 -6Q-29 0 -24 6M-31 -12Q-40 0 -31 12', paper, 2),
  ],
  lastBell: [
    '#FFE389',
    p('M-18 9Q-12 4 -12 -4A12 12 0 0 1 12 -4Q12 4 18 9ZM-5 10A5 5 0 0 0 5 10Z', gold, ink, 2.5) +
      p('M-6 -5Q-5 -10 0 -10', 'none', paper, 3),
  ],
} as const

type Faculty = keyof typeof cues

// The three new tools already travel across the full drawing. Keep the
// timeline's pose and the shared horizontal recoil, but pivot at the sole.
export function teacherMotionE(
  f: FrameState,
  actor: string,
  ms: number,
  release: number,
  impact: number,
  rest: number,
  pulse: number,
) {
  if (actor !== 'technology' && actor !== 'music' && actor !== 'math') return
  if (f.pose === 'idle' || f.pose === 'guard') return
  const gather = Math.sin(Math.PI * clamp(ms / Math.max(1, release)))
  const flick = Math.sin(Math.PI * clamp((ms - release) / Math.max(1, impact - release)))
  const recover = clamp((ms - impact) / Math.max(1, rest - impact))
  const returnArc = Math.sin(Math.PI * recover)
  f.sx = f.sy = 1
  f.x *= actor === 'music' ? 0.25 : 0.4
  if (actor === 'math') {
    // The ruler and kneeling leg have to stay level for the entire construction.
    f.rotate = f.pose === 'attack' ? 0 : 1.5 * gather + 1.2 * returnArc
    if (f.pose === 'attack') f.x = -4
  } else if (actor === 'music') {
    // On subsequent beats the clock holds the downstroke; only the tip rebounds.
    f.rotate = 1.8 * gather - 2.4 * flick + 1.6 * pulse
  } else {
    f.rotate = -1.8 * gather + 3.6 * flick + 1.2 * returnArc
  }
  f.y = -Math.abs(Math.sin((f.rotate * Math.PI) / 180)) * 58
}

function warning(
  id: Faculty,
  t: number,
  charge: number,
  beat: number,
  dx: number,
  dy: number,
  beforeLaunch: number,
) {
  const [color, emblem] = cues[id]
  const side = beat % 2 ? -1 : 1
  const draw = clamp(t / 0.68)
  const snap = clamp((t - 0.69) / 0.31)
  const pull = (1 - draw) ** 2
  const scale = (0.6 + 0.42 * draw + 0.25 * snap) * charge
  const angle = (Math.atan2(-dy, -dx) * 180) / Math.PI
  // Fade the hand mark before the tool changes height or the missile crosses it.
  // The target brackets keep closing until the contact, even on later beats.
  const tool = id === 'technology' || id === 'music' || id === 'math'
  const cue = id === 'pe' || id === 'lastBell' || tool ? Math.min(beforeLaunch, 1 - snap) : 1 - snap
  // The raised baton is only seven units below the top of the music frame.
  const ox = tool ? -57 : -32
  const oy = id === 'music' ? 28 : id === 'math' ? -10 : -34
  const sigil = cue
    ? g(ox - 17 * pull, oy - 9 * pull, emblem, side * 14 * pull, scale, scale, clamp(t * 6) * cue)
    : ''
  const squeeze = edge('M-27 -15L-12 -9M-35 0H-18M-27 15L-12 9', color, 2.5)
  const pulse = cue
    ? g(-10 - 17 * snap, 9, squeeze, angle, 1 + snap, 1 - 0.48 * snap, clamp(t * 4) * cue)
    : ''
  // The two marks close on the exposed torso without covering the face.
  const width = 62 - 27 * draw - 8 * snap
  const marks = pair((s) => g(s * width, 0, edge('M-2 -12L5 0 -2 12', color, 3), 0, -s, 1))
  return sigil + pulse + g(dx, dy, marks, angle, charge, charge, 0.84 * clamp(4 * (t - 0.15)))
}

// Body is a pen-sized response at the contact. Preserve the centre for the
// original hit flash, then peel off two fragments with a short ballistic fall.
function strike(id: Faculty, move: string, t: number, side: number, strong: boolean, beat: number) {
  const u = 1 - (1 - t) ** 3
  const v = 1 - (1 - t) ** 2
  const lift = -39 * v + 58 * t * t
  const s = 0.78 + 0.33 * u
  const [color] = cues[id]
  const fling = (item: string, rise = 0) =>
    pair((sign) =>
      turn(
        sign * (30 + 38 * v),
        lift + sign * side * 17 - rise,
        item,
        sign * (17 + 108 * t),
        0.82 + 0.22 * u,
      ),
    )
  switch (id) {
    case 'teacher': {
      // Underlines in the example snap shut into a double correction on writing.
      const slash = p('M-61 16L58 -10 15 5 -32 15Z', red, ink, 2)
      return (
        turn(-13 * v, 16, slash, -7 * side, s) +
        (move === 'writing' || strong ? turn(7 * v, -10, slash, 14 * side, s) : '') +
        pair((sign) =>
          turn(
            (40 + 24 * v) * sign,
            lift,
            edge('M-5 8L-12 0 -5 -8M4 8L-3 0 4 -8', blue, 3),
            sign === 1 ? 180 : 0,
          ),
        )
      )
    }
    case 'korean': {
      const rip = p('M-10 -48L8 -7 1 -9 16 48 -8 4 -2 5Z', red, ink, 2.5)
      return (
        turn(-7 * u, 0, rip, move === 'recital' ? 56 : side * 29, s) +
        (move === 'recital' ? turn(9 * u, 2, rip, -54, 0.88 * s) : '') +
        fling(fragment)
      )
    }
    case 'math': {
      // Leave the hypotenuse to the returning ruler in paint.travel.
      const ruler = edge('M-48 24H41V-22', chalk, 3.5) + g(-6, 23, p(ticks, 'none', ink, 2))
      return (
        turn(0, 4, ruler, side * 13 * t, s) +
        turn(25 + 16 * v, -27 - 16 * v, edge('M-8 0H8M0 -8V8', chalk, 3), 45 + 90 * t) +
        fling(high)
      )
    }
    case 'science': {
      const burst = p('M-54 15Q-65 -6 -43 -8Q-45 -29 -21 -22L-17 -4Q-34 -12 -30 7Z', mint, ink, 2.5)
      const vent = p('M-9 33L-23 6 -11 14 -16 -18 0 4 13 -27 9 8 24 -2 10 34Z', coral, ink, 2)
      return (
        (move === 'explosion' || strong ? turn(0, 8 - 23 * u, vent, side * 8, s) : '') +
        pair((sign) => g(sign * 12 * v, 12 - 22 * u, burst, sign * 20 * v, sign * s, s)) +
        fling(plume, 9) +
        e(-23 - 15 * u, 29 - lift, 5, 5, paper, ink, 2)
      )
    }
    case 'technology': {
      const press = move === 'drop'
      const jaws = pair((sign) =>
        g(
          sign * (36 + 12 * u),
          0,
          p('M-11 -28H1L9 -16 4 -11V11L9 16 1 28H-11L-5 14 -9 8V-8L-5 -14Z', gold, ink, 2.5),
          0,
          sign,
          1,
        ),
      )
      const arc = edge('M-38 2L-12 -8 -15 1 10 -6 6 4 32 0', paper, 3)
      return turn(0, 0, jaws + arc, press ? 90 : side * 8, s) + fling(lock)
    }
    case 'pe': {
      // The impact displaces air in a low fan on land and a steep one on spike.
      const floor = move === 'land' || move === 'landWeak'
      const wedge = p('M-73 -17L-22 -9 -38 -22 4 -1 -33 1 -25 -3Z', coral, ink, 2)
      const top = edge('M-34 4Q0 19 36 4', paper, 3)
      return (
        turn(
          -6 * u,
          floor ? 40 : 14,
          pair((sign) => g(6 * sign * u, 0, wedge, 0, sign, 1)) + top,
          floor ? 0 : side * 39,
          s,
        ) + fling(scuff, floor ? -40 : 0)
      )
    }
    case 'music': {
      const chord = p(
        'M-50 -7H-14L-3 -19 7 -7H47M-50 0H-16L-6 -11 5 0H47M-50 7H-18L-9 -2 3 7H47',
        'none',
        ink,
        2,
      )
      const accents = move === 'ensemble' ? turn(6, -27 - 24 * v, note, -26 + 35 * t) : ''
      return (
        turn(0, 10 + side * 7, chord, side * (8 + 10 * t), s) +
        accents +
        fling(note, side * (10 + (beat % 3) * 4))
      )
    }
    case 'art': {
      const swipe = p(
        'M-70 6Q-35 4 -24 -11L-27 -3 5 -15 41 -13 24 -7 62 -6 14 5 24 7 -42 16 -29 9Z',
        cyan,
        ink,
        2.3,
      )
      return (
        turn(-10 * u, 0, swipe, -26 * side, s) +
        turn(11 * u, 14, p('M-39 7L41 -11 17 1Z', rose, ink, 2), side * 18, s) +
        e(-26 - 21 * v, -17 + lift, 6, 8, rose, ink, 2) +
        e(30 + 23 * v, 21 - lift, 7, 5, gold, ink, 2)
      )
    }
    case 'history': {
      const curl =
        p('M-18 -25Q-2 -15 11 -20L19 14Q7 20 -9 10Z', '#FFEAC2', ink, 2) +
        p('M-7 -11L4 -10M-4 -5H7M0 0L6 1', 'none', '#9F6040', 2)
      return (
        pair((sign) => g(sign * (31 + 28 * v), lift / 2, curl, sign * (12 + 42 * v), sign, 1)) +
        turn(
          0,
          14 + 6 * v,
          box(-14, -14, 28, 28, red, 3, ink, 2) + p('M-8 -9H7V8H-8ZM-3 -9V4M2 8V-4', 'none', paper, 2),
          side * 15,
          1.4 - 0.42 * u,
        )
      )
    }
    case 'homeEc': {
      const puff = p('M-27 5Q-42 -14 -27 -20Q-23 -42 -4 -31L-6 -9Q-17 -12 -14 3Z', paper, ink, 2.5)
      return (
        pair((sign) => g(sign * (11 + 27 * v), 5 + lift, puff, sign * 16 * v, -sign, s)) +
        turn(0, 27, edge('M-47 -7Q-4 13 50 -7', rose, 5), side * 5, s) +
        turn(0, -16 + lift, steam, 0, s)
      )
    }
    case 'ethics': {
      const thread = edge('M-62 -30C-14 -29 -27 31 2 9S43 -27 57 18', mint, 4)
      return (
        turn(0, 8, thread, side * 20 * t, s) +
        turn(0, 6, link, side * (30 - 25 * u), 1.83 - 0.52 * u) +
        fling(glint)
      )
    }
    case 'social': {
      const graph = edge('M-57 -24L-27 6 -14 -9 16 25 31 4 48 12M16 25L1 22M16 25L18 11', blue, 4)
      const coin = e(0, 0, 10, 10, gold, ink, 2) + p('M-4 -4L-2 4 0 -2 2 4 4 -4', 'none', ink, 1.7)
      return turn(-4 * u, 4, graph, -side * 10, s) + fling(coin, 8)
    }
    case 'gradeHead': {
      const stamp =
        box(-45, -28, 90, 56, 'none', 6, ink, 7) +
        box(-45, -28, 90, 56, 'none', 6, red, 4) +
        edge('M-20 -14L17 13M20 -14L-17 13', red, 5)
      return turn(0, 7, stamp, -12, 1.32 - 0.47 * u + 0.11 * v) + fling(fragment, 7)
    }
    case 'vice': {
      const squeal = edge('M-64 0H-35L-22 -13 -13 11 -3 -28 8 24 20 -9 28 0H65', rose, 4)
      return (
        turn(-9 * v, 5, squeal, side * (13 - 10 * u), s) +
        pair((sign) => turn(-8, sign * (28 + 20 * u), edge('M-18 2Q0 -5 17 2', paper, 3), sign * 13))
      )
    }
    case 'principal': {
      const band = p('M-19 -7H-11V8H-19ZM-4 -21H4V21H-4ZM11 -13H19V13H11Z', cyan, ink, 2)
      return (
        pair((sign) =>
          g(sign * (31 + 26 * v), 0, band, 0, sign, 0.68 + 0.43 * (sign * side > 0 ? u : 1 - u)),
        ) + turn(0, 5, edge('M-10 -36Q12 -5 -10 36', paper, 4), 0, s)
      )
    }
    case 'lastBell': {
      const bell = edge('M-45 -31Q-85 0 -45 31', color, 5)
      const crack = p('M22 -51L-4 -9 10 -12 -21 45 -14 6 -29 12Z', paper, ink, 2.5)
      return (
        pair((sign) => g(sign * 20 * u, 0, bell, 0, -sign, s)) +
        turn(0, 0, crack, side * 12, s) +
        fling(glint, 20) +
        (strong ? turn(0, 14 + 28 * u, edge('M-44 -2Q0 15 44 -2', gold, 3), 0, s) : '')
      )
    }
  }
}

export function teacherD(
  actor: string,
  move: string,
  phase: number,
  power: number,
  dx: number,
  dy: number,
  beat: number,
  beforeLaunch = 1,
): string {
  if (
    !Object.hasOwn(cues, actor) ||
    phase < -1 ||
    phase >= 1 ||
    ![phase, power, dx, dy, beat].every(Number.isFinite)
  )
    return ''
  const id = actor as Faculty
  const rank = Math.max(0, Math.min(4, power))
  const side = beat % 2 ? -1 : 1
  const verdict = [
    'submit',
    'grade',
    'joint',
    'writing',
    'recital',
    'drop',
    'explosion',
    'ensemble',
    'spike',
  ].includes(move)
  const authority =
    id === 'lastBell' ? 1.16 : id === 'gradeHead' || id === 'principal' || id === 'vice' ? 1.07 : 1
  const scale = (0.64 + 0.11 * rank) * authority
  if (phase < 0)
    return warning(
      id,
      phase + 1,
      Math.min(1.2, 0.86 + 0.048 * rank + (verdict ? 0.07 : 0)),
      beat,
      dx,
      dy,
      beforeLaunch,
    )
  // Full block keeps the shield readable. No puncture, cracks or damage sparks.
  if (rank === 0)
    return g(dx + 31 + 18 * phase, dy, edge('M-2 -16Q10 0 -2 16', blue, 3), 0, 1, 1, clamp(1 - 2 * phase))
  const t = clamp(phase)
  const fade = 1 - clamp((t - 0.36) / 0.64) ** 1.35
  const mark = strike(id, move, t, side, rank >= 3, beat)
  // A hard strike ejects short shards along the attack axis. Keep the
  // target's upper face and the damage readout free, and leave the HUD fixed.
  let wake = ''
  if (rank >= 3 && t < 0.66) {
    const [color] = cues[id]
    const u = 1 - (1 - t / 0.66) ** 3
    const reach = rank === 4 ? 1.12 : 0.93
    const splinter = p('M0 -3L43 0 0 3 5 0Z', color, ink, 1.8)
    const right = pair((q) =>
      g(43 + 62 * u, q * (12 + 18 * u), splinter, q * 16, reach * (1.1 - 0.78 * u), 1),
    )
    const floor = pair((q) => g(q * (22 + 30 * u), 37 + 44 * u, splinter, 90 - 34 * q, 0.68, 0.72))
    const shock = edge('M36 -38Q74 0 36 38M-41 -21Q-59 0 -41 21', paper, 2.5)
    wake = g(
      0,
      0,
      g(0, 0, shock, 0, 0.84 + 0.66 * u, 0.83 + 0.78 * u) + right + floor,
      0,
      1,
      1,
      1 - (t / 0.66) ** 1.3,
    )
  }
  return g(dx, dy, wake + mark, 0, scale, scale, fade)
}

export const facultyD = (actor: string) => Object.hasOwn(cues, actor)
