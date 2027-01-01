import type { Run09 } from './types'
import { ready09, riskPair09 } from './eligibility09'

const base09 = {
  normal: [6850, 2400, 550, 200],
  elite: [1000, 5000, 3000, 1000],
  shop: [5400, 3000, 1100, 500],
}

export function weights09(
  source: keyof typeof base09,
  slot: number,
  rare: number,
  legend: number,
  canRare = true,
  canLegend = true,
) {
  if (!Object.hasOwn(base09, source) || ![slot, rare, legend].every((n) => Number.isSafeInteger(n) && n >= 0))
    throw new RangeError('잘못된 보상 슬롯입니다.')
  const w = base09[source].slice()
  if (source === 'shop' || slot !== 0) return w
  // Legendary pity spends common weight first, including at the elite cap.
  const l = canLegend ? Math.max(0, Math.min(4, legend - 7)) * 50 : 0
  const r = canRare ? Math.min(w[0] - l, Math.max(0, Math.min(3, rare - 4)) * 300) : 0
  w[0] -= l + r
  w[2] += r
  w[3] += l
  return w
}

// The logical first slot has already gone through exclusions and grade
// fallback. Never replace a voucher, a rare or a legendary, even on a hit.
export function promote09(s: Run09, cards: string[], tiers: (string | null)[], roll: () => number) {
  if (s.stage !== 1 || s.floor !== 10 || (tiers[0] !== '일반' && tiers[0] !== '고급')) return
  const { high, rare } = riskPair09(s.enrolled[0], s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
  const usable = (id: string) => !cards.includes(id) && ready09(s, id)
  if (roll() < 3000 && usable(rare)) {
    cards[0] = rare
    tiers[0] = '희귀'
  } else if (tiers[0] === '일반' && usable(high)) {
    cards[0] = high
    tiers[0] = '고급'
  } else return
  if (!s.unlockedCardIds.includes(cards[0])) return cards[0]
}
