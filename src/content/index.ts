import { name094 } from './wall094'
import { regular094, row094, adjust094 } from './cards094'
import { regular093 } from './cards093'
import { fusion093 } from './fusion093'
import { regular092 } from './cards092'
import { regular09, row09 } from './cards09'
import { milk071 } from './catalog071'
export { eventRelics071 } from './catalog071'
import { visitors, visitorSlots, type VisitorEncounter } from './visitors'
import { regularEnemies, regularSlots, type RegularEncounter } from './regular'
import source from '../../docs/brief/fixtures/combat.json'
import { specialCards, specialCard } from './advanced'
import { cards05, upgrades05, fusion05 } from './catalog05'
import { cards07, upgrades07, fusion07 } from './catalog07'
export { cards07, upgrades07, relics07, specialRelics07 } from './catalog07'
import { cards06, upgrades06, fusion06 } from './catalog06'
export { cards06, upgrades06, relics06 } from './catalog06'
export { cards05, upgrades05, relics05 } from './catalog05'
import {
  cardsB,
  upgradesB,
  isCourseRuleset,
  runRulesetC,
  runRuleset04,
  isDawnRuleset,
  isFestivalRuleset,
  isAscentRuleset,
  isAdvancedRuleset,
  reactionC,
  variants,
} from './course'
import { cards04, upgrades04, subjectCatalog, type SubjectOperation } from './subjects'
export { cards04, upgrades04, courseSubject, subjectCatalog, relics04 } from './subjects'
export {
  cardsB,
  upgradesB,
  runRulesetB,
  runRulesetC,
  runRuleset03,
  runRuleset04,
  runRuleset05,
  runRuleset06,
  runRuleset07,
  runRuleset071,
  runRuleset08,
  runRuleset09,
  runRuleset091,
  runRuleset092,
  runRuleset093,
  runRuleset094,
  isDawnRuleset,
  isFestivalRuleset,
  isAscentRuleset,
  isBuildRuleset,
  isAdvancedRuleset,
  isCourseRuleset,
  upgradeDescription,
} from './course'
export { regularNames, isRegularEncounter } from './regular'
import type { DeckId, EncounterId, EnemyId, Move, Mode, FestivalEncounter } from '../core/types'

export const ruleset = source.ruleset
export const runRuleset = 'run-0.2-a.1'
export const base = source.base
export const disruption = 4

const targets = {
  hit: 'one',
  block: 'self',
  parts: 'either',
  draw: 'one',
  dodge: 'self',
  pay: 'one',
  launch: 'one',
  cool: 'self',
  eruption: 'all',
  spike: 'one',
  land: 'one',
  prime: 'self',
  drawOnce: 'one',
  amplify: 'self',
  release: 'one',
  disrupt: 'one',
} as const
type Operator = keyof typeof targets
const arity: Record<Operator, number> = {
  hit: 1,
  block: 1,
  parts: 1,
  draw: 1,
  dodge: 1,
  pay: 1,
  launch: 3,
  cool: 2,
  eruption: 2,
  spike: 2,
  land: 3,
  prime: 1,
  drawOnce: 1,
  amplify: 0,
  release: 0,
  disrupt: 0,
}
export type Op = [
  (
    | Operator
    | SubjectOperation
    | 'guardIfAttack'
    | 'convert'
    | 'counter'
    | 'reserve'
    | 'opening'
    | 'heated'
    | 'report'
    | 'chill'
    | 'arch'
    | 'process'
    | 'chair'
    | 'discard'
    | 'launcher'
    | 'sprint'
    | 'comebackGuard'
    | 'roll'
    | 'finish'
    | 'house'
    | 'lactate'
    | 'spring'
    | 'valve'
    | 'feint'
    | 'pollution'
    | 'ascent'
    | 'festival'
    | 'dawn'
    | 'lesson09'
  ),
  ...number[],
]
export interface Card {
  variableCost?: 'X'
  id: string
  name: string
  cost: number
  kind: 'ATTACK' | 'BLOCK' | 'SKILL' | 'BY_MODE'
  target: 'one' | 'self' | 'all' | 'student-or-one' | 'card' | 'student-or-card'
  ops: Op[]
  text: string
}
export interface EnemyData {
  id: EnemyId
  name: string
  hp: number
  loop: (Move | 'listen')[]
  moves: Partial<Record<Move, number[] | { block: number } | 'floor(rush/2)'>>
}

// All displayed variable values are read from the same tuples used in combat.
function describe([op, a, b, c]: Op): string {
  switch (op) {
    case 'hit':
      return `피해 ${a}.`
    case 'block':
      return `방어 ${a}.`
    case 'parts':
      return `부품 ${a} 획득.`
    case 'draw':
      return `${a}장 뽑기.`
    case 'dodge':
      return `이번 적 단계에 ${a === 1 ? '한' : a} 타 회피.`
    case 'pay':
      return `체력 ${a} 지불.`
    case 'launch':
      return `부품 0~${c}개 선택. 피해 ${a} + 사용한 부품당 ${b}.`
    case 'cool':
      return `방어 ${a}. 열 1을 선택해 쓰면 방어 ${b} 추가.`
    case 'eruption':
      return `열 전부 소모. 모든 적에게 피해 ${a} + 열당 ${b}.`
    case 'spike':
      return `피해 ${a}. 현재 체력이 최대 체력의 절반 이하면 ${b}배.`
    case 'land':
      return `기세 전부 소모. (${a} + 기세당 ${b}) 피해를 ${c}회. 자체 기세 없음.`
    case 'prime':
      return `이번 턴 다음 공격 카드 한 장의 모든 타격 피해 ${a}배. 중첩 불가.`
    case 'drawOnce':
      return `매 턴 첫 셔틀런만 ${a}장 뽑기.`
    case 'amplify':
      return '이번 턴 직접 얻고 아직 증폭하지 않은 남은 방어만큼 방어 추가.'
    case 'release':
      return a
        ? `방어 전부를 소모해 소모량 + ${a}만큼 피해. 방어 1 이상 필요.`
        : '방어 전부를 소모해 그만큼 피해. 방어 1 이상 필요.'
    case 'disrupt':
      return `가속을 약화하거나 이번 적 단계의 첫 타를 ${disruption} 줄인다.`
    case 'guardIfAttack':
      return `사용할 때 적이 피해 1 이상의 공격을 예고했다면 방어 ${a}를 얻습니다. 연결된 복제 공격도 포함합니다.`
    case 'convert':
      return `학생을 고르면 방어를 유지합니다. 적을 고르면 방어 ${a}를 소모해 피해 ${b}를 줍니다.`
    case 'counter':
      return `이번 적 단계의 첫 양수 공격을 방어로 전부 막으면 공격자에게 피해 ${a}를 줍니다. 회피하거나 일부만 막아도 기회가 사라집니다. 중첩할 수 없습니다.`
    case 'reserve':
      return `이번 적 단계가 끝나면 남은 방어를 최대 ${a}까지 써서 지목한 적에게 그만큼 피해를 줍니다. 적이 쓰러지면 소모 없이 취소됩니다. 중첩할 수 없습니다.`
    default:
      throw new RangeError('기존 규칙판이 지원하지 않는 효과 ' + op)
  }
}

function reject(id: string, field: string): never {
  throw new Error(`fixtures/combat.json [${id}] 잘못된 ${field}`)
}

function positive(n: unknown) {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 99
}

type LabEnemy = 'textbook' | 'scooter' | 'speaker'
const patterns: Record<LabEnemy, [string[], string[]]> = {
  textbook: [
    ['read', 'close', 'flip'],
    ['read', 'close', 'flip'],
  ],
  scooter: [
    ['charge', 'rush', 'follow'],
    ['charge', 'rush', 'weakRush', 'follow', 'fall'],
  ],
  speaker: [['listen'], ['noise', 'echo']],
}

export function validateContent(data: typeof source) {
  if (data.ruleset !== 'lab-0.1.0' || Object.values(data.base).some((n) => !positive(n)))
    reject('base', '기본 설정')
  const cards: Record<string, Card> = {}
  for (const row of data.cards) {
    const { id, name, cost, kind, target, ops } = row
    if (!/^(BA0[1-3]|(TE|EN|SC|PE)0[1-4])$/.test(id) || !name || Object.hasOwn(cards, id))
      reject(id, '카드 ID')
    if (!Number.isInteger(cost) || cost < 0 || cost > data.base.energy) reject(id, '비용')
    if (
      !['ATTACK', 'SKILL', 'BLOCK'].includes(kind) ||
      !['one', 'self', 'all'].includes(target) ||
      (kind === 'ATTACK') === (target === 'self')
    )
      reject(id, '분류/대상')
    if (!Array.isArray(ops) || !ops.length) reject(id, '효과')
    for (const tuple of ops) {
      if (!Array.isArray(tuple) || typeof tuple[0] !== 'string' || !Object.hasOwn(targets, tuple[0]))
        reject(id, '연산자')
      const op = tuple[0] as Operator
      if (arity[op] !== tuple.length - 1 || tuple.slice(1).some((n) => !positive(n))) reject(id, op + ' 인수')
      if (targets[op] !== 'either' && targets[op] !== target) reject(id, op + ' 대상')
    }
    const card = row as Card
    const text =
      card.ops.map(describe).join(' ') + (card.ops.some(([op]) => op === 'pay') ? ' 열 1 획득.' : '')
    if (text !== card.text) reject(id, '설명/효과 불일치')
    cards[id] = { ...card, text }
  }
  for (const [deck, ids] of Object.entries(data.decks)) {
    for (const id of ids) if (!Object.hasOwn(cards, id)) reject(id, deck + ' 덱의 미등록 카드')
    if (ids.length !== 11) reject(deck, '덱 크기')
  }
  const enemies = {} as Record<LabEnemy, EnemyData>
  for (const row of data.enemies) {
    const id = row.id as LabEnemy
    if (!Object.hasOwn(patterns, id) || Object.hasOwn(enemies, id) || !positive(row.hp) || !row.name)
      reject(id, '적')
    const [loop, moves] = patterns[id]
    if (loop.join() !== row.loop.join() || Object.keys(row.moves).length !== moves.length)
      reject(id, '행동 순서')
    for (const key of moves) {
      const move = row.moves[key as keyof typeof row.moves]
      if (key === 'echo') {
        if (move !== 'floor(rush/2)') reject(id, key)
      } else if (key === 'close') {
        if (!positive(row.moves.close?.block)) reject(id, key)
      } else {
        const length = key === 'flip' ? 2 : key === 'fall' || key === 'charge' ? 0 : 1
        if (!Array.isArray(move) || move.length !== length || move.some((n) => !positive(n))) reject(id, key)
      }
    }
    enemies[id] = row as EnemyData
  }
  for (const [name, ids] of Object.entries(data.encounters)) {
    for (const id of ids) if (!Object.hasOwn(enemies, id)) reject(id, name + ' 편성의 미등록 적')
  }
  if (
    Object.keys(cards).length !== 19 ||
    Object.keys(data.decks).length !== 6 ||
    Object.keys(enemies).length !== 3 ||
    Object.keys(data.encounters).length !== 4
  )
    reject('lab', '콘텐츠 수')
  return {
    cards,
    enemies,
    decks: data.decks as Record<DeckId, string[]>,
    encounters: data.encounters as Record<
      Exclude<EncounterId, VisitorEncounter | RegularEncounter | FestivalEncounter>,
      EnemyId[]
    >,
  }
}

// The lab fixture remains independently validated and does not acquire any
// run-only cards, enemies, upgrades, or encounters.
const lab = validateContent(source)
export const { decks } = lab
export const encounters: Record<string, readonly EnemyId[]> = {
  ...lab.encounters,
  ...visitorSlots,
  ...regularSlots,
}
export const enemies: Record<EnemyId, EnemyData> = {
  ...lab.enemies,
  milk071,
  ...visitors,
  ...regularEnemies,
  teacher: {
    id: 'teacher',
    name: '영어 선생님',
    hp: 96,
    loop: ['example', 'return', 'writing'],
    moves: { example: [8], return: [], writing: [14] },
  },
  science: {
    id: 'science',
    name: '과학 선생님',
    hp: 116,
    loop: ['preheat', 'switch', 'explosion'],
    moves: { preheat: [9], switch: [14], explosion: [14] },
  },
  technology: {
    id: 'technology',
    name: '기술 선생님',
    hp: 116,
    loop: ['assemble', 'weld', 'drop'],
    moves: { assemble: [6], weld: [10], drop: [14] },
  },
  pe: {
    id: 'pe',
    name: '체육 선생님',
    hp: 116,
    loop: ['jump', 'spike', 'land'],
    moves: { jump: [6], spike: [18], land: [18] },
  },
  korean: {
    id: 'korean',
    name: '국어 선생님',
    hp: 116,
    loop: ['dictation', 'edit', 'recital'],
    moves: { dictation: [7], edit: [], recital: [16] },
  },
  music: {
    id: 'music',
    name: '음악 선생님',
    hp: 116,
    loop: ['intro', 'lead', 'ensemble'],
    moves: { intro: [7], lead: [4, 4], ensemble: [4, 4, 4] },
  },
  history: { id: 'history', name: '역사 선생님', hp: 116, loop: ['prepare', 'measure', 'submit'], moves: {} },
  homeEc: { id: 'homeEc', name: '가정 선생님', hp: 116, loop: ['prepare', 'measure', 'submit'], moves: {} },
  ethics: { id: 'ethics', name: '도덕 선생님', hp: 116, loop: ['prepare', 'measure', 'submit'], moves: {} },
  social: { id: 'social', name: '사회 선생님', hp: 116, loop: ['prepare', 'measure', 'submit'], moves: {} },
  lateSheets: { id: 'lateSheets', name: '아직 안 걷은 시험지', hp: 72, loop: ['dawn'], moves: {} },
  gradCamera: { id: 'gradCamera', name: '삼각대 사진기', hp: 74, loop: ['dawn'], moves: {} },
  gradBanner: { id: 'gradBanner', name: '현수막', hp: 58, loop: ['dawn'], moves: {} },
  gradeHead: { id: 'gradeHead', name: '학생부장', hp: 155, loop: ['dawn'], moves: {} },
  vice: { id: 'vice', name: '교감', hp: 100, loop: ['dawn'], moves: {} },
  principal: { id: 'principal', name: '교장', hp: 125, loop: ['dawn'], moves: {} },
  lastBell: { id: 'lastBell', name: '마지막 종', hp: 280, loop: ['dawn'], moves: {} },
  math: { id: 'math', name: '수학 선생님', hp: 116, loop: ['prepare', 'measure', 'submit'], moves: {} },
  art: { id: 'art', name: '미술 선생님', hp: 116, loop: ['prepare', 'measure', 'submit'], moves: {} },
  stand: { id: 'stand', name: '지지대', hp: 11, loop: [], moves: {} },
}

const courses: Record<EnemyId, EnemyData> = {
  ...enemies,
  teacher: { ...enemies.teacher, hp: 116, moves: { example: [8], return: [5, 5], writing: [24] } },
  textbook: { ...enemies.textbook, hp: 32, moves: { read: [7], close: { block: 10 }, flip: [4, 4] } },
  scooter: {
    ...enemies.scooter,
    hp: 50,
    moves: { charge: [], rush: [20], weakRush: [10], follow: [8], fall: [] },
  },
  speaker: {
    ...enemies.speaker,
    hp: 44,
    loop: ['noise', 'burst', 'loud'],
    moves: { noise: [6], burst: [6, 6], loud: [16] },
  },
}
const elite = {
  scooter: { ...courses.scooter, hp: 52 },
  speaker: { ...enemies.speaker, hp: 30, moves: { noise: [5] } },
}

export function enemyData(id: EnemyId, ruleset: string, encounter: string): EnemyData {
  const name = name094(encounter, id)
  if (name) return { ...courses[id], name }
  if (!isCourseRuleset(ruleset)) return enemies[id]
  if (encounter === 'BROADCAST' && (id === 'scooter' || id === 'speaker')) return elite[id]
  return courses[id]
}

function withText(def: Omit<Card, 'text'>): Card {
  return { ...def, text: def.ops.map(describe).join(' ') }
}

export const cards: Record<string, Card> = {
  ...cards07,
  ...fusion07,
  ...fusion05,
  ...fusion06,
  ...specialCards,
  ...cardsB,
  ...lab.cards,
  EN05: withText({
    id: 'EN05',
    name: '주어 찾기',
    cost: 1,
    kind: 'ATTACK',
    target: 'one',
    ops: [
      ['hit', 5],
      ['guardIfAttack', 4],
    ],
  }),
  EN06: withText({
    id: 'EN06',
    name: '목적어 자리 바꾸기',
    cost: 1,
    kind: 'BY_MODE',
    target: 'student-or-one',
    ops: [
      ['block', 6],
      ['convert', 5, 8],
    ],
  }),
  EN07: withText({
    id: 'EN07',
    name: '빈칸 추론',
    cost: 1,
    kind: 'SKILL',
    target: 'self',
    ops: [['counter', 10]],
  }),
  EN08: withText({
    id: 'EN08',
    name: '시험 범위 밖 숙어',
    cost: 2,
    kind: 'BLOCK',
    target: 'one',
    ops: [
      ['block', 8],
      ['reserve', 8],
    ],
  }),
}
export const primeFactor = cards.PE02.ops[0][1]

// Define only the changed field. Unchanged effects and classification stay
// linked to the original lab definition instead of maintaining a second deck.
function changeOp(id: string, index: number, op: Op) {
  const card = cards[id]
  if (card.ops[index]?.[0] !== op[0]) throw new Error(id + ' 강화할 효과 불일치')
  return withText({ ...card, ops: card.ops.with(index, op) })
}

export const upgrades: Record<string, Card> = {
  BA01: changeOp('BA01', 0, ['hit', 12]),
  BA02: changeOp('BA02', 0, ['block', 11]),
  BA03: changeOp('BA03', 0, ['hit', 6]),
  EN01: changeOp('EN01', 0, ['hit', 8]),
  EN02: { ...cards.EN02, cost: 1 },
  EN03: changeOp('EN03', 0, ['release', 4]),
  EN04: changeOp('EN04', 0, ['block', 8]),
  EN05: changeOp('EN05', 0, ['hit', 7]),
  EN06: changeOp('EN06', 1, ['convert', cards.EN06.ops[1][1], 11]),
  EN07: changeOp('EN07', 0, ['counter', 14]),
  EN08: changeOp('EN08', 1, ['reserve', 12]),
}

export function effectiveCard(id: string, upgrade: 0 | 1 = 0, mode?: Mode, ruleset?: string): Card {
  if (ruleset === 'run-0.9.4')
    return row094[id] ? regular094(id, upgrade) : adjust094(effectiveCard(id, upgrade, mode, 'run-0.9.3'))
  if (ruleset === 'run-0.9.3') {
    if (row09[id]) return regular093(id, upgrade)
    const f = fusion093[id]
    if (f)
      return { ...effectiveCard(id, upgrade, mode, 'run-0.9.2'), name: f.name, cost: f.cost, text: f.effect }
  }
  if (ruleset === 'run-0.9.2' && row09[id]) return regular092(id, upgrade)
  if ((ruleset === 'run-0.9.0' || ruleset === 'run-0.9.1') && row09[id]) return regular09(id, upgrade)
  if (Object.hasOwn(specialCards, id)) {
    if (upgrade || (ruleset && !isAdvancedRuleset(ruleset)))
      throw new RangeError('특수 카드의 규칙판·강화 오류')
    return specialCard(id, mode)
  }
  if (Object.hasOwn(fusion07, id) || cards07[id]?.ops?.[0][0] === 'dawn') {
    if (ruleset && !isDawnRuleset(ruleset)) throw new RangeError('현재 판본에 없는 카드 ' + id)
    if (Object.hasOwn(fusion07, id)) {
      if (upgrade) throw new RangeError('융합 강화 불가')
      return fusion07[id]
    }
    return (upgrade ? upgrades07 : cards07)[id]
  }
  const festival = Object.hasOwn(fusion06, id) || cards06[id]?.ops?.[0][0] === 'festival'
  if (festival) {
    if (ruleset && !isFestivalRuleset(ruleset)) throw new RangeError('현재 판본에 없는 카드 ' + id)
    if (Object.hasOwn(fusion06, id)) {
      if (upgrade) throw new RangeError('융합 강화 불가')
      return fusion06[id]
    }
    return (upgrade ? upgrades06 : cards06)[id]
  }
  const added = Object.hasOwn(fusion05, id) || cards05[id]?.ops?.[0][0] === 'ascent'
  if (added && ruleset && !isAscentRuleset(ruleset)) throw new RangeError('현재 판본에 없는 카드 ' + id)
  if (isAscentRuleset(ruleset) || added) {
    if (Object.hasOwn(fusion05, id) && !upgrade) return fusion05[id]
    if (!Object.hasOwn(cards05, id)) throw new RangeError('등록되지 않은 0.5 과목 카드 ' + id)
    const card = (upgrade ? upgrades05 : cards05)[id]
    if (id === 'KO19' && mode === 'keep') return { ...card, kind: 'BLOCK', target: 'self' }
    if (id === 'KO19' && mode === 'convert') return { ...card, kind: 'ATTACK', target: 'one' }
    return (mode && variants[upgrade][id]?.[mode]) || card
  }
  if (ruleset === runRuleset04) {
    if (!Object.hasOwn(cards04, id)) throw new RangeError('등록되지 않은 과목 카드 ' + id)
    return (mode && variants[upgrade][id]?.[mode]) || (upgrade ? upgrades04 : cards04)[id]
  }
  if (subjectCatalog[id]?.legacy === false) {
    if (ruleset) throw new RangeError('현재 판본에 없는 카드 ' + id)
    return (upgrade ? upgrades04 : cards04)[id]
  }
  if (isCourseRuleset(ruleset)) {
    if (!Object.hasOwn(cardsB, id)) throw new RangeError('등록되지 않은 등반 카드 ' + id)
    if ((ruleset === runRulesetC || isAdvancedRuleset(ruleset)) && id === 'SC04') return reactionC[upgrade]
    return (mode && variants[upgrade][id]?.[mode]) || (upgrade ? upgradesB : cardsB)[id]
  }
  const card = upgrade ? upgrades[id] : cards[id]
  if (!Object.hasOwn(cards, id) || !card) throw new RangeError('지원하지 않는 카드 또는 강화 ' + id)
  if (card.kind !== 'BY_MODE' || !mode) return card
  if (mode === 'keep') return { ...card, kind: 'BLOCK', target: 'self', ops: [card.ops[0]] }
  return { ...card, kind: 'ATTACK', target: 'one' }
}
