import type { Strike } from '../core'
import { clamp } from './rig'

const ink = '#182441',
  paper = '#fff6d4'
const palette: Record<string, string> = {
  BA: ink,
  EN: '#58C7FF',
  TE: '#FFB340',
  SC: '#ff832b',
  PE: '#FF674D',
  speaker: '#74f9dc',
  scooter: '#ff9746',
  textbook: paper,
  teacher: '#ff5449',
  pollock: '#ff612f',
  cleat: '#26d9e8',
  tornBook: '#ffdf99',
  broom: '#eeb453',
  comic: '#fe6bda',
  sign: '#ffdb37',
  hornet: '#ffb01b',
  senior: '#32eed0',
  taxi: '#ffd14e',
  hustler: '#6bf6ac',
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
    tags: Attrs = {},
  ) {
    const life = clamp(age / 320)
    if (age < 0 || life === 1) return
    const { x, y } = point(screen)
    const size = Math.max(small ? 15 : 21, (small ? 23 : 36) * scale)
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
      ...tags,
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
      case 'teacher': {
        const tint = material === 'EN' ? '#1b76db' : '#db3131'
        const line = `M0 0 Q${end * 0.37} ${q} ${end} 0`
        stroke(line, ink, q * 0.88)
        stroke(line, tint, q * 0.56)
        stroke(`M${q} ${q * 0.75} Q${end * 0.7} ${q * 1.35} ${end * 0.89} ${q * 0.56}`, color, 3)
        for (let x = q; x < end - q; x += q * 2.7) {
          stroke(`M${x} ${-q * 0.5}l${q * 1.8} ${-q * 0.2}`, tint, 3)
        }
        shape('circle', { ...base, cx: end, cy: 0, r: q * 0.76, fill: color })
        break
      }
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
            fill: i % 2 ? '#ffcc41' : color,
            'fill-opacity': 0.84,
            stroke: i ? '#974323' : ink,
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
      case 'pollock':
      case 'cleat': {
        // Wet studs throw an arc of spray. Sauce falls in heavy, slow beads.
        const wet = material === 'cleat'
        for (let i = 5; i >= 0; i--) {
          const t = progress * (1 - i * 0.14)
          const x = length * t,
            y = q * (wet ? 4 : 2) * Math.sin(t * Math.PI) + (i % 2 ? q * 0.55 : 0)
          const r = q * (i ? 0.56 - i * 0.055 : 1)
          shape('path', {
            ...base,
            d: `M${x - 2.3 * r} ${y} Q${x + r} ${y - 2 * r} ${x + r} ${y} T${x - 2.3 * r} ${y}Z`,
            fill: color,
            'stroke-width': 2,
          })
          shape('circle', {
            ...base,
            cx: x + 0.2 * r,
            cy: y + 0.3 * r,
            r: r * 0.25,
            stroke: 'none',
            fill: paper,
          })
        }
        break
      }
      case 'tornBook': {
        const z = end - q * 3
        stroke(`M0 0 L${z * 0.6} ${q} ${z} 0`, paper, 5)
        shape('path', {
          ...base,
          d: `M${z} 0l${-q} ${q} ${2 * q} ${-0.4 * q} 0 ${q * 0.65} L${end} 0l${-3 * q} ${-q} ${q * 0.5} ${0.7 * q}Z`,
          fill: color,
        })
        break
      }
      case 'broom': {
        for (let i = 0; i < 3; i++) {
          const r = q * (2 - i * 0.45)
          const x = end - i * q * 2
          shape('ellipse', {
            ...base,
            cx: x,
            cy: 0,
            rx: q * 0.6,
            ry: r,
            fill: 'none',
            stroke: color,
            'stroke-width': 4,
          })
          shape('circle', {
            ...base,
            cx: x - q,
            cy: (i % 2 ? 1 : -1) * r,
            r: q * 0.4,
            fill: paper,
            'stroke-width': 1.5,
          })
        }
        break
      }
      case 'comic':
        // Three offset ink wedges and a burst of halftone dots.
        for (const j of [-1, 0, 1]) {
          const y = q * j
          shape('path', {
            ...base,
            d: `M0 ${y * 2} Q${end * 0.4} ${y + q * 3} ${end} ${y} Q${end * 0.36} ${y} 0 ${y * 2}`,
            fill: j === 0 ? color : paper,
            'stroke-width': 2,
          })
          shape('circle', {
            ...base,
            cx: end * 0.65 + j * q,
            cy: y * 2 - q * 2,
            r: q * 0.24,
            fill: color,
            'stroke-width': 1.5,
          })
        }
        break
      case 'sign':
        for (let i = 0; i < 3; i++) {
          const x = end - i * q * 1.45,
            r = q * (2.2 - i * 0.56)
          const arc = `M${x - r * 0.38} ${-r}Q${x + r * 0.38} 0 ${x - r * 0.38} ${r}`
          stroke(arc, ink, q * 0.55)
          stroke(arc, color, q * 0.28)
        }
        break
      case 'hornet':
        stroke(`M0 0 L${end * 0.3} ${-q} ${end * 0.54} ${q} ${end} 0`, color, 3)
        shape('path', {
          ...base,
          d: `M${end} 0l${-q * 3} ${-q} ${q * 0.67} ${q} ${-q * 0.67} ${q}Z`,
          fill: color,
        })
        break
      case 'senior':
        for (const sign of [-1, 1]) {
          const arc = `M0 0 Q${end * 0.4} ${q * 4 * sign} ${end} 0`
          stroke(arc, ink, q * 0.65)
          stroke(arc, color, q * 0.34)
        }
        stroke(`M${end - q * 1.7} ${-q * 1.4} L${end} 0 ${end - q * 1.7} ${q * 1.4}`, paper, q * 0.42)
        break
      case 'taxi':
        // The bumper itself moves to contact. Speed bands peel off behind it.
        for (const j of [-1, 0, 1]) {
          const x = from.x + (3 + Math.abs(j)) * q
          const y = from.y + j * q
          shape('path', {
            ...base,
            transform: '',
            d: `M${x} ${y}l${q * (6 - j)} ${-q * 0.4} ${-q * 3} ${q * 0.8}Z`,
            fill: j ? color : paper,
            'stroke-width': 1.5,
          })
        }
        break
      case 'hustler': {
        const r = q * 1.1
        stroke(`M0 0 H${end}`, paper, q * 0.37)
        shape('circle', { ...base, cx: end, cy: 0, r, fill: ink })
        shape('circle', { ...base, cx: end, cy: 0, r: r * 0.64, stroke: 'none', fill: paper })
        for (const dy of [-0.2, 0.2])
          shape('circle', {
            ...base,
            cx: end,
            cy: r * dy,
            r: r * 0.2,
            stroke: ink,
            'stroke-width': 1.6,
            fill: 'none',
          })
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
  ) {
    if (time < 0 || time > 145) return
    const { x, y } = point(screen)
    const k = reduced ? 0.24 : clamp(time / 145)
    const color = palette[material.slice(0, 2)] ?? palette[material] ?? paper
    const base = {
      'data-contact': target,
      'data-material': material,
      transform: `translate(${x} ${y}) scale(${scale * (heavy && !reduced ? 1.38 : 1)})`,
      opacity: clamp(1 - k * k),
      stroke: ink,
      'stroke-width': 2.5,
      fill: color,
    }
    if (material === 'SC' && !reduced) {
      shape('path', {
        ...base,
        fill: '#f75723',
        stroke: '#822623',
        d: 'M-12 18Q-42 3 -51 -37L-17 -21 -4 -70 14 -22 52 -45Q39 -9 18 17Z',
      })
      shape('path', {
        ...base,
        fill: '#ffdf48',
        stroke: 'none',
        d: 'M-8 8 -30 -23 -9 -10 -2 -44 7 -12 25 -25 8 10Z',
      })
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
      if (material === 'cleat' || material === 'pollock')
        shape('path', { ...part, d: 'M-9 0 Q8 -11 8 0 Q8 11 -9 0Z', fill: j % 2 ? paper : color })
      else if (material === 'hornet' || material === 'tornBook')
        shape('path', { ...part, d: 'M-12 -5 15 0 -12 5 -7 0Z' })
      else if (material === 'hustler' || material === 'broom') shape('circle', { ...part, r: j % 2 ? 5 : 8 })
      else if (material === 'SC') shape('circle', { ...part, r: j % 2 ? 6 : 9, 'fill-opacity': 0.75 })
      else if (material === 'TE') shape('path', { ...part, d: 'M-7 -4 -3 -8 4 -8 8 0 4 8 -4 8 -7 4Z' })
      else if (material === 'EN' || material === 'teacher')
        shape('path', { ...part, d: 'M-9 0Q10 -12 10 0T-9 0Z' })
      else if (material === 'PE') shape('ellipse', { ...part, rx: 15, ry: 2.4 })
      else shape('path', { ...part, d: 'M-6 4 -3 -8 6 -3 2 -2 5 7Z', fill: j % 2 ? paper : color })
    }
  }

  function mark(
    screen: DOMPoint,
    icon: 'shield' | 'dodge' | 'cost' | 'heat' | 'hook' | 'split' | 'clock',
    age: number,
    reduced: boolean,
    tags: Attrs = {},
  ) {
    if (age < 0 || age >= 230) return
    const { x, y } = point(screen)
    const size = scale * (reduced ? 1 : 0.78 + 0.22 * clamp(age / 28))
    const base = {
      transform: `translate(${x} ${y}) scale(${size})`,
      stroke: ink,
      'stroke-width': 3,
      fill: '#429bed',
      opacity: clamp((230 - age) / 80),
      'data-icon': icon,
      ...tags,
    }
    switch (icon) {
      case 'shield':
        shape('path', { ...base, d: 'M0 -44 38 -29Q38 21 0 46Q-38 21-38 -29Z' })
        shape('path', { ...base, fill: '#78ddff', d: 'M0 -35 30 -23Q30 14 0 36Q-30 14-30 -23Z' })
        if (tags['data-effect'] === 'block') {
          shape('path', {
            ...base,
            fill: ink,
            d: 'M-14 -37 -2 -22 -7 -14 14 2 -1 -18 6 -22ZM17 33 9 19 17 10 4 19Z',
          })
          shape('path', { ...base, fill: '#cef8ff', d: 'M28 -2 44 -19 47 -6ZM-28 9 -47 0 -44 12Z' })
        }
        break
      case 'dodge':
        for (const sign of [-1, 1]) {
          shape('path', {
            ...base,
            fill: '#e1ffff',
            d: 'M-8 -8 Q-8 -21 3 -18Q14 -14 8 3H-6ZM-6 9H7L5 16H-6Z',
            transform: `${base.transform} translate(${sign * 10} ${-sign * 7}) rotate(22)`,
          })
        }
        break
      case 'cost':
        shape('path', { ...base, fill: '#ff594c', d: 'M0 -13C-16 -31 -36 -4 0 20C36 -4 16 -31 0 -13Z' })
        shape('path', { ...base, fill: paper, d: 'M-14 11 6 -9 13 -15 9 -6Z' })
        break
      case 'heat':
        shape('path', { ...base, fill: '#ff6838', d: 'M-5 -15Q0 -23 5 -15V4A10 10 0 1 1-5 4Z' })
        shape('path', {
          ...base,
          d: 'M0 7V-11',
          stroke: '#ffe177',
          'stroke-width': 4 * clamp(age / 110),
          fill: 'none',
        })
        break
      case 'hook':
        shape('path', { ...base, d: 'M-10 21Q-28 0-7-7L-8-17 14-4-5 10-6 1Q-18 4-10 21Z', fill: paper })
        break
      case 'split':
        shape('path', {
          ...base,
          d: 'M-16 -16 -4 -4M4 4 16 16M-16 16 -4 4M5 -4 15 -16',
          stroke: '#fc9339',
          'stroke-width': 6,
        })
        break
      case 'clock':
        shape('circle', { ...base, r: 16, fill: paper })
        shape('path', { ...base, d: 'M0 -10V0L7 4', fill: 'none' })
    }
  }

  function rebound(
    from: DOMPoint,
    to: DOMPoint,
    age: number,
    amount: number,
    kind: 'counter' | 'reserve' | 'return',
    reduced: boolean,
  ) {
    if (age > 65) return
    const origin = point(from)
    const target = point(to)
    const t = clamp(1 + age / 105)
    const returning = kind === 'return'
    const lift = scale * (returning ? 96 : 68)
    const cx = returning ? origin.x + lift : (origin.x + target.x) / 2
    const cy = Math.min(origin.y, target.y) - lift
    const x = (1 - t) ** 2 * origin.x + 2 * t * (1 - t) * cx + t * t * target.x
    const y = (1 - t) ** 2 * origin.y + 2 * t * (1 - t) * cy + t * t * target.y
    const tags = { 'data-origin': returning ? 'note' : 'shield', 'data-cause': kind }
    if (!reduced) {
      const path = `M${origin.x} ${origin.y} Q${origin.x + t * (cx - origin.x)} ${origin.y + t * (cy - origin.y)} ${x} ${y}`
      const base = { ...tags, d: path, fill: 'none', opacity: clamp(1 - age / 65) }
      shape('path', { ...base, stroke: ink, 'stroke-width': 10 * scale })
      shape('path', { ...base, stroke: returning ? '#ff734c' : '#5ce5ff', 'stroke-width': 6 * scale })
    }
    const pos = reduced ? from : new DOMPoint(x, y).matrixTransform(matrix.inverse())
    if (age < 0) {
      if (returning)
        label(pos, String(amount), '#ffef97', 0, 8, false, true, { ...tags, 'data-effect': 'note' })
      else mark(pos, kind === 'counter' ? 'hook' : 'clock', 60, reduced, tags)
    }
  }

  function number(screen: DOMPoint, hit: Strike, age: number, reduced: boolean) {
    const pos = new DOMPoint(screen.x, screen.y + (hit.hit - 1) * 42 * scale)
    const tags = {
      'data-source': hit.source,
      'data-target': hit.target,
      'data-hit': hit.hit,
      'data-cause': hit.cause ?? 'direct',
    }
    if (hit.dodged) mark(pos, 'dodge', age, reduced, { ...tags, 'data-effect': 'dodge' })
    else {
      if (hit.blocked > 0) {
        mark(pos, 'shield', age, reduced, { ...tags, 'data-effect': 'block', 'data-contact': hit.target })
        label(pos, String(hit.blocked), '#d5fbff', age, 10, true, true, { ...tags, 'data-effect': 'blocked' })
      }
      if (hit.damage > 0) {
        label(
          pos,
          `−${hit.damage}`,
          '#ff936e',
          age - (hit.blocked ? 26 : 0),
          hit.blocked ? -42 : -24,
          false,
          reduced,
          { ...tags, 'data-effect': 'damage' },
        )
      }
      if (hit.disrupted && !hit.damage && !hit.blocked)
        mark(pos, 'split', age, reduced, { ...tags, 'data-effect': 'disrupted' })
    }
  }
  return { start, finish, trail, splash, label, number, mark, rebound, remove: () => overlay.remove() }
}
