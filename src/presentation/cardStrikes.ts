import type { Impact } from './impactFeedback'
import { flight073 } from './contact073'
import type { Style073 } from './profiles073'
import type { Travel073 } from './travel073'

type Plot = (tag: string, attrs: Record<string, string | number>) => void
type Point = { x: number; y: number }
const ink = '#212e48',
  paper = '#fffef9',
  coral = '#ff7756',
  gold = '#ffda68'
const clamp = (t: number) => Math.min(1, Math.max(0, t))

/** A tapered ribbon follows the recent part of the actual trajectory.
 * It is sampled from progress, so it survives skipped frames and seeks. */
export function cardTrail(
  plot: Plot,
  a: Travel073,
  p: number,
  pos: Point,
  color: string,
  scale: number,
  cheap: boolean,
) {
  const { style, id, elapsed, from, to, girl } = a
  const paint = id === 'SC12' ? coral : color === ink ? '#7fdbd3' : color
  const base = { 'data-card-trail': id, stroke: ink, 'stroke-width': 2 * scale, fill: paint }
  if (style === 'arc' || style === 'shot') {
    if (p < 0.035) return
    const back = Math.min(p, style === 'arc' ? 0.29 : 0.23)
    const tail = flight073(from, to, p - back, style === 'arc')
    const mid = flight073(from, to, p - back * 0.5, style === 'arc')
    const dx = pos.x - tail.x,
      dy = pos.y - tail.y
    const len = Math.max(1, Math.hypot(dx, dy))
    const w = scale * Math.min(10, len / 5)
    const x = (w * dy) / len,
      y = (-w * dx) / len
    const cx = 2 * mid.x - (pos.x + tail.x) / 2,
      cy = 2 * mid.y - (pos.y + tail.y) / 2
    plot('path', {
      ...base,
      d: `M${tail.x} ${tail.y}Q${cx + x} ${cy + y} ${pos.x + x} ${pos.y + y}L${pos.x - x} ${pos.y - y}Q${cx - x} ${cy - y} ${tail.x} ${tail.y}Z`,
    })
    if (!cheap && (style === 'shot' || id === 'SC12'))
      plot('path', {
        ...base,
        d: `M${tail.x} ${tail.y}Q${cx} ${cy} ${pos.x} ${pos.y}`,
        stroke: paper,
        fill: 'none',
        'stroke-width': 3 * scale,
      })
    return
  }
  if (style !== 'melee' || p < 0.35) return
  const slash = (girl && id === 'BA01') || id === 'TE15'
  const fade = 1 - clamp(elapsed / 58)
  const sweep = clamp((p - 0.35) / 0.55)
  const size = scale * (0.42 + 0.58 * sweep)
  const tilt = slash
    ? 0
    : id === 'BA01'
      ? 4
      : (Math.atan2(to.y - pos.y, Math.max(32, to.x - pos.x)) * 180) / Math.PI
  const transform = `translate(${pos.x} ${pos.y}) rotate(${tilt}) scale(${size})`
  const d = slash
    ? 'M-85-113Q-14-90 10 11Q-22-39-85-113Z'
    : id === 'BA01'
      ? 'M-119-3L-13-7L24 0L-6 5Z'
      : 'M-104-49Q-27-46 19 4Q-42-29-104-49Z'
  const trail = { ...base, transform, opacity: fade * sweep, 'stroke-width': 2.6 }
  plot('path', { ...trail, d, fill: slash ? coral : paint })
  if (!cheap)
    plot('path', {
      ...trail,
      fill: 'none',
      stroke: paper,
      'stroke-width': 3,
      d: slash ? 'M-64-98Q-27-72-2-17M-47-96L-34-86' : 'M-77-1H12M-88-13H-48M-72 14H-30',
    })
}

const chips: Record<string, string> = {
  EN: 'M-6-8H4L8-4V8H-6ZM4-8V-4H8M-3 1H4M-3 4H2',
  TE: 'M-9 0L-5-8H5L9 0L5 8H-5ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0-3 0',
  SC: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0-7 0M-3-2L-1-4',
  PE: 'M-14 2Q0-8 15 1Q1-1-14 2Z',
  MU: 'M1-10V4C-12-1-12 14-3 9Q3 7 3 4V-5L9-3V-8Z',
  KO: 'M-8-7H6L9-3V8H-8ZM-4-2H4M-4 2H4',
  AR: 'M0-11Q-13 4-5 7Q6 13 7 3Q6-3 0-11Z',
  MA: 'M-9 7L0-9L9 7ZM-3 4H3L0-2Z',
  HI: 'M-9-8H5Q10-8 8-3H6V8H-7V-4Q-12-4-9-8ZM-3-1H3M-3 3H1',
  HO: 'M-8 3Q-8-6 1-8Q10-3 8 4Q0 11-8 3ZM-3 3H3V7H-3Z',
  ET: 'M0 9C-16-2-6-14 0-6C6-14 16-2 0 9Z',
  SO: 'M-8 0A8 8 0 1 0 8 0A8 8 0 1 0-8 0M-3-3H3V3H-3Z',
}

/** One inked contact per damaged target. A block, dodge, status tick or
 * fully disrupted hit never calls this routine. */
export function cardImpact(
  plot: Plot,
  id: string,
  target: string,
  style: Style073,
  material: string,
  pos: Point,
  color: string,
  scale: number,
  age: number,
  impact: Impact,
  cheap: boolean,
  girl: boolean,
) {
  const t = clamp(age / (impact.level === 4 ? 178 : 130))
  if (age < 0 || t >= 1) return
  const flame = id === 'SC13' || id === 'SC01' || id === 'SC02' || id === 'SC11' || id === 'SC_MU'
  const pen = id === 'BA01'
  const hue = flame || id === 'SC12' || (pen && girl) ? coral : pen ? '#74dfcd' : color
  const burst = 1 - (1 - t) ** 3
  const opacity = clamp((1 - t) / 0.55)
  const transform = `translate(${pos.x} ${pos.y}) scale(${scale * impact.size})`
  const base = {
    'data-card-impact': id,
    'data-power': impact.level,
    'data-material': material,
    opacity,
    transform,
    stroke: ink,
    'stroke-width': 2.6,
    fill: hue,
  }
  const s = 0.78 + 0.33 * Math.sin(clamp(t * 3.5) * Math.PI) - 0.29 * t
  const offset = pen && girl ? 39 : style === 'arc' ? -20 : style === 'melee' ? 0 : 14
  plot('path', {
    ...base,
    'data-contact': target,
    transform: transform + ` rotate(${offset}) scale(${s})`,
    d: 'M-69-1L-23-8L-38-31L-9-15L3-46L11-14L42-32L24-7L65 0L19 8L32 35L5 19L-15 42L-14 12L-49 21L-26 5Z',
  })
  plot('path', {
    ...base,
    transform: transform + ` rotate(${offset}) scale(${s})`,
    stroke: 'none',
    fill: paper,
    d: 'M-48-1L-9-5L-18-17L-1-10L3-25L9-6L28-13L14-2L37 1L9 5L14 17L-4 9L-11 22L-9 5Z',
  })
  if (style === 'wave' || style === 'area' || style === 'arc') {
    const r = 19 + burst * 54
    plot('ellipse', {
      ...base,
      rx: r,
      ry: r * (style === 'area' ? 0.39 : 0.83),
      fill: 'none',
      stroke: ink,
      'stroke-width': 5,
      opacity: opacity * (1 - t),
    })
    plot('ellipse', {
      ...base,
      rx: r,
      ry: r * (style === 'area' ? 0.39 : 0.83),
      fill: 'none',
      stroke: hue,
      'stroke-width': 3,
      opacity: opacity * (1 - t),
    })
  }
  if (flame) {
    const rise = 0.45 + 0.61 * burst
    plot('path', {
      ...base,
      transform: transform + ` translate(0 ${15 - 17 * burst}) scale(1 ${rise})`,
      d: 'M-27 8Q-51-20-36-51Q-27-21-18-26Q-26-52 1-86Q-1-67 13-53Q26-37 23-23L38-43Q48-8 25 9Q4 22-27 8Z',
    })
    plot('path', {
      ...base,
      fill: gold,
      stroke: 'none',
      transform: transform + ` translate(0 ${15 - 17 * burst}) scale(1 ${rise})`,
      d: 'M-18 5Q-26-11-19-22L-10-12Q-13-34 0-45Q8-22 16-22L17-11L24-15Q22 17-18 5Z',
    })
  }
  const chip = flame ? 'M0-11Q-10 5 0 9Q10 4 0-11Z' : (chips[material] ?? 'M-11 0L0-4L13 0L0 4Z')
  const angles = cheap || impact.level === 1 ? [24, 158, 217] : [18, 65, 148, 201, 245, 326]
  for (const [i, angle] of angles.entries()) {
    const r = 32 + burst * (i % 2 ? 37 : 56)
    plot('path', {
      ...base,
      d: chip,
      fill: i % 2 ? paper : flame ? gold : hue,
      transform:
        transform +
        ` rotate(${angle}) translate(${r} 0) rotate(${pen ? 0 : t * 160 + i * 48}) scale(${1.1 - 0.6 * t})`,
    })
  }
}
