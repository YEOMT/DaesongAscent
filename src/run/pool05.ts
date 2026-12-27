import { pairs05 } from '../content/advanced'
import { base } from '../content'
import { manuscriptSources, usable05 } from './capabilities05'
import { effectiveCard, type RunCard } from '../core'
import course from '../data05/cards05.json'
import { roll05, sample05 } from './map05'
import { cardTable } from './profile'
import { partner04, pool04, relicReady } from './pool04'
import { qualified, normal } from './term'
import type { Run05, Subject05 } from './types'

const allPairs = Object.values(pairs05)
function inPair(id: string) {
  return pairs05[id].subjects as Subject05[]
}
export function linkOptions05(s: Run05, pending?: Subject05) {
  return allPairs
    .filter((p) =>
      inPair(p.id).every((k) => k === pending || (s.enrolled.includes(k) && qualified(s.deck, k) > 0)),
    )
    .map((p) => p.id)
}
export function fusionOptions05(s: Run05) {
  return s.stage === 1 || !s.currentTeacher
    ? []
    : allPairs
        .filter(
          (p) =>
            inPair(p.id).includes(s.currentTeacher!) && inPair(p.id).every((k) => s.enrolled.includes(k)),
        )
        .map((p) => p.id)
}
export function canCraft05(s: Run05, pair: string) {
  return (
    !s.projectUsed &&
    fusionOptions05(s).includes(pair) &&
    !s.madePairs.includes(pair) &&
    inPair(pair).every((k) => qualified(s.deck, k) >= 2)
  )
}
export function refreshLink05(s: Run05) {
  s.activeLink = s.selectedLink && linkOptions05(s).includes(s.selectedLink) ? s.selectedLink : false
}
export function partner05(s: Run05) {
  return course.find((c) => c.id === s.starterId)?.openingCandidate ?? partner04(s)
}

export function pool05(s: Run05, k: Subject05, deck = s.deck) {
  if (k !== 'KO' && k !== 'MU') return pool04(s, k, deck)
  return s.unlockedCardIds.filter((id) => id.startsWith(k) && (id !== 'KO17' || manuscriptSources(deck).any))
}
export function availableCards05(s: Run05, subjects = s.enrolled) {
  return subjects.flatMap((k) => pool05(s, k))
}
export const legendary05 = (id: string) =>
  ['EN03', 'EN20', 'SC12', 'SC20', 'TE12', 'TE20', 'PE08', 'PE20'].includes(id) ||
  course.some((c) => c.id === id && c.rarity === '전설')

export function relicReady05(s: Run05, id: string) {
  if (!s.unlockedRelicIds.includes(id)) return false
  const canUse = (...ids: string[]) => s.deck.some((c) => !c.temporary && ids.includes(c.id))
  const ko = s.enrolled.includes('KO'),
    mu = s.enrolled.includes('MU')
  if (!/^R(?:2[5-9]|30)$/.test(id)) return relicReady(s, id)
  const lines = manuscriptSources(s.deck)
  const legal = usable05(s.deck).map((c) => ({
    c,
    card: effectiveCard(c.id, c.upgrade, undefined, s.ruleset),
  }))
  const affordable = (n: number, except?: RunCard) =>
    legal
      .filter((x) => x.c !== except)
      .map((x) => x.card.cost)
      .sort((a, b) => a - b)
      .slice(0, n)
      .reduce((a, b) => a + b, 0)
  switch (id) {
    case 'R25':
      return (
        ko &&
        lines.any &&
        (canUse('KO01', 'KO12', 'KO13', 'KO17', 'KO19', 'KO20', 'KO_EN', 'KO_PE', 'KO_MU') ||
          (lines.attack && canUse('KO02', 'KO16')) ||
          (lines.block && canUse('KO05')) ||
          ((lines.save || s.relics.includes('R27')) && canUse('KO06', 'KO14')))
      )
    case 'R26':
      return ko && lines.attack && canUse('KO02', 'KO12', 'KO19', 'KO_EN', 'KO_MU')
    case 'R27':
      return ko && lines.open
    case 'R28':
      return (
        mu &&
        legal.length >= 3 &&
        legal.some(
          ({ card, c }) =>
            (card.kind === 'ATTACK' || card.kind === 'BY_MODE') &&
            card.cost + affordable(2, c) <= base.energy,
        )
      )
    case 'R29':
      return mu && legal.length >= 2 && affordable(2) <= base.energy
    case 'R30':
      return (
        mu &&
        legal.some(
          ({ c, card }) =>
            c.subject &&
            s.enrolled.includes(c.subject) &&
            legal.some(
              (x) =>
                x.c.subject &&
                x.c.subject !== c.subject &&
                s.enrolled.includes(x.c.subject) &&
                card.cost + x.card.cost <= base.energy,
            ),
        )
      )
    default:
      return false
  }
}
export function relicPool05(s: Run05) {
  return s.unlockedRelicIds.filter((id) => !s.relics.includes(id) && relicReady05(s, id))
}
export function drawRelics05(s: Run05, count = 2) {
  const pool = relicPool05(s)
  const priority = s.remainingPriority.find((id) => pool.includes(id))
  return priority
    ? [
        priority,
        ...sample05(
          s,
          'relic',
          pool.filter((id) => id !== priority),
          count - 1,
        ),
      ]
    : sample05(s, 'relic', pool, count)
}
const style = (id: string) => cardTable[id]?.build ?? course.find((c) => c.id === id)?.role

// The alternating slot advances on proposal, including declined rewards.
function older(s: Run05) {
  const available = s.enrolled.slice(0, -1).filter((k) => pool05(s, k).length)
  const alternate = available.find((k) => k !== s.olderOffers.at(-1)) ?? available[0]
  if (available.length === 2 && s.olderOffers.length >= 2 && s.olderOffers.at(-1) === s.olderOffers.at(-2))
    return alternate
  const linked = s.activeLink && inPair(s.activeLink)
  const prefer = available.find(
    (k) =>
      linked &&
      linked.includes(k) &&
      linked.includes(s.currentTeacher!) &&
      !s.prioritized.includes(k) &&
      qualified(s.deck, k) === 1,
  )
  if (prefer) s.prioritized.push(prefer)
  return prefer ?? alternate
}
export function offer05(s: Run05) {
  const ordinal = s.rewards.filter((r) => r.period > (s.stage - 1) * 20).length + 1
  const prior = s.stage === 1 ? s.currentTeacher : older(s)
  if (s.stage !== 1 && prior) s.olderOffers.push(prior)
  const stream = { ...s, currentNode: 'reward/' + ordinal }
  const choices: string[] = []
  const held = new Set(s.deck.filter((c) => normal(c) && !c.copiedFrom).map((c) => c.id))
  const previous = ordinal === 1 ? [] : s.rewards.at(-1)!.cards
  for (const [i, k] of [s.currentTeacher, s.currentTeacher, prior].entries()) {
    let pool = k ? pool05(s, k).filter((id) => !choices.includes(id)) : []
    if (!pool.length) {
      choices.push('VOUCHER-' + i)
      continue
    }
    const prefer = (test: (id: string) => boolean) => {
      const selected = pool.filter(test)
      if (selected.length) pool = selected
    }
    if (ordinal === 1 && i === 0) prefer((id) => id === partner05(s))
    if (i === 1) prefer((id) => style(id) !== style(choices[0]))
    if (i === 2 && k !== s.currentTeacher) prefer((id) => !held.has(id))
    const fresh = s.remainingPriority.find((id) => pool.includes(id))
    if (fresh && !choices.some((id) => s.remainingPriority.includes(id))) pool = [fresh]
    prefer((id) => !held.has(id))
    prefer((id) => !previous.includes(id))
    choices.push(pool[roll05(stream, 'candidate', i, pool.length)])
  }
  return sample05(stream, 'display', choices, choices.length)
}
