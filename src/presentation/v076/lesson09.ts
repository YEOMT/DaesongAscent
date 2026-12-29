import { box, clamp, coral, e, g, gold, ink, l, mint, p, paper, shadow, type Recipe, type Shot } from './ink'

// Reuse the original contact clock and collapse at the shield. Only missing
// props and objects that moved to another card get a new drawing here.
const line = (d: string, stroke = ink, w = 3) => p(d, 'none', stroke, w)
const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const board = box(-21, -17, 42, 34, shadow, 3) + line('M-15 12H16', mint, 2)
const paperSheet = box(-15, -19, 30, 38, paper) + line('M-9-12H8M-9-6H5', shadow, 2)
const spark = p('M-22 0L-4-4L0-22L4-4L22 0L4 4L0 22L-4 4Z', gold, ink, 2)
const third = (s: Shot) => (s.h < 0 ? 0 : clamp(s.h * 3))
const at = (s: Shot, body: string, rotate = 0, dy = 0) => {
  const grow = 0.5 + 0.5 * clamp(s.t * 4)
  const contact = third(s)
  return g(s.x, s.y + dy, body, rotate, grow * (1 - contact * 0.3), grow * (1 + contact * 0.32))
}
const arrows = (s: Shot) => g(s.x, s.y, line('M-13 0H18L11-7M18 0L11 7', coral, 4), 0, 0.3 + 0.9 * s.f)
const ledger = (s: Shot) =>
  at(
    s,
    box(-22, -17, 44, 34, gold) +
      repeat(
        3,
        (i) =>
          l(-21, -10 + i * 10, 21, -10 + i * 10, ink, 2) +
          g(
            (i + 1) * s.f * 6 - 14,
            -10 + i * 10,
            e(0, 0, 5, 4, coral, ink, 2) + e(10, 0, 5, 4, paper, ink, 2),
          ),
      ),
    -16 + 16 * s.f,
  )
const chart = (s: Shot) =>
  at(
    s,
    board +
      repeat(4, (i) =>
        box(-16 + i * 8, 10 - (i + 1) * 6 * s.t, 6, (i + 1) * 6 * s.t, i === 3 ? coral : gold, 1, ink, 1.8),
      ),
    8 - 8 * s.f,
  )
const graph = (s: Shot) =>
  at(
    s,
    board +
      line('M-14-12V12H18', paper, 2) +
      line('M-14 9L16-11', mint) +
      line('M-14-5L15 6', coral) +
      g(2, -1, spark, 30 * s.f, 0.15 + third(s)),
    0,
  )
const square = (size: number, c: string) => box(-size / 2, -size / 2, size, size, c, 1)
const pythagoras = (s: Shot) => {
  const d = 22 * (1 - s.t)
  const a = g(-11 - d, 0, square(14, mint), -d)
  const b = g(7, 17 + d, square(22, coral), d)
  const c = g(14 + d, -12 - d, square(26, gold), 33)
  return at(s, a + b + c + p('M-4-8V6H18Z', paper) + g(0, 0, spark, 90 * s.h, third(s)), 35 * (s.f - 1))
}
const cube = (s: Shot) =>
  at(
    s,
    p('M-16-8L0-17L16-8V11L0 19L-16 11Z', gold) +
      p('M0 1L16-8V11L0 19Z', mint) +
      line('M-16-8L0 1V19', ink, 2) +
      g(0, 0, spark, 0, third(s)),
    s.f * 120,
  )
const parity = (s: Shot) =>
  at(
    s,
    repeat(2, (i) =>
      g(
        (i ? 1 : -1) * (12 + 12 * (1 - s.f)),
        0,
        p('M-10-12H10V10L0 7L-10 10Z', i ? mint : coral) +
          (i ? e(-4, 0, 3, 3, paper, ink, 2) + e(4, 0, 3, 3, paper, ink, 2) : e(0, 0, 4, 4, paper, ink, 2)),
        (i ? 1 : -1) * (20 - 20 * s.f),
      ),
    ),
  )
const scale = (s: Shot) =>
  at(
    s,
    line('M-27-10H27M0-17V15', ink, 4) +
      repeat(2, (i) =>
        g(i ? 17 : -17, 6, p('M-11 0H11Q0 18-11 0Z', i ? mint : coral) + line('M-11 0L0-16L11 0', ink, 2)),
      ) +
      e(0, -10, 5, 5, gold),
    Math.cos(s.f * Math.PI * 3) * (1 - s.f) * 28,
  )
const balance = (s: Shot) =>
  at(
    s,
    board +
      repeat(2, (i) => g((i ? 1 : -1) * (6 + 16 * (1 - s.t)), 0, line('M0-9V8', i ? gold : paper, 5))) +
      g(0, 0, spark, 0, third(s)),
  )
const punch = (s: Shot) =>
  at(
    s,
    p('M-13 10Q-21 2-12-16Q-4-27 13-17Q24-9 13 5Q20 17 5 18H-4Z', coral) +
      box(-22, 8, 16, 12, paper) +
      line('M-12-12Q-8-18 1-16', paper) +
      line('M-36 2H-20M-28-7H-20', shadow),
    -32 + 54 * s.f,
  )
const nova = (s: Shot) =>
  at(
    s,
    repeat(3, (i) =>
      g(
        0,
        0,
        g(
          4 + 20 * (1 - s.f + third(s)),
          0,
          e(0, 0, 12, 6, i === 1 ? coral : i === 2 ? gold : mint, ink, 2) + line('M-7 0Q4-4 6 1', paper, 2),
          17,
        ),
        i * 120 + s.t * 120,
      ),
    ) + g(0, 0, spark, 0, 0.32 + third(s)),
  )
export const recipe09 = {
  BA02: (s) => at(s, box(-18, -20, 36, 40, mint) + line('M-10-18V18M-3-12H10M-3-5H6'), s.f * 180),
  KO19: (s) =>
    at(
      s,
      repeat(3, (i) => g((i - 1) * 18 * (1 - s.f), 0, paperSheet, (i - 1) * 35 * (1 - s.f))) +
        line('M-8 5H8M0-2V12', coral, 4),
      -12 + 20 * s.f,
    ),
  MA01: ledger,
  MA02: (s) =>
    at(s, board + g(-10 + 20 * s.f, 0, e(0, 0, 7, 7, gold)) + line('M-13-11V-7M0-11V-7M13-11V-7', paper, 2)),
  MA05: (s) =>
    at(
      s,
      p('M0-22L-20 16H20Z', gold) + p('M0-4L-6 8H6Z', paper) + line('M-14-6L-4-2M14-6L4-2', shadow),
      s.f * 120,
    ),
  MA06: (s) =>
    at(s, paperSheet + g(0, 0, line('M-10 3L-2 12L14-3', shadow, 5), 0, clamp(s.t * 2)), 180 * (s.f - 1)),
  MA07: (s) =>
    at(
      s,
      board + g(0, 0, line('M-14-10L0 10L14-10', gold, 4), 0, 1, 0.25 + 0.75 * s.f),
      0,
      -34 * Math.sin(s.f * Math.PI),
    ),
  MA11: parity,
  MA13: chart,
  MA16: graph,
  MA19: cube,
  MA20: pythagoras,
  EN06: (s) => at(s, p('M-14-16Q0-10 14-16V0Q14 9 0 17Q-14 9-14 0Z', mint), 0) + arrows(s),
  PE14: punch,
  SC12: nova,
  ET13: scale,
  EN18: balance,
} satisfies Record<string, Recipe>
export type Added09 = keyof typeof recipe09
export const hasProp09 = (id: string): id is Added09 => Object.hasOwn(recipe09, id)
