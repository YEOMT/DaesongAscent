import { roll05 as roll094 } from './map05'
import { relicRoll094 } from './weights094'
import { is091 } from './types'
import { relicEligible091 } from './eligibility091'
import dawn from '../data07/cards07.json'
import { dawnRelic, poisonSource } from './capabilities07'
import { pairs05, pairs06, pairs07 } from '../content/advanced'
import { partner08, partner092, partner093, partner094 } from './unlock08'
import { manuscriptSources, usable05 } from './capabilities05'
import { effectiveCard } from '../core'
import course from '../data05/cards05.json'
import { roll05, sample05 } from './map05'
import { cardTable } from './profile'
import { partner04, pool04, relicReady } from './pool04'
import { qualified, normal } from './term'
import { isFestivalRun, is07, is08, is09, type PageRun, type Subject07 } from './types'
import { pool09, relicEligible09 } from './eligibility09'
import additions from '../data06/cards06.json'
import { festivalRelic, hasExpensive, payable } from './capabilities06'

const allPairs = (s: PageRun) =>
  Object.values(is07(s) ? pairs07 : isFestivalRun(s) ? pairs06 : pairs05).filter(
    (p) => !is08(s) || s.unlock08.fusions.includes(p.id),
  )
function inPair(id: string) {
  return pairs07[id].subjects as Subject07[]
}
export function linkOptions05(s: PageRun, pending?: Subject07 | readonly Subject07[]) {
  return allPairs(s)
    .filter((p) =>
      inPair(p.id).every(
        (k) =>
          (Array.isArray(pending) ? pending.includes(k) : k === pending) ||
          (s.enrolled.some((x) => x === k) && qualified(s.deck, k) > 0),
      ),
    )
    .map((p) => p.id)
}
export function fusionOptions05(s: PageRun) {
  return s.stage === 1 || !s.currentTeacher
    ? []
    : allPairs(s)
        .filter(
          (p) =>
            inPair(p.id).some((k) =>
              s.stage === 5
                ? k === s.major && !s.madePairs.includes(p.id)
                : isFestivalRun(s) && s.stage === 4
                  ? s.teachers.some((subject) => subject === k)
                  : k === s.currentTeacher,
            ) && inPair(p.id).every((k) => s.enrolled.some((x) => x === k)),
        )
        .map((p) => p.id)
}
export function canCraft05(s: PageRun, pair: string) {
  return (
    !s.projectUsed &&
    fusionOptions05(s).includes(pair) &&
    !s.madePairs.includes(pair) &&
    inPair(pair).every((k) => qualified(s.deck, k) >= 2)
  )
}
export function refreshLink05(s: PageRun) {
  s.activeLink = s.selectedLink && linkOptions05(s).includes(s.selectedLink) ? s.selectedLink : false
}
export function partner05(s: PageRun) {
  if (s.ruleset === 'run-0.9.4' && s.starterId) return partner094(s.starterId) ?? ''
  if (s.ruleset === 'run-0.9.3' && s.starterId) return partner093(s.starterId) ?? ''
  if (s.ruleset === 'run-0.9.2' && s.starterId) return partner092(s.starterId) ?? ''
  if (is08(s) && s.starterId && (is09(s) || s.starterId !== 'TE05')) return partner08(s.starterId) ?? ''
  return (
    dawn.find((c) => c.id === s.starterId)?.openingCandidate ??
    additions.find((c) => c.id === s.starterId)?.openingCandidate ??
    course.find((c) => c.id === s.starterId)?.openingCandidate ??
    partner04(s)
  )
}

export function pool05(s: PageRun, k: Subject07, deck = s.deck) {
  if (is09(s)) return pool09(s, k, deck)
  if (is08(s) && (!s.enrolled.includes(k) || !s.unlock08.subjects.includes(k))) return []
  if (k === 'HI' || k === 'HO' || k === 'SO' || k === 'ET')
    return is07(s)
      ? s.unlockedCardIds.filter((id) => id.startsWith(k) && (id !== 'HI05' || poisonSource(deck)))
      : []
  if (k === 'MA' || k === 'AR')
    return isFestivalRun(s)
      ? s.unlockedCardIds.filter((id) => id.startsWith(k) && (id !== 'MA12' || hasExpensive(deck, s.hp)))
      : []
  if (k !== 'KO' && k !== 'MU') return pool04(s, k, deck)
  return s.unlockedCardIds.filter((id) => id.startsWith(k) && (id !== 'KO17' || manuscriptSources(deck).any))
}
export function availableCards05(s: PageRun, subjects: readonly Subject07[] = s.enrolled) {
  return subjects.flatMap((k) => pool05(s, k))
}
export const legendary05 = (id: string) =>
  ['EN03', 'EN20', 'SC12', 'SC20', 'TE12', 'TE20', 'PE08', 'PE20'].includes(id) ||
  dawn.some((c) => c.id === id && c.rarity === '전설') ||
  additions.some((c) => c.id === id && c.rarity === '전설') ||
  course.some((c) => c.id === id && c.rarity === '전설')

export function relicReady05(s: PageRun, id: string) {
  if (!s.unlockedRelicIds.includes(id)) return false
  if (is091(s)) return relicEligible091(s, id)
  if (is09(s)) return relicEligible09(s, id)
  if (is07(s)) {
    const key = Number(id.slice(1))
    if (!/^R\d{2}$/.test(id) || key < 1 || key > 48) return false
    if (key >= 37) return dawnRelic(s, id)
    if (
      key >= 7 &&
      key <= 18 &&
      !s.enrolled.includes((['EN', 'SC', 'TE', 'PE'] as const)[Math.floor((key - 7) / 3)])
    )
      return false
  }
  if (isFestivalRun(s) && /^R3[1-6]$/.test(id)) return festivalRelic(s, id)
  const canUse = (...ids: string[]) => s.deck.some((c) => !c.temporary && ids.includes(c.id))
  const ko = s.enrolled.includes('KO'),
    mu = s.enrolled.includes('MU')
  if (!/^R(?:2[5-9]|30)$/.test(id)) return relicReady(s, id)
  const lines = manuscriptSources(s.deck)
  const legal = usable05(s.deck).map((c) => ({
    c,
    card: effectiveCard(c.id, c.upgrade, undefined, s.ruleset),
  }))
  function combination(n: number, last?: (typeof legal)[number]) {
    const cheapest = legal
      .filter((x) => x !== last)
      .sort((a, b) => a.card.cost - b.card.cost)
      .slice(0, n)
    return payable(
      s,
      [...cheapest, ...(last ? [last] : [])].map((x) => x.card),
    )
  }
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
        legal.some((x) => (x.card.kind === 'ATTACK' || x.card.kind === 'BY_MODE') && combination(2, x))
      )
    case 'R29':
      return mu && legal.length >= 2 && combination(2)
    case 'R30':
      return (
        mu &&
        legal.some(
          ({ c, card }) =>
            c.subject &&
            s.enrolled.some((k) => k === c.subject) &&
            legal.some(
              (x) =>
                x.c.subject &&
                x.c.subject !== c.subject &&
                s.enrolled.some((k) => k === x.c.subject) &&
                payable(s, [card, x.card]),
            ),
        )
      )
    default:
      return false
  }
}
export function relicPool05(s: PageRun) {
  return s.unlockedRelicIds.filter((id) => !s.relics.includes(id) && relicReady05(s, id))
}
export function drawRelics05(s: PageRun, count = 2) {
  const pool = relicPool05(s)
  const priority = s.remainingPriority.find((id) => pool.includes(id))
  if (s.ruleset === 'run-0.9.4' && pool.some((id) => ['R78', 'R79', 'R80'].includes(id))) {
    const chosen = priority ? [priority] : []
    while (chosen.length < count && chosen.length < pool.length) {
      const left = pool.filter((id) => !chosen.includes(id))
      chosen.push(
        relicRoll094(
          left,
          (id) => id,
          (n) => roll094(s, 'relic', chosen.length, n),
        ),
      )
    }
    return chosen
  }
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
export const build05 = (id: string) =>
  cardTable[id]?.build ??
  dawn.find((c) => c.id === id)?.build ??
  additions.find((c) => c.id === id)?.build ??
  course.find((c) => c.id === id)?.role

// The alternating slot advances on proposal, including declined rewards.
export function older05(s: PageRun) {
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
      !s.prioritized.some((x) => x === k) &&
      qualified(s.deck, k) === 1,
  )
  if (prefer) (s.prioritized as Subject07[]).push(prefer)
  return prefer ?? alternate
}
export function offer05(s: PageRun) {
  const ordinal = s.rewards.filter((r) => r.period > (s.stage - 1) * 20).length + 1
  const prior = s.stage === 1 ? s.currentTeacher : older05(s)
  if (s.stage !== 1 && prior) (s.olderOffers as Subject07[]).push(prior)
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
    if (i === 1) prefer((id) => build05(id) !== build05(choices[0]))
    if (i === 2 && k !== s.currentTeacher) prefer((id) => !held.has(id))
    const fresh = s.remainingPriority.find((id) => pool.includes(id))
    if (fresh && !choices.some((id) => s.remainingPriority.includes(id))) pool = [fresh]
    prefer((id) => !held.has(id))
    prefer((id) => !previous.includes(id))
    choices.push(pool[roll05(stream, 'candidate', i, pool.length)])
  }
  return sample05(stream, 'display', choices, choices.length)
}
