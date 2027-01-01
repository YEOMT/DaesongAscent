import type { Card } from './index'
import data from '../data092/cards092.json'
import { description09, exhaust09, regular09, row09 } from './cards09'

export const row092: Record<string, (typeof data)[number]> = Object.fromEntries(data.map((c) => [c.id, c]))
export const catalog092 = { ...row09, ...row092 }
export const exhaust092 = (id: string) => row092[id]?.exhaust ?? exhaust09(id)
export function description092(id: string, upgrade = 0) {
  const c = row092[id]
  return c ? (upgrade ? c.upgradedEffect : c.effect) : description09(id, upgrade)
}
export function regular092(id: string, upgrade = 0): Card {
  const c = row092[id]
  if (!c) return regular09(id, upgrade)
  return {
    id,
    name: c.name,
    cost: upgrade ? c.upgradeCost : c.cost,
    kind: c.kind as Card['kind'],
    target: c.target as Card['target'],
    ops: [['lesson09']],
    text: description092(id, upgrade),
  }
}
