import type { CombatEvent, CombatState } from '../core'
import { isVisitorId } from '../content/visitors'
import { painter } from './paint'
import { EXIT, rig, type Rig } from './rig'

export interface MotionOptions {
  speed: 0 | 1 | 2
  shake: boolean
  reduced: boolean
}
type Action = Extract<CombatEvent, { type: 'CARD_PLAYED' | 'ENEMY_ACTED' | 'TRIGGERED' }>
type Hit = Extract<CombatEvent, { type: 'DAMAGE' }>
interface Cut {
  action: Action
  hits: Hit[]
  start: number
  end: number
  impact: number
  heavy: boolean
  block: number
  cost: number
  guardTarget: string
  heat: number
  firstHit: number
  note?: number
}
const gap = 90

const starts = (event: CombatEvent): event is Action =>
  event.type === 'CARD_PLAYED' || event.type === 'ENEMY_ACTED' || event.type === 'TRIGGERED'

function separateReactions(events: readonly CombatEvent[]) {
  // A counter can interrupt a multi-hit attack. Resume with the next enemy
  // strike, unless that actor was defeated and no such strike was emitted.
  const order: CombatEvent[] = []
  let enemy: Action | undefined
  let interrupted = false
  for (const event of events) {
    if (starts(event)) {
      interrupted = event.type === 'TRIGGERED' && event.cause === 'counter'
      if (event.type === 'ENEMY_ACTED') enemy = event
    }
    if (interrupted && enemy && event.type === 'DAMAGE' && event.source === enemy.source) {
      order.push({ ...enemy })
      interrupted = false
    }
    order.push(event)
  }
  return order
}

/** The engine has resolved everything before playback. Schedule a separate
 * copy of the display values, including both slots of a simultaneous hit. */
function storyboard(before: CombatState, input: readonly CombatEvent[]) {
  const events = separateReactions(input)
  const cuts: Cut[] = []
  let duration = 0
  for (const [i, action] of events.entries()) {
    if (!starts(action)) continue
    const hits: Hit[] = []
    let block = 0,
      cost = 0,
      guardTarget = action.source,
      heat = 0,
      note: number | undefined
    for (const event of events.slice(i + 1)) {
      if (starts(event)) break
      if (event.type === 'DAMAGE') hits.push(event)
      if (event.type === 'BLOCK_GAINED') {
        block += event.amount
        guardTarget = event.target
      }
      if (event.type === 'NOTE_CHANGED' && event.after > 0) note = event.after
      if (event.type === 'RESOURCE_CHANGED' && event.resource === 'heat')
        heat = Number(event.after) - Number(event.before)
      if (event.type === 'RESOURCE_CHANGED' && event.resource === 'hp')
        cost = Number(event.before) - Number(event.after)
    }
    const heavy = hits.some((e) => e.raw >= 25 || e.condition > 1 || e.move === 'speed')
    const impact = heavy ? 190 : 105
    const firstHit = hits[0]?.hit ?? 1
    const delay = gap * Math.max(0, ...hits.map((h) => h.hit - firstHit))
    const durationMs = Math.max(
      (heavy ? 520 : 240) + delay,
      ...hits.filter((h) => h.hpAfter === 0).map((h) => impact + gap * (h.hit - firstHit) + 45 + EXIT),
    )
    const end = duration + durationMs
    cuts.push({
      action,
      hits,
      start: duration,
      end,
      impact,
      heavy,
      block,
      cost,
      guardTarget,
      heat,
      firstHit,
      note,
    })
    duration = end
  }
  const display = structuredClone(before)
  const frames = new Map<number, CombatState>()
  let cut: Cut | undefined
  let nextHit = 1
  let at = 0
  for (const event of events) {
    const actor =
      event.target === 'student'
        ? display.student
        : display.enemies.find((e) => e.instanceId === event.target)
    switch (event.type) {
      case 'CARD_PLAYED':
      case 'ENEMY_ACTED':
      case 'TRIGGERED':
        cut = cuts.find((c) => c.action === event)
        nextHit = cut?.firstHit ?? 1
        at = cut?.start ?? at
        continue
      case 'NOTE_CHANGED':
        if (cut?.action.type === 'CARD_PLAYED' && event.after === 0) at = cut.end
        if (actor && 'instanceId' in actor) actor.note = event.after
        break
      case 'PREPARED':
        if (cut && event.amount > 0) at = cut.start + cut.impact
        if (!event.amount) delete display.student[event.cause]
        else if (event.cause === 'reserve')
          display.student.reserve = { uid: event.uid, target: event.target, cap: event.amount }
        else display.student.counter = { uid: event.uid, amount: event.amount }
        break
      case 'RESOURCE_CHANGED':
        if (cut && event.source !== 'student' && event.target === 'student') {
          at = cut.start + cut.impact + (nextHit - cut.firstHit) * gap
        }
        if (cut?.action.type === 'CARD_PLAYED' && cut.action.mode === 'convert' && event.resource === 'block')
          at = cut.start + 55
        if (event.source === 'student' && event.resource === 'primed' && event.after && cut) at = cut.impact
        if (actor) Object.assign(actor, { [event.resource]: event.after })
        break
      case 'BLOCK_GAINED':
        if (cut)
          at =
            cut.start + (cut.action.type === 'CARD_PLAYED' && cut.action.mode === 'convert' ? 20 : cut.impact)
        if (actor) actor.block = event.after
        break
      case 'DAMAGE':
        if (cut) at = cut.start + cut.impact + (event.hit - cut.firstHit) * gap
        nextHit = event.hit + 1
        if (actor) {
          actor.hp = event.hpAfter
          actor.block = event.blockAfter
          if ('instanceId' in actor && !actor.hp) actor.intent = null
        }
        if (event.move === 'rush' || event.move === 'weakRush') {
          const scooter = display.enemies.find((e) => e.instanceId === event.source)
          if (scooter) scooter.fallen = event.damage === 0
        }
        break
      case 'INTENT_CHANGED':
        if (!event.cardId) at = duration
        if (actor && 'intent' in actor) {
          actor.intent = event.after
          actor.disrupted = event.disrupted
        }
        break
      case 'CARD_MOVED': {
        const source = display[event.from]
        source.splice(source.indexOf(event.uid), 1)
        display[event.to].push(event.uid)
        break
      }
      case 'TURN_CHANGED':
        at = duration
        break
      default:
        continue
    }
    frames.set(at, structuredClone(display))
  }
  return { cuts, duration, frames: [...frames.entries()].sort(([a], [b]) => a - b) }
}

function materialOf(action: Action, source: Rig) {
  if (action.type === 'TRIGGERED') return 'EN'
  if (action.type !== 'CARD_PLAYED') return source.kind
  return action.cardId === 'BA03' ? 'BA03' : action.cardId.slice(0, 2)
}

/** The proof sheet uses this same deterministic timeline, at fixed elapsed
 * times. Only real-time playback owns a clock or installs event handlers. */
export function scene(
  stage: HTMLElement,
  before: CombatState,
  events: readonly CombatEvent[],
  onFrame: (s: CombatState) => void,
) {
  const { cuts, duration, frames } = storyboard(before, events)
  const actors: Record<string, Rig> = {}
  for (const svg of stage.querySelectorAll<SVGSVGElement>('svg[data-actor]'))
    actors[svg.dataset.actor!] = rig(svg)
  const paint = painter(stage)
  function marker(selector: string, fallback: DOMPoint) {
    const r = stage.querySelector(selector)?.getBoundingClientRect()
    return r?.width && r.height ? new DOMPoint(r.x + r.width / 2, r.y + r.height / 2) : fallback
  }
  const defeated = cuts.flatMap((c) =>
    c.hits.filter((h) => !h.hpAfter).map((h) => ({ id: h.target, end: c.end })),
  )
  const originalTranslate = stage.style.translate
  let lastFrame = -1
  function clear() {
    Object.values(actors).forEach((actor) => actor.reset())
    stage.style.translate = originalTranslate
  }
  function render(ms: number, options: MotionOptions) {
    const { reduced } = options
    while (lastFrame + 1 < frames.length && frames[lastFrame + 1][0] <= ms) {
      onFrame(frames[++lastFrame][1])
    }
    clear()
    const cut = cuts.find((c) => ms >= c.start && ms < c.end)
    if (!cut) {
      paint.start()
      paint.finish()
      return
    }
    for (const actor of defeated) if (ms >= actor.end) actors[actor.id].retire()
    const { action, hits, heavy, impact, block, cost, guardTarget, heat, note } = cut
    const source = actors[action.source]
    const t = ms - cut.start
    const age = t - impact
    const material = materialOf(action, source)
    if (heavy && options.shake && !reduced && age >= 0 && age <= 100) {
      const strength = stage.clientWidth < 600 ? 3 : 6
      stage.style.translate = `${Math.sin(age * 0.22) * strength * (1 - age / 100)}px 0`
    }
    paint.start()
    const origin = source.hurt()
    const contact = (hit: Hit) =>
      source.kind === 'scooter' || source.kind === 'taxi' || hit.blocked || hit.dodged
        ? actors[hit.target].guard()
        : actors[hit.target].hurt()
    const first = hits[0]
    if (first && action.type !== 'TRIGGERED') {
      const reach = contact(first)
      if (first.dodged) reach.y -= stage.clientHeight * 0.23
      // Give rapid stings and billiard shots a fresh beat at each impact.
      const burst = isVisitorId(source.kind) ? (hits.length - 1) * gap : 0
      const poseTime =
        age < 0 ? t : age < burst ? impact - 29 * Math.sin((Math.PI * age) / gap) ** 2 : t - burst
      source.attack(poseTime, heavy, reduced, reach, first.move === 'skid')
    }
    if (cost > 0) {
      const heart = marker('[data-hp-heart]', new DOMPoint(origin.x - 24, origin.y + 45))
      paint.mark(heart, 'cost', t, reduced)
      paint.label(heart, `−${cost}`, '#ff8d85', t, -20, true, reduced, {
        'data-source': 'student',
        'data-effect': 'cost',
      })
    }
    if (heat && action.type === 'CARD_PLAYED') {
      const meter = marker('[data-resource="heat"]', new DOMPoint(origin.x + 35, origin.y - 40))
      if (heat > 0) paint.mark(meter, 'heat', t, reduced)
      else if (t < impact && !reduced) paint.trail(meter, source.emit(), 'SC', t, impact, -heat)
    }
    if (block > 0) {
      const where = actors[guardTarget].guard()
      const progress = action.type === 'CARD_PLAYED' && action.mode === 'convert' ? t - 20 : age
      paint.mark(where, 'shield', progress, reduced, { 'data-effect': 'guard', 'data-target': guardTarget })
      paint.label(where, `+${block}`, '#dcffff', progress, 8, true, true, {
        'data-effect': 'gained',
        'data-target': guardTarget,
      })
    }
    if (note)
      paint.label(source.note(), String(note), '#ffe57a', age, 0, true, true, {
        'data-effect': 'note',
        'data-source': action.source,
      })
    if (!first && action.type === 'CARD_PLAYED') {
      if (action.cardId === 'EN07') paint.mark(source.guard(), 'hook', age, reduced)
      if (action.cardId === 'EN08') paint.mark(actors[action.target].hurt(), 'clock', age, reduced)
      if (action.cardId === 'EN04')
        paint.mark(new DOMPoint(origin.x - 18, origin.y + 42), 'dodge', age, reduced)
      if (action.cardId === 'PE02') paint.splash(source.guard(), material, action.source, age, false, reduced)
    }
    if (!first && action.type === 'ENEMY_ACTED') {
      if (action.cancelled || action.move === 'fall') paint.mark(origin, 'split', age, reduced)
      if (action.move === 'charge' || (!action.cancelled && isVisitorId(source.kind)))
        source.attack(Math.max(0, 55 - Math.abs(age) * 0.45), false, reduced)
      if (action.move === 'return') paint.mark(source.note(), 'hook', age, reduced)
    }
    for (const hit of hits) {
      const actor = actors[hit.target]
      const target = contact(hit)
      const elapsed = age - (hit.hit - cut.firstHit) * gap
      const fatal = hit.hpAfter === 0
      const spend = action.type === 'CARD_PLAYED' ? action.spend : 0
      if (action.type === 'TRIGGERED') {
        const pos = action.cause === 'return' ? actor.note() : source.guard()
        if (action.cause !== 'return') paint.mark(pos, 'shield', t, reduced)
        paint.rebound(pos, target, elapsed, hit.raw, action.cause, reduced)
      } else if (!reduced) {
        const dest = hit.dodged ? new DOMPoint(target.x, target.y - stage.clientHeight * 0.23) : target
        const launch = action.cardId === 'EN03' || action.cardId === 'EN06' ? source.guard() : source.emit()
        paint.trail(launch, dest, material, elapsed + impact, impact, spend)
      }
      if (hit.dodged && elapsed >= -50 && elapsed <= 128) actor.dodge(elapsed, reduced)
      if (elapsed < 0) continue
      if (hit.damage > 0 && (elapsed <= 142 || fatal)) actor.hit(elapsed, fatal, reduced)
      if (hit.damage && !hit.blocked) paint.splash(target, material, hit.target, elapsed, heavy, reduced)
      paint.number(target, hit, elapsed, reduced)
    }
    paint.finish()
  }
  return {
    duration,
    render,
    dispose() {
      clear()
      paint.remove()
    },
  }
}

export function animateBattle(
  stage: HTMLElement,
  before: CombatState,
  after: CombatState,
  events: readonly CombatEvent[],
  options: MotionOptions,
  onFrame: (display: CombatState) => void,
) {
  let current = options
  let animation: ReturnType<typeof scene> | undefined
  let handle = 0,
    elapsed = 0,
    previous = performance.now(),
    stopped = false
  let resolve: () => void
  const done = new Promise<void>((finish) => {
    resolve = finish
  })
  function skip() {
    if (stopped) return
    stopped = true
    document.removeEventListener('visibilitychange', visibility)
    cancelAnimationFrame(handle)
    try {
      animation?.dispose()
      onFrame(after)
    } finally {
      resolve()
    }
  }
  function visibility() {
    if (document.hidden) skip()
  }
  function tick(now: number) {
    if (stopped) return
    try {
      const time = Math.max(previous, now)
      elapsed += (time - previous) * current.speed
      previous = time
      if (!current.speed || !animation || !stage.isConnected) return skip()
      // A late frame still consumes any intervening hit markers, in order.
      animation.render(Math.min(elapsed, animation.duration), current)
      if (elapsed >= animation.duration) return skip()
      handle = requestAnimationFrame(tick)
    } catch (error) {
      console.warn('전투 연출 중단', error)
      skip()
    }
  }
  if (!current.speed || document.hidden) skip()
  else {
    try {
      animation = scene(stage, before, events, onFrame)
      document.addEventListener('visibilitychange', visibility)
      tick(previous)
    } catch (error) {
      console.warn('전투 연출 초기화 실패', error)
      skip()
    }
  }
  return {
    done,
    skip,
    setOptions(value: MotionOptions) {
      current = value
      if (!value.speed) skip()
    },
  }
}
