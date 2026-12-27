import { appendDecision } from '../curriculum'
import { starterOptions } from './rewards'
import { buildGraph, nextNodes, previewNode, roll, reachable } from './map'
import { addCard, propose, validDeck, linkAvailable } from './term'
import { checkReservation, edit, refreshLink, mayUpgrade } from './project'
import { markMilestone, starterOptions04, expose } from './profile'
import { partner04 } from './pool04'
import { is04 } from './types'
import { drawRelics, resolveUnknown, relicPool, canReserve } from './economy'
import { openSchool, schoolStep } from './school'
import { rules03, subjects, type RunCommand, type Run03, type RunState, type MapNode } from './types'

const firstDeck = ['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03']
export const firstExamRecovery = (hp: number) => Math.ceil((80 - hp) / 2)
export function initial03(base: RunState): Run03 {
  const { subject, ...fresh } = base
  if (subject !== undefined || fresh.period !== 1) throw Error('새 등반만 시작할 수 있습니다.')
  const s: Run03 = {
    ...fresh,
    period: 1,
    ruleset: rules03,
    region: 1,
    enrolled: [],
    starterBySubject: {},
    graphVersion: 1,
    graph: [],
    currentNode: '',
    visitId: '',
    path: [],
    seenEvents: [],
    seenEncounters: [],
    won: 300,
    shopRemovals: 0,
    activeLink: false,
    linkDisabled: false,
    madePairs: [],
    relics: [],
    relicOffer: [],
    projectUsed: false,
    studyUsed: false,
    pendingEffects: {},
    emptyRooms: 0,
    streak: 0,
  }
  for (const id of firstDeck) addCard(s, id, 'starter')
  return s
}
function release(s: Run03) {
  if (is04(s)) delete s.companionUid
  delete s.reservation
  s.reservedUid = null
}

function enter(s: Run03, n: MapNode) {
  s.currentNode = n.id
  s.visitId = s.runId + '-' + n.id
  s.path.push(n.id)
  s.period = n.time
  s.events = []
  delete s.resolvedUnknown
  delete s.room
  if (s.pendingEffects.lunch && n.kind !== 'lunch' && !reachable(s, 'lunch')) delete s.pendingEffects.lunch
  const kind = n.kind === 'unknown' ? (s.resolvedUnknown = resolveUnknown(s, n)) : n.kind
  if (s.resolvedUnknown) s.lastUnknown = s.resolvedUnknown
  if (kind === 'empty') s.emptyRooms++
  if (kind === 'battle' || kind === 'intro' || kind === 'elite' || kind === 'exam') {
    refreshLink(s)
    s.battle = previewNode(s, n)
    s.pendingEffects = s.pendingEffects.lunch ? { lunch: true } : {}
    s.phase = 'BATTLE'
    const encounter = s.battle.config.encounter
    if (encounter !== 'EXAM') s.seenEncounters.push(encounter)
    if (s.battle.runConfig?.reservedUid) release(s)
    s.stats.turns++
    s.stats.battles++
    s.streak++
    return
  }
  s.streak = 0
  if (kind === 'study') {
    s.phase = s.projectUsed ? 'MAINTENANCE' : 'PROJECT'
    return
  }
  s.phase = 'SCHOOL'
  s.room = openSchool(s, kind)
}

export function victory03(s: Run03) {
  const node = s.graph.flat().find((n) => n.id === s.currentNode)!
  s.deck = s.deck.filter((c) => !c.temporary)
  if (is04(s)) markMilestone(s)
  if (s.period === 40) {
    s.phase = 'RESULT'
    s.result = { won: true }
    return
  }
  s.battle = null
  if (s.period === 20) {
    s.hp += firstExamRecovery(s.hp)
    s.won += 500
    if (is04(s)) openRelics(s, true)
    else secondTerm(s)
    return
  }
  s.won += node.kind === 'elite' ? 800 : 500
  const seed = roll(s, 'reward', 0, 2 ** 32)
  s.rewardRng = { state: seed, calls: 0 }
  s.offer = { id: s.visitId + '-reward', period: s.period, cards: propose(s, seed) }
  if (is04(s)) expose(s, s.offer.cards)
  s.phase = 'REWARD'
}

function secondTerm(s: Run03) {
  s.region = 2
  s.previousGraph = s.graph
  s.graph = []
  s.projectUsed = false
  s.studyUsed = false
  s.streak = 0
  s.pendingEffects = {}
  release(s)
  s.phase = 'ENROLL'
}
function openRelics(s: Run03, exam: boolean) {
  s.relicOffer = drawRelics(s)
  if (s.relicOffer.length) {
    if (is04(s)) expose(s, s.relicOffer)
    s.phase = exam ? 'EXAM_GIFT' : 'RELIC'
  } else {
    s.won += 300
    if (exam) secondTerm(s)
    else s.phase = 'PROJECT'
  }
}
function afterReward(s: Run03) {
  if (s.graph.flat().find((n) => n.id === s.currentNode)?.kind === 'elite') openRelics(s, false)
  else s.phase = 'MAP'
}

export function transition03(s: Run03, c: RunCommand): boolean {
  const only = (...extra: string[]) =>
    Object.keys(c).every((k) => ['kind', 'phase', 'runId', 'rev', ...extra].includes(k))
  const visit = (...extra: string[]) => 'visitId' in c && c.visitId === s.visitId && only('visitId', ...extra)
  switch (c.kind) {
    case 'SCHOOL': {
      if (s.phase !== 'SCHOOL' || !s.room || c.visitId !== s.visitId) return false
      const before = s.reservedUid,
        prior = s.reservation
      const result = schoolStep(s, c)
      if (!result || !validDeck(s.deck, s.ruleset) || s.hp < 1 || s.hp > 80 || s.won < 0) return false
      if (
        before &&
        s.reservedUid &&
        before !== s.reservedUid &&
        (prior === 'reward' || s.reservation === 'event')
      )
        return false
      if (before && !s.deck.some((x) => x.uid === before)) {
        s.reservedUid = before
        s.reservation = prior
      }
      const to = result === 'done' ? 'MAP' : 'SCHOOL'
      s.phase = to
      checkReservation(s, to)
      if (s.reservedUid && !canReserve(s, s.reservedUid)) return false
      if (to === 'MAP') delete s.room
      return true
    }
    case 'RELIC': {
      const gift = is04(s) && s.phase === 'EXAM_GIFT'
      if ((!gift && s.phase !== 'RELIC') || !visit('id')) return false
      if (c.id !== null) {
        if (!s.relicOffer.includes(c.id) || !relicPool(s).includes(c.id)) return false
        s.relics.push(c.id)
      }
      s.relicOffer = []
      if (gift) secondTerm(s)
      else s.phase = 'PROJECT'
      return true
    }
    case 'LINK':
      if (
        !['MAP', 'PROJECT', 'MAINTENANCE'].includes(s.phase) ||
        !only('enabled') ||
        typeof c.enabled !== 'boolean' ||
        !linkAvailable(s) ||
        c.enabled === !!s.activeLink
      )
        return false
      s.linkDisabled = !c.enabled
      return true
    case 'CHOOSE_SUBJECT':
      if (
        s.phase !== 'ENROLL' ||
        !only('subject') ||
        c.subject === 'MA' ||
        c.subject === 'AR' ||
        c.subject === 'KO' ||
        c.subject === 'MU' ||
        !subjects.includes(c.subject) ||
        s.enrolled.includes(c.subject)
      )
        return false
      s.subject = s.pendingCourse = c.subject
      s.starterChoices = is04(s) ? starterOptions04(c.subject) : starterOptions(c.subject)
      s.phase = 'STARTER'
      return true
    case 'COMMIT_COURSE': {
      const subject = s.pendingCourse
      if (
        s.phase !== 'STARTER' ||
        !subject ||
        !only('id', 'replaceUid', 'tutorial') ||
        typeof c.tutorial !== 'boolean' ||
        s.enrolled.includes(subject) ||
        !s.starterChoices?.includes(c.id) ||
        !(is04(s) ? starterOptions04(subject) : starterOptions(subject)).includes(c.id)
      )
        return false
      if (c.tutorial && s.region !== 1) return false
      if ('replaceUid' in c) {
        if (s.region !== 2 || !s.deck.some((card) => card.type === 'basic' && card.uid === c.replaceUid))
          return false
        s.deck = s.deck.filter((card) => card.uid !== c.replaceUid)
      }
      const decision = { newSubjects: [subject] }
      appendDecision(s.decisions, decision)
      s.decisions.push(decision)
      s.enrolled.push(subject)
      s.currentTeacher = subject
      s.starterId = s.starterBySubject[subject] = c.id
      delete s.pendingCourse
      delete s.starterChoices
      s.reservedUid = addCard(s, c.id, 'starter')
      if (is04(s)) s.starterUid = s.reservedUid
      s.reservation = 'starter'
      if (!validDeck(s.deck, s.ruleset)) return false
      if (s.region === 1) s.tutorial = c.tutorial
      s.graph = buildGraph(s)
      if (c.tutorial) s.phase = 'TUTORIAL'
      else enter(s, s.graph[0][0])
      return true
    }
    case 'READY':
      if (s.phase !== 'TUTORIAL' || !only()) return false
      enter(s, s.graph[0][0])
      return true
    case 'ENTER': {
      if (s.phase !== 'MAP' || !only('nodeId') || s.path.includes(c.nodeId)) return false
      const n = nextNodes(s).find((n) => n.id === c.nodeId)
      if (!n) return false
      enter(s, n)
      return true
    }
    case 'REWARD': {
      if (
        s.phase !== 'REWARD' ||
        !only('card', 'offerId') ||
        !s.offer ||
        s.offer.id !== c.offerId ||
        s.offer.period !== s.period
      )
        return false
      if (c.card !== null && (!s.offer.cards.includes(c.card) || typeof c.card !== 'string')) return false
      const voucher = is04(s) && c.card?.startsWith('VOUCHER-')
      if (c.card !== null && !voucher) {
        const uid = addCard(s, c.card, s.period)
        if (s.period === 1 || s.period === 21) {
          s.reservation = 'reward'
          s.reservedUid = uid
          if (is04(s) && c.card === partner04(s) && s.deck.some((x) => x.uid === s.starterUid))
            s.companionUid = s.starterUid
        }
      }
      s.rewards.push({ ...s.offer, chosen: c.card })
      s.offer = null
      if (voucher) s.phase = 'VOUCHER'
      else afterReward(s)
      return true
    }
    case 'UPGRADE':
      if (is04(s) && s.phase === 'VOUCHER') {
        if (!visit('uid') || !mayUpgrade(s, c.uid)) return false
        s.deck = s.deck.map((x) => (x.uid === c.uid ? { ...x, upgrade: 1 } : x))
        afterReward(s)
        return true
      }
      return visit('uid') && typeof c.uid === 'string' && edit(s, c)
    case 'REMOVE':
    case 'RESERVE':
      return visit('uid') && typeof c.uid === 'string' && edit(s, c)
    case 'CRAFT':
    case 'DEFER':
    case 'FALLBACK':
    case 'PASS':
      if (is04(s) && s.phase === 'VOUCHER' && c.kind === 'PASS' && visit()) {
        afterReward(s)
        return true
      }
      return visit() && edit(s, c)
    default:
      return false
  }
}
