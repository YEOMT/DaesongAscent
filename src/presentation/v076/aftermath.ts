import { box, clamp, coral, e, g, gold, ink, l, mint, p, paper, shadow } from './ink'
import type { CombatEvent, CombatState } from '../../core'

// These outcomes are recorded on a *different* command from the card.
// They are deliberately independent of the attack registry and contact clock.
export function resolution(before: CombatState, events: readonly CombatEvent[]) {
  const id = before.dawn?.promise?.id
  const result = events.find((e) => e.type === 'ADVANCED' && e.effect === 'PROMISE' && e.amount !== 1)
  if (!id || !result || result.type !== 'ADVANCED' || !['ET02', 'ET03', 'ET12'].includes(id)) return
  const kept = result.amount === 2
  const granted = events
    .slice(events.indexOf(result) + 1)
    .some((e) => e.type === 'BLOCK_GAINED' && e.target === 'student' && e.amount > 0)
  return (ms: number, reduced: boolean) => {
    const t = reduced ? 0.55 : clamp(ms / 150)
    if (ms < 0 || ms >= 150) return ''
    const panel = kept && granted ? p('M-16 -9H16V2Q16 12 0 20Q-16 12 -16 2Z', '#82BEDD') : ''
    const knot =
      id === 'ET12'
        ? p('M-6 -27H6V5L0 0L-6 5Z', coral) +
          g(0, 0, kept ? e(0, 0, 6, 5, gold) : p('M-17 9Q-12 1 0 0T17 -8', 'none', ink, 3), kept ? 0 : 80 * t)
        : id === 'ET03'
          ? p('M-10 0L0 -20H10L2 -7H11L-5 12L-1 0Z', kept ? gold : paper)
          : box(-20, 0, 40, 8, kept ? mint : paper, 3) + box(-12, -10, 24, 10, paper, 6)
    return g(0, 0, g(0, 0, panel, 0, t) + g(0, -7 * t, knot, kept ? 0 : 65 * t), 0, 1, 1, clamp((1 - t) * 3))
  }
}

export function sparkTrail(id: string, t: number) {
  if (id === 'HI18') return e(0, 0, 5, 6, mint, shadow, 2) + l(-4, -4, -8, -8, shadow, 2)
  if (id === 'SO17') return p('M-5 -14Q12 0 -5 14', 'none', coral, 4) + p('M1 -17Q21 0 1 17', 'none', ink, 2)
  // Only the actual burn settlement gets the implosion. No new strike.
  const r = 1 - t
  return (
    e(0, 0, 24 * r + 2, 22 * r + 2, 'none', shadow, 2) +
    g(0, 0, p('M0 9Q-14 1 -3 -12L0 -5L5 -17Q19 -2 0 9Z', coral), 0, r)
  )
}
