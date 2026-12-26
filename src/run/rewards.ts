import type { Period } from './types'

// Distinct streams for each period and purpose. The uint32 avalanche
// finalizer prevents consecutive run seeds producing correlated offers.
export function periodSeed(seed: number, period: Period, stream: 'combat' | 'reward') {
  let x = seed ^ Math.imul(period, 0x9e3779b9) ^ (stream === 'combat' ? 0x434f4d42 : 0x52455744)
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}

export function rewardFor(seed: number, period: 1 | 4 | 7) {
  const rng = { state: periodSeed(seed, period, 'reward'), calls: 0 }
  if (period === 1) return { cards: ['EN03', 'EN07', 'EN01'], rng }
  const pool = ['EN01', 'EN02', 'EN03', 'EN04', 'EN05', 'EN06', 'EN07', 'EN08']
  // Reject the short tail so every eligible slot has exactly equal weight.
  function take() {
    const limit = Math.floor(2 ** 32 / pool.length) * pool.length
    do {
      rng.state = (Math.imul(1664525, rng.state) + 1013904223) >>> 0
      rng.calls++
    } while (rng.state >= limit)
    return pool.splice(Math.floor(rng.state / (limit / pool.length)), 1)[0]
  }
  const cards = [take(), take()]
  pool.push('BA01', 'BA02', 'BA03')
  cards.push(take())
  return { cards, rng }
}
