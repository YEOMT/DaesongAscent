import { g, p, l, e, box, clamp, num, ink, paper, mint, coral, gold, shadow, type Recipe } from './ink'

import {
  row,
  pair,
  lerp,
  ease,
  enter,
  join,
  strike,
  snap,
  dots,
  dot,
  sq,
  trace,
  dash,
  double,
  arc,
  connect,
  dock,
  print,
  toGuard,
  fold,
  count,
} from './craft'
const { sin, cos, PI, min, max, abs } = Math
const tick = (c: string, w = 4) => trace('M-10 0l7 7L11 -8', c, w)
const lines = (c = ink) => trace('M-13 -5h25M-13 1h17M-13 7h10', c, 2)
const leaf = (c: string) => p('M0 0Q-14 -14 0 -25Q16 -13 0 0Z', c) + l(0, -4, 0, -15, paper, 2)
const spot = (c: string, r = 9) => e(0, 0, r, r, c) + dot(-0.34 * r, -0.37 * r, r * 0.25)
const tear = (c: string) => p('M0 -19C-3 -8 -13 -6 -12 2A12 12 0 0 0 12 2C13 -6 4 -11 0 -19Z', c) + dot(-4, 0)
const flame = (c: string) =>
  p('M0 1C-18 -2 -18 -16 -8 -26L-6 -18Q3 -27 -1 -40C21 -24 22 -5 0 1Z', c) +
  (c === gold ? '' : p('M0 -3Q-7 -8 3 -18Q10 -7 0 -3Z', gold, 'none'))
const ball = (c: string) =>
  e(0, 0, 19, 19, c) + trace('M0 -18V18M-18 0H18M-13 -13Q-3 0 -13 13M13 -13Q3 0 13 13', ink, 2) + dot(-7, -9)
const gear = (c: string) =>
  row(8, (i) => g(0, 0, box(-4, -21, 8, 10, c, 1), 45 * i)) +
  e(0, 0, 15, 15, c) +
  e(0, 0, 6, 6, paper) +
  l(-4, -2, 3, 2, ink, 2)
const shoe = (c: string) =>
  p('M-9 -4C-13 -25 14 -25 10 -6L6 5H-6Z M-6 10H6Q7 21 0 21Q-8 21 -6 10Z', c) +
  trace('M-5 -10L0 -7L6 -10', paper, 2)
const stamp = (c: string) => e(0, 0, 15, 15, c) + trace('M-8 -6H2V6H-6V-1H8M7 -7V7', paper, 2)
const palm = (c: string) =>
  p(
    'M-14 15L-25 -1Q-26 -9 -20 -6L-12 0V-22Q-9 -29 -5 -22V-8V-27Q-1 -33 2 -27V-9V-24Q6 -29 9 -24V-7V-17Q13 -22 16 -17V4L11 17Z',
    c,
  ) + trace('M-11 2Q0 3 -2 11M-6 -1L10 -3', ink, 2)
const brush = (c: string) =>
  box(-22, -4, 34, 8, c, 3) +
  box(5, -6, 10, 12, gold, 2) +
  p('M15 -6L30 -7L27 6H15Z', paper) +
  l(26, -5, 24, 4, c, 4)
const cuff = (c: string) => box(-17, 13, 33, 11, c, 3) + trace('M-12 16h24', paper, 2)
const seam = (c: string) => p('M-18 -5L-5 0L-18 7ZM18 -5L5 0L18 7Z', c) + e(0, 0, 6, 6, paper)
const sheet = (c: string) => p('M-17 -23H7L17 -12V23H-17Z', paper) + p('M7 -23V-12H17Z', c) + lines(c)
const paperClip = (c: string) =>
  trace('M-7 -11V5Q-7 17 2 17Q11 17 11 6V-12Q10 -19 3 -19Q-3 -19 -3 -12V6Q1 12 4 6V-9', c, 3)
const flash = (c: string) => trace('M-12 4L-3 -6M-5 6L1 -1', c, 2)
const wood = '#D99862'
const lime = '#75C884'
const cloud = '#AFE2EE'

export const special = {
  // Legendary apparatus
  EN03(s) {
    const { x, y, f, r, n, c } = s,
      j = join(s),
      impact = s.h < 0 ? 0 : ease(s.h * 2 + r * 2),
      u = enter(s),
      thick = 4 + min(10, n * 0.4)
    const spread = (1 - j) * u + strike(s) * (1 - impact),
      width = 7 + 26 * spread
    const cover = pair((d) =>
      g(
        0,
        0,
        box(0, -26, width + thick, 52, c, 4) +
          box(2, -23, width + thick - 4, 46, paper, 2, ink, 2) +
          l(4, -20, 4, 21, shadow, 2) +
          (s.up ? p('M' + width + ' -23h9v9Z', gold, ink, 1.6) : '') +
          g(width / 2 + 4, 1, lines(), 0, spread * 0.8, 1),
        0,
        d,
        1,
      ),
    )
    const zip = row(5, (i) =>
      g((i - 2) * 8, (i % 2 ? -1 : 1) * 16 * (1 - j), box(-4, -4, 8, 8, i % 2 ? mint : c, 1, ink, 1.6)),
    )
    return (
      dock(
        s,
        p('M-29 -21L-20 16L0 29L20 16L29 -21Z', mint) + p('M-16 -12H15V9L0 18L-16 9Z', shadow),
        0,
        0,
        0,
        1 - f,
      ) +
      g(
        x,
        y,
        cover +
          box(-4, -27, 8, 54, shadow, 3) +
          g(
            0,
            0,
            box(-30, -6, 58, 12, paper, 3) + zip + p('M27 -6l11 0l-5 6l5 6H27Z', c),
            0,
            j * (1 - spread) * (1 - impact),
            1,
          ) +
          trace(arc(-4, -15, 44 * r, -23, 4, 19), gold, 3) +
          g(0, 2, trace('M-9 -9L9 -5L-9 2L9 9', gold), 0, r, 1),
        lerp(-25 * (1 - u), s.a, f),
        u,
      )
    )
  },
  KO14(s) {
    const { x, y, dx, dy, c, f, r } = s,
      j = join(s),
      z = snap(s),
      wide = 1 - ease(r * 1.35),
      open = enter(s) * (1 - ease((r - 0.4) * 2))
    const eye = g(
      0,
      0,
      trace('M-11 0Q0 -12 11 0Q0 12 -11 0Z', ink, 2) + dot(0, 0, 4, ink) + dot(1, -2, 1.5),
      0,
      1,
      0.09 + 0.91 * open,
    )
    const u = x * wide,
      v = y * wide
    const folds = row(4, (i) =>
      g(
        (u * (i + 0.5)) / 4,
        (v * (i + 0.5)) / 4,
        box(-10, -14, 20, 28, i % 2 ? mint : paper, 1) + l(-5, -5, 4, -5, c, 2),
        0,
        abs(u) / 80,
        0.62 + 0.34 * abs(sin(PI * (f * 3 + i * 0.5))),
      ),
    )
    const page =
      (s.ok ? g(0, -5, box(-31, -32, 62, 64, paper, 3, gold, 5), 0, j, 1) : '') +
      box(-25, -28, 50, 56, paper, 3) +
      g(0, -8, eye) +
      g(0, 11, lines(c)) +
      g(25, -28, p('M-15 0H0V15Z', c), -90 * z) +
      pair((d) => g(d * (13 + 16 * z), 3 + 6 * z, e(0, 0, 6, 3, coral, 'none')))
    const lock = trace('M-7 1v-9a7 7 0 0 1 14 0v7', ink, 4)
    return (
      folds +
      g(u, v, page, 0, (0.28 + 0.72 * j) * enter(s), enter(s)) +
      dock(
        s,
        box(-19, -23, 38, 46, c, 5) +
          g(-7, -11, eye, 0, 0.53) +
          g(0, -7 * j, lock, -32 * open) +
          box(-12, -3, 24, 18, gold, 4) +
          dot(0, 4, 3, ink),
        0,
        0,
        -8 + 8 * r,
        1 - 0.6 * f * wide,
      ) +
      print(
        s,
        pair((d) => e(d * (23 + z * 10), 6 + z * 4, 4, 2, coral, 'none')),
        dx,
        dy,
        0,
        wide,
      )
    )
  },
  KO20(s) {
    const { c, r, x, y, f, sx, sy } = s,
      j = join(s),
      z = snap(s),
      k = ease(r * 1.6),
      len = 16 + 50 * j
    const book = row(4, (i) =>
      g(
        0,
        0,
        box(0, -30, 31, 35, i ? paper : c, 2) + g(16, -14, lines(c), 0, 0.85),
        -35 + i * 19 + 22 * sin(j * PI + i * 0.65),
        1 - r,
      ),
    )
    const rail =
      box(-len / 2, -10, len, 20, gold, 2, ink, s.ok ? 4 : 2.6) +
      row(5, (i) =>
        g((i - 2) * 12, 0, p('M-4 -6h8v12h-8Z', c, ink, 1.6) + l(-2, -2, 1, 1, paper, 2), 0, j, 1),
      )
    return (
      dock(s, book + trace(arc(-3, 0, -24 * r, 28, 35 * r, 20 * r), c, 3), 0, 11) +
      g(
        x,
        y - 28 * sin(f * PI),
        rail,
        -52 * (1 - j) + s.a * f * (1 - z),
        enter(s),
        enter(s) * (1 - 0.48 * z),
      ) +
      print(s, g(0, -17 * z, rail, 0, 0.83, -0.65)) +
      (s.ok
        ? g(
            lerp(x, sx, k),
            lerp(y, sy, k) + 15 * z,
            box(-25, -7, 50, 14, paper, 2) + lines(ink),
            90 * k,
            1 - k * 0.65,
            0.7 + k * 0.2,
            k + z,
          )
        : '')
    )
  },
  MA14(s) {
    const { c, n, r, f, footX: X, footY: Y } = s,
      j = join(s),
      z = snap(s),
      u = enter(s)
    const board =
      box(-36, -31, 72, 58, wood, 4) +
      box(-31, -26, 62, 48, shadow, 1) +
      trace('M-22 12L0 -18L22 12', paper, 2) +
      l(-22, 12, -22 + 44 * j, 12, paper, 2) +
      row(count(n), (i) =>
        g((i - (count(n) - 1) / 2) * 6, 17, box(-2, -3, 4, 6, c, 1, ink, 1.5), 0, ease(j * 8 - i)),
      ) +
      g(0, 0, p('M-18 14L0 -15L17 14L2 -4H-3Z', mint) + e(0, -12, 4, 4, gold), 360 * j, 1 - f) +
      g(-28 + 56 * r, 8 - 22 * r, box(-8, -6, 19, 12, mint, 2), -18, r * 2, 1)
    const apex = -12 - 43 * strike(s) - 9 * z
    const tetra =
      p('M-32 -9L0 ' + num(apex) + 'L31 -9L0 -1Z', c) +
      p('M0 -1V' + num(apex) + 'L31 -9Z', mint) +
      l(-28, -10, 0, -2, paper, 2)
    return (
      g(0, 0, l(0, 6, X * f, Y * f - 8, c, 2), 0, u, u, 1 - r) +
      dock(s, board, 0, 0, 0, 1 - r * 0.45) +
      g(X, Y, trace('M-31 -8L0 -26L31 -8Z', c) + tetra, 0, f, f) +
      (s.draw ? dock(s, sheet(c), 21 - 38 * r, 12 + 76 * r, 40 * r, 0.53 * ease(r * 5)) : '')
    )
  },
  MU14(s) {
    const { x, y, c, f, r, i } = s,
      z = snap(s),
      j = join(s),
      path = arc(20, -13, x / 2, -70 - 15 * sin(r * PI * 3), x, y - 43 * f)
    const tape = double(path, shadow, 3) + trace('M20 -13l16 -25l10 18l9 -19', c, 4)
    const deck =
      box(-31, -19, 62, 38, c, 5) +
      box(-22, -13, 44, 21, paper, 6) +
      pair((d) => g(d * 13, -3, spot(ink, 7) + l(0, 0, 5, 0, paper, 2), d * 540 * (f + r))) +
      g(4, 11, box(-9, -4, 18, 9, shadow, 1), j * 19) +
      dot(25, -11, 3, coral) +
      box(-12, -22 - r * 9, 18, 6, gold, 2)
    const horn =
      box(-10, -30, 20, 18, shadow, 3) +
      p('M-9 -15L-26 12H26L9 -15Z', c) +
      e(0, 12, 26, 8, ink) +
      g(0, 12, p('M-19 0Q0 -24 19 0Z', mint), 0, 1, 1 - 2 * z)
    const chips = row(s.cheap ? 3 : 7, (k) =>
      g(((k % 3) - 1) * 15, 4 + (1 - z) * 12 + k * 3, box(-4, -4, 9, 8, k % 2 ? c : paper, 1), k * 17),
    )
    return (
      g(0, 0, tape, 0, j * (1 - r), j * (1 - r)) +
      dock(s, deck, 0, 0, -7 * j) +
      g(
        x,
        y - 33 * f,
        horn + (i ? g(0, -16, gear(gold), -430 * f, 0.6) : ''),
        i ? -18 * (1 - f) : 0,
        enter(s) * (0.6 + 0.4 * f),
      ) +
      print(s, chips)
    )
  },
  AR14(s) {
    const { dx: X, footY: Y, c, r, i, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      turn = 1 - ease(r * 1.3)
    const rail = pair((d) =>
      g(
        d * 38,
        0,
        box(-4, -49, 8, 46, shadow, 2) + e(0, -50, 6, 6, gold) + box(-10, -6, 20, 6, gold, 2),
        d * r * 18,
      ),
    )
    const frames = row(4, (k) =>
      g(
        0,
        -86 + 16 * k + 25 * f,
        box(-32, -9, 64, 18, k === 3 ? gold : c, 2) + box(-27, -6, 54, 12 * (1 - f), paper, 1, ink, 1.6),
        0,
        turn,
        0.74 + 0.27 * f,
      ),
    )
    const rope = double(arc(-38, -47, 0, lerp(-60, -14, j), 38, -47), i ? coral : gold, 4)
    return g(
      X,
      Y,
      rail +
        frames +
        g(0, 0, rope, 0, turn, 1) +
        pair((d) =>
          pair((q) =>
            g(29 * d, -36 + 30 * q, p('M-12 0H0V12Z', gold), -45 * z + 90 * (q < 0 ? 1 : 0), d, -q),
          ),
        ) +
        (i ? g(0, -35, box(-40, -6, 80, 12, coral, 2) + stamp(coral), -37, f, turn) : ''),
      0,
      u,
      u,
    )
  },
  AR20(s) {
    const { x, y, baseColor: color, f, r, c } = s,
      z = snap(s),
      j = join(s),
      red = color === 'ATTACK',
      blue = color === 'BLOCK'
    const roller = pair((d) =>
      g(
        0,
        d * (13 + 12 * (1 - j)),
        box(-31, -9, 62, 18, color ? s.color : c, 8) +
          l(-23, -5, 14, -5, paper, 2) +
          g(25, 0, spot(mint, 9) + l(0, -6, 0, 6, ink, 2), d * 360 * f),
      ),
    )
    const plate = box(-26, -20, 52, 40, c, 2) + dots(-20, -14, 2, 40, 0, paper)
    const relief =
      p('M-21 12L-10 -6L-2 3L8 -11L20 12Z', red ? s.color : c, ink, red ? 5 : 2) + dot(-14, -11, 4, gold)
    const printFace =
      box(-27, -21, 54, 42, paper, 2) + relief + g(26, -21, p('M0 0v13h-13Z', gold), 0, 1, clamp(r * 4))
    return (
      dock(s, plate + roller, 0, 0, -9 + 9 * f) +
      g(x, y, printFace, -21 * r, enter(s) * (1 - 0.75 * r), j * (1 - 0.5 * z)) +
      print(s, g(0, -z * 5, trace('M-21 12L-10 -6L-2 3L8 -11L20 12Z', gold, 4) + g(14, -11, flash(paper)))) +
      (blue && s.guard
        ? toGuard(s, plate, ease(r * 1.6))
        : color === 'SKILL'
          ? row(count(s.draw, 3), (k) =>
              toGuard(s, g(k * 9, -k * 5, sheet(c), k * 11, 0.7), ease(r * 1.7 - k * 0.18)),
            )
          : '')
    )
  },
  PE08(s) {
    const { c, n, f, r, x, dx: X, dy: Y } = s,
      z = snap(s),
      j = join(s),
      u = enter(s),
      h = 19 + 18 * z,
      N = count(n, 7)
    const board =
      box(-23, -45, 64, 50, paper, 5) +
      box(-12, -28, 40, 26, 'none', 1, c, 3) +
      box(-17, -52, 51, 8, ink, 2) +
      row(N, (i) => g(-11 + i * 6, -48, dot(0, 0, 2.3, gold), 0, ease(j * N - i))) +
      g(30, -48, spot(r ? coral : shadow, 5))
    const net =
      p('M-23 0L-13 ' + num(h) + 'H15L25 0', paper, ink, 2) +
      row(
        4,
        (i) => l(-22 + i * 10, 0, -15 + i * 10, h, shadow, 2) + l(-9 + i * 10, 0, -15 + i * 10, h, shadow, 2),
      )
    const y = Y * f - 69 * sin(f * PI),
      tail = row(N, (k) => {
        const t = max(0, f - (k + 1) * 0.045)
        return g(
          X * t,
          Y * t - 69 * sin(t * PI),
          sq(0, 0, 10, 5, k % 2 ? gold : c),
          -35 + 70 * t,
          u * (1 - r),
        )
      })
    return (
      g(X, Y, board + g(0, 3, net, z * 13, 1 - r, 1 - r), 0, u, u) +
      tail +
      g(x, y + 24 * r, ball('#F7934B'), 450 * f, u * (1 - 0.45 * r), u * (1 - 0.35 * z)) +
      g(X, Y + z * 7, trace('M-26 0Q0 14 26 0', ink, 9) + trace('M-26 0Q0 14 26 0', coral, 4), 11 * z, u, u)
    )
  },
  PE20(s) {
    const { x, y, c, f, dx: X, dy: Y, r, i } = s,
      j = join(s),
      z = snap(s),
      u = enter(s),
      cx = X * 0.43,
      cy = Y * 0.48 - 49
    const vest = p('M-20 -20L-9 -25Q0 -5 9 -25L20 -20L14 -3V22H-14V-3Z', mint) + l(-13, 10, 13, 10, paper, 4)
    const tri = dash(0, 0, cx, cy, paper, 3) + dash(cx, cy, X, Y, c, 3) + l(0, 0, X, Y, mint, 3)
    const arrow = p('M-15 -8L0 0L-15 8Z', c)
    return (
      g(0, 0, tri + g(cx, cy, arrow, -22) + g(X - 20, Y - 5, arrow, 19), 0, j, j, 1 - r) +
      dock(
        s,
        box(-31, -26, 62, 52, shadow, 5) +
          trace('M-20 0H20M0 -17V18', paper, 2) +
          e(0, 0, 10, 10, 'none', paper, 2),
        0,
        0,
        -9,
      ) +
      g(lerp(cx, 18, r), lerp(cy, -16, r), vest, 19 * r, u * fold(r), u) +
      g(
        i ? lerp(cx, X, f) : x,
        i ? lerp(cy, Y, f) : y,
        ball(c),
        360 * f * (i ? -1 : 1),
        u * (0.79 + z * 0.08),
      ) +
      print(s, shoe(ink), X + (i ? 10 : -10), Y + 8, i ? 29 : -21) +
      (s.guard && s.last ? toGuard(s, p('M-25 16L0 -25L25 16Z', mint), r) : '')
    )
  },
  SC12(s) {
    const { x, f, dy: Y, c, n, r } = s,
      j = join(s),
      z = snap(s),
      u = enter(s),
      N = count(n, 8)
    const bottle =
      p('M-10 -11V5Q-24 11 -23 26V38H23V26Q24 11 10 5V-11Z', c) +
      box(-13, -15, 26, 8, paper, 3) +
      l(-14, 18, -14, 28, paper, 3) +
      row(N, (i) => e(i % 2 ? 4 : -4, 32 - (i + 1) * 5 * j, 3, 3, paper, ink, 1.5))
    const top =
      row(12, (i) => g(0, 0, box(-4, -21, 8, 8, i % 2 ? gold : coral, 2, ink, 2), 30 * i)) +
      e(0, 0, 17, 17, '#FF9137') +
      e(0, 0, 12, 12, cos(f * PI * 3 + r * PI) > 0 ? '#FFA457' : paper, ink, 2) +
      trace('M-9 3L-3 -4L3 3L8 -4', paper, 3) +
      row(N, (i) => g(0, 0, l(0, -17, 0, -10, ink, 2), (360 * i) / N))
    const spiral = s.cheap
      ? ''
      : row(5, (k) => {
          const t = max(0, f - 0.045 * (1 + k))
          return g(
            s.dx * t,
            Y * t - 60 * sin(t * PI) + 12 * sin(t * PI * 6),
            spot(mint, 5),
            0,
            ease(f * 5) * (1 - r),
          )
        })
    return (
      dock(s, bottle, 0, 6, -7 * j) +
      spiral +
      g(
        x + 9 * sin(3 * PI * r),
        lerp(-12, Y, f) - 60 * sin(f * PI) + 8 * r,
        top,
        25 * j + 410 * f + 245 * r,
        u,
        u * (0.25 + 0.75 * abs(cos(f * PI * 3 + r * PI))),
      ) +
      print(
        s,
        row(12, (i) => g(0, 0, p('M-5 -23L0 -30L5 -23Z', i % 2 ? c : coral, ink, 2), i * 30)),
        s.dx,
        Y,
        0,
        0.83 + 0.22 * z,
      )
    )
  },
  SC20(s) {
    const { x, y, c, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      k = 1 - ease(r * 2)
    const flow =
      box(-12, -32, 24, 64, paper, 7) +
      row(5, (i) => l(-10, i * 10 - 20, -3, i * 10 - 20, shadow, 2)) +
      g(2, 20 - 38 * j * k, spot(c, 7)) +
      box(-17, -40, 34, 10, c, 3)
    const hose = arc(5, -28, x * 0.6, -45, x, y)
    const bubble = e(0, 0, 19, 20, cloud) + flash(paper) + dot(8, 6)
    return (
      dock(s, flow) +
      g(0, 0, double(hose, c, 6), 0, u * k, u * k) +
      (s.ok
        ? g(s.dx, s.dy, e(0, 0, 25, 25, 'none', coral, 2) + g(0, 13, flame(coral), 0, 0.65), 0, j * (1 - r))
        : '') +
      g(
        x,
        y,
        pair((d) => g(d * 16 * (1 - f), d * 6 * (1 - f), bubble)),
        0,
        u * (1 + 0.5 * f - 0.68 * z) * k,
        u * (1 + 0.6 * f - 0.95 * z) * k,
      ) +
      print(
        s,
        pair((d) => g(d * (26 + 5 * z), 0, trace('M0 -12Q-11 0 0 12', c, 4), 0, d, 1)),
      ) +
      dock(s, trace('M7 -24Q36 -23 27 -39Q23 -48 16 -39Q12 -33 25 -36', paper, 4), 0, -8 * r, 0, r)
    )
  },
  TE20(s) {
    const { footX: X, footY: Y, f, c, n, r } = s,
      j = join(s),
      z = snap(s),
      u = enter(s),
      N = count(n),
      top = -70 + 43 * f + 5 * z - 23 * r
    const scrap = row(N + 1, (k) =>
      g(
        0,
        -11 - k * 4,
        p('M-22 0L-19 -9L8 -6L18 -13L23 1Z', k % 2 ? shadow : c) + l(3, -3, 10, -4, paper, 1.7),
        k % 2 ? 6 : -8,
        ease(j * (N + 1) - k),
      ),
    )
    const cube =
      box(-23, -22, 46, 16, c, 4) +
      row(N, (k) => trace('M-20 ' + num(-19 + k * 1.6) + 'l14 1l12 -2l10 2', ink, 1.5))
    const ram =
      pair((d) => box(d * 16 - 5, -86, 10, 90 + top, paper, 3)) +
      box(-28, -94, 56, 13, shadow, 3) +
      box(-34, top - 12, 68, 13, c, 2) +
      row(5, (k) => l(-26 + 12 * k, top - 2, -21 + k * 12, top - 10, ink, 3))
    return (
      g(
        X,
        Y,
        box(-37, -8, 74, 8, ink, 2) +
          g(0, 0, scrap, 0, 1, 1 - 0.64 * f) +
          g(0, 0, cube, 0, clamp(f * 3 - 2), 1) +
          ram,
        0,
        u,
        u,
      ) +
      print(
        s,
        pair((d) => g(d * (29 + z * 8), -13, trace('M0 -9L6 -5L0 0L9 4', shadow, 3), 0, d, 1)),
        X,
        Y,
      ) +
      g(
        X + 19 + 27 * r,
        Y - 8 - 18 * sin(r * PI),
        spot(mint, 6) + l(-4, 0, 4, 0, ink, 2),
        320 * r,
        ease(r * 6),
      )
    )
  },
  HI14(s) {
    const { i, n, r, x, f, c, footX: X, footY: Y } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const ring =
      e(0, 0, 35, 35, wood) +
      e(0, 0, 28, 28, paper) +
      row(6, (k) => g(0, 0, box(-3, -27, 6, 27, wood, 1), 60 * k)) +
      row(count(n, 12), (k) => g(0, 0, l(0, -34, 0, -29, lime, 3), k * 30))
    const hub =
      e(0, 0, 19, 19, c) + e(0, 0, 13, 13, wood) + p('M-4 -6L15 -8L6 4L-4 6Z', gold) + e(0, 0, 5, 5, ink)
    const rut = pair((d) => l(-31, d * 3, 29, d * 3, wood, 3))
    return (
      g(
        x,
        (Y - 35) * f - 29 * sin(f * PI) + 5 * z,
        g(0, 0, ring, 330 * (f + r), 1 - r) +
          g(0, -8 * r, hub, (i ? -1 : 1) * (510 * f - 220 * r), j * (1 - r)) +
          g(
            0,
            0,
            p('M-30 -10L-8 -21L8 -13L23 -19V17L6 22L-9 14L-30 20Z', gold) + dash(-21, 9, 8, -11),
            18,
            r,
          ),
        0,
        u,
        u,
      ) +
      print(
        s,
        g(0, 0, rut, -13) + (i ? g(0, 0, rut, 13) : '') + g(0, -5, p('M-6 0L4 -17L10 0Z', wood), z * 26),
        X,
        Y - 10,
      )
    )
  },
  HI20(s) {
    const { x, y, c, f, n, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const register =
      box(-33, -25, 66, 50, wood, 3) +
      pair((d) =>
        g(
          d * 15,
          0,
          box(-14, -22, 28, 44, paper, 2) + row(4, (k) => l(-10, k * 9 - 12, 9, k * 9 - 12, shadow, 1.7)),
          0,
          d * (1 - r),
          1,
        ),
      )
    const tab =
      box(-15, -24, 30, 48, paper, 2) +
      lines() +
      p('M-6 -24H6V-4L0 -9L-6 -4Z', c) +
      box(-11, 10, 22, 11, lime, 1, ink, 1.5)
    const seal = box(-17, -9, 34, 18, coral, 3) + box(-8, -26, 16, 18, wood, 5) + e(0, -25, 12, 6, gold)
    return (
      dock(s, register, 0, 0, 0, 1 - 0.9 * r, 1) +
      g(x, y, tab, -13 * (1 - f), u * (1 - r), u) +
      g(x, y - 52 + 50 * f - 32 * r, seal, 12 * (1 - j), u, u * (1 - 0.3 * z)) +
      print(
        s,
        stamp(n ? lime : c) + row(count(n), (k) => g(0, 0, l(0, -14, 0, -7, shadow, 2), 45 * k)),
        s.dx,
        s.dy + 7,
      ) +
      dock(s, p('M14 -14L26 -21V-9Z', paper) + dots(29, -16, 3, 6, 5, c), 8 * r, 14 * r, 19 * r, r)
    )
  },
  HO14(s) {
    const { f, c, n, r, footX: X, footY: Y } = s,
      j = join(s),
      u = enter(s),
      z = snap(s),
      k = ease(r * 1.5)
    const flower = row(5, (a) => g(0, 0, e(0, -9, 6, 8, paper, ink, 2), 72 * a)) + spot(gold, 6)
    const bowl =
      p('M-28 -15H28L17 -3H-17Z', mint) + p('M-22 -15Q0 -37 22 -15Z', paper) + l(-8, -18, 3, -21, coral, 3)
    const cloth = pair((d) => g(0, 0, p('M-30 -10Q-26 25 0 20V3Z', c), d * (1 - k) * 39, d, 1))
    return (
      dock(
        s,
        cloth + g(0, 0, flower, 0, 0.55) + g(0, -9, seam(gold), 0, 1 - j + k),
        0,
        0,
        0,
        1 - 0.45 * f - 0.45 * k,
      ) +
      g(
        X,
        Y,
        pair((d) => g(d * 25, -24, box(-4, 0, 8, 23, wood, 2), d * 80 * (1 - j))) +
          box(-39, -32, 78, 10, wood, 3) +
          g(0, -31, bowl) +
          g(0, -44 - 34 * z, e(0, 0, 30, 7, c) + e(0, -9, 7, 5, gold), z * 14),
        0,
        u * (0.45 + 0.55 * f - 0.65 * k),
        u,
      ) +
      print(s, flower, X, Y - 62, 0, z) +
      (s.first
        ? row(count(n, 4), (a) => {
            const t = ease(f * 1.4 - a * 0.13) * (s.guard ? 1 - k : 1)
            return g(X * t, lerp(-9, Y - 31, t) - a * 9, bowl, 0, j * 0.62)
          })
        : '')
    )
  },
  HO20(s) {
    const { n, x, f, dy: Y, r } = s,
      j = join(s),
      z = snap(s)
    const pan = p('M-32 0Q0 45 32 0Z', shadow) + e(0, 0, 32, 8, ink) + connect(-30, 0, -59, -9, wood, 7)
    const cubes = row(count(n, 3), (i) =>
      g(
        (i - 1) * 15,
        -3 - 30 * (1 - j),
        box(-6, -6, 12, 12, i % 2 ? mint : coral, 2) + l(-3, -3, 2, -3, paper, 2),
        i * 25,
      ),
    )
    const rice = row(s.cheap ? 5 : 11, (i) =>
      g(((i % 5) - 2) * 8, -6 - (i % 3) * 5, e(0, 0, 6, 3, gold, ink, 1.6), i * 41),
    )
    const egg =
      p('M-22 1Q-23 -9 -10 -8Q1 -22 11 -10Q25 -11 22 2Q26 16 6 12Q-17 20 -22 1Z', paper) + spot('#FFBA55', 9)
    return (
      dock(
        s,
        pan +
          g(0, 0, cubes + rice, 0, 1 - f) +
          g(-24 + 48 * r, 10, box(-8, -9, 16, 12, mint, 2) + connect(0, -8, 0, -34, wood, 4), 21 * r, r),
        -13 * j + 17 * f,
        3,
        25 * j - 49 * f,
      ) +
      g(x, Y * f - 61 * sin(f * PI), rice + cubes, 183 * f, j * (1 + 0.42 * z), j) +
      print(s, egg, s.dx, Y - 22 * z) +
      row(s.first ? s.draw : 0, (i) =>
        g(-18 - i * 15, 9 + 50 * r, p('M0 0H21L21 18Z', paper), i * 12, ease(r * 4)),
      )
    )
  },
  ET14(s) {
    const { c, n, i, f, r, dx: X, dy: Y } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const ballot =
      box(-32, -17, 64, 47, mint, 5) +
      box(-37, -26, 74, 12, c, 2) +
      l(-24, -20, 24, -20, ink, 4) +
      row(n, (k) =>
        g(
          (k - (n - 1) / 2) * 18,
          11,
          box(-8, -10, 16, 20, paper, 2) + (k < i ? g(0, 0, tick(c), 0, 0.56) : ''),
          0,
          j,
        ),
      )
    const vote = box(-17, -11, 34, 22, paper, 3) + trace('M-16 -9L0 3L16 -9', shadow, 2)
    const wreath = pair((d) => row(4, (k) => g(0, 0, g(0, -24, tick(c), -64, 0.7), d * (45 + k * 39), d, 1)))
    return (
      g(
        X,
        Y,
        ballot +
          pair((d) => g(d * (21 + 17 * j), -26, palm(gold), -70 * d, 0.48 * (1 - f))) +
          g(0, -47 + 43 * f, vote, -21 * (1 - f), 1, 1 - 0.8 * f) +
          g(
            0,
            -41,
            row(n, (k) => g(k * 14 - 18, 0, vote, 12, 0.48, k < i ? 0 : 0.48)),
          ),
        0,
        u * (1 - r * 0.8),
        u,
      ) +
      print(s, i ? g((i - 1 - (n - 1) / 2) * 18, 10, tick(c), -13, 0.95 + z * 0.3) : stamp(c)) +
      g(X, Y, wreath, 0, ease(r * 4) * (1 - ease((r - 0.5) * 2)), ease(r * 3)) +
      (s.draw && s.last ? toGuard(s, vote, ease(r * 2)) : '')
    )
  },
  SO14(s) {
    const { c, f, n, r, x, footX: X, footY: Y } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const crane =
      trace('M-21 22V-35H25L-19 -15', ink, 6) +
      l(-19, -31, 11, -31, gold, 2) +
      l(19, -29, 19, -6 - 21 * r, ink, 2) +
      g(19, -6 - 21 * r, trace('M0 0v6q-6 7 -10 -1', ink, 3))
    const ship =
      p('M-37 0H37L24 17H-22Z', mint) +
      box(-23, -22, 16, 21, paper, 3) +
      dots(-15, 9, 4, 10, 0, shadow) +
      row(count(n, 2), (i) =>
        g(
          4 + i * 18,
          -8 - 21 * (1 - j),
          box(-9, -8, 18, 16, i ? gold : c, 2) + trace('M-4 -5V5M3 -5V5', ink, 1.6),
        ),
      )
    const anchor =
      e(0, -28, 7, 7, paper) + trace('M0 -20V10M-11 -14H11M-22 -4Q0 20 22 -4M-22 4V-6H-13M13 -6H22V4', c, 6)
    return (
      dock(s, crane + (s.draw ? g(13, 6 - 21 * r, sheet(c), 12, r * 0.53) : ''), 0, 8) +
      dock(
        s,
        ship + g(-16, -28, trace('M0 0q-9 -21 6 -19q13 8 1 10', paper, 4), 0, r),
        x,
        (Y - 21) * f,
        sin(f * PI * 3) * 6,
      ) +
      g(
        X,
        Y - 7,
        pair((d) => g(d * (8 + 26 * f), 0, box(-6, -20, 12, 20, coral, 4) + l(-5, -10, 5, -10, paper, 3))),
        0,
        u,
      ) +
      print(s, anchor + trace('M-33 6Q-15 -10 0 6T33 6', mint, 5), X, Y - 17 - 10 * z, 0, 1)
    )
  },
  // Picture, sound and language
  AR_KO(s) {
    const { c, b, x, y, f, r, n } = s,
      j = join(s),
      z = snap(s),
      u = enter(s)
    const frame = box(-31, -26, 62, 52, 'none', 2, ink, 7) + box(-31, -26, 62, 52, 'none', 2, c, 3)
    const comic =
      p('M-28 20V-21H28V14L18 20Z', paper) +
      g(
        4 * f,
        -3 * f,
        p(
          'M-28 18Q-18 3 -14 -4L-21 -21L-5 -13Q4 -15 9 -11L23 -21L20 -5Q27 14 7 18Z',
          n && !s.guard ? ink : b,
        ) +
          dot(-6, -2, 3, paper) +
          dot(10, -2, 3, paper) +
          trace('M-9 6L2 10L9 5', coral, 2),
        -8 * j,
        0.6 + 0.4 * j + 0.2 * z,
      )
    return (
      g(
        x,
        y,
        comic + g(0, 35 * (1 - j), box(-24, -6, 48, 12, b, 1) + lines(), 0, 1, 1, 1 - j),
        0,
        u * (1 - r),
        u,
      ) +
      g(
        lerp(x, s.sx, s.guard ? r : 0),
        lerp(y, s.sy, s.guard ? r : 0),
        frame,
        6 * (1 - j),
        u * (1 - 0.85 * r),
        u,
      ) +
      print(s, p('M14 23H31V6Z', b))
    )
  },
  AR_MU(s) {
    const { baseColor: c, color, b, x, y, f, r } = s,
      j = join(s),
      z = snap(s),
      u = enter(s),
      repeat = s.ok && c ? 2 : 1
    const sleeve =
      box(-30, -30, 60, 60, s.c, 3) +
      p('M-30 19L-12 -6L1 10L28 -18V28H-30Z', c ? color : b) +
      dot(-14, -14, 7, paper)
    const grooves = row(
      repeat,
      (k) =>
        trace(
          'M-14 7C-24 -20 15 -24 16 -3C17 17 -10 16 -8 0Q-5 -8 5 0',
          c ? color : b,
          c === 'ATTACK' ? 5 : 2,
        ) + (k ? e(0, 0, 21, 21, 'none', color, 2) : ''),
    )
    const record = e(0, 0, 24, 24, ink) + grooves + spot(b, 6)
    const cover =
      c === 'BLOCK' ? box(-25, -25, 50, 50, 'none', 2, color, 5) : c === 'SKILL' ? sheet(color) : ''
    return (
      g(
        x,
        y,
        sleeve +
          row(repeat, (k) => g(-12 * (k + 1) * f * (1 - r), -12 * (k + 1) * f * (1 - r), cover, 6 * k)) +
          g(34 * (1 - j) + 23 * f * (1 - r), -14 * (1 - j), record, 470 * f),
        0,
        u,
        u,
      ) +
      print(
        s,
        row(4, (k) => g(0, 0, g(24 + 13 * z, 0, box(-10, -4, 20, 8, c ? color : b, 2)), k * 90 + 45)),
      )
    )
  },
  AR_SC(s) {
    const { x, y, c, b, f, r, ok, color } = s,
      j = join(s),
      z = snap(s),
      u = enter(s)
    const lamp =
      p('M-9 0V9Q-32 23 -15 37H15Q32 24 9 9V0Z', b) +
      box(-12, -6, 24, 10, ink, 3) +
      l(0, -15, 0, 0, c, 5) +
      dot(-12, 20)
    const glass = p('M-19 -17L0 -23L19 -17V3L0 23L-19 3Z', color) + flash(paper)
    const flameBrush =
      p('M29 -10L27 11L11 10Q-8 22 -26 7Q-12 6 -13 -14Q-3 -4 11 -10Z', c) +
      p('M24 -8V8L10 6L13 -6Z', color, ink, 2)
    return (
      dock(
        s,
        lamp +
          g(-30, -30, brush(c), 19 - 26 * j) +
          g(0, -29 + 16 * j, tear(color), 0, 0.35 * (1 - f)) +
          dot(-50, -33, 4 * r, color),
      ) +
      g(
        x,
        y - 13 * (1 - f),
        flameBrush + (ok && s.baseColor === 'ATTACK' ? g(-7, 0, flame(coral), 90, 0.52) : ''),
        s.a,
        u * j * (1 - r),
        u * j,
      ) +
      print(
        s,
        row(3, (i) => g(0, 0, leaf(color), i * 51 + 35, 0.8 + 0.4 * z)),
      ) +
      (ok && s.guard ? toGuard(s, glass, ease(r * 1.7)) : '')
    )
  },
  EN_SC(s) {
    const { x, y, c, b, n, r } = s,
      j = join(s),
      z = snap(s),
      u = enter(s)
    const stem = 'M-20 -27V-15L0 1L21 -15V-27M0 1V24'
    const glass =
      double(stem, b, 11) +
      dash(-20, -25, -20, -10, c, 4) +
      l(21, -25, 21, -12, ink, 3) +
      row(count(n, 5), (k) => dot(-12 + 7 * k, 18, 2.4, coral))
    const vial = p('M-22 -6H-7L2 -13H15L24 0L15 13H2L-7 6H-22Z', c) + lines(shadow)
    return (
      dock(
        s,
        glass +
          g(
            0,
            -34 * (1 - j),
            pair((d) => g(19 * d, -16, d > 0 ? l(-9, 0, 9, 0, ink) : dash(-9, 0, 9, 0, ink), d * 70)),
          ),
        0,
        0,
        -30 * j,
        1 - r * 0.8,
      ) +
      g(x, y, g(0, 0, vial, 0, 1 - 0.87 * z, 1) + dash(-46, 3, -20, 2, c, 4), s.a, u * j) +
      print(
        s,
        pair((d) => g(9 * z, d * (13 + 12 * z), p('M-6 -8L10 0L-3 7Z', b), d * 33)),
      ) +
      toGuard(s, g(0, 0, box(-6, -17, 12, 34, paper, 6) + dash(0, -10, 0, 11, shadow)), r, -14, -8)
    )
  },
  // A pledge becomes the mechanism of each pair
  ET_AR(s) {
    const { c, b, x, y, f, r } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const tape = p('M-23 -15H11L22 -4V22H5V1H-23Z', b) + g(-15, -7, tick(c), 0, 0.59)
    const edge = 'M-23 -10H9L17 -3V24'
    const roll = e(0, 0, 21, 21, c) + e(0, 0, 11, 11, paper) + tick(ink, 3)
    return (
      dock(s, roll, 0, 0, -270 * f) +
      g(
        x,
        y,
        tape +
          g(
            0,
            0,
            trace(edge, s.baseColor ? s.color : c, 7) + (s.ok ? trace('M-20 -18H16L25 -8V17', c, 4) : ''),
            0,
            j,
            1,
          ) +
          g(15, 19 - 44 * r, spot(b, 5), 0, 1 - r),
        0,
        u,
        u,
      ) +
      print(s, trace(edge, paper, 5)) +
      g(
        lerp(x, s.guard ? s.sx : x, r),
        lerp(y, s.guard ? s.sy : y, r),
        p('M-18 0Q9 -16 20 2L13 8Q0 -5 -18 5Z', c),
        -90 * z + 200 * r,
        z + r,
      )
    )
  },
  ET_MA(s) {
    const { c, b, n, ok, x, y, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const medal =
      p('M0 -29A29 29 0 0 0 0 29Z', b, ink, ok ? 5 : 3) +
      l(0, -29, 0, 29, c, ok ? 7 : 4) +
      g(-12, 0, tick(ink), 0, 0.65)
    const equal = pair((d) => g(-13 * d, 0, l(0, -5, 0, 5, paper, 3)))
    return (
      dock(
        s,
        pair((d) => g(0, d * 33, seam(c), 0, 1 - f)) +
          row(count(n), (k) => g(0, 0, dot(0, -30, 3, ink), (k * 360) / n, u * (1 - f))) +
          g(0, 0, l(0, -41, 0, 41, b, 5), 0, 1, j * (1 - r)),
      ) +
      pair((d) =>
        g(
          d > 0 ? x : s.sx * f,
          d > 0 ? y : s.sy * f,
          medal + g(-5, 0, equal, 0, 1 - r, 1),
          0,
          -d * u,
          u * (1 - 0.18 * z),
        ),
      )
    )
  },
  ET_PE(s) {
    const { x, y, c, b, i, r, f } = s,
      j = join(s),
      z = snap(s),
      u = enter(s)
    const fist =
      p('M-15 12L-20 -8Q-19 -15 -13 -15L9 -17Q20 -18 19 -7L13 12Z', gold) +
      trace('M-10 -14L-9 -4M-2 -15V-5M7 -15V-6M-18 -3L-2 0L2 6', ink, 2)
    const hand = (i ? palm(gold) : fist) + cuff(b) + g(0, 18, seam(c), 0, 0.66)
    return (
      pair((d) =>
        g(
          d > 0 ? x - 23 * (1 - j) : 20 + (1 - j) * 18,
          y * (d > 0 ? 1 : 0.05) + 26 * r,
          hand,
          d * (88 - 74 * r),
          u * (d > 0 ? 1 : 1 - f),
          u * (1 - 0.31 * z),
        ),
      ) +
      print(
        s,
        pair((d) => g(d * 8, -8 * z, tick(c), -19 * d, 0.76)),
      ) +
      g(
        0,
        26,
        pair((d) => g(d * 19, 0, cuff(b))),
        0,
        r,
        r,
      ) +
      (s.last && s.draw ? toGuard(s, sheet(c), r) : '')
    )
  },
  ET_SC(s) {
    const { x, y, c, b, extra, f, r } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const strap = trace('M-33 -5Q-13 -22 -24 3Q-30 15 -17 9T-5 -15Q-8 9 15 -3L31 3', c, 5)
    const lens = box(-18, -16, 36, 32, b, 9) + flash(paper) + l(-11, 11, 10, 11, paper, 2)
    const pairLens =
      pair((d) => g(d * (19 - 15 * z), 0, lens, d * 6 * (1 - f))) +
      g(0, -4, e(0, 0, 6, 6, extra ? gold : paper))
    return (
      dock(s, g(-34, -6, sheet(c), -9, 1 - f) + g(0, 0, strap, 0, 1, 1 - j)) +
      g(
        x,
        y,
        g(0, 0, strap, 0, 1 + r * 0.3, 1.7 - j * 0.4) +
          g(0, 0, pairLens, 0, j, 1) +
          g(0, -40 * (1 - j), tear(mint), 0, 0.67, 0.63 * (1 - f)) +
          g(33, -18 + 16 * r, box(-5, -6, 10, 12, extra ? gold : c, 2)),
        0,
        u,
        u,
      ) +
      (s.guard ? toGuard(s, lens, ease(r * 1.7)) : '')
    )
  },
  ET_SO(s) {
    const { x, y, f, r, i, c, b } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const seat =
      box(-8, -13, 16, 19, i ? c : paper, 5) + l(-10, 4, 10, 4, ink, 4) + (i ? dot(0, -5, 3, ink) : '')
    const table = e(0, 5, 35, 17, wood) + e(0, 0, 35, 17, b) + pair((d) => g(d * 22, -14, seat, d * 8))
    const pin = p('M0 0Q-17 -21 0 -24Q17 -21 0 0Z', c) + dot(0, -15)
    return (
      dock(s, table + g(0, -5 - 15 * (1 - j), pin), 0, 0, 0, 1, 0.97 - 0.84 * r) +
      g(0, 0, connect(0, 0, x, y, b, 9), 0, j * (1 - r), j * (1 - r)) +
      g(
        x,
        y,
        g(0, 0, table, 0, 1, 1 - 0.83 * r) +
          g(0, -9, p('M-21 7L-13 -15H16L24 7Z', paper) + tick(c), 0, i ? -1 : 1, 0.25 + 0.75 * z),
        i ? 180 * f : 0,
        u * j,
      )
    )
  },
  // History. Scrolls and records are physical parts of the paired mechanism.
  HI_AR(s) {
    const { x, y, c, b, r, f } = s,
      j = join(s),
      u = enter(s),
      z = snap(s),
      pigment = s.baseColor ? s.color : b
    const crack = 'M-21 -24L-8 -9L-14 -4L10 11L13 23'
    const plaster = p('M-29 -15L-22 -24L15 -26L28 -8L23 18L9 26L-28 13Z', c) + trace(crack, shadow, 3)
    const mural =
      g(0, 0, p('M-19 9Q-4 -32 4 -8Q18 -18 20 -1L13 12Z', pigment) + dot(-3, -6), 0, j, 1, 1 - r) +
      trace(crack, s.baseColor === 'ATTACK' && s.hit && s.h >= 0 ? lime : ink, 2)
    return (
      dock(s, plaster + g(-22 + 45 * j, -27 + 40 * j, brush(b), 152, 1 - f), 0, 0, 0, 1 - f * 0.45) +
      g(x, y, plaster + mural, 17 * (1 - j), u * j, u) +
      print(s, dots(-13, -22 - 13 * z, 4, 7, -2, c, 3)) +
      (s.guard ? toGuard(s, plaster, r) : '')
    )
  },
  HI_ET(s) {
    const { c, b, x, y, r, f, n } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const panel =
      box(-23, -9, 46, 35, wood, 3) +
      pair((d) => g(d * 10, 3, box(-9, -25, 18, 37, c, 2) + g(0, -5, lines(), 90, 0.75), 0, 1, 1 - r))
    const podium = panel + box(-30, 15, 60, 10, shadow, 3) + box(-27, -15, 54, 10, wood, 2)
    const oath = palm(b) + cuff(c)
    return (
      dock(s, podium + g(0, 7, oath, -40 * j, 0.69 * (1 - f), 0.49, 0.55)) +
      g(x, y - 26 * (1 - f), oath, 21 - 21 * j + 83 * r, u * (1 + 0.15 * z), u * (1 - r)) +
      print(
        s,
        row(5, (k) => l(k * 5 - 11, -7, k * 5 - 14, 6, c, 2)),
      ) +
      (s.ok && s.guard
        ? toGuard(s, box(-23, -10, 46, 30, c, 4) + dots(-15, 5, count(n), 4, 0, lime, 1.7), r)
        : '')
    )
  },
  HI_KO(s) {
    const { x, y, c, b, r, n } = s,
      j = join(s),
      u = enter(s),
      z = snap(s),
      w = 3 + (s.ok ? count(n, 12) * 0.45 : 0)
    const scroll =
      box(-19, -29, 38, 58, paper, 1) +
      pair((d) => g(0, d * 29, box(-25, -4, 50, 8, c, 3) + g(0, -11 * d, lines(), 0, 0.72)))
    return (
      dock(
        s,
        scroll + g(7, -22 + 41 * j, brush(b), -53, 1, 1 - r) + l(-9, -18, -9, -18 + 36 * j, coral, w),
        0,
        0,
        0,
        1,
        (0.33 + 0.67 * j) * (1 - r),
      ) +
      g(
        x,
        y,
        p('M-19 -24H15V9L-2 20L-19 9Z', gold) + trace('M-10 -18V6H10V-8H-2V0', coral, w),
        0,
        u * j,
        u * j,
      ) +
      print(s, stamp('#CB5B56'), s.dx, s.dy + 9, 0, 0.74 + 0.32 * z)
    )
  },
  HI_MA(s) {
    const { c, b, n, x, y, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      len = max(3, count(n))
    const steps = row(len, (i) => {
      const t = (i + 1) / len
      return g(
        x * t,
        y * t + (1 - j) * 18 * sin(i * 13) + 11 * z + 12 * sin(r * PI),
        p('M-12 -15V-6H10V13H-12Z', c) +
          l(3, -6, 3, 3, b, 5) +
          g(0, 6, dot(0, 0, 3, lime), 0, i < n ? strike(s) : 0),
        35 * (1 - j) * cos(i * 7) + i * 55 * r,
        u,
      )
    })
    return (
      g(0, 0, connect(0, 0, x, y, b, 7), 0, u * (1 - r), u) +
      steps +
      g(x, y, box(-7, -25, 14, 42, b, 3) + l(-5, -16, 5, -16, paper), 0, j, j * (1 - 0.38 * z)) +
      dock(s, box(-13, -17, 26, 34, 'none', 2, c, 3) + dash(-9, -5, 10, -5), 0, 0, 0, 1 - f + r)
    )
  },
  HI_MU(s) {
    const { i, x, f, y, c, b, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      h = i === 2 ? 1.1 + count(s.extra, 10) * 0.05 : 1
    const crown =
      p(i === 1 ? 'M-24 7L-14 -23L0 -8L14 -23L24 7Z' : 'M-21 7L-25 -17L-10 -6L0 -26L10 -6L25 -17L21 7Z', c) +
      box(-23, 5, 46, 10, gold, 2) +
      dot(0, 0, 4, i === 2 ? lime : b)
    const score =
      row(4, (k) => l(0, k * 7 - 6, x, k * 7 - 6 + y, shadow, 2)) +
      l(x * 0.5, y * 0.5 - 6, x * 0.5, y * 0.5 + 18, ink, 3)
    return (
      g(0, 0, score, 0, u * (1 - r), u) +
      dock(
        s,
        pair((d) => g(14 * d, -6, crown, 0, 0.48 * (1 - f))),
      ) +
      g(x, y - 34 * sin(f * PI), crown, 21 * sin(2 * PI * f), u, u * h * (1 - 0.64 * z)) +
      print(s, trace('M-36 0H-18L-10 -14L0 12L10 -11L18 0H36', b, 5)) +
      dock(s, p('M-8 -26H8V23L0 16L-8 23Z', b) + lines(), 0, 0, 0, j * r)
    )
  },
  HI_PE(s) {
    const { x, y, c, b, n, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const post =
      p('M-18 10L-11 -14H11L18 10Z', c) +
      box(-19, -18, 38, 7, wood, 2) +
      row(count(n, 4), (k) => l(-9, k * 5 - 9, 9, k * 5 - 9, ink, 2))
    const beacons = row(3, (k) => {
      const t = k * 0.5,
        kick = clamp((f - t) * 8 + j),
        cool = ease(3 * r - k)
      return g(
        s.dx * t,
        s.dy * t + 19,
        post + g(0, -16, flame(coral), 0, kick * (1 - cool), kick * (0.52 + count(n, 5) * 0.13) * (1 - cool)),
        k === 2 ? 83 * z : 0,
        u,
        u * (1 - cool),
      )
    })
    return (
      beacons +
      g(
        x,
        y - 17 * sin(f * PI),
        box(-27, -7, 54, 14, b, 7) + box(17, -8, 10, 16, gold, 4) + l(-21, -3, 11, -3, paper, 2),
        -79 * (1 - j),
        u * (1 - 0.27 * z),
        u,
      ) +
      (s.guard ? toGuard(s, p('M-21 7Q-32 -6 -15 -9Q0 -32 16 -7Q37 -3 19 9Q0 31 -21 7Z', paper), r) : '')
    )
  },
  HI_SC(s) {
    const { c, b, n, r, x, y, f } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const page = pair((d) =>
      g(
        d * 16,
        0,
        box(-15, -22, 30, 44, c, 1) +
          row(3, (i) => l(-11, i * 8 - 14, -11 + (8 + count(n, 10)) * j, i * 8 - 14, shadow, 2)),
      ),
    )
    const corner =
      p('M-21 -16L8 -18L21 -1L-10 19L-22 14Z', c) +
      p('M-11 19Q9 -12 21 -1L15 9Z', ink) +
      trace('M-14 0L-3 -11H5', b, 3)
    return (
      dock(s, g(0, 0, page, 0, 1, 1, 1 - 0.85 * r) + g(-19 + 38 * j, 28, flame(b), 0, 0.78 * (1 - r))) +
      g(x, y, corner, 53 * f, u * j * (1 - z), u * j) +
      print(s, spot(coral, 6) + (s.ok ? g(5, 13 + 9 * z, tear(lime), 0, 0.47) : ''))
    )
  },
  HI_SO(s) {
    const { x, y, c, b, r, main, n } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const region = p('M0 -19L25 -26L29 12L0 22Z', c) + p('M5 -14L17 -20L13 -8L20 5L8 11Z', b)
    const border = row(5, (k) => g(0, k * 8 - 16, box(-5, -3, 10, 6, paper, 1, ink, 1.7)))
    if (!main)
      return g(
        x,
        y,
        region + border + dots(9, -14, count(n), 1, 3, lime, 1.6),
        -27 + z * 21,
        u * j * (1 - r),
        u,
      )
    return (
      dock(s, pair((d) => g(0, 0, region, 0, d, 1)) + dash(0, -20, 0, 22), 0, 0, 0, 1 - 0.68 * j, 1) +
      g(x, y, border + g(0, 11, stamp(b), 0, 0.64 * (1 - r), 0.64), 0, u * j, u) +
      print(
        s,
        pair((d) => g(d * 16 * z, 0, region, d * 11, d, 1)),
      )
    )
  },
  HI_TE(s) {
    const { c, b, x, y, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      level = j * (1 - ease(r * 1.7))
    const gauge =
      box(-16, -40, 32, 57, paper, 5) +
      box(-13, 13 - 48 * level, 26, 48 * level, cloud, 3, ink, 1.5) +
      row(5, (k) => l(-15, -31 + 9 * k, -6, -31 + 9 * k, ink, 2)) +
      box(-22, -44, 44, 6, c, 3)
    const valve =
      g(15, 14, gear(b), 360 * f + 45 * r, 0.82) + (s.ok ? g(-15, 14, gear(lime), -180 * f, 0.45) : '')
    const gutter =
      connect(18, 7, x, y - 43 * j, shadow, 6) +
      g(
        x,
        y - 43 * j,
        box(-21, -6, 42, 12, b, 4) + pair((d) => g(d * (5 + 9 * z), 0, box(-5, -4, 10, 8, c, 2))),
        0,
        u,
      )
    return (
      g(0, 0, gutter, 0, j, j, 1 - r) +
      dock(s, gauge + valve, 0, -10 * level) +
      g(
        x,
        y - 43 * (1 - f),
        row(3, (k) =>
          g((k - 1) * 14, k === 1 ? 3 : -4, tear(cloud) + (s.ok ? dot(3, 5, 4, lime) : ''), 0, 0.78),
        ),
        0,
        j * f,
        j * f * (1 - 0.56 * z),
      ) +
      print(s, trace('M-26 0Q-15 9 0 0T26 0', cloud, 5))
    )
  },
  // Lunchroom and language lab
  HO_MU(s) {
    const { x, y, c, b, r, f, i } = s,
      j = join(s),
      z = snap(s)
    const cells = [
      [-13, 7, 34, 26],
      [17, 7, 20, 26],
      [-20, -13, 20, 11],
      [0, -13, 12, 11],
      [17, -13, 16, 11],
    ]
    const [cx, cy, w, h] = cells[i]
    const tray =
      box(-35, -25, 70, 50, cloud, 6) +
      row(i > 2 ? 5 : 3, (k) => {
        const [a, d, m, n] = cells[k]
        return sq(a, d, m, n, k === i ? c : paper, 4)
      })
    const spoons = pair((d) =>
      g(
        lerp(d * 29, cx, d === (i % 2 ? 1 : -1) ? j * (1 - r) : 0),
        lerp(-18, cy, j * (1 - r)),
        connect(0, 0, 0, -35, b, 5) + e(0, 0, d > 0 ? 9 : 6, 8, shadow),
        d * 37 * (1 - r),
      ),
    )
    return (
      dock(s, tray + spoons) +
      g(
        x + cx * (1 - f),
        y + cy * (1 - f),
        sq(0, 0, w, h, c, 5) + sq(0, 0, w - 6, h - 5, b, 3),
        0,
        j * (1 + f * 0.4),
        j,
      ) +
      print(s, box(-w, -h, w * 2, h * 2, 'none', 6, b, 4), s.dx, s.dy, 0, 0.9 + 0.32 * z)
    )
  },
  HO_PE(s) {
    const { c, b, r, x, y, f } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const court = box(-30, -21, 60, 42, c, 3) + e(0, 0, 11, 11, paper) + l(0, -21, 0, 21, ink, 2)
    const skin = row(3, (k) =>
      g(0, 0, p('M0 0Q-21 -26 0 -31Q22 -22 0 0Z', '#FFAA54') + l(0, -6, 0, -22, paper, 2), 120 * k + 22 * j),
    )
    const wedge = p('M-13 0A13 13 0 0 0 13 0Z', gold)
    return (
      dock(s, court + g(0, 0, skin, 0, 0.66 + j * 0.34), 0, 0, -45 * r, 1 - 0.55 * r, 1 - 0.39 * r) +
      g(
        x,
        y - 34 * sin(f * PI),
        ball('#FFA340') + g(0, -16, leaf(lime), 36, 0.48) + l(-11, 5, 11, 5, b, 3),
        245 * f,
        u * j,
        u * j * (1 - 0.42 * z),
      ) +
      print(
        s,
        pair((d) => g(22 * d * z, 0, wedge, d * 90)),
      ) +
      (s.ok ? toGuard(s, skin + pair((d) => g(18 * d, 13, wedge)), r) : '')
    )
  },
  HO_SC(s) {
    const { x, y, c, b, f, r, extra } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const pot =
      box(-29, -4, 58, 35, c, 10) +
      pair((d) => box(24 * d - 10, -4, 20, 8, shadow, 3)) +
      spot(b, 10) +
      l(0, 0, -6 + 10 * j, -4, ink, 2)
    const lid =
      box(-32, -8, 64, 9, b, 4) +
      box(-11, -16, 22, 9, ink, 3) +
      g(18, -6, box(-5, -17, 10, 17, gold, 3), 21 * sin(f * PI * 5) * (1 - r))
    const vapor =
      p('M-10 -34Q-14 -8 -35 1Q0 15 35 1Q14 -8 10 -34Z', paper) + trace('M-19 0Q0 9 19 0', b, s.ok ? 8 : 3)
    return (
      dock(s, pot + g(0, -34 * f * (1 - r), lid, 34 * (1 - j))) +
      g(x, y, vapor, 0, u * f, u * f * (1 - 0.6 * z)) +
      print(s, e(0, 0, 34, 12, 'none', b, 4), s.dx, s.dy + 9) +
      (extra && s.first ? toGuard(s, dots(-8, 0, 4, 5, -3, paper, 4), r) : '')
    )
  },
  HO_TE(s) {
    const { x, y, c, b, i, r, f } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const roller = pair((d) => g(0, d * 19, gear(b), d * 90 * (i + f), 0.59))
    const mat = row(6, (k) => box(-37 + k * 7, -13, 7, 26, wood, 3, ink, 1.8))
    const slice =
      e(0, 0, 17, 17, paper, ink, 6) + sq(-5, -3, 9, 9, c) + sq(5, -5, 9, 9, gold) + sq(2, 6, 10, 9, lime)
    return (
      dock(
        s,
        mat +
          g(-8, 0, box(-16, -11, 38, 22, ink, 6) + g(22, 0, slice, 0, 0.55), 0, j, 1) +
          g(3, 0, roller, 0, 1, 1 + 0.6 * (1 - j)) +
          (i > 1 ? g(-23, 0, roller, 0, 0.7) : '') +
          g(9, -25 + 26 * f - 22 * r, box(-2, -10, 6, 20, b, 2)),
      ) +
      g(x + 15 * (1 - f), y, slice, 130 * f, u * j * (0.63 + 0.47 * f), u * j) +
      print(
        s,
        row(6, (k) => g(0, 0, e(0, -19 - 9 * z, 3, 5, paper, ink, 1.6), 60 * k)),
      )
    )
  },
  KO_EN(s) {
    const { c, b, n, x, y, r } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const plate = p('M-25 -22H25V6L0 27L-25 6Z', c) + lines()
    const strip = box(-24, -6, 48, 12, b, 2) + trace('M-17 0H-8M-3 0H4M10 0H16', ink, 2)
    return (
      g(
        s.sx,
        s.sy,
        plate +
          pair((d) => g(0, d * 14 * (1 - 2 * j) * (1 - r), strip, d * 35 * sin(j * PI))) +
          trace('M-17 11L0 -12L12 9', coral, 3),
        0,
        u,
        u,
      ) + (n ? g(x, y, strip, 0, j, j) + print(s, g(21 + 11 * z, 0, box(-5, -7, 10, 14, c, 2), 27 * z)) : '')
    )
  },
  KO_MU(s) {
    const { c, b, x, y, f, r, guard } = s,
      j = join(s),
      u = enter(s),
      z = snap(s),
      w = s.ok && guard ? 6 : 3
    const net =
      e(0, 0, 19, 19, b, ink, w) +
      trace('M-14 -8H14M-16 1H16M-13 9H13M-8 -15V14M0 -16V16M8 -15V13', shadow, 2)
    const base = box(-6, 14, 12, 22, shadow, 3) + box(-17, 32, 34, 6, ink, 2)
    return (
      dock(
        s,
        g(-14, -21 * (1 - j), sheet(c), -13) +
          base +
          net +
          g(1, 34, trace('M0 0C28 17 49 1 30 -3Q-6 -8 -21 16', ink, 3), 0, r, r),
      ) +
      g(0, 0, connect(-22, 15 - 24 * j, x, y, c, w), 0, u * (1 - r), u) +
      g(x, y, net, 33 * f, j * (0.36 + 0.56 * f + 0.28 * z)) +
      (guard ? toGuard(s, box(-20, -22, 40, 44, c, 5, ink, w) + lines(), r) : '')
    )
  },
  KO_PE(s) {
    const { c, b, x, y, f, extra, r } = s,
      j = join(s),
      z = snap(s),
      u = enter(s),
      k = j * (1 - r)
    const poles = pair((d) =>
      g(d * (6 + 29 * k), 0, box(-4, -29, 8, 58, b, 4) + e(0, -26, 6, 6, gold), d * (1 - f) * 19),
    )
    const banner =
      p('M-35 -17Q0 -9 35 -17V18Q0 25 -35 18Z', c) +
      (s.ok ? row(count(extra, 5), (i) => l(-29 + 10 * i, -10, -32 + 10 * i, 13, paper, 2)) : '') +
      g(0, 0, p('M-3 -11H5L0 5H-4Z', ink) + dot(-2, 11, 3, ink), 16 * sin(f * PI), 1, 1 + 0.5 * z)
    return g(x, y - 7 * sin(f * PI * 4), g(0, 0, banner, 0, k, 1) + poles, 0, u, u)
  },
  KO_SC(s) {
    const { x, y, c, b, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const curve = trace('M-16 8Q-3 18 2 -1T18 -13', shadow, 3)
    const grid =
      box(-25, -25, 50, 50, c, 3) +
      row(
        4,
        (i) =>
          l(-24, i * 10 - 15, 24, i * 10 - 15, paper, 2) + l(i * 10 - 15, -24, i * 10 - 15, 24, paper, 2),
      )
    const slide =
      box(-21, -18, 42, 36, b, 3) +
      curve +
      g(-15 + 30 * f, 9 - 20 * f, spot(coral, 4)) +
      g(-4 - 16 * r, -7 - 11 * r, flash(paper))
    return (
      dock(s, grid + g(0, 0, curve, 0, f, 1)) +
      g(x, y - 17 * (1 - j), slide, -20 * (1 - j), u) +
      print(
        s,
        row(4, (i) => g(0, 0, g(19, 18, trace('M-7 0H0V-8', ink, 5), 0, 1 + z), i * 90)),
      ) +
      (s.ok ? toGuard(s, sheet(c) + curve, r) : '')
    )
  },
  // Mathematics mechanisms driven by a second subject
  MA_AR(s) {
    const { x, y, c, b, r, f } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const squares = row(4, (k) => {
      const a = 41 * 0.62 ** k,
        fold = ease(r * 3 - k * 0.5)
      return g(
        [-13, 19, 24, 15][k] * (1 - fold),
        [0, 8, -12, -15][k] * (1 - fold),
        sq(0, 0, a, a, k % 2 ? paper : c, 1),
        0,
        1 - fold * 0.77,
      )
    })
    const spiral = trace('M-32 19Q-32 -21 6 -21Q33 -21 33 5Q33 20 17 20Q7 20 7 10Q7 4 14 4L11 7', b, 5)
    const frame = box(-34, -21, 68, 42, 'none', 2, s.ok ? gold : ink, s.ok ? 5 : 3)
    return (
      g(
        x,
        y,
        squares +
          g(0, 0, spiral, 0, j, j * (1 - 0.36 * z)) +
          g(0, 0, frame, 0, 1 + 0.16 * z, 1 + 0.26 * z) +
          g(30 * cos(j * PI * 2), 18 * sin(j * PI * 2), brush(b), 127 + j * 270, 1 - f),
        0,
        u,
        u,
      ) + (s.guard ? g(s.sx, s.sy, sq(0, 0, 42, 42, 'none'), 0, f) : '')
    )
  },
  MA_KO(s) {
    const { x, y, ok, extra, c, b, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      N = 3 + (ok ? min(5, Math.ceil(extra / 2)) : 0)
    const copy = row(N, (k) =>
      g(
        (k - (N - 1) / 2) * (52 / N) * (1 - f * 0.65),
        0,
        box(-8, -23, 16, 46, k % 2 ? c : b, 1) + g(0, 0, lines(), 90, 0.7),
        0,
        fold(f * (k % 2 ? 0.5 : 1)),
        1 - r,
      ),
    )
    const proof = pair((d) => box(-23, d * 7 - 3, 46, 6, ink, 1))
    return (
      dock(s, sheet(b) + pair((d) => box(d * 21 - 3, -24, 6, 48, c, 1))) +
      g(x, y, copy + g(0, 0, proof, 0, f, 1 + 0.4 * z), 0, u * j, u)
    )
  },
  MA_MU(s) {
    const { n, x, y, f, c, b, ok, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      N = max(1, count(n))
    const fan = row(N, (k) => {
      const a = (2 * PI) / N,
        radius = 27,
        remains = ok && k === N - 1
      const part =
        N === 1
          ? e(0, 0, 27, 27, c)
          : p(
              'M0 0V-27A27 27 0 0 1 ' + num(radius * sin(a)) + ' ' + num(-radius * cos(a)) + 'Z',
              k % 2 ? b : c,
            )
      return g(
        0,
        0,
        part + (k < n ? l(0, -12, 0, -24, b, 4) : '') + l(0, -27, 0, -31 - k - 6 * z, ink),
        (k * 360) / N + f * 300 + 40 * k * (1 - j),
        remains ? 1 : 1 - r,
      )
    })
    return g(
      x,
      y,
      fan + g(0, 0, connect(0, 4, 0, -31, b, 4) + spot(gold, 6), f * 360, j * (1 - r)),
      0,
      u,
      u * (1 - 0.28 * z),
    )
  },
  MA_PE(s) {
    const { dx: X, dy: Y, n, c, b, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      N = count(n)
    const y = (t: number) => Y * t - 62 * 4 * t * (1 - t)
    const axes =
      connect(-5, 30, X + 9, 30, c, 3) + connect(0, 30, 0, -45, c, 3) + p('M-7 -42L0 -53L7 -42Z', c)
    const route =
      trace(arc(0, 0, X * 0.5, Y * 0.5 - 124, X, Y), shadow, 2) +
      row(N, (k) => {
        const t = (k + 1) / (N + 1)
        return g(t * X, y(t), spot(c, 5), 0, j)
      })
    return (
      g(
        0,
        0,
        axes + route + (s.ok ? g(X * 0.5, y(0.5), shoe(b), 81, j * 0.7) : ''),
        0,
        u,
        u,
        1 - ease(r * 1.5),
      ) +
      g(X * f, y(f), ball(b), 360 * f, j * (1 - r), j * (1 - z * 0.4) * (1 - r)) +
      g(X, Y, dash(0, 0, 0, 30 - Y), -90 * z, 1, 1 - r) +
      print(s, spot(c, 8))
    )
  },
  MA_SC(s) {
    const { n, c, b, x, y, r, i, f } = s,
      j = join(s),
      z = snap(s),
      k = i > 1 ? min(i - 1, 4) : 0,
      N = count(n, 5)
    const stairs = row(N, (m) => g(14 * m, -m * 10, trace('M0 0V-10H14', ink, 4) + dot(0, -10, 3, c)))
    const glass =
      p('M-23 -20L-16 24H16L23 -20Z', paper) +
      p('M-18 1H18L14 21H-14Z', b) +
      e(0, -20, 23, 6, c) +
      dots(-12, 9, 4, 7, 0, paper, 2)
    const foam = e(0, 0, 18, 18, b) + flash(paper) + dot(8, -5, 4)
    return (
      dock(s, glass + g(18, 1, stairs, 0, j, 1 - 0.94 * r) + g(19, 0, dot(0, 0, 4, ink), 0, r), -24, 6) +
      g(
        x + (N - k) * 10 * (1 - f),
        y - ((N - k) * 7 * (1 - f) + 27 * sin(f * PI)),
        foam,
        0,
        j * (1 - 0.52 * z),
      ) +
      print(
        s,
        pair((d) => g(d * (16 + 11 * z), -8 * z, tear(c), d * 55, 0.45)),
      )
    )
  },
  PE_MU(s) {
    const { f, c, b, r, i, x, y } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const pads = row(3, (k) =>
      g((k - 1) * 25, 26, box(-11, -3, 22, 7, k === i ? b : paper, 3) + dot(0, 0, 2, ink)),
    )
    const rope = double(arc(-39, 0, 0, lerp(56, 66 * cos(f * PI * 2), j), 39, 0), c, 4)
    const handles = pair((d) => g(40 * d, 0, box(-4, -7, 9, 22, b, 4), d * 35 * (1 - f)))
    return (
      g(
        x,
        y + 22 * r,
        pads + handles + g(0, 0, rope, 0, 1, 1 - r) + g((i - 1) * 25, 25 * cos(f * PI * 2), spot(gold, 5)),
        0,
        u,
        u,
      ) +
      print(
        s,
        row(i === 2 ? 2 : 1, (k) => g((i === 2 ? k : i) * 18 - 9, 6, shoe(b), k ? 13 : -13, 0.7 + 0.18 * z)),
      ) +
      (s.last && s.guard ? toGuard(s, trace('M0 -43Q55 0 0 43', c, 6), r) : '')
    )
  },
  SC_MU(s) {
    const { x, y, f, i, r, c, b } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const pipes = row(3, (k) => {
      const l = i ? 2 - k : k,
        top = -4 - 10 * l
      const glow = 1 - ease(3 * r + l - 2)
      const offset = (k - 1) * 18
      return (
        box(offset - 8, top, 16, 31 - top, paper, 6) +
        box(offset - 5, top + 9, 10, 20 - top, c, 4, ink, 1.5) +
        g(offset, top, flame(k % 2 ? gold : coral), 0, 0.56 * glow, (0.22 + 0.34 * f + 0.43 * z) * glow) +
        e(offset, top, 9, 4, b)
      )
    })
    return (
      dock(
        s,
        connect(-36, 5, 10, 0, b, 6) + spot(ink, 4),
        35 * f,
        -32,
        (i ? 1 : -1) * (69 * j - 133 * f) * (1 - r),
      ) + g(x, y, pipes, 0, u, u * (0.4 + 0.6 * j))
    )
  },
  SC_PE(s) {
    const { c, b, x, y, n, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      boost = !s.ok
    const pulse = trace('M-29 0H-14L-8 -8L-2 11L7 -17L10 0H30', c, boost ? 3 + count(n, 6) * 0.65 : 3)
    const baton = box(-31, -8, 62, 16, b, 6) + box(24, -11, 8, 22, shadow, 3)
    return (
      dock(s, dash(0, -28, 0, 28) + dots(-25, 16, count(n, 6), 9, 0, coral), 0, 0, 0, 1 - r) +
      g(
        x,
        y,
        g(0, 0, baton, 0, j, 1) + g(18 * z, 0, pulse, 0, 1, (1 + z * 0.41) * (1 - 0.93 * r)),
        s.a - 33 * (1 - f),
        u,
      ) +
      (s.ok && n ? toGuard(s, g(0, 0, pulse, 0, -1, n / 6), r) : '')
    )
  },
  // The campus economy
  SO_AR(s) {
    const { c, b, n, f, r, footX: X, footY: Y } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const plaza = row(9, (k) =>
      g(
        ((k % 3) - 1) * 19,
        (Math.floor(k / 3) - 1) * 15,
        box(-9, -7, 18, 14, k % 3 ? b : c, 1) +
          p(k % 2 ? 'M-7 4L7 -5V5Z' : 'M-7 -5H7L-7 5Z', k === 4 ? coral : paper, 'none'),
        0,
        1,
        k % 2 ? 1 : fold(z),
      ),
    )
    const tiles = row(count(n, 2), (k) =>
      g(17 * k - 8, 0, box(-9, -15, 18, 30, c, 2) + l(-5, -5, 4, 7, ink, 2)),
    )
    const t = f * (1 - r)
    return (
      dock(s, box(-29, -15, 58, 30, paper) + dash(-20, 0, 20, 0) + g(0, -17 + 17 * j, tiles)) +
      g(t * X, (Y - 18) * t, plaza, 0, u * (0.66 + 0.38 * j), u * (0.52 + 0.26 * z)) +
      (s.guard && s.first ? g(s.sx, s.sy, tiles, 0, f) : '') +
      (s.draw && s.first ? toGuard(s, sheet(b), r) : '')
    )
  },
  SO_KO(s) {
    const { x, y, c, b, n, f, r, ok } = s,
      j = join(s),
      z = snap(s),
      u = enter(s)
    const signatures = trace('M-16 0Q-12 -15 -6 1T3 0Q8 -8 12 -4L17 -1', ink, 2)
    const copy =
      box(-24, -30, 48, 60, paper, 3) +
      g(0, -12, lines(b)) +
      g(0, 2, signatures) +
      g(-10, 17, paperClip(c), 45, 0.56)
    return (
      dock(s, sheet(b) + g(24, 20, box(-9, -8, 18, 16, c, 4))) +
      g(
        x,
        y,
        copy +
          g(
            11,
            -37 * (1 - f) + 14 * f,
            stamp(c) + (ok && n ? e(0, 0, 17, 17, 'none', ink, 2 + count(n) * 0.35) : ''),
            -55 * (1 - j),
            0.8 + 0.16 * z,
          ) +
          g(-17, -21, spot(coral, 6), 0, ease(3 * r)),
        0,
        u * j,
        u,
      )
    )
  },
  SO_MA(s) {
    const { c, b, x, y, n, extra, r } = s,
      j = join(s),
      u = enter(s),
      z = snap(s),
      N = min(8, n)
    const slots = row(N, (k) =>
      g(
        k * 9 - 18 + Math.floor(k / 2) * 5,
        4,
        box(-4, -12, 8, 24, b, 3, ink, k < extra * 2 ? 4 : 1.7) +
          g(0, -14, spot(k < extra * 2 ? gold : c, 4), 0, 1 - r),
      ),
    )
    const column = row(extra + 1, (k) =>
      g(5 * k, 0, e(0, 0, 16, 16, gold, ink, k < extra ? 4 : 2) + box(-5, -5, 10, 10, paper, 1), 17 * k),
    )
    return (
      dock(s, box(-28, -22, 66, 45, c, 6) + g(0, 0, slots, 0, 1 - r, 1)) +
      g(0, 0, connect(15, 10, x, y, paper, 12) + dash(10, 10, x, y, shadow, 2), 0, j * (1 - r), j) +
      g(x, y, box(-21, -21, 42, 42, b, 5) + g(0, 0, column, 0, 1 - 0.27 * z, 1), 0, u * j, u * j)
    )
  },
  SO_MU(s) {
    const { c, b, x, y, i, r, f } = s,
      j = join(s),
      u = enter(s),
      z = snap(s),
      side = i === 2 ? 0 : i ? 1 : -1
    const curtain = pair((d) =>
      g(
        33 * d,
        0,
        p('M0 -24H-22Q-11 2 -16 24H0Z', b) + l(-12, 3, 0, 3, gold, 4),
        0,
        d * (0.63 + 0.87 * r),
        1,
      ),
    )
    const ticket =
      box(-24, -12, 48, 24, c, 3) +
      dash(-10, -12, -10, 12) +
      p('M9 -9L12 -3L18 -3L13 1L15 8L9 5L3 8L5 1L0 -3L6 -3Z', ink)
    const column = p('M-8 -20L-20 20H20L8 -20Z', gold) + spot(paper, 7)
    return (
      dock(
        s,
        box(-34, -27, 68, 54, ink, 3) +
          g(17 * side, -7, column, side * 11, j) +
          curtain +
          g(0, 25, ticket, 0, 1 - j),
      ) +
      g(x, y, ticket, side * (118 * f + 33 * z), u * j, u) +
      (s.last && s.ok ? toGuard(s, ticket, r) : '')
    )
  },
  SO_PE(s) {
    const { x, y, c, b, r, f, main } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const sleeve = p('M0 -20L18 -12L13 3L0 0Z', b) + l(12, -12, 9, -1, paper, 3)
    const jersey =
      p('M-18 -19L-10 -24Q0 -7 10 -24L18 -19V23H-18Z', f > 0.48 ? b : c) + l(-16, 13, 16, 13, paper, 4)
    const arrow = trace('M-27 0H22L10 -10M22 0L10 10', c, 5)
    if (!main) return g(x, y, sleeve, 78 + 240 * f, u, u * (1 + 0.37 * z))
    return (
      dock(s, sheet(c) + g(0, 0, arrow, 0, 1 - r, 1) + g(0, 0, paperClip(ink), 24, r)) +
      g(
        x,
        y,
        jersey + pair((d) => g(16 * d, 0, sleeve, d * 23 * z, d, 1)) + g(2, -1, stamp(c), 0, 0.41 + 0.24 * z),
        0,
        u * fold(f),
        u * j,
      ) +
      (s.extra
        ? toGuard(
            s,
            pair((d) => g(d * 11, 0, shoe(b), d * 9, 0.62)),
            r,
          )
        : '')
    )
  },
  SO_SC(s) {
    const { x, y, c, b, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const tower =
      p('M-22 32L0 -33L22 32L-14 3H15Z', c) +
      box(-28, -17, 56, 7, shadow, 2) +
      g(0, -2, box(-15, -8, 30, 16, b, 4) + dash(-4, -7, -4, 8))
    const wire = arc(18, -15, x * 0.54, 39, x, y - 14)
    const bank = row(3, (k) =>
      g(
        (k - 1) * 15,
        0,
        row(3, (m) => box(-7, -23 + 8 * m, 14, 8, c, 3)) +
          g(0, 0, trace('M0 2L-3 12L5 10L2 22', gold, 4), 0, 1, z),
      ),
    )
    return (
      dock(s, tower) +
      g(0, 0, double(wire, b, 3), 0, j, j, 1 - r) +
      g(x, y, box(-19, -11, 38, 22, b, 8) + g(0, 0, bank, 0, f, f), 0, u * j, u * j) +
      (s.ok ? g(s.dx, s.dy + 18, flame(coral), 0, 0.49 * clamp(s.h * 5)) : '')
    )
  },
  TE_EN(s) {
    const { x, y, n, f, c, b, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      N = count(Math.ceil(n / 2), 6)
    const wall =
      box(-23, -16, 46, 34, c, 2) +
      pair((d) => g(0, 8 * d * (1 - 2 * j), box(-19, -4, 38, 8, b, 1) + l(-13, 0, 7, 0, ink, 2), 0, 1 - f, 1))
    const roof =
      p('M-26 -24L16 -10L29 0L16 10L-26 24L-9 0Z', c) +
      row(N, (k) => l(-14 + k * 5, -12 + k, -14 + k * 5, 11 - k, b, 3))
    return (
      dock(s, wall + g(0, -16, dash(-23, 0, 0, -16) + dash(0, -16, 23, 0), 0, 1 - r, 1 - r)) +
      g(x, y, roof, -90 * (1 - f), u * j * (1 - 0.48 * z), u)
    )
  },
  TE_MU(s) {
    const { c, b, i, auto, x, y, f, r } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const key = pair((d) => e(0, 8 * d, 6, 7, c)) + l(0, 0, 14, 0, ink, 4)
    const teeth = row(6, (k) =>
      g(
        k * 7 - 17,
        -4,
        box(-3, -9, 6, 29, k === i * 3 ? b : paper, 1, ink, 1.7),
        k === i * 3 ? -23 * (1 - f) : 0,
      ),
    )
    const cylinder = box(-26, -14, 52, 20, shadow, 9) + dots(-14, -7 + 13 * f, 2, 22, 0, gold, 4)
    const musicBox =
      box(-30, -6, 60, 31, c, 4) +
      g(-42, 7, key, 0, 1, fold(j)) +
      teeth +
      cylinder +
      g(0, -18 + 32 * r, box(-32, -4, 64, 8, wood, 3), -21 * (1 - j)) +
      (s.ok ? g(24, 16, gear(b), 70 * f, 0.46) : '')
    const reed =
      box(-17, -4, 22, 8, b, 2) + g(5, 0, box(0, -4, 14, 8, c, 1), -89 * z) + l(-13, -1, 0, -1, paper, 2)
    return (
      (auto ? '' : dock(s, musicBox)) +
      g(
        x,
        y + (i ? -1 : 1) * 21 * sin(PI * f),
        reed,
        s.a + 42 * sin(PI * f),
        u * (auto ? 1 : j) * (1 - r),
        u,
      )
    )
  },
} satisfies Record<string, Recipe>
