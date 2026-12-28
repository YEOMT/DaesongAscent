import { g, p, l, e, box, ink, paper, mint, coral, gold, shadow, type Recipe } from './ink'
import {
  row,
  pair,
  ease,
  enter,
  join,
  snap,
  print,
  dock,
  dot,
  dots,
  trace,
  arc,
  fold,
  toGuard,
  connect,
  double,
} from './craft'

const { sin, PI } = Math
const ice = '#A8E0F9'
const steel = '#BBCDDD'
const hex = (c: string) => p('M-10 -14H8L17 0L8 14H-10L-18 0Z', c)
const nut = (c: string) => hex(c) + e(0, 0, 6, 6, paper) + l(-9, -10, 4, -10, paper, 2)
const screw = (c: string) => e(0, 0, 6, 6, c) + l(-3, 0, 3, 0, ink, 2)
const ember = (c: string) =>
  p('M0 0C-11 0 -12 -16 -4 -21L-3 -14Q4 -22 2 -33C15 -18 11 -2 0 0Z', c) +
  p('M0 -3Q-6 -11 3 -16Q6 -10 0 -3Z', gold, 'none')
const cog = (c: string) =>
  row(8, (i) => g(0, 0, box(-3, -17, 6, 9, c, 1, ink, 2), 45 * i)) + e(0, 0, 13, 13, c) + screw(steel)
const hook = (c: string) => p('M-13 -10L3 -10Q19 -8 19 7L10 1L-2 1L-13 -2Z', c)
const latch = (c: string) => box(-6, -7, 12, 14, c, 3) + l(-3, -3, 3, -3, paper, 2)

export const workshop = {
  SC01(s) {
    const { n, c, x, y, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const atom = e(0, 0, 31 + 9 * (1 - j), 11, 'none', c, 4) + dot(28, -4, 4, ink)
    const core = p('M0 -14A14 14 0 1 1 0 14Z', coral) + dot(6, -4)
    return (
      g(
        x,
        y,
        pair((d) => g(0, 0, atom, 42 * d + f * 125)) +
          (n ? g(0, 0, atom, 97 + 144 * f, 1.19) : '') +
          pair((d) => g(d * 16 * sin(f * PI), 0, core, d * (360 * f + 65 * r), d, 1)) +
          g(-25 * (1 - j), 0, e(0, 0, 5, 5, gold)),
        s.a,
        u,
        u,
      ) + print(s, trace('M0 -17V16', paper, 4), s.dx, s.dy, 0, z)
    )
  },
  SC02(s) {
    const { x, c, f, n, footY: Y, footX: X } = s,
      j = join(s),
      z = snap(s)
    const model =
      box(-33, 14, 66, 10, shadow, 4) +
      p('M-29 14L-12 -14Q0 -9 12 -14L30 14Z', c) +
      p('M-13 -15L-9 -2L-3 -8L4 1L12 -13Z', coral) +
      e(0, -15, 13, 5, gold) +
      row(n, (i) => g((i - 1) * 8 * (1 - j), 8 - 27 * j, e(0, 0, 4, 4, coral)))
    const lava = p('M-19 4L-11 -14L6 -19L17 -5L11 11L-4 15Z', coral) + trace('M-10 0L-3 -8L7 -10', gold, 4)
    return (
      dock(s, model, 0, -3 * sin(PI * j * 3), 0, 1, 0.9 + 0.2 * j) +
      g(x, (Y - 12) * f - 19 - (33 + 13 * n) * sin(f * PI) + 17 * z, lava, 162 * f, j, j * (1 - 0.53 * z)) +
      print(
        s,
        p('M-35 0L-13 -13L12 -16L34 -5L13 0Z', shadow) +
          trace('M-32 -1L-16 -9L-4 -6L7 -15M-4 -6L15 -3L21 -8', coral, 3),
        X,
        Y,
        0,
        1 + 0.16 * z,
      )
    )
  },
  SC04(s) {
    const { c, x, y, n, f } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const cart =
      box(-21, 0, 42, 8, shadow, 2) +
      box(-14, -15, 29, 15, c, 2) +
      box(-15, -15, 9, 15, coral, 1) +
      pair((d) => g(12 * d, 12, screw(steel), d * 320 * f))
    const bumper = trace('M13 -6L17 -12L20 -2L25 -12L28 -6', ink, 2) + box(27, -15, 5, 16, paper, 1)
    return (
      dock(s, cart + dots(-2, -7, n, 6, 0, coral), -39 + 12 * j - 13 * sin(f * PI), 0, 0, -1, 1) +
      g(x + 13 * (1 - j), y, cart + g(0, 0, bumper, 0, 1 - 0.45 * z, 1), s.a, u) +
      print(
        s,
        pair((d) => g(d * 23 * z, -17, trace('M-8 0H7L1 -6M7 0L1 6', coral, 3), 0, d, 1)),
      )
    )
  },
  SC05(s) {
    const { c, x, y, ok, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      thread = ok ? coral : shadow
    const button =
      e(0, 0, 16, 16, c) + e(0, 0, 12, 12, paper, ink, 1.8) + pair((d) => dots(-4, 4 * d, 2, 8, 0, ink, 2.2))
    const knot = trace('M-4 -4L4 4M4 -4L-4 4', thread, 2)
    return (
      g(0, 0, trace(arc(-10, 22, x * 0.43, ok ? 4 : 31, x, y), thread, 2.5), 0, j * (1 - r), j * (1 - r)) +
      g(x, y, button + g(0, 0, knot, 0, ok ? 1 : 1 - f), 340 * f, u * fold(f * 2), u) +
      print(
        s,
        row(4, (i) => g(0, 0, trace('M4 -4Q19 -6 20 -22', thread, 2.4), i * 90, 0.74 + 0.42 * z)),
      )
    )
  },
  SC08(s) {
    // The lunch box itself is held by the rig. The gasket and clasp rotate about its front edge.
    const j = join(s),
      z = snap(s),
      u = enter(s),
      k = s.girl ? 12 : s.t < 0.72 ? -8 : 0
    const clasp = g(-30, -7, latch(steel), 76 * (1 - j))
    const rubber = box(-3, -14, 7, 30, shadow, 3) + l(-1, -10, -1, 1, paper, 2)
    return (
      g(0, 0, clasp + g(0, 0, rubber, 0, 1 - 0.56 * z, 1 + 0.24 * z), k, u, u) +
      print(
        s,
        pair((d) =>
          g(
            0,
            d * (17 + z * 6),
            s.ok ? trace('M-33 0Q-16 -9 0 0T31 0', paper, 5) : l(-5, 0, 6, 0, mint, 4),
            0,
            d,
            1,
          ),
        ),
      )
    )
  },
  SC09(s) {
    const { x, y, c, n, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const hand = 'M-3 4L0 -16L3 4Z',
      angle = -75 + 45 * n
    const meter =
      e(0, 0, 25, 25, steel) +
      e(0, 0, 20, 20, paper) +
      row(6, (i) => g(0, 0, l(0, -13, 0, -18, i > 3 ? coral : shadow, 2), i * 30 - 75)) +
      row(n, (k) => g(0, 0, p(hand, c, 'none'), -75 + 45 * k)) +
      g(
        0,
        0,
        p(hand, coral, ink, 1.5) + e(0, 0, 4, 4, ink),
        -75 + (angle + 75) * j + (77 - angle) * z + sin(18 * f) * 4,
      ) +
      pair((d) => g(d * 10, 10, screw(c), d * (15 + 54 * z), 0.68))
    return g(x, y - 17 * sin(PI * f), meter, -57 * (1 - f), u, u)
  },
  SC10(s) {
    const { x, y, c, f, guard, ok, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const ampoule = p('M-27 -9H-5L4 0L-5 9H-27Z', c) + box(-31, -7, 6, 14, shadow, 2) + dot(-20, -4)
    const icePlate = hex(ice) + pair((d) => g(0, 0, l(-13, 0, 13, 0, paper, 2), d * 60))
    const sprig = trace('M0 0V-23M-6 -20L0 -13L6 -20', shadow, 3)
    return (
      g(
        x,
        y,
        g(0, 0, ampoule, 0, 1 - f, 1) +
          g(0, 0, icePlate, 0, 0.32 + 0.68 * f, 1 - 0.48 * z) +
          row(6, (i) => g(0, -5 * z, sprig, 60 * i, j * ease(f * 2 - (i % 2)) * (1 + r))),
        s.a,
        u,
      ) + (ok && guard ? toGuard(s, icePlate, r) : '')
    )
  },
  SC11(s) {
    const { x, y, c, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const coil = trace('M13 0C18 -24 -18 -23 -18 1Q-15 17 1 12Q17 3 2 -7Q-9 -10 -9 3', steel, 6)
    const ribbon = row(4, (i) => {
      const t = i / 4,
        v = (i + 1) / 4
      return double(
        arc(x * t, y * t, (x * t + x * v) * 0.5, y * t + (i % 2 ? -1 : 1) * 24 * f, x * v, y * v),
        i === 3 ? paper : steel,
        4,
      )
    })
    return (
      dock(s, coil, 0, 0, -180 * j, 1 - f * 0.7) +
      g(0, 0, ribbon, 0, j, j, 1 - r) +
      g(x, y, box(-10, -5, 19, 10, c, 2) + l(4, -4, 6, 4, paper, 3), 33 * f, u) +
      print(s, dots(-7, 7 + 13 * r, 3, 6, 3, shadow, 2) + (s.ok ? l(1, 0, 13 * z, -11 * z, coral, 5) : ''))
    )
  },
  SC13(s) {
    const { x, y, c, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const bowl = p('M-24 0Q0 29 24 0Z', paper) + e(0, 0, 24, 7, c) + l(0, -2, 0, -11, ink, 4)
    const fuse = arc(0, 0, x * 0.5, 23, x, y)
    return (
      g(0, 0, double(fuse, coral, 2), 0, j, j, 1 - r) +
      g(s.dx, s.dy, bowl + g(0, -6, ember(coral), 0, 0.36 * (s.ok ? j : j * (1 - f))), 0, u, u) +
      g(x, y, e(0, 0, 5, 5, gold), 0, u) +
      print(
        s,
        row(3, (k) => g(0, 0, ember(k % 2 ? gold : coral), (k - 1) * 31, 0.65, 1.23 + 0.26 * z)),
      )
    )
  },
  SC14(s) {
    const { x, y, c, f, ok } = s,
      j = join(s),
      z = snap(s)
    const fan = row(7, (i) =>
      g(
        0,
        0,
        p('M-6 -40H6L3 -14H-3Z', i % 2 ? c : paper) + l(0, -19, 0, 0, ink, 2),
        i * 17 * j * (1 - f) - 45,
      ),
    )
    const air = p('M-25 12Q-13 -24 26 -7Q21 18 -25 12Z', c) + trace('M-22 11Q-8 -4 18 -5', paper, 3)
    return (
      dock(s, fan + screw(gold), 0, 12, 56 * f) +
      g(x, y, air, 36 * f + 180 * z, j * fold(z), j) +
      (ok ? print(s, ember(coral), s.dx + 15, s.dy + 8, 0, 0.5 + 0.4 * z) : '')
    )
  },
  SC18(s) {
    const { x, y, c, r, f } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const generator =
      p('M18 -10H-7Q-18 0 -7 10H18V23H-10Q-42 0 -10 -23H18Z', c) +
      row(3, (k) => l(4 * k - 14, -7, 4 * k - 14, 7, coral, 2))
    const crank = g(0, 0, connect(0, 0, 0, -19, steel, 4) + g(0, -19, screw(gold)), 360 * j)
    const current = double('M-31 7H-15V-6H0V6H16V-6H29', gold, 4)
    return (
      dock(
        s,
        generator + crank + (s.draw && r ? g(0, 0, p('M10 -10H26V8Z', paper), 0, r) : dot(16, 15, 4, coral)),
      ) +
      g(x, y, current, s.a, u * f, u) +
      print(
        s,
        pair((d) => g(d * (21 - 13 * z), 0, trace('M0 -11L6 -4L-2 3L4 12', c, 4), 0, d, 1)),
      )
    )
  },
  SC19(s) {
    const { x, y, c, f, ok } = s,
      j = join(s),
      u = enter(s),
      z = snap(s),
      wide = ease((f - 0.65) / 0.35)
    const nozzle =
      box(-25, -12, 24, 24, c, 3) +
      pair((d) => g(0, d * (3 + 4 * j), p('M-4 -3H15L20 3H-4Z', steel), 0, 1, d))
    const cloud = p('M-29 1L-7 -7Q-2 -22 8 -11Q25 -12 22 2Z', paper, ink, 2.5)
    return (
      dock(s, nozzle) +
      g(
        x,
        y,
        pair((d) => g(0, d * (ok ? 9 * z : 0), cloud, 0, 1, d * (0.17 + 0.87 * wide))),
        s.a,
        u,
        u,
      ) +
      print(s, l(0, -16, 0, 16, ok ? shadow : c, ok ? 4 : 2), s.dx, s.dy, 0, 0.58 + 0.4 * z)
    )
  },
  TE02(s) {
    const { x, y, c, f, spend: n } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      pull = 18 * j * (1 - f)
    const fork =
      p('M-6 27V1L-20 -15L-13 -22L0 -9L13 -22L20 -15L6 1V27Z', c) +
      pair((d) => connect(d * 16, -18, -pull, -10 + 14 * z, shadow, 3)) +
      row(n, (k) => g(12 * (k ? 1 : -1), -11, screw(steel)))
    const rock = p('M-13 5L-10 -8L4 -11L13 -2L11 6L3 11L-8 11Z', '#E1DDCF') + l(-8, -3, -4, -6, paper, 2)
    const cross = p('M-22 -6H-10V-17H-4V-22H5V-17H10V-6H22V6H10V17H5V22H-4V17H-10V6H-22Z', coral)
    return (
      dock(s, fork, 0, 10, 21 * f) +
      g(x - pull, y - 48 * sin(f * PI), n ? (n === 2 ? cross : '') + nut(c) : rock, 270 * f + 164 * z, u)
    )
  },
  TE04(s) {
    const { c, x, y, r, f, ok } = s,
      u = enter(s),
      j = join(s),
      z = snap(s)
    const legs = pair((d) =>
      pair((v) => g(9 * d, 8 * v, trace('M0 0L12 7L15 -1', ink, 4), v * 19 * (1 - j), d * j, v)),
    )
    const body =
      box(-17, -12, 34, 24, c, 8) +
      box(-12, -7, 23, 12, ink, 4) +
      dot(3, -2, 4, sin(f * 21) > 0 ? mint : coral)
    const claws = pair((d) => g(14, d * 6, hook(steel), d * 32 * (1 - z), 0.74, d * 0.74))
    const pin = g(0, 0, nut(steel), 0, 0.52)
    return (
      g(x - 21 * f, y - 11 * sin(f * PI * 3) ** 2, legs + body + claws, 0, u) +
      print(s, pin) +
      (ok ? toGuard(s, pin, r) : '')
    )
  },
  TE10(s) {
    const { x, y, c, f, r } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const stand = box(-25, 11, 50, 11, shadow, 4) + dots(-14, 16, 4, 9, 0, paper)
    const stamp = box(-18, -6, 36, 14, c, 3) + box(-7, -25, 14, 19, steel, 4) + e(0, -26, 14, 7, coral)
    const frame =
      box(-16, -15, 32, 30, 'none', 1, coral, 4) +
      l(-12, 10, 12, -11, coral, 4) +
      (s.ok ? row(4, (k) => g(0, 0, trace('M-6 -17L0 -22L6 -17', ink), 90 * k)) : '')
    return (
      dock(s, stand + g(-19 + 38 * j, 0, nut(c), 140 * f, 0.7)) +
      g(x, y - 23 * sin(PI * f) - 22 * r, stamp, -36 * (1 - f), u, u * (1 - 0.34 * z)) +
      print(s, frame, s.dx, s.dy + 5 * r, -16 * r)
    )
  },
  TE14(s) {
    const { x, y, f, auto } = s,
      j = join(s),
      u = enter(s),
      z = snap(s)
    const can =
      box(-15, -20, 30, 40, shadow, 6) +
      p('M-15 1L15 -11V-2L-15 11Z', mint) +
      pair((d) => e(0, d * 17, 15, 4, paper)) +
      g(0, -19, e(0, 0, 6, 3, 'none', ink, 2), 42 * j) +
      trace('M-10 2L9 -5', paper, 2)
    if (auto)
      return (
        dock(s, can, 0, 0, 33 * j, 1 + f * 0.33, 1 - f * 0.77) +
        g(
          x,
          y,
          row(5, (i) => g(0, 0, e(0, -8 - 9 * z, 4, 8, mint), (i - 2) * 36)),
          0,
          j * f,
        )
      )
    return (
      g(x, y - 35 * sin(f * PI), can, 42 * j + 292 * f, u * (1 + 0.23 * z), u * (1 - 0.48 * z)) +
      print(
        s,
        pair((d) => g(0, 12 * d, trace('M-10 0L-3 3L4 -3L10 0', ink, 2), 0, 1, d)),
      )
    )
  },
  TE15(s) {
    // Bolts are drawn on the rig's hammer rather than launching a second hammer.
    const j = join(s),
      z = snap(s),
      u = enter(s),
      heavy = s.spend === 2
    const angle =
      s.t < 0.72 ? (s.girl ? -136 : -124) : (s.girl ? 20 : 8) - 38 * (1 - ease((s.t - 0.72) / 0.28))
    const head = pair((d) =>
      g(
        0,
        -24 + 13 * d,
        heavy ? g(0, 0, nut(steel), 0, 0.61) : e(0, 0, 4, 4, ink),
        d * 360 * j,
        heavy ? 0.65 + 0.42 * j : 0.78,
      ),
    )
    const weight = pair((d) => g(d * (16 + 8 * (1 - j)), -10, box(-4, -8, 8, 18, gold, 2)))
    const strike =
      box(-20, -3, 40, 8, steel, 2) +
      (heavy ? box(-12, 0, 24, 10, shadow, 1) : '') +
      pair((d) => g(24 * d, 0, p('M0 0L12 -11L8 -2L16 -1L3 4Z', gold), 0, d, 1))
    return (
      g(0, 0, head + (heavy ? weight : ''), angle, u * (1 - s.r), u * (1 - s.r)) +
      print(s, strike, s.dx, s.dy, 0, 0.72 + 0.35 * z)
    )
  },
  TE18(s) {
    const { c, x, y, i, f, r } = s,
      u = enter(s),
      j = join(s),
      z = snap(s),
      direction = i ? -1 : 1
    const fist =
      box(-16, -13, 32, 28, c, 5) +
      row(3, (k) => box(8, -15 + 10 * k, 13, 10, steel, 4)) +
      g(-3, -4, cog(c), direction * 45 * j, 0.79) +
      g(-18, 7, cog(steel), -direction * 95 * j, 0.51)
    const mark = row(6, (k) => g(0, 0, box(-3, -24, 6, 8, c, 1), k * 30 + (i ? 180 : 0)))
    return (
      dock(s, box(-14, -9, 30, 18, shadow, 2) + l(7, -9, 7, 9, paper, 2)) +
      g(0, 0, connect(0, 0, x, y, steel, 9), 0, u * (1 - r), u) +
      g(x * (1 - r), y * (1 - r), fist, direction * 17 * (1 - f), u * (1 - 0.21 * z), u) +
      print(s, mark, s.dx, s.dy, direction * 28 * z)
    )
  },
} satisfies Record<string, Recipe>
