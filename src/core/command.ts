import { effectiveCard } from '../content'
import type { CombatState, Command, ErrorCode } from './types'

// An empty list means that spend must be absent. [0] requires explicit zero.
export function choices(s: CombatState, uid: string): number[] {
  const { id, upgrade } = s.cards[uid]
  const [op, , , cap] = effectiveCard(id, upgrade).ops[0]
  if (op === 'launch') return [0, 1, 2].slice(0, Math.min(cap, s.student.parts) + 1)
  if (op === 'cool') return s.student.heat ? [0, 1] : [0]
  return []
}

export function validate(s: CombatState, c: Command): ErrorCode | undefined {
  if (s.phase !== 'PLAYER') return 'PHASE'
  if (c.rev !== s.rev) return 'STALE'
  if (c.kind === 'END_TURN') return
  if (c.kind !== 'PLAY' || !s.hand.includes(c.uid)) return 'NOT_IN_HAND'
  const { id, upgrade } = s.cards[c.uid]
  if (effectiveCard(id, upgrade).kind === 'BY_MODE') {
    if (c.mode !== 'keep' && c.mode !== 'convert') return 'CHOICE'
  } else if ('mode' in c) return 'CHOICE'
  const card = effectiveCard(id, upgrade, c.mode)
  if (card.target === 'one') {
    if (!s.enemies.some((e) => e.instanceId === c.target && e.hp > 0)) return 'TARGET'
  } else if ('target' in c) return 'TARGET'
  const valid = choices(s, c.uid)
  if (valid.length ? c.spend === undefined || !valid.includes(c.spend) : 'spend' in c) return 'CHOICE'
  const p = s.student
  if (card.cost > p.energy) return 'ENERGY'
  if (card.ops.some(([op, value]) => op === 'pay' && p.hp <= value)) return 'HP_COST'
  for (const [op] of card.ops) {
    if (
      (op === 'release' && !p.block) ||
      (op === 'amplify' && !p.amplifiable) ||
      (op === 'prime' && p.primed) ||
      (op === 'counter' && p.counter) ||
      (op === 'reserve' && p.reserve)
    )
      return 'CONDITION'
  }
}

// Enumerate candidates in hand, slot, spend order. The same validator handles
// UI commands and generated commands, including affordability and conditions.
export function playOptions(s: CombatState, onlyUid?: string): Command[] {
  const result: Command[] = []
  for (const uid of s.hand) {
    if (onlyUid !== undefined && uid !== onlyUid) continue
    const physical = s.cards[uid]
    const card = effectiveCard(physical.id, physical.upgrade)
    if (card.kind === 'BY_MODE') {
      result.push({ kind: 'PLAY', rev: s.rev, uid, mode: 'keep' })
      for (const enemy of s.enemies) {
        if (enemy.hp)
          result.push({ kind: 'PLAY', rev: s.rev, uid, mode: 'convert', target: enemy.instanceId })
      }
      continue
    }
    const targets =
      card.target === 'one' ? s.enemies.filter((e) => e.hp).map((e) => e.instanceId) : [undefined]
    const spending = choices(s, uid)
    for (const target of targets) {
      const c: Command = { kind: 'PLAY', rev: s.rev, uid, ...(target ? { target } : {}) }
      if (spending.length) {
        for (const spend of spending) result.push({ ...c, spend })
      } else result.push(c)
    }
  }
  return result
}
