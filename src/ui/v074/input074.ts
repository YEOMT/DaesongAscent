import type { Prefs } from '../../app/preferences'

export type InputPrefs = Pick<Prefs, 'speed' | 'reduced'>

export function motionSpeed(prefs: InputPrefs) {
  if (
    !prefs.speed ||
    prefs.reduced ||
    typeof Element === 'undefined' ||
    typeof Element.prototype.animate !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return 0
  return prefs.speed
}

export function tilt074(dx: number) {
  return Math.max(-4, Math.min(4, dx / 18))
}

// Keep the frame inside the scroll clip, even with an exact five- or six-card fit.
type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>
export function liftGeometry(card: Box, lane: Box) {
  const w = card.right - card.left,
    h = card.bottom - card.top
  const side = Math.max(0, Math.min(card.left - lane.left, lane.right - card.right))
  const top = Math.max(0, card.top - lane.top)
  const vertical = Math.max(0, Math.min(top, lane.bottom - card.bottom))
  const extra = w && h ? Math.min(0.025, (2 * side) / w, (2 * vertical) / h) : 0
  return { zoom: 1 + extra, rise: Math.max(0, Math.min(5, top - (h * extra) / 2)) }
}

// The button is always stationary. Only measure its own box once on entry.
export function createLift074() {
  let owner: HTMLButtonElement | undefined
  function clear(node?: HTMLButtonElement) {
    if (!owner || (node && owner !== node)) return
    delete owner.dataset.lift074
    owner.style.removeProperty('--rise074')
    owner.style.removeProperty('--zoom074')
    owner = undefined
  }
  function pose(node: HTMLButtonElement, next: 'over' | 'press') {
    if (owner === node && node.dataset.lift074 === next) return
    const lane = node.parentElement
    if (!lane?.dataset.motion074) return
    const geometry =
      next === 'over' ? liftGeometry(node.getBoundingClientRect(), lane.getBoundingClientRect()) : undefined
    clear()
    owner = node
    if (geometry) {
      node.style.setProperty('--rise074', -geometry.rise + 'px')
      node.style.setProperty('--zoom074', String(geometry.zoom))
    }
    node.dataset.lift074 = next
  }
  return { clear, pose }
}
