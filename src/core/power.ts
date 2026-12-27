import type { Op } from '../content'
import type { Student } from './types'

/** The 'pay' operation optionally supplies the gain from a cold start. The
 * payment remains one event even when the gain is two or the cap is reached. */
export function paymentHeat([op, cost, cold = 1]: Op, before: number) {
  return op === 'pay' && cost > 0 ? Math.min(3 - before, before === 0 ? cold : 1) : 0
}

export function comeback(p: Pick<Student, 'hp' | 'maxHp' | 'lastLoss' | 'forcedComeback'>) {
  return p.hp * 2 <= p.maxHp || (p.lastLoss ?? 0) >= 8 || !!p.forcedComeback
}
// Power is evaluated before spending parts, heat, momentum or block. Reuse
// these terms for both the combat log and the hand's live calculation.
export function powerOf(
  [op, a, b, c]: Op,
  p: Pick<Student, 'parts' | 'heat' | 'momentum' | 'hp' | 'maxHp' | 'block' | 'lastLoss' | 'forcedComeback'>,
  spend: number,
  startingHeat = p.heat,
) {
  let base = a,
    bonus = 0,
    condition = 1,
    count = 1
  switch (op) {
    case 'hit':
      bonus = b ?? 0
      break
    case 'heated':
      if (startingHeat >= c) bonus = b
      break
    case 'release':
      base = p.block
      bonus = a ?? 0
      break
    case 'convert':
      base = b
      break
    case 'launch':
    case 'arch':
    case 'cool':
      bonus = b * spend
      break
    case 'eruption':
      bonus = b * p.heat
      break
    case 'spike':
      if (comeback(p)) condition = b
      break
    case 'roll':
    case 'finish':
      bonus = b * p.momentum
      break
    case 'land':
      bonus = b * p.momentum
      count = c
      break
  }
  return { base, bonus, condition, count }
}

export function rawPower(
  base: number,
  bonus: number,
  condition: number,
  multiplier: number,
  opening = 1,
  processed = 0,
) {
  return Math.max(0, Math.floor((base + bonus + processed) * condition * multiplier * opening))
}
