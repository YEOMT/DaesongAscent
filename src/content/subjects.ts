import data from '../../docs/brief/v0.4/data/cards.json'
import newData from '../data05/cards05.json'
import dawn from '../data07/cards07.json'
import added from '../data06/cards06.json'
import type { Subject07 } from '../core/types'
import relicSource from '../../docs/brief/v0.4/data/relics.json'
import { cardsB, upgradesB, reactionC, upgradeDescription } from './course'
import type { Card, Op } from './index'
import type { Subject } from '../core/types'

const newSubjects = new Map(
  [...newData, ...added, ...dawn].map(({ id }) => [id, id.slice(0, 2) as Subject07]),
)
const arity = {
  hit: 1,
  block: 1,
  parts: 1,
  pay: 1,
  chill: 1,
  draw: 1,
  dodge: 1,
  exhaust: 1,
  thorns: 1,
  cashDodge: 2,
  readGuard: 2,
  fullDraw: 1,
  nextBlock: 1,
  counterFull: 1,
  guardBurst: 1,
  boostCounter: 1,
  dodgeCounter: 1,
  readHeat: 2,
  warmBlock: 2,
  consumeHeat: 2,
  autoCoolBlock: 1,
  autoCoolDraw: 1,
  autoCoolOpen: 1,
  burn: 1,
  ifBurn: 2,
  cashBurn: 1,
  afterMod: 2,
  freeMod: 1,
  massMod: 1,
  scrap: 1,
  onScrapAll: 1,
  onScrapBlock: 1,
  scrapBurst: 2,
  machine: 3,
  autoPartsHit: 3,
  machineHit: 2,
  skipRope: 3,
  forceComeback: 1,
  ifComebackBlock: 2,
  comebackDraw: 1,
  comebackDouble: 1,
  afterAttackDraw: 1,
  afterAttackDodge: 1,
  afterBlockHit: 2,
  afterBlockGuard: 1,
  hitTwice: 1,
  gainMomentum: 1,
  jump: 2,
} as const
export type SubjectOperation = keyof typeof arity
const subjects: Record<string, Subject> = { 영어: 'EN', 과학: 'SC', 기술: 'TE', 체육: 'PE' }
const kinds: Record<string, Card['kind']> = { 공격: 'ATTACK', 방어: 'BLOCK', 보조: 'SKILL' }
const targets: Record<string, Card['target']> = { 단일: 'one', 자신: 'self', 전체: 'all', 손패: 'card' }

function readOps(id: string, input: unknown): Op[] {
  if (!Array.isArray(input) || !input.length) throw new Error('과목 연산 누락 ' + id)
  return input.map((op: unknown) => {
    if (
      !Array.isArray(op) ||
      !Object.hasOwn(arity, op[0]) ||
      arity[op[0] as SubjectOperation] !== op.length - 1 ||
      op.slice(1).some((n) => !Number.isInteger(n) || n <= 0)
    )
      throw new Error('과목 연산 오류 ' + id)
    return [...op] as Op
  })
}

// Only remove authoring markers for plain accessible text. No numeric
// coefficient is recovered from the displayed description.
export const plain = (source: string) => source.replace(/\[[a-z]+\|([^\]]*)\]/g, '$1').replaceAll('\n', ' · ')
export const subjectCatalog: Record<string, (typeof data)[number]> = {}
export const relics04 = Object.fromEntries(relicSource.map((row) => [row.id, row]))
export const cards04: Record<string, Card> = { ...cardsB, SC04: reactionC[0] }
export const upgrades04: Record<string, Card> = { ...upgradesB, SC04: reactionC[1] }
export function courseSubject(id: string): Subject07 | undefined {
  const row = subjectCatalog[id]
  return row ? subjects[row.subject] : newSubjects.get(id)
}
for (const row of data) {
  const { id, legacy, cost, name } = row
  const subject = subjects[row.subject]
  if (!subject || !id.startsWith(subject) || subjectCatalog[id] || legacy !== Object.hasOwn(cardsB, id))
    throw new Error('정규 카드 등록 오류 ' + id)
  subjectCatalog[id] = row
  if (legacy) continue
  const target = targets[row.target],
    kind = kinds[row.kind]
  if (!target || !kind || !Number.isInteger(cost) || cost < 0)
    throw new Error('카드 종류·대상·비용 오류 ' + id)
  const def = { id, name, cost, kind, target }
  cards04[id] = { ...def, text: plain(row.base), ops: readOps(id, row.baseOps) }
  upgrades04[id] = { ...def, text: plain(row.plus), ops: readOps(id, row.plusOps) }
  upgradeDescription[id] = plain(row.base) + ' → ' + plain(row.plus)
}
if (data.length !== 80 || Object.keys(cards04).length !== 83 || Object.keys(relics04).length !== 24)
  throw new Error('0.4 카드·유물 등록 수가 다릅니다.')
