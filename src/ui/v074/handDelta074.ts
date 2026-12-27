// Pure presentation state. Do not persist this cursor or feed it into combat.
export interface Direct074 {
  readonly hits: readonly number[]
  readonly all: readonly number[]
  readonly others?: number
}
export interface Card074 {
  readonly uid: string
  readonly id: string
  readonly cost: number
  readonly playable: boolean
  readonly condition?: boolean
  readonly damage?: Direct074
  readonly block?: number
}
export interface Snapshot074 {
  readonly battleKey: string
  readonly rev: number
  readonly cards: readonly Card074[]
}

export type Change074 =
  | { kind: 'condition' | 'unlock'; before: false; after: true }
  | { kind: 'block' | 'cost'; before: number; after: number }
  | { kind: 'damage'; before: Direct074; after: Direct074 }

export interface Group074 {
  uid: string
  changes: Change074[]
}
type Event074 = { type: string; uid?: string; from?: string; to?: string }
export type Input074 =
  | { kind: 'aim' | 'cancel' | 'selection' | 'drawFrame' | 'preview' }
  | { kind: 'baseline' | 'restore'; snapshot: Snapshot074 }
  | { kind: 'commit'; snapshot: Snapshot074; events: readonly Event074[]; silent?: boolean }

function sameHits(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

function changesFor(a: Card074, b: Card074): Change074[] {
  const changes: Change074[] = []
  if (b.playable && a.condition === false && b.condition === true)
    changes.push({ kind: 'condition', before: false, after: true })
  if (!a.playable && b.playable) changes.push({ kind: 'unlock', before: false, after: true })
  const x = a.damage
  const y = b.damage
  if (x && y && (!sameHits(x.hits, y.hits) || !sameHits(x.all, y.all) || (x.others ?? 0) !== (y.others ?? 0)))
    changes.push({ kind: 'damage', before: x, after: y })
  if (a.block !== undefined && b.block !== undefined && a.block !== b.block)
    changes.push({ kind: 'block', before: a.block, after: b.block })
  if (a.cost !== b.cost) changes.push({ kind: 'cost', before: a.cost, after: b.cost })
  return changes
}

// Pass a fresh, immutable projection at each accepted combat revision.
// Non-authoritative frames cannot change the baseline. Restore resets it explicitly.
export function reduceHand074(
  previous: Snapshot074 | undefined,
  input: Input074,
): {
  cursor: Snapshot074 | undefined
  groups: Group074[]
} {
  const groups: Group074[] = []
  if (!('snapshot' in input)) return { cursor: previous, groups }
  const cursor = input.snapshot
  if (input.kind !== 'commit' || !previous || cursor.battleKey !== previous.battleKey)
    return { cursor, groups }
  if (cursor.rev <= previous.rev) return { cursor: previous, groups }
  if (input.silent || cursor.rev !== previous.rev + 1) return { cursor, groups }

  const retained = new Map(previous.cards.map((c) => [c.uid, c]))
  for (const e of input.events) {
    if (
      e.uid !== undefined &&
      (e.type === 'DRAW' ||
        e.type === 'CARD_PLAYED' ||
        (e.type === 'CARD_MOVED' && (e.from === 'hand' || e.to === 'hand')))
    )
      retained.delete(e.uid)
  }
  for (const card of cursor.cards) {
    const old = retained.get(card.uid)
    if (!old || old.id !== card.id) continue
    const changes = changesFor(old, card)
    if (changes.length) groups.push({ uid: card.uid, changes })
    retained.delete(card.uid)
  }
  return { cursor, groups }
}
