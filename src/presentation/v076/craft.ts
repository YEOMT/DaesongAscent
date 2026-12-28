import { g, p, l, e, box, clamp, num, ink, paper, type Shot } from './ink'

// The first impact group builds the device. Following groups operate its moving
// parts only. All positions are absolute samples of the cut's existing clock.
const { sin, cos, PI, min, max, abs } = Math
export const row = (n: number, part: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => part(i)).join('')
export const pair = (part: (side: number) => string) => part(-1) + part(1)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (v: number) => {
  const k = clamp(v)
  return k * k * (3 - 2 * k)
}
export const enter = (s: Shot) => (s.i ? 1 : ease(s.t / 0.28))
export const join = (s: Shot) => (s.i ? 1 : ease((s.t - 0.22) / 0.28))
export const strike = (s: Shot) => (s.h < 0 || !s.hit ? 0 : 1 - s.r)
export const snap = (s: Shot) => strike(s) * (1 - ease(s.h))
export const dots = (x: number, y: number, n: number, dx: number, dy: number, c: string, r = 2.5) =>
  row(n, (i) => e(x + i * dx, y + i * dy, r, r, c, ink, 1.5))
export const dot = (x: number, y: number, r = 3, c = paper) => e(x, y, r, r, c, 'none')
export const sq = (x: number, y: number, w: number, h: number, c = paper, r = 3) =>
  box(x - w / 2, y - h / 2, w, h, c, r)
export const trace = (curve: string, c: string, w = 3) => p(curve, 'none', c, w)
export const dash = (x1: number, y1: number, x2: number, y2: number, c = ink, w = 2) =>
  '<g stroke-dasharray="5 5">' + l(x1, y1, x2, y2, c, w) + '</g>'
export const double = (curve: string, c: string, w = 4) => trace(curve, ink, w + 4) + trace(curve, c, w)
export const arc = (x: number, y: number, cx: number, cy: number, u: number, v: number) =>
  'M' + num(x) + ' ' + num(y) + ' Q' + num(cx) + ' ' + num(cy) + ' ' + num(u) + ' ' + num(v)
export const connect = (x: number, y: number, u: number, v: number, c: string, w = 5) =>
  l(x, y, u, v, ink, w + 4) + l(x, y, u, v, c, w)
export const dock = (s: Shot, body: string, x = 0, y = 0, angle = 0, sx = 1, sy = sx) =>
  s.first ? g(x, y, body, angle, sx * enter(s), sy * enter(s)) : ''
export const print = (s: Shot, body: string, x = s.dx, y = s.dy, angle = 0, scale = 1) =>
  strike(s) ? g(x, y, body, angle, scale, scale, strike(s)) : ''
export const toGuard = (s: Shot, body: string, t: number, x = s.dx, y = s.dy) =>
  g(
    lerp(x, s.sx, t),
    lerp(y, s.sy, t) - sin(t * PI) * 20,
    body,
    0,
    0.95 - 0.25 * t,
    0.95 - 0.25 * t,
    clamp(t * 6),
  )
export const fold = (v: number) => 0.08 + 0.92 * abs(cos(PI * v))
export const count = (n: number, limit = 8) => min(max(0, n), limit)
