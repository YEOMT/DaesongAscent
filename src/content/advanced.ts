import source from '../../docs/brief/v0.3/data/content.json'
import type { Card } from './index'
import type { Mode, RunBattleConfig, CombatState } from '../core/types'

export const pairs = Object.fromEntries(source.pairs.map((p) => [p.id, p]))
export const relics = Object.fromEntries(source.relics.map((p) => [p.id, p]))
const definitions: Record<string, Pick<Card, 'kind' | 'target' | 'ops'>> = {
  TE_EN: {
    kind: 'ATTACK',
    target: 'one',
    ops: [
      ['block', 4],
      ['house', 12],
    ],
  },
  SC_PE: { kind: 'ATTACK', target: 'one', ops: [['lactate', 9, 6]] },
  TE_SC: {
    kind: 'SKILL',
    target: 'self',
    ops: [
      ['block', 7],
      ['valve', 9],
    ],
  },
  EN_SC: {
    kind: 'ATTACK',
    target: 'one',
    ops: [
      ['pay', 4],
      ['hit', 17],
    ],
  },
  TE_PE: {
    kind: 'BLOCK',
    target: 'self',
    ops: [
      ['block', 10],
      ['spring', 15],
    ],
  },
  EN_PE: {
    kind: 'BY_MODE',
    target: 'student-or-one',
    ops: [
      ['hit', 7],
      ['feint', 8, 6],
    ],
  },
}
export const specialCards: Record<string, Card> = Object.fromEntries(
  source.pairs.map(({ id, name, cost, effect }) => {
    const def = definitions[id]
    if (!def) throw new Error('융합 효과 누락 ' + id)
    return [id, { id, name, cost, text: effect, ...def }]
  }),
)
export function specialCard(id: string, mode?: Mode): Card {
  const card = specialCards[id]
  if (id === 'EN_PE' && mode) {
    if (mode === 'attack') return { ...card, kind: 'ATTACK', target: 'one', ops: [card.ops[0]] }
    if (mode === 'evade') return { ...card, kind: 'SKILL', target: 'self', ops: [card.ops[1]] }
  }
  return card
}
export function activeLink(config: RunBattleConfig) {
  const found = source.pairs.find((p) =>
    p.subjects.every(
      (subject) =>
        config.enrolled?.some((id) => id === subject) &&
        config.deck.some(
          (c) => c.id.startsWith(subject) && /^..0[1-8]$/.test(c.id) && !c.copiedFrom && !c.temporary,
        ),
    ),
  )
  return found && (config.link === undefined || config.link === found.id) ? found.id : undefined
}
export function attackBonus(s: CombatState) {
  return (s.advanced?.directBonus ?? 0) + (s.advanced?.feintBonus ?? 0)
}
export function unspent(s: CombatState) {
  return s.advanced?.payments.reduce((n, p) => n + p.left, 0) ?? 0
}
export function standHP(s: CombatState) {
  return s.enemies[0]?.application ? 14 : 11
}
export function standHit(s: CombatState) {
  return s.enemies[0]?.application ? 12 : 8
}
