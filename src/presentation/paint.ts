import { updateSVG } from './v076/stage'
import type { Impact } from './impactFeedback'
import { cardImpact, cardTrail } from './cardStrikes'
import { durations, type Stroke } from './dawn'
import { drawTravel073, path073, type Travel073 } from './travel073'
import visual from '../data06/visual06.json'
import type { Strike } from '../core'
import { clamp } from './rig'
import { drawPreset, type Preset } from './effects'
import { sheet } from '../ui/mintCassette/integration/mint'
import { mintURL } from '../ui/mintCassette/integration/assets'

const ink = '#212e48',
  paper = '#fffef9'
const palette: Record<string, string> = {
  HI: '#CCA78F',
  HO: '#ffb8b1',
  ET: '#b5e4be',
  SO: '#f9cb6c',
  history: '#CCA78F',
  homeEc: '#ffb8b1',
  ethics: '#b5e4be',
  social: '#f9cb6c',
  gradeHead: '#77c2a7',
  lastBell: '#ffe389',
  principal: '#97ece7',
  vice: '#97ece7',
  gradCamera: '#fff8df',
  gradBanner: '#ed927a',
  milk071: '#91e1d1',
  lateSheets: paper,
  candy: '#ff608f',
  piece: '#ffb738',
  chalk: '#adbbff',
  paper: '#e93743',
  BA: ink,
  BA03: '#ff6740',
  EN: '#BDE2F7',
  KO: '#f2cfdf',
  math: visual.subjects.MA.color,
  MA: visual.subjects.MA.color,
  art: '#67d4c1',
  AR: visual.subjects.AR.color,
  korean: '#d53d35',
  MU: '#d7d1f6',
  music: '#d7d1f6',
  TE: '#F7D99B',
  SC: '#A6E1C7',
  PE: '#FFB6A5',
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
  const fixedHud = !!stage.closest('.mint-board')
  let height = 0
  const point = (screen: DOMPoint) => screen.matrixTransform(matrix)
  function start(light = false) {
    cheap = light
    cursor = 0
    matrix = overlay.getScreenCTM()!.inverse()
    height = stage.clientHeight
    scale = Math.max(0.58, Math.min(1, stage.clientWidth / 750, height / 300))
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
    punch = 0,
  ) {
    const life = clamp(age / 320)
    if (age < 0 || life === 1) return
    const { x, y } = point(screen)
    // A single accent on the existing number, with the same centre and edge clamp.
    const impulse = reduced ? 0 : punch * (0.26 + 0.74 * (1 - clamp(age / 113)) ** 2)
    const size = Math.max(small ? 15 : 21, (small ? 23 : 36) * scale) * (1 + impulse)
    const rise = y + offset * scale - (reduced ? 0 : life * 29)
    // Never float a loss value up through a teacher's intent or down into
    // the HP strip. Short landscape fields still leave a shoulder lane.
    const targetY =
      fixedHud && tags['data-effect'] === 'damage'
        ? Math.min(height - 5, Math.max(Math.max(44, height * 0.12) + size, rise))
        : Math.max(size, rise)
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
  // The set square is drawn once in the same time domain as the flight.
  // Its first two sides reach the actual contact; only the last recovery
  // pulls the diagonal up from the original, grounded launch point.
  function ruler(a: Travel073, recover: boolean) {
    const { from, to, elapsed, duration } = a
    if (duration <= 0 || elapsed < -duration || (elapsed > 0 && !recover)) return
    const p = clamp(1 + elapsed / duration)
    const ma = visual.subjects.MA
    const follow = 85 // teacherPose072 holds the attack for this long after impact.
    const end = ma.returnMs - ma.contactMs - 12
    if (elapsed >= end) return
    const up = clamp((elapsed - follow) / (end - follow - 26))
    const x = to.x - from.x
    const y = to.y - from.y
    const knee = clamp(p / 0.63)
    const rise = clamp((p - 0.63) / 0.37)
    const line = `M0 0H${x * knee}` + (rise ? `V${y * rise}` : '') + (up ? `M0 0L${x * up} ${y * up}` : '')
    const attrs = {
      transform: `translate(${from.x} ${from.y})`,
      'data-actor-origin': a.actor,
      'data-material': a.material,
      'data-construction': up ? 'diagonal' : rise ? 'vertical' : 'base',
      ...(elapsed <= 0 ? { 'data-travel': a.style, 'data-flight': a.move, 'data-flight-hit': a.hit } : {}),
      d: line,
      fill: 'none',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
      opacity: clamp((end - elapsed) / 26),
    }
    shape('path', { ...attrs, stroke: ink, 'stroke-width': 4.6 * scale })
    shape('path', { ...attrs, stroke: ma.color, 'stroke-width': 2.1 * scale })
  }
  function travel(input: Travel073, recover = false, unit = scale) {
    const a = {
      ...input,
      from: point(input.from),
      to: point(input.to),
      floor: input.floor && point(input.floor),
    }
    // Older recordings tag both the paper and the remaining examiner as
    // melee. Only the examiner's picture needs a flight from its tool.
    if (a.move === 'grade' && a.style === 'melee') {
      if (a.actor === 'music') a.style = 'wave'
      if (a.actor === 'technology') a.style = 'shot'
    }
    const { style, material, move: id, hit: hitNo, from, to } = a
    const second = hitNo === 2
    const color = palette[material] ?? palette[material.slice(0, 2)] ?? paper
    if (material === 'math') {
      ruler(a, recover)
      return false
    }
    const path = path073(a)
    if (!path) return false
    // The first sweep is attached to the sampled tool tip. Later beats have
    // only the existing wave and wrist recoil, never a second baton or chick.
    if (hitNo === 1 && (material === 'music' || material === 'technology') && path.p < 1) {
      const baton = material === 'music'
      shape('path', {
        'data-release': material,
        transform: `translate(${from.x} ${from.y}) scale(${unit})`,
        d: baton ? 'M0 0Q-36 -97 65 -186Q-14 -104 0 0Z' : 'M0 0Q-9 48 71 79Q8 44 0 0Z',
        fill: baton ? '#C0AEFF' : color,
        stroke: ink,
        'stroke-width': 1.8,
        opacity: 0.82 * (1 - path.p),
      })
    }
    const player = a.actor === 'boy' || a.actor === 'girl'
    if (player) cardTrail(shape, a, path.p, path.pos, color, scale, cheap)
    const size = player ? scale * (style === 'wave' ? 1.2 : style === 'melee' ? 1 : 1.33) : scale
    if (drawTravel073(shape, a, color, size, cheap, path)) return false
    // Keep the distinctive material of each enemy, in a local coordinate
    // system carried by the moving projectile. No beam spans the arena.
    const { p: progress, pos } = path
    const dx = to.x - from.x,
      dy = to.y - from.y
    const angle = style === 'melee' ? 180 : (Math.atan2(dy, dx) * 180) / Math.PI
    const end = Math.min(70 * scale, Math.hypot(dx, dy)) * progress
    const base = {
      transform: `translate(${pos.x} ${pos.y}) rotate(${angle}) translate(${-end} 0)`,
      opacity: 1 - Math.max(0, a.elapsed) / 58,
      'data-travel': style,
      'data-flight': id,
      'data-flight-hit': hitNo,
      'data-actor-origin': a.actor,
      'data-material': material,
      stroke: ink,
      'stroke-width': 3,
    }
    const q = scale * 14
    const stroke = (d: string, shade: string, width: number) =>
      shape('path', { ...base, d, stroke: shade, 'stroke-width': width, fill: 'none' })
    switch (material) {
      case 'milk071': {
        const tip = Math.max(0, end - q * 2.8)
        if (id === 'milkStraw') {
          const d = 'M0 0 L' + tip + ' 0 L' + end + ' ' + -q * 0.65
          stroke(d, ink, 9 * scale)
          stroke(d, '#fff7e6', 5 * scale)
          for (let i = 1; i < 6; i++) {
            const x = (tip * i) / 6
            stroke('M' + x + ' -2 l3 4', '#e36149', 3 * scale)
          }
        } else {
          const lift = (second ? -1 : 1) * q * 2.7
          const arc = 'M0 0 Q' + end * 0.46 + ' ' + lift + ' ' + end + ' 0'
          stroke(arc, ink, 8 * scale)
          stroke(arc, '#91e1d1', 4 * scale)
        }
        break
      }
      case 'ethics':
      case 'gradBanner': {
        const ribbon = material === 'ethics'
        const offset = ribbon ? 1 : 2
        for (let i = 0; i < offset; i++) {
          const y = i * q * 0.8,
            x = Math.max(0, end - q * 8)
          const d =
            'M' +
            x +
            ' ' +
            y +
            'Q' +
            (x + q * 2) +
            ' ' +
            (y - q * 1.6) +
            ' ' +
            (x + end) / 2 +
            ' ' +
            y +
            'T' +
            end +
            ' ' +
            y
          stroke(d, ink, q * 0.55)
          stroke(d, ribbon ? '#b5e4be' : '#ed927a', q * 0.27)
        }
        break
      }
      case 'gradeHead':
      case 'homeEc':
      case 'social':
      case 'history':
      case 'lateSheets': {
        const box = material === 'homeEc',
          roll = material === 'history',
          ledger = material === 'gradeHead',
          balance = material === 'social'
        // The trajectory points left. Keep the weight and attendance mark upright.
        const turn = box ? 0 : balance ? -12 - angle : roll ? -12 : ledger ? 8 - angle : 4
        const transform = base.transform + ` translate(${end} 0) scale(${scale}) rotate(${turn})`
        const line = (d: string, fill: string, width = 2.3) =>
          shape('path', { ...base, d, fill, transform, 'stroke-width': width })
        if (box) {
          line('M-24-3H19L15 14H-18Z', '#ffb8b1')
          const h = -12 * (1 - progress)
          line('M-25 ' + (h - 4) + ' q0-5 6-5 h34q6 0 6 5v5h-46Z', '#c8eed3')
          line('M-2 -8V13', 'none', 5)
        } else if (balance) {
          // The pans stay on the scale. Only the brass weight leaves the hand.
          line('M-4-8a5 5 0 1 1 8 0H9L15 12H-15L-9-8Z', '#f9cb6c')
          line('M-8-3H8L9 0H-9Z', paper, 1.5)
        } else if (ledger) {
          // A stamped attendance mark from the ledger corner. The book is in the sprite.
          line('M-14-14H14V14H-14Z', '#fff4db')
          line('M-8 0L-2 6L11-9', 'none', 5)
          shape('path', {
            ...base,
            d: 'M-8 0L-2 6L11-9',
            transform,
            fill: 'none',
            stroke: '#a33d57',
            'stroke-width': 3,
          })
        } else if (roll) {
          line('M-26-11H18V11H-26Z', '#fff2cf')
          line('M-22-14H-16V14H-22ZM11-14H18V14H11Z', '#e7aa73')
          line('M-10-4H6M-10 4H3', 'none')
        } else line('M-23-14L20 1L-20 13L-14 1L20 1L-8 6L-13 15L-14 1Z', '#fffef9')
        break
      }
      case 'gradCamera': {
        const r = q * (1 + progress)
        const arc = `M${end - r * 0.5} ${-r}q${r} ${r} 0 ${2 * r}`
        stroke(arc, ink, 5 * scale)
        stroke(arc, color, 2.6 * scale)
        break
      }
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
            ? q * 0.42 * Math.sin((x / Math.max(1, end)) * Math.PI)
            : ((q * Math.cos(i * 5) * x) / Math.max(end, 1)) * 2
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
            transform: base.transform + ` translate(${end} 0) scale(${scale}) rotate(${330 * progress})`,
          }
          shape('path', { ...stick, d: 'M-24 -7H24V7H-24Z', fill: '#fff' })
          shape('ellipse', { ...stick, cx: -24, cy: 0, rx: 3.5, ry: 7, fill: color })
        }
        break
      }
      case 'art': {
        const x = Math.max(0, end - 7 * q)
        const brush =
          'M' +
          x +
          ' 0Q' +
          (end - 3 * q) +
          ' ' +
          -q * 1.2 +
          ' ' +
          end +
          ' ' +
          -q * 0.8 +
          'l-' +
          q * 0.4 +
          ' ' +
          q * 0.7 +
          'l' +
          q * 0.32 +
          ' ' +
          q * 0.79 +
          'Q' +
          (end - 2 * q) +
          ' 0 ' +
          x +
          ' 0Z'
        shape('path', { ...base, d: brush, fill: color, 'stroke-width': 1.8 * scale })
        stroke('M' + (end - 3 * q) + ' ' + -q * 0.35 + 'l' + q * 2 + ' ' + -q * 0.13, 'white', 2 * scale)
        break
      }
      case 'korean': {
        const span = q * 2.2 * progress
        // Keep the checking stroke nearly horizontal in screen space.
        shape('path', {
          ...base,
          transform: `translate(${pos.x} ${pos.y})`,
          d:
            'M' +
            -span +
            ' ' +
            q * 0.45 +
            'L' +
            span +
            ' ' +
            -q * 0.16 +
            ' ' +
            -span * 0.58 +
            ' ' +
            q * 0.87 +
            'Z',
          fill: color,
          stroke: paper,
          'stroke-width': 1.25,
        })
        break
      }
      case 'teacher': {
        const x = end - q * 2
        stroke(`M${x} 0h${q * 2}m${-q * 1.8} ${q * 0.5}h${q * 1.4}`, color, 4)
        shape('circle', { ...base, cx: end, cy: 0, r: q * 0.5, fill: color })
        break
      }
      case 'technology': {
        const cog = {
          ...base,
          transform: base.transform + ` translate(${end} 0) scale(${scale}) rotate(${progress * 120})`,
        }
        shape('path', {
          ...cog,
          d: 'M-4-17H4L5-12 10-9 15-11 19-4 14-1V3L18 6 14 13 9 10 4 13 3 18H-4L-5 13 -10 10 -15 12 -19 5 -14 2V-3L-18-6 -14-13 -9-10 -5-12Z',
          fill: color,
        })
        shape('circle', { ...cog, r: 6, fill: paper })
        break
      }
      case 'science': {
        for (let i = 0; i < (cheap ? 2 : 4); i++)
          shape('circle', {
            ...base,
            cx: end - i * q,
            cy: Math.sin(i * 3.7) * q,
            r: q * (1 - i * 0.2),
            fill: i % 2 ? paper : '#a6e1c7',
          })
        break
      }
      case 'pe': {
        const r = q * 1.55
        shape('circle', { ...base, cx: end, cy: 0, r, fill: color })
        stroke(`M${end - r} 0 q${r} ${-r} ${r * 2} 0M${end} ${-r} q${-r} ${r} 0 ${r * 2}`, ink, 2 * scale)
        return true
      }
      case 'pollock':
      case 'cleat': {
        // Wet studs throw an arc of spray. Sauce falls in heavy, slow beads.
        const wet = material === 'cleat'
        for (let i = wet ? 2 : 4; i >= 0; i--) {
          const t = progress * (1 - i * 0.14)
          const x = end * (1 - i * 0.14),
            y = i ? q * (wet ? 2 : 1) * Math.sin(t * Math.PI) + (i % 2 ? q * 0.55 : 0) : 0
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
        stroke(`M${z - q} ${q} L${z} 0`, paper, 3)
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
      case 'hornet':
        stroke(`M${end - q * 3} ${-q} L${end - q * 2} ${q} ${end} 0`, color, 3)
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
        stroke(`M${end - q * 4} ${-q * 2}L${end - q * 2} ${q * 2} ${end} 0`, paper, q * 0.37)
        shape('circle', { ...base, cx: end, cy: 0, r, fill: ink })
        shape('circle', { ...base, cx: end, cy: 0, r: r * 0.64, stroke: 'none', fill: paper })
        if (id === 'cushion')
          stroke(
            'M' + (end - r * 0.31) + ' ' + -r * 0.35 + 'h' + r * 0.62 + 'l' + -r * 0.39 + ' ' + r * 0.75,
            ink,
            r * 0.18,
          )
        else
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
    }
    return false
  }
  function splash(
    screen: DOMPoint,
    material: string,
    target: string,
    time: number,
    heavy: boolean,
    reduced: boolean,
    unit = 1,
    id?: string,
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
    shape('path', {
      ...base,
      d: 'M0 -35 8 -9 31 -23 14 0 39 10 7 9 2 37 -7 11 -30 20 -14 0 -35 -14 -9 -8Z',
      fill: color === ink ? paper : color,
    })
    if (reduced) return
    const count = cheap ? 3 : heavy ? 5 : 4
    for (let j = 0; j < count; j++) {
      const r = 25 + ((j % 3) + 3) * 13 * k
      const angle = (j * 360) / count + 27
      if (angle > 230 && angle < 312) continue
      const part = {
        transform: `${base.transform} rotate(${angle}) translate(${r} 0) scale(.7)`,
        opacity: base.opacity,
        fill: base.fill,
        stroke: ink,
        'stroke-width': 2.5,
      }
      if (id === 'SC05') shape('path', { ...part, d: 'M-7-2L1-6 7 2-2 4Z', fill: j % 2 ? paper : color })
      else if (material === 'cleat' || material === 'pollock')
        shape('path', { ...part, d: 'M-9 0 Q8 -11 8 0 Q8 11 -9 0Z', fill: j % 2 ? paper : color })
      else if (material === 'hornet' || material === 'tornBook')
        shape('path', { ...part, d: 'M-12 -5 15 0 -12 5 -7 0Z' })
      else if (material === 'hustler' || material === 'broom') shape('circle', { ...part, r: j % 2 ? 5 : 8 })
      else if (material === 'music' || material === 'MU')
        shape('path', { ...part, d: 'M-2-9Q11 0-2 9', fill: 'none', stroke: '#7765a8', 'stroke-width': 4 })
      else if (material === 'korean' || material === 'KO')
        shape('path', { ...part, d: 'M-7-8H2L7-3V7H-7ZM2-8V-3H7', fill: j % 2 ? color : paper })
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
    const absorbed = tags['data-verdict'] === 'absorbed'
    const hold = broken || absorbed ? 0 : 16
    const empty = tags['data-verdict'] === 'spent'
    const squeeze =
      reduced || !blocking
        ? 1
        : (1 - 0.12 * (1 - clamp((age - hold) / 58))) * (empty ? 1 - 0.93 * clamp((age - 50) / 65) : 1)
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
        if (blocking && !broken && !absorbed && !reduced && age < 96) {
          const p = clamp((age - hold) / 80)
          shape('ellipse', {
            ...base,
            'data-ring': 'guard',
            rx: 40 + 14 * p,
            ry: 47 + 12 * p,
            stroke: '#8ae6ff',
            'stroke-width': 4 * (1 - p),
            fill: 'none',
          })
        }
        shape('path', { ...base, d: 'M0 -44 38 -29Q38 21 0 46Q-38 21-38 -29Z' })
        shape('path', {
          ...base,
          fill: !reduced && blocking && age < 28 ? '#ecffff' : '#78ddff',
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
        if (!reduced)
          shape('path', {
            ...base,
            d: 'M-41 15Q-6 32 43 13M-26 21Q-2 35 24 24',
            stroke: '#bde2f7',
            fill: 'none',
            'stroke-width': 4,
          })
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

  function number(
    pos: DOMPoint,
    loss: DOMPoint,
    hit: Strike,
    age: number,
    reduced: boolean,
    impact?: Impact,
    immediate = false,
  ) {
    const tags = {
      'data-source': hit.source,
      'data-target': hit.target,
      'data-hit': hit.hit,
      'data-cause': hit.cause ?? 'direct',
    }
    if (hit.dodged) mark(pos, 'dodge', age, reduced, { ...tags, 'data-effect': 'dodge' })
    else {
      if (hit.reduced)
        label(pos, '−' + hit.reduced, '#FFDA7A', age, -26, true, reduced, {
          ...tags,
          'data-effect': 'reduction',
          'data-relic-id': 'R54',
        })
      if (hit.blocked > 0) {
        mark(pos, 'shield', age, reduced, {
          ...tags,
          'data-effect': 'block',
          'data-contact': hit.target,
          'data-verdict': hit.damage
            ? 'partial'
            : hit.reduced
              ? 'absorbed'
              : hit.blockAfter
                ? 'full'
                : 'spent',
        })
        label(pos, String(hit.blocked), '#84BFFF', age, 10, true, true, { ...tags, 'data-effect': 'blocked' })
      }
      if (hit.damage > 0) {
        label(
          loss,
          `−${hit.damage}`,
          hit.cause === 'burn' || hit.cause === 'poison' ? '#69E798' : '#FF8582',
          age - (hit.blocked && !immediate ? 26 : 0),
          0,
          false,
          reduced,
          {
            ...tags,
            'data-effect': 'damage',
          },
          impact?.pop,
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
      case 'volleyball':
        dot(0, 0, 18, paper)
        line('M-18-3Q-5 4 3 1Q10-3 15-10M2 1Q-2-13 11-16M3 1Q12 6 10 15', 'none', '', '#397575', 4)
        break
      case 'notebook':
        line('M-21-19L-3-22L4-19 21-22V19L3 22-4 19-21 22Z', paper)
        line('M-1-19V18M-15-7H-6M-15 2H-6M5-8H15M5 1H15', 'none', '', '#1259b0', 2)
        break
      case 'beaker':
        line('M-10-19H10V-7L20 14Q20 20 15 20H-15Q-20 20-20 14L-10-7Z', paper)
        line('M-12 5Q-5 1 3 5L11 3 16 16H-16Z', '#a6e1c7', '', 'none')
        dot(3, 1 - n * 12, 3, '#a6e1c7')
        break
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

  function preset(name: Preset, from: DOMPoint, to: DOMPoint, t: number, material: string, girl = false) {
    drawPreset(shape, name, point(from), point(to), t, scale, material, cheap, girl)
  }
  function exit(screen: DOMPoint, kind: string, mode: string, age: number, unit: number) {
    if (age < 45 || age > 430 || cheap) return
    const t = clamp((age - 45) / 385)
    const { x, y } = point(screen)
    const attrs = {
      transform: `translate(${x} ${y}) scale(${unit})`,
      opacity: clamp(2 - 2 * t),
      'data-exit': mode,
      stroke: ink,
      'stroke-width': 2,
    }
    if (mode === 'dust' || mode === 'twist' || kind === 'tornBook') {
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257 + t * 1.7
        shape('path', {
          ...attrs,
          d: kind === 'tornBook' ? 'M-11-14H9L11 14H-11Z' : 'M-6-5H6V5H-6Z',
          fill: kind === 'chalk' ? '#a6e1c7' : j % 2 ? paper : palette[kind],
          transform:
            attrs.transform +
            ` translate(${(15 + 67 * t) * Math.cos(a)} ${(18 + 42 * t) * Math.sin(a) - 20 * t}) rotate(${a * 57})`,
        })
      }
    } else if (kind === 'textbook') {
      shape('path', {
        ...attrs,
        d: 'M-9-15H9V17L1 10-9 17Z',
        fill: '#f98c70',
        transform: attrs.transform + ` translate(-24 ${15 + 67 * t}) rotate(${t * 35})`,
      })
    } else if (mode === 'slide') {
      shape('path', { ...attrs, d: 'M-98 45H-26M-63 52H-17', fill: 'none', 'stroke-width': 5 })
    }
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
      // The split is part of the original KO, before React installs e2/e3.
      const { src, dst, size, path } = sheet('piece', piece.hp ? 'idle' : 'hurt')
      const crop = shape('svg', {
        ...attrs,
        x: -dst[2] / 2,
        y: -dst[3] / 2,
        width: dst[2],
        height: dst[3],
        overflow: 'hidden',
        viewBox: src.join(' '),
        preserveAspectRatio: 'none',
      })
      if (!crop.firstChild) {
        const image = document.createElementNS(ns, 'image')
        image.setAttribute('href', mintURL(path))
        image.setAttribute('width', String(size[0]))
        image.setAttribute('height', String(size[1]))
        crop.append(image)
      }
      if (reduced || cheap) continue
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
  function rings(screen: DOMPoint, p: number, reverse: boolean) {
    if (p < 0 || p > 1) return
    const { x, y } = point(screen)
    const r = reverse ? 1 - p : p
    for (let i = 0; i < 2; i++)
      shape('circle', {
        cx: x,
        cy: y,
        r: (12 + (98 - i * 18) * r) * scale,
        stroke: i ? '#FFE8A3' : '#62CCAC',
        'data-resonance': reverse ? 'in' : 'out',
        'stroke-width': 4 * scale,
        fill: 'none',
        opacity: 1 - r,
      })
  }
  function festival(kind: Stroke, screen: DOMPoint, elapsed: number, reduced: boolean) {
    const duration = durations[kind]
    if (elapsed < 0 || elapsed >= duration) return
    const { x, y } = point(screen)
    const p = elapsed / duration
    const size =
      (kind === 'mark06'
        ? 72
        : kind === 'echo06' || kind === 'resonance07'
          ? 146
          : kind === 'poison07'
            ? 88
            : 120) * scale
    const press = kind === 'seal06' && !reduced ? Math.sin(Math.PI * p) * 0.21 : 0
    const width = size * (1 + press * 0.5),
      height = size * (1 - press)
    const sweep = (kind === 'mark06' || kind === 'paint06' || kind === 'chalk06') && !reduced
    const amount = sweep ? clamp(p * 2.15) : 1
    // Draw in the ink as the point moves. The supplied image remains whole
    // and stationary in reduced motion.
    shape('image', {
      href: mintURL('vfx/' + kind + '.svg'),
      'data-vfx': kind,
      x: x - width / 2,
      y: y - height / 2,
      width,
      height,
      preserveAspectRatio: 'none',
      style: 'clip-path:inset(0 ' + (1 - amount) * 100 + '% 0 0);transform-box:fill-box',
      opacity: reduced ? 1 : clamp((1 - p) * 4),
    })
  }
  return {
    start,
    rings,
    festival,
    finish,
    exit,
    preset,
    fusion,
    automatic,
    scorch,
    transfer,
    dust,
    split,
    travel,
    illustration(at: { x: number; y: number }, unit: number, attrs: Attrs, body: string) {
      const p = point(new DOMPoint(at.x, at.y))
      const element = shape('g', {
        ...attrs,
        transform: 'translate(' + p.x + ' ' + p.y + ') scale(' + unit + ')',
      })
      updateSVG(element, body)
    },
    splash,
    // A pair of inked skid marks ties the largest knockbacks to the floor.
    // Its lifetime follows the contact clock, including skips and reduced mode.
    dash08(foot: DOMPoint, t: number, unit: number) {
      const rush = clamp((t - 0.35) / 0.65)
      if (!rush) return
      const { x, y } = point(foot),
        m = Math.sin(Math.PI * rush)
      for (let i = 0; i < 3; i++)
        shape('path', {
          'data-dash08': i,
          d: 'M0 0h' + -unit * m * (49 + 22 * i),
          transform: 'translate(' + (x - 37 * unit) + ' ' + (y - (16 + 22 * i) * unit) + ')',
          stroke: i === 1 ? ink : paper,
          'stroke-width': 2 + i * 0.4,
          opacity: 0.66 * m,
        })
    },
    // Let ink complete a high/low contact. The planted body never follows the victim.
    pen081(nib: DOMPoint, mark: DOMPoint, girl: boolean, phase: number, unit: number) {
      const a = point(nib),
        b = point(mark)
      const fade = 1 - clamp(phase / 0.44)
      const u = unit * fade
      const d = girl
        ? `M${b.x - 61 * unit} ${b.y - 62 * unit} C${b.x + 43 * unit} ${b.y - 33 * unit} ${b.x + 26 * unit} ${a.y - 4 * unit} ${a.x} ${a.y} Q${b.x - 9 * u} ${a.y - 15 * unit} ${b.x - 6 * u} ${b.y} Q${b.x - 6 * u} ${b.y - 31 * unit} ${b.x - 61 * unit} ${b.y - 62 * unit}Z`
        : `M${a.x - 12 * unit} ${a.y} L${a.x} ${a.y - 4 * u} L${b.x + 22 * unit} ${b.y} L${a.x} ${a.y + 4 * u}Z`
      shape('path', {
        'data-pen081': girl ? 'sweep' : 'thrust',
        d,
        fill: girl ? '#ffcc62' : '#88eedc',
        stroke: ink,
        'stroke-width': 1.7 * u,
        opacity: fade,
      })
      if (!girl) {
        for (const side of [-1, 1])
          shape('path', {
            d: `M${a.x - 47 * unit} ${a.y + 11 * side * unit}l${39 * unit} ${-3 * side * unit}`,
            fill: 'none',
            stroke: paper,
            'stroke-width': 2.5 * u,
            opacity: fade,
          })
      }
    },
    punch08(
      contact: DOMPoint,
      foot: DOMPoint,
      t: number,
      level: number,
      count: number,
      final: boolean,
      hit: Strike,
    ) {
      const dir = hit.target === 'student' ? -1 : 1
      // Dust stays at floor level behind the moving foot, unlike the paper
      // stars and chips radiating from the fixed point of contact.
      if (final && hit.hpAfter && t > 0) {
        const origin = point(foot)
        for (let i = 0; i < [0, 1, 3, 5, 7][level]; i++) {
          const u = clamp((t - 0.08 - i * 0.04) / 0.65)
          if (u <= 0 || u >= 1) continue
          const size = scale * (level + 3) * (1 - u * 0.75) * (i % 2 ? 0.72 : 1)
          shape('ellipse', {
            'data-dust08': level,
            cx: origin.x - dir * scale * (5 + i * 4 + u * (20 + i * 5)),
            cy: origin.y - scale * (3 + (6 + (i % 3) * 4) * Math.sin(Math.PI * u)),
            rx: size * 1.3,
            ry: size * 0.85,
            opacity: 0.84 * (1 - u * u),
            fill: '#fff0c7',
            stroke: ink,
            'stroke-width': scale,
          })
        }
      }
      if (final && level >= 3 && hit.hpAfter && t >= 0.73) {
        const { x, y } = point(foot),
          progress = (t - 0.73) / 0.27
        shape('ellipse', {
          'data-landing08': level,
          cx: x,
          cy: y,
          rx: (26 + progress * 36) * scale,
          ry: (5 + progress * 3) * scale,
          fill: 'none',
          stroke: paper,
          'stroke-width': (4 - 3 * progress) * scale,
          opacity: 1 - progress,
        })
      }
      if (t >= 0.92) return
      const { x, y } = point(contact),
        p = t / 0.92
      const weight = (final ? 1 : 0.71) * (0.35 + 0.16 * level)
      const radius = scale * weight * (18 + 93 * (1 - (1 - p) ** 2))
      if (p < 0.46)
        shape('ellipse', {
          'data-contact08': level,
          cx: x,
          cy: y,
          rx: scale * (3 + level * 1.8),
          ry: scale * (4 + level * 2.5),
          fill: '#ffefc5',
          opacity: 1 - p / 0.46,
        })
      if (level === 4 && final)
        for (const sign of [-1, 1])
          shape('path', {
            'data-line08': sign,
            d: 'M-5 -32Q17 0 -5 32M-11 -22Q3 0 -11 22',
            transform:
              'translate(' +
              (x + radius * sign * 0.78) +
              ' ' +
              y +
              ') scale(' +
              sign * scale +
              ' ' +
              scale +
              ')',
            stroke: '#fff2c5',
            fill: 'none',
            'stroke-width': 3,
            opacity: 1 - p,
          })
      for (let i = 0; i < count; i++) {
        const theta = (i * Math.PI * 2) / count + 0.19 * hit.hit,
          rad = radius * (0.93 + Math.sin(23 * i + hit.hit) * 0.21)
        const star = i % 5 === 0
        shape('path', {
          'data-chip08': level,
          transform:
            'translate(' +
            (x + dir * (rad * Math.cos(theta) + scale * 22 * p)) +
            ' ' +
            (y + rad * 0.72 * Math.sin(theta) + scale * (52 * p * p - 30 * p)) +
            ') rotate(' +
            (star ? 0 : dir * ((theta * 180) / Math.PI + (i % 2 ? 98 : -54) * p)) +
            ') scale(' +
            scale * weight * (1 - 0.54 * p) * 1.56 +
            ')',
          opacity: clamp((1 - p) / 0.42),
          d: star
            ? 'M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7Z'
            : i % 2
              ? 'M-6 -1L3 -3L6 1L-5 2Z'
              : 'M-5 -2L6 0L-4 2Z',
          fill: star ? paper : i % 3 === 2 ? '#ff9076' : '#fff0c7',
          stroke: ink,
          'stroke-width': 1.3,
        })
      }
    },
    wake(foot: DOMPoint, age: number, impact: Impact, player: boolean, unit: number) {
      const t = (age - impact.stop) / (132 - impact.stop)
      if (t < 0 || t >= 1) return
      const origin = point(foot)
      const dir = player ? -1 : 1
      const radius = Math.min(scale, unit) * impact.size
      const fade = Math.sin(Math.PI * Math.sqrt(t))
      const attrs = {
        'data-skid': impact.level,
        opacity: fade,
        stroke: ink,
        'stroke-width': 2.3,
        fill: paper,
        transform: `translate(${origin.x} ${origin.y - 3 * radius}) scale(${dir * radius} ${radius}) translate(${-15 - t * 25} 0)`,
      }
      const length = 18 + 35 * fade
      shape('path', {
        ...attrs,
        d: `M-7 0 H${-43 - length} L-55 -6 L${-22 - length} -14 Q-42 -15 -23 -7 L-34 -20 Q-14 -13 -7 0Z`,
      })
      if (!cheap && impact.level === 4) {
        shape('path', {
          ...attrs,
          fill: '#ffda68',
          d: 'M-66-28L-86-41L-60-35ZM-101-8L-123-11L-97-16ZM-47-24L-52-37L-40-28Z',
        })
      }
    },
    strike(
      id: string,
      target: string,
      style: Travel073['style'],
      material: string,
      at: DOMPoint,
      elapsed: number,
      impact: Impact,
      girl: boolean,
    ) {
      cardImpact(
        shape,
        id,
        target,
        style,
        material,
        point(at),
        palette[material] ?? paper,
        scale,
        elapsed,
        impact,
        cheap,
        girl,
      )
    },
    label,
    number,
    mark,
    rebound,
    prop,
    thread,
    remove: () => overlay.remove(),
  }
}
