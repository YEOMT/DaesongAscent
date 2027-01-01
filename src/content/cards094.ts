import { fusionText094 } from './fusion094'
import type { Card } from './index'
import { regular093 } from './cards093'
import data from '../data094/cards094.json'
import rules from '../data094/rules094.json'

export const row094: Record<string, (typeof data)[number]> = Object.fromEntries(data.map((c) => [c.id, c]))
const fixed = data.map((c) => ({
  ...c,
  cost: typeof c.cost === 'number' ? c.cost : -1,
  upgradeCost: typeof c.upgradeCost === 'number' ? c.upgradeCost : -1,
}))
export const catalog094: Record<string, (typeof fixed)[number]> = Object.fromEntries(
  fixed.map((c) => [c.id, c]),
)
export const exhaust094 = (id: string) => !!row094[id]?.exhaust
export function description094(id: string, upgrade = 0) {
  const c = row094[id]
  return upgrade ? c.upgradedEffect : c.effect
}
export function regular094(id: string, upgrade = 0): Card {
  const c = catalog094[id]
  return {
    ...regular093(id, upgrade),
    name: c.name,
    cost: upgrade ? c.upgradeCost : c.cost,
    text: description094(id, upgrade),
    ...(['KO16', 'MU18'].includes(id) ? { target: 'one' as const } : {}),
  }
}
const changes: Record<string, Pick<Card, 'ops' | 'text'>> = {
  TE_EN: {
    ops: [
      ['block', 8],
      ['house', 12],
    ],
    text: '방어 8. 방어를 최대 12 써서 그만큼 피해를 주고 다음 턴 돌려받습니다.',
  },
  SC_PE: {
    ops: [['lactate', 13, 6]],
    text: '피해 13. 이번 턴 카드로 낸 체력을 최대 6까지 회복하거나 피해에 더합니다.',
  },
  TE_SC: {
    ops: [
      ['block', 10],
      ['valve', 9],
    ],
    text: '방어 10. 다음 체력 비용을 면제하거나 내고 다음 턴 방어 9를 얻습니다.',
  },
  EN_SC: {
    ops: [
      ['pay', 4],
      ['hit', 21],
    ],
    text: '체력 4를 내고 피해 21. 한 타 이상 공격받고 전부 막으면 낸 체력을 돌려받습니다.',
  },
  EN_PE: {
    ops: [
      ['hit', 14],
      ['feint', 8, 6],
    ],
    text: '피해 14 또는 다음 한 타 8 감소와 다음 직접 공격 각 타 +6.',
  },
}
export function adjust094(card: Card): Card {
  const basic = rules.basicCards.find((b) => b.id === card.id)
  if (basic) return { ...card, cost: basic.cost }
  if (!card.id.includes('_')) return card
  const ch = changes[card.id]
  const priced = { ...card, cost: rules.fusion.price, text: fusionText094[card.id] ?? card.text }
  if (!ch) return priced
  const ops =
    card.id === 'EN_PE' && card.kind !== 'BY_MODE' ? [ch.ops[card.kind === 'ATTACK' ? 0 : 1]] : ch.ops
  return { ...priced, text: ch.text, ops }
}
