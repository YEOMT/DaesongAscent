import { fusionByPair, pairId06 } from '../content/catalog06'
import type { EncounterId, RunCard } from '../core'
import encounters from '../data06/encounters06.json'
import { cardTable, starterOptions06, expose } from './profile'
import { validDeck } from './term'
import { pool05, partner05, refreshLink05, linkOptions05 } from './pool05'
import { roll05, sample05 } from './map05'
import {
  subjects06,
  type Run06,
  type RunCommand,
  type Subject06,
  type DualPick,
  type DualPicks,
} from './types'

export function schedule06(previous: readonly Subject06[], chosen: readonly Subject06[]) {
  const enrolled = [...previous, ...chosen]
  if (
    previous.length !== 3 ||
    chosen.length !== 2 ||
    new Set(enrolled).size !== 5 ||
    enrolled.some((k) => !subjects06.includes(k))
  )
    throw Error('수강 과목 중복 또는 누락')
  const teachers = subjects06.filter((k) => chosen.includes(k))
  const all = [...previous, ...teachers]
  const links = all.flatMap((a, i) => all.slice(i + 1).map((b) => fusionByPair[pairId06(a, b)]))
  return {
    teachers,
    enrolled: all,
    links,
    projects: links.filter((id) => id.split('_').some((k) => teachers.includes(k as Subject06))),
  }
}

export function replaceable06(s: Run06, uid: string) {
  const c = s.deck.find((c) => c.uid === uid)
  return !!c && c.type === 'basic' && !c.copiedFrom && !c.temporary && !reserved06(s, uid)
}
export function reserved06(s: Run06, uid: string) {
  return [s.reservedUid, s.companionUid, s.eventUid, s.bossUid, ...s.reservedUids].includes(uid)
}

// Allocate UIDs before displaying any choices. No deck mutation or RNG depends
// on tab order, toggles, or whether a learner returns to a previous selection.
function issue(s: Run06, subject: Subject06, id: string, source: string | number): RunCard {
  return {
    uid: 'r' + String(s.nextUid++).padStart(3, '0'),
    subject,
    id,
    baseId: id,
    source,
    type: 'subject',
    upgrade: 0,
  }
}
export function beginDual(s: Run06) {
  const offers = Object.fromEntries(
    subjects06
      .filter((k) => !s.enrolled.includes(k))
      .map((k) => [k, starterOptions06(k).map((id) => issue(s, k, id, 'starter'))]),
  )
  s.dual = { subjects: [], offers, picks: {} }
  s.teachers = []
  s.reservedUids = []
  s.olderCursor = 0
  s.phase = 'DUAL_SELECT'
}
function allowed(s: Run06, k: Subject06, pick: DualPick) {
  if (
    !s.dual ||
    !s.dual.subjects.includes(k) ||
    s.enrolled.includes(k) ||
    !pick ||
    typeof pick !== 'object' ||
    Array.isArray(pick) ||
    Object.keys(pick).some((key) => key !== 'uid' && key !== 'replace')
  )
    return
  if ('replace' in pick && (!pick.replace || !replaceable06(s, pick.replace))) return
  const options = s.dual.offers[k]
  const approved = starterOptions06(k)
  if (
    options?.length !== 3 ||
    new Set(options.map((c) => c.uid)).size !== 3 ||
    options.some(
      (c, i) =>
        c.id !== approved[i] ||
        c.id !== c.baseId ||
        c.type !== 'subject' ||
        c.subject !== k ||
        c.copiedFrom ||
        c.temporary ||
        c.upgrade !== 0 ||
        !s.unlockedCardIds.includes(c.id),
    )
  )
    return
  return options.find((c) => c.uid === pick.uid && !s.deck.some((old) => old.uid === c.uid))
}

function commit(s: Run06, picks: DualPicks, link?: string | false) {
  const d = s.dual
  if (
    !d ||
    !picks ||
    typeof picks !== 'object' ||
    Array.isArray(picks) ||
    Object.keys(picks).length !== 2 ||
    d.subjects.length !== 2 ||
    !d.subjects.every((k) => Object.hasOwn(picks, k))
  )
    return false
  const plan = schedule06(s.enrolled, d.subjects)
  const deck = [...s.deck],
    reserved: string[] = [],
    starters = { ...s.starterBySubject }
  for (const k of plan.teachers) {
    const pick = picks[k]!
    const card = allowed(s, k, pick)
    if (!card) return false
    if (pick.replace) {
      const i = deck.findIndex((c) => c.uid === pick.replace)
      if (i < 0) return false
      deck[i] = card
    } else deck.push(card)
    starters[k] = card.id
    reserved.push(card.uid)
  }
  if (new Set(deck.map((c) => c.uid)).size !== deck.length || !validDeck(deck, s.ruleset)) return false
  if (link !== undefined && link !== false && !linkOptions05(s, plan.teachers).includes(link)) return false
  if (link !== undefined) s.selectedLink = link
  s.deck = deck
  s.starterBySubject = starters
  s.reservedUids = reserved
  s.enrolled = plan.enrolled
  s.teachers = plan.teachers
  s.subject = s.currentTeacher = s.teachers[1]
  s.decisions.push({ newSubjects: [...s.teachers] })
  delete s.dual
  refreshLink05(s)
  return true
}

export function dualStep(s: Run06, c: RunCommand) {
  const d = s.dual
  if (!d || s.phase !== 'DUAL_SELECT' || s.stage !== 4 || s.floor !== 61 || s.enrolled.length !== 3)
    return false
  const only = (...keys: string[]) =>
    Object.keys(c).every((k) => ['kind', 'phase', 'runId', 'rev', ...keys].includes(k))
  switch (c.kind) {
    case 'TOGGLE_SUBJECT': {
      if (
        !only('subject') ||
        !subjects06.includes(c.subject) ||
        s.enrolled.includes(c.subject) ||
        !d.offers[c.subject]
      )
        return false
      if (d.subjects.includes(c.subject)) d.subjects = d.subjects.filter((k) => k !== c.subject)
      else if (d.subjects.length === 2) return false
      else d.subjects = subjects06.filter((k) => k === c.subject || d.subjects.includes(k))
      return true
    }
    case 'PICK_DUAL': {
      if (
        !only('subject', 'uid', 'replace') ||
        !subjects06.includes(c.subject) ||
        ('replace' in c && typeof c.replace !== 'string')
      )
        return false
      const pick = { uid: c.uid, ...('replace' in c ? { replace: c.replace } : {}) }
      if (
        !allowed(s, c.subject, pick) ||
        (pick.replace && d.subjects.some((k) => k !== c.subject && d.picks[k]?.replace === pick.replace))
      )
        return false
      d.picks[c.subject] = pick
      return true
    }
    case 'COMMIT_DUAL':
      if (!only('picks', 'link') || ('link' in c && typeof c.link !== 'string' && c.link !== false))
        return false
      return commit(s, c.picks, c.link)
    default:
      return false
  }
}

export function offer61(s: Run06) {
  const cards = s.teachers.map((k) => {
    const starter = s.starterBySubject[k]!
    const valid = pool05(s, k).filter((id) => id !== starter)
    const partner = partner05({ ...s, starterId: starter })
    const options = valid.filter((id) => {
      const card = cardTable[id]
      if (card)
        return (
          !card.level && !card.recommendWith && !['TE07', 'TE11', 'SC01', 'SC04', 'SC18', 'PE10'].includes(id)
        )
      return Number(id.slice(2)) <= 14 && id !== 'MA12'
    })
    const id = valid.includes(partner) ? partner : sample05(s, '61/' + k, options, 1)[0]
    if (!id) throw Error('새 과목 보상 후보 누락')
    return issue(s, k, id, 61)
  })
  s.reward61 = { cards, id: s.visitId + '-reward', chosen: [] }
  expose(
    s,
    cards.map((c) => c.id),
  )
  s.phase = 'REWARD_61'
}
export function accept61(s: Run06, offerId: string, chosen: string[]) {
  const offer = s.reward61
  if (
    !offer ||
    s.phase !== 'REWARD_61' ||
    offer.id !== offerId ||
    !Array.isArray(chosen) ||
    new Set(chosen).size !== chosen.length ||
    chosen.length > 2
  )
    return false
  const options = offer.cards
  if (
    options.length !== 2 ||
    new Set(options.map((c) => c.uid)).size !== 2 ||
    options.some(
      (c, i) =>
        c.subject !== s.teachers[i] ||
        c.id === s.starterBySubject[s.teachers[i]] ||
        c.id !== c.baseId ||
        c.type !== 'subject' ||
        c.copiedFrom ||
        c.temporary ||
        !pool05(s, s.teachers[i]).includes(c.id) ||
        s.deck.some((x) => x.uid === c.uid),
    )
  )
    return false
  const accepted = options.filter((c) => chosen.includes(c.uid))
  if (accepted.length !== chosen.length) return false
  s.deck = [...s.deck, ...accepted.map((card) => ({ ...card }))]
  s.reservedUids = accepted.map((c) => c.uid)
  s.specialRewards = { ...offer, chosen: [...s.reservedUids] }
  delete s.reward61
  return true
}

export function formation06(s: Run06, kind: 'intro' | 'elite' | 'battle', avoidMarked = false): EncounterId {
  if (kind === 'intro') return 'FEST_INTRO'
  if (kind === 'elite') {
    const first = roll05({ ...s, currentNode: 'elite' }, 'order', 0, 2)
    return (s.local <= 7 ? first : 1 - first) ? 'FEST_ECHO' : 'FEST_SWEEP'
  }
  const previous = s.seenEncounters.findLast((id) => /^FEST_[1-7]$/.test(id))
  const pool = encounters.common.flatMap(({ from, through }, i) => {
    const id = ('FEST_' + (i + 1)) as EncounterId
    return s.floor >= from && s.floor <= through && id !== previous ? [id] : []
  })
  const alternatives = avoidMarked ? pool.filter((id) => id !== 'FEST_7') : pool
  return sample05(s, 'enemy', alternatives.length ? alternatives : pool, 1)[0]
}
