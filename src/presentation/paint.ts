import type { Strike } from '../core'
import { clamp } from './rig'

const ink = '#182441',
  paper = '#fff6d4'
const palette: Record<string, string> = {
  candy: '#ff608f',
  piece: '#ffb738',
  chalk: '#adbbff',
  paper: '#e93743',
  BA: ink,
  BA03: '#ff6740',
  EN: '#58C7FF',
  TE: '#FFB340',
  SC: '#ff832b',
  PE: '#FF674D',
  speaker: '#74f9dc',
  scooter: '#ff9746',
  textbook: paper,
  teacher: '#ff5449',
  science: '#ff9340',
  technology: '#f9bd55',
  pe: '#ff734c',
  stand: '#fed34f',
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
  let cheap = false
  const point = (screen: DOMPoint) => screen.matrixTransform(matrix)
  function start(light = false) {
    cheap = light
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
      'data-surface': 'dark',
      'data-tone':
        shade === '#69E798'
          ? 'dot'
          : shade === '#84BFFF'
            ? 'guard'
            : shade === '#FF8582'
              ? 'hit'
              : shade === '#FF99AC'
                ? 'pay'
                : 'resource',
      'font-size': size,
      'font-family': 'system-ui, sans-serif',
      'font-weight': 1000,
      stroke: '#18263f',
      'stroke-width': small ? 5 : 7,
      'paint-order': 'stroke',
      'text-anchor': 'middle',
      ...tags,
    })
    if (el.textContent !== value) el.textContent = value
  }

  function fusion(kind: string, origin: DOMPoint, to: DOMPoint, progress: number, reduced: boolean) {
    const a = point(origin),
      b = point(to),
      p = reduced ? 1 : clamp(progress)
    const prop = (d: string, fill: string, x = a.x, y = a.y, rotation = 0) => {
      shape('path', {
        'data-fusion': kind,
        transform: `translate(${x} ${y}) scale(${scale}) rotate(${rotation})`,
        fill,
        stroke: ink,
        'stroke-width': 3,
        d,
      })
    }
    const x = a.x + (b.x - a.x) * p,
      y = a.y + (b.y - a.y) * p - 40 * scale * Math.sin(Math.PI * p)
    if (kind === 'roof' || kind === 'restore') {
      const slide = (kind === 'roof' ? p : 1 - p) * 13 * scale
      prop('M0-18 -33 3 -29 10 0-7Z', '#ffbc21', a.x - slide)
      prop('M0-18 33 3 29 10 0-7Z', '#ff7752', a.x + slide)
      if (kind === 'roof' && p < 1) prop('M-14-11H13Q14 10 0 16Q-14 10-14-11Z', '#73ccff', x, y, 270 * p)
    } else if (kind === 'heal' || kind === 'boost') {
      prop('M0-21Q-24 8-7 13Q16 21 12 0Z', kind === 'heal' ? '#ff94c7' : '#ff8054', x, y)
    } else if (kind === 'valve') {
      prop('M-19-8H19L14 14H-14Z', '#88bcee')
      prop('M-22-7H22V-14H-22Z', '#ffd361', a.x, a.y - 18 * scale * (1 - p), -25 * (1 - p))
    } else if (kind === 'spring') {
      const gap = (1 - p) * 16 * scale
      prop('M-14 14L12 8 -12 0 14-6 -13-15', 'none', a.x, a.y + gap)
      prop('M-30-18H30V-7H-30Z', '#8df9bf', a.x, a.y + gap)
      if (p < 1) prop('M-18-10 20 0-18 10Z', '#ffbe21', x, y)
    } else if (kind === 'tube') {
      for (let i = 0; i < 4; i++)
        prop('M-6-10H6V10H-6Z', '#ff98bc', x + (i - 1.5) * 14 * scale, y + Math.sin(i * 2) * 6 * scale)
    } else {
      for (let i = 0; i < 2; i++)
        prop(
          'M-6-12Q2-18 7-8L4 6H-6ZM-6 10H4V16H-6Z',
          '#fffae9',
          a.x + (i ? 1 : -1) * scale * (10 + p * 31),
          a.y + i * 9,
          i ? 31 : -31,
        )
    }
  }
  function trail(
    fromScreen: DOMPoint,
    toScreen: DOMPoint,
    material: string,
    elapsed: number,
    impactTime: number,
    spend = 0,
    id = '',
    second = false,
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
    const color = palette[material] ?? palette[material.slice(0, 2)]
    const q = scale * 14
    const stroke = (d: string, shade: string, width: number) =>
      shape('path', { ...base, d, stroke: shade, 'stroke-width': width, fill: 'none' })
    if (id === 'TE02') {
      const height = (dx < 0 ? -1 : 1) * q * (3 + spend)
      const y = -height * 4 * progress * (1 - progress)
      const d = `M0 0 Q${end / 2} ${-2 * height * progress} ${end} ${y}`
      shape('path', { ...base, d, fill: 'none', stroke: ink, 'stroke-width': 4, 'stroke-dasharray': '6 8' })
      shape('path', {
        ...base,
        d: 'M-10 -14H7L16-2 8 13H-9L-17 0Z',
        fill: '#ffc033',
        transform:
          base.transform +
          ` translate(${end} ${y}) rotate(${progress * 180}) scale(${scale * (1 + 0.25 * spend)})`,
      })
      shape('circle', { ...base, cx: end, cy: y, r: q * 0.55, fill: paper })
      return
    }
    if (id === 'SC02') {
      const h = (1 - progress) * 4 * q
      const flame = {
        ...base,
        transform: `translate(${to.x} ${to.y + h}) scale(${scale} ${scale * (0.2 + progress)})`,
      }
      shape('path', {
        ...flame,
        d: 'M-48 79Q-26 45-39-7L-19 18-6-34 14 5 38-19Q20 32 56 79Z',
        fill: '#f44329',
      })
      shape('path', {
        ...flame,
        d: 'M-24 75Q-18 49-24 28L-8 41 0-4 14 42 23 16 29 75Z',
        fill: '#ffdd59',
        stroke: 'none',
      })
      return
    }
    if (id === 'PE04') {
      const y = second ? 5 : -5
      const mat = {
        ...base,
        transform: `translate(${to.x} ${to.y + 22 * scale + y}) scale(${scale} ${scale * (1 - (second ? 0.38 : 0.65) * progress)})`,
      }
      shape('path', { ...mat, d: 'M-53 8 56 11 52 35-53 33Z', fill: '#1f8bd4' })
      shape('path', {
        ...mat,
        d: second ? 'M-52-5Q0-53 56-7V11Q0-34-53 8Z' : 'M-53-26Q0 17 56-21V11Q0 38-53 8Z',
        fill: '#ff6a53',
      })
      stroke(`M0 0Q${end / 2} ${second ? 50 : -50} ${end} 0`, paper, 5)
      return
    }
    if (id === 'PE01' || id === 'PE05') {
      stroke(`M0 0L${end} 0 L${end * 0.28} ${q}`, paper, 5)
      for (let i = 1; i <= 3 * progress; i++)
        shape('path', {
          ...base,
          d: 'M-6-9H5V4H-6ZM-5 8H5V14H-5Z',
          transform:
            base.transform + ` translate(${(length * i) / 3} ${i % 2 ? q : -q}) rotate(75) scale(${scale})`,
          fill: color,
        })
      return
    }
    if (id === 'SC05') {
      stroke(`M0 0Q${end / 2} ${-4 * q} ${end} 0`, paper, 5)
      shape('circle', { ...base, cx: end, cy: 0, r: q * 1.2, fill: '#52dfa5' })
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          shape('circle', { ...base, cx: end + x * q * 0.31, cy: y * q * 0.31, r: q * 0.12, fill: ink })
      return
    }
    switch (material) {
      case 'candy':
      case 'paper': {
        // The physical nib/wrapper moves to the live target. The short
        // streak follows the moving tip and never crosses the receiver.
        const amount = q * 5 * progress
        const nib = material === 'paper'
        const tail = { ...base, transform: `translate(${from.x} ${from.y}) scale(${scale})` }
        for (const z of [-1, 1]) {
          shape('path', {
            ...tail,
            d: `M4 ${z * 10}Q${amount} ${z * 46} ${amount * 2} ${z * 14}Q${amount} ${z * 23} 4 ${z * 10}`,
            fill: nib ? color : '#ffe57e',
            'stroke-width': 2,
          })
          if (!nib) shape('circle', { ...tail, cx: amount, cy: z * 44, r: 7, fill: color, 'stroke-width': 2 })
        }
        break
      }
      case 'piece': {
        for (let j = 0; j < 8; j++) {
          const f = 1 - j * 0.12
          const x = end * f,
            y = (j % 2 ? -1 : 1) * j * q * 0.33
          shape('circle', {
            ...base,
            cx: x,
            cy: y,
            r: q * f * 0.9,
            fill: j % 2 ? '#4be5c0' : color,
            'stroke-width': 2,
          })
          shape('circle', {
            ...base,
            cx: x + q * f * 0.21,
            cy: y + q * f * 0.3,
            r: q * f * 0.23,
            fill: paper,
            stroke: 'none',
          })
        }
        break
      }
      case 'chalk': {
        const throwStick = id === 'toss'
        const count = cheap ? 5 : 11
        for (let i = 0; i < count; i++) {
          const x = end * (1 - i / count)
          const y = throwStick
            ? q * 3 * Math.sin((x / length) * Math.PI)
            : ((q * Math.cos(i * 5) * x) / Math.max(length, 1)) * 2
          shape('circle', {
            ...base,
            cx: x,
            cy: y,
            r: q * (throwStick ? 0.29 : 0.65 + (i % 3) * 0.18),
            fill: i % 2 ? color : '#fff',
            stroke: '#6679ac',
            'stroke-width': 1.5,
          })
          if (i % 2)
            shape('circle', {
              ...base,
              cx: x + q,
              cy: y + q,
              r: q * 0.22,
              fill: 'white',
              stroke: ink,
              'stroke-width': 1,
            })
        }
        if (throwStick) {
          const stick = {
            ...base,
            transform:
              base.transform +
              ` translate(${end} ${q * 3 * Math.sin(progress * Math.PI)}) scale(${scale}) rotate(${330 * progress})`,
          }
          shape('path', { ...stick, d: 'M-24 -7H24V7H-24Z', fill: '#fff' })
          shape('ellipse', { ...stick, cx: -24, cy: 0, rx: 3.5, ry: 7, fill: color })
        }
        break
      }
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
      case 'technology':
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
      case 'science':
      case 'SC': {
        if (id === 'SC01') {
          for (const sign of [-1, 1]) {
            const y = q * 2 * sign * Math.sin(Math.PI * progress)
            stroke(`M0 0Q${end / 2} ${y * 1.6} ${end} ${y}`, sign === 1 ? '#ff6622' : '#ffdb41', q * 0.64)
            shape('circle', {
              ...base,
              cx: end,
              cy: y,
              r: q * 0.92,
              fill: sign === 1 ? '#ff8a21' : '#ffed7c',
            })
          }
          return
        }
        if (id === 'SC04') {
          for (const sign of [-1, 1])
            for (const k of [0, 0.25]) {
              const x = Math.max(0, end - length * k) * (sign === 1 ? 1 : -0.28)
              stroke(`M${x} ${-2 * q}q${sign * q * 2} ${2 * q} 0 ${4 * q}`, color, q * 0.62)
            }
          return
        }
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
      case 'pe':
      case 'PE': {
        const arc = (dx < 0 ? -1 : 1) * q * (id === 'landWeak' ? 1.1 : 3) * Math.sin(progress * Math.PI)
        stroke(`M0 0 Q${end / 2} ${-arc * 2} ${end} ${-arc}`, paper, q * 0.8)
        for (let i = 0; i < 3; i++)
          stroke(`M${end - q * (3 + i)} ${-arc - q * (i + 1)} L${end} ${-arc}`, color, 3)
        const squash = age > 0 ? clamp(1 - age / 72) : 0
        const rebound = clamp(age / 85) * q * 4
        shape('ellipse', {
          ...base,
          cx: end - rebound,
          cy: -arc - rebound * (dx < 0 ? -0.65 : 0.65),
          rx: q * (1.55 - squash * 0.9),
          ry: q * (1.55 + squash),
          fill: color,
        })
        stroke(
          `M${end - rebound} ${-arc - q - rebound * (dx < 0 ? -0.65 : 0.65)} q${-q} ${q} 0 ${q * 2}`,
          ink,
          2,
        )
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
      case 'textbook': {
        const curl = second ? 3 * q : -3 * q
        shape('path', {
          ...base,
          d: `M0 0Q${end * 0.55} ${curl} ${end} 0Q${end * 0.45} ${curl + q * 2} 0 0Z`,
          fill: paper,
        })
        break
      }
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
    unit = 1,
  ) {
    if (time < 0 || time > 145) return
    const { x, y } = point(screen)
    const k = reduced ? 0.24 : clamp(time / 145)
    const color = palette[material] ?? palette[material.slice(0, 2)] ?? paper
    const base = {
      'data-contact': target,
      'data-material': material,
      transform: `translate(${x} ${y}) scale(${Math.min(scale, unit) * (heavy && !reduced ? 1.04 : 0.86)})`,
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
    const count = cheap ? 3 : heavy ? 12 : 6
    for (let j = 0; j < count; j++) {
      const r = 25 + ((j % 3) + 3) * 13 * k
      const angle = (j * 360) / count + 27
      if (angle > 230 && angle < 312) continue
      const part = {
        ...base,
        transform: `${base.transform} rotate(${angle}) translate(${r} 0)`,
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
    const blocking = tags['data-effect'] === 'block'
    const broken = tags['data-verdict'] === 'partial'
    const empty = tags['data-verdict'] === 'spent'
    const squeeze =
      reduced || !blocking
        ? 1
        : (1 - 0.12 * (1 - clamp((age - 20) / 58))) * (empty ? 1 - 0.93 * clamp((age - 50) / 65) : 1)
    const base = {
      transform: `translate(${x} ${y}) scale(${size * squeeze} ${size})`,
      stroke: ink,
      'stroke-width': 3,
      fill: '#429bed',
      opacity: empty ? clamp((120 - age) / 48) : clamp((230 - age) / 80),
      'data-icon': icon,
      ...tags,
    }
    switch (icon) {
      case 'shield':
        shape('path', { ...base, d: 'M0 -44 38 -29Q38 21 0 46Q-38 21-38 -29Z' })
        shape('path', {
          ...base,
          fill: !reduced && blocking && age < 48 ? '#ecffff' : '#78ddff',
          d: 'M0 -35 30 -23Q30 14 0 36Q-30 14-30 -23Z',
        })
        shape('path', { ...base, d: 'M-24-17 -5-25 M-20 8q4 8 12 14', stroke: 'white', fill: 'none' })
        if (broken) {
          shape('path', {
            ...base,
            fill: ink,
            d: 'M-14 -37 -2 -22 -7 -14 14 2 -1 -18 6 -22ZM17 33 9 19 17 10 4 19Z',
          })
          for (const dir of [-1, 1]) {
            const jump = reduced ? 0 : clamp((age - 12) / 80)
            shape('path', {
              ...base,
              fill: '#cef8ff',
              d: 'M0 2 11-14 21-4 8 6Z',
              transform:
                base.transform +
                ` scale(${dir} 1) translate(${28 + jump * 24} ${dir * (8 + jump * 17)}) rotate(${dir * jump * 68})`,
            })
          }
        }
        break
      case 'dodge':
        shape('path', {
          ...base,
          d: 'M-15 16Q-22-3-1-13L-5-6Q5-19 23-23Q28-7 17 5L6 7 13 10Q3 20-15 16Z',
          fill: '#90ddff',
        })
        shape('path', {
          ...base,
          d: 'M-23 25 15-15M-27-6-37-6M-21-16-27-16',
          stroke: '#eaffff',
          fill: 'none',
          'stroke-width': 4,
        })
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
        shape('path', { ...base, d: 'M-10 21Q-28 0-7-7L-8-17 14-4-5 10-6 1Q-18 4-10 21Z', fill: '#ff8178' })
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
      shape('path', {
        ...base,
        stroke: kind === 'counter' ? '#ff8582' : returning ? '#ff734c' : '#5ce5ff',
        'stroke-width': 6 * scale,
      })
    }
    const pos = reduced ? from : new DOMPoint(x, y).matrixTransform(matrix.inverse())
    if (age < 0) {
      if (returning)
        label(pos, String(amount), '#FFB15B', 0, 8, false, true, { ...tags, 'data-effect': 'note' })
      else mark(pos, kind === 'counter' ? 'hook' : 'clock', 60, reduced, tags)
    }
  }

  // One burst per actual status hit, anchored at the feet of its own
  // target. No projectile or direct attack flash for a burn.
  function scorch(at: DOMPoint, id: string, age: number, reduced: boolean) {
    if (age < 0 || age > 175) return
    const p = point(at)
    const rise = reduced ? 1 : clamp(age / 34)
    const fade = clamp((175 - age) / 73)
    const base = {
      transform: `translate(${p.x} ${p.y}) scale(${scale} ${scale * (0.5 + 0.5 * rise)})`,
      opacity: fade,
      'data-effect': 'burn',
      'data-target': id,
    }
    shape('ellipse', {
      ...base,
      cy: -3,
      cx: 0,
      rx: 43,
      ry: 9,
      fill: '#44e38c',
      stroke: '#144559',
      'stroke-width': 3,
    })
    shape('path', {
      ...base,
      d: 'M-25-6Q-37-20-25-38L-20-25Q-5-39-9-61Q11-48 5-25Q19-31 19-44Q41-18 21-5Q1 7-25-6Z',
      fill: '#69e798',
      stroke: ink,
      'stroke-width': 3.7,
    })
    shape('path', {
      ...base,
      d: 'M-10-6Q-19-15-8-28L-5-18Q5-26 3-34Q24-12 9-6Z',
      fill: '#efffbc',
      stroke: '#10753b',
      'stroke-width': 2,
    })
    if (!reduced)
      for (const sign of [-1, 1]) {
        shape('path', {
          ...base,
          transform: base.transform + ` translate(${sign * (25 + age * 0.09)} ${-12 - age * 0.32})`,
          d: 'M-2 0 1-7 4 0 1 4Z',
          fill: '#87ffaf',
          stroke: ink,
          'stroke-width': 2,
        })
      }
  }
  function pulse(at: DOMPoint, id: string, age: number, reduced: boolean) {
    if (age < 0 || age > 145) return
    const { x, y } = point(at)
    const radius = scale * (reduced ? 25 : 14 + age * 0.15)
    shape('circle', {
      cx: x,
      cy: y,
      r: radius,
      fill: 'none',
      stroke: '#fff387',
      'stroke-width': 3,
      opacity: clamp((145 - age) / 64),
      'data-pulse': id,
    })
    for (const side of [-1, 1]) {
      shape('path', {
        d: 'M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z',
        transform: `translate(${x + radius * side} ${y - 0.4 * radius * side}) scale(${scale})`,
        fill: '#fff3a6',
        stroke: ink,
        'stroke-width': 2,
      })
    }
  }
  function automatic(
    kind: 'scrap' | 'machine' | 'relic',
    from: DOMPoint,
    to: DOMPoint,
    t: number,
    reduced: boolean,
    source?: string,
  ) {
    if (t > 1.32) return
    const a = point(from),
      b = point(to)
    const u = reduced ? 0 : clamp(t)
    const x = a.x + (b.x - a.x) * u,
      y = a.y + (b.y - a.y) * u - (kind === 'scrap' ? 92 : 38) * scale * Math.sin(Math.PI * u)
    const theta = kind === 'scrap' ? u * 300 : (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
    const tags = {
      'data-origin': kind,
      'data-cause': kind,
      'data-supply': source ?? kind,
      opacity: clamp((1.32 - t) * 4),
    }
    const piece = (d: string, fill: string, width = 2.8) => {
      shape('path', {
        ...tags,
        d,
        transform: `translate(${x} ${y}) scale(${scale}) rotate(${theta})`,
        fill,
        stroke: ink,
        'stroke-width': width,
      })
    }
    if (!reduced) {
      const bend = Math.PI * u
      shape('path', {
        ...tags,
        d: `M${a.x} ${a.y}Q${(a.x + x) / 2} ${(a.y + y) / 2 - Math.sin(bend) * 44 * scale} ${x} ${y}`,
        stroke: '#ffefa8',
        'stroke-dasharray': '7 6',
        'stroke-width': 4,
        fill: 'none',
      })
    }
    if (kind === 'scrap') {
      piece('M-15-17H15L17-8 10-3 15 7 12 17H-13L-16 6-10 3-17-7Z', '#fb6656')
      piece('M-15-16H15V-12H-15ZM-13 13H13V17H-13ZM-10 3 11-6 14 2-13 10Z', '#fbf7d5', 2)
    } else if (kind === 'machine') {
      piece('M-28-7H12L28 0 12 7H-28Z', '#ffca32')
      piece('M12-7 28 0 12 7Z', '#fff3c0', 1.8)
      piece('M-26-6H-18V6H-26Z', '#ef5956', 1.8)
    } else if (source === 'R11') {
      piece('M-19-3-7-17 18-8 12 13-8 17Z', '#8beaff')
      piece('M-19-3-7-17 18-8 0 1Z', '#e7ffff', 2)
    } else {
      piece('M-17-16Q-2 0-17 16H-8Q9 0-8-16ZM1-22Q22 0 1 22H10Q32 0 10-22Z', '#ffad33')
    }
  }

  function number(pos: DOMPoint, loss: DOMPoint, hit: Strike, age: number, reduced: boolean) {
    const tags = {
      'data-source': hit.source,
      'data-target': hit.target,
      'data-hit': hit.hit,
      'data-cause': hit.cause ?? 'direct',
    }
    if (hit.dodged) mark(pos, 'dodge', age, reduced, { ...tags, 'data-effect': 'dodge' })
    else {
      if (hit.blocked > 0) {
        mark(pos, 'shield', age, reduced, {
          ...tags,
          'data-effect': 'block',
          'data-contact': hit.target,
          'data-verdict': hit.damage ? 'partial' : hit.blockAfter ? 'full' : 'spent',
        })
        label(pos, String(hit.blocked), '#84BFFF', age, 10, true, true, { ...tags, 'data-effect': 'blocked' })
      }
      if (hit.damage > 0) {
        label(
          loss,
          `−${hit.damage}`,
          hit.cause === 'burn' ? '#69E798' : '#FF8582',
          age - (hit.blocked ? 26 : 0),
          0,
          false,
          reduced,
          {
            ...tags,
            'data-effect': 'damage',
          },
        )
      }
      if (hit.disrupted && !hit.damage && !hit.blocked)
        mark(pos, 'split', age, reduced, { ...tags, 'data-effect': 'disrupted' })
    }
  }
  /** Short secondary motions on the actual gameplay contact surface. */
  function prop(id: string, screen: DOMPoint, t: number, reduced: boolean, steps = 0) {
    const { x, y } = point(screen)
    const n = reduced ? 1 : clamp(1 + t / 105)
    const k = reduced ? 0 : clamp(t / 130)
    const base = {
      transform: `translate(${x} ${y}) scale(${scale})`,
      'data-prop': id,
      stroke: ink,
      'stroke-width': 3,
      fill: '#ffbf31',
    }
    function line(d: string, fill = 'none', offset = '', stroke = ink, width = 3) {
      shape('path', {
        ...base,
        transform: base.transform + ' ' + offset,
        d,
        fill,
        stroke,
        'stroke-width': width,
      })
    }
    function dot(cx: number, cy: number, r: number, fill: string) {
      shape('circle', { ...base, cx, cy, r, fill })
    }
    switch (id) {
      case 'EN01':
        line('M-32 0Q0-34 32 0Q0 34-32 0Z', paper)
        dot(n * 9, 0, 12, '#62dbff')
        dot(n * 9, 0, 5, ink)
        break
      case 'EN02':
        line('M-19-23L0-32 19-23Q19 8 0 23Q-19 8-19-23Z', '#4e8aff', `translate(${-24 + 17 * n} 0)`)
        break
      case 'SC03':
        line('M-32-8H23Q35-8 35 4V15H19V6H-32Z', '#c8e6ec')
        line('M-7-19H4V0H-7Z', '#648ba3')
        line('M-24-26H23V-16H-24Z', '#66f1aa', `rotate(${(1 - n) * 45} 0 -21)`)
        break
      case 'SC06':
      case 'nextBlock':
        line('M-23-30H10L25-15V30H-23Z', paper)
        line('M10-30V-15H25M-12-10H7M-12 0H9')
        dot(13, 16, 17, '#95eeff')
        line('M13 7V17L20 22')
        break
      case 'steam':
        for (const sign of [-1, 0, 1]) {
          line('M0 0Q12-10 0-21T0-44', 'none', `translate(${sign * 17} ${-sign * 8 - 24 * k})`, '#358caa', 8)
          line('M0 0Q12-10 0-21T0-44', 'none', `translate(${sign * 17} ${-sign * 8 - 24 * k})`, '#ccffff', 4)
        }
        break
      case 'SC08':
        line('M-16-22H16V28H-16Z', '#a3e2ff')
        line('M-10-20H10V19H-10Z', '#ff812b')
        line('M-20-31H20V-18H-20Z', '#42d9b5', `translate(0 ${-17 * (1 - n)})`)
        break
      case 'TE01':
        line('M-37-7H37V8H-37Z', '#ffd447')
        dot((1 - n) * 29, 0, 6, '#96fff1')
        break
      case 'TE03':
        for (let i = -2; i < 3; i++)
          line(
            'M-12-39H11L6-17H-7Z',
            i ? '#ffb92e' : '#f46b35',
            `rotate(${35 * i}) translate(0 ${(n - 1) * 33})`,
          )
        break
      case 'TE04':
        line('M-9-15H10V-6H4V12L0 17-5 11V-6H-9Z', '#9cbed5', `rotate(${n * 147})`)
        break
      case 'TE05':
        line('M-21-11H18L28-4 18 4H-6L-10 19H-25Z', '#ffb848')
        dot(28, 5 + n * 7, 6, '#7affed')
        break
      case 'TE07':
        dot(0, 0, 13, '#99d7ed')
        line('M-4-10Q-31-23-14-31T3-11Z M1 8Q25 11 14 29T-5 9Z', '#fff8b7', `rotate(${n * 115})`)
        line('M0 0Q-4-22 17-13L12 7Z', '#9cebff', `translate(${12 + 25 * n} ${-17 * n}) rotate(${n * 40})`)
        break
      case 'TE06':
      case 'chair':
        line('M-20 3h42v6h-42Z', '#50679a')
        line('M0 0q-23-5 0-9t0-8 2-9', 'none', `scale(1 ${0.45 + 0.6 * n})`, ink, 7)
        line('M-16-14V-38H-5V-22H18V-14Z', '#ff9d35', `translate(0 ${6 - 16 * n})`)
        break
      case 'TE08':
      case 'launcher':
        line('M-34 0h68v8h-68Z', '#d9762b')
        line('M-22-2l7-32h7L-16-2ZM5-2l7-32h7L13-2Z', '#ffdb66')
        line(`M-10-34L${-29 + 41 * n}-21 17-33`, 'none', '', '#e14622', 5)
        dot(-29 + 41 * n, -21, 7, '#98b7e5')
        break
      case 'PE07':
        line('M-38 2H35V11H-38Z', '#5493dc')
        dot(20 * n, -9, 19, '#ff7659')
        line('M-13-5Q1-27 11-12T0 0Q-7-5 0-10', 'none', `translate(${20 * n} 0) rotate(${n * 160})`, paper)
        break
      case 'PE08':
        line('M-20 2H20V8H-20Z', ink)
        line('M-15 2Q-14-33 0-26Q16-29 15 2Z', '#ff553d')
        line('M-9-9V-15L-4-19', 'none', '', paper)
        break
      case 'steps':
        for (let i = 0; i < steps; i++)
          line(
            'M-7-15H8V1H-7ZM-6 5H7V12H-6Z',
            paper,
            `translate(${(i - 1) * 25 * (1 - k)} ${i === 1 ? -14 : 0}) rotate(48)`,
          )
        break
      case 'opening': {
        const g = (1.13 - 0.54 * (1 - n)) * (1 - k * 0.36)
        line('M-2-22Q-20-18-22 0Q-21 17-7 21L-2 8-10 3Z', '#ff5c4c', `scale(${g})`)
        line('M9-20Q22-14 22 0Q20 20 0 22L9 1 2-3Z', '#ff5c4c', `scale(${g})`)
        break
      }
    }
  }
  function thread(from: DOMPoint, to: DOMPoint, n: number, color: string) {
    const start = point(from),
      end = point(to)
    const cx = start.x + (end.x - start.x) * n,
      cy = start.y + (end.y - start.y) * n
    shape('path', {
      d: `M${start.x} ${start.y}Q${cx} ${cy - 26 * scale} ${cx} ${cy}`,
      fill: 'none',
      stroke: color,
      'stroke-width': 3,
      'stroke-dasharray': '5 7',
    })
    shape('circle', { cx, cy, r: 7 * scale, fill: color, stroke: ink, 'stroke-width': 2 })
  }
  function transfer(
    from: DOMPoint,
    to: DOMPoint,
    uid: string,
    release: boolean,
    t: number,
    reduced: boolean,
  ) {
    const a = point(from),
      b = point(to)
    const n = reduced ? 1 : t * t * (3 - 2 * t)
    const arc = 4 * n * (1 - n)
    const bow = Math.max(
      0,
      Math.min(stage.clientWidth * 0.24, stage.clientWidth * 0.5 - (a.x + b.x) * 0.5, 220),
    )
    const x = a.x + (b.x - a.x) * n + bow * arc,
      y = a.y + (b.y - a.y) * n - 35 * scale * arc
    const turn = (release ? 24 : -19) * arc
    const attrs = {
      transform: `translate(${x} ${y}) rotate(${turn}) scale(${scale * (0.72 + 0.51 * arc)})`,
      'data-transfer': uid,
      'data-direction': release ? 'release' : 'claim',
      stroke: ink,
      'stroke-width': 3,
    }
    if (!reduced)
      shape('path', {
        d: `M${a.x} ${a.y} Q${a.x + ((b.x - a.x) * 0.5 + 2 * bow) * n} ${a.y + ((b.y - a.y) * 0.5 - 70 * scale) * n} ${x} ${y}`,
        fill: 'none',
        stroke: '#f56455',
        'stroke-width': 3,
        'stroke-dasharray': '4 7',
      })
    shape('path', { ...attrs, d: 'M-20-29H13L21-21V28H-20Z', fill: paper })
    shape('path', { ...attrs, d: 'M-12-9H11M-12 1H6M-12 12H9', fill: 'none', stroke: '#7a82a4' })
    if (!release || n < 0.46) {
      shape('path', { ...attrs, d: 'M-18 22 17-17', stroke: '#e83646', 'stroke-width': 6 })
      const clip = {
        ...attrs,
        transform: attrs.transform + ` translate(0 ${release ? -35 * n : -25 * (1 - n)})`,
      }
      shape('path', { ...clip, d: 'M-5-24C-22-48 22-48 5-24', fill: 'none', 'stroke-width': 4 })
      shape('path', { ...clip, d: 'M-14-29H14L10-16H-10Z', fill: '#f83c53' })
    }
  }

  function dust(screen: DOMPoint, cancel: boolean, age: number, reduced: boolean) {
    if (age < 0 || age > 192) return
    const { x, y } = point(screen)
    const n = reduced ? 0.5 : age / 192
    const base = {
      transform: `translate(${x} ${y}) scale(${scale})`,
      opacity: clamp(2 - 2 * n),
      'data-dust': cancel ? 'cancel' : 'pending',
      stroke: ink,
      'stroke-width': 2,
    }
    for (let i = 0; i < 6; i++) {
      const dx = ((i % 3) - 1) * (cancel ? 10 + 32 * n : 10)
      const dy = (i % 2 ? 4 : -4) - (cancel ? 19 * n : 22 * (1 - n))
      shape('circle', { ...base, cx: dx, cy: dy, r: 4 + (i % 4), fill: i % 2 ? '#c1caf6' : 'white' })
    }
    if (cancel)
      shape('path', { ...base, d: 'M-16 16 16-16', fill: 'none', stroke: '#ea3441', 'stroke-width': 6 })
  }

  function split(
    screen: DOMPoint,
    unit: number,
    pieces: { hp: number; instanceId: string }[],
    age: number,
    reduced: boolean,
  ) {
    if (age < 0) return
    const foot = point(screen)
    const n = reduced ? 1 : clamp(age / 295)
    const arc = Math.sin(Math.PI * n)
    for (const [i, piece] of pieces.entries()) {
      const sign = i === 0 ? -1 : 1
      const x = foot.x + sign * unit * 29 + stage.clientWidth * (i === 0 ? -0.16 : 0.065) * n
      const y = foot.y - unit * (94 - 40 * n + 68 * arc)
      const fade = piece.hp ? 1 : clamp(1.9 - 2.1 * n)
      const attrs = {
        transform: `translate(${x} ${y}) scale(${unit * (0.81 + 0.15 * arc)}) rotate(${sign * (arc * 45 + 8)})`,
        opacity: fade,
        'data-split': piece.instanceId,
        'data-hp': piece.hp,
        stroke: ink,
        'stroke-width': 6,
      }
      shape('path', { ...attrs, d: 'M-15-35-33-68-8-64 1-86 17-42Z', fill: '#ffc431' })
      shape('path', {
        ...attrs,
        d: 'M-54-20Q-55-41-27-45L-11-53 31-43 51-25 57 21Q56 49 30 52L-27 55Q-52 52-55 32Z',
        fill: i ? '#34e8be' : '#ff5479',
      })
      shape('path', { ...attrs, d: 'M-40-27-23-38M-26-37-18-40', stroke: 'white', fill: 'none' })
      shape('path', {
        ...attrs,
        d: piece.hp
          ? 'M-32-14-22-7-32 0M18-14 8-7 18 0M-14 15Q-6 24 3 15'
          : 'M-36-13-21 1M-21-13-36 1M7-13 22 1M22-13 7 1M-14 18Q-6 9 3 18',
        fill: 'none',
      })
      if (!piece.hp) shape('path', { ...attrs, d: 'M-8-47-19-23-4-11-6 3 16 11 9 49', fill: 'none' })
      for (let j = 0; j < 4; j++) {
        const a = (j * 1.57 + 0.2) * sign,
          r = 65 + (j % 2 ? 49 : 21) * n
        shape('circle', {
          ...attrs,
          cx: Math.cos(a) * r,
          cy: Math.sin(a) * r,
          r: 5 + arc * 4,
          fill: j % 2 ? '#ffdd6d' : 'white',
          'stroke-width': 3,
          opacity: fade * (1 - n),
        })
      }
    }
  }
  return {
    start,
    finish,
    fusion,
    pulse,
    automatic,
    scorch,
    transfer,
    dust,
    split,
    trail,
    splash,
    label,
    number,
    mark,
    rebound,
    prop,
    thread,
    remove: () => overlay.remove(),
  }
}
