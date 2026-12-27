import { effectiveCard, type RunCard } from '../core'
import { fixedLine } from '../core/ascent05'
import { rules05, rules07, rules06 } from './types'
import { normalDeck04 } from './pool04'

// Ordinary lines use the same mode-specific table as the combat engine.
// New cards either edit, save or explicitly write in action05. Reading an
// existing draft (KO20, KO11...) cannot bootstrap a deck with no producer.
const explicitAttack = new Set(['KO04', 'KO08', 'KO09', 'MU04', 'MU05', 'MU15', 'MU18'])
const explicitBlock = new Set(['KO07', 'MU02', 'MU06', 'MU09', 'MU13', 'MU16', 'MU19', 'MU20'])
export function manuscriptSources(deck: readonly RunCard[]) {
  const cards = deck.filter((c) => !c.temporary)
  const has = (...ids: string[]) => cards.some((c) => ids.includes(c.id))
  const part = has('TE01', 'TE04', 'TE05', 'TE07', 'TE09', 'TE16')
  const heat = has('SC01', 'SC04', 'SC05', 'SC18', 'EN_SC')
  let attack = false,
    block = false
  for (const c of cards) {
    if (c.type === 'pollution') continue
    if (explicitAttack.has(c.id) || (c.id === 'KO_SC' && heat) || c.id === 'EN06') attack = true
    if (explicitBlock.has(c.id) || (c.id === 'KO_TE' && part) || c.id === 'EN06') block = true
    if (c.type === 'fusion' || c.id === 'EN06' || (c.id === 'TE13' && !cards.some((c) => c.type === 'basic')))
      continue
    const ruleset = /^(HI|HO|ET|SO)/.test(c.id)
      ? rules07
      : c.id.startsWith('MA') || c.id.startsWith('AR')
        ? rules06
        : rules05
    const card = effectiveCard(c.id, c.upgrade, c.id === 'SC05' ? 'free' : undefined, ruleset)
    const line = fixedLine(card, 0)
    if (line?.kind === 'ATTACK') attack = true
    if (line?.kind === 'BLOCK') block = true
  }
  const open = attack || block
  attack ||= has('KO18')
  block ||= has('KO03')
  if (has('KO11') && (attack || block)) attack = block = true
  return { attack, block, open, any: attack || block, save: has('KO03', 'KO10', 'KO18') }
}

export function usable05(deck: readonly RunCard[]) {
  const cards = deck.filter((c) => !c.temporary && (c.type === 'basic' || c.type === 'subject'))
  const basic = cards.some((c) => c.type === 'basic')
  const part = cards.some((c) => ['TE01', 'TE04', 'TE05', 'TE07', 'TE09', 'TE16'].includes(c.id))
  const heat = cards.some((c) => ['SC01', 'SC04', 'SC05', 'SC18'].includes(c.id))
  return cards.filter((c) => {
    if (c.id === 'KO17') return manuscriptSources(deck).any
    if (c.id === 'TE13' || c.id === 'TE19') return basic
    if (['TE06', 'TE08', 'TE12'].includes(c.id)) return part
    if (c.id === 'SC07' || c.id === 'SC16') return heat
    return true
  })
}
export function normalDeck05(deck: readonly RunCard[]) {
  return normalDeck04(usable05(deck))
}
