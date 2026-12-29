import fx from '../ui/mintCassette/integration/effects.json'
import { cardKey, type Hero } from '../ui/mintCassette/integration/mint'
import type { Cut } from './timeline'
import { clamp } from './rig'

export type Preset = keyof typeof fx.presets | 'manuscript' | 'reel' | 'ruler' | 'brush'
const studio: Record<string, Preset> = {
  HI: 'read',
  HO: 'brace',
  ET: 'release',
  SO: 'gear',
  MA: 'ruler',
  AR: 'brush',
  KO: 'manuscript',
  MU: 'reel',
  EN: 'read',
  PE: 'ball',
  SC: 'steam',
  TE: 'gear',
}
export function presets(cut: Cut, skin: Hero, legacy: boolean): Preset[] {
  const { action, id } = cut
  if (action.type === 'TRIGGERED') {
    if (action.cause === 'poison' || action.cause === 'resonance') return []
    if (action.cardId?.includes('MU')) return ['reel']
    if (action.cardId === 'TE_PE') return ['land']
    if (action.cause === 'counter') return [action.cardId === 'EN20' ? 'pause' : 'release']
    return []
  }
  if (action.type !== 'CARD_PLAYED') return []
  // An old attack ID may now be a condition, a device or pure defense.
  // Avoid replaying the retired impact preset before a future trigger.
  if (cut.lesson09 && !id.includes('_') && !cut.hits.length) {
    if (cut.block?.amount || id === 'EN04' || id === 'EN08') return ['shield']
    return [studio[id.slice(0, 2)] ?? 'neutral']
  }
  if (
    cut.stroke?.endsWith('07') ||
    id.includes('KO') ||
    id.includes('MU') ||
    id.includes('AR') ||
    id.includes('MA')
  )
    return id.split('_').map((subject) => studio[subject.slice(0, 2)])
  if (id === 'TE_PE') return ['brace']
  if (id === 'EN_PE' && action.mode === 'evade') return ['dash']
  if (id === 'TE05' && !cut.processed) return ['gear']
  if (cut.scrap) return ['scrap']
  if (id === 'TE14' || id === 'TE20') return ['impact']
  if (id === 'EN06' && action.mode === 'keep') return ['shield']
  if (id === 'EN07' || id === 'EN08') return [id === 'EN07' ? 'shield' : 'ink']
  if (id === 'TE08') return ['brace']
  const key = cardKey(id, skin, legacy) as keyof typeof fx.byArtKey
  return (fx.byArtKey[key] ?? []).filter((name) => name !== 'scrap' || cut.scrap) as Preset[]
}

type Attributes = Record<string, string | number>
type Plot = (tag: string, attrs: Attributes) => void
const ink = '#212e48',
  paper = '#fffef9',
  mint = '#a6e1c7',
  gold = '#f7d99b',
  coral = '#f98c70',
  blue = '#bde2f7'
const hex = 'M-10-14H8L17 0 8 14H-10L-18 0Z'
const ball = 'M-16-5Q-9 1 1 1T15 6M-2-16Q5-3 0 2T-3 16'
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Tiny shapes in local coordinates, never a beam joining the two centres.
 * Each marks an actual action; a follow-up has its own cut and clock. */
export function drawPreset(
  plot: Plot,
  name: Preset,
  from: DOMPoint,
  to: DOMPoint,
  progress: number,
  scale: number,
  material: string,
  cheap: boolean,
  girl: boolean,
  flight?: { x: number; y: number },
) {
  if (progress < 0 || progress > 1.62) return
  const p = clamp(progress),
    after = clamp((progress - 1) / 0.62)
  const dx = to.x - from.x,
    dy = to.y - from.y
  const dir = dx < 0 ? -1 : 1
  const q = Math.sin(Math.PI * p)
  const floor = name === 'land' || name === 'kick' || name === 'roll' || name === 'dash'
  const throwArc = name === 'launch' || name === 'chip' || name === 'ball' || name === 'disk'
  const angle = name === 'ink' && material === 'BA' ? 0 : floor ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI
  const x = flight?.x ?? lerp(from.x, to.x, p)
  let y = flight?.y ?? lerp(from.y, to.y, p)
  if (throwArc && !flight)
    y -= scale * (name === 'ball' ? Math.abs(Math.sin(p * Math.PI * 1.85)) * (1 - p) * 92 : q * 48)
  const base = {
    transform: `translate(${x} ${y}) scale(${scale}) rotate(${angle})`,
    opacity: (1 - after) * Math.min(1, p * 6),
    'data-material': material,
    'data-preset': name,
    fill: 'none',
    stroke: ink,
    'stroke-width': 2.6,
  }
  const path = (d: string, fill = 'none', stroke = ink, width = 2.6, extra = '') =>
    plot('path', { ...base, d, fill, stroke, 'stroke-width': width, transform: base.transform + extra })
  const lines = (d: string, tint: string, width = 3) => {
    path(d, 'none', ink, width + 2.8)
    path(d, 'none', tint, width)
  }
  const ring = (cx: number, cy: number, rx: number, ry = rx, fill = 'none', stroke = ink, turn = 0) =>
    plot('ellipse', {
      ...base,
      cx,
      cy,
      rx,
      ry,
      fill,
      stroke,
      transform: base.transform + ' rotate(' + turn + ')',
    })
  const bolt = (x: number, y: number, rot: number) =>
    path(hex, gold, ink, 2.6, ` translate(${x} ${y}) rotate(${rot}) scale(.48)`)
  switch (name) {
    case 'ruler':
      path('M-24-19L22 17H-24ZM-14-2L-2 8H-14Z', '#F8E9A8')
      path('M-18 17V11M-12 17V13M-6 17V13M0 17V11M6 17V13')
      lines('M-29 23H' + (51 * p - 29), paper, 3)
      break
    case 'brush':
      path('M-32-4H8V4H-32Q-39 0-32-4Z', '#ffd1ae')
      path('M2-9H12L22-10Q29-6 29 8L22 7L19 10L2 9Z', mint)
      path('M2-9H11V9H2Z', paper)
      path('M-23 9Q-4 17 24 11Q5 25-23 9Z', coral)
      break
    case 'manuscript':
      path('M-22-19H12L23-9V20H-22Z', '#f2cfdf')
      path('M12-19V-9H23', paper, ink, 1.9)
      path('M-14-5H15V10H-14ZM-14 3H15M-4-5V10M6-5V10', 'none', '#9a516a', 1.5)
      lines('M-18 14l' + 36 * p + ' -3', '#d53d35', 2)
      break
    case 'reel':
      path('M-25-13Q-25-19-19-19H17Q24-19 24-13V14Q24 19 19 19H-19Q-25 19-25 14Z', '#d7d1f6')
      path('M-13 18L-10 11H10L13 18', paper, ink, 1.8)
      for (const x of [-11, 11]) {
        ring(x, -3, 8.2, 8.2, paper)
        path('M-5 0H5M0-5V5', 'none', ink, 2.4, ' translate(' + x + ' -3) rotate(' + p * 240 + ')')
      }
      lines('M28-10Q36-1 28 8', '#d7d1f6', 2)
      break
    case 'ink':
      if (girl && material === 'BA') path('M-61-82Q-15-50 22 29Q-19-27-61-82Z', coral, ink, 1.8)
      else lines('M-41 1L0 0', paper, 2)
      ring(0, 0, 4, 4, ink)
      break
    case 'case':
      // The actual pencil case is attached to the wrist, never duplicated.
      path('M-49-31Q-10-24 4-3Q-18-18-49-31Z', coral)
      if (p === 1) lines('M0-22L-6-4 6-6-3 19', '#cca9ff', 3)
      break
    case 'shield':
      path('M0-27L24-16Q23 12 0 29Q-23 12-24-16Z', blue)
      path('M0-19L16-11Q16 10 0 20Q-16 10-16-11Z', paper, '#1259b0')
      break
    case 'read':
      path('M-24-19H20L27-12V17H-24Z', paper)
      path('M-16-9h6m4 0h16M-16-3h25', 'none', ink, 2)
      lines(`M-18 5h${39 * p}M-12 11h${28 * p}`, blue, 2.2)
      break
    case 'release':
      path(`M-23 ${-24 + 20 * p}L10 0-23 ${24 - 20 * p} -5 0Z`, blue)
      lines('M-46-4H-22M-35 3H-19', blue, 2)
      break
    case 'thread':
      plot('path', { ...base, d: 'M-28 0H26', 'stroke-dasharray': '3 5' })
      ring(-28, 0, 6, 6, blue)
      ring(26, 0, 6, 6, paper)
      break
    case 'wave':
      lines('M-26 0h6l4-13 7 26 4-13h4M5 0h3l4-9 7 18 4-9h4', blue)
      break
    case 'pause':
      lines('M-16-8l10 16M-3-8L7 8', blue, 5)
      break
    case 'page':
    case 'neutral':
      path('M-17-19H5L18-6V19H-17Z', paper)
      path('M5-19V-6H18Z', name === 'page' ? blue : mint)
      path('M-11 2H10M-11 9H4')
      break
    case 'flame':
      path('M-16 19Q-32 9-21-20L-11-3 0-32 11-3 23-23Q32 8 15 19Z', coral)
      path('M-10 14L0-9 10 14Z', gold, 'none')
      break
    case 'burst':
      ring(0, 0, 11 + 24 * p, 11 + 24 * p, 'none', '#397575')
      path('M-8-20H8V-9L21 15Q23 22 16 22H-16Q-23 22-21 15L-8-9Z', paper)
      path('M-12 4Q-5-2 3 4L10 2 17 17H-17Z', mint, 'none')
      for (let j = 0; j < 3; j++) ring(-7 + j * 6, 10 - j * 6 - p * 6, 2.7, 2.7, paper, '#147237')
      break
    case 'cool':
      for (let j = -1; j <= 1; j++) {
        path(
          'M-7 0H7M-3-6L3 6M-3 6L3-6',
          'none',
          '#24778c',
          3,
          ` translate(${j * 20} ${p * 22 + Math.abs(j) * 11 - 16})`,
        )
      }
      path('M0-24V-10M-21-18V-3M19-18V-7', 'none', '#65def3')
      break
    case 'chip':
      lines('M-38-4H-15M-31 5H-15', mint, 2)
      ring(0, 0, 14, 14, mint)
      path('M-9 0H9M0-9V9', 'none', ink, 3, ` rotate(${p * 180})`)
      break
    case 'impact':
      path('M-7-23Q15-25 15 0T-7 23L-3 8 -15 0-3-6Z', material === 'SC' ? mint : gold)
      for (let i = -1; i <= 1; i++)
        path('M-4-4H4V4H-4Z', paper, ink, 2, ` translate(${18 + 7 * after} ${i * 16}) rotate(26)`)
      break
    case 'gust':
      path('M-35-16Q17-24 25 3Q3-12-35-16M-31 4Q9 14 18 6Q9 24-31 4', mint, '#397575', 1.5)
      break
    case 'rotor':
      lines('M-26 0C-15-30-8 3-18 6S-12-28 0-6-12 10-4-6 16-16 12-2 21-17 27 0', mint)
      break
    case 'steam':
      for (const d of [-1, 1]) ring(d * 9, -p * 20 + d * 6, 10 + p * 4, 12 + p * 5, paper, '#397575')
      break
    case 'brace':
      path('M12-18H-18V18H12V8H-7V-8H12Z', gold)
      bolt(6, 13, p * 60)
      break
    case 'launch':
      path('M-38-3Q-27-10-10-6M-30 5Q-19 2-13 3', 'none', ink, 3)
      path(hex, gold, ink, 3, ` rotate(${p * 165})`)
      ring(0, 0, 6, 6, paper)
      break
    case 'gear':
      for (let i = 0; i < 6; i++) path('M-5-11V-20H5V-11Z', gold, ink, 2, ` rotate(${60 * (p + i)})`)
      ring(0, 0, 14, 14, gold)
      ring(0, 0, 5, 5, paper)
      break
    case 'glue':
      lines(`M-31 0Q-15 ${21 * q} -4 1 M2 0Q9 ${q * 18} 17 0`, gold, 4)
      ring(17, 0, 6, 6, paper)
      break
    case 'scrap':
      for (let i = -1; i <= 1; i++) bolt(i * 16, Math.abs(i) * 8 - q * 11, p * 150 + i * 24)
      break
    case 'dash':
      lines('M-40 5H21M-25 11H31', coral, 3)
      path('M-12-7Q-22-14-16-20T-3-11L0-6Z M-9-4L0-7 1-1-6 2Z', ink)
      break
    case 'pulse':
      ring(0, 0, 8 + p * 29, 5 + p * 15, 'none', coral, -26)
      ring(0, 0, 8 + p * 23, 5 + p * 11, 'none', ink, -26)
      break
    case 'ball':
      if (!cheap) lines('M-45-8Q-34 0-22-6M-39 3Q-31 10-24 7', coral, 2)
      ring(0, 0, 16, 16, coral)
      path(ball, 'none', ink, 2, ` rotate(${dir * p * 138})`)
      break
    case 'land':
      ring(0, 0, 32 + 9 * q, 15 - 8 * q, coral)
      path('M-24-4Q0 3 24-4', 'none', paper)
      break
    case 'kick':
      path('M-20 14Q-11-26 30-29Q4-18-4 15Z', coral)
      path('M-4-21L7-30M-12-21L-6-29')
      break
    case 'roll':
      lines('M-25-20A24 24 0 0 0 23-20', coral)
      ring(-26, 6, 6, 4, paper)
      ring(-34, -1, 4, 3, paper)
      break
    case 'rope':
      ring(0, 0, 26, 7 + q * 27, 'none', coral, (p - 0.5) * 160)
      ring(-19, 10, 4, 4, paper)
      ring(19, 10, 4, 4, paper)
      break
    case 'whistle':
      lines('M-18-9L14-19M-18-3H18M-18 4L13 15', coral)
      break
    case 'disk':
      ring(0, 0, 22, 6, coral, ink, 18 - 36 * p)
      ring(0, 0, 13, 3, paper, ink, 18 - 36 * p)
      break
  }
}
