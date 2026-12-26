import type { VisitorId } from '../content/visitors'

// Pivots in the drawings' local 256-unit coordinate space. Each moving prop
// carries its own emitter. Grounded actors keep a low pivot for the wind-up.
const pivots = {
  pollock: [
    [120, 124],
    [84, 155],
    [178, 118],
    [74, 113],
  ],
  cleat: [
    [128, 160],
    [146, 168],
    [141, 82],
    [105, 129],
  ],
  tornBook: [
    [122, 124],
    [78, 126],
    [165, 73],
    [127, 116],
  ],
  broom: [
    [132, 135],
    [106, 145],
    [108, 192],
    [108, 124],
  ],
  comic: [
    [141, 120],
    [98, 137],
    [194, 83],
    [121, 96],
  ],
  sign: [
    [130, 157],
    [68, 146],
    [195, 63],
    [110, 100],
  ],
  hornet: [
    [128, 130],
    [180, 150],
    [145, 105],
    [96, 95],
  ],
  senior: [
    [135, 174],
    [101, 137],
    [174, 150],
    [121, 115],
  ],
  taxi: [
    [138, 187],
    [85, 171],
    [140, 62],
    [88, 130],
  ],
  hustler: [
    [140, 165],
    [155, 149],
    [59, 150],
    [128, 108],
  ],
} as const satisfies Record<VisitorId, readonly (readonly [number, number])[]>

type Transform = (
  part: string,
  x: number,
  y: number,
  dx: number,
  dy: number,
  angle?: number,
  sx?: number,
  sy?: number,
) => void
export function visitorMotion(kind: VisitorId, set: Transform) {
  const bind = (part: string, index: 0 | 1 | 2 | 3) => {
    const [x, y] = pivots[kind][index]
    return (dx: number, dy: number, angle = 0, sx = 1, sy = 1) => set(part, x, y, dx, dy, angle, sx, sy)
  }
  const core = bind('core', 0),
    tool = bind('tool', 1),
    trim = bind('trim', 2),
    face = bind('face', 3)
  // Push and wind are envelopes in [0,1]. Prop follow-through trails the
  // body. All poses are a pure function of elapsed time, including bursts.
  function attack(push: number, wind: number, follow: number, sweep: number, skid = false) {
    const a = push - wind * 0.62
    switch (kind) {
      case 'pollock':
        core(-29 * a, -8 * wind + 6 * push, -10 * a, 1 + 0.1 * a, 1 - 0.08 * a)
        tool(0, 0, -31 * wind + 5 * push)
        trim(0, 0, 32 * wind - 35 * follow)
        face(-2 * push, 1 * a, -5 * a, 1, 1 - 0.17 * push)
        break
      case 'cleat':
        core(-30 * a, -16 * push + 7 * wind, 24 * a, 1 + 0.04 * a, 1 - 0.1 * wind)
        tool(-5 * push, 2 * wind, 7 * a)
        trim(6 * follow, -11 * push, 18 * follow - 17 * wind)
        face(-2 * push, 2 * wind, -10 * a)
        break
      case 'tornBook':
        core(-14 * a, -7 * wind, -11 * a, 1 - 0.12 * wind, 1)
        tool(-16 * push, 2 * a, 31 * wind - 30 * push, 1 + 0.28 * push)
        trim(5 * follow, -7 * follow, 17 * follow - 13 * wind)
        face(1 * a, 3 * push, 6 * a)
        break
      case 'broom':
        core(-20 * a, 12 * wind, 13 * wind - 23 * push)
        tool(-5 * push, 0, -17 * a, 1 + 0.2 * push, 1 - 0.12 * push)
        trim(-30 * follow, -15 * follow, -5 * follow, 1 + 0.2 * follow, 1 + 0.12 * follow)
        face(-a, a, 12 * a)
        break
      case 'comic':
        core(-22 * a, 4 * wind, -14 * a, 1 + 0.09 * push)
        tool(-19 * push, -9 * push, 25 * a, 1 + 0.14 * push)
        trim(4 * follow, 0, -30 * follow + 9 * wind)
        face(-2 * push, push, 6 * a)
        break
      case 'sign':
        core(-6 * a, 5 * wind, -10 * a, 1 + 0.03 * a, 1 - 0.1 * wind)
        tool(-6 * push, -4 * push, 12 * a, 1 + 0.23 * push, 1 + 0.17 * push)
        trim(0, 0, -28 * follow + 10 * wind)
        face(0, -3 * push, 4 * wind, 1, 1 + 0.07 * push)
        break
      case 'hornet':
        core(-40 * a, -24 * wind + 8 * push, -14 * push + 6 * wind, 1 + 0.06 * push)
        tool(-14 * push, 5 * wind, 32 * push - 13 * wind)
        trim(0, 0, 26 * sweep, 1, 1 - 0.35 * sweep)
        face(-3 * push, 0, 12 * a)
        break
      case 'senior':
        core(-15 * a, 9 * wind, -13 * a, 1, 1 - 0.08 * wind)
        tool(-13 * push, -9 * push, 15 * a, 1 + 0.23 * push, 1 + 0.15 * push)
        trim(0, 2 * push, -27 * follow + 16 * wind)
        face(-3 * push, 0, 8 * a)
        break
      case 'taxi':
        // Travel is solved in the outer frame against the live bumper.
        core(6 * wind, 8 * wind, (skid ? 16 : -3) * a, 1 - (skid ? 0.14 : 0.04) * push, 1 - 0.12 * wind)
        tool(-8 * push, 1 * wind, -5 * push, 1 + 0.08 * push)
        trim(0, -4 * follow, 8 * follow - 6 * wind)
        face(-2 * push, 3 * wind, 0, 1, 1 - 0.19 * push)
        break
      case 'hustler':
        core(-9 * a, 4 * push, -7 * a)
        tool(-27 * push + 12 * wind, 6 * push, -8 * wind)
        trim(-10 * push, 0, -99 * push)
        face(-3 * push, 2 * push, 6 * a)
    }
  }

  // Recoil, delayed props and a single exit arc. People concede the bout on
  // their feet, objects fall apart and the hornet spirals out of the room.
  function hit(h: number, lag: number, d: number, arc: number) {
    face(2 * h, 2 * h + 2 * d, -8 * lag - 8 * d, 1 + 0.04 * h, 1 - 0.12 * h)
    switch (kind) {
      case 'pollock':
        core(14 * h + 23 * d, 33 * d - 31 * arc, 15 * h + 153 * d, 1 - 0.14 * h, 1 + 0.1 * h)
        tool(0, 0, -24 * h - 9 * d)
        trim(0, 0, -24 * lag + 47 * d)
        break
      case 'cleat':
        core(15 * h + 32 * d, 2 * d - 60 * arc, 13 * h + 337 * d, 1 - 0.09 * h, 1 + 0.12 * h)
        tool(-7 * lag, 16 * d, 8 * lag - 29 * d)
        trim(0, -10 * lag, 35 * lag + 36 * d)
        break
      case 'tornBook':
        core(11 * h, 71 * d - 20 * arc, 8 * h - 25 * d, 1 - 0.14 * h, 1 - 0.72 * d)
        tool(-20 * d, 6 * lag, 24 * lag - 78 * d)
        trim(41 * d + 15 * lag, -95 * arc - 16 * lag, 28 * lag + 135 * d)
        break
      case 'broom':
        core(13 * h + 18 * d, 45 * d - 15 * arc, 15 * h + 67 * d, 1 - 0.09 * h, 1 - 0.24 * d)
        tool(0, 5 * lag, 21 * lag - 20 * d)
        trim(-47 * d, 4 * lag - 37 * arc, 36 * lag - 139 * d, 1 + 0.27 * arc, 1 + 0.44 * arc)
        break
      case 'comic':
        core(12 * h, 64 * d - 34 * arc, 11 * h - 17 * d, 1 - 0.16 * h, 1 - 0.7 * d)
        tool(-8 * d, 6 * lag, -21 * h - 48 * d)
        trim(11 * lag + 15 * d, -11 * lag - 87 * arc, -27 * lag + 129 * d)
        break
      case 'sign':
        core(14 * h + 29 * d, 35 * d - 12 * arc, 9 * h + 68 * d, 1 - 0.1 * h, 1 - 0.38 * d)
        tool(0, 17 * d, -9 * lag - 53 * d)
        trim(0, 0, 27 * lag + 51 * d)
        break
      case 'hornet':
        core(
          18 * h + 34 * d,
          -25 * d - 29 * arc,
          12 * h + 390 * d,
          1 - 0.11 * h - 0.45 * d,
          1 + 0.09 * h - 0.45 * d,
        )
        tool(0, 0, 31 * lag - 32 * d)
        trim(0, 0, -25 * lag + 66 * d)
        break
      case 'senior':
        core(10 * h + 7 * d, 2 * h + 6 * d, 9 * h - 9 * d, 1 - 0.08 * h, 1 - 0.1 * d)
        tool(0, 6 * lag + 8 * d, -17 * lag - 49 * d)
        trim(0, 0, 21 * lag - 25 * d)
        face(3 * h, 6 * d, 11 * lag - 21 * d)
        break
      case 'taxi':
        core(12 * h + 59 * d, -6 * h - 12 * arc, 6 * h + 6 * d, 1 - 0.11 * h, 1 - 0.17 * d)
        tool(7 * h, 21 * d, 4 * h - 18 * d)
        trim(-11 * d, -6 * lag - 45 * arc, 19 * lag + 107 * d)
        break
      case 'hustler':
        core(11 * h + 8 * d, 7 * d, 10 * h - 13 * d, 1 - 0.09 * h, 1 - 0.1 * d)
        tool(8 * h, 12 * d, 13 * lag - 17 * d)
        trim(-61 * d, 57 * d - 36 * arc, 19 * lag - 189 * d)
        face(5 * h, 6 * d, 13 * lag - 19 * d)
    }
  }
  return { attack, hit }
}
