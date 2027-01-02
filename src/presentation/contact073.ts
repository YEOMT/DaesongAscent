// Pure adapter for timeline.Cut. Never advances combat, rolls RNG or owns a timer.
import { impactOf, impact08, tier08 } from './impactFeedback.ts'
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
  timing08?: boolean
  lesson09?: boolean
  actingKind?: string
}
type Options = {
  shake: boolean
  reduced: boolean
  speed: number
  haptics?: boolean
  propsMotion?: boolean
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
    if (c.lesson09) {
      if (['MA18', 'SC02', 'SC12', 'SC13', 'ET13'].includes(c.id)) return 'area'
      if (['EN03', 'EN06', 'EN18', 'KO19', 'MA07', 'MA11', 'MA16'].includes(c.id)) return 'shot'
      if (['BA02', 'PE14'].includes(c.id)) return 'melee'
    }
    const k = read(cards073, c.id)
    if (multiTarget && k !== 'arc' && k !== 'wave') return 'area'
    return k && k !== 'guard' && k !== 'special' ? k : 'shot'
  }
  if (a.type === 'ENEMY_ACTED') {
    // The same move name describes a charging test paper and the teachers' joint exam.
    const kind = actor || c.actingKind || ''
    if (c.timing08 && c.id === 'grade' && kind && kind !== 'paper') return read(actors073, kind) ?? 'shot'
    const k = read(moves073, c.id)
    return k && k !== 'actor' && k !== 'special' ? k : (read(actors073, kind) ?? 'shot')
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

// The engine counts hits per target. Recorder plays a solo, then hits all
// survivors together, including enemies for whom this is their first hit.
export function beat073(c: Pick<Cut, 'id' | 'hits'>, hit: Hit) {
  return c.id === 'MU01' && hit.target !== c.hits[0].target ? 2 : hit.hit
}

export function contacts073(c: Cut, actor: string) {
  const style = style073(c, actor)
  const map = new Map<number, { h: Hit; response: Response }[]>()
  if (!c.action.cancelled) {
    for (const h of c.hits) {
      const at = c.start + c.impact + (beat073(c, h) - c.firstHit) * c.spacing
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
    const peak = batch.reduce((a, b) => (a.h.damage >= b.h.damage ? a : b)).h
    const hp = peak.damage
    const guarded = batch.some(({ response }) => response === 'guard')
    const localOnly = style === 'status' || style === 'special' || c.action.cause === 'resonance'
    // The strongest simultaneous loss controls one camera movement and
    // one physical pulse. Every receiver keeps its own damage level.
    const modern =
      c.timing08 &&
      (!localOnly ||
        ['counter', 'machine', 'scrap', 'relic', 'chair', 'launcher', 'reserve', 'stand', 'return'].includes(
          c.action.cause ?? '',
        ))
    const full = modern ? tier08(hp) : undefined
    // Reserve long hit stops for the finisher. Never mutate the shared tier.
    const realtime =
      full && !final && (chain || c.lastPart === false)
        ? {
            ...full,
            stopMs: Math.min(18, full.stopMs),
            chips: Math.min(7, full.chips),
            shake: Math.min(2.2, full.shake * 0.46),
            zoom: 1 + (full.zoom - 1) * 0.2,
            decayMs: Math.min(76, full.decayMs),
            vibrationMs: [],
          }
        : full
    const strongest = modern ? impact08(hp) : localOnly ? undefined : impactOf(hp)
    const level = strongest?.level ?? 0
    const authoredFinish = c.heavy && c.action.type === 'ENEMY_ACTED' && chain
    const hold = strongest
      ? !final
        ? 12
        : Math.max(strongest.stop, authoredFinish ? 56 : 0)
      : guarded && !localOnly
        ? 16
        : 0
    const amp =
      !final || level < 2
        ? 0
        : level === 4
          ? 7.5
          : level === 3
            ? 4.5
            : chain
              ? 2.6
              : (style === 'melee' ? 2.35 : 1.35) + (hp - 7) * 0.16
    const vibration = final && strongest ? strongest.buzz : 0
    const targets = batch.map(({ h, response }) => {
      const impact = modern ? impact08(h.damage) : localOnly ? undefined : impactOf(h.damage)
      return {
        target: h.target,
        response,
        impact,
        // Quiet the lead-in to a combo. Never generate a flash on a miss.
        inkMs: modern
          ? (impact?.flash ?? 0)
          : impact
            ? final
              ? impact.flash
              : 20
            : response === 'guard'
              ? 28
              : 0,
        hitPauseMs: modern
          ? (impact?.stop ?? 0)
          : h.hpAfter && impact
            ? final
              ? Math.max(impact.stop, authoredFinish ? 56 : 0)
              : 12
            : 0,
        recoilScale: localOnly ? 0.32 : impact ? 0.4 + impact.light * 0.73 : 1,
      }
    })
    return {
      style,
      at,
      last,
      final,
      loss: hp,
      focusTarget: peak.target,
      targets,
      realtime,
      hold: modern ? 0 : hold,
      amp: realtime?.shake ?? amp,
      vibration: realtime?.vibrationMs[0] ?? vibration,
      duration: realtime?.decayMs ?? (level === 4 ? 128 : level === 3 ? 105 : 78),
      sign: c.action.source === 'student' ? 1 : -1,
    }
  })
}
export type Group073 = ReturnType<typeof contacts073>[number]

// A field reaction belongs to the contact, never to an individual target or
// to an accumulated damage total. A guarded final beat cannot inherit a kick.
export function movesRoom(group: Group073, teacher: boolean, options: Options) {
  return (
    !!options.speed &&
    options.propsMotion !== false &&
    !options.reduced &&
    group.final &&
    group.loss > 0 &&
    (teacher || group.loss >= 15) &&
    group.style !== 'status' &&
    (group.style !== 'special' || !!group.realtime)
  )
}

// Hold the initial kick for one paint so that a 60 Hz device does not
// sample the zero crossing as its first frame. Two damped axes share one
// impulse and never accumulate camera travel across a chain.
export function camera073(g: Group073, ms: number, options: Options) {
  const age = ms - g.at
  if (!options.shake || options.reduced || !options.speed || age < 0 || age >= g.duration || !g.amp)
    return { x: 0, y: 0 }
  const t = Math.max(0, age - 14) / (g.duration - 14)
  const force = g.amp * (!g.realtime && options.compact ? 0.5 : 1) * (1 - t) ** 1.65
  const drop = g.style === 'arc' || g.style === 'area'
  return {
    x: g.sign * Math.cos(2 * Math.PI * 1.32 * t) * force,
    y: (drop ? 0.68 : -0.36) * Math.cos(2 * Math.PI * 1.73 * t) * force,
  }
}

export function shake073(g: Group073, ms: number, options: Options) {
  return camera073(g, ms, options).x
}

// Drive once per monotonically advanced scene render, outside the per-target paint loop.
// On skipped frames, choose only the newest group, never queue stale physical feedback.
export function pulse073(groups: readonly Group073[], previous: number, ms: number, options: Options) {
  if (!options.haptics || options.reduced || !options.speed || previous >= ms) return 0
  const g = groups.findLast((q) => q.at <= ms && q.at > previous)
  if (!g || ms - g.at > 50 * options.speed || !g.vibration) return 0
  if (g.realtime) return g.realtime.vibrationMs.length > 1 ? g.realtime.vibrationMs : g.vibration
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
