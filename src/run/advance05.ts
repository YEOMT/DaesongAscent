import { formation094, additions094 } from './encounters094'
import { snapshot094, focus094, starters094 } from './unlock08'
import { rules094, type Run094 } from './types'
import { openGift091, settleGift091, mustTake091, activeBindings091, successors091 } from './gifts091'
import { trialOffer09 } from './eligibility09'
import {
  snapshot091,
  snapshot08,
  starters08,
  snapshot092,
  starters092,
  starters093,
  newTransfer092,
  type Transfer092,
} from './unlock08'
import { makePage08, candidates08 } from './map08'
import { record08, isRiskEvent08 } from './events08'
import { prepareMajor, acceptPrize } from './major07'
import { expire071, isStory071, milkVictory071 } from './events071'
import { elite071, reward071 } from './loot071'
import { formation07, offerFifth, opening07 } from './dawn07'
import { createRunBattle, type EncounterId } from '../core'
import { accept61, beginDual, dualStep, formation06, offer61, replaceable06 } from './festival'
import { offerFourth, reroll06 } from './reward06'
import { visitorGroups } from '../content/visitors'
import { canReserve } from './economy'
import { addCard, validDeck } from './term'
import { editPossible, mayUpgrade, mayRemove } from './project'
import {
  expose,
  blankProfile,
  fullXp,
  markMilestone,
  snapshot05,
  starterOptions05,
  validateProfile,
  fullXp06,
  snapshot06,
  starterOptions06,
  starterOptions07,
  fullXp07,
  snapshot07,
} from './profile'
import {
  linkOptions05,
  availableCards05,
  refreshLink05,
  canCraft05,
  fusionOptions05,
  offer05,
  partner05,
  drawRelics05,
  relicPool05,
} from './pool05'
import { sample05, makePage, nextNodes05, roll05, reachable05 } from './map05'
import { openSchool05, resolveUnknown05, schoolStep05 } from './school05'
import {
  rules05,
  rules06,
  is07,
  rules07,
  rules071,
  rules08,
  rules091,
  rules092,
  rules093,
  type Run093,
  is092,
  type Run092,
  is091,
  type Run091,
  rules09,
  is09,
  type Run09,
  is08,
  type Run08,
  type RunStory,
  isStoryRun,
  type Run070,
  type Run071,
  subjects07,
  type Subject07,
  isFestivalRun,
  type Run06,
  type PageRun,
  subjects06,
  type Subject06,
  type Subject05,
  subjects05,
  type Profile,
  type Run05,
  type RunMode,
  type RunState,
  type Node05,
  type RunCommand,
} from './types'

export function initial05(base: RunState, p: Profile, mode: RunMode): Run05 {
  validateProfile(p)
  if (!['regular', 'practice', 'guest'].includes(mode)) throw Error('잘못된 등반 모드입니다.')
  const catalog = snapshot05(p.xp)
  const priority = p.newlyAvailable.filter((id) => catalog.cards.includes(id) || catalog.relics.includes(id))
  const { subject, ...fresh } = base
  if (subject !== undefined) throw Error('새 등반만 시작할 수 있습니다.')
  const s: Run05 = {
    ...fresh,
    ruleset: rules05,
    stage: 1,
    local: 1,
    floor: 1,
    graphVersion: 2,
    graph: makePage(base.seed, 1),
    previousGraphs: [],
    currentNode: '',
    visitId: '',
    path: [],
    completed: [],
    resolvedPath: [],
    questionFight: false,
    roomComplete: false,
    mode,
    profileId: p.profileId,
    previousXp: fullXp(p.xp),
    catalogVersion: '05.1',
    unlockedCardIds: catalog.cards,
    unlockedRelicIds: catalog.relics,
    priorityIds: [...priority],
    remainingPriority: [...priority],
    milestones: [],
    enrolled: [],
    starterBySubject: {},
    seenEvents: [],
    eventHistory: [],
    seenEncounters: [],
    won: 300,
    cashGain: 0,
    shopRemovals: 0,
    activeLink: false,
    selectedLink: false,
    madePairs: [],
    relics: [],
    relicOffer: [],
    projectUsed: false,
    studyUsed: false,
    pendingEffects: {},
    emptyRooms: 0,
    usedServices: [],
    olderOffers: [],
    prioritized: [],
  }
  for (const id of ['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03']) addCard(s, id, 'starter')
  return s
}

export function initial06(base: RunState, p: Profile, mode: RunMode): Run06 {
  const s = initial05(base, p, mode)
  const catalog = snapshot06(p.xp)
  const priority = p.newlyAvailable.filter((id) => catalog.cards.includes(id) || catalog.relics.includes(id))
  return {
    ...s,
    ruleset: rules06,
    catalogVersion: '06.1',
    graphVersion: 3,
    previousXp: fullXp06(p.xp),
    unlockedCardIds: catalog.cards,
    unlockedRelicIds: catalog.relics,
    priorityIds: [...priority],
    remainingPriority: [...priority],
    teachers: [],
    reservedUids: [],
    olderCursor: 0,
    rareDrought: 0,
  }
}
export function initial07(base: RunState, p: Profile, mode: RunMode): Run070 {
  const s = initial06(base, p, mode)
  const catalog = snapshot07(p.xp)
  const priority = p.newlyAvailable.filter((id) => catalog.cards.includes(id) || catalog.relics.includes(id))
  return {
    ...s,
    ruleset: rules07,
    catalogVersion: '07.1',
    graphVersion: 4,
    previousXp: fullXp07(p.xp),
    unlockedCardIds: catalog.cards,
    unlockedRelicIds: catalog.relics,
    priorityIds: [...priority],
    remainingPriority: [...priority],
    primaryCursor: 0,
  }
}
export function initial071(base: RunState, p: Profile, mode: RunMode): Run071 {
  return {
    ...initial07(base, p, mode),
    ruleset: rules071,
    catalogVersion: '07.2',
    legendaryMiss: 0,
    previousElite: [],
    lastWinTurn: 0,
    started: false,
    hidden: false,
    thread: null,
  }
}
export function initial08(
  base: RunState,
  p: Profile,
  mode: RunMode,
  owned = p.study?.owned,
  modern: boolean | Transfer092 = false,
): Run08 {
  validateProfile(p)
  // Legacy XP and rediscovery queues are historical records, not run inputs.
  const prev = initial071(base, blankProfile(p.profileId), mode)
  const unlock08 =
    typeof modern === 'object' ? snapshot092(owned, modern) : modern ? snapshot091(owned) : snapshot08(owned)
  const candidates = candidates08(base.seed, 1, unlock08.subjects)
  return {
    ...prev,
    ruleset: rules08,
    graphVersion: 5,
    catalogVersion: '08.1',
    learned: [...unlock08.owned],
    unlock08,
    ledger: [],
    candidates,
    graph: makePage08(base.seed, 1, candidates),
    won: unlock08.cash,
    unlockedCardIds: [...unlock08.cards],
    unlockedRelicIds: [...unlock08.relics],
  }
}
export function initial09(base: RunState, p: Profile, mode: RunMode, owned = p.study?.owned): Run09 {
  return { ...initial08(base, p, mode, owned), ruleset: rules09, catalogVersion: '09.1' }
}
export function initial091(
  base: RunState,
  p: Profile,
  mode: RunMode,
  owned = p.study?.owned,
  seat091: 1 | 2 = 1,
): Run091 {
  if (seat091 !== 1 && seat091 !== 2) throw Error('올바른 저장 자리가 아닙니다.')
  return {
    ...initial08(base, p, mode, owned, true),
    ruleset: rules091,
    catalogVersion: '09.2',
    seat091,
    gifts091: [],
    bindings091: {},
    teacherCursor091: 0,
  }
}
export function initial092(
  base: RunState,
  p: Profile,
  mode: RunMode,
  owned = p.study?.owned,
  seat091: 1 | 2 = 1,
  transfer = p.study?.transfer092 ?? newTransfer092(),
): Run092 {
  if (seat091 !== 1 && seat091 !== 2) throw Error('올바른 저장 자리가 아닙니다.')
  return {
    ...initial08(base, p, mode, owned, transfer),
    ruleset: rules092,
    catalogVersion: '09.3',
    seat091,
    gifts091: [],
    bindings091: {},
    teacherCursor091: 0,
    transfer092: { ...transfer },
  }
}
export function initial093(
  base: RunState,
  p: Profile,
  mode: RunMode,
  owned = p.study?.owned,
  seat091: 1 | 2 = 1,
  transfer = p.study?.transfer092 ?? newTransfer092(),
): Run093 {
  return { ...initial092(base, p, mode, owned, seat091, transfer), ruleset: rules093, catalogVersion: '09.4' }
}
export function initial094(...args: Parameters<typeof initial093>): Run094 {
  const prior = initial093(...args)
  const unlock08 = snapshot094(prior.learned, prior.transfer092)
  return {
    ...prior,
    ruleset: rules094,
    firstExamDue094: prior.mode === 'regular' && !args[1].study?.firstExam094?.includes(prior.seat091),
    catalogVersion: '09.5',
    graph: makePage08(prior.seed, 1, prior.candidates, true),
    unlock08,
    unlockedRelicIds: [...unlock08.relics],
    focus094: focus094(prior.learned),
  }
}
function starterIds(s: PageRun, k: Subject07) {
  if (is08(s))
    return s.candidates.includes(k) && s.unlock08.subjects.includes(k)
      ? (s.ruleset === rules094
          ? starters094(k)
          : s.ruleset === rules093
            ? starters093(k)
            : is092(s)
              ? starters092(k)
              : starters08(k)
        ).filter((id) => s.unlockedCardIds.includes(id))
      : []
  return is07(s)
    ? starterOptions07(k)
    : isFestivalRun(s)
      ? starterOptions06(k as Subject06)
      : starterOptions05(k as Subject05)
}
function encounter(s: PageRun, kind: 'intro' | 'battle' | 'exam' | 'elite'): EncounterId | 'EXAM' {
  if (s.ruleset === 'run-0.9.4') {
    const forced = formation094(s, kind)
    if (forced) return forced
  }
  if (is07(s) && s.stage === 5) return formation07(s, kind)
  if (kind === 'exam') return 'EXAM'
  if (isFestivalRun(s) && s.stage === 4) return formation06(s, kind)
  if (kind === 'elite') {
    if (is08(s) && s.local === 10)
      return s.stage === 1 ? 'CAMPUS_TEAM' : s.stage === 2 ? 'FIELD_TEAM' : 'STREET_TEAM'
    const elites: EncounterId[] = s.stage === 3 ? ['TAXI', 'HUSTLER'] : ['BROADCAST', 'GRADING']
    const first = roll05({ ...s, currentNode: 'elite' }, 'order', 0, 2)
    return elites[s.local <= 7 ? first : 1 - first]
  }
  if (s.floor === 1) return 'BOOK'
  const pool: EncounterId[] =
    s.local <= 4
      ? ['M02', 'M05', 'M07', 'RUSH']
      : ['RUSH', 'NOISE', 'M02', 'M05', 'M07', ...visitorGroups.classroom, ...visitorGroups.campus]
  if (s.stage === 3 && s.local >= 8 && s.local <= 15) pool.push('SENIOR')
  if (s.ruleset === 'run-0.9.4' && kind === 'battle' && !s.resolvedUnknown)
    pool.push(...additions094(s.stage))
  const choices = pool.filter((id) => id !== s.seenEncounters.at(-1))
  const fresh = choices.filter((id) => !s.seenEncounters.slice(-4).includes(id))
  const from = fresh.length ? fresh : choices
  if (s.ruleset === 'run-0.9.4' && kind === 'battle' && !s.resolvedUnknown && s.stage >= 2) {
    const lane = s.graph[s.local - 1]
      .filter((n) => n.kind === 'battle')
      .findIndex((n) => n.id === s.currentNode)
    const index = roll05({ ...s, currentNode: 'free094/' + s.floor }, 'enemy', 0, from.length)
    return from[(index + Math.max(0, lane)) % from.length]
  }
  return from[roll05(s, 'enemy', 0, from.length)]
}

function enter(s: PageRun, n: Node05) {
  s.floor = s.period = n.floor
  s.local = n.floor - 20 * (s.stage - 1)
  s.currentNode = n.id
  s.visitId = s.runId + '-' + n.id
  s.roomComplete = false
  s.path.push(n.id)
  s.cashGain = 0
  s.events = []
  delete s.resolvedUnknown
  delete s.room
  if (s.pendingEffects.lunch && n.kind !== 'lunch' && !reachable05(s, 'lunch')) delete s.pendingEffects.lunch
  const kind = n.kind === 'unknown' ? (s.resolvedUnknown = resolveUnknown05(s)) : n.kind
  if (s.resolvedUnknown) {
    if (!isStoryRun(s)) s.lastUnknown = s.resolvedUnknown
    if (kind === 'battle') s.questionFight = true
    if (kind === 'empty') s.emptyRooms++
  }
  if (kind === 'intro' || kind === 'battle' || kind === 'elite' || kind === 'exam') {
    startRoomBattle(s, kind)
  } else if (kind === 'study') {
    s.phase = is08(s) || s.projectUsed ? 'MAINTENANCE' : 'PROJECT'
  } else {
    s.phase = 'SCHOOL'
    s.room = openSchool05(s, kind)
  }
  // Keep the previous question-room kind until the prospective event has been selected.
  if (s.resolvedUnknown && isStoryRun(s)) s.lastUnknown = s.resolvedUnknown
}
function startRoomBattle(s: PageRun, kind: 'intro' | 'battle' | 'elite' | 'exam', milk = false) {
  refreshLink05(s)
  s.encounter = milk ? 'MILK071' : encounter(s, kind)
  const boss = kind === 'exam'
  const reservedUid = boss ? s.bossUid : (s.reservedUid ?? s.companionUid)
  const companionUid = !boss && s.reservedUid ? s.companionUid : undefined
  const effects = { ...s.pendingEffects }
  delete effects.lunch
  const risk = is08(s) && !milk && kind === 'battle' ? s.risk08 : undefined
  if (risk?.eventId === 'E100') effects.energy = (effects.energy ?? 0) - 1
  const additional = boss
    ? s.ruleset === 'run-0.9.4' && s.reserveNext094 && s.eventUid
      ? [s.eventUid]
      : []
    : [...(isFestivalRun(s) ? s.reservedUids : []), ...(s.eventUid ? [s.eventUid] : [])]
  const battleConfig = {
    deck: s.deck,
    hp: s.hp,
    seed: roll05(s, 'combat', 0, 2 ** 32),
    period: s.floor,
    ruleset: s.ruleset,
    encounter: s.encounter,
    subject: s.currentTeacher,
    enrolled: [...s.enrolled],
    link: s.activeLink,
    relics: [...s.relics],
    ...(is091(s) ? { cash091: s.won, bindings091: activeBindings091(s) } : {}),
    effects,
    ...(is08(s)
      ? {
          ...(s.ruleset === rules094
            ? { focus094: s.focus094, ...(s.night094 ? { night094: true } : {}) }
            : { openingEnergy: s.unlock08.energy }),
          ...(risk?.eventId === 'E97' ? { riskBlock: true } : {}),
        }
      : {}),
    ...(milk ? { visitId: s.visitId, sourceEvent: 'E83' as const, rewardIds: [...s.room!.stock] } : {}),
    ...(is07(s) && s.major
      ? {
          major: s.major,
          ...(s.majorRelic ? { majorRelic: s.majorRelic } : {}),
          bellSubjects: [...s.bellSubjects!],
        }
      : {}),
    ...(reservedUid ? { reservedUid } : {}),
    ...(companionUid ? { companionUid } : {}),
    ...(additional.length ? { reservedUids: additional } : {}),
  }
  s.battle = createRunBattle(battleConfig)
  if (s.ruleset === rules094 && boss && s.floor === 20 && s.firstExamDue094) record08(s, 'once094:firstExam')
  if (!milk && s.stage === 5 && kind === 'battle')
    s.battle = opening07(s, s.battle, (id) => createRunBattle({ ...battleConfig, encounter: id }))
  // A playable bookmark would raise this opening to 23. Prefer a legal
  // alternative first. Combat itself handles the no-alternative fallback.
  if (isFestivalRun(s) && s.encounter === 'FEST_7' && s.battle.enemies.some((e) => e.marked)) {
    s.encounter = formation06(s, 'battle', true)
    s.battle = createRunBattle({ ...battleConfig, encounter: s.encounter })
  }
  if (s.encounter !== 'EXAM') s.seenEncounters.push(s.encounter)
  if (is08(s) && s.risk08?.eventId === 'E98') {
    const debt = s.deck.find((c) => c.source === 'E98' && c.id === 'MED' && c.temporary)
    if (!debt || !s.battle.hand.includes(debt.uid)) throw Error('예약한 오염 카드가 없습니다.')
    record08(s, 'riskPaid', s.risk08.floor, 'E98')
    delete s.risk08
  }
  s.pendingEffects = s.pendingEffects.lunch ? { lunch: true } : {}
  if (s.ruleset === 'run-0.9.4' && s.reserveNext094) {
    delete s.reserveNext094
    delete s.eventUid
  }
  if (boss) delete s.bossUid
  else {
    s.reservedUid = null
    delete s.companionUid
    delete s.eventUid
    if (isFestivalRun(s)) s.reservedUids = []
  }
  s.stats.turns++
  s.stats.battles++
  s.phase = 'BATTLE'
}

function kindHere(s: PageRun) {
  return s.resolvedUnknown ?? s.graph[s.local - 1]?.find((n) => n.id === s.currentNode)?.kind
}
function complete(s: PageRun) {
  const kind = kindHere(s)
  if (!kind || s.roomComplete || s.resolvedPath.length !== s.local - 1)
    throw Error('완료할 수 없는 층입니다.')
  if (is08(s)) record08(s, 'clear')
  s.completed = [...s.completed, { nodeId: s.currentNode, kind, floor: s.floor }]
  s.resolvedPath = [...s.resolvedPath, kind]
  s.roomComplete = true
  s.phase = 'MAP'
  delete s.room
}
function nextStage(s: PageRun) {
  complete(s)
  if (s.ruleset === 'run-0.9.4')
    s.seenEvents = s.seenEvents.filter((id) => !['E101', 'E102', 'E103'].includes(id))
  s.previousGraphs = [...s.previousGraphs, s.graph]
  if (is07(s) && s.stage === 4) s.stage = 5
  else if (isFestivalRun(s) && s.stage === 3) s.stage = 4
  else s.stage = s.stage === 1 ? 2 : 3
  s.floor = s.period = 20 * (s.stage - 1) + 1
  s.local = 1
  if (is08(s)) {
    s.candidates = candidates08(s.seed, s.stage, s.unlock08.subjects, s.enrolled)
    s.graph = makePage08(s.seed, s.stage, s.candidates)
  } else s.graph = makePage(s.seed, s.stage)
  s.currentNode = s.visitId = ''
  s.resolvedPath = []
  s.olderOffers = []
  s.prioritized = []
  s.usedServices = []
  s.roomComplete = s.projectUsed = s.studyUsed = s.questionFight = false
  s.pendingEffects = {}
  s.reservedUid = null
  delete s.starterId
  delete s.starterUid
  delete s.companionUid
  delete s.eventUid
  delete s.bossUid
  delete s.resolvedUnknown
  delete s.lastUnknown
  if (isStoryRun(s)) expire071(s)
  if (is07(s) && s.stage === 5) {
    s.visitId = s.runId + '-major'
    s.phase = 'MAJOR'
    s.reservedUids = []
    s.primaryCursor = 0
    if (!isStoryRun(s)) s.rareDrought = 0
    delete s.normalOffer
    delete s.reroll
    delete s.canRefresh
    delete s.forfeit
  } else if (isFestivalRun(s) && s.stage === 4) beginDual(s)
  else s.phase = 'ENROLL'
}
function afterRelic(s: PageRun) {
  if (s.local === 20) nextStage(s)
  else if (is08(s) || s.projectUsed) complete(s)
  else s.phase = 'PROJECT'
}
function relic(s: PageRun) {
  if (is091(s) && s.local === 20) {
    const gift = openGift091(s)
    if (!gift.ids.length) {
      if (!settleGift091(s, gift.key, null)) throw Error('선물 소진 보상 오류')
      afterRelic(s)
    }
    return
  }
  s.relicOffer = isStoryRun(s) && s.local !== 20 ? elite071(s) : drawRelics05(s)
  if (s.relicOffer.length) {
    expose(s, s.relicOffer)
    s.phase = s.local === 20 ? 'EXAM_GIFT' : 'RELIC'
  } else {
    s.won += 300
    s.cashGain += 300
    afterRelic(s)
  }
}
function afterReward(s: PageRun) {
  if (is08(s) && s.extraReward08) {
    delete s.extraReward08
    complete(s)
    return
  }
  if (is08(s) && s.risk08?.eventId === 'E97' && kindHere(s) === 'battle' && s.encounter !== 'MILK071') {
    delete s.risk08
    const cards = sample05(s, 'E97/reward', availableCards05(s), 3)
    if (!cards.length) throw Error('해금된 야간 실습실 보상이 없습니다.')
    s.extraReward08 = true
    s.offer = { id: s.visitId + '-E97', period: s.floor, cards }
    expose(s, cards)
    s.phase = 'REWARD'
    return
  }
  if (kindHere(s) === 'elite') relic(s)
  else complete(s)
}
export function victory05(s: PageRun) {
  s.deck = s.deck.filter((c) => !c.temporary)
  if (isStoryRun(s)) {
    s.lastWinTurn = s.battle?.turn ?? 0
    if (s.encounter === 'MILK071') return milkVictory071(s)
  }
  if (is08(s)) {
    const kind = kindHere(s)
    if (kind === 'elite') record08(s, 'elite')
    if (kind === 'exam') record08(s, 'boss')
    if (s.risk08 && kind === 'battle') {
      record08(s, 'riskPaid', s.risk08.floor, s.risk08.eventId)
      if (s.risk08.eventId !== 'E97') delete s.risk08
    }
  }
  if (is07(s) && s.floor >= 98) {
    if (s.floor === 100) {
      complete(s)
      s.phase = 'RESULT'
      s.result = { won: true }
      s.graduated = true
    } else {
      s.battle = null
      s.hp = Math.min(80, s.hp + (s.floor === 98 ? 8 : 12))
      if (s.floor === 98) complete(s)
      else s.phase = 'BELL_RESERVE'
    }
    return
  }
  if (s.floor <= 80) markMilestone(s)
  if (!is07(s) && s.floor === (isFestivalRun(s) ? 80 : 60)) {
    complete(s)
    s.phase = 'RESULT'
    s.result = { won: true }
    return
  }
  s.battle = null
  if (s.local === 20) {
    const heal = Math.ceil((80 - s.hp) / 2)
    s.hp += is091(s) && s.relics.includes('B05') ? Math.floor(heal / 2) : heal
    s.won += 500
    s.cashGain = 500
    relic(s)
    return
  }
  s.cashGain = s.local === 1 ? 400 : kindHere(s) === 'elite' ? 450 : 250
  if (isFestivalRun(s) && kindHere(s) === 'battle') {
    if (s.forfeit) {
      s.cashGain = 0
      delete s.forfeit
    }
    if (s.canRefresh) {
      s.reroll = true
      delete s.canRefresh
    }
  }
  s.won += s.cashGain
  if (isFestivalRun(s) && s.floor === 61) {
    offer61(s)
    return
  }
  s.olderOffers = s.olderOffers.slice()
  s.prioritized = s.prioritized.slice()
  s.offer = isStoryRun(s)
    ? reward071(s, kindHere(s) === 'elite')
    : {
        id: s.visitId + '-reward',
        period: s.floor,
        cards:
          is07(s) && s.stage === 5
            ? offerFifth(s)
            : isFestivalRun(s) && s.stage === 4
              ? offerFourth(s)
              : offer05(s),
      }
  expose(s, s.offer.cards)
  s.phase = 'REWARD'
}

export function canReselect071(s: RunStory, uid: string) {
  if (is091(s) && s.repair091) return !!successors091(s, s.repair091.uid)?.some((c) => c.uid === uid)
  if (!canReserve(s, uid)) return false
  return (
    s.reselectFrom === 'lunch' ||
    ![s.reservedUid, s.companionUid, s.eventUid, ...s.reservedUids].includes(uid)
  )
}
// Only the physical reservation whose card disappeared is released. In a
// new story, preserve the exact opening position even for an automatic pick.
function checkReservations(s: PageRun) {
  const missing = (uid?: string | null) => uid && !canReserve(s, uid)
  if (
    isStoryRun(s) &&
    s.room?.step === 'receipt' &&
    s.room.eventId &&
    (isStory071(s.room.eventId) || (is08(s) && isRiskEvent08(s.room.eventId)))
  ) {
    if (missing(s.reservedUid)) {
      s.released071 = 'reservedUid'
      s.reservedUid = null
    } else if (missing(s.companionUid)) {
      s.released071 = 'companionUid'
      delete s.companionUid
    } else {
      const i = s.reservedUids.findIndex((uid) => missing(uid))
      if (i >= 0) {
        s.released071 = i
        s.reservedUids.splice(i, 1)
      }
    }
    if (s.released071 !== undefined) {
      s.reselectFrom = 'event'
      s.reselectTo = 'SCHOOL'
      s.phase = 'RESELECT'
      return
    }
  }
  if (isFestivalRun(s)) s.reservedUids = s.reservedUids.filter((uid) => !missing(uid))
  if (missing(s.reservedUid)) s.reservedUid = null
  if (missing(s.companionUid)) delete s.companionUid
  if (missing(s.bossUid) || missing(s.eventUid)) {
    const boss = missing(s.bossUid)
    if (boss) delete s.bossUid
    else delete s.eventUid
    s.reselectFrom = boss ? 'lunch' : 'event'
    s.reselectTo = s.phase === 'MAP' ? 'MAP' : s.phase === 'SCHOOL' ? 'SCHOOL' : 'MAINTENANCE'
    s.phase = 'RESELECT'
  }
}
function service(s: PageRun, c: RunCommand) {
  if (s.phase === 'RESELECT') {
    if (is091(s) && s.repair091) {
      if (c.kind !== 'RESERVE' || !canReselect071(s, c.uid)) return false
      const { id, uid } = s.repair091
      s.bindings091[id] = s.bindings091[id]!.map((key) => (key === uid ? c.uid : key))
      s.phase = s.reselectTo!
      delete s.reselectTo
      delete s.repair091
      return true
    }
    if (c.kind === 'RESERVE') {
      if (isStoryRun(s) ? !canReselect071(s, c.uid) : !canReserve(s, c.uid)) return false
      if (isStoryRun(s) && s.released071 !== undefined) {
        if (typeof s.released071 === 'number') s.reservedUids.splice(s.released071, 0, c.uid)
        else s[s.released071] = c.uid
      } else if (s.reselectFrom === 'lunch') s.bossUid = c.uid
      else s.eventUid = c.uid
    } else if (c.kind !== 'PASS') return false
    if (isStoryRun(s)) delete s.released071
    s.phase = s.reselectTo!
    delete s.reselectTo
    delete s.reselectFrom
    // One physical card may be assigned to different future battles.
    checkReservations(s)
    return true
  }
  if (s.phase === 'VOUCHER') {
    if (c.kind === 'UPGRADE' && mayUpgrade(s, c.uid)) s.deck.find((x) => x.uid === c.uid)!.upgrade = 1
    else if (c.kind !== 'PASS') return false
    afterReward(s)
    return true
  }
  if (is08(s) && s.phase === 'PROJECT') return false
  const project = s.phase === 'PROJECT',
    study = is07(s) && s.stage === 5 ? s.floor === 97 : s.local === 19
  if (
    project
      ? s.projectUsed || (!study && kindHere(s) !== 'elite')
      : s.phase !== 'MAINTENANCE' || s.studyUsed || !study
  )
    return false
  switch (c.kind) {
    case 'PASS':
      if (project) return false
      break
    case 'DEFER':
      if (!project || study) return false
      complete(s)
      return true
    case 'FALLBACK':
      if (!project || editPossible(s) || fusionOptions05(s).some((k) => canCraft05(s, k))) return false
      s.hp = Math.min(80, s.hp + 8)
      break
    case 'CRAFT':
      if ((!project && !is08(s)) || !c.pair || !canCraft05(s, c.pair)) return false
      s.madePairs.push(c.pair)
      addCard(s, c.pair, 'project')
      if (is08(s)) s.projectUsed = true
      break
    case 'UPGRADE':
      if (!mayUpgrade(s, c.uid)) return false
      s.deck.find((x) => x.uid === c.uid)!.upgrade = 1
      break
    case 'REMOVE': {
      if (!mayRemove(s, c.uid)) return false
      const chosen = s.deck.find((x) => x.uid === c.uid)!
      const group = study && chosen.id === 'BLANK' && chosen.groupId
      s.deck = s.deck.filter((x) => x.uid !== c.uid && !(group && x.id === 'BLANK' && x.groupId === group))
      if (is08(s) && !validDeck(s.deck, s.ruleset)) return false
      break
    }
    case 'RESERVE':
      if (project || !canReserve(s, c.uid)) return false
      s.bossUid = c.uid
      break
    default:
      return false
  }
  if (project) s.projectUsed = true
  else s.studyUsed = true
  if (project && study) s.phase = 'MAINTENANCE'
  else complete(s)
  checkReservations(s)
  return true
}

function firstRoom(s: PageRun) {
  const node =
    is08(s) && s.stage === 1 ? s.graph[0].find((n) => n.subject === s.currentTeacher) : s.graph[0][0]
  if (!node || node.kind !== 'intro') return false
  enter(s, node)
  return true
}
function beginLesson(s: PageRun) {
  if (is08(s) && s.stage === 1 && s.unlock08.carryFrom.length && !s.relics.length) {
    s.startRelic08 = true
    s.relicOffer = [...s.unlock08.carryFrom]
    s.phase = 'RELIC'
    return true
  }
  return firstRoom(s)
}

export function transition05(s: PageRun, c: RunCommand): boolean {
  const only = (...extra: string[]) =>
    Object.keys(c).every((k) => ['kind', 'phase', 'runId', 'rev', ...extra].includes(k))
  const visit = (...extra: string[]) => 'visitId' in c && c.visitId === s.visitId && only('visitId', ...extra)
  if (s.phase === 'BELL_RESERVE' && c.kind !== 'LINK') {
    if (!is07(s) || s.floor !== 99) return false
    if (c.kind === 'RESERVE' && visit('uid') && canReserve(s, c.uid)) s.bossUid = c.uid
    else if (c.kind !== 'LEAVE' || !visit()) return false
    complete(s)
    return true
  }
  if (c.kind === 'MAJOR' || c.kind === 'PRIZE') {
    if (!is07(s)) return false
    if (c.kind === 'MAJOR') {
      if (!visit('subject', 'method') || !prepareMajor(s, c.subject, c.method)) return false
      if (c.method === 'contest') return true
    } else if (!visit('offerId', 'id') || !acceptPrize(s, c.offerId, c.id)) return false
    enter(s, s.graph[0][0])
    return true
  }
  if (s.phase === 'DUAL_SELECT') {
    if (!isFestivalRun(s) || !dualStep(s, c)) return false
    if (c.kind === 'COMMIT_DUAL') enter(s, s.graph[0][0])
    return true
  }
  switch (c.kind) {
    case 'TOGGLE_61': {
      if (
        !isFestivalRun(s) ||
        s.phase !== 'REWARD_61' ||
        !s.reward61 ||
        !only('uid') ||
        !s.reward61.cards.some((x) => x.uid === c.uid)
      )
        return false
      const r = s.reward61
      r.chosen = r.cards.filter((x) => r.chosen.includes(x.uid) !== (x.uid === c.uid)).map((x) => x.uid)
      return true
    }
    case 'REWARD_61':
      if (!isFestivalRun(s) || !only('offerId', 'chosenUids') || !accept61(s, c.offerId, c.chosenUids))
        return false
      complete(s)
      return true
    case 'REROLL':
      return isFestivalRun(s) && only('offerId') && reroll06(s, c.offerId)
    case 'BACK_COURSE':
      if (!is08(s) || s.phase !== 'STARTER' || !only()) return false
      delete s.pendingCourse
      delete s.starterChoices
      if (s.currentTeacher) s.subject = s.currentTeacher
      else delete s.subject
      s.phase = 'ENROLL'
      return true
    case 'CHOOSE_SUBJECT':
      if (
        s.phase !== 'ENROLL' ||
        s.enrolled.length !== s.stage - 1 ||
        !only('subject') ||
        s.stage >= 4 ||
        (is08(s) && starterIds(s, c.subject).length !== 3) ||
        !(
          (is07(s) ? subjects07 : isFestivalRun(s) ? subjects06 : subjects05) as readonly Subject07[]
        ).includes(c.subject) ||
        s.enrolled.some((k) => k === c.subject)
      )
        return false
      s.subject = s.pendingCourse = c.subject
      s.starterChoices = starterIds(s, c.subject)
      s.phase = 'STARTER'
      return true
    case 'COMMIT_COURSE': {
      const subject = s.pendingCourse
      if (
        s.phase !== 'STARTER' ||
        !subject ||
        s.enrolled.some((k) => k === subject) ||
        s.enrolled.length !== s.stage - 1 ||
        !only('id', 'replaceUid', 'tutorial', 'link') ||
        typeof c.tutorial !== 'boolean' ||
        (c.tutorial && s.stage > 1) ||
        !s.starterChoices?.includes(c.id) ||
        !starterIds(s, subject).includes(c.id)
      )
        return false
      if ('replaceUid' in c) {
        if (
          s.stage === 1 ||
          (isFestivalRun(s) && !replaceable06(s, c.replaceUid!)) ||
          !s.deck.some((x) => x.type === 'basic' && x.uid === c.replaceUid && !x.temporary)
        )
          return false
        s.deck = s.deck.filter((x) => x.uid !== c.replaceUid)
      }
      s.decisions.push({ newSubjects: [subject] })
      s.enrolled = [...s.enrolled, subject]
      s.starterBySubject = { ...s.starterBySubject, [subject]: c.id }
      if (isFestivalRun(s)) s.teachers = [subject]
      s.currentTeacher = subject
      s.starterId = c.id
      s.starterUid = s.reservedUid = addCard(s, c.id, 'starter')
      if (is091(s) && s.stage === 2 && s.bindings091.B22?.length === 1) {
        s.bindings091.B22.push(s.starterUid)
        s.gifts091.at(-1)!.uids = [...s.bindings091.B22]
      }
      if (!validDeck(s.deck, s.ruleset)) return false
      delete s.pendingCourse
      delete s.starterChoices
      if ('link' in c) {
        if (c.link !== false && (!c.link || !linkOptions05(s).includes(c.link))) return false
        s.selectedLink = c.link
      }
      refreshLink05(s)
      if (s.stage === 1) {
        s.tutorial = c.tutorial
        if (is08(s)) {
          const pin = s.graph[0].find((n) => n.subject === subject)
          if (!pin) return false
          s.currentNode = pin.id
          s.visitId = s.runId + '-' + pin.id
        }
      }
      if (!c.tutorial) return beginLesson(s)
      s.phase = 'TUTORIAL'
      return true
    }
    case 'READY':
      if (s.phase !== 'TUTORIAL' || !only()) return false
      return beginLesson(s)
    case 'ENTER': {
      if (s.phase !== 'MAP') return false
      if (!only('nodeId')) return false
      const node = nextNodes05(s).find((n) => n.id === c.nodeId)
      if (!node) return false
      enter(s, node)
      return true
    }
    case 'LINK':
      if (
        !only('pair') ||
        ['BATTLE', 'STARTER', 'ENROLL', 'TUTORIAL', 'MAJOR', 'PRIZE', 'RESULT'].includes(s.phase) ||
        s.selectedLink === c.pair ||
        (c.pair !== false && (!c.pair || !linkOptions05(s).includes(c.pair)))
      )
        return false
      s.selectedLink = c.pair
      return true
    case 'SCHOOL': {
      if (s.phase !== 'SCHOOL' || !s.room || s.visitId !== c.visitId || s.room.visitId !== s.visitId)
        return false
      const result = schoolStep05(s, c)
      if (!result || !validDeck(s.deck, s.ruleset) || s.hp < 1 || s.hp > 80 || s.won < 0) return false
      if (result === 'fight') {
        if (s.ruleset === 'run-0.9.4' && s.room.canFight && s.room.eventId === 'E101') {
          s.resolvedUnknown = s.lastUnknown = 'battle'
          s.questionFight = true
          delete s.room
          startRoomBattle(s, 'battle')
          return true
        }
        if (!isStoryRun(s) || !s.room.canFight || s.room.eventId !== 'E83') return false
        s.resolvedUnknown = s.lastUnknown = 'battle'
        s.questionFight = true
        startRoomBattle(s, 'battle', true)
        return true
      }
      if (result === 'done') complete(s)
      checkReservations(s)
      return true
    }
    case 'REWARD': {
      if (
        (mustTake091(s) && (!c.card || typeof c.card !== 'string' || c.card.startsWith('VOUCHER-'))) ||
        s.phase !== 'REWARD' ||
        !s.offer ||
        !only('card', 'offerId') ||
        c.offerId !== s.offer.id ||
        s.offer.period !== s.floor ||
        (c.card !== null && !s.offer.cards.includes(c.card)) ||
        (is08(s) &&
          c.card !== null &&
          !c.card.startsWith('VOUCHER-') &&
          ((!s.unlockedCardIds.includes(c.card) && (!is09(s) || !trialOffer09(s, c.card))) ||
            !s.enrolled.some((k) => c.card!.startsWith(k))))
      )
        return false
      const voucher = c.card?.startsWith('VOUCHER-')
      if (c.card && !voucher) {
        const uid = addCard(s, c.card, s.floor)
        if (s.local === 1 && s.stage !== 5) {
          s.reservedUid = uid
          if (c.card === partner05(s) && s.deck.some((x) => x.uid === s.starterUid))
            s.companionUid = s.starterUid
        }
      }
      if (isFestivalRun(s) && kindHere(s) === 'battle' && !(is08(s) && s.extraReward08)) {
        s.normalOffer = { cards: [...s.offer.cards], chosen: c.card }
        delete s.reroll
      }
      s.rewards.push({ ...s.offer, chosen: c.card })
      s.offer = null
      if (voucher) s.phase = 'VOUCHER'
      else afterReward(s)
      return true
    }
    case 'RELIC':
      if (is091(s) && s.phase === 'EXAM_GIFT') {
        if (!visit('id', 'giftKey', 'uids') || !c.giftKey || !settleGift091(s, c.giftKey, c.id, c.uids))
          return false
        afterRelic(s)
        return true
      }
      if (!['EXAM_GIFT', 'RELIC'].includes(s.phase) || !visit('id')) return false
      if (is08(s) && s.startRelic08) {
        if (
          !c.id ||
          s.floor !== 1 ||
          s.phase !== 'RELIC' ||
          s.relics.length ||
          !s.unlock08.carryFrom.includes(c.id) ||
          !s.relicOffer.includes(c.id)
        )
          return false
        s.relics.push(c.id)
        s.relicOffer = []
        delete s.startRelic08
        return firstRoom(s)
      }
      if (c.id !== null) {
        if (!s.relicOffer.includes(c.id) || !relicPool05(s).includes(c.id)) return false
        s.relics.push(c.id)
      }
      s.relicOffer = []
      afterRelic(s)
      return true
    case 'CRAFT':
      return visit('pair') && service(s, c)
    case 'REMOVE':
    case 'UPGRADE':
    case 'RESERVE':
      return visit('uid') && typeof c.uid === 'string' && service(s, c)
    case 'DEFER':
    case 'FALLBACK':
    case 'PASS':
      return visit() && service(s, c)
    default:
      return false
  }
}
