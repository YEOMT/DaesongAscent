import pairs094 from '../data094/pairs094.json'
import revision from '../data093/progression093.json'
import progression from '../data092/progression092.json'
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

export type Transfer092 = {
  origin: 'fresh' | 'legacy'
  pe: boolean
  ho: boolean
  so19: boolean
  refund: 0 | 28
}
export const newTransfer092 = (): Transfer092 => ({
  origin: 'fresh',
  pe: false,
  ho: false,
  so19: false,
  refund: 0,
})
export const free092 = ['mind', ...progression.freeSubjects]
const packs092: Record<string, string[]> = {
  SO: progression.pool.SO.base,
  'SO.common': progression.pool.SO.일반,
  'SO.advanced': progression.pool.SO.고급,
  'SO.rare': progression.pool.SO.희귀,
  'SO.legendary': progression.pool.SO.전설,
  SC: progression.pool.SC.base,
  'SC.common': progression.pool.SC.일반,
  'SC.advanced': progression.pool.SC.고급,
  'SC.rare': progression.pool.SC.희귀,
  'SC.legendary': progression.pool.SC.전설,
}
type Step092 = Omit<(typeof learning.nodes)[number], 'parent'> & { parent: string | null }
export const steps092: Step092[] = steps091.map((n) => {
  const changed = progression.nodes[n.id as keyof typeof progression.nodes]
  const edge = changed ? { parent: changed[0] as string | null, lp: Number(changed[1]) } : {}
  if (n.id === 'SO.relic') return { ...n, ...edge, relics: progression.soRelic, reward: '사회 유물 5종 해금' }
  const cards = packs092[n.id]
  if (cards) return { ...n, ...edge, cards, reward: n.reward.replace(/\d+장/, cards.length + '장') }
  return { ...n, ...edge }
})

function validateTransfer092(t: Transfer092, ids: Set<string>) {
  if (
    !t ||
    Object.keys(t).length !== 5 ||
    !['fresh', 'legacy'].includes(t.origin) ||
    t.pe !== (t.origin === 'legacy') ||
    typeof t.ho !== 'boolean' ||
    typeof t.so19 !== 'boolean' ||
    ![0, 28].includes(t.refund) ||
    (t.pe && !ids.has('PE')) ||
    (t.ho && (!t.pe || !ids.has('HO') || !ids.has('PE.advanced'))) ||
    (t.refund === 28 && (!t.pe || !ids.has('ET.advanced'))) ||
    (t.so19 && (t.refund !== 28 || !ids.has('SO.rare')))
  )
    throw Error('이전 학습 권리 오류')
}

// Keep catalogue order independent of the order of purchases. Neither XP,
// discoveries nor presentation choices take part in generating a new run.
function snapshot(owned: readonly string[], current: boolean, transfer?: Transfer092) {
  if (!Array.isArray(owned)) throw Error('학습 기록 오류')
  const ids = new Set(owned)
  if (transfer !== undefined) validateTransfer092(transfer, ids)
  const nodes = (transfer ? steps092 : current ? steps091 : learning.nodes).filter((n) => ids.has(n.id))
  if (
    nodes.length !== owned.length ||
    (transfer ? free092 : learning.autoUnlock).some((k) => !ids.has(k)) ||
    nodes.some(
      (n) =>
        n.parent &&
        !ids.has(n.parent) &&
        !(transfer?.pe && n.id === 'PE') &&
        !(transfer?.ho && n.id === 'HO'),
    )
  )
    throw Error('학습 경로가 이어지지 않습니다.')
  const keys = new Set(nodes.flatMap((n) => n.fusionKey ?? []))
  const subjects = nodes.flatMap((n) => n.subject ?? []) as Subject07[]
  const cards = nodes.flatMap((n) => n.cards ?? [])
  if (transfer?.so19 && !cards.includes('SO19')) cards.push('SO19')
  return {
    owned: nodes.map((n) => n.id),
    energy: Math.max(3, ...nodes.map((n) => n.energy ?? 0)),
    cash: Math.max(300, ...nodes.map((n) => n.cash ?? 0)),
    subjects: transfer
      ? ([
          ...progression.freeSubjects,
          ...subjects.filter((k) => !progression.freeSubjects.includes(k)),
        ] as Subject07[])
      : subjects,
    cards,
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

export const snapshot092 = (owned: readonly string[] = free092, transfer: Transfer092 = newTransfer092()) =>
  snapshot(owned, true, transfer)
const pairs092: Record<string, string> = progression.firstPairs
export const starters092 = (k: Subject07) =>
  k === 'SC' || k === 'SO' ? Object.keys(pairs092).filter((id) => id.startsWith(k)) : starters08(k)
export const partner092 = (id: string) => pairs092[id] ?? partner08(id)

// The 0.9.3 learning packs retain exactly the slots of 0.9.2.
// Only the starting choices and the guarantee are selected by the active run.
const first093: Record<string, string> = revision.firstPairs
export function starters093(k: Subject07) {
  const ids = Object.keys(first093).filter((id) => id.startsWith(k))
  return ids.length ? ids : starters092(k)
}
export const partner093 = (id: string) => first093[id] ?? partner092(id)

export const starters094 = (k: Subject07) =>
  pairs094.filter((p) => p.starter.startsWith(k)).map((p) => p.starter)
export const partner094 = (id: string) => pairs094.find((p) => p.starter === id)?.pair
export const focus094 = (owned: readonly string[]) =>
  owned.includes('m6') ? 3 : owned.includes('m5') ? 2 : owned.includes('m4') ? 1 : 0
export const steps094 = steps092.map((n) => {
  const bonus = n.id === 'gp3' ? ['R78', 'R79'] : n.id === 'gp4' ? ['R80'] : []
  const reward = (
    {
      mind: '매 턴 정신력 4',
      m4: '정신력 4 · 5 · 4 이후 4',
      m5: '정신력 5 · 5 · 4 이후 4',
      m6: '매 턴 정신력 5',
    } as Record<string, string>
  )[n.id]
  if (bonus.length) {
    const relics = [...(n.relics ?? []), ...bonus]
    return { ...n, relics, reward: '공용 유물 ' + relics.length + '종 해금' }
  }
  return reward ? { ...n, reward } : n
})
export function snapshot094(owned?: readonly string[], transfer?: Transfer092) {
  const prior = snapshot092(owned, transfer)
  return {
    ...prior,
    energy: focus094(prior.owned) >= 2 ? 5 : 4,
    relics: [
      ...prior.relics,
      ...(prior.owned.includes('gp3') ? ['R78', 'R79'] : []),
      ...(prior.owned.includes('gp4') ? ['R80'] : []),
    ],
  }
}
