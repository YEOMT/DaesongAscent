import {
  g,
  e,
  p,
  l,
  box,
  ink,
  paper,
  coral,
  gold,
  mint,
  shadow,
  clamp,
  num,
  type Shot,
  type Recipe,
} from './ink'
import { workshop } from './workshop'

const { sin, cos, PI, abs, min } = Math
const pair = (part: (side: number) => string) => part(-1) + part(1)
const row = (n: number, part: (i: number) => string) => Array.from({ length: n }, (_, i) => part(i)).join('')
const line = (d: string, c = ink, w = 2) => p(d, 'none', c, w)
const band = (d: string, c = paper, w = 5) => line(d, ink, w + 4) + line(d, c, w)
const dot = (x: number, y: number, c = ink, r = 2) => e(x, y, r, r, c, 'none')
const ring = (x: number, y: number, r: number, c = ink, w = 2) => e(x, y, r, r, 'none', c, w)
const tip = p('M-6 -6H5L-6 5Z', paper, ink, 2)
const red = '#D65055',
  blue = '#72B6E5',
  wood = '#CC9463',
  sea = '#429E94'
const palm =
  p(
    'M-10 17Q-21 2 -21 -5Q-19 -10 -13 -4L-10 0L-13 -16Q-11 -23 -6 -17L-4 -5L-4 -23Q0 -29 3 -23L4 -6L6 -20Q10 -24 12 -18L11 -3L15 -13Q22 -17 20 -7L14 12L10 17Z',
    '#FFE6C8',
  ) + line('M-9 2Q0 2 5 9')
const page = box(-16, -19, 32, 38, paper) + line('M-10 -10H8M-10 -4H1M-10 7H9')
const notch = (n: number, c = ink) => row(n, (i) => l(i * 5, 0, i * 5, 5, c, 2))
const spark = (n: number, c: string, dist: number) =>
  row(n, (i) => g(0, 0, p('M-2 -15L1 -24L3 -15Z', c, ink, 1.4), (i * 360) / n, dist))
const hex = (c: string) => p('M-12 0L-6 -10H6L12 0L6 10H-6Z', c)
const wave = (a: number) => sin(clamp(a) * PI)
const point = (x: number, y: number) => num(x) + ' ' + num(y)
const wing = band('M-18 -12L-37 -16Q-32 -1 -16 1', paper)
const shield = p('M-13 -14Q0 -10 13 -14V2Q13 11 0 18Q-13 11 -13 2Z', blue)
// q is wind-up, u is the pressure at contact, k is the local expansion.
// Physical equipment already painted by the actor is never drawn twice.
function frame(s: Shot) {
  const q = s.i ? 1 : clamp(s.t / 0.32),
    u = s.hit && s.h >= 0 ? 1 - clamp(s.h * 1.9) : 0
  const k = s.h < 0 ? 0 : clamp(0.18 + s.h * 1.8)
  const arch = wave(s.f)
  const at = (body: string, angle = 0, sx = 1, sy = sx, offX = 0, offY = 0) =>
    g(s.x + offX, s.y + offY, body, angle, sx, sy)
  const back = (body: string) =>
    s.last && s.first && s.r > 0
      ? g(s.dx + (s.sx - s.dx) * s.r, s.dy + (s.sy - s.dy) * s.r - 25 * wave(s.r), body, -22 * s.r, 0.85)
      : ''
  return { q, u, k, arch, at, back }
}
type Layer = Shot & ReturnType<typeof frame>
function card(fn: (s: Layer) => string): Recipe {
  return (s) => {
    const f = frame(s)
    const body = fn({ ...s, ...f })
    // For area attacks a common wind-up can be followed by separate receivers.
    return g(0, 0, body, 0, 1, 1, 0.2 + 0.8 * f.q)
  }
}
export const regular = {
  ...workshop,
  BA01: card(({ girl, at, q, f, u, k, h, x, y }) => {
    const end = girl ? 'M0 0L22 -40L10 -32Z' : 'M0 0L-54 -4L-39 2Z'
    const trace = girl ? p('M-4 4L6 -23L18 -34L7 -9Z', shadow) : line('M-49 0H0', ink, 4)
    return (
      at(g(0, 0, p(end, girl ? gold : blue, ink, 2), 0, 0.25 + q * 0.75) + trace, 0, 0.35 + 0.65 * f) +
      (h >= 0 && u
        ? g(
            x,
            y,
            girl
              ? row(4, (i) => g(-17 + i * 10, 7 + k * (9 + (i % 2) * 8), box(-3, -1, 6, 2, ink, 1), i * 27))
              : pair((j) => g(12 + k * 16, j * (9 + k * 15), p('M-7 0Q5 -8 7 0Q5 8 -7 0', ink), j * 32)),
            0,
            u,
          )
        : '')
    )
  }),
  BA03: card(({ at, f, u, ok, k, q }) =>
    at(
      g(-8, -6, ring(0, 0, 7, gold, 4) + l(0, -4, 6, -9), 75 * (1 - q) - 45 * f) +
        g(
          0,
          0,
          band('M-35 10Q-18 -23 1 -1', mint, 4) +
            row(7, (i) => l(-30 + 5 * i, 2 - (i % 3), -27 + 5 * i, -5 - (i % 3) - u * 6, ink, 2)),
          ok ? -55 * k : 0,
          1 + u * 0.2,
          1 - u * 0.25,
        ),
      20 - 38 * f,
    ),
  ),
  EN01: card(
    ({ at, f, q, u, k, ok, back, c }) =>
      at(
        band('M-14 12L-32 27', c) +
          g(
            0,
            0,
            e(0, 0, 19, 18, paper) +
              p('M-16 0Q0 -18 16 0Q0 18 -16 0', c) +
              dot(0, 0, ink, 6) +
              dot(2, -2, paper) +
              row(3, (i) => l(-12, -9 + i * 6, -23 - 15 * f, -19 + i * 10)),
            0,
            1,
            0.15 + 0.85 * q - 0.68 * u,
          ),
        -18 + 18 * k,
      ) + (ok ? back(tip) : ''),
  ),
  EN05: card(({ at, q, f, u, c, guard, back }) => {
    const brackets = pair((j) =>
      g(j * (17 + (1 - q) * 12 - 7 * u), j * (1 - f) * 9, band('M-7 -17H0V17H-7', c, 4), 0, j, 1),
    )
    return at(brackets + e(0, -6, 5, 5, c) + p('M-8 10Q0 -7 8 10Z', c)) + (guard ? back(brackets) : '')
  }),
  EN11: card(({ at, u, k, f, ok }) =>
    at(
      (ok ? g(-23, -20, box(-15, -9, 30, 18, 'none', 9, shadow, 2), 0, 1, 1, 1 - f) : '') +
        pair((j) =>
          g(
            j * (2 + k * 10),
            j * (u * (ok ? 16 : 8)),
            p('M0 -14H13Q24 -14 24 0Q24 14 12 14H0L7 6L-2 0L6 -7Z', paper) + l(9, 0, 16, 0),
            0,
            j,
            j,
          ),
        ) +
        g(0, -25 + 40 * f, band('M0 -8V12', blue), -15),
    ),
  ),
  EN12: card(({ at, n, k, q, c, f }) =>
    at(
      box(-29, -11, 58, 22, c) +
        pair((j) => row(7, (i) => dot(-23 + 7 * i, j * 6, ink, 1.4))) +
        row(~~(n * q), (i) => l(-23 + 6 * i, -6, -23 + 6 * i, 6, shadow, 2)) +
        g(29, 0, line('M-4 -4H7M-4 4H7', ink, 3), 0, 1, 1 - 0.65 * k),
      -12 * (1 - f),
    ),
  ),
  EN17: card(
    ({ at, arch, u, k, back, ok, c, q }) =>
      at(page + g(15, -18, p('M0 0L-18 0L0 19Z', c), q * 17 + u * 78), 12 * k, 1 - 0.93 * arch, 1) +
      (ok ? back(box(-13, -18, 26, 36, 'none', 3, shadow, 2)) : ''),
  ),
  EN18: card(
    ({ at, n, f, first, c, k, u, x, y }) =>
      (first ? line('M-22 10V-5A22 22 0 0 1 22 -5V10', ink, 5) : '') +
      pair((j) =>
        row(5, (i) => dot((x * i) / 5, (y * i) / 5 + j * (13 - i * 2) * f, shadow, 1.4 + min(n, 15) * 0.08)),
      ) +
      at(
        pair((j) =>
          g(
            j * (16 - 10 * k),
            j * 8 * (1 - f),
            box(-6, -12, 12, 24, c, 6) + p('M-4 4H-12L-4 -5Z', paper, ink, 2),
            0,
            j,
            1 + u * 0.2,
          ),
        ),
      ),
  ),
  KO01: card(({ at, q, u, ok, f, k }) =>
    at(
      band('M-32 -21Q-25 2 -2 0', red, 6) +
        p('M-6 -5L6 1L-7 5Z', paper) +
        g(
          0,
          0,
          line('M-13 -1Q-3 23 16 -15', red, 5) +
            (ok ? line('M-3 5L6 -8', red, 3) : '') +
            dot(16, -15, red, 2 + u * 4),
          0,
          q,
        ),
      -30 + 22 * f,
      1,
      1,
      0,
      12 * wave(f) - 7 * k,
    ),
  ),
  KO04: card(
    ({ at, q, f, u, ok, back }) =>
      at(
        pair((j) =>
          g(
            j * (6 + 9 * (1 - q)),
            0,
            box(-6, -17, 12, 34, ink, 1) + l(-3, -12, -3, 5, paper, 2),
            0,
            1 + u * 0.55,
            1 - u * 0.35,
          ),
        ) + line('M-10 5H-43M-9 9H-27', ink, 3),
        -12 + 12 * f,
      ) + (ok ? back(box(-10, -12, 20, 24, paper) + box(-5, -6, 10, 12, ink, 1)) : ''),
  ),
  KO05: card(({ at, q, ok, f, k }) =>
    at(
      pair((j) =>
        g(
          j * (8 + 12 * (1 - q) - 8 * k),
          j * (1 - k) * 10,
          p('M-16 -4H0V-10L12 0L0 10V4H-16Z', j < 0 || ok ? ink : paper),
          0,
          -j,
          1,
        ),
      ),
      180 * f,
    ),
  ),
  KO06: card(({ at, q, arch, f, k, ok, c }) =>
    at(
      box(-21, -17, 36, 36, c, 6) +
        g(-18, 0, page, 0, 0.15 + 0.8 * arch, 1) +
        g(4, 1, ring(0, -6, 7) + box(-7, -6, 14, 13, gold), k * 65) +
        g(-5, -15, ok ? e(0, 0, 6, 6, gold) : p('M4 -6A7 7 0 1 0 4 6Q-4 0 4 -6', gold), q * 40),
      f * 45,
      1,
      1,
      0,
      -38 * arch,
    ),
  ),
  KO09: card(
    ({ at, x, y, ok, q, k, u }) =>
      line('M0 0Q' + point(x * 0.6, y + 8) + ' ' + point(x, y), red, 5) +
      at(
        g(0, 0, p('M-39 3H-3L14 -13L6 6H-39Z', gold), -24 * u) +
          dot(4, 0, red, 4) +
          (ok ? l(-28, 10, 6, 10) : g(-5, -10, tip, 15, k)),
        0,
        q,
      ),
  ),
  KO12: card(
    ({ at, arch, f, k, u, guard, back, c }) =>
      at(
        g(
          0,
          -14 * arch,
          box(-28, -8, 56, 16, c) + line('M-21 0H5') + dot(17, -7 * (1 - k), red, 4 + u * 2),
          0,
          1,
          1 - 0.7 * arch,
        ) + line('M-26 4Q-48 -4 -36 -23', ink, 4),
        -15 * (1 - f),
      ) + (guard ? back(shield) : ''),
  ),
  KO13: card(
    ({ i, at, n, u, k, c, first }) =>
      (first
        ? row(3 - i, (j) => g(0, -12 + j * 10, box(-18, -4, 36 - j * 6, 8, c, 1, ink, 2), 0, 1 - k * 0.5, 1))
        : '') +
      at(
        box(-26, -4, 36 - 6 * i, 8 + (!i && n ? 4 : 0), paper, 1) +
          l(-20, 0, 4 - 6 * i, 0) +
          row(i + 1, (j) => dot(15, 10 * j - 10, red, 3 + u)),
        0,
        1,
        1,
        0,
        i * 9 - 9,
      ),
  ),
  KO16: card(({ at, q, k, ok, c, f }) =>
    at(
      row(3, (i) =>
        box(-17 + i * 12, -7 + (i === 1 ? -10 * (1 - k) : 0), 12, 14, i === 1 ? c : paper, 1, ink, 2),
      ) +
        g(0, 0, line(ok ? 'M10 -12A16 16 0 1 0 16 3' : 'M18 0A18 18 0 1 0 10 14L23 -5', red, 4), q * 45) +
        band('M-13 11L-26 24', c),
      23 * (1 - f),
    ),
  ),
  MA01: card(
    ({ at, q, n, f, guard, back, c, u, x, y }) =>
      row(n, (i) => dot(x - 24 - (i + 1) * 6 * (1 - f), y - 8, ink, 2)) +
      at(box(-17, -16, 34, 32, c) + g(0, 0, band('M-10 0L-1 9L22 -23', mint, 4), -16 * u, 0.3 + 0.7 * q)) +
      (guard ? back(box(-12, -12, 24, 24, c)) : ''),
  ),
  MA03: card(({ at, arch, u, f, ok, c, k }) =>
    at(
      pair((j) => box(j * 20 - 7, 7, 14, 11, c, 1)) +
        band('M-23 2L-14 -16H15V0L9 -6M15 0L22 -6', paper, 3) +
        (u ? l(-6, 10, 6, 10) : row(3, (i) => dot(-5 + 5 * i, 10))) +
        (ok ? g(22, 10, tip, k * 80) : ''),
      -18 + 18 * f,
      1,
      1,
      0,
      -28 * arch,
    ),
  ),
  MA04: card(({ at, q, f, k, u, c }) =>
    at(
      ring(0, 0, 19) +
        g(0, 0, hex(c) + line('M-5 0H5'), 360 * f) +
        pair((j) => g(0, 0, l(-26, (1 - q) * j * 10, 26, (1 - q) * j * 10), j === 1 ? 90 : 0)) +
        ring(0, 0, 14 - 12 * k, shadow, 3) +
        spark(5, paper, u),
      0,
      1 - 0.4 * k,
    ),
  ),
  MA05: card(
    ({ at, arch, k, guard, back, c }) =>
      at(
        box(-25, -17, 50, 34, paper) +
          l(0, -17, 0, 17) +
          pair((j) => g(0, 0, p('M1 -10L21 0L1 10Z', c), 90 * k, j * (1 - 0.85 * arch), 1)),
      ) + (guard ? back(p('M-13 12L0 -12L13 12Z', c)) : ''),
  ),
  MA08: card(
    ({ at, i, count, k, arch, f }) =>
      (count === 1 ? g(-12, 0, p('M-20 -7H2L-3 7H-20Z', paper)) : '') +
      at(
        p('M-15 7L-8 -7H15A7 7 0 0 1 15 7Z', paper) +
          line('M9 -6Q2 0 9 6', shadow) +
          row(3, (j) => dot(-16 + k * 9 * j, 9 + k * (j + 1) * 5, shadow)),
        (i ? -1 : 1) * 145 * f,
        1,
        1,
        0,
        -arch * (i ? 18 : 48),
      ),
  ),
  MA13: card(
    ({ at, i, k, u, f, last, c }) =>
      box(-25, -18, 47, 36, wood, 3) +
      pair((j) => l(-23, 8 * j, 20, 8 * j, paper, 2)) +
      g(19 - k * (last ? 18 : 0), 0, box(-3, -17, 6, 34, wood, 2)) +
      at(
        e(0, 0, 10, 14, i >= 2 ? gold : c) + ring(0, 0, 2 + 4 * u),
        -22 + 22 * f,
        1 + u * 0.3,
        1,
        0,
        (i % 2 ? 8 : -8) * (1 - f),
      ),
  ),
  MA18: card(({ at, i, f, k, c }) =>
    at(
      pair((j) => g(0, j * 11, band('M-34 0H24V-7', c, 3) + g(20, 0, notch(2), -80 * k), 0, 1, j)),
      0,
      (i ? -1 : 1) * (0.45 + 0.55 * f),
      1,
    ),
  ),
  MU01: card(
    ({ i, first, f, q, at, k, c, x, y }) =>
      (first
        ? g(
            0,
            0,
            box(-31, -7, 37, 14, c) +
              box(-40, -5, 10, 10, gold) +
              row(3, (j) => dot(-23 + j * 10, 0, j < q * 3 ? ink : paper)),
            i ? -12 : 0,
          )
        : '') +
      band('M0 0L' + point(x * 0.62, y * 0.6 + 13 * f) + ' ' + point(x, y - 12 * wave(f)), paper, 3) +
      at(g(0, 0, p('M-8 5Q-20 -8 5 -15Q19 8 -8 5Z', c), i ? 30 : -30, 1 + 0.5 * k, 1 - 0.75 * k)),
  ),
  MU03: card(
    ({ at, q, f, b, ok, extra, c, k, x, y }) =>
      pair(
        (j) =>
          g(-8, 11 * j, band('M-7 15L2 -1', mint, 3) + e(0, -5, 7, 10, c) + l(-6, -5, 6, -5), 45 * j * q) +
          band(
            'M0 ' + 11 * j + 'Q' + point(x * 0.55, y * 0.5 - j * 24 * f) + ' ' + point(x, y),
            j > 0 ? c : ok ? b : paper,
            j > 0 ? 5 : 2,
          ),
      ) +
      (extra ? box(-19, 21, 24, 6, gold) : '') +
      at(pair((j) => g(0, 0, p('M0 0L19 -8L18 8Z', c), j * 16, j * (0.3 + 0.7 * k), 1))),
  ),
  MU04: card(
    ({ at, q, u, c, ok, k, x, y }) =>
      g(0, 0, box(-30, -7, 43, 16, wood) + line('M-26 -2H-2L10 4'), 8 * q) +
      line('M-12 0Q' + point(x * 0.4, y * 0.5 + 16) + ' ' + point(x, y), wood, 4) +
      at(p('M-19 -9H11V14H2V0H-19Z', c) + (ok ? g(-7, -10 * k, tip) : ''), u * 38),
  ),
  MU05: card(({ at, ok, q, arch, k, c }) =>
    at(
      p('M-34 0Q-5 -6 10 -15C40 -19 27 22 10 15Q-12 7 -34 0Z', c) +
        line(ok ? 'M-22 0C-38 -19 -49 15 -18 12' : 'M-32 0Q-39 -2 -32 -8', shadow) +
        g(10, 0, p('M0 6A7 7 0 1 1 9 2Q8 13 -1 16L3 7Z', ink), 30 * k, 0.4 + 0.6 * k),
      -16 * k,
      1 - 0.4 * k,
      0.25 + 0.24 * q + 0.7 * arch,
    ),
  ),
  MU07: card(({ at, f, q, ok, k, u }) =>
    at(
      pair((j) =>
        g(
          0,
          j * (4 + (15 + 7 * q) * (1 - f)),
          e(0, 0, 24 + u * (ok ? 9 : 3), 5, gold) + p('M-8 -3Q0 -18 8 -3Z', wood) + l(0, -9, 0, -18),
          j * 14 * (1 - k),
          1,
          -j,
        ),
      ),
    ),
  ),
  MU10: card(({ at, q, f, u, ok, c, k }) =>
    at(
      row(5, (i) =>
        box(
          -34 + i * 7,
          12 - (i % 2 ? 12 : 7) - i * 3 - (ok && i > 2 ? 7 : 0),
          5,
          (i % 2 ? 12 : 7) + i * 3 + (ok && i > 2 ? 7 : 0),
          c,
          1,
          ink,
          1.5,
        ),
      ) +
        g(
          10,
          0,
          ring(0, 0, 14, ink, 6) + e(0, 0, 12, 12, paper) + line('M-2 1L0 -15L' + point(u * 7, -20), red, 3),
          -84 + 148 * f + sin(17 * q) * 21,
        ) +
        line('M-21 17Q-13 5 -7 17T7 17', shadow),
      k * 9,
    ),
  ),
  MU11: card(
    ({ at, i, q, k, c, x, y }) =>
      band('M0 0Q' + point(x * 0.42, y * 0.55 - 26) + ' ' + point(x, y), shadow, 3) +
      at(
        ring(-7, 0, 16, c, 6) +
          (i === 2 ? ring(-7, 0, 8) : '') +
          box(9, -20, 6, 40, ink, 1) +
          pair((j) => dot(0, j * (4 + 7 * k), ink, 3)),
        180 * q,
      ),
  ),
  MU15: card(({ at, q, f, u, k, c }) =>
    at(
      pair((j) =>
        g(
          j * (11 + 18 * (1 - f)),
          9 * (1 - q),
          palm + box(-12, 16, 24, 10, c),
          j * (-26 + 21 * f),
          j * 0.76,
          0.76 - u * 0.14,
        ),
      ) + spark(5, gold, 1.46 * k),
    ),
  ),
  MU18: card(
    ({ at, x, y, q, k, f, ok, c }) =>
      at(
        row(4, (i) => l(-29, i * 6 - 4, 27, i * 6 - 4, shadow, 1.6)) +
          pair((j) => g(j * (ok ? 16 : 7) * k, -10, line('M0 0H19Q28 0 21 -8'), -j * 16 * k, j, 1)) +
          g(-16 * (1 - f), -33 * wave(f) + 6, e(0, 0, 9, 6, c) + l(8, 0, 8, -17), -20 + 40 * k, q),
      ) + dot(x, y, ink, 2),
  ),
  AR01: card(
    ({ at, f, q, k, ok, c }) =>
      g(0, 0, p('M-37 -13L-9 -8L0 -4V4L-9 8L-37 13Z', c) + box(-39 + 9 * q, -14, 7, 28, red), -12 * f) +
      at(
        band('M-23 0Q-12 -18 -2 0T19 0Q24 -19 7 -11Q-8 4 11 3', red, ok ? 9 : 5) +
          dot(10, 2, ok ? red : coral, 4 + 5 * k),
        -85 * k,
      ),
  ),
  AR04: card(
    ({ at, arch, f, u, k, ok, back, c }) =>
      at(
        g(-16, 0, p('M5 -7L-11 -17L-8 0L-11 17L5 7Z', c), 0, 1, 0.3 + f) +
          box(-15, -8, 31, 16, coral) +
          p('M13 -8L29 0L13 8Z', red) +
          box(-11, -8, 16, 16, paper, 1, ink, 2) +
          line('M-9 4L-5 -3M-4 4L0 -3M-33 2L-43 8M-28 -3L-37 -1') +
          row(5, (j) =>
            g(
              15 + 14 * k * cos(j * 0.7 - 1.4),
              21 * k * sin(j * 0.7 - 1.4),
              box(-2, -2, 5, 5, red, 1, ink, 1),
              30 * j,
              k,
            ),
          ),
        0,
        1 - 0.3 * u,
        1,
        0,
        -9 * arch,
      ) + (ok ? back(tip) : ''),
  ),
  AR05: card(
    ({ at, q, f, guard, back, main, baseColor, u, k, c }) =>
      at(
        row(9, (i) =>
          g(
            0,
            0,
            e(0, 14 + (1 - f) * 15, 3 + (i % 3), 4 + (i % 3), i % 2 ? c : coral, ink, 1.8),
            40 * i,
            main ? 0.4 + 0.6 * q : 0.65,
          ),
        ) + e(0, 0, 9 + u * 3, 8, baseColor === 'SKILL' ? gold : c),
        90 * f - k * 32,
      ) + (guard ? back(ring(0, 0, 12, blue, 5)) : ''),
  ),
  AR08: card(({ at, q, f, k, c, color, ok, footY, dy }) =>
    at(
      row(ok ? 2 : 1, (j) =>
        row(3, (i) => box(-32 + 19 * i + 7 * j, 12 * j, 18, 11, j ? color : c, 1, ink, 1.5)),
      ) +
        g(20, -12, box(-7, -19, 14, 36, mint, 6) + line('M0 -19V-26H-18V-5', ink, 4), -55 * (1 - q) + k * 22),
      0,
      0.4 + 0.6 * q,
      1,
      0,
      (footY - dy - 28) * f,
    ),
  ),
  AR09: card(
    ({ at, q, k, ok, back, arch }) =>
      at(
        e(0, 0, 17, 19, shadow) +
          g(0, -9, palm, 24 * arch, 0.4 + q * 0.6, 1 + arch * 0.15) +
          g(0, 0, line('M-10 -12Q-7 6 10 3', sea, 6), 0, k),
        35 * (1 - q),
      ) + (ok ? back(line('M-12 -5Q5 -3 13 7', blue, 5)) : ''),
  ),
  AR12: card(
    ({ at, q, f, k, baseColor, color, draw, guard, back }) =>
      at(
        e(0, 0, 25, 22, wood) +
          row(3, (i) =>
            g(
              0,
              0,
              e(0, -14, 6, 6, [coral, blue, gold][i], ink, 2),
              i * 120 + f * (baseColor === 'BLOCK' ? 330 : baseColor === 'SKILL' ? 210 : 90),
            ),
          ) +
          (baseColor ? row(3, (i) => g(0, 0, e(0, -9, 7, 10, color), 120 * i, k)) : ring(0, 0, 6)),
        0,
        0.45 + 0.55 * q,
      ) + (guard ? back(ring(0, 0, 13, blue, 6)) : draw ? back(tip + g(10, 7, tip)) : ''),
  ),
  AR15: card(
    ({ at, q, f, k, arch, c, back, ok }) =>
      at(
        band('M-34 0H-6', wood, 6) +
          box(-15, -6, 12, 12, c) +
          row(3, (i) => g(0, 0, p('M-4 -3Q10 -7 20 0Q8 5 -4 3Z', ink), (i - 1) * 27 * (1 - f))) +
          g(12, 0, line('M-20 20Q20 4 8 -16', sea, 3), 0, k),
        35 + 18 * (1 - q) - 70 * f,
        1 - 0.6 * k,
        1,
        0,
        -18 * arch,
      ) + (ok ? back(tip + dot(0, -3, blue)) : ''),
  ),
  AR16: card(({ at, q, i, f, baseColor, u, k, cheap }) => {
    const n = baseColor === 'ATTACK' ? 3 : 6
    const pencil = (j: number) =>
      box(-17, -3, 29, 6, [red, gold, blue, mint, wood, coral][j % 6], 1, ink, 1.5) +
      p('M11 -3L19 0L11 3Z', paper, ink, 1.6)
    return (
      g(
        0,
        0,
        box(-26, -20, 52, 40, shadow) +
          row(12 - (i + 1) * n, (j) => g((j % 6) * 8 - 20, ~~(j / 6) * 17 - 8, pencil(j), 90, 0.5)),
        0,
        0.4 + 0.6 * q,
        1,
        cheap ? 0.45 : 1,
      ) +
      at(
        row(n, (j) =>
          g(
            0,
            (j - (n - 1) * 0.5) * 6,
            pencil(i * n + j) + g(18, 0, l(-9, 5, 1, -3, [red, blue, mint][j % 3], 3), 0, k),
            (j - (n - 1) * 0.5) * 10 * (1 - f),
          ),
        ),
        -15 * i,
        1 - 0.24 * u,
        1,
      )
    )
  }),
  PE01: card(
    ({ at, x, y, k, q, ok, footY, dy }) =>
      line(
        'M0 0L' + point(x * 0.4, y * 0.4 + 9) + ' ' + point(x * 0.75, y * 0.75 - 10) + ' ' + point(x, y),
        wood,
        4,
      ) +
      at(
        p('M-14 10L-3 -17H3L15 10Z', coral) +
          box(-18, 8, 36, 6, paper, 2) +
          l(-5, -5, 5, -5, paper, 4) +
          (ok ? p('M0 -17V-36L18 -31L0 -25', mint) : '') +
          g(12, 11, line('M0 -15V0H14', ink, 5), 0, k),
        0,
        q,
        1,
        0,
        min(32, footY - dy - 14),
      ),
  ),
  PE03: card(({ at, ok, q, arch, f, u, k }) =>
    at(
      e(0, 0, 21, 21, paper) +
        row(3, (i) =>
          g(
            0,
            0,
            p('M0 0Q14 -12 2 -20Q-11 -21 -17 -12Q-2 -16 0 0Z', i ? blue : coral, ink, 2) +
              (ok ? line('M2 -5Q7 -10 2 -15', paper) : ''),
            120 * i,
            1 + 0.35 * k,
          ),
        ),
      215 * f,
      1 + u * 0.26,
      1 - u * (ok ? 0.58 : 0.35),
      0,
      -arch * 57 - 14 * (1 - q),
    ),
  ),
  PE04: card(({ at, n, i, u, f, c }) =>
    at(
      pair((j) =>
        g(
          0,
          j * 8,
          box(-30, -8, 60, 16, j > 0 ? mint : c, 6) + line('M-20 3H19', shadow),
          0,
          1 + u * 0.2,
          1 + n * 0.07 - (j < 0 || i ? u * 0.6 : 0),
        ),
      ) + pair((j) => g(0, 0, line('M32 0L45 -5M32 3L47 7'), 0, j * u, u)),
      10 * (1 - f),
    ),
  ),
  PE05: card(
    ({ at, f, u, k, ok }) =>
      row(2, (i) => g(i * 17, 13 - i * 9, box(-6, -3, 12, 6, wood, 2), -24, clamp((f - i * 0.2 + 0.2) * 3))) +
      (ok ? wing : '') +
      at(
        g(
          0,
          0,
          band('M-27 -6Q-11 16 5 -2', paper, 5) +
            pair((j) => g(0, 0, line('M0 0Q22 -27 4 -19Q-7 -18 0 0', ink, 2), 23 * j, j * k, k)),
          30 - 78 * f,
          1 + u * 0.2,
          1,
        ),
      ),
  ),
  PE06: card(
    ({ at, q, f, k, guard, back, c, arch }) =>
      at(
        box(-19, -12, 38, 24, c, 12) +
          box(-9, -14, 18, 28, shadow, 7) +
          line('M-36 13H17M-29 18H0') +
          g(0, 14, notch(7), -18 * k),
        300 * f + 22 * q,
        1,
        1,
        0,
        19 * arch,
      ) + (guard ? back(shield) : ''),
  ),
  PE09: card(({ x, y, i, q, f, k, u, c }) => {
    const bend = (i % 2 ? -1 : 1) * (17 + 47 * wave(f)) * (1 - k)
    return (
      pair(
        (j) =>
          g(0, j * 12, box(-17, -4, 19, 8, c), j * (40 - 36 * q)) +
          band(
            'M0 ' +
              j * 12 +
              'Q' +
              point(x * 0.65, y * 0.45 + bend * j + 14 * (1 - f)) +
              ' ' +
              point(x, y + u * 5),
            gold,
            3,
          ),
      ) + g(x, y, i >= 2 ? line('M-8 7Q-1 -8 9 1', coral, 4) : ring(0, 0, 5), 180 * f, 1 + u)
    )
  }),
  PE14: card(({ at, q, u, f, ok, c, k }) =>
    at(
      box(-16, -19, 28, 38, c, 6) +
        box(-17, -11, 30, 18, paper, 3) +
        (ok ? line('M-24 -17V17M-31 -13V13', shadow, 5) : '') +
        g(12, 0, line('M-20 -23L4 0L-20 23', coral, 5), -19 * u, 0.5 + 0.5 * k),
      -42 - 20 * (1 - q) + 72 * f,
      1 - 0.42 * u,
      1,
    ),
  ),
  PE15: card(
    ({ at, x, y, n, k, f, arch }) =>
      line('M0 0Q' + point(x * 0.5, y * 0.5 - 60 * f) + ' ' + point(x, y), wood, 3) +
      at(
        box(-21, -9, 42, 18, ink, 6) +
          g(-17, -5, notch(7, paper)) +
          g(-14, 12, notch(4 + n, wood)) +
          row(3 + n, (i) => g(0, 0, dot(16 + k * 15, -2, gold, 3), i * 19 - 48, k)),
        31 * f,
        1,
        1,
        0,
        -26 * arch,
      ),
  ),
  PE17: card(
    ({ at, f, q, k, ok, back, c }) =>
      at(
        line('M-11 -17H-1M5 -17H16M22 -17H33', shadow) +
          pair((j) =>
            g(j * k * 11, 0, p('M-30 -7L0 -10L-6 -1L0 9L-30 6Z', j > 0 ? c : coral), -j * 20 * k, j * q, 1),
          ),
        12 - 25 * f,
      ) + (ok ? back(tip + g(-16, 3, tip)) : ''),
  ),
  PE18: card(
    ({ at, first, q, u, f, n, dx, dy, k, x, y }) =>
      (first
        ? at(
            e(0, 0, 29, 11, coral) + e(0, -3, 20, 5, paper) + g(-8, -6, notch(n)),
            30 - 57 * f,
            1,
            0.43 + q * 0.57,
            0,
            -22 * wave(f),
          )
        : '') +
      band('M0 0Q' + point(x * 0.58, y * 0.5 - 29) + ' ' + point(x, y), gold, 2) +
      g(dx, dy, p('M-26 0L0 -6L26 0L0 6Z', paper), -18, u + k * 0.3),
  ),
  PE19: card(
    ({ at, q, i, u, arch, k, f, dx, dy }) =>
      g(
        dx,
        dy,
        line('M-26 -25H21V26', paper, 7) +
          row(4, (j) => line('M' + point(-23 + j * 11, -25) + 'L' + point(21 + u * 9, 20 - j * 9), ink, 1.8)),
        0,
        q,
        i ? -1 : 1,
      ) +
      at(
        e(0, 0, 18, 18, paper) +
          p('M-9 -4L0 -10L9 -4L6 7H-6Z', ink) +
          row(5, (j) => g(0, 0, l(0, -9, 0, -17), j * 72)),
        (i ? -1 : 1) * 264 * f,
        1 - 0.3 * k,
        1,
        0,
        -arch * (i ? 17 : 46),
      ),
  ),
  HI01: card(
    ({ at, arch, f, q, k, ok, c }) =>
      g(0, 0, band('M-22 6Q-8 13 0 -8', wood) + g(-15, 8, notch(4, wood)), 45 * q) +
      at(
        p('M-15 -12L16 -6L7 15L-8 6Z', c) +
          line('M-12 -5L9 2M-7 2L6 7', wood) +
          row(4, (i) => dot(-18 - i * 6, (i % 2) * 8, wood)) +
          (ok ? row(3, (i) => dot(8 + i * 5, 6 - i * 7 - 24 * k, sea, 3)) : ''),
        f * 97,
        1,
        1,
        0,
        -18 * arch,
      ),
  ),
  HI03: card(
    ({ at, first, x, y, footY, dy, f, k, ok, c }) =>
      (first ? g(0, 0, box(-22, -13, 34, 26, c) + e(-6, -2, 12, 8, ink), f * 76) : '') +
      line('M0 0Q' + point(x * 0.3, y + 36) + ' ' + point(x, y + (footY - dy - 16) * f), ink, 5) +
      at(
        p('M-30 1L-9 -3L-15 -12L2 -7L17 -11L12 -4L28 1Q0 13 -30 1Z', ink) +
          ring(7, -8 - 13 * k, 3 + 3 * k, ok ? sea : paper),
        0,
        0.45 + 0.55 * f,
        1,
        0,
        (footY - dy - 16) * f,
      ),
  ),
  HI04: card(({ at, q, n, extra, f, u, c }) =>
    at(
      pair((j) =>
        g(
          j * 10 * (1 - f),
          j * 5 * (1 - q),
          box(-16, -20, 32, 40, c, 2) +
            line('M-9 -9H8M-8 -2H5M-9 4H11M-9 11H1') +
            pair((a) => ring(a * 8, -15, 2 + u)),
          j * 12 * (1 - f),
          1,
          1,
          min(1, 0.48 + (j === 1 ? extra : n) * 0.12),
        ),
      ),
      -15 + 15 * f,
    ),
  ),
  HI05: card(({ at, f, k, q, n, c }) =>
    at(
      pair((j) =>
        g(
          0,
          0,
          band('M-20 -17L-7 0H5', sea, 5) + p('M0 -9L18 0L0 9Z', c),
          j * 90 * k,
          j === 1 ? 1 : 1 - 2 * k,
          j * (1 - 0.65 * f),
        ),
      ) + row(n, (i) => dot(-14 + 5 * i, 9 * (1 - q), mint)),
      0,
      0.45 + 0.55 * q,
      1,
    ),
  ),
  HI06: card(({ at, main, q, f, k, c }) =>
    at(
      main
        ? box(-24, -19, 48, 38, paper, 1) +
            line('M0 -17V17M-18 3H-5M-18 9H-7M7 3H18M7 10H16') +
            g(0, -12 * k, box(-19, -4, 38, 9, c, 1) + l(-11, 0, 12, 0))
        : page,
      main ? 45 * (1 - f) : -25 * f,
      0.4 + 0.6 * q,
      main ? 1 : 0.6,
    ),
  ),
  HI11: card(
    ({ at, k, arch, f, ok, back, c }) =>
      at(
        p('M-24 -8L5 -6L20 0L3 7L-22 8Z', shadow) +
          p('M-2 -5L2 1L15 -1L3 -6Z', c, ink, 1) +
          row(3, (i) => g(11, 6 * i - 6, line('M-16 7L-3 -5L8 -2', ok ? sea : ink, 3), 0, k)),
        32 - 49 * f,
        1,
        1,
        0,
        arch * 7,
      ) + (ok ? back(box(-13, -8, 26, 16, c, 1)) : ''),
  ),
  HI12: card(({ at, q, i, n, f, k, c, arch, first, dx, dy }) => {
    const can =
      box(-15, -21, 30, 43, c, 9) +
      box(-15, -10, 30, 9, shadow, 1) +
      g(-15, -16, box(-2, -4, 34, 9, mint), i ? -116 : -107 * k) +
      (n > i
        ? p(
            row(n - i, (j) => 'M' + (-12 + 5 * j) + ' -6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z'),
            gold,
            'none',
          )
        : '')
    return i
      ? (first ? g(dx - 18, dy - 26, can, -68, 0.82) : '') +
          g(dx, dy - 40 * (1 - f), e(0, 0, 10, 10, mint) + dot(-3, -4, paper), 0, 1, 1 - 0.3 * k)
      : at(can, 108 * f - 21 * q, 1, 1, 0, -48 * arch)
  }),
  HI15: card(
    ({ at, q, x, y, f, k, up, first, c }) =>
      (first
        ? g(
            0,
            0,
            box(-19, -14, 36, 32, c, 7) +
              line('M-14 -4L-7 5L0 -4L7 5L14 -4M-12 3L-6 11L0 3L6 11L12 3', wood) +
              e(0, -13, 13, 4, mint) +
              g(0, -15 - q * 14, box(-17, -3, 34, 7, wood), -q * 25),
            75 * f,
          )
        : '') +
      at(
        row(up ? 10 : 6, (j) =>
          g(
            (j % 5) * 8 - 14,
            -15 - (j % 3) * 5 + k * 28,
            line('M-3 -3L0 1L3 -3', j % 2 ? sea : shadow, 2),
            j * 12,
          ),
        ),
        0,
        0.5 + 0.5 * q,
        1,
        0,
        -43 * f,
      ) +
      dot(x, y - 26, sea, 1.8),
  ),
  HI18: card(({ at, c, q, f, k, ok }) =>
    at(
      g(0, 0, page, -16, 1 - 0.5 * f, 1) +
        box(-29, -7, 56, 14, c, 2) +
        line('M-19 0H13', red, 3) +
        g(26, 0, tip, 86 * k, q, 1) +
        (ok ? dot(24 + 9 * k, 7 * k, sea, 4) : ''),
      18 - 18 * f,
    ),
  ),
  HO02: card(
    ({ at, arch, f, k, q, ok, back }) =>
      at(
        band('M-37 -5L0 2', paper, 5) +
          p('M-12 -3Q3 21 20 -3Z', mint) +
          row(3, (i) => g(6 * i - 5, -4 - k * (11 + (i % 2) * 9), e(0, 0, 5, 3, paper, ink, 1.4), i * 41)),
        32 - 58 * f,
        1,
        q,
        0,
        18 * arch,
      ) + (ok ? back(e(0, 0, 6, 4, paper)) : ''),
  ),
  HO03: card(
    ({ at, q, f, k, guard, draw, back, c }) =>
      g(-8, 10, box(-12, 0, 24, 20, c, 5)) +
      at(
        pair((j) => g(-3, 0, band('M-22 0H' + (j < 0 ? 25 : 30), wood, 3), j * (45 - 28 * f - 9 * k), q, 1)) +
          (draw ? g(19, 0, tip, k * 35) : ''),
      ) +
      (guard ? back(pair((j) => l(-16, j * 4, 16, j * 4, wood, 4))) : ''),
  ),
  HO04: card(
    ({ at, q, f, k, ok, c }) =>
      g(
        0,
        0,
        p('M-17 -18L-8 -13L0 -18L8 -13L17 -18V16H-17Z', c) +
          ring(0, 2, 9) +
          g(0, 2, line('M0 -6V0H5'), 35 * q) +
          g(0, 17 - (ok ? k * 15 : 0), dot(0, 0, gold, 5)),
        22 * f,
      ) +
      at(
        pair((j) => g(j * 12 * k, 0, p('M0 -16L15 10H0Z', gold), j * k * 21, j, 1)),
        127 * f,
      ),
  ),
  HO08: card(
    ({ at, f, q, n, k, x, y }) =>
      g(
        0,
        0,
        p('M0 -14C-33 -30 -20 28 0 15C20 28 33 -30 0 -14Z', coral) + p('M0 -15Q7 -30 14 -19Z', mint),
        360 * q,
      ) +
      row(n + 1, (i) =>
        g(
          0,
          i * 6,
          band('M0 0C' + point(x * 0.35, y - 28) + ' ' + point(x * 0.65, y + 30) + ' ' + point(x, y), red, 3),
        ),
      ) +
      at(p('M-12 0Q0 -17 16 -4Q0 14 -12 0Z', mint), 140 * f + 49 * k),
  ),
  HO09: card(
    ({ at, f, q, k, n, arch }) =>
      g(0, 0, band('M-37 -15L0 0', wood) + p('M-16 -5Q-1 24 18 -4Z', paper), 132 * f) +
      at(
        p('M-15 -7L-5 -15L11 -9L16 6L1 14L-13 7Z', red) +
          row(n, (j) => ring(-6 + 10 * j, -2, 6, paper)) +
          row(3, (j) => g(0, 0, e(14 + k * 14, 0, 6, 3, coral), 120 * j, k)),
        q * 36,
        1,
        1,
        0,
        -47 * arch,
      ),
  ),
  HO13: card(
    ({ at, q, i, f, k, c }) =>
      (!i ? row(10, (j) => g(0, 0, box(-2, -31, 5, 19, ink, 2, shadow, 1), j * 14 - 66, q)) : '') +
      at(
        e(0, 0, 17, 17, paper, ink, 5) +
          line('M-11 0Q-12 11 1 11Q12 11 12 0Q11 -11 2 -9L0 -3', shadow, 3) +
          dot(-5, -3, i % 2 ? c : sea, 5) +
          box(1 + k * 18, -5, 6, 14, gold, 1, ink, 1),
        f * 188 + i * 72,
        1 + 0.2 * k,
        1 - 0.3 * k,
        0,
        -(i % 2 ? 29 : 48) * wave(f),
      ),
  ),
  HO17: card(
    ({ at, q, f, k, arch, ok, c }) =>
      g(
        0,
        0,
        band('M-40 -4H-14', wood) +
          p('M-20 -4H26Q16 14 -11 8Z', shadow) +
          g(-8, -24, box(-7, -9, 16, 17, c) + line('M-4 0H0M-4 5H1'), 73 * q),
        -30 * f,
      ) +
      at(
        (ok ? e(0, 6, 21, 10, wood) : '') +
          e(0, 0, 22 + k * 4, 11, gold) +
          ring(-8, -1, 3, wood) +
          (ok ? box(0, -9, 12, 8, paper, 2) : ''),
        360 * f,
        1,
        1 - 0.84 * arch,
        0,
        -49 * arch,
      ),
  ),
  ET02: card(
    ({ at, k, q, x, y, c }) =>
      row(3, (i) => g((i * x) / 3, (i * y) / 3, box(-4, -7, 9, 15, c, 4, shadow, 2), i % 2 ? 19 : -16, q)) +
      at(
        box(-20, -8, 37, 18, paper, 9) + box(-6, -6, 14, 13, c) + box(-25, 12 + 6 * k, 49, 7, 'none', 1),
        -15 + 15 * k,
      ),
  ),
  ET03: card(
    ({ at, x, y, q, k, c }) =>
      g(0, 0, palm + box(-12, 15, 24, 13, c), -35 * q, 0.72) +
      band('M0 3L' + point(x, y), wood, 4) +
      at(e(0, 0, 6, 7, red) + g(0, 0, p('M0 -6L-4 -20H16V-9H7Z', paper), 40 * k)),
  ),
  ET04: card(
    ({ at, x, y, q, f, k, ok }) =>
      pair((j) => line('M0 ' + j * 7 + 'L' + point(x, y + j * (11 - 9 * f)), shadow, 3)) +
      at(
        row(7, (i) => box(-32 + i * 5, i % 2 ? -7 : 0, 4, 7, ok ? gold : paper, 1, ink, 1.4)) +
          box(-5, -9, 17, 18, gold) +
          g(0, 3, ring(0, 9, 7, wood, 4), -54 * q + k * 46),
      ),
  ),
  ET06: card(({ at, q, n, f, u, c }) =>
    at(
      box(-19, -21, 36, 42, c) +
        box(-19, -21, 8, 42, shadow) +
        row(1 + n, (i) => ring(-16, -14 + 9 * i, 4, gold)) +
        g(15, 0, box(0, -15, 15, 28, paper) + line('M2 -4H12M2 4H9'), -32 * (1 - f), q, 1),
      -8 * u,
    ),
  ),
  ET09: card(({ at, q, f, n, u, c }) =>
    at(
      row(1 + n, (i) =>
        g(
          0,
          14,
          l(0, 0, 0, 15, wood, 5) + g(0, -13, palm + dot(0, 3, c, 6)),
          (i - n / 2) * (33 - 21 * f + 26 * u),
          0.77,
          0.42 + 0.35 * q,
        ),
      ),
    ),
  ),
  ET12: card(({ at, q, f, k, c }) =>
    at(
      page +
        g(4, -22 + f * 27, p('M-5 -19H6V21L0 16L-5 21Z', c) + dot(0, 11, red, 3 + k * 2), 0, 1, q) +
        l(-19, 21, 23, 21, red, 3 + k * 2),
    ),
  ),
  ET17: card(({ at, q, f, k, ok, c }) =>
    at(
      (ok ? g(-36 * f, -29 * f, shield, -64 * f, 0.9, 0.9, 1 - k) : '') +
        pair((j) =>
          g(
            j * (11 + 21 * (1 - f)),
            j * 5,
            p('M0 -9H24V9H1Q-8 9 -8 0Q-8 -7 0 -9Z', '#ffdfbe') + box(13, -11, 14, 22, j > 0 ? c : blue),
            j * 14,
            j,
            q,
          ),
        ) +
        ring(0, 0, 7 + k * 7, wood, 2),
    ),
  ),
  SO01: card(
    ({ at, q, f, k, ok, back, c }) =>
      g(
        0,
        0,
        box(-21, -5, 42, 16, wood) +
          row(5, (i) => box(-25 + 10 * i, -19, 10, 18, i % 2 ? paper : coral, 4, ink, 2)),
        0,
        1,
        q,
      ) +
      at(p('M-21 0L-7 -12H17V12H-7Z', c) + ring(-8, 0, 4) + line('M-8 0Q-26 -21 -29 2'), 48 * f - 37 * k) +
      (ok ? back(tip) : ''),
  ),
  SO02: card(
    ({ at, q, f, k, u, ok, back, c }) =>
      g(0, 0, l(0, -19, 0, 20) + e(0, -18, 9, 9, red) + l(-5, -18, 5, -18, paper), 0, 1, q) +
      at(
        box(-27, -16, 54, 29, gold, 7) +
          row(3, (i) => box(-21 + i * 15, -11, 13, 11, c, 2, ink, 2)) +
          pair((j) => e(j * 15, 13, 6, 6, shadow)) +
          box(21 - u * 3, 4, 9, 5, paper) +
          l(-34, 20, 29, 20),
        k * 9,
        1 - u * 0.16,
        1,
        0,
        -5 * abs(sin(f * PI * 3)),
      ) +
      (ok ? back(box(-9, -6, 18, 12, c, 1)) : ''),
  ),
  SO04: card(
    ({ at, n, q, arch, k, c, back }) =>
      at(
        row(5, (i) =>
          g(
            0,
            0,
            p('M0 0L-14 -19Q0 -30 14 -19Z', i < n ? c : gold),
            i * 72 * (1 - 0.85 * arch),
            q,
            i === 0 ? 1 + k * 0.2 : 1,
          ),
        ),
      ) + (n ? back(shield + g(-n * 2, 0, notch(n))) : ''),
  ),
  SO06: card(({ at, q, arch, f, k, ok, c }) =>
    at(
      box(-24, -15, 46, 30, paper, 2) +
        line('M-23 -13L-2 3L20 -13') +
        dot(-1, 0, red, 5) +
        g(
          15 + 12 * k,
          0,
          box(-6, -14, 12, 28, c, 1) +
            (ok ? box(-3, -11, 6, 22, 'none', 1, ink, 1) : '') +
            row(4, (i) => dot(-5, i * 6 - 10, ink, 1)),
          k * 32,
        ),
      -24 + 52 * f,
      q,
      1,
      0,
      -37 * arch,
    ),
  ),
  SO10: card(({ at, q, f, k, i, c }) =>
    at(
      g(-17, 1, box(-7, -9, 14, 18, c) + l(0, 8, 0, 18), -20 * q) +
        g(
          0,
          0,
          band('M-20 0H14', wood, 6) + box(9, -15, 16, 30, wood) + g(17, 12, ring(0, 0, 5, paper), 0, k),
          -85 + 85 * f + i * 180,
        ) +
        box(0, 16, 32, 6, gold),
      0,
      1,
      1,
      0,
      -(i % 2 ? 38 : 56) * wave(f),
    ),
  ),
  SO11: card(({ at, q, x, y, dx, dy, k, f, c, ok }) => {
    const building = box(-14, -5, 28, 22, paper) + box(-6, 4, 12, 13, c)
    return (
      g(0, 0, building + p('M-19 -6L0 -21L19 -6Z', red), 0, q) +
      g(dx, dy, building + box(-16, -15, 32, 11, c), 0, q) +
      line('M0 -20Q' + point(dx * 0.5, dy * 0.5 + 5) + ' ' + point(dx, dy - 20), shadow, 2) +
      at(
        l(0, -21, 0, 4) +
          p('M0 -21L-20 -15L0 -9Z', gold) +
          (ok ? box(-9, -4, 18, 13, paper) + line('M-8 -4L0 3L8 -4') : ''),
        32 * k,
        1,
        1,
        0,
        8 * wave(f),
      ) +
      dot(x, y, ink)
    )
  }),
  SO13: card(
    ({ at, q, k, f, guard, c, back }) =>
      at(
        l(0, -15, 0, 20, wood, 5) +
          g(
            0,
            0,
            l(-28, 0, 28, 0) +
              pair((j) =>
                g(j * 23, 1, p('M0 0L-11 15H11Z', 'none', ink, 2) + p('M-12 15H12Q0 30 -12 15Z', c)),
              ),
            21 - 21 * f,
          ) +
          dot(28, 0, gold, 4 + k * 3),
        0,
        q,
      ) + (guard ? back(shield) : ''),
  ),
  SO16: card(
    ({ at, q, f, k, c, guard, back }) =>
      at(
        pair((j) => g(0, 0, band('M-29 -13Q-16 -18 0 0T29 13', j > 0 ? c : coral, 7), j * 74 * f, j, q)) +
          g(0, 0, hex(gold), 110 * k, 0.62 + 0.3 * k),
      ) + (guard ? back(shield) : ''),
  ),
  SO17: card(
    ({ at, q, f, k, c }) =>
      g(
        0,
        0,
        l(0, 18, 0, -19, wood, 5) +
          pair((j) => g(j * 7, -16, p('M0 -5L13 -11V11L0 5Z', c), j * 18, j * q, q)),
      ) +
      at(
        p('M-16 -7L14 -19V19L-16 7Z', c) +
          e(14, 0, 6, 18, paper) +
          line('M-15 0Q-37 17 -39 -3') +
          g(15, 0, line('M6 -16Q22 0 6 16', coral, 5), 0, k),
        -23 * (1 - f),
      ),
  ),
}
