import source from '../../docs/brief/fixtures/combat.json'
import type { DeckId, EncounterId, EnemyId, Move } from '../core/types'

export const ruleset = source.ruleset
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
type Op = [Operator, ...number[]]
export interface Card {
  id: string
  name: string
  cost: number
  kind: 'ATTACK' | 'BLOCK' | 'SKILL'
  target: 'one' | 'self' | 'all'
  ops: Op[]
  text: string
}
interface EnemyData {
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
      return '방어 전부를 소모해 그만큼 피해. 방어 1 이상 필요.'
    case 'disrupt':
      return `가속을 약화하거나 이번 적 단계의 첫 타를 ${disruption} 줄인다.`
  }
}

function reject(id: string, field: string): never {
  throw new Error(`fixtures/combat.json [${id}] 잘못된 ${field}`)
}

function positive(n: unknown) {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 99
}

const patterns: Record<EnemyId, [string[], string[]]> = {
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
  const enemies = {} as Record<EnemyId, EnemyData>
  for (const row of data.enemies) {
    const id = row.id as EnemyId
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
    encounters: data.encounters as Record<EncounterId, EnemyId[]>,
  }
}

export const { cards, decks, encounters, enemies } = validateContent(source)
export const primeFactor = cards.PE02.ops[0][1]
