import { energy094 } from './economy094'
import { activeRelics094 } from '../content/relics094'
import { exhaust094 } from '../content/cards094'
import { wall094, teams094 } from '../content/wall094'
import { setupWall094 } from './wall094'
import { exhaust093 } from '../content/cards093'
import { activeRelics092 } from '../content/relics092'
import { exhaust092 } from '../content/cards092'
import { activeRelics091 } from '../content/relics091'
import { initGifts091, opening091, bonusEnergy091, trigger091 } from './gifts091'
import { row09, exhaust09 } from '../content/cards09'
import { lesson09 } from './lesson09'
import { isVisitorId, visitors, shell, visitorGroups } from '../content/visitors'
import { prepareVisitors } from './visitors'
import { preparePaper } from './regular'
import { emptyRelics071, relicStep071 } from './relics071'
import { initDawn07 } from './exam07'
import {
  dawnTeams,
  dawnEncounter,
  cards07,
  upgrades07,
  fusion07,
  relics07,
  specialRelics07,
} from '../content/catalog07'
import { setTarget094, initFestival06, teacherMove06, scripted06, question06 } from './exam06'
import { initExam09 } from './exam09'
import {
  festivalEncounter,
  slots06,
  festivalTeams,
  cards06,
  upgrades06,
  fusion06,
  relics06,
} from '../content/catalog06'
import { activeLink, specialCards, standHP, relics } from '../content/advanced'
import { cards05, upgrades05, fusion05, relics05 } from '../content/catalog05'
import {
  base,
  decks,
  encounters,
  enemies,
  enemyData,
  ruleset,
  runRuleset,
  runRulesetB,
  runRulesetC,
  runRuleset03,
  runRuleset04,
  runRuleset05,
  runRuleset06,
  runRuleset071,
  runRuleset08,
  runRuleset09,
  isDawnRuleset,
  eventRelics071,
  isFestivalRuleset,
  isAscentRuleset,
  isBuildRuleset,
  isAdvancedRuleset,
  cards04,
  upgrades04,
  relics04,
  isCourseRuleset,
  isRegularEncounter,
  upgrades,
  upgradesB,
} from '../content'
import type {
  BattleConfig,
  CombatEvent,
  CombatState,
  Enemy,
  EnemyId,
  LabId,
  Pile,
  RunBattleConfig,
  RunCard,
  Subject07,
} from './types'

const scenarios = {
  WALL: { deck: 'BRIDGE', encounter: 'BROADCAST', hand: ['TE03', 'EN02', 'EN03', 'BA01', 'BA02'] },
  THRESHOLD: { deck: 'LIMIT', encounter: 'BROADCAST', hand: ['SC01', 'PE02', 'PE03', 'BA01', 'BA02'] },
  PARTS: { deck: 'TE', encounter: 'BOOK', hand: ['TE02', 'TE01', 'TE04', 'BA01', 'BA02'] },
} as const

export function labConfig(lab: LabId, hp = 45): BattleConfig {
  if (!Object.hasOwn(scenarios, lab) || (lab === 'THRESHOLD' && hp !== 45 && hp !== 46)) {
    throw new RangeError('실험 설정이 올바르지 않습니다.')
  }
  const { deck, encounter } = scenarios[lab]
  return { deck, encounter, seed: 20261226, lab, ...(lab === 'THRESHOLD' ? { hp } : {}) }
}

function normalize({ deck, encounter, seed, lab, hp }: BattleConfig): BattleConfig {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('시드 범위 오류')
  if (festivalEncounter(encounter) || !Object.hasOwn(decks, deck) || !Object.hasOwn(encounters, encounter))
    throw new RangeError('덱·편성 오류')
  if (lab !== undefined) {
    const expected = labConfig(lab, hp)
    if (
      deck !== expected.deck ||
      encounter !== expected.encounter ||
      seed !== expected.seed ||
      (lab !== 'THRESHOLD' && hp !== undefined)
    )
      throw new RangeError('고정 실험 설정 불일치')
    return expected
  }
  if (hp !== undefined) throw new RangeError('일반 전투의 시작 체력은 고정입니다.')
  return { deck, encounter, seed }
}

export function rollIndex09(s: CombatState, length: number) {
  s.rngState = (Math.imul(1664525, s.rngState) + 1013904223) >>> 0
  s.calls++
  return Math.floor((s.rngState / 4294967296) * length)
}
// Consume the same stream when drawing a random physical basic.
function shuffle(s: CombatState, pile: string[]) {
  for (let i = pile.length - 1; i > 0; --i) {
    const j = rollIndex09(s, i + 1)
    const temp = pile[i]
    pile[i] = pile[j]
    pile[j] = temp
  }
}

const owner = { source: 'student', target: 'student' }
export function expireDiscount(s: CombatState, uid: string) {
  if (!s.cards[uid].discount) return
  const card = { ...s.cards[uid] }
  delete card.discount
  delete card.source094
  s.cards = { ...s.cards, [uid]: card }
}
export function move(s: CombatState, events: CombatEvent[], from: Pile, to: Pile, index = 0) {
  const [uid] = s[from]!.splice(index, 1)
  if (from === 'hand' && s.lesson09?.society092) {
    const l = s.lesson09,
      society = l.society092!
    for (const key of ['off092/', 'free092/', 'found092/', 'pass093/']) delete l.turn[key + uid]
    if (s.ruleset === 'run-0.9.4') {
      delete l.turn['marketBonus094/' + uid]
      delete l.turn['repeat094/' + uid]
      if (to !== 'resolving') {
        const choices = s.gifts091!.selected
        for (const key of ['B14', 'B18']) if (choices[key]?.includes(uid)) delete choices[key]
      }
    }
    if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') delete l.turn['extra/' + uid]
    if (s.ruleset === 'run-0.9.4' && to !== 'resolving') {
      delete l.turn['hit094/' + uid]
      delete l.turn['bonus094/' + uid]
    }
    if (to !== 'resolving')
      society.routes = society.routes.filter((r) => r.first === uid || r.done || (r.a !== uid && r.b !== uid))
  }
  if (from === 'hand') expireDiscount(s, uid)
  s[to]!.push(uid)
  events.push({ type: 'CARD_MOVED', ...owner, from, to, uid, cardId: s.cards[uid].id })
  return uid
}

export function draw(s: CombatState, events: CombatEvent[], amount: number) {
  if (s.gifts091?.used.B16) return
  for (let i = 0; i < amount && s.hand.length < base.handLimit; i++) {
    if (!s.draw.length) {
      if (!s.discard.length) break
      shuffle(s, s.discard)
      events.push({ type: 'SHUFFLE', ...owner, count: s.discard.length })
      while (s.discard.length) move(s, events, 'discard', 'draw')
    }
    const uid = move(s, events, 'draw', 'hand')
    const card = s.cards[uid]
    if (
      s.advanced?.upgradeDraw &&
      !card.upgrade &&
      Object.hasOwn(
        isDawnRuleset(s.ruleset)
          ? upgrades07
          : s.ruleset === runRuleset06
            ? upgrades06
            : s.ruleset === runRuleset05
              ? upgrades05
              : s.ruleset === runRuleset04
                ? upgrades04
                : upgradesB,
        card.id,
      )
    ) {
      delete s.advanced.upgradeDraw
      s.cards = { ...s.cards, [uid]: { ...card, upgrade: 1, temporaryUpgrade: true } }
      events.push({ type: 'ADVANCED', effect: 'UPGRADE', uid, cardId: card.id, ...owner })
    }
    events.push({ type: 'DRAW', ...owner, uid, cardId: s.cards[uid].id })
  }
}

function blank(config: CombatState['config'], entryHp: number): CombatState {
  const { encounter, seed, lab } = config
  const roster = wall094(encounter)
    ? teams094[encounter].actors
    : encounter === 'EXAM'
      ? ['teacher' as const]
      : encounter === 'MILK071'
        ? ['milk071' as const]
        : dawnEncounter(encounter)
          ? dawnTeams[encounter].actors
          : festivalEncounter(encounter)
            ? slots06[encounter]
            : encounters[encounter]
  const slots = roster.map((id, i): Enemy => {
    const { hp } = enemies[id]
    return {
      id,
      instanceId: 'e' + (i + 1),
      hp: lab === 'PARTS' ? 18 : hp,
      maxHp: hp,

      block: id === 'pollock' ? shell : 0,
      index: lab === 'WALL' && id === 'scooter' ? 1 : 0,
      disrupted: false,
      fallen: false,
      ...(id === 'teacher' ? { note: 0 } : {}),
      intent: isRegularEncounter(encounter)
        ? (enemies[id].loop[0] as Enemy['intent'])
        : isVisitorId(id)
          ? visitors[id].loop[0]
          : id === 'teacher'
            ? 'example'
            : id === 'textbook'
              ? 'read'
              : id === 'scooter'
                ? lab === 'WALL'
                  ? 'rush'
                  : 'charge'
                : lab === 'WALL'
                  ? 'echo'
                  : 'noise',
    }
  })
  const state: CombatState = {
    config,
    schemaVersion: 1,
    ruleset,
    rngState: seed,
    calls: 0,
    rev: 0,
    turn: 1,
    phase: 'PLAYER',
    enemies: slots,
    student: {
      hp: entryHp,
      maxHp: base.maxHp,
      energy: base.energy,
      block: 0,
      amplifiable: 0,
      dodge: 0,
      parts: lab === 'PARTS' ? 2 : 0,
      heat: 0,
      momentum: 0,
      primed: false,
      runDrawUsed: false,
    },
    cards: {},
    hand: [],
    draw: [],
    discard: [],
    exhaust: [],
    resolving: [],
    played: [],
  }
  return state
}

export function createBattle(input: CombatState['config']): CombatState & { config: BattleConfig } {
  if (input.encounter === 'EXAM') throw new RangeError('시험은 등반에서만 시작할 수 있습니다.')
  if (input.deck === 'KO' || input.deck === 'MU') throw new RangeError('전투실 덱 오류')
  const config = normalize(input as BattleConfig)
  const { deck, lab } = config
  const state = blank(config, config.hp ?? base.hp)
  decks[deck].forEach((id, i) => {
    const uid = 'c' + String(i + 1).padStart(2, '0')
    state.cards[uid] = { id }
    state.draw.push(uid)
  })
  if (lab) {
    for (const id of scenarios[lab].hand) {
      const index = state.draw.findIndex((uid) => state.cards[uid].id === id)
      if (index < 0) throw new Error(`fixtures/combat.json [${id}] ${lab} 실험 카드 누락`)
      move(state, [], 'draw', 'hand', index)
    }
  }
  shuffle(state, state.draw)
  if (!lab) draw(state, [], base.draw)
  prepareVisitors(state)
  preparePaper(state)
  return { ...state, config }
}

const teachers: Record<Subject07, EnemyId> = {
  EN: 'teacher',
  SC: 'science',
  TE: 'technology',
  PE: 'pe',
  KO: 'korean',
  MU: 'music',
  MA: 'math',
  AR: 'art',
  HI: 'history',
  HO: 'homeEc',
  ET: 'ethics',
  SO: 'social',
}
export const applicationExamHp = 132
export function hasSubject(s: CombatState, subject: Subject07) {
  return isAdvancedRuleset(s.ruleset) ? !!s.runConfig?.enrolled?.includes(subject) : s.config.deck === subject
}

// Routes are validated by the run. A classroom on the second map, a surprise
// battle or a detour is not bound to the old B/C period table.
function validateCourse(input: RunBattleConfig, subject: Subject07) {
  const enrolled = input.enrolled ?? [subject]
  const modern = isAscentRuleset(input.ruleset)
  const festival = isFestivalRuleset(input.ruleset),
    dawn = isDawnRuleset(input.ruleset)
  if (
    enrolled.length < 1 ||
    enrolled.length > (festival ? 5 : modern ? 3 : 2) ||
    new Set(enrolled).size !== enrolled.length ||
    enrolled.at(-1) !== subject ||
    enrolled.some(
      (id) =>
        !Object.hasOwn(teachers, id) ||
        (!dawn && ['HI', 'HO', 'ET', 'SO'].includes(id)) ||
        (!festival && (id === 'MA' || id === 'AR')) ||
        (!modern && (id === 'KO' || id === 'MU')),
    )
  )
    throw new RangeError('수강 이력과 담당 교사가 일치하지 않습니다.')
  if (modern) {
    const floor = input.period
    const study =
      input.ruleset === runRuleset08 ||
      input.ruleset === runRuleset09 ||
      input.ruleset === 'run-0.9.1' ||
      input.ruleset === 'run-0.9.2' ||
      input.ruleset === 'run-0.9.3' ||
      input.ruleset === 'run-0.9.4'
    if (
      !study &&
      ['CAMPUS_TEAM', 'FIELD_TEAM', 'STREET_TEAM', 'FEST_PARADE', 'DAWN_RALLY'].includes(input.encounter)
    )
      throw new RangeError('이 규칙판에는 없는 위험 전투입니다.')
    if (wall094(input.encounter)) {
      const team = teams094[input.encounter]
      if (
        input.ruleset !== 'run-0.9.4' ||
        !floor ||
        floor < team.from ||
        floor > team.through ||
        (input.encounter === 'ROPE94' && floor !== 26 && floor !== 35)
      )
        throw new RangeError('신규 편성 층 오류')
    } else if (input.encounter === 'MILK071') {
      if ((!study && input.ruleset !== runRuleset071) || !floor || floor < 81 || floor >= 97)
        throw new RangeError('김우유 편성 오류')
    } else if (dawnEncounter(input.encounter) || (floor ?? 0) > 80) {
      if (!dawn || !dawnEncounter(input.encounter) || !floor) throw new RangeError('졸업 편성 오류')
      const entry = dawnTeams[input.encounter]
      if (
        (entry.floor && entry.floor !== floor) ||
        (entry.from && floor < entry.from) ||
        (entry.through && floor > entry.through)
      )
        throw new RangeError('졸업 층 오류')
    } else if (festival && floor) {
      const id = input.encounter
      const entry = festivalEncounter(id) ? festivalTeams[id] : undefined
      if (
        (floor >= 61 && enrolled.length < 2) ||
        (floor === 61) !== (id === 'FEST_INTRO') ||
        (floor < 61 && entry && !(study && id.endsWith('_TEAM'))) ||
        (floor > 61 && floor < 80 && !entry) ||
        (entry?.from && floor < entry.from) ||
        (entry?.through && floor > entry.through)
      )
        throw new RangeError('축제 편성 오류')
    }
    if (
      !floor ||
      !Number.isInteger(floor) ||
      floor < 1 ||
      floor > (dawn ? 100 : festival ? 80 : 60) ||
      (input.encounter === 'EXAM') !== (floor !== 100 && floor % 20 === 0) ||
      (floor <= 40 && ['TAXI', 'HUSTLER'].includes(input.encounter))
    )
      throw new RangeError('전투 층 오류')
    return [...enrolled]
  }
  const periods = input.encounter === 'EXAM' ? [20, 40] : [1, 4, 7, 10, 13, 21, 24, 27, 30, 33]
  if (!input.period || !periods.includes(input.period)) throw new RangeError('등반 교시 오류')
  return [...enrolled]
}
const periods = {
  BOOK: 1,
  RUSH: 4,
  M02: 4,
  M05: 4,
  M07: 4,
  BROADCAST: 7,
  GRADING: 7,
  NOISE: 7,
  EXAM: 20,
} as const

function validPeriod(encounter: RunBattleConfig['encounter'], period: RunBattleConfig['period']) {
  if (visitorGroups.classroom.some((id) => id === encounter)) return period === 1
  if (visitorGroups.campus.some((id) => id === encounter)) return period === 4 || period === 7
  if (visitorGroups.street.some((id) => id === encounter)) return period === 7
  return Object.hasOwn(periods, encounter) && periods[encounter as keyof typeof periods] === period
}

export function newEnemy(s: CombatState, id: EnemyId, instanceId: string): Enemy {
  const { hp: baseHp, loop } = enemyData(id, s.ruleset, s.config.encounter)
  const final = isAscentRuleset(s.ruleset) && s.runConfig?.period === 60
  const hp =
    id === 'stand'
      ? standHP(s)
      : final
        ? 150
        : isAdvancedRuleset(s.ruleset) && s.runConfig?.period === 40
          ? applicationExamHp
          : baseHp
  const first = loop[0]
  return {
    id,
    instanceId,
    hp,
    maxHp: hp,
    ...(isDawnRuleset(s.ruleset)
      ? s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
        ? { poison: 0 }
        : { poison: 0, timeline: [0, 0] as [number, number] }
      : {}),
    block: id === 'pollock' ? shell : 0,
    index: 0,
    intent: first === 'listen' ? 'noise' : (first ?? null),
    disrupted: false,
    fallen: false,
    ...(id === 'teacher' ? { note: 0 } : {}),
    ...(id === 'science' ? { beaker: 0, stamps: [] } : {}),
    ...(final && ['teacher', 'science', 'technology', 'pe'].includes(id) ? { application: true } : {}),
    ...(id === 'scooter'
      ? {
          chargeLoss: 0,
          weak: false,
          threshold: s.config.encounter === 'BROADCAST' ? (s.runConfig?.balance?.elite ?? 18) : 14,
        }
      : {}),
  }
}

export function createRunBattle(input: RunBattleConfig): CombatState {
  return startBattle(input)
}

function startBattle(input: RunBattleConfig, reviewHand?: readonly string[]): CombatState {
  const { seed, deck, hp, reservedUid, encounter } = input
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('전투 시드 범위 오류')
  if (
    typeof encounter !== 'string' ||
    (encounter !== 'EXAM' &&
      encounter !== 'MILK071' &&
      !wall094(encounter) &&
      !festivalEncounter(encounter) &&
      !dawnEncounter(encounter) &&
      !Object.hasOwn(encounters, encounter))
  )
    throw new RangeError('등반 편성 오류')
  if (!Number.isInteger(hp) || hp < 1 || hp > base.maxHp) throw new RangeError('등반 진입 체력 오류')
  if (!Array.isArray(deck) || deck.length < base.draw) throw new RangeError('등반 덱 크기 오류')
  const course = isCourseRuleset(input.ruleset)
  const latest = isAdvancedRuleset(input.ruleset)
  const builds = isBuildRuleset(input.ruleset)
  const modern = isAscentRuleset(input.ruleset)
  const festival = isFestivalRuleset(input.ruleset),
    dawn = isDawnRuleset(input.ruleset)
  if (
    !dawn &&
    (dawnEncounter(encounter) || input.major || input.majorRelic || input.bellSubjects || input.effects?.hand)
  )
    throw new RangeError('졸업 전용 편성')
  const study =
    input.ruleset === runRuleset08 ||
    input.ruleset === runRuleset09 ||
    input.ruleset === 'run-0.9.1' ||
    input.ruleset === 'run-0.9.2' ||
    input.ruleset === 'run-0.9.3' ||
    input.ruleset === 'run-0.9.4'
  const stories = study || input.ruleset === runRuleset071
  if (input.riskBlock !== undefined && (!study || typeof input.riskBlock !== 'boolean'))
    throw new RangeError('사건 위험 전투 규칙 오류')
  const current094 = input.ruleset === 'run-0.9.4'
  const stage094 = input.focus094 ?? 0
  if (
    (!current094 && (input.focus094 !== undefined || input.night094 !== undefined)) ||
    !Number.isInteger(stage094) ||
    stage094 < 0 ||
    stage094 > 3 ||
    (input.night094 !== undefined && typeof input.night094 !== 'boolean')
  )
    throw new RangeError('집중 단계 오류')
  const focus = current094 ? energy094(stage094, 1) : (input.openingEnergy ?? 3)
  if (
    (!study && input.openingEnergy !== undefined) ||
    (study && (!Number.isInteger(focus) || focus < 3 || focus > 6))
  )
    throw new RangeError('전투 첫 턴 정신력 오류')
  if (encounter === 'MILK071' && !stories) throw new RangeError('사건 전용 편성 오류')
  if ((input.sourceEvent !== undefined || input.rewardIds !== undefined) && encounter !== 'MILK071')
    throw new RangeError('사건 전투 출처 오류')
  let opening = base.draw + (input.effects?.hand ?? 0)
  if (stories && (!Number.isSafeInteger(opening) || opening < 1 || opening > base.handLimit))
    throw new RangeError('첫 손 예약 수 오류')
  if (!festival && festivalEncounter(encounter)) throw new RangeError('축제 전용 편성')
  if (!modern && input.reservedUids !== undefined) throw new RangeError('추가 예약 오류')
  if (!builds && input.companionUid !== undefined)
    throw new RangeError('동반 예약은 0.4 이후에만 사용할 수 있습니다.')
  if (input.ruleset !== undefined && !course && input.ruleset !== runRuleset)
    throw new RangeError('등반 규칙판 오류')
  if (isRegularEncounter(encounter) && input.ruleset !== runRulesetC && !latest)
    throw new RangeError('규칙판에서 지원하지 않는 편성')
  const subject = course ? input.subject : 'EN'
  if (
    !subject ||
    !Object.hasOwn(teachers, subject) ||
    (!dawn && ['HI', 'HO', 'ET', 'SO'].includes(subject)) ||
    (!festival && (subject === 'MA' || subject === 'AR')) ||
    (!modern && (subject === 'KO' || subject === 'MU')) ||
    (course && !latest && !validPeriod(encounter, input.period))
  )
    throw new RangeError('수강 또는 교시 오류')
  const config: CombatState['config'] =
    encounter === 'EXAM' ? { deck: subject, encounter: 'EXAM', seed } : { deck: subject, encounter, seed }
  const s = blank(config, hp)
  s.ruleset = course ? input.ruleset! : runRuleset
  s.runConfig = { deck: [], encounter, hp, seed }
  if (course) {
    Object.assign(s.runConfig, { ruleset: s.ruleset, period: input.period, subject })
    if (latest) {
      s.runConfig.enrolled = validateCourse(input, subject)
      if (study) {
        if (current094) {
          s.runConfig.focus094 = stage094
          if (input.night094) s.runConfig.night094 = true
        } else s.runConfig.openingEnergy = focus
        if (input.riskBlock) s.runConfig.riskBlock = true
        s.student.energy = focus
      }
      if (stories) {
        if (input.visitId !== undefined) {
          if (typeof input.visitId !== 'string' || !input.visitId) throw new RangeError('전투 방문 ID 오류')
          s.runConfig.visitId = input.visitId
        }
        if (encounter === 'MILK071') {
          if (input.sourceEvent !== undefined && input.sourceEvent !== 'E83')
            throw new RangeError('사건 출처 오류')
          s.runConfig.sourceEvent = 'E83'
          if (input.rewardIds !== undefined) {
            if (
              !Array.isArray(input.rewardIds) ||
              !input.rewardIds.length ||
              input.rewardIds.length > 2 ||
              new Set(input.rewardIds).size !== input.rewardIds.length ||
              input.rewardIds.some((id) => typeof id !== 'string' || !Object.hasOwn(cards07, id))
            )
              throw new RangeError('사건 보상 오류')
            s.runConfig.rewardIds = input.rewardIds.slice()
          }
        }
      }
      if (dawn) {
        if (input.major) {
          if (!s.runConfig.enrolled.includes(input.major)) throw new RangeError('주력 과목 오류')
          s.runConfig.major = input.major
        }
        if (input.majorRelic) {
          if (
            !Object.hasOwn(specialRelics07, input.majorRelic) ||
            input.majorRelic !== 'SP_' + (input.major ?? subject)
          )
            throw new RangeError('주력 유물 오류')
          s.runConfig.majorRelic = input.majorRelic
        }
        if (input.bellSubjects) {
          if (
            input.bellSubjects.length !== 2 ||
            new Set(input.bellSubjects).size !== 2 ||
            input.bellSubjects.some((x) => !s.runConfig!.enrolled!.includes(x))
          )
            throw new RangeError('종 과목 오류')
          s.runConfig.bellSubjects = [...input.bellSubjects]
        }
        if (input.effects?.hand !== undefined && !Number.isInteger(input.effects.hand))
          throw new RangeError('첫 손 크기 오류')
      }
      if (input.link !== undefined) s.runConfig.link = input.link
      if (input.effects) s.runConfig.effects = { ...input.effects }
      if (input.relics) {
        if (
          new Set(input.relics).size !== input.relics.length ||
          input.relics.some((id) =>
            input.ruleset === 'run-0.9.1' ||
            input.ruleset === 'run-0.9.2' ||
            input.ruleset === 'run-0.9.3' ||
            input.ruleset === 'run-0.9.4'
              ? !(
                  input.ruleset === 'run-0.9.2' ||
                  input.ruleset === 'run-0.9.3' ||
                  input.ruleset === 'run-0.9.4'
                    ? current094
                      ? activeRelics094
                      : activeRelics092
                    : activeRelics091
                ).includes(id) || id.startsWith('SP_')
              : !(stories && Object.hasOwn(eventRelics071, id)) &&
                !Object.hasOwn(
                  dawn ? relics07 : festival ? relics06 : modern ? relics05 : builds ? relics04 : relics,
                  id,
                ),
          )
        )
          throw new RangeError('유물 중복 또는 등록 오류')
        s.runConfig.relics = [...input.relics]
      }
      const link = activeLink({ ...s.runConfig, deck })
      s.advanced = { ...(link ? { link } : {}), payments: [], counters: [], usedRelics: [] }
      const effects = input.effects
      if (effects) {
        s.student.energy = Math.max(
          0,
          Math.min(stories ? 8 : festival ? 7 : 6, s.student.energy + (effects.energy ?? 0)),
        )
        s.student.block = effects.block ?? 0
        if (effects.dodge) {
          s.advanced.schoolDodge = true
          s.student.dodge = 1
        }
      }
    }
    if (input.balance) s.runConfig.balance = { ...input.balance }
    if (festival) initFestival06(s)
    const roster = wall094(encounter)
      ? teams094[encounter].actors
      : input.ruleset === 'run-0.9.4' && encounter === 'CAMPUS_TEAM'
        ? (['cleat', 'broom'] as const)
        : encounter === 'EXAM'
          ? (s.festival?.teachers ?? [subject]).map((id) => teachers[id])
          : encounter === 'MILK071'
            ? ['milk071' as const]
            : dawnEncounter(encounter)
              ? dawnTeams[encounter].actors
              : festivalEncounter(encounter)
                ? slots06[encounter]
                : encounters[encounter]
    s.enemies = roster.map((id, i) => {
      const e = newEnemy(s, id, 'e' + (i + 1))
      if (festival) {
        if (encounter === 'EXAM') {
          e.subject = s.festival!.teachers[i]
          if (s.festival!.exam) {
            e.hp = e.maxHp = 110
            e.intent = teacherMove06(s.festival!.exam, e.subject)
            delete e.note
            delete e.beaker
            delete e.stamps
          }
        } else if (dawnEncounter(encounter)) {
          e.hp = e.maxHp = dawnTeams[encounter].hp[i]
          if (scripted06(s)) e.intent = 'dawn'
        } else if (festivalEncounter(encounter)) {
          e.hp = e.maxHp = festivalTeams[encounter].hp[i]
          if (scripted06(s)) e.intent = 'festival'
        }
        setupWall094(s, e, i)
        if (input.riskBlock) e.block += 5
        if (i === 0 && input.effects?.enemyBlock) e.block += input.effects.enemyBlock
      }
      return e
    })
    if (
      input.ruleset === runRuleset09 ||
      input.ruleset === 'run-0.9.1' ||
      input.ruleset === 'run-0.9.2' ||
      input.ruleset === 'run-0.9.3' ||
      input.ruleset === 'run-0.9.4'
    )
      s.lesson09 = lesson09()
    if (current094) s.lesson09!.v094 = true
    if (
      input.ruleset === 'run-0.9.1' ||
      input.ruleset === 'run-0.9.2' ||
      input.ruleset === 'run-0.9.3' ||
      input.ruleset === 'run-0.9.4'
    ) {
      if (input.ruleset === 'run-0.9.2' || input.ruleset === 'run-0.9.3' || input.ruleset === 'run-0.9.4')
        s.lesson09!.science092 = { last: 0, total: 0, balance: 0, insulation: 0, ribbon: 0, settled: 0 }
      if (input.ruleset === 'run-0.9.2' || input.ruleset === 'run-0.9.3' || input.ruleset === 'run-0.9.4')
        s.lesson09!.society092 = { routes: [] }
      initGifts091(s, input)
      s.student.energy = current094
        ? Math.max(
            0,
            Math.min(
              7,
              focus + Number(!!input.night094) + (input.effects?.energy ?? 0) + bonusEnergy091(s, 1),
            ),
          )
        : Math.min(7, s.student.energy + bonusEnergy091(s, 1))
    }
    initExam09(s)
    if (dawn) initDawn07(s)
    // Exact payment is otherwise impossible on a three-energy opening.
    // This is a turn-local top-up, never a change to the learned base.
    if (
      study &&
      !current094 &&
      !s.exam09 &&
      s.student.energy < 4 &&
      ((s.festival?.exam && question06(s.festival.exam) === 'MA') || s.dawn?.question === 'MA')
    ) {
      s.openingLoan = 4 - s.student.energy
      s.student.energy = 4
    }
    Object.assign(s.student, {
      plays: 0,
      attacks: 0,
      lastLoss: 0,
      report: 0,
      nextBlock: 0,
      attackLocked: false,
    })
  }
  for (const physical of deck) {
    const { uid, id, upgrade, source } = physical
    if (typeof uid !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(uid) || uid in s.cards)
      throw new RangeError('잘못되거나 중복된 실물 ID')
    if (
      typeof id !== 'string' ||
      !(
        Object.hasOwn(
          dawn
            ? upgrades07
            : festival
              ? upgrades06
              : modern
                ? upgrades05
                : builds
                  ? upgrades04
                  : course
                    ? upgradesB
                    : upgrades,
          id,
        ) ||
        (latest &&
          !upgrade &&
          (Object.hasOwn(specialCards, id) ||
            (modern && Object.hasOwn(fusion05, id)) ||
            (dawn && Object.hasOwn(fusion07, id)) ||
            (festival && Object.hasOwn(fusion06, id))))
      ) ||
      (upgrade !== 0 && upgrade !== 1)
    )
      throw new RangeError('등반 카드 또는 강화 오류')
    s.runConfig.deck.push(
      latest ? { ...physical } : { uid, id, upgrade, ...(course && source !== undefined ? { source } : {}) },
    )
    s.cards[uid] = {
      id,
      upgrade,
      ...(s.lesson09 && row09[id]
        ? (
            s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
              ? current094
                ? exhaust094(id)
                : exhaust093(id)
              : s.ruleset === 'run-0.9.2'
                ? exhaust092(id)
                : exhaust09(id)
          )
          ? { exhaust: true }
          : {}
        : course &&
            (id === 'TE06' ||
              id === 'TE08' ||
              id === 'MED' ||
              id === 'BURNT' ||
              (builds &&
                (dawn ? cards07 : festival ? cards06 : modern ? cards05 : cards04)[id]?.ops.some(
                  ([op]) => op === 'exhaust',
                )))
          ? { exhaust: true }
          : {}),
    }
    s.draw.push(uid)
  }
  if (reviewHand) {
    s.review = true
    for (const uid of reviewHand) {
      const index = s.draw.indexOf(uid)
      if (index < 0) throw new RangeError('덱에 없거나 중복한 복습 실물')
      move(s, [], 'draw', 'hand', index)
    }
  } else if (reservedUid !== undefined) {
    const index = s.draw.indexOf(reservedUid)
    if (index < 0) throw new RangeError('덱에 없는 예약 실물')
    s.runConfig.reservedUid = reservedUid
    move(s, [], 'draw', 'hand', index)
    if (course && (input.period === 1 || input.period === 21 || (modern && input.period === 41))) {
      if (!builds && subject === 'SC' && s.cards[reservedUid].id === 'SC03') s.student.heat = 1
      if (subject === 'TE' && s.cards[reservedUid].id === 'TE02') s.student.parts = 1
    }
  }
  // A reservation always occupies the first slot. Force at most one temporary
  // penalty beside it, leaving persistent pollution in the shuffled deck.
  if (builds && !reviewHand && input.companionUid !== undefined) {
    const index = s.draw.indexOf(input.companionUid)
    if (index < 0 || !reservedUid || encounter === 'EXAM') throw new RangeError('동반 실물 예약 오류')
    s.runConfig.companionUid = input.companionUid
    move(s, [], 'draw', 'hand', index)
  }
  if (modern && !reviewHand && input.reservedUids) {
    if (!Array.isArray(input.reservedUids)) throw new RangeError('추가 예약 형식 오류')
    s.runConfig.reservedUids = [...input.reservedUids]
    for (const uid of input.reservedUids) {
      const index = s.draw.indexOf(uid)
      if (index < 0 || s.hand.length >= base.draw) throw new RangeError('추가 예약 오류')
      move(s, [], 'draw', 'hand', index)
    }
  }
  if (s.gifts091 && !reviewHand) opening = opening091(s, opening)
  if (latest && !reviewHand) {
    const index = s.draw.findIndex((uid) => ['MED', 'CRAMP'].includes(s.cards[uid].id))
    if (index >= 0 && s.gifts091 && s.hand.length >= opening) opening = Math.min(9, s.hand.length + 1)
    if (index >= 0 && s.hand.length >= (stories ? opening : base.draw))
      throw new RangeError('시작 손패 예약 초과')
    if (index >= 0) move(s, [], 'draw', 'hand', index)
    if (
      builds &&
      input.companionUid &&
      s.hand.length < (stories ? opening : base.draw) &&
      ['TE05', 'TE10'].every((id) => s.hand.some((uid) => s.cards[uid].id === id))
    ) {
      const target = s.draw.findIndex((uid) => s.cards[uid].id.startsWith('BA'))
      if (target >= 0) move(s, [], 'draw', 'hand', target)
    }
  }
  if (builds) {
    const p = s.student
    for (const [id, key, n, cap] of [
      ['R10', 'heat', 1, 3],
      ['R13', 'parts', 1, 4],
      ['R16', 'momentum', 1, 3],
      ['R19', 'block', 5, Infinity],
    ] as const) {
      if (id === 'R16' && (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')) continue
      if (
        id === 'R10' &&
        (s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
      )
        continue
      if (!s.runConfig.relics?.includes(id)) continue
      if (s.gifts091) trigger091(s, id)
      p[key] = Math.min(
        s.gifts091 ? { heat: 5, parts: 6, momentum: 4, block: Infinity }[key] : cap,
        p[key] + n,
      )
      s.advanced!.usedRelics.push(id)
    }
  }
  if (stories) {
    if (current094) opening = Math.max(opening, s.hand.length)
    if (s.hand.length > opening) throw new RangeError('예약 실물보다 작은 첫 손')
    const refresh = relicStep071(emptyRelics071(), s.runConfig.relics ?? [], {
      kind: 'turn',
      seq: 1,
      turn: 1,
    })
    s.relics071 = refresh.state
    for (const { id, op, value } of refresh.effects) {
      if (op !== 'block') throw new RangeError('첫 턴 전용 유물 오류')
      if (s.gifts091) trigger091(s, id)
      s.student.block += value
      s.advanced!.usedRelics.push(id)
    }
  }
  shuffle(s, s.draw)
  draw(s, [], opening - s.hand.length)
  if (s.festival) {
    s.festival.gained = s.student.block
  }
  prepareVisitors(s)
  // A marked opening would deal 23. The run prefers another formation.
  // An unavoidable copy of this room has the comic prepare on turn one.
  if (s.config.encounter === 'FEST_7' && s.enemies[1].marked) s.enemies[1].intent = 'prepare'
  preparePaper(s)
  setTarget094(s)
  return s
}

/** Independent tutorial fixture. No changes to run draws or tutorial flags. */
export function createPracticeB(): CombatState {
  return practice(runRulesetB)
}
export function createPracticeC(): CombatState {
  return practice(runRulesetC)
}
function practice(ruleset: string) {
  const ids = ['BA03', 'BA01', 'BA02', 'BA01', 'BA02', 'BA01', 'BA02', 'EN06']
  return createRunBattle({
    ruleset,
    subject: 'EN',
    period: 1,
    encounter: 'BOOK',
    seed: 0,
    hp: 80,
    deck: ids.map((id, i) => ({ uid: 'p' + i, id, upgrade: 0 })),
    reservedUid: 'p0',
  })
}

/** Review uses a private seed and a separate pile partition. No bonus, first
 * reward reservation, meal choice or RNG state is borrowed from a live run. */
export function createReview(
  subject: Subject07,
  deck: readonly RunCard[],
  primaryUid: string,
  partnerUid?: string,
  options?: Pick<
    RunBattleConfig,
    | 'enrolled'
    | 'link'
    | 'relics'
    | 'ruleset'
    | 'openingEnergy'
    | 'focus094'
    | 'night094'
    | 'major'
    | 'majorRelic'
    | 'cash091'
    | 'bindings091'
  >,
): CombatState {
  const chosen = partnerUid === undefined ? [primaryUid] : [primaryUid, partnerUid]
  if (new Set(chosen).size !== chosen.length || chosen.some((uid) => !deck.some((c) => c.uid === uid)))
    throw new RangeError('복습 실물을 확인해 주세요.')
  const basics = deck.filter((c) => c.id.startsWith('BA') && !chosen.includes(c.uid))
  const hand = [...chosen, ...basics.map((c) => c.uid)].slice(0, base.draw)
  return startBattle(
    {
      subject,
      deck: [...deck],
      period: 1,
      encounter: 'BOOK',
      ruleset: options ? runRuleset03 : runRulesetC,
      ...options,
      hp: base.maxHp,
      seed: 20261226,
    },
    hand,
  )
}

export function isReviewDone(s: CombatState) {
  return s.phase === 'WON' || s.phase === 'LOST' || (!!s.review && s.turn > 2)
}
