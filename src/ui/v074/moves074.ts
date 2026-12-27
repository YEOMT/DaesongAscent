import type { CombatEvent } from '../../core'

export type Departure074 = { uid: string; played: boolean; to: 'discard' | 'exhaust' }

// Both playing a card and choosing one to discard can move it to resolving.
// Stop at its first destination, even if this command later shuffles it back.
export function departures074(events: readonly CombatEvent[]): Departure074[] {
  const played = new Set<string>()
  const resolving = new Set<string>()
  const left = new Set<string>()
  const paths: Departure074[] = []
  for (const e of events) {
    if (e.type === 'CARD_PLAYED') played.add(e.uid)
    if (e.type !== 'CARD_MOVED') continue
    const { uid, from, to } = e
    if (from === 'hand' && !left.has(uid)) {
      left.add(uid)
      if (to === 'resolving') resolving.add(uid)
    } else if (from !== 'resolving' || !resolving.delete(uid)) continue
    if (to === 'discard' || to === 'exhaust') paths.push({ uid, played: played.has(uid), to })
  }
  return paths
}

export type Point074 = { x: number; y: number }
export function drawOrigin074(target: Point074, pile: Point074 | undefined, compact: boolean) {
  if (!pile) return { x: -6, y: 7 }
  const dx = pile.x - target.x,
    dy = pile.y - target.y
  const factor = Math.min(1, (compact ? 12 : 24) / (Math.hypot(dx, dy) || 1))
  return { x: dx * factor, y: dy * factor }
}

export function pileCenter074(lane: HTMLElement) {
  const pile = lane.closest('.battle')?.querySelector<HTMLElement>('[data-pile="discard"]')
  if (!pile) return
  const box = pile.getBoundingClientRect()
  if (
    !box.width ||
    !box.height ||
    box.bottom <= 0 ||
    box.right <= 0 ||
    box.top >= innerHeight ||
    box.left >= innerWidth
  )
    return
  const style = getComputedStyle(pile)
  if (style.visibility === 'hidden' || style.opacity === '0') return
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

export type Lane074 = { left: number; width: number; scroll: number; cards: Map<string, number> }
export function slides074(previous: Lane074, next: Lane074, excluded: ReadonlySet<string>) {
  const slides: { uid: string; dx: number }[] = []
  if (previous.scroll !== next.scroll || previous.width !== next.width || previous.left !== next.left)
    return slides
  for (const [uid, x] of next.cards) {
    const old = previous.cards.get(uid)
    if (old !== undefined && Math.abs(old - x) > 1 && !excluded.has(uid)) slides.push({ uid, dx: old - x })
  }
  return slides
}
