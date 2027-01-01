import { editPins091 } from './gifts091'
import {
  applyCommand,
  cards,
  createRunBattle,
  effectiveCard,
  type CombatState,
  type Command,
  type RunBattleConfig,
  type RunCard,
} from '../core'
import { regularEncounters, routeChoices, lesson } from './encounters'
import { appendDecision } from '../curriculum'
import {
  initial091,
  initial092,
  initial093,
  initial094,
  initial09,
  initial08,
  initial071,
  initial07,
  initial06,
  initial05,
  transition05,
  victory05,
} from './advance05'
import { refreshLink05 } from './pool05'
import { initial03, transition03, victory03 } from './advance03'
import { blankProfile, initial04 } from './profile'
import { mayUpgrade, mayRemove, refreshLink } from './project'
import { periodSeed, rewardFor, drafts, starterOptions } from './rewards'
import {
  rulesA,
  rulesB,
  rulesC,
  rules03,
  rules04,
  rules05,
  rules06,
  isClassicSubject,
  rules07,
  rules071,
  rules08,
  rules091,
  rules092,
  rules093,
  rules094,
  type Run094,
  type Run093,
  is092,
  type Run092,
  is091,
  type Run091,
  rules09,
  type Run09,
  is09,
  is08,
  type Run08,
  is071,
  type Run071,
  type Run070,
  is07,
  isFestivalRun,
  type Run07,
  is06,
  isPageRun,
  type Run06,
  type PageRun,
  is05,
  type Run05,
  isTermRun,
  type Run04,
  type Profile,
  type RunMode,
  type Run03,
  isC,
  isCourseRun,
  type RunRuleset,
  subjects,
  type RunAction,
  type RunCommand,
  type RunState,
  type RunStep,
} from './types'

const firstDeck = ['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03']

export function createRun(seed: number, runId: string, ruleset: typeof rules094): Run094
export function createRun(seed: number, runId: string, ruleset: typeof rules093): Run093
export function createRun(seed: number, runId: string, ruleset: typeof rules092): Run092
export function createRun(seed: number, runId: string, ruleset: typeof rules091): Run091
export function createRun(seed: number, runId: string, ruleset: typeof rules09): Run09
export function createRun(seed: number, runId: string, ruleset: typeof rules08): Run08
export function createRun(seed: number, runId: string, ruleset: typeof rules071): Run071
export function createRun(seed: number, runId: string, ruleset: typeof rules07): Run070
export function createRun(seed: number, runId: string, ruleset: typeof rules06): Run06
export function createRun(seed: number, runId: string, ruleset: typeof rules05): Run05
export function createRun(seed: number, runId: string, ruleset: typeof rules03): Run03
export function createRun(seed: number, runId: string, ruleset: typeof rules04): Run04
export function createRun(seed: number, runId: string, ruleset?: RunRuleset): RunState
export function createRun(seed: number, runId: string, ruleset: RunRuleset = rulesC): RunState {
  if (
    ruleset !== rulesA &&
    ruleset !== rulesB &&
    ruleset !== rulesC &&
    ruleset !== rules03 &&
    ruleset !== rules04 &&
    ruleset !== rules05 &&
    ruleset !== rules06 &&
    ruleset !== rules07 &&
    ruleset !== rules071 &&
    ruleset !== rules08 &&
    ruleset !== rules09 &&
    ruleset !== rules091 &&
    ruleset !== rules092 &&
    ruleset !== rules093 &&
    ruleset !== rules094
  )
    throw new Error('지원하지 않는 등반 규칙판입니다.')
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('등반 시드가 잘못됐습니다.')
  if (typeof runId !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(runId))
    throw new Error('등반 ID가 잘못됐습니다.')
  const base: RunState = {
    schemaVersion: 1,
    ruleset,
    runId,
    seed,
    rev: 0,
    phase: 'ENROLL',
    period: 1,
    decisions: [],
    hp: 80,
    deck: [],
    nextUid: 1,
    reservedUid: null,
    route: null,
    bonus: 'none',
    maintenance: 'available',
    offer: null,
    rewards: [],
    rewardRng: { state: periodSeed(seed, 1, 'reward'), calls: 0 },
    battle: null,
    commands: [],
    events: [],
    result: null,
    stats: { battles: 0, turns: 0, damageTaken: 0, cardsPlayed: 0, maxHit: 0 },
  }
  if (ruleset === rules094) return initial094(base, blankProfile('guest'), 'guest')
  if (ruleset === rules093) return initial093(base, blankProfile('guest'), 'guest')
  if (ruleset === rules092) return initial092(base, blankProfile('guest'), 'guest')
  if (ruleset === rules091) return initial091(base, blankProfile('guest'), 'guest')
  if (ruleset === rules09) return initial09(base, blankProfile('guest'), 'guest')
  if (ruleset === rules08) return initial08(base, blankProfile('guest'), 'guest')
  if (ruleset === rules071) return initial071(base, blankProfile('guest'), 'guest')
  if (ruleset === rules07) return initial07(base, blankProfile('guest'), 'guest')
  if (ruleset === rules06) return initial06(base, blankProfile('guest'), 'guest')
  if (ruleset === rules05) return initial05(base, blankProfile('guest'), 'guest')
  if (ruleset === rules04) return initial04(initial03(base), blankProfile('guest'), 'guest')
  return ruleset === rules03 ? initial03(base) : base
}

export function start04(seed: number, runId: string, p: Profile, mode: RunMode = 'regular') {
  return initial04(createRun(seed, runId, rules03), p, mode)
}
export function start05(seed: number, runId: string, p: Profile, mode: RunMode = 'regular') {
  return initial05(createRun(seed, runId), p, mode)
}
export function start06(seed: number, runId: string, p: Profile, mode: RunMode = 'regular') {
  return initial06(createRun(seed, runId), p, mode)
}
export function start07(seed: number, runId: string, p: Profile, mode: RunMode = 'regular') {
  return initial07(createRun(seed, runId), p, mode)
}
export function start071(seed: number, runId: string, p: Profile, mode: RunMode = 'regular') {
  return initial071(createRun(seed, runId), p, mode)
}
export function start08(seed: number, runId: string, p: Profile, mode: RunMode = 'regular') {
  return initial08(createRun(seed, runId), p, mode)
}
export function start094(
  seed: number,
  runId: string,
  p: Profile,
  mode: RunMode = 'regular',
  seat091: 1 | 2 = 1,
) {
  return initial094(createRun(seed, runId), p, mode, p.study?.owned, seat091)
}
export function start093(
  seed: number,
  runId: string,
  p: Profile,
  mode: RunMode = 'regular',
  seat091: 1 | 2 = 1,
) {
  return initial093(createRun(seed, runId), p, mode, p.study?.owned, seat091)
}
export function start092(
  seed: number,
  runId: string,
  p: Profile,
  mode: RunMode = 'regular',
  seat091: 1 | 2 = 1,
) {
  return initial092(createRun(seed, runId), p, mode, p.study?.owned, seat091)
}
export function start091(
  seed: number,
  runId: string,
  p: Profile,
  mode: RunMode = 'regular',
  seat091: 1 | 2 = 1,
) {
  return initial091(createRun(seed, runId), p, mode, p.study?.owned, seat091)
}
export function start09(seed: number, runId: string, p: Profile, mode: RunMode = 'regular') {
  return initial09(createRun(seed, runId), p, mode)
}
export function samePractice(s: Run094, runId: string): Run094
export function samePractice(s: Run093, runId: string): Run093
export function samePractice(s: Run092, runId: string): Run092
export function samePractice(s: Run091, runId: string): Run091
export function samePractice(s: Run09, runId: string): Run09
export function samePractice(s: Run08, runId: string): Run08
export function samePractice(s: Run071, runId: string): Run071
export function samePractice(s: Run07, runId: string): Run07
export function samePractice(s: Run06, runId: string): Run06
export function samePractice(s: Run04, runId: string): Run04
export function samePractice(s: Run05, runId: string): Run05
export function samePractice(s: Run04 | PageRun, runId: string): Run04 | PageRun
export function samePractice(s: Run04 | PageRun, runId: string) {
  if (is092(s))
    return (s.ruleset === rules094 ? initial094 : s.ruleset === rules093 ? initial093 : initial092)(
      createRun(s.seed, runId),
      blankProfile(s.profileId),
      'practice',
      s.learned,
      s.seat091,
      s.transfer092,
    )
  if (is091(s))
    return initial091(createRun(s.seed, runId), blankProfile(s.profileId), 'practice', s.learned, s.seat091)
  if (is09(s)) return initial09(createRun(s.seed, runId), blankProfile(s.profileId), 'practice', s.learned)
  if (is08(s)) return initial08(createRun(s.seed, runId), blankProfile(s.profileId), 'practice', s.learned)
  return (is071(s) ? start071 : is07(s) ? start07 : is06(s) ? start06 : is05(s) ? start05 : start04)(
    s.seed,
    runId,
    { ...blankProfile(s.profileId), xp: s.previousXp, newlyAvailable: s.priorityIds },
    'practice',
  )
}

export function commandFor(s: RunState, action: RunAction): RunCommand {
  return { ...action, runId: s.runId, rev: s.rev, phase: s.phase }
}

export function advanceRun(s: RunState, action: RunAction): RunStep {
  return applyRun(s, commandFor(s, action))
}

export function canUpgrade(s: RunState, uid: string): boolean {
  if (isTermRun(s) || isPageRun(s)) return mayUpgrade(s, uid)
  return s.deck.some((card) => card.uid === uid && card.upgrade === 0)
}

export function canRemove(s: RunState, uid: string): boolean {
  if (isTermRun(s) || isPageRun(s)) return mayRemove(s, uid)
  if (isCourseRun(s)) {
    const remaining = s.deck.filter((card) => card.uid !== uid)
    if (remaining.length < 5 || remaining.length === s.deck.length) return false
    return remaining.some(({ id, upgrade }) => {
      if (id === 'EN06') return true
      if (id === 'SC01') return s.hp > 5
      if (id === 'SC04') return s.hp > 3
      if (id === 'EN03') return remaining.some((c) => ['BA02', 'EN04', 'EN05', 'EN06', 'EN08'].includes(c.id))
      return effectiveCard(id, upgrade, undefined, s.ruleset).kind === 'ATTACK'
    })
  }
  return (
    s.deck.length > 5 &&
    s.deck.some((card) => card.uid === uid) &&
    s.deck.some((card) => card.uid !== uid && ['ATTACK', 'BY_MODE'].includes(cards[card.id].kind))
  )
}

// All mutations below are restricted to the fresh draft of one accepted step.
function add(s: RunState, id: string, upgrade: RunCard['upgrade'] = 0) {
  const uid = 'r' + String(s.nextUid++).padStart(3, '0')
  const source =
    s.phase === 'ENROLL' || s.phase === 'STARTER'
      ? 'starter'
      : s.period === 1
        ? 1
        : s.period === 4
          ? 4
          : s.period === 7
            ? 7
            : 10
  s.deck = [...s.deck, { uid, id, upgrade, ...(isCourseRun(s) ? { source } : {}) }]
  return uid
}

function enterBattle(s: RunState, period: 1 | 4 | 7 | 20, encounter: RunBattleConfig['encounter']) {
  s.battle = createRunBattle({
    seed: periodSeed(s.seed, period, 'combat'),
    encounter,
    hp: s.hp,
    deck: s.deck,
    ...(isCourseRun(s) ? { subject: s.subject!, period, ruleset: s.ruleset } : {}),
    ...(s.reservedUid ? { reservedUid: s.reservedUid } : {}),
  })
  s.period = period
  s.phase = 'BATTLE'
  s.events = []
  s.reservedUid = null
  s.stats.battles++
  s.stats.turns++
}

function firstLesson(s: RunState) {
  enterBattle(s, 1, lesson(s, 1))
}

function acceptStarter(s: RunState, id: string, tutorial: boolean) {
  if (isCourseRun(s)) s.starterId = id
  if (isC(s)) {
    s.tutorial = tutorial
    if (!s.course) s.encounters = regularEncounters(s.seed, tutorial)
  }
  delete s.starterChoices
  s.reservedUid = add(s, id)
  if (tutorial) s.phase = 'TUTORIAL'
  else firstLesson(s)
}

function startCounsel(s: RunState) {
  s.period = 10
  s.phase = 'COUNSEL'
}

function afterOffer(s: RunState) {
  if (s.period === 1) enterBattle(s, 4, lesson(s, 4))
  else if (s.period === 4) {
    s.period = 7
    s.phase = 'ROUTE'
  } else if (s.route === 'BROADCAST' || s.route === 'GRADING' || s.route === 'STREET') {
    s.bonus = s.deck.some((c) => canUpgrade(s, c.uid)) ? 'pending' : 'impossible'
    s.phase = 'BONUS'
  } else startCounsel(s)
}

function finishBattle(s: RunState, battle: CombatState) {
  if (is091(s)) s.won -= battle.spent091 ?? 0
  if (battle.phase === 'LOST') {
    if (
      is092(s) &&
      s.events.some(
        (e) =>
          e.type === 'RESOURCE_CHANGED' && e.resource === 'hp' && e.source === 'overheat' && e.after === 0,
      )
    ) {
      s.result = { won: false, source: 'overheat' }
      s.phase = 'RESULT'
      return
    }
    const hit = s.events.findLast((e) => e.type === 'DAMAGE' && e.target === 'student' && e.hpAfter === 0)
    const killer = battle.enemies.find((enemy) => enemy.instanceId === hit?.source)
    if (!killer || hit?.type !== 'DAMAGE' || !hit.move) throw new Error('마지막 타격의 원인이 없습니다.')
    s.result = { won: false, source: killer.id, move: hit.move }
    s.phase = 'RESULT'
  } else if (isPageRun(s)) {
    victory05(s)
  } else if (isTermRun(s)) {
    victory03(s)
  } else if (s.period === 20) {
    s.result = { won: true }
    s.phase = 'RESULT'
  } else {
    if (s.period !== 1 && s.period !== 4 && s.period !== 7) throw new Error('보상을 받을 수 없는 교시입니다.')
    const { cards, rng } = rewardFor(s.seed, s.period, s)
    s.rewardRng = rng
    s.offer = { id: s.runId + '-' + s.period, period: s.period, cards }
    s.battle = null
    s.phase = 'REWARD'
  }
}

function play(s: RunState, command: Command): RunStep {
  if (!s.battle) throw new Error('전투가 없습니다.')
  const result = applyCommand(s.battle, command)
  if (!result.ok) return { ok: false, state: s, error: result.error, events: [] }
  const { state: battle, events } = result
  s.stats.turns += battle.turn - s.battle.turn
  s.battle = battle
  s.hp = battle.student.hp
  s.events = [...s.events, ...events]
  for (const event of events) {
    if (event.type === 'CARD_PLAYED') {
      s.stats.cardsPlayed++
      if (is07(s))
        s.lastPlayed = {
          id: event.cardId,
          uid: event.uid,
          upgrade: event.upgrade ?? s.deck.find((c) => c.uid === event.uid)?.upgrade ?? 0,
        }
    }
    if (event.type === 'DAMAGE') {
      if (event.source === 'student') s.stats.maxHit = Math.max(s.stats.maxHit, event.raw)
      else if (event.target === 'student') s.stats.damageTaken += event.damage
    }
  }
  if (battle.phase === 'WON' || battle.phase === 'LOST') finishBattle(s, battle)
  return { ok: true, state: s, events, combat: battle }
}

// The command whitelist is also the persistence boundary. Never retain opaque
// metadata, positional card indices, or silently corrected choices on replay.
function commandShape(
  c: RunCommand,
  b: boolean,
  advanced = false,
  festival = false,
  graduation = false,
  revision091 = false,
): boolean {
  const only = (...keys: string[]) =>
    Object.keys(c).every((k) => ['runId', 'rev', 'phase', 'kind', ...keys].includes(k))
  switch (c.kind) {
    case 'REGISTER':
      return (
        b &&
        only('subject', 'course') &&
        subjects.includes(c.subject) &&
        (!('course' in c) || c.course === 'afterSchool')
      )
    case 'PICK_STARTER':
      return b && only('id', 'tutorial') && typeof c.id === 'string' && typeof c.tutorial === 'boolean'
    case 'ENROLL':
      if (typeof c.tutorial !== 'boolean') return false
      if (!b) return only('tutorial', 'course') && (!('course' in c) || c.course === 'afterSchool')
      return (
        only('tutorial', 'subject', 'starterId') &&
        c.subject !== undefined &&
        subjects.includes(c.subject) &&
        drafts[c.subject].starters.includes(c.starterId)
      )
    case 'COMBAT': {
      const v = c.command
      if (!only('command') || !v || typeof v !== 'object' || !Number.isInteger(v.rev)) return false
      if (v.kind === 'TRADE092') return revision091 && Object.keys(v).length === 2
      if (v.kind === 'RELIC_USE')
        return (
          revision091 &&
          Object.keys(v).length === 4 &&
          typeof v.id === 'string' &&
          Array.isArray(v.uids) &&
          v.uids.every((uid) => typeof uid === 'string') &&
          new Set(v.uids).size === v.uids.length
        )
      if (v.kind === 'DISCARD')
        return (
          graduation &&
          Object.keys(v).length === 3 &&
          Array.isArray(v.uids) &&
          v.uids.every((uid) => typeof uid === 'string') &&
          new Set(v.uids).size === v.uids.length
        )
      if (v.kind === 'CHOOSE') return festival && Object.keys(v).length === 3 && typeof v.uid === 'string'
      if (v.kind === 'PAINT')
        return festival && Object.keys(v).length === 3 && ['ATTACK', 'BLOCK', 'SKILL'].includes(v.color)
      if (v.kind === 'END_TURN') return Object.keys(v).length === 2
      if (v.kind === 'EXCHANGE')
        return (
          advanced &&
          ('uid' in v
            ? typeof v.uid === 'string' && Object.keys(v).length === 3
            : Object.keys(v).length === 2)
        )
      if (v.kind === 'HOLD') return b && typeof v.uid === 'string' && Object.keys(v).length === 3
      return (
        v.kind === 'PLAY' &&
        typeof v.uid === 'string' &&
        (!('mode' in v) ||
          v.mode === 'keep' ||
          v.mode === 'convert' ||
          (advanced && typeof v.mode === 'string' && ['heal', 'boost', 'attack', 'evade'].includes(v.mode)) ||
          (b && typeof v.mode === 'string' && ['free', 'paid', 'store', 'process'].includes(v.mode))) &&
        (!('target' in v) || typeof v.target === 'string') &&
        (!('targetUid' in v) || (b && typeof v.targetUid === 'string' && !('target' in v))) &&
        (!('spend' in v) || Number.isInteger(v.spend)) &&
        (!('repeat091' in v) || (revision091 && typeof v.repeat091 === 'boolean')) &&
        (!('waive' in v) || (advanced && typeof v.waive === 'boolean')) &&
        Object.keys(v).every((key) =>
          ['kind', 'rev', 'uid', 'target', 'targetUid', 'spend', 'mode', 'waive', 'repeat091'].includes(key),
        )
      )
    }
    case 'ROUTE':
      return (
        only('route') &&
        (c.route === 'NOISE' ||
          c.route === 'BROADCAST' ||
          c.route === 'GRADING' ||
          c.route === 'CAMPUS' ||
          c.route === 'STREET')
      )
    case 'REWARD':
      return (
        only('offerId', 'card') &&
        typeof c.offerId === 'string' &&
        (c.card === null || typeof c.card === 'string')
      )
    case 'UPGRADE':
    case 'REMOVE':
    case 'COPY':
    case 'RESERVE':
      return only('uid') && typeof c.uid === 'string'
    case 'READY':
    case 'SKIP_BONUS':
    case 'DEFER':
    case 'LEAVE':
    case 'HEAL':
    case 'FALLBACK':
    case 'EXAM':
      return only()
    default:
      return false
  }
}

export function applyRun(previous: RunState, c: RunCommand): RunStep {
  const fail = (error = '단계에 맞지 않는 선택입니다.'): RunStep => ({
    ok: false,
    error,
    state: previous,
    events: [],
  })
  if (!c || c.runId !== previous.runId || c.rev !== previous.rev || c.phase !== previous.phase)
    return fail('이전 등반이나 이미 처리된 선택입니다.')
  if (isPageRun(previous)) {
    if (
      is08(previous) &&
      c.kind !== 'COMBAT' &&
      new Set(previous.deck.map((card) => card.uid)).size !== previous.deck.length
    )
      return fail('같은 카드의 실물 번호를 두 번 사용할 수 없습니다.')
    if (
      previous.floor !== previous.period ||
      previous.floor !== 20 * (previous.stage - 1) + previous.local ||
      previous.local < 1 ||
      previous.local > 20 ||
      previous.stage < 1 ||
      previous.stage > (is07(previous) ? 5 : is06(previous) ? 4 : 3)
    )
      return fail()
    if (c.kind === 'COMBAT') {
      if (
        previous.phase !== 'BATTLE' ||
        !previous.battle ||
        !commandShape(c, true, true, isFestivalRun(previous), is07(previous), is091(previous))
      )
        return fail()
      const s: PageRun = {
        ...previous,
        rev: previous.rev + 1,
        stats: { ...previous.stats },
        commands: [...previous.commands, structuredClone(c)],
      }
      const step = play(s, c.command)
      return step.ok ? step : fail(step.error)
    }
    const s = structuredClone({ ...previous, commands: [], events: [] }) as PageRun
    s.events = previous.events
    let action = c
    if ('successor091' in c) {
      if (!is091(s) || typeof c.successor091 !== 'string' || (c.kind !== 'SCHOOL' && c.kind !== 'REMOVE'))
        return fail()
      action = { ...c }
      delete action.successor091
    }
    if (!transition05(s, action)) return fail()
    if (is091(previous) && is091(s) && !editPins091(s, previous, c)) return fail()
    refreshLink05(s)
    s.commands = [...previous.commands, structuredClone(c)]
    s.rev++
    return { ok: true, state: s, events: [] }
  }
  if (isTermRun(previous)) {
    if (c.kind === 'COMBAT') {
      if (previous.phase !== 'BATTLE' || !previous.battle || !commandShape(c, true, true)) return fail()
      const s: Run03 = {
        ...previous,
        rev: previous.rev + 1,
        stats: { ...previous.stats },
        commands: [...previous.commands, { ...c, command: { ...c.command } }],
      }
      const step = play(s, c.command)
      return step.ok ? step : fail(step.error)
    }
    const s = structuredClone(previous)
    if (!transition03(s, c)) return fail()
    refreshLink(s)
    s.commands.push(structuredClone(c))
    s.rev++
    return { ok: true, state: s, events: [] }
  }
  if ((isC(previous) && c.kind === 'ENROLL') || !commandShape(c, isCourseRun(previous)))
    return fail('잘못된 등반 명령입니다.')
  const captured = c.kind === 'COMBAT' ? { ...c, command: { ...c.command } } : { ...c }
  const s: RunState = {
    ...previous,
    rev: previous.rev + 1,
    stats: { ...previous.stats },
    commands: [...previous.commands, captured],
  }
  const card = 'uid' in c ? s.deck.find((x) => x.uid === c.uid) : undefined
  switch (c.kind) {
    case 'REGISTER':
    case 'ENROLL': {
      if (s.phase !== 'ENROLL') return fail()
      if (c.course) s.course = c.course
      if (c.subject) s.subject = c.subject
      const enrollment = { newSubjects: [s.subject ?? ('EN' as const)] }
      appendDecision(s.decisions, enrollment)
      s.decisions = [...s.decisions, enrollment]
      for (const id of firstDeck) add(s, id)
      if (c.kind === 'REGISTER') {
        s.starterChoices = starterOptions(c.subject)
        s.phase = 'STARTER'
      } else {
        acceptStarter(s, c.starterId ?? 'EN06', c.tutorial)
      }
      break
    }
    case 'PICK_STARTER':
      if (
        s.phase !== 'STARTER' ||
        !s.subject ||
        !s.starterChoices?.includes(c.id) ||
        !isClassicSubject(s.subject) ||
        !starterOptions(s.subject).includes(c.id)
      )
        return fail('선생님이 제시한 카드 중 한 장을 선택하세요.')
      acceptStarter(s, c.id, c.tutorial)
      break
    case 'READY':
      if (s.phase !== 'TUTORIAL') return fail()
      firstLesson(s)
      break
    case 'COMBAT': {
      if (s.phase !== 'BATTLE') return fail()
      const result = play(s, c.command)
      return result.ok ? result : fail(result.error)
    }
    case 'REWARD':
      if (
        s.phase !== 'REWARD' ||
        !s.offer ||
        s.offer.id !== c.offerId ||
        s.offer.period !== s.period ||
        (c.card !== null && !s.offer.cards.includes(c.card))
      )
        return fail('유효하지 않은 수업 보상입니다.')
      if (c.card !== null) {
        const uid = add(s, c.card)
        if (isC(s) && s.period === 1) s.reservedUid = uid
      }
      s.rewards = [...s.rewards, { ...s.offer, chosen: c.card }]
      s.offer = null
      afterOffer(s)
      break
    case 'ROUTE':
      if (s.phase !== 'ROUTE' || !routeChoices(s).includes(c.route)) return fail()
      enterBattle(s, 7, lesson(s, 7, c.route))
      s.route = c.route
      break
    case 'SKIP_BONUS':
      if (s.phase !== 'BONUS' || s.bonus !== 'impossible') return fail()
      s.phase = 'EARLY'
      break
    case 'DEFER':
      if (s.phase !== 'EARLY') return fail()
      startCounsel(s)
      break
    case 'COPY':
    case 'LEAVE':
    case 'REMOVE':
    case 'UPGRADE':
    case 'FALLBACK': {
      const counseling = s.phase === 'COUNSEL'
      const bonus = s.phase === 'BONUS' && s.bonus === 'pending'
      const service = (s.phase === 'STUDY' || s.phase === 'EARLY') && s.maintenance === 'available'
      if (c.kind === 'COPY') {
        if (!counseling || !card) return fail()
        add(s, card.id, card.upgrade)
      } else if (c.kind === 'LEAVE') {
        if (!counseling) return fail()
      } else if (c.kind === 'UPGRADE') {
        if (!(bonus || service) || !canUpgrade(s, c.uid)) return fail()
        s.deck = s.deck.map((x) => (x.uid === c.uid ? { ...x, upgrade: 1 } : x))
      } else if (c.kind === 'REMOVE') {
        if (!(counseling || service) || !canRemove(s, c.uid)) return fail()
        s.deck = s.deck.filter((x) => x.uid !== c.uid)
        if (c.uid === s.reservedUid) {
          s.reservedUid = null
          s.phase = 'RESELECT'
        }
      } else {
        if (!service || s.deck.some((x) => canRemove(s, x.uid) || canUpgrade(s, x.uid))) return fail()
        s.hp = Math.min(80, s.hp + 8)
      }
      if (bonus) {
        s.bonus = 'used'
        s.phase = 'EARLY'
      } else if (counseling) {
        s.period = 13
        s.phase = 'LUNCH'
      } else {
        s.maintenance = 'used'
        if (s.phase === 'EARLY') startCounsel(s)
      }
      break
    }
    case 'RESERVE':
    case 'HEAL':
      if (c.kind === 'RESERVE') {
        if (!(s.phase === 'LUNCH' || s.phase === 'RESELECT') || !card) return fail()
        s.reservedUid = c.uid
      } else {
        if (s.phase !== 'LUNCH') return fail()
        s.hp = Math.min(80, s.hp + 12)
      }
      s.period = 17
      s.phase = 'STUDY'
      break
    case 'EXAM':
      if (s.phase !== 'STUDY' || s.maintenance !== 'used') return fail()
      enterBattle(s, 20, 'EXAM')
      break
  }
  return { ok: true, state: s, events: [] }
}
