import milk from '../data071/milk071.json'
import relicData from '../data071/relics071.json'
import type { EnemyData } from './index'

const triggers = {
  start: 'block',
  thirdPlay: 'shield',
  turn2: 'focus',
  firstBlock: 'draw',
  firstSkill: 'refund',
  firstHpHit: 'reduce',
} as const
export type Trigger071 = keyof typeof triggers
type Op071 = 'block' | 'focus' | 'draw' | 'refund' | 'reduce'

// The table owns the public text and coefficients. Resolve machine keys
// once, in ID order even when the inventory or JSON order is different.
export const relicRows071 = relicData
  .slice()
  .sort((a, b) => a.id.localeCompare(b.id))
  .map((row, index) => {
    const trigger = row.trigger as Trigger071
    const [key, value, ...rest] = row.effect.split(':')
    if (
      row.id !== 'R' + (49 + index) ||
      row.perBattle !== 1 ||
      !row.eventOnly ||
      !Object.hasOwn(triggers, trigger) ||
      key !== triggers[trigger] ||
      rest.length ||
      !/^[1-9]\d*$/.test(value)
    )
      throw new RangeError('사건 유물 오류 ' + row.id)
    const op = (key === 'shield' ? 'block' : key) as Op071
    return { ...row, name: row.displayName, text: row.rule, trigger, op, value: Number(value) }
  })
if (new Set(relicRows071.map((r) => r.trigger)).size !== 6 || relicRows071.length !== 6)
  throw new RangeError('사건 유물 수 오류')
export const eventRelics071 = Object.fromEntries(relicRows071.map((row) => [row.id, row]))
if (
  milk.id !== 'MILK071' ||
  milk.actor !== 'milk071' ||
  milk.source !== 'E83' ||
  milk.repeatFrom !== 0 ||
  milk.turns.length !== 3
)
  throw new RangeError('김우유 편성 오류')
export const milk071: EnemyData = {
  id: milk.actor,
  name: milk.label,
  hp: milk.hp,
  loop: ['milkStraw', 'milkFold', 'milkKick'],
  moves: {
    milkStraw: milk.turns[0].hits,
    milkFold: { block: milk.turns[1].guard! },
    milkKick: milk.turns[2].hits,
  },
}
export const milkLabels071 = {
  milkStraw: milk.turns[0].name,
  milkFold: milk.turns[1].name,
  milkKick: milk.turns[2].name,
}
