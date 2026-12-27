import {
  isVisitorMove,
  shell,
  visitorRules,
  moveNames,
  visitors,
  type VisitorMove,
} from '../content/visitors'
import { playOptions, validate } from './command'
import { runRuleset05 } from '../content/course'
import type { CombatState, Enemy } from './types'

// Counters are tied to the enemy instance, never a global turn or card name.
export function prepareVisitors(s: CombatState) {
  for (const e of s.enemies) {
    if (!e.hp || !isVisitorMove(e.intent)) continue
    if (e.intent !== 'speed') delete e.fare
    delete e.marked
    delete e.tally
    if (e.intent === 'bookmark') {
      const playable = playOptions(s).find((c) => c.kind === 'PLAY' && !validate(s, c))
      if (playable?.kind === 'PLAY') e.marked = playable.uid
    }
  }
}
export function countContact(e: Enemy, damage: number) {
  if (e.intent === 'shred') e.tally = Math.min(2, (e.tally ?? 0) + 1)
  if (e.intent === 'mirror') e.tally = Math.max(e.tally ?? 0, damage)
}
export function countCard(s: CombatState, uid: string, attack: boolean, cost: number) {
  let bonus = false
  for (const e of s.enemies) {
    if (!e.hp) continue
    if (e.intent === 'sting' && attack) e.tally = Math.min(4, (e.tally ?? 0) + 1)
    if (e.intent === 'meter' && s.ruleset !== runRuleset05) e.fare = (e.fare ?? 0) + cost
    if (e.intent === 'bookmark' && e.marked === uid) {
      delete e.marked
      bonus = true
    }
  }
  return bonus
}
// Projected plays supply only public counts, never identities from a future draw.
export interface IntentCounts {
  handCount?: number
  playedCount?: number
}

export function visitorPlan(
  s: CombatState,
  e: Enemy,
  m: VisitorMove,
  normal: number[],
  counts?: IntentCounts,
) {
  let hits = normal,
    block = 0,
    next = 0,
    cancelled = false
  const n = e.tally ?? 0
  switch (m) {
    case 'crust':
      if (!e.block) hits = [4]
      break
    case 'simmer':
      block = shell
      break
    case 'slide':
      if (e.fallen) {
        hits = []
        cancelled = true
      }
      break
    case 'shred':
      hits = normal.slice(n)
      break
    case 'sweep':
      hits = [normal[0] + 3 * Math.min(4, counts?.handCount ?? s.hand.length)]
      break
    case 'dust':
      block = 5
      break
    case 'bookmark':
      if (!e.marked) hits = [6]
      break
    case 'pledge':
      if (s.student.energy > 0) hits = [5]
      break
    case 'rally':
      if (s.student.energy === 0) hits = [5]
      break
    case 'sting':
      hits = Array<number>(1 + n).fill(normal[0])
      break
    case 'mirror':
      hits = [Math.min(24, normal[0] + n)]
      break
    case 'meter':
      next = s.ruleset === runRuleset05 ? 12 : visitors.taxi.moves.speed[0] + 4 * (e.fare ?? 0)
      break
    case 'speed':
      hits =
        s.ruleset === runRuleset05
          ? [Math.min(24, 12 + Math.max(0, (counts?.playedCount ?? s.played.length) - 2) * 4)]
          : [normal[0] + 4 * (e.fare ?? 0)]
      break
    case 'chalk':
      if (s.ruleset !== runRuleset05 && (counts?.playedCount ?? s.played.length) === 3) hits = [24]
      break
    case 'cushion':
      if (s.ruleset === runRuleset05) hits = normal.slice(Math.min(2, s.student.attacks ?? 0))
      else if ((counts?.playedCount ?? s.played.length) === 3) hits = [4]
      break
  }
  return { base: hits, block, next, cancelled }
}
export function visitorSequence(id: keyof typeof visitors) {
  return visitors[id].loop.map((m) => ({ key: m, title: moveNames[m], rule: visitorRules[m] }))
}
