import type { CombatEvent, CombatState } from '../core'
import { painter } from './paint'
import { EXIT, rig, type Rig } from './rig'

export interface MotionOptions {
  speed: 0 | 1 | 2
  shake: boolean
  reduced: boolean
}
type Action = Extract<CombatEvent, { type: 'CARD_PLAYED' | 'ENEMY_ACTED' }>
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
}
const gap = 90

/** The engine has resolved everything before playback. Schedule a separate
 * copy of the display values, including both slots of a simultaneous hit. */
function storyboard(before: CombatState, events: readonly CombatEvent[]) {
  const cuts: Cut[] = []
  let duration = 0
  for (const [i, action] of events.entries()) {
    if (action.type !== 'CARD_PLAYED' && action.type !== 'ENEMY_ACTED') continue
    const hits: Hit[] = []
    let block = 0,
      cost = 0
    for (const event of events.slice(i + 1)) {
      if (event.type === 'ENEMY_ACTED') break
      if (event.type === 'DAMAGE') hits.push(event)
      if (event.type === 'BLOCK_GAINED') block += event.amount
      if (event.type === 'RESOURCE_CHANGED' && event.resource === 'hp')
        cost = Number(event.before) - Number(event.after)
    }
    const heavy = hits.some((e) => e.raw >= 25 || e.condition > 1)
    const impact = heavy ? 190 : 105
    const delay = gap * Math.max(0, ...hits.map((h) => h.hit - 1))
    const durationMs = Math.max(
      (heavy ? 520 : 240) + delay,
      ...hits.filter((h) => h.hpAfter === 0).map((h) => impact + gap * (h.hit - 1) + 45 + EXIT),
    )
    const end = duration + durationMs
    cuts.push({ action, hits, start: duration, end, impact, heavy, block, cost })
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
        cut = cuts.find((c) => c.action === event)
        nextHit = 1
        at = cut?.start ?? at
        continue
      case 'RESOURCE_CHANGED':
        if (cut && event.source !== 'student' && event.target === 'student') {
          at = cut.start + cut.impact + (nextHit - 1) * gap
        }
        if (event.source === 'student' && event.resource === 'primed' && event.after && cut) at = cut.impact
        if (actor) Object.assign(actor, { [event.resource]: event.after })
        break
      case 'BLOCK_GAINED':
        if (cut) at = cut.start + cut.impact
        if (actor) actor.block = event.after
        break
      case 'DAMAGE':
        if (cut) at = cut.start + cut.impact + (event.hit - 1) * gap
        nextHit = event.hit + 1
        if (actor) {
          actor.hp = event.hpAfter
          actor.block = event.blockAfter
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
    const { action, hits, heavy, impact, block, cost } = cut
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
      source.kind === 'scooter' || hit.blocked || hit.dodged
        ? actors[hit.target].guard()
        : actors[hit.target].hurt()
    const first = hits[0]
    if (first) {
      const reach = contact(first)
      if (first.dodged) reach.y -= stage.clientHeight * 0.23
      source.attack(t, heavy, reduced, reach)
    }
    if (cost > 0) paint.label(origin, `지불 ${cost}`, '#b4ffdf', t, -22, true, reduced)
    if (!first) {
      const effect =
        action.type === 'CARD_PLAYED'
          ? '펌핑 ×2'
          : action.cancelled
            ? '복제 취소'
            : action.move === 'fall'
              ? '넘어짐'
              : '가속'
      if (block > 0 || action.type === 'CARD_PLAYED') {
        if (!reduced) {
          const dest = new DOMPoint(origin.x, origin.y - 24)
          paint.trail(new DOMPoint(origin.x - 27, origin.y + 34), dest, material, t, impact)
        }
        paint.splash(origin, material, action.source, age, false, reduced, block > 0)
      }
      paint.label(origin, block > 0 ? `방어 +${block}` : effect, '#a8e9ff', age, -28, true, reduced)
    }
    for (const hit of hits) {
      const actor = actors[hit.target]
      const target = contact(hit)
      const elapsed = age - (hit.hit - 1) * gap
      const fatal = hit.hpAfter === 0
      const spend = action.type === 'CARD_PLAYED' ? action.spend : 0
      if (!reduced) {
        const dest = hit.dodged ? new DOMPoint(target.x, target.y - stage.clientHeight * 0.23) : target
        const launch = action.cardId === 'EN03' ? origin : source.emit()
        paint.trail(launch, dest, material, elapsed + impact, impact, spend)
      }
      if (elapsed < 0) continue
      if (hit.damage > 0 && (elapsed <= 142 || fatal)) actor.hit(elapsed, fatal, reduced)
      if (!hit.dodged && (hit.damage || hit.blocked))
        paint.splash(target, material, hit.target, elapsed, heavy, reduced, hit.blocked > 0)
      paint.number(target, hit, elapsed, reduced)
      if (hit.hit > 1) {
        const sum = hits.filter((h) => h.target === hit.target).reduce((a, h) => a + h.damage, 0)
        paint.label(target, `합계 ${sum}`, '#fff5ba', elapsed - 40, 61, true, reduced)
      }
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
