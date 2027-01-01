import type { Card } from './index'
import data from '../data093/cards093.json'
import { catalog092, regular092, description092, exhaust092 } from './cards092'

// Keep X in the source. Fixed-price indexing uses -1 only to exclude it;
// price09 resolves the variable payment against the live student.
export const row093: Record<string, (typeof data)[number]> = Object.fromEntries(data.map((c) => [c.id, c]))
const fixed = data.map((c) => ({
  ...c,
  cost: typeof c.cost === 'number' ? c.cost : -1,
  upgradeCost: typeof c.upgradeCost === 'number' ? c.upgradeCost : -1,
}))
export const catalog093: Record<string, (typeof fixed)[number] | (typeof catalog092)[string]> = {
  ...catalog092,
  ...Object.fromEntries(fixed.map((c) => [c.id, c])),
}
export const exhaust093 = (id: string) => row093[id]?.exhaust ?? exhaust092(id)
export function description093(id: string, upgrade = 0) {
  const c = row093[id]
  return c ? (upgrade ? c.upgradedEffect : c.effect) : description092(id, upgrade)
}
export function regular093(id: string, upgrade = 0): Card {
  const c = row093[id]
  if (!c) return regular092(id, upgrade)
  const cost = upgrade ? c.upgradeCost : c.cost
  return {
    id,
    name: c.name,
    ...(typeof cost === 'number' ? { cost } : { cost: -1, variableCost: 'X' as const }),
    kind: c.kind === 'DYNAMIC' ? 'BLOCK' : (c.kind as Card['kind']),
    target: c.target === 'one' ? 'one' : c.target === 'all' || c.target === 'marked' ? 'all' : 'self',
    ops: [['lesson09']],
    text: description093(id, upgrade),
  }
}
