import type { BattleConfig } from '../core'

// Draw only when a new game is accepted. Saved games keep their own RNG stream.
export function freshSeed(previous?: number) {
  const next = crypto.getRandomValues(new Uint32Array(1))[0]
  return next === previous ? (next + 1) >>> 0 : next
}

export type BattleStart = BattleConfig | Pick<BattleConfig, 'deck' | 'encounter'>

export function beginBattle(config: BattleStart, previous?: number): BattleConfig {
  // Only an explicit challenge or a scripted exercise supplies its own seed.
  return 'seed' in config ? config : { ...config, seed: freshSeed(previous) }
}
