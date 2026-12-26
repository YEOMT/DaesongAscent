import { regularEnemies, type RegularId } from '../content/regular'

export function isClassmate(kind: string): kind is RegularId {
  return Object.hasOwn(regularEnemies, kind)
}

type Joint = (
  name: string,
  x: number,
  y: number,
  dx: number,
  dy: number,
  angle?: number,
  sx?: number,
  sy?: number,
) => void
export function regularMotion(kind: RegularId, set: Joint, alpha: (name: string, value: number) => void) {
  function attack(id: string, p: number, wind: number, lag: number) {
    const a = p - wind,
      end = lag - wind
    if (kind === 'candy') {
      const inflate = id === 'balloon'
      set(
        'core',
        127,
        131,
        14 * wind,
        6 * wind,
        -7 * a,
        1 + (inflate ? 0.09 : 0.27) * p - 0.23 * wind,
        1 + (inflate ? 0.16 : -0.19) * p + 0.16 * wind,
      )
      for (const side of ['leftKnot', 'rightKnot']) {
        set(
          side,
          52,
          132,
          -12 * p + 18 * wind,
          0,
          (side === 'leftKnot' ? 1 : -1) * (35 * wind - 21 * lag),
          1 + 0.22 * lag,
          1 - 0.46 * wind,
        )
      }
      set('face', 112, 136, -4 * p, 3 * wind, 5 * a)
      set('raspberry', 95, 131, 3 * end, -6 * wind, 4 * end)
      set('mint', 159, 131, 3 * end, -4 * wind, -4 * end)
      return
    }
    if (kind === 'piece') {
      set(
        'core',
        120,
        208,
        -23 * a,
        6 * wind - 39 * p,
        -16 * a,
        1 + 0.14 * wind - 0.15 * p,
        1 - 0.26 * wind + 0.21 * p,
      )
      set('tuft', 117, 108, 5 * p, 0, 19 * wind + 28 * lag)
      set('face', 114, 153, -7 * lag, -3 * wind, 5 * end)
      return
    }
    if (kind === 'chalk') {
      const throwing = id === 'toss'
      set('core', 126, 166, -14 * a, -17 * wind, -8 * a, 1 - 0.12 * wind, 1 + 0.09 * wind)
      set('face', 103, 121, -8 * p, 4 * wind, 7 * wind)
      set(
        'stick',
        70,
        179,
        23 * wind - 17 * p,
        (throwing ? -39 : -18) * wind - (throwing ? 31 : -16) * p,
        (throwing ? 55 : -33) * wind + (throwing ? -46 : 21) * p,
      )
      set('plume', 140, 196, 13 * end, 8 * lag, 5 * end)
      set('horn', 162, 84, 0, 0, -16 * end)
      set('grains', 111, 137, -28 * p, 20 * p, 18 * lag, 1 + 0.12 * lag, 1 - 0.13 * wind)
      return
    }
    set('core', 127, 132, 8 * wind, 0, 6 * wind - 3 * p, 1 - 0.15 * wind, 1 + 0.14 * wind - 0.27 * p)
    set('nib', 79, 159, -22 * p, 18 * wind, 11 * wind - 8 * p, 1 + 0.35 * p)
    set('leftFold', 127, 131, 0, 9 * p, 18 * p, 1 - 0.23 * p, 1 - 0.24 * p)
    set('rightFold', 127, 131, 0, 6 * p, -8 * p, 1 + 0.28 * p)
    set('face', 110, 122, 3 * p, -5 * wind, -7 * a, 1, 1 - 0.19 * p)
    set('clip', 107, 49, 3 * a, 20 * p, 17 * p - 7 * wind)
    set('stamp', 186, 142, 17 * lag, -18 * wind, -11 * end)
    set('corner', 172, 73, 22 * p, 0, 15 * end)
  }

  function hit(h: number, lag: number, d: number, arc: number) {
    const hide = Math.max(0, 1 - d * 5)
    if (kind === 'candy') {
      set('core', 129, 135, 13 * h, 10 * d, 9 * h, 1 - 0.13 * h, 1 + 0.14 * h)
      set('face', 110, 140, 7 * h, 3 * h, -5 * lag, 1 - 0.1 * h, 1 - 0.08 * h)
      set('raspberry', 100, 131, -8 * lag, 10 * lag, -6 * lag)
      set('mint', 155, 131, 7 * lag, -11 * lag, 6 * lag)
      set('cracks', 76, 144, 0, 0, 0, 0.4 + 0.6 * Math.max(h, lag), 1)
      alpha('cracks', Math.min(1, 1.4 * h + lag + d * 8))
      alpha('core', Math.max(0, Math.min(1, 2.4 - d * 10)))
      for (const side of ['leftKnot', 'rightKnot']) {
        const dir = side === 'leftKnot' ? 1 : -1
        set(side, 52, 131, -55 * d, -89 * arc + 96 * d, dir * (28 * lag + 191 * d), 1 + arc, 1 - 0.6 * arc)
        alpha(side, 1 - d)
      }
      return
    }
    if (kind === 'piece') {
      set(
        'core',
        120,
        208,
        16 * h + 35 * d,
        11 * d - 51 * arc,
        19 * h + 317 * d,
        1 - 0.2 * h - 0.76 * d,
        1 + 0.09 * h - 0.76 * d,
      )
      set('tuft', 117, 108, 7 * lag, -42 * d, 19 * lag + 35 * d)
      set('face', 114, 153, 11 * lag, 3 * h, -12 * lag, 1, 1 - 0.18 * h)
      alpha('cracks', Math.max(0, h + d))
      return
    }
    if (kind === 'chalk') {
      set('core', 189, 142, 10 * h, 23 * d, 6 * h, 1 - 0.13 * h - 0.85 * d, 1 + 0.06 * h - 0.6 * d)
      set('horn', 168, 75, 12 * lag, 0, 11 * h + 124 * d)
      set('face', 88, 125, 18 * h, -6 * h, -10 * lag, 1 - 0.23 * h, 1 - 0.18 * lag)
      set('plume', 150, 138, 11 * lag, 22 * h, 11 * lag)
      set('stick', 62, 179, 13 * h, 19 * d - 8 * lag, 20 * lag - 29 * d)
      set(
        'grains',
        122,
        123,
        3 * lag,
        24 * d - 32 * arc,
        5 * h - 15 * d,
        1 + 0.12 * h + 0.23 * d,
        1 + 0.06 * h + 0.32 * d,
      )
      set('eraser', 124, 74, 180 * d - 81, 100 * d, -20 + 12 * d)
      alpha('eraser', Math.min(1, d * 9, 6 * (1 - d)))
      alpha('dent', Math.min(1, Math.max(0, h + lag)))
      alpha('core', 1 - d)
      alpha('stick', Math.max(0, 1 - d * 1.65))
      return
    }
    set('core', 136, 167, 14 * h, 5 * h, 10 * h, 1 - 0.15 * h, 1 + 0.05 * h)
    set('corner', 180, 92, 21 * lag + 75 * d, -57 * arc + 65 * d, 17 * lag + 187 * d)
    set('clip', 101, 53, 11 * lag + 44 * d, 114 * d - 53 * arc, 15 * h + 83 * d)
    set('stamp', 193, 174, 2 * lag + 27 * d, -14 * h + 21 * d, 44 * lag + 42 * d)
    set('nib', 78, 159, 23 * h - 57 * d, -3 * lag + 36 * d, 48 * lag - 87 * d, 1 - 0.43 * h)
    set(
      'leftFold',
      120,
      177,
      15 * h - 75 * d,
      -12 * h + 34 * d - 50 * arc,
      -11 * lag - 79 * d,
      1 - 0.27 * h,
      1 - 0.15 * lag,
    )
    set(
      'rightFold',
      128,
      128,
      -19 * lag + 62 * d,
      14 * lag + 50 * d - 45 * arc,
      -12 * h + 93 * d,
      1 - 0.29 * lag,
      1 - 0.21 * h,
    )
    set('face', 102, 127, 22 * lag, -7 * h, -10 * lag, 1 - 0.3 * h, 1 - 0.23 * lag)
    alpha('face', hide)
    alpha('creases', Math.min(1, Math.max(0, h + lag)) * hide)
  }
  return { attack, hit }
}
