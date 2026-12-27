// Pure adapter for timeline.Cut. Never advances combat, rolls RNG or owns a timer.
import { actors073, cards073, moves073, type Style073 } from './profiles073.ts'

type Hit = {
  target: string
  hit: number
  blocked: number
  damage: number
  dodged: boolean
  reduced?: number
  hpAfter: number
}
type Cut = {
  id: string
  action: { type: string; source: string; cancelled?: boolean; cause?: string }
  start: number
  impact: number
  firstHit: number
  spacing: number
  heavy: boolean
  hits: readonly Hit[]
  block?: { amount: number }
  shakeAt: number
  // expose lastPart: !later in cutOf. When missing, only an existing eligible shake can fire.
  lastPart?: boolean
}
type Options = {
  shake: boolean
  reduced: boolean
  speed: number
  haptics?: boolean
  compact?: boolean
}
type Response = 'dodge' | 'partial' | 'absorbed' | 'guard' | 'hurt' | 'null'
function read<T>(d: Readonly<Partial<Record<string, T>>>, key: string) {
  return Object.hasOwn(d, key) ? d[key] : undefined
}

// Strike.direct determines damage modifiers, never distance.
export function style073(c: Cut, actor: string): Style073 {
  const a = c.action
  if (a.cancelled) return 'special'
  if (!c.hits.length) return (c.block?.amount ?? 0) > 0 ? 'guard' : 'special'
  if (a.type === 'TRIGGERED') {
    if (a.cause === 'poison' || a.cause === 'burn') return 'status'
    if (a.cause === 'resonance') return 'wave'
    // Match the existing non-actor origin for automatic attacks.
    return 'special'
  }
  const multiTarget = c.hits.some((h) => h.target !== c.hits[0].target)
  if (a.type === 'CARD_PLAYED') {
    const k = read(cards073, c.id)
    if (multiTarget && k !== 'arc' && k !== 'wave') return 'area'
    return k && k !== 'guard' && k !== 'special' ? k : 'shot'
  }
  if (a.type === 'ENEMY_ACTED') {
    const k = read(moves073, c.id)
    return k && k !== 'actor' && k !== 'special' ? k : (read(actors073, actor) ?? 'shot')
  }
  return 'special'
}

function verdict(h: Hit): Response {
  if (h.dodged) return 'dodge'
  if (h.damage > 0) return h.blocked > 0 ? 'partial' : 'hurt'
  if (h.reduced) return 'absorbed'
  if (h.blocked > 0) return 'guard'
  return 'null'
}

export function contacts073(c: Cut, actor: string) {
  const style = style073(c, actor)
  const map = new Map<number, { h: Hit; response: Response }[]>()
  if (!c.action.cancelled) {
    for (const h of c.hits) {
      const at = c.start + c.impact + (h.hit - c.firstHit) * c.spacing
      const batch = map.get(at) ?? []
      batch.push({ h, response: verdict(h) })
      map.set(at, batch)
    }
  }
  const rows = [...map].sort(([a], [b]) => a - b)
  const chain = rows.length > 1 || c.firstHit > 1
  return rows.map(([at, batch], i) => {
    const last = i === rows.length - 1
    const final = last && (c.lastPart ?? Number.isFinite(c.shakeAt))
    const hp = Math.max(0, ...batch.map(({ h }) => h.damage))
    const fatal = batch.some(({ h }) => h.damage > 0 && h.hpAfter === 0)
    const guarded = batch.some(({ response }) => response === 'guard')
    const partial = batch.some(({ response }) => response === 'partial')
    const localOnly = style === 'status' || style === 'special' || c.action.cause === 'resonance'
    const force = c.heavy || hp >= 15 || fatal
    const weight = force ? 1 : hp >= 7 ? 0.72 : 0.46
    // The receiver of a block reacts locally. The clock, HP frame and other actors keep going.
    const hold = localOnly
      ? 0
      : !hp
        ? guarded
          ? 16
          : 0
        : !final
          ? 12
          : force
            ? 56
            : style === 'melee'
              ? 36
              : 24
    const bump = !localOnly && hp > 0 && final && (force || chain || style === 'melee' || hp >= 7)
    const cap = bump ? (force ? 4.5 : chain ? 2.6 : style === 'melee' ? 2.1 : 1.35) : 0
    const amp = cap * (partial && batch.every(({ h }) => !h.damage || h.blocked) ? 0.65 : 1)
    const vibration =
      !final || localOnly ? 0 : hp ? (force ? 24 : chain || style === 'melee' ? 13 : 9) : guarded ? 8 : 0
    const targets = batch.map(({ h, response }) => ({
      target: h.target,
      response,
      // Replaces any extra generic white blink. No second full-body transform.
      inkMs: localOnly || response === 'dodge' || response === 'null' ? 0 : h.damage ? 42 : 28,
      // Existing fatal/retreat clock wins. Guard receives a separate shield pulse.
      hitPauseMs: h.hpAfter && h.damage ? hold : 0,
      recoilScale: !h.damage || !h.hpAfter ? 1 : localOnly ? 0.32 : h.blocked ? 0.5 : weight + 0.25,
    }))
    return {
      style,
      at,
      last,
      final,
      targets,
      hold,
      amp,
      vibration,
      duration: force ? 105 : 78,
      sign: c.action.source === 'student' ? 1 : -1,
    }
  })
}
export type Group073 = ReturnType<typeof contacts073>[number]

// One camera sample per frame. Do not sum with the previous 90ms cosine.
export function shake073(g: Group073, ms: number, options: Options) {
  const t = (ms - g.at) / g.duration
  if (!options.shake || options.reduced || !options.speed || t < 0 || t >= 1 || !g.amp) return 0
  const x = Math.cos(2 * Math.PI * 2.25 * t) * (1 - t) ** 2
  return g.sign * x * g.amp * (options.compact ? 0.5 : 1)
}

// Drive once per monotonically advanced scene render, outside the per-target paint loop.
// On skipped frames, choose only the newest group, never queue stale physical feedback.
export function pulse073(groups: readonly Group073[], previous: number, ms: number, options: Options) {
  if (!options.haptics || options.reduced || !options.speed || previous >= ms) return 0
  const g = groups.findLast((q) => q.at <= ms && q.at > previous)
  if (!g || ms - g.at > 50 * options.speed || !g.vibration) return 0
  return Math.max(6, Math.round(g.vibration / options.speed))
}

// Time-normalised paths. Pass the current hand and the real target anchor in one coordinate space.
export function flight073(
  from: { x: number; y: number },
  to: { x: number; y: number },
  progress: number,
  arc: boolean,
) {
  const t = Math.min(1, Math.max(0, progress))
  const u = arc ? t : t * t * (2 - t)
  const height = arc ? Math.min(80, Math.hypot(to.x - from.x, to.y - from.y) * 0.22) : 0
  return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - 4 * height * t * (1 - t) }
}
