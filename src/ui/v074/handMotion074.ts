import { useLayoutEffect, useMemo, useRef } from 'react'
import type { CombatState, CombatEvent } from '../../core'
import type { Prefs } from '../../app/preferences'
import type { RunState } from '../../run/types'
import { isPageRun } from '../../run/types'
import { project074 } from './projection074'
import { reduceHand074, type Snapshot074, type Group074 } from './handDelta074'
import { createFeedback074 } from './feedback074'
import { departures074, pileCenter074, slides074, type Departure074, type Point074 } from './moves074'

// Only committed states, never an aim or interpolated UI frame, reach here.
function snapshot(state: CombatState, battleKey: string): Snapshot074 {
  return { battleKey, rev: state.rev, cards: state.hand.map((uid) => project074(state, uid)) }
}

function measure(lane: HTMLElement) {
  const bounds = lane.getBoundingClientRect()
  const visible = new Map<string, { box: DOMRect; button: HTMLElement }>()
  const cards = new Map<string, number>()
  for (const button of lane.querySelectorAll<HTMLElement>('button.card[data-uid]')) {
    const box = button.getBoundingClientRect()
    if (
      !box.width ||
      !box.height ||
      box.right <= bounds.left ||
      box.left >= bounds.right ||
      box.bottom <= 0 ||
      box.top >= innerHeight
    )
      continue
    const uid = button.dataset.uid!
    visible.set(uid, { box, button })
    cards.set(uid, box.left)
  }
  return { left: bounds.left, width: lane.clientWidth, scroll: lane.scrollLeft, cards, visible }
}

type Layout = ReturnType<typeof measure>
type Departure = Departure074 & { box: DOMRect; ghost: HTMLElement }
function cloneFace(face: HTMLElement) {
  const ghost = face.cloneNode(true) as HTMLElement
  ghost
    .querySelectorAll('a,button,input,textarea,select,[tabindex],[contenteditable],[data-fx073]')
    .forEach((el) => el.remove())
  for (const node of [ghost, ...ghost.querySelectorAll('*')]) {
    for (const name of node.getAttributeNames()) {
      if (
        name === 'id' ||
        name === 'data-instance' ||
        name === 'data-uid' ||
        name === 'data-testid' ||
        name.startsWith('data-help') ||
        name.startsWith('aria-')
      )
        node.removeAttribute(name)
    }
  }
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  return ghost
}

// Keep our WAAPI ownership local. Never cancel the battle timeline, aim layers
// or 073 draw animations while cleaning up a moved card.
function createMovement() {
  const animations = new Set<Animation>()
  const ghosts = new Set<HTMLElement>()
  const slides = new Map<string, Animation>()
  function stop() {
    for (const ghost of ghosts) ghost.remove()
    ghosts.clear()
    for (const a of animations) a.cancel()
    animations.clear()
    slides.clear()
  }
  function animate(el: HTMLElement, from: string, to: string, duration: number, delay = 0, fade = false) {
    const a = el.animate(
      [
        { transform: from, opacity: 1 },
        { transform: to, opacity: fade ? 0 : 1 },
      ],
      { duration, delay, easing: 'ease-out' },
    )
    animations.add(a)
    a.onfinish = a.oncancel = () => {
      animations.delete(a)
      if (fade) {
        ghosts.delete(el)
        el.remove()
      }
    }
    return a
  }
  function leave({ ghost, box, to, played }: Departure, pile: Point074 | undefined, speed: number) {
    if (ghosts.size >= 3) return
    ghost.dataset.leave074 = to
    ghost.dataset.played074 = String(played)
    Object.assign(ghost.style, {
      position: 'fixed',
      top: box.top + 'px',
      left: box.left + 'px',
      width: box.width + 'px',
      height: box.height + 'px',
      pointerEvents: 'none',
      margin: 0,
      zIndex: '12',
      transformOrigin: 'center',
    })
    document.body.append(ghost)
    ghosts.add(ghost)
    const first = played ? 'translateY(-10px) scale(1.035)' : 'none'
    if (played) animate(ghost, 'none', first, 75 / speed)
    const x = pile ? pile.x - box.left - box.width / 2 : 0
    const y = pile ? pile.y - box.top - box.height / 2 : 0
    const end =
      to === 'exhaust'
        ? 'translateY(' + (played ? -16 : -6) + 'px) scale(.86)'
        : pile
          ? 'translate(' + x + 'px,' + y + 'px) scale(.16)'
          : 'scale(.9)'
    animate(ghost, first, end, (to === 'exhaust' ? 150 : 130) / speed, played ? 75 / speed : 0, true)
  }
  function slide(uid: string, el: HTMLElement, dx: number, speed: number) {
    slides.get(uid)?.cancel()
    slides.set(uid, animate(el, 'translateX(' + dx + 'px)', 'none', 135 / speed))
  }
  return { stop, leave, slide }
}

function eligible(prefs: Prefs) {
  return (
    !!prefs.speed &&
    !prefs.reduced &&
    !document.hidden &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    typeof Element.prototype.animate === 'function'
  )
}

type Batch = { after: CombatState; groups: Group074[] }
type HandStep = {
  layout: Layout
  order: string
  excluded: Set<string>
  departures: Departure[]
  batch?: Batch
}
function effects074() {
  const movement = createMovement()
  const feedback = createFeedback074()
  let step: HandStep | undefined
  function stop() {
    step = undefined
    movement.stop()
    feedback.stop()
  }
  function reset() {
    stop()
    feedback.reset()
  }
  function prepare(root: HTMLElement | null, before: CombatState, prefs: Prefs) {
    stop()
    const lane = root?.querySelector<HTMLElement>('.hand')
    if (!lane || !eligible(prefs)) return
    step = { layout: measure(lane), order: before.hand.join('/'), excluded: new Set(), departures: [] }
  }
  function begin(events: readonly CombatEvent[]) {
    if (!step) return
    for (const event of events) {
      if (event.type === 'CARD_MOVED' && (event.to === 'hand' || event.from === 'hand'))
        step.excluded.add(event.uid)
    }
    // Capture only visible originals, after persistence succeeds and before
    // the first display frame can remove them from the hand.
    for (const path of departures074(events)) {
      const source = step.layout.visible.get(path.uid)
      const face = source?.button.querySelector<HTMLElement>('.card041[data-mint074]')
      if (!source || !face) continue
      // The stable input cell may be much narrower than its illustrated face.
      step.departures.push({ ...path, box: face.getBoundingClientRect(), ghost: cloneFace(face) })
      if (step.departures.length === 3) break
    }
  }
  function paint(lane: HTMLElement, state: CombatState, prefs: Prefs, key: string) {
    if (!step) return
    const order = state.hand.join('/')
    if (step.order !== order) {
      const layout = measure(lane)
      const slides = slides074(step.layout, layout, step.excluded)
      const pile = pileCenter074(lane)
      const missing = step.departures.filter((d) => !state.hand.includes(d.uid))
      step.departures = step.departures.filter((d) => state.hand.includes(d.uid))
      step.order = order
      step.layout = layout
      for (const d of missing) movement.leave(d, pile, prefs.speed)
      for (const { uid, dx } of slides) {
        const layer = layout.visible.get(uid)?.button.querySelector<HTMLElement>('.slide074')
        if (layer) movement.slide(uid, layer, dx, prefs.speed)
      }
    }
    if (step.batch?.after === state) {
      const visible = step.layout.visible
      const groups = step.batch.groups.filter((g) => visible.has(g.uid))
      step = undefined
      if (groups.length) feedback.play(lane, key + '/' + state.rev, groups, prefs)
    }
  }
  // Losing a decoration must not change the lock or interrupt step.finish().
  function attempt(draw: () => void) {
    try {
      draw()
    } catch {
      stop()
    }
  }
  return {
    reset,
    stop,
    active: () => !!step,
    prepare: (root: HTMLElement | null, before: CombatState, prefs: Prefs) =>
      attempt(() => prepare(root, before, prefs)),
    begin: (events: readonly CombatEvent[]) => attempt(() => begin(events)),
    queue: (batch: Batch) => {
      if (step) step.batch = batch
    },
    paint: (lane: HTMLElement, state: CombatState, prefs: Prefs, key: string) =>
      attempt(() => paint(lane, state, prefs, key)),
  }
}

export function useHandMotion074(
  run: RunState | undefined,
  state: CombatState,
  prefs: Prefs,
  enabled: boolean,
) {
  const key = enabled
    ? [
        run?.runId,
        run && isPageRun(run) ? run.visitId : undefined,
        run && isPageRun(run) ? run.floor : run?.period,
        state.config.encounter,
        state.config.seed,
      ].join('/')
    : ''
  const cursor = useRef<Snapshot074 | undefined>(undefined)
  const fx = useMemo(effects074, [key])
  useLayoutEffect(() => {
    if (!key) return
    try {
      cursor.current = reduceHand074(undefined, {
        kind: state.rev ? 'restore' : 'baseline',
        snapshot: snapshot(state, key),
      }).cursor
    } catch {
      cursor.current = undefined
    }
    const controller = new AbortController()
    const signal = controller.signal
    for (const event of [
      'pointerdown',
      'pointercancel',
      'keydown',
      'scroll',
      'blur',
      'resize',
      'pagehide',
      'orientationchange',
    ])
      window.addEventListener(event, fx.stop, { capture: event !== 'blur', passive: true, signal })
    document.addEventListener('visibilitychange', fx.stop, { signal })
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', fx.stop, { signal })
    return () => {
      controller.abort()
      fx.reset()
    }
  }, [key, fx])
  useLayoutEffect(() => fx.stop, [fx, prefs])
  function commit(after: CombatState, events: readonly CombatEvent[]) {
    if (!key || (cursor.current && cursor.current.battleKey !== key)) return
    try {
      if (after.phase !== 'PLAYER') {
        fx.stop()
        cursor.current = undefined
        return
      }
      const next = snapshot(after, key)
      const frame = reduceHand074(cursor.current, {
        kind: 'commit',
        snapshot: next,
        events,
        silent: !fx.active() || !!(after.festival?.pending || after.advanced?.exchange),
      })
      cursor.current = frame.cursor
      fx.queue({
        after,
        groups: frame.groups.filter((group) => next.cards.some((c) => c.uid === group.uid && c.playable)),
      })
    } catch {
      cursor.current = undefined
      fx.stop()
    }
  }
  return {
    prepare: (root: HTMLElement | null) => {
      if (key) fx.prepare(root, state, prefs)
    },
    begin: fx.begin,
    stop: fx.stop,
    commit,
    paint: (lane: HTMLElement, frame: CombatState) => fx.paint(lane, frame, prefs, key),
  }
}
