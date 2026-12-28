import { flight073 } from './contact073'
import { drawPreset, type Preset } from './effects'
import type { Style073 } from './profiles073'

export interface Travel073 {
  id: string
  move: string
  actor: string
  style: Style073
  from: DOMPoint
  to: DOMPoint
  floor?: DOMPoint
  material: string
  elapsed: number
  duration: number
  hit: number
  spend: number
  girl: boolean
  main?: Preset
}
type Plot = (tag: string, attrs: Record<string, string | number>) => void
const ink = '#212e48',
  paper = '#fffef9'

/** A streak is attached to the moving implement. Projectiles, unlike streaks,
 * have exactly one lifetime and are removed once contact has been made. */
export function path073(a: Travel073) {
  const { duration, elapsed, style, from, to } = a
  if (duration <= 0 || elapsed < -duration || ['status', 'guard', 'special'].includes(style)) return
  const melee = style === 'melee'
  if (elapsed > (melee ? 58 : 0)) return
  const p = Math.min(1, 1 + elapsed / duration)
  const pos = melee ? from : flight073(from, to, p, style === 'arc')
  if (a.actor === 'technology' && a.move === 'drop') {
    // The spanner sends the fitting overhead before it falls vertically.
    const top = { x: to.x, y: Math.min(from.y, to.y - 88) }
    const piece = p <= 0.6 ? flight073(from, top, p / 0.6, true) : flight073(top, to, (p - 0.6) / 0.4, false)
    return { p, pos: piece }
  }
  return { p, pos }
}

export function drawTravel073(
  plot: Plot,
  a: Travel073,
  color: string,
  scale: number,
  cheap: boolean,
  frame = path073(a),
) {
  if (!frame) return true
  const { p, pos } = frame
  const { from, to, main, style, id, material, actor, girl, elapsed } = a
  const player = actor === 'boy' || actor === 'girl'
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
  const at = `translate(${pos.x} ${pos.y}) rotate(${style === 'melee' ? 0 : angle}) scale(${scale})`
  const base = {
    'data-material': material,
    'data-preset': main ?? style,
    'data-travel': style,
    'data-flight': id,
    'data-actor-origin': actor,
    'data-flight-hit': a.hit,
    stroke: ink,
    'stroke-width': 2.5,
    fill: 'none',
    transform: at,
    opacity: 1 - Math.max(0, elapsed) / 58,
  }
  function line(d: string, fill = 'none', stroke = ink, width = 2.5, extra = '') {
    plot('path', { ...base, d, fill, stroke, 'stroke-width': width, transform: at + extra })
  }
  function ring(cx: number, cy: number, rx: number, ry: number, fill = 'none', stroke = ink, width = 2.4) {
    plot('ellipse', { ...base, cx, cy, rx, ry, fill, stroke, 'stroke-width': width })
  }
  if (style === 'wave') {
    const bell = actor === 'lastBell',
      speaker = actor === 'speaker',
      principal = actor === 'principal' || actor === 'vice'
    const hue = bell ? '#ffe389' : principal ? (a.hit === 2 ? '#ed9bae' : '#97ece7') : color
    for (let i = 0; i < (cheap ? 1 : 2); i++) {
      if (i && p < 0.22) continue
      const x = -i * 18
      const r = (8 + p * (principal || bell ? 46 : 32)) * (1 - i * 0.27)
      if (speaker || bell) {
        ring(x - r * 0.42, 0, r * 0.42, r, 'none', hue, speaker ? 5 : 3.2)
      } else {
        const arc = `M${x - r * 0.45} ${-r}q${r * 0.9} ${r} 0 ${r * 2}`
        line(arc, 'none', ink, 7)
        line(arc, 'none', hue, 4.2)
      }
    }
    return true
  }
  if (style === 'area') {
    const r = 6 + p * (a.move === 'landWeak' ? 28 : 54)
    // One ground front for the formation. Upper-body reactions remain per strike.
    const y = a.floor?.y ?? pos.y
    const ground = `translate(${pos.x} ${y}) scale(${scale})`
    const pool = { ...base, transform: ground, cx: 0, cy: 0, rx: r, ry: r * 0.31 }
    plot('ellipse', { ...pool, stroke: ink, 'stroke-width': 5.5 })
    plot('ellipse', { ...pool, stroke: color, 'stroke-width': 3 })
    if (!cheap) {
      const volcanic = id === 'SC02' || id === 'SC13' || actor === 'science'
      const d = volcanic
        ? 'M-24 3L-9-28 0-17 7-31 25 3Z'
        : id === 'MA14'
          ? 'M-22 0L0-31 22 0ZM-6 0L0-9 6 0Z'
          : id === 'HO20'
            ? 'M-21-5Q-23-24-10-15Q-5-35 5-23Q19-25 18-5Z'
            : 'M-32 5l-5-11 14 7M-8 0l4-14-14 8'
      plot('path', {
        ...base,
        d,
        fill: volcanic ? '#ff9265' : color,
        transform: ground + ` scale(${0.2 + 0.8 * p})`,
      })
    }
    if (actor !== 'gradeHead') return true
  }
  // Red Line fires a nib. The paper's other attack (grade) still lunges in person.
  if (actor === 'paper' && id === 'redLine' && style === 'shot') {
    line('M0 0L-15 -7L-31 -4L-26 0L-31 4L-15 7Z', color)
    line('M-16 0H-5', 'none', paper, 2)
    return true
  }
  if (!player) return false
  if (style === 'melee') {
    if (p < 0.45) return true
    if (id === 'BA01') {
      // A short ink flick after contact finishes the thrust on a low target.
      if (!girl && elapsed >= 0 && Math.hypot(to.x - from.x, to.y - from.y) < 110 * scale) {
        const x = (to.x - from.x) / scale,
          y = (to.y - from.y) / scale
        line(`M-5-3 Q${x} -7 ${x} ${y} Q${x * 0.65} 5 -5 3Z`, '#74dfcd', ink, 2)
      }
      const d = girl ? 'M-37-42Q-16-25 0 0Q-22-19-37-42Z' : 'M-40-2L0 0L-40 2'
      line(d, girl ? '#ff8a78' : paper, ink, 1.9)
      if (elapsed >= 0) line('M3-1L18-13M4 3L23 10M7 0L31-2', 'none', ink, 2.8)
    } else if (id === 'PE04' || id === 'PE06') {
      if (elapsed >= 0) {
        ring(-5, 1, 37, 8, '#ffb6a5')
        line('M-34 3H22M-31-8L-36-17M15-9L18-17', 'none', paper, 2.8)
      } else line('M-17-15L-17-44M-24-7L-24-33', 'none', color, 3)
    } else if (id === 'TE15') {
      line('M-25-66Q4-41 2-6Q-4-39-25-66Z', color)
      if (elapsed >= 0) line('M-13 7L-26 20M0 10L2 26M11 6L26 17', 'none', ink, 3)
    } else {
      line(
        id === 'PE05' || id === 'PE15'
          ? 'M-56 23Q-21 18-3 2Q-16 22-56 23Z'
          : 'M-47-22Q-7-15 2 2Q-12-8-47-22Z',
        color,
      )
      if (id === 'BA03' && elapsed >= 0) line('M0-22L-6-4 6-6-3 19', 'none', '#8554bb', 3)
    }
    return true
  }
  if (!cheap && p > 0.18 && style === 'arc' && id !== 'SC12') {
    const prev = flight073(from, to, p - 0.15, true)
    plot('path', {
      ...base,
      transform: '',
      d: `M${prev.x} ${prev.y}L${pos.x} ${pos.y}`,
      stroke: color,
      'stroke-width': 3.2,
    })
  }
  switch (id) {
    case 'SC12': {
      // Match the orange cap printed on the card; the rim turns with the throw.
      const roll = ' rotate(' + (p * 310 - 22) + ')'
      line('M-20-3Q-21-13 0-13T20-3V4Q18 15 0 15T-20 4Z', '#de503a', ink, 2.4, roll)
      line('M-20-3C-20-17 20-17 20-3S-20 11-20-3Z', '#ff8262', ink, 2.2, roll)
      line('M-14-4Q-9-11 7-8L13-4M-9 8V12M-3 9V13M4 9V13M11 7V11', 'none', paper, 2.2, roll)
      break
    }
    case 'SC05':
      if (!cheap && p > 0.2) line('M-16 0H-32M-17 6H-26', 'none', ink, 2)
      ring(0, 0, 12, 12, '#a6e1c7')
      ring(0, 0, 8.7, 8.7, paper, '#397575', 1.45)
      for (const x of [-3, 3]) for (const y of [-3, 3]) ring(x, y, 1.5, 1.5, ink, ink, 1)
      break
    case 'AR04':
      line('M-21-6H15L28 0 15 6H-21Z', '#f98c70')
      line('M-14-6H9V6H-14ZM15-6V6', color)
      break
    case 'TE02': {
      const parts = a.spend
      const gear = (d: string, fill: string) =>
        plot('path', { ...base, transform: at + ' rotate(' + p * 280 + ')', d, fill, 'data-spent': parts })
      if (parts === 0) gear('M-13 5L-10-8 4-11 13-2 11 6 3 11-8 11Z', '#e1ddcf')
      else {
        if (parts >= 2) gear('M-21-6H-10V-16H-4V-21H5V-16H10V-6H21V6H10V16H5V21H-4V16H-10V6H-21Z', '#f79861')
        gear('M-10-14H8L17 0 8 14H-10L-18 0Z', color)
        ring(0, 0, 6, 6, paper)
      }
      break
    }
    case 'TE14':
      line('M-13-15H13V16H-13Z', '#8bcbb9', ink, 2.5, ` rotate(${p * 280})`)
      line('M-14-14H14M-14 14H14M-13 4L13-4', paper, paper, 3, ` rotate(${p * 280})`)
      break
    case 'PE18':
      ring(0, 0, 23, 7, color)
      ring(0, 0, 15, 3, paper)
      break
    default:
      drawPreset(
        (tag, attrs) => plot(tag, { ...base, ...attrs }),
        main ?? 'page',
        from,
        to,
        p,
        scale,
        material,
        cheap,
        girl,
        pos,
      )
  }
  return true
}
