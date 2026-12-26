import type { Op } from '../content'
import type { Student } from './types'

// Power is evaluated before spending parts, heat, momentum or block. Reuse
// these terms for both the combat log and the hand's live calculation.
export function powerOf(
  [op, a, b, c]: Op,
  p: Pick<Student, 'parts' | 'heat' | 'momentum' | 'hp' | 'maxHp' | 'block'>,
  spend: number,
) {
  let base = a,
    bonus = 0,
    condition = 1,
    count = 1
  switch (op) {
    case 'release':
      base = p.block
      bonus = a ?? 0
      break
    case 'convert':
      base = b
      break
    case 'launch':
    case 'cool':
      bonus = b * spend
      break
    case 'eruption':
      bonus = b * p.heat
      break
    case 'spike':
      if (p.hp * 2 <= p.maxHp) condition = b
      break
    case 'land':
      bonus = b * p.momentum
      count = c
      break
  }
  return { base, bonus, condition, count }
}

export function rawPower(base: number, bonus: number, condition: number, multiplier: number) {
  return Math.max(0, Math.floor((base + bonus) * condition * multiplier))
}
