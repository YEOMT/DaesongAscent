// WAAPI writer for confirmed, eligible, retained cards only. No game commands or sound.
import type { Group074 } from './handDelta074'
type Motion074 = { speed: 0 | 1 | 2; reduced: boolean }
export function createFeedback074() {
  const animations = new Set<Animation>()
  let last: string | undefined
  function stop() {
    for (const a of animations) a.cancel()
    animations.clear()
  }
  function play(lane: HTMLElement, key: string, groups: readonly Group074[], prefs: Motion074) {
    if (last === key) return
    stop()
    last = key
    const speed = prefs.speed
    if (
      !speed ||
      prefs.reduced ||
      !lane.isConnected ||
      document.hidden ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const nodes = new Map(
      Array.from(lane.querySelectorAll<HTMLElement>('[data-uid]'), (n) => [n.dataset.uid, n] as const),
    )
    const pulse = (node: HTMLElement | null, frames: Keyframe[], duration: number) => {
      if (!node?.isConnected || typeof node.animate !== 'function') return
      const animation = node.animate(frames, { duration: duration / speed, easing: 'ease-out' })
      animations.add(animation)
      const remove = () => animations.delete(animation)
      animation.oncancel = animation.onfinish = remove
    }
    for (const { uid, changes } of groups) {
      const button = nodes.get(uid)
      if (!button || button.dataset.poor === 'true' || button.dataset.choosing === 'true') continue
      const face = button.querySelector<HTMLElement>('.card041[data-mint074]')
      if (!face) continue
      let edge = false
      let secondaryHit = false
      const targets = new Set<string>()
      for (const c of changes) {
        if (c.kind === 'condition' || c.kind === 'unlock') edge = true
        if (c.kind === 'block' && c.after > c.before) targets.add('guard')
        if (c.kind === 'cost' && c.after < c.before) targets.add('price')
        if (c.kind === 'damage') {
          // Only a like-for-like, unambiguous gain gets a punch. No attack totals.
          const x = c.before,
            y = c.after
          const more = (a: readonly number[], b: readonly number[]) =>
            b.length > a.length || b.some((n, i) => n > a[i])
          const stable = (a: readonly number[], b: readonly number[]) =>
            a.length <= b.length && a.every((n, i) => b[i] >= n)
          if (
            stable(x.hits, y.hits) &&
            stable(x.all, y.all) &&
            (y.others ?? 0) >= (x.others ?? 0) &&
            (more(x.hits, y.hits) || more(x.all, y.all) || (y.others ?? 0) > (x.others ?? 0))
          ) {
            secondaryHit = y.hits.length > 0 && !more(x.hits, y.hits)
            targets.add('hit')
          }
        }
      }
      if (edge) {
        const art = face.querySelector<HTMLElement>('.ill')
        pulse(
          art,
          [
            { boxShadow: 'inset 0 0 0 0 transparent' },
            { boxShadow: 'inset 0 0 0 0.45em var(--accent074, var(--rim, #397479))', offset: 0.28 },
            { boxShadow: 'inset 0 0 0 0 transparent' },
          ],
          180,
        )
      }
      for (const tone of targets) {
        const price = tone === 'price'
        // A follow-up area hit (e.g. MU01) must not scale the unchanged first hit.
        const candidates = face.querySelectorAll<HTMLElement>(
          price ? '.price041, .cost08' : '[data-value074="' + tone + '"]',
        )
        const node = candidates[tone === 'hit' && secondaryHit ? 1 : 0]
        if (node)
          pulse(
            node,
            [
              { transform: 'scale(1)' },
              { transform: price ? 'scale(1.08)' : 'scale(1.12)', offset: 0.32 },
              { transform: 'scale(1)' },
            ],
            price ? 110 : 140,
          )
      }
    }
  }
  return {
    play,
    stop,
    reset: () => {
      stop()
      last = undefined
    },
  }
}
