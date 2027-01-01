import { courseSubject, effectiveCard, type RunCard } from '../core'
import { firstOffers, offer } from './offers'
import type { Run03, PageRun, Subject07, Subject } from './types'
import {
  rules03,
  rules04,
  rules05,
  rules06,
  rules07,
  rules071,
  rules08,
  is09,
  rules09,
  rules091,
  isProfileRun,
  is04,
} from './types'
import { normalDeck05 } from './capabilities05'
import { isTrial09, trialOffer09, validDeck09 } from './eligibility09'
import { normalDeck04, offer04, triggerReady04 } from './pool04'

const pollution = new Set(['MED', 'CRAMP', 'BURNT', 'BLANK'])
const pairs: Record<string, string> = {
  'EN+TE': 'TE_EN',
  'PE+SC': 'SC_PE',
  'SC+TE': 'TE_SC',
  'EN+SC': 'EN_SC',
  'PE+TE': 'TE_PE',
  'EN+PE': 'EN_PE',
}
const payment = ['SC05', 'SC04', 'SC01']
const defense = ['BA02', 'EN04', 'EN05', 'EN06', 'EN08', 'TE01', 'TE03']
const triggers: Record<string, string[]> = {
  TE_EN: defense,
  SC_PE: payment,
  TE_SC: payment,
  EN_SC: payment,
  TE_PE: ['TE05'],
  EN_PE: ['EN04'],
}

export function addCard(
  s: Run03 | PageRun,
  id: string,
  source: string | number,
  upgrade: 0 | 1 = 0,
  meta: Pick<RunCard, 'copiedFrom' | 'groupId' | 'temporary'> = {},
) {
  const uid = 'r' + String(s.nextUid++).padStart(3, '0')
  const type = id.startsWith('BA')
    ? 'basic'
    : pollution.has(id)
      ? 'pollution'
      : id.includes('_')
        ? 'fusion'
        : 'subject'
  const subject = isProfileRun(s) ? courseSubject(id) : (id.slice(0, 2) as Subject)
  if (type === 'subject' && isProfileRun(s)) {
    if (!subject || (is09(s) && !s.enrolled.includes(subject))) throw Error('이 등반에 없는 과목 카드입니다.')
    if (is09(s) && meta.copiedFrom) {
      const parent = s.deck.find((c) => c.uid === meta.copiedFrom && c.id === id)
      if (!parent) throw Error('복사할 원본이 없습니다.')
      if (isTrial09(parent)) source = parent.source!
      else if (!s.unlockedCardIds.includes(id)) throw Error('해금하지 않은 카드입니다.')
    } else if (!s.unlockedCardIds.includes(id)) {
      if (!is09(s) || source !== s.floor || !trialOffer09(s, id))
        throw Error('이 등반에 없는 과목 카드입니다.')
      source = 'trial09/' + s.offer!.key
    }
  }
  s.deck = [
    ...s.deck,
    { id, baseId: id, type, uid, source, upgrade, ...(type === 'subject' ? { subject } : {}), ...meta },
  ]
  return uid
}
export const normal = (c: RunCard) => !c.temporary && (c.type === 'basic' || c.type === 'subject')
const original = (c: RunCard) => c.type === 'subject' && !c.copiedFrom && !c.temporary && !isTrial09(c)
export function qualified(deck: readonly RunCard[], subject: Subject07) {
  return new Set(deck.filter((c) => original(c) && c.subject === subject).map((c) => c.baseId ?? c.id)).size
}
export function validDeck(deck: readonly RunCard[], ruleset: string = rules03) {
  if (
    ruleset === rules09 ||
    ruleset === rules091 ||
    ruleset === 'run-0.9.2' ||
    ruleset === 'run-0.9.3' ||
    ruleset === 'run-0.9.4'
  )
    return validDeck09(deck, ruleset === 'run-0.9.3' || ruleset === 'run-0.9.4')
  const cards = deck.filter(normal)
  if (
    ruleset === rules05 ||
    ruleset === rules06 ||
    ruleset === rules07 ||
    ruleset === rules071 ||
    ruleset === rules08
  )
    return normalDeck05(deck)
  if (ruleset === rules04) return normalDeck04(cards)
  if (cards.length < 5) return false
  return cards.some((c) => {
    if (c.id === 'EN06' || c.id === 'SC05') return true
    if (c.id === 'EN03')
      return cards.some((other) =>
        ['BA02', 'EN04', 'EN08', 'SC03', 'TE01', 'TE03', 'PE07'].includes(other.id),
      )
    const card = effectiveCard(c.id, c.upgrade, undefined, rules03)
    return card.kind === 'ATTACK' && !card.ops.some(([op]) => op === 'pay')
  })
}

export const pairKey = (s: Run03) => [...s.enrolled].sort().join('+')
export const fusionId = (s: Run03): string | undefined => pairs[pairKey(s)]
export const linkAvailable = (s: Run03) =>
  !!fusionId(s) && s.enrolled.every((sub) => qualified(s.deck, sub) >= 1)
export function linkReady(s: Run03) {
  const id = fusionId(s)
  if (is04(s) && id) return linkAvailable(s) && triggerReady04(s, id)
  return (
    !!id &&
    linkAvailable(s) &&
    s.deck.some((c) => normal(c) && triggers[id].includes(c.id)) &&
    (id !== 'TE_PE' || s.deck.some((c) => c.type === 'basic' && !c.temporary))
  )
}
export function canCraft(s: Run03) {
  return (
    s.region === 2 &&
    !s.projectUsed &&
    !!fusionId(s) &&
    s.enrolled.includes(s.currentTeacher!) &&
    !s.madePairs.includes(pairKey(s)) &&
    s.enrolled.every((subject) => qualified(s.deck, subject) >= 2)
  )
}

// Use actual reward ordinal rather than a map column. Taking a side room
// or skipping an offer must not move the next three slots to another stream.
export function propose(s: Run03, seed: number) {
  if (is04(s)) return offer04(s, fusionId(s))
  const prior = s.rewards.filter((x) => (s.region === 1 ? x.period < 20 : x.period > 20))
  const ordinal = prior.length + 1
  const previous = prior.at(-1)?.cards ?? []
  const owned = s.deck.filter(normal).map((c) => c.id)
  const eligible = new Set(s.deck.filter(original).map((c) => c.id))
  const pool = (subject: Subject) =>
    offer({
      subject,
      starter: s.starterBySubject[subject]!,
      owned,
      previous,
      seed,
      period: ordinal === 1 && s.region === 1 ? 1 : ordinal === 2 ? 4 : 7,
    })
  const [left, right] = s.enrolled
  if (s.region === 1) return pool(left)
  const now = pool(right),
    old = pool(left)
  const first = firstOffers[s.starterBySubject[right]!]
  const choices =
    ordinal === 1
      ? [first[0], first[2], old.find((id) => !owned.includes(id)) ?? old[0]]
      : [...now.slice(0, 2), old[0]]
  const trigger = triggers[fusionId(s)!]
  for (const [subject, indices, candidates] of [
    [left, [2], old],
    [right, [0, 1], now],
  ] as const) {
    const needs = qualified(s.deck, subject) < 2
    const valid = (id: string) => id.startsWith(subject) && (!needs || !eligible.has(id))
    const source = trigger.find((id) => valid(id) && !previous.includes(id)) ?? trigger.find(valid)
    if (needs && !indices.some((i) => !eligible.has(choices[i]))) {
      const fresh = candidates.find(valid)
      if (fresh) choices[indices[0]] = fresh
    }
    if (
      !trigger.some((id) => owned.includes(id)) &&
      source &&
      !indices.some((i) => trigger.includes(choices[i]))
    )
      choices[indices[0]] = source
  }
  return choices
}
