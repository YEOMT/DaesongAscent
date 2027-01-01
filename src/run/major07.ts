import { internReady091 } from './eligibility091'
import { is091 } from './types'
import { roll05, sample05 } from './map05'
import { pool05 } from './pool05'
import { expose } from './profile'
import { tier092 } from './reward06'
import { is09, subjects07, type Run07, type Subject07, type MajorMethod, type MajorOffer } from './types'
import { relicEligible09 } from './eligibility09'

export function bellPair(enrolled: readonly Subject07[], major: Subject07): [Subject07, Subject07] {
  if (
    enrolled.length !== 5 ||
    new Set(enrolled).size !== 5 ||
    enrolled.some((k) => !subjects07.includes(k)) ||
    !enrolled.includes(major)
  )
    throw Error('다섯 수강 과목에서 주력을 정하세요.')
  return [enrolled[0] === major ? enrolled[1] : enrolled[0], major]
}

function regular(s: Run07, k: Subject07) {
  return s.deck.filter((c) => c.type === 'subject' && c.subject === k && !c.temporary)
}

export function majorOptions(s: Run07, subject: Subject07) {
  const ok = s.enrolled.includes(subject) && s.enrolled.length === 5 && new Set(s.enrolled).size === 5
  const editable = ok
    ? regular(s, subject)
        .filter((c) => c.upgrade === 0)
        .map((c) => c.uid)
    : []
  const candidates = ok ? pool05(s, subject).map((id) => tier092(s, id)) : []
  return {
    intern:
      ok &&
      ((s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
      (subject === 'SC' ||
        subject === 'SO' ||
        ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && (subject === 'PE' || subject === 'HI')))
        ? internReady091(s, subject)
        : is091(s) || !is09(s) || subject !== 'SO' || relicEligible09(s, 'SP_SO')),
    edit: editable.length > 0,
    contest: candidates.includes('희귀') && candidates.includes('전설'),
    editable,
  }
}

// Inspect the order of a full deck with the 81st-floor battle seed, without
// advancing the combat RNG or changing the deck that will be shuffled there.
function openingOrder(s: Run07) {
  const order = s.deck.map((c) => c.uid)
  let x = roll05({ ...s, currentNode: s.graph[0][0].id }, 'combat', 0, 2 ** 32)
  for (let i = order.length - 1; i > 0; i--) {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    const j = Math.floor((x / 2 ** 32) * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function contest07(s: Run07, subject: Subject07): MajorOffer {
  const roll = roll05(s, 'major07', 0, 100)
  const rarity = roll < 40 ? '전설' : '희귀'
  const eligible = pool05(s, subject).filter((id) => tier092(s, id) === rarity)
  const held = regular(s, subject)
  const owner = (id: string) => held.find((c) => (c.baseId ?? c.id) === id)
  const fresh = eligible.filter((id) => !owner(id))
  const selected = sample05(s, 'major07/prize', fresh.length ? fresh : eligible, 2)
  return {
    id: s.visitId + '-prize',
    roll,
    rarity,
    newUid: 'r' + String(s.nextUid).padStart(3, '0'),
    cards: selected.map((id) => ({
      id,
      baseId: id,
      subject,
      type: 'subject',
      upgrade: rarity === '희귀' ? 1 : 0,
      ...(fresh.length ? {} : { copiedFrom: owner(id)!.uid }),
    })),
  }
}

export function prepareMajor(s: Run07, k: Subject07, method: MajorMethod) {
  if (
    s.phase !== 'MAJOR' ||
    s.floor !== 81 ||
    s.stage !== 5 ||
    s.major ||
    s.majorMethod ||
    s.majorOffer ||
    s.majorRelic ||
    !subjects07.includes(k) ||
    !['intern', 'edit', 'contest'].includes(method)
  )
    return false
  const options = majorOptions(s, k)
  if (!options[method]) return false
  s.major = k
  s.majorMethod = method
  s.majorRelic = method === 'intern' ? 'SP_' + k : null
  s.bellSubjects = bellPair(s.enrolled, k)
  s.decisions.push({ newSubjects: [], major: k })
  s.projectUsed = false
  if (method === 'contest') {
    const offer = contest07(s, k)
    if (!offer.cards.length || s.deck.some((c) => c.uid === offer.newUid)) return false
    s.nextUid++
    s.majorOffer = offer
    expose(
      s,
      offer.cards.map((c) => c.id),
    )
    s.phase = 'PRIZE'
    return true
  }
  const eligible = new Set(
    method === 'edit'
      ? options.editable
      : regular(s, k)
          .filter((c) => !c.copiedFrom)
          .map((c) => c.uid),
  )
  s.reservedUid = openingOrder(s).find((uid) => eligible.has(uid)) ?? null
  if (method === 'edit') for (const card of s.deck) if (eligible.has(card.uid)) card.upgrade = 1
  return true
}

export function acceptPrize(s: Run07, offerId: string, id: string) {
  const o = s.majorOffer
  if (
    s.phase !== 'PRIZE' ||
    s.floor !== 81 ||
    s.majorMethod !== 'contest' ||
    !s.major ||
    !o ||
    o.id !== offerId ||
    s.deck.some((c) => c.uid === o.newUid)
  )
    return false
  const verified = contest07({ ...s, nextUid: s.nextUid - 1 }, s.major)
  if (JSON.stringify(verified) !== JSON.stringify(o)) return false
  const prize = o.cards.find((c) => c.id === id)
  if (!prize) return false
  s.deck.push({ ...prize, uid: o.newUid, source: 'major07' })
  s.reservedUid = o.newUid
  s.majorReceipt = { ...o, chosen: id }
  delete s.majorOffer
  return true
}
