import unlocks from '../data091/unlocks091.json'
import learning from '../data08/learning.json'
import pool from '../data08/pool.json'
import type { Subject07 } from './types'

const packs: Record<string, string[]> = unlocks.normal
export const steps091: typeof learning.nodes = [
  ...learning.nodes.map((n) =>
    n.relics
      ? { ...n, relics: packs[n.id], reward: n.reward.replace(/\d+종/, packs[n.id].length + '종') }
      : n,
  ),
  ...unlocks.addedNodes.map((n) => ({
    ...n,
    reward: '공용 유물 ' + packs[n.id].length + '종 해금',
    relics: packs[n.id],
  })),
]

// Keep catalogue order independent of the order of purchases. Neither XP,
// discoveries nor presentation choices take part in generating a new run.
function snapshot(owned: readonly string[], current: boolean) {
  if (!Array.isArray(owned)) throw Error('학습 기록 오류')
  const ids = new Set(owned)
  const nodes = (current ? steps091 : learning.nodes).filter((n) => ids.has(n.id))
  if (
    nodes.length !== owned.length ||
    learning.autoUnlock.some((k) => !ids.has(k)) ||
    nodes.some((n) => n.parent && !ids.has(n.parent))
  )
    throw Error('학습 경로가 이어지지 않습니다.')
  const keys = new Set(nodes.flatMap((n) => n.fusionKey ?? []))
  return {
    owned: nodes.map((n) => n.id),
    energy: Math.max(3, ...nodes.map((n) => n.energy ?? 0)),
    cash: Math.max(300, ...nodes.map((n) => n.cash ?? 0)),
    subjects: nodes.flatMap((n) => n.subject ?? []) as Subject07[],
    cards: nodes.flatMap((n) => n.cards ?? []),
    relics: [...(current ? packs.base : pool.relicBase), ...nodes.flatMap((n) => n.relics ?? [])],
    carryFrom: nodes.flatMap((n) => n.carryFrom ?? []),
    fusions: pool.fusions.filter((f) => f.requires.every((k) => keys.has(k))).map((f) => f.id),
  }
}
export const snapshot08 = (owned: readonly string[] = learning.autoUnlock) => snapshot(owned, false)
export const snapshot091 = (owned: readonly string[] = learning.autoUnlock) => snapshot(owned, true)
export type Snapshot08 = ReturnType<typeof snapshot08>
export const starters08 = (k: Subject07) => [...pool.subjects[k].starters]
const partners = Object.assign({}, ...Object.values(pool.subjects).map((s) => s.openingPartners)) as Record<
  string,
  string
>
export const partner08 = (id: string): string | undefined =>
  Object.hasOwn(partners, id) ? partners[id] : undefined
