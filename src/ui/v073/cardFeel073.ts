// Presentation only. No imports from run, random, storage or audio.
// Import cardFeel073.css alongside the adapter. All times are 1× milliseconds.
import { drawOrigin074, pileCenter074 } from '../v074/moves074'
export type Cue073 = 'launch.paper' | 'clip.open' | 'clip.close'
type Sound073 = (key: Cue073, id: string, gain: number) => void
type Prefs073 = { speed: 0 | 1 | 2; reduced: boolean; muted?: boolean }
type Card073 = { id: string; uid: string }
export type Source073 = { face: HTMLElement; box: DOMRect }
export const timing073 = {
  readable: 96,
  settle: 180,
  edge: 238,
  foil: 310,
  gold: 420,
  flight: 220,
  pairLag: 35,
  catch: 110,
  draw: 125,
  lag: 20,
  maxLag: 80,
} as const
const t = timing073

export function gradeFX073(grade: string) {
  if (grade === '전설') return { rank: 3, stars: 6, rings: 2, end: t.gold }
  if (grade === '희귀') return { rank: 2, stars: 3, rings: 1, end: t.foil }
  if (grade === '고급') return { rank: 1, stars: 0, rings: 1, end: t.edge }
  // Fusion already carries two course colors. Don't imply a fifth reward tier.
  return { rank: 0, stars: 0, rings: 0, end: t.settle }
}

export function drawPlan073(moves: readonly { type: string; uid?: string; from?: string; to?: string }[]) {
  const seen = new Set<string>()
  const result: { uid: string; delay: number }[] = []
  for (const e of moves) {
    if (e.type !== 'CARD_MOVED' || e.from !== 'draw' || e.to !== 'hand' || !e.uid || seen.has(e.uid)) continue
    seen.add(e.uid)
    result.push({ uid: e.uid, delay: Math.min(t.maxLag, t.lag * result.length) })
  }
  return result
}

export function received073(
  before: readonly Card073[],
  after: readonly Card073[],
  selected: readonly string[],
) {
  const old = new Set(before.map((c) => c.uid))
  const pool = after.filter((c) => !old.has(c.uid))
  const accepted: Card073[] = []
  for (const id of selected.slice(0, 2)) {
    if (!id || id.startsWith('VOUCHER-')) continue
    const i = pool.findIndex((c) => c.id === id)
    if (i !== -1) accepted.push(...pool.splice(i, 1))
  }
  return accepted
}

// Call before the old reward screen disappears. Clone only the artwork, never a button.
export function source073(card: HTMLElement, anchor?: HTMLElement): Source073 | undefined {
  if (!card.isConnected || !card.matches('.card041')) return
  const box = (anchor ?? card).getBoundingClientRect()
  if (
    !box.width ||
    !box.height ||
    box.right <= 0 ||
    box.bottom <= 0 ||
    box.left >= innerWidth ||
    box.top >= innerHeight
  )
    return
  const face = card.cloneNode(true) as HTMLElement
  face.querySelectorAll('[data-fx073]').forEach((el) => el.remove())
  face.setAttribute('aria-hidden', 'true')
  face.inert = true
  if (anchor)
    return { face, box: new DOMRect(box.x + box.width / 2 - 15, box.y + box.height / 2 - 21, 30, 42) }
  return { face, box }
}

export function createCardFeel073(play?: Sound073) {
  let active: AbortController | undefined
  // A short in-memory ledger suppresses StrictMode, re-render and same-offer repeats.
  const seen = new Set<string>()
  function stop() {
    active?.abort()
    active = undefined
  }
  function run(
    key: string,
    prefs: Prefs073,
    effect: (effect: {
      sound: (cue: Cue073, gain: number, suffix?: string) => void
      motion: boolean
      animate: (node: Element, frames: Keyframe[], ms: number, delay?: number, done?: () => void) => void
      fx: (el: HTMLElement) => void
    }) => void,
  ) {
    if (seen.has(key)) return
    seen.add(key)
    if (seen.size > 128) seen.delete(seen.values().next().value!)
    stop()
    if (typeof document === 'undefined' || document.hidden || !prefs.speed) return
    try {
      const controller = new AbortController()
      active = controller
      const signal = controller.signal
      const clear = () => controller.abort()
      const motion =
        !prefs.reduced &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        typeof Element.prototype.animate === 'function'
      const sound = (cue: Cue073, gain: number, suffix = 'first') => {
        if (prefs.muted || signal.aborted || document.hidden) return
        try {
          play?.(cue, 'cards073/' + key + '/' + suffix, gain)
        } catch {
          /* optional */
        }
      }
      const fx = (el: HTMLElement) => {
        el.setAttribute('aria-hidden', 'true')
        el.inert = true
        el.dataset.fx073 = ''
        signal.addEventListener('abort', () => el.remove(), { once: true })
      }
      let count = 0
      const animate = (node: Element, frames: Keyframe[], ms: number, delay = 0, done?: () => void) => {
        if (!motion || signal.aborted) return
        const a = node.animate(frames, {
          duration: ms / prefs.speed,
          delay: delay / prefs.speed,
          fill: 'backwards',
          easing: 'linear',
        })
        count++
        signal.addEventListener('abort', () => a.cancel(), { once: true })
        a.onfinish = () => {
          if (signal.aborted) return
          try {
            done?.()
          } catch {
            clear()
          }
          if (!--count) clear()
        }
        a.oncancel = clear
      }
      if (motion) {
        for (const name of ['pointerdown', 'keydown', 'resize', 'pagehide', 'blur', 'scroll']) {
          window.addEventListener(name, clear, { capture: name !== 'blur', passive: true, signal })
        }
        document.addEventListener('visibilitychange', clear, { signal })
        matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', clear, { signal })
      }
      effect({ sound, motion, animate, fx })
      if (!count) clear()
    } catch {
      stop()
    }
  }
  function offer(key: string, faces: readonly HTMLElement[], prefs: Prefs073) {
    const cards = faces.filter((el) => el.isConnected && el.matches('.card041'))
    if (!cards.length) return
    run('offer/' + key, prefs, ({ sound, motion, animate, fx }) => {
      const peak = Math.max(...cards.map((c) => gradeFX073(c.dataset.grade ?? '').rank))
      let accented = false
      sound('launch.paper', 0.36)
      if (!motion) return
      for (const card of cards) {
        const { rank, rings, stars, end } = gradeFX073(card.dataset.grade ?? '')
        const accent = !accented && rank === peak && peak >= 2
        if (accent) accented = true
        // Only the inner face moves. Its parent button and all hit rectangles are stable.
        animate(
          card,
          [
            { transform: 'translateY(9px) scale(.94)', opacity: 0.78, easing: 'ease-out' },
            { transform: 'translateY(-1px) scale(1.012)', opacity: 1, offset: t.readable / t.settle },
            { transform: 'none', opacity: 1 },
          ],
          t.settle,
          0,
          () => {
            if (accent) sound('clip.open', peak === 3 ? 0.34 : 0.24, 'glint')
          },
        )
        if (!rank) continue
        const layer = document.createElement('span')
        layer.className = 'halo073'
        fx(layer)
        card.append(layer)
        for (let j = 0; j < rings; j++) {
          const ring = document.createElement('i')
          layer.append(ring)
          const start = t.readable + j * 44
          animate(
            ring,
            [
              { opacity: 0, transform: 'scale(.985)' },
              { opacity: 0.88, offset: 0.25 },
              { opacity: 0, transform: 'scale(1.06)' },
            ],
            end - start,
            start,
          )
        }
        if (!stars) continue
        const ill = card.querySelector<HTMLElement>('.ill')
        if (ill) {
          const sweep = document.createElement('span')
          sweep.className = 'sweep073'
          fx(sweep)
          ill.append(sweep)
          animate(
            sweep,
            [
              { transform: 'translateX(-105%)', opacity: 0 },
              { opacity: 0.78, offset: 0.35 },
              { transform: 'translateX(106%)', opacity: 0 },
            ],
            end - 106,
            106,
          )
        }
        for (let j = 0; j < stars; j++) {
          const star = document.createElement('b')
          const side = j % 2 ? 1 : -1
          Object.assign(star.style, { left: side > 0 ? '97%' : '1%', top: [19, 54, 79, 28, 48, 72][j] + '%' })
          layer.append(star)
          const delay = 116 + (j % 3) * 22
          animate(
            star,
            [
              { transform: 'scale(.1)', opacity: 0 },
              { transform: 'scale(1)', opacity: 1, offset: 0.4 },
              { transform: 'translate(' + side * 5 + 'px,-7px) scale(.2)', opacity: 0 },
            ],
            end - delay,
            delay,
          )
        }
      }
    })
  }
  function collect(key: string, from: readonly Source073[], deck: HTMLElement, prefs: Prefs073) {
    if (!from.length || !deck.isConnected) return
    run('receive/' + key, prefs, ({ sound, motion, animate, fx }) => {
      if (!motion) {
        sound('clip.close', 0.32)
        return
      }
      const to = deck.getBoundingClientRect()
      if (!to.width || !to.height) return
      const items = from.slice(0, 2)
      items.forEach(({ face, box }, i) => {
        fx(face)
        Object.assign(face.style, {
          position: 'fixed',
          top: box.top + 'px',
          left: box.left + 'px',
          width: box.width + 'px',
          height: box.height + 'px',
          zIndex: '30',
          pointerEvents: 'none',
          transformOrigin: 'center',
        })
        document.body.append(face)
        const dx = to.left + to.width / 2 - box.left - box.width / 2
        const dy = to.top + to.height / 2 - box.top - box.height / 2
        const bow = Math.min(32, Math.hypot(dx, dy) * 0.12)
        animate(
          face,
          [
            { transform: 'scale(1)', opacity: 1, easing: 'ease-out' },
            {
              transform:
                'translate(' + dx * 0.43 + 'px,' + (dy * 0.43 - bow) + 'px) scale(.64) rotate(-6deg)',
              offset: 0.45,
              easing: 'ease-in',
            },
            { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.08) rotate(8deg)', opacity: 0.84 },
          ],
          t.flight,
          i * t.pairLag,
          () => {
            face.remove()
            if (i !== items.length - 1 || !deck.isConnected) return
            sound('clip.close', 0.4)
            const icon = deck.querySelector('svg') ?? deck
            animate(
              icon,
              [
                { transform: 'scale(1)' },
                { transform: 'scale(1.12)', offset: 0.35 },
                { transform: 'scale(1)' },
              ],
              t.catch,
            )
          },
        )
      })
    })
  }
  function draw(key: string, entries: readonly { el: HTMLElement; delay: number }[], prefs: Prefs073) {
    if (!entries.length) return
    run('draw/' + key, prefs, ({ sound, motion, animate }) => {
      sound('launch.paper', 0.18)
      if (!motion) return
      const lane = entries[0].el.closest<HTMLElement>('.hand')
      if (!lane) return
      const pile = pileCenter074(lane)
      const bounds = lane.getBoundingClientRect()
      const compact = bounds.width < 582 || innerHeight <= 540
      const visible = entries.flatMap(({ el, delay }) => {
        if (!el.isConnected || !el.matches('.card041')) return []
        const rect = el.getBoundingClientRect()
        if (!rect.width || !rect.height || rect.right <= bounds.left || rect.left >= bounds.right) return []
        const offset = drawOrigin074(
          { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
          pile,
          compact,
        )
        return [{ el, delay, offset }]
      })
      for (const { el, delay, offset } of visible) {
        animate(
          el,
          [
            {
              transform: 'translate(' + offset.x + 'px,' + offset.y + 'px) rotate(-2deg) scale(.97)',
              opacity: 0.84,
              easing: 'ease-out',
            },
            { transform: 'translateY(-1px)', opacity: 1, offset: 0.7 },
            { transform: 'none' },
          ],
          t.draw,
          Math.min(t.maxLag, Math.max(0, delay)),
        )
      }
    })
  }
  return { offer, collect, draw, stop }
}
