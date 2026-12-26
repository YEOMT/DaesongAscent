import type { Strike } from '../core'
import { clamp } from './rig'

const ink = '#182441',
  paper = '#fff6d4'
const palette: Record<string, string> = {
  BA: ink,
  EN: '#58C7FF',
  TE: '#FFB340',
  SC: '#65D79B',
  PE: '#FF674D',
  speaker: '#74f9dc',
  scooter: '#ff9746',
  textbook: paper,
}
const ns = 'http://www.w3.org/2000/svg'
type Attrs = Record<string, number | string>

/** Short-lived overlay. Reuse SVG elements from previous frames of the same
 * command. Invert the live CTM so resizing and mirrored art stay aligned. */
export function painter(stage: HTMLElement) {
  const overlay = document.createElementNS(ns, 'svg')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.dataset.effects = ''
  overlay.style.cssText =
    'position:absolute;inset:0;z-index:8;width:100%;height:100%;overflow:visible;pointer-events:none'
  overlay.setAttribute('stroke-linejoin', 'round')
  overlay.setAttribute('stroke-linecap', 'round')
  stage.append(overlay)

  const pool: SVGElement[] = []
  let cursor = 0
  function shape(tag: string, attrs: Attrs) {
    let el = pool[cursor]
    if (el?.tagName !== tag) {
      const next = document.createElementNS(ns, tag)
      if (el) el.replaceWith(next)
      else overlay.append(next)
      el = pool[cursor] = next
    }
    cursor++
    // Slots can be reused for other attacks; clear metadata from old contacts.
    for (const key of el.getAttributeNames()) if (!(key in attrs)) el.removeAttribute(key)
    for (const [key, value] of Object.entries(attrs)) {
      if (el.getAttribute(key) !== String(value)) el.setAttribute(key, String(value))
    }
    return el
  }
  let matrix: DOMMatrix
  let scale = 1
  const point = (screen: DOMPoint) => screen.matrixTransform(matrix)
  function start() {
    cursor = 0
    matrix = overlay.getScreenCTM()!.inverse()
    scale = Math.max(0.58, Math.min(1, stage.clientWidth / 750, stage.clientHeight / 300))
  }
  function finish() {
    while (pool.length > cursor) pool.pop()!.remove()
  }
  function label(
    screen: DOMPoint,
    value: string,
    shade: string,
    age: number,
    offset: number,
    small = false,
    reduced = false,
  ) {
    const life = clamp(age / 320)
    if (age < 0 || life === 1) return
    const { x, y } = point(screen)
    const size = Math.max(small ? 13 : 17, (small ? 19 : 29) * scale)
    const targetY = Math.max(size, y + offset * scale - (reduced ? 0 : life * 29))
    const pad = (value.length / 2 + 0.3) * size
    const el = shape('text', {
      x: Math.max(pad, Math.min(stage.clientWidth - pad, x)),
      y: targetY,
      opacity: clamp((1 - life) * 3),
      fill: shade,
      'font-size': size,
      'font-family': 'system-ui, sans-serif',
      'font-weight': 1000,
      stroke: ink,
      'stroke-width': small ? 4 : 6,
      'paint-order': 'stroke',
      'text-anchor': 'middle',
    })
    if (el.textContent !== value) el.textContent = value
  }

  function trail(
    fromScreen: DOMPoint,
    toScreen: DOMPoint,
    material: string,
    elapsed: number,
    impactTime: number,
    spend = 0,
  ) {
    const age = elapsed - impactTime
    const progress = clamp(1 + age / (impactTime === 190 ? 100 : 50))
    if (!progress || age >= 85) return
    const from = point(fromScreen)
    const to = point(toScreen)
    const dx = to.x - from.x,
      dy = to.y - from.y
    const length = Math.hypot(dx, dy)
    const end = length * progress
    const rotation = (Math.atan2(dy, dx) * 180) / Math.PI
    const base = {
      transform: `translate(${from.x} ${from.y}) rotate(${rotation})`,
      opacity: clamp(1 - age / 85),
      'data-material': material,
      stroke: ink,
      'stroke-width': 3,
    }
    const color = palette[material.slice(0, 2)] ?? palette[material]
    const q = scale * 14
    const stroke = (d: string, shade: string, width: number) =>
      shape('path', { ...base, d, stroke: shade, 'stroke-width': width, fill: 'none' })
    switch (material) {
      case 'EN':
        shape('path', { ...base, d: `M0 ${-q} H${end} v${2 * q} H0Z`, fill: color, 'fill-opacity': 0.78 })
        for (let x = q; x < end - q; x += q * 2.7) {
          const flip = Math.cos((x / end - progress) * Math.PI)
          stroke(`M${x} ${-q * 0.55} l${q * flip} ${q * 0.55} l${-q * flip} ${q * 0.55}`, paper, 4)
        }
        break
      case 'TE': {
        const n = spend + 2
        let d = 'M0 0'
        for (let i = 1; i <= n; i++) {
          const x = (end * i) / n
          const y = i === n ? 0 : (i % 2 ? 1 : -1) * (q + spend * q * 0.5)
          d += ` H${x} V${y}`
        }
        stroke(d, ink, q)
        stroke(d, color, q * 0.66)
        for (let i = 1; i <= n; i++) {
          shape('circle', {
            ...base,
            cx: (end * i) / n,
            cy: i === n ? 0 : (i % 2 ? 1 : -1) * (q + spend * q * 0.5),
            r: q * 0.63,
            fill: color,
          })
        }
        break
      }
      case 'SC': {
        const glass = {
          ...base,
          transform: `${base.transform} translate(${end} 0) scale(${scale}) rotate(55)`,
        }
        shape('path', {
          ...glass,
          d: 'M-7 -27h14v14l14 23q3 8-6 8h-30q-9 0-6-8l14-23Z',
          fill: '#d1ffff',
          'fill-opacity': 0.7,
        })
        for (let i = 7; i >= 0; i--) {
          const t = progress * (1 - i * 0.125)
          shape('circle', {
            ...base,
            cx: length * t,
            cy: q * 1.4 * Math.sin(t * Math.PI * 4),
            r: q * (i ? 0.25 + (i % 3) * 0.25 : 1.3),
            fill: color,
            'fill-opacity': 0.84,
            stroke: i ? '#207358' : ink,
            'stroke-width': 2,
          })
        }
        shape('path', { ...base, d: `M${end - 6} -6 l6 -3`, stroke: 'white', fill: 'none' })
        break
      }
      case 'PE': {
        const arc = q * 3 * Math.sin(progress * Math.PI)
        stroke(`M0 0 Q${end / 2} ${-arc * 2} ${end} ${-arc}`, paper, q * 0.8)
        for (let i = 0; i < 3; i++)
          stroke(`M${end - q * (3 + i)} ${-arc - q * (i + 1)} L${end} ${-arc}`, color, 3)
        const squash = age > 0 ? clamp(1 - age / 72) : 0
        const rebound = clamp(age / 85) * q * 4
        shape('ellipse', {
          ...base,
          cx: end - rebound,
          cy: -arc - rebound * 0.65,
          rx: q * (1.55 - squash * 0.9),
          ry: q * (1.55 + squash),
          fill: color,
        })
        stroke(`M${end - rebound} ${-arc - q - rebound * 0.65} q${-q} ${q} 0 ${q * 2}`, ink, 2)
        break
      }
      case 'speaker':
        for (let i = 0; i < 3; i++) {
          shape('ellipse', {
            ...base,
            cx: end - i * q * 2.5,
            cy: 0,
            rx: q,
            ry: q * (3 - i * 0.5),
            fill: 'none',
            stroke: color,
            'stroke-width': 5,
          })
        }
        break
      case 'scooter':
        stroke(`M0 -8 h-45 m20 12h-28 M0 10 h-55`, color, 4)
        break
      case 'textbook':
        shape('path', { ...base, d: `M0 0 ${end * 0.74} ${-q} ${end} 0 ${end * 0.7} ${q}Z`, fill: paper })
        break
      case 'BA03':
        stroke(`M0 0 Q${end * 0.57} ${-q * 9 * progress} ${end} 0`, ink, 7)
        shape('rect', { ...base, x: end - q, y: -q / 2, width: q * 2, height: q, rx: 4, fill: '#fc623b' })
        break
      default:
        shape('path', { ...base, d: `M0 ${-q * 0.45} L${end} 0 0 ${q * 0.45}Z`, fill: ink })
        stroke(`M0 -2 H${end * 0.8}`, paper, 2)
    }
  }
  function splash(
    screen: DOMPoint,
    material: string,
    target: string,
    time: number,
    heavy: boolean,
    reduced: boolean,
    shield = false,
  ) {
    if (time < 0 || time > 145) return
    const { x, y } = point(screen)
    const k = reduced ? 0.24 : clamp(time / 145)
    const color = shield ? '#90efff' : (palette[material.slice(0, 2)] ?? palette[material] ?? paper)
    const base = {
      'data-contact': target,
      'data-material': material,
      transform: `translate(${x} ${y}) scale(${scale * (heavy && !reduced ? 1.38 : 1)})`,
      opacity: clamp(1 - k * k),
      stroke: ink,
      'stroke-width': 2.5,
      fill: color,
    }
    if (shield) {
      shape('path', { ...base, d: 'M0 -37 31 -24 Q30 20 0 36 Q-30 20 -31 -24Z', stroke: '#164673' })
      shape('path', { ...base, d: 'M0 -22 17 -14 Q17 9 0 22Z', stroke: 'white', fill: 'white' })
      return
    }
    shape('path', {
      ...base,
      d: 'M0 -35 8 -9 31 -23 14 0 39 10 7 9 2 37 -7 11 -30 20 -14 0 -35 -14 -9 -8Z',
      fill: color === ink ? paper : color,
    })
    if (reduced) return
    const count = heavy ? 12 : 6
    for (let j = 0; j < count; j++) {
      const r = 25 + ((j % 3) + 3) * 13 * k
      const part = {
        ...base,
        transform: `${base.transform} rotate(${(j * 360) / count + 27}) translate(${r} 0)`,
      }
      if (material === 'SC') shape('circle', { ...part, r: j % 2 ? 6 : 9, 'fill-opacity': 0.75 })
      else if (material === 'TE') shape('path', { ...part, d: 'M-7 -4 -3 -8 4 -8 8 0 4 8 -4 8 -7 4Z' })
      else if (material === 'EN') shape('path', { ...part, d: 'M-6 -8 5 0 -6 8 3 8 13 0 3 -8Z' })
      else if (material === 'PE') shape('ellipse', { ...part, rx: 15, ry: 2.4 })
      else shape('path', { ...part, d: 'M-6 4 -3 -8 6 -3 2 -2 5 7Z', fill: j % 2 ? paper : color })
    }
  }

  function number(screen: DOMPoint, hit: Strike, age: number, reduced: boolean) {
    const shift = (hit.hit - 1) * 38
    if (hit.dodged) label(screen, '회피', paper, age, -23 + shift, true, reduced)
    else {
      if (hit.blocked > 0) label(screen, `막음 ${hit.blocked}`, '#8de7ff', age, 15 + shift, true, reduced)
      if (hit.damage > 0) label(screen, `−${hit.damage}`, '#ff936e', age, -18 + shift, false, reduced)
      if (hit.disrupted && !hit.damage && !hit.blocked)
        label(screen, '방해', paper, age, -18 + shift, true, reduced)
    }
    const badges = [hit.condition > 1 ? '역전 ×2' : '', hit.multiplier > 1 ? '펌핑 ×2' : ''].filter(Boolean)
    if (badges.length) label(screen, badges.join(' · '), paper, age, -54, true, reduced)
  }
  return { start, finish, trail, splash, label, number, remove: () => overlay.remove() }
}
