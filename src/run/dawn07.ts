import { plan, type EncounterId, type CombatState } from '../core'
import data from '../data07/encounters07.json'
import { roll05, sample05 } from './map05'
import { pool05 } from './pool05'
import { tier092 } from './reward06'
import { is08, type Run07 } from './types'

export function formation07(s: Run07, kind: 'intro' | 'battle' | 'exam' | 'elite'): EncounterId {
  if (kind === 'intro') return 'DAWN_PAPER'
  if (is08(s) && kind === 'elite' && s.floor === 90) return 'DAWN_RALLY'
  if (kind === 'exam' || kind === 'elite') {
    const row = (kind === 'exam' ? data.final : data.elites).find((e) => e.floor === s.floor)
    if (!row) throw Error('졸업일 편성 오류')
    return row.id as EncounterId
  }
  const legal = common(s)
  return legal[roll05(s, 'enemy', 0, legal.length)]
}
function common(s: Run07) {
  const previous = s.seenEncounters.findLast((id) => data.common.some((e) => e.id === id))
  return data.common
    .filter((e) => e.from <= s.floor && s.floor <= e.through && e.id !== previous)
    .map((e) => e.id as EncounterId)
}
// Check the actual opening after reservations and event effects. Rebuilding
// another formation must not advance the shuffle or the next reward stream.
export function opening07(s: Run07, first: CombatState, build: (id: EncounterId) => CombatState) {
  const attacks = (b: CombatState) => b.enemies.map((e) => plan(b, e).base.reduce((n, x) => n + x, 0))
  const total = (hits: number[]) => hits.reduce((n, x) => n + x, 0)
  const hits = attacks(first)
  if (total(hits) <= data.economy.openingHitCap) return first
  const others = common(s).filter((id) => id !== s.encounter)
  for (const id of sample05(s, 'enemy/alternate', others, others.length)) {
    const alternative = build(id)
    if (total(attacks(alternative)) <= data.economy.openingHitCap) {
      s.encounter = id
      return alternative
    }
  }
  const slot = hits.findLastIndex((x) => x > 0)
  first.enemies[slot].intent = 'prepare'
  return first
}

export function offerFifth(s: Run07) {
  const major = s.major!
  const rotation = s.enrolled.filter((k) => k !== major)
  const secondary = rotation[s.primaryCursor]
  const primary = pool05(s, major)
  const outside = pool05(s, secondary)
  const rest = s.enrolled.flatMap((k) => pool05(s, k))
  const slots = [primary, primary, outside]
  const rare = (id: string) => ['전설', '희귀'].includes(tier092(s, id))
  const target =
    s.rareDrought >= data.economy.rareAfterMisses ? slots.findIndex((pool) => pool.some(rare)) : -1
  const offered: string[] = []
  const seen = s.rewards.at(-1)?.cards ?? []
  const owned = s.deck.filter((c) => !c.temporary && !c.copiedFrom).map((c) => c.baseId ?? c.id)
  for (const [index, pool] of slots.entries()) {
    let candidates = pool.filter((id) => !offered.includes(id))
    if (!candidates.length) candidates = rest.filter((id) => !offered.includes(id))
    const prefer = (test: (id: string) => boolean) => {
      const subset = candidates.filter(test)
      if (subset.length) candidates = subset
    }
    if (target === index) prefer(rare)
    if (!offered.some((id) => s.remainingPriority.includes(id)))
      prefer((id) => s.remainingPriority.includes(id))
    prefer((id) => !owned.includes(id))
    prefer((id) => !seen.includes(id))
    offered.push(
      candidates.length
        ? candidates[roll05(s, 'fifth/reward', index, candidates.length)]
        : 'VOUCHER-' + index,
    )
  }
  s.primaryCursor = (s.primaryCursor + 1) % rotation.length
  s.olderOffers.push(secondary)
  s.rareDrought = offered.some(rare) ? 0 : s.rareDrought + 1
  return sample05(s, 'fifth/display', offered, 3)
}
