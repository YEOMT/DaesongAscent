import { row094 } from '../content/cards094'
import { row093 } from '../content/cards093'
import { row092 } from '../content/cards092'
import graduation from '../data07/cards07.json'
import { courseSubject } from '../core'
import course from '../data05/cards05.json'
import festival from '../data06/cards06.json'
import { pool05 } from './pool05'
import { sample05, roll05 } from './map05'
import { expose } from './profile'
import { isStoryRun, type FestivalRun, type Subject07 } from './types'

// Frozen 04 grades. Those cards predate the numeric catalogue; the UI
// mappings are not imported into saved gameplay.
const gradeById = new Map<string, string>()
for (const id of 'EN01 EN05 EN06 EN09 EN11 EN12 EN13 EN15 SC03 SC04 SC05 SC06 SC09 SC10 SC11 SC14 TE01 TE02 TE04 TE05 TE07 TE09 TE11 TE14 PE01 PE05 PE06 PE07 PE09 PE11 PE14 PE16'.split(
  ' ',
))
  gradeById.set(id, '일반')
for (const id of 'EN02 EN08 EN18 EN19 SC01 SC13 SC16 SC19 TE08 TE15 TE16 TE19 PE02 PE17 PE18 PE19'.split(' '))
  gradeById.set(id, '희귀')
for (const id of ['EN03', 'EN20', 'SC12', 'SC20', 'TE12', 'TE20', 'PE08', 'PE20']) gradeById.set(id, '전설')
for (const id of 'EN04 EN07 EN10 EN14 EN16 EN17 SC02 SC07 SC08 SC15 SC17 SC18 TE03 TE06 TE10 TE13 TE17 TE18 PE03 PE04 PE10 PE12 PE13 PE15'.split(
  ' ',
))
  gradeById.set(id, '고급')
for (const c of [...course, ...festival, ...graduation]) gradeById.set(c.id, c.rarity)
export const rarity06 = (id: string) => gradeById.get(id) ?? '고급'
export function tier092(s: { ruleset: string }, id: string) {
  if (s.ruleset === 'run-0.9.4' && row094[id]) return row094[id].rarity
  return s.ruleset === 'run-0.9.3' && row093[id]
    ? row093[id].rarity
    : (s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && row092[id]
      ? row092[id].rarity
      : strictRarity(id)
}
export function strictRarity(id: string) {
  const tier = gradeById.get(id)
  if (!tier) throw new Error('등급이 없는 과목 카드 ' + id)
  return tier
}
const rare = (id: string) => ['희귀', '전설'].includes(rarity06(id))

export function olderFourth(s: FestivalRun) {
  for (let i = 0; i < 3; i++) {
    const index = (s.olderCursor + i) % 3
    const subject = s.enrolled[index]
    if (pool05(s, subject).length) {
      s.olderCursor = (index + 1) % 3
      ;(s.olderOffers as Subject07[]).push(subject)
      return subject
    }
  }
}

// Eligibility is checked once at entry and again before spending the refresh.
// None of these reads advances the cursor or consumes an unlock notification.
export function refreshable(s: FestivalRun) {
  return s.enrolled.every((k) => pool05(s, k).length >= 2)
}
export function pastChoices(s: FestivalRun) {
  const previous = s.normalOffer
  if (!previous) return []
  return previous.cards.filter((id) => {
    const k = courseSubject(id)
    return !!k && previous.chosen !== id && s.enrolled.some((v) => v === k) && pool05(s, k).includes(id)
  })
}

export function offerFourth(s: FestivalRun) {
  const slots = [...s.teachers, olderFourth(s)]
  const stream = { ...s, currentNode: 'fourth/' + s.rewards.filter((x) => x.period > 61).length }
  const pools = slots.map((k) => (k ? pool05(s, k) : []))
  const choices: string[] = []
  const prior = s.rewards.at(-1)?.cards ?? []
  const held = s.deck.filter((c) => !c.temporary && !c.copiedFrom).map((c) => c.id)
  // The fourth display after three ordinary-only proposals includes a rare
  // or legendary card if a legal one exists. Refresh does not tick this count.
  const eligible = pools.flatMap((pool, i) => (pool.some(rare) ? [i] : []))
  const guarantee =
    s.rareDrought >= 3 && eligible.length ? eligible[roll05(stream, 'guarantee', 0, eligible.length)] : -1
  for (const [i, pool] of pools.entries()) {
    let options = pool.filter((id) => !choices.includes(id))
    if (i === guarantee) options = options.filter(rare)
    const prefer = (fn: (id: string) => boolean) => {
      const subset = options.filter(fn)
      if (subset.length) options = subset
    }
    const priority = s.remainingPriority.find((id) => options.includes(id))
    if (priority && !choices.some((id) => s.remainingPriority.includes(id))) options = [priority]
    prefer((id) => !held.includes(id))
    prefer((id) => !prior.includes(id))
    choices.push(options.length ? options[roll05(stream, 'offer', i, options.length)] : 'VOUCHER-' + i)
  }
  s.rareDrought = choices.some(rare) ? 0 : s.rareDrought + 1
  return sample05(stream, 'display', choices, 3)
}

export function reroll06(s: FestivalRun, offerId: string) {
  const old = s.offer
  if (
    !s.reroll ||
    s.phase !== 'REWARD' ||
    !old ||
    old.id !== offerId ||
    s.stage !== 4 ||
    s.floor !== old.period
  )
    return false
  const cards: string[] = []
  const rare = (id: string) => ['희귀', '전설'].includes(tier092(s, id))
  for (const [i, id] of old.cards.entries()) {
    const subject = courseSubject(id) as Subject07 | undefined
    if (!subject) return false
    let choices = pool05(s, subject).filter((k) => !old.cards.includes(k) && !cards.includes(k))
    const matching = choices.filter((k) => tier092(s, k) === tier092(s, id))
    if (matching.length) choices = matching
    else if (rare(id) && choices.some(rare)) choices = choices.filter(rare)
    if (!choices.length) return false
    cards.push(choices[roll05(s, 'event/reroll', i, choices.length)])
  }
  if (old.cards.some(rare) && !cards.some(rare)) {
    for (let i = 0; i < cards.length; i++) {
      const options = pool05(s, courseSubject(cards[i])!).filter((id) => rare(id) && !old.cards.includes(id))
      if (options.length) {
        cards[i] = sample05(s, 'event/rare', options, 1)[0]
        break
      }
    }
  }
  s.offer = {
    id: old.id + '-again',
    period: s.period,
    cards,
    ...(isStoryRun(s) ? { key: old.key, tiers: cards.map((id) => tier092(s, id)) } : {}),
  }
  delete s.reroll
  expose(s, cards)
  return true
}
