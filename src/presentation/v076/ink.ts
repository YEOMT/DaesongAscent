import type { CombatEvent, CombatState } from '../../core'

export interface Shot {
  // Local coordinates in actor units, relative to the release point.
  x: number
  y: number
  dx: number
  dy: number
  a: number
  footX: number
  footY: number
  sx: number
  sy: number
  t: number
  f: number
  h: number
  r: number
  i: number
  count: number
  first: boolean
  last: boolean
  ok: boolean
  n: number
  extra: number
  guard: number
  draw: number
  c: string
  b: string
  color: string
  baseColor?: string
  girl: boolean
  cheap: boolean
  blocked: boolean
  miss: boolean
  auto: boolean
  hit: boolean
  fatal: boolean
  main: boolean
  up: boolean
  mode?: string
  spend: number
  target: string
  before: CombatState
  events: readonly CombatEvent[]
}
export type Recipe = (s: Shot) => string
export const ink = '#212E48',
  paper = '#FFFEF9',
  shadow = '#397479',
  mint = '#9DDEBD',
  coral = '#F98C70',
  gold = '#F7D99B'
export const clamp = (t: number) => Math.max(0, Math.min(1, t))
export const num = (n: number) => Math.round(n * 100) / 100
const paint = (fill: string, stroke: string, w: number) =>
  ' fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>'
export function g(x: number, y: number, body: string, angle = 0, sx = 1, sy = sx, opacity = 1) {
  if (!body || opacity <= 0 || !sx || !sy) return ''
  return (
    '<g transform="translate(' +
    num(x) +
    ' ' +
    num(y) +
    ')' +
    (angle ? ' rotate(' + num(angle) + ')' : '') +
    (sx !== 1 || sy !== 1 ? ' scale(' + num(sx) + ' ' + num(sy) + ')' : '') +
    '"' +
    (opacity < 1 ? ' opacity="' + num(opacity) + '"' : '') +
    '>' +
    body +
    '</g>'
  )
}
export const p = (d: string, fill = 'none', stroke = ink, w = 3) =>
  '<path d="' + d + '"' + paint(fill, stroke, w)
export const l = (x1: number, y1: number, x2: number, y2: number, stroke = ink, w = 3) =>
  p('M' + num(x1) + ' ' + num(y1) + 'L' + num(x2) + ' ' + num(y2), 'none', stroke, w)
export const e = (x: number, y: number, rx: number, ry: number, fill = paper, stroke = ink, w = 3) =>
  '<ellipse cx="' +
  num(x) +
  '" cy="' +
  num(y) +
  '" rx="' +
  num(Math.abs(rx)) +
  '" ry="' +
  num(Math.abs(ry)) +
  '"' +
  paint(fill, stroke, w)
export const box = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill = paper,
  rad = 3,
  stroke = ink,
  w = 3,
) =>
  '<rect x="' +
  num(x) +
  '" y="' +
  num(y) +
  '" width="' +
  num(Math.max(0, width)) +
  '" height="' +
  num(Math.max(0, height)) +
  '" rx="' +
  rad +
  '"' +
  paint(fill, stroke, w)
