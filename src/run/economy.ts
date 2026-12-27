import { roll } from './map'
import { schoolEligibility } from './school'
import { normal } from './term'
import { is04 } from './types'
import { relicReady, relicsFor04 } from './pool04'
import type { MapNode, Run03, PageRun, UnknownKind } from './types'

export function canCopy(s: Run03 | PageRun, uid: string) {
  return s.deck.some((c) => c.uid === uid && normal(c) && !c.copiedFrom)
}
export function canReserve(s: Run03 | PageRun, uid: string) {
  return s.deck.some((c) => c.uid === uid && !c.temporary && c.type !== 'pollution')
}

// Check both the producer and the consumer before advertising a relic.
// A permanent copy still functions in combat even without its source.
export function relicPool(s: Run03): string[] {
  if (is04(s)) return s.unlockedRelicIds.filter((id) => !s.relics.includes(id) && relicReady(s, id))
  const have = new Set(s.deck.filter((c) => !c.temporary).map((c) => c.id))
  const any = (...ids: string[]) => ids.some((id) => have.has(id))
  const pay = any('SC01', 'SC04', 'SC05', 'EN_SC')
  const parts = any('TE01', 'TE04', 'TE05', 'TE07')
  const possible: Record<string, boolean> = {
    R01:
      any(
        'BA02',
        'EN04',
        'EN05',
        'EN06',
        'EN08',
        'SC03',
        'TE01',
        'TE03',
        'PE06',
        'PE07',
        'TE_EN',
        'TE_SC',
        'TE_PE',
      ) ||
      (parts && any('TE06')) ||
      (pay && any('SC06')),
    R02: pay,
    R03: pay && any('SC02', 'SC03', 'SC07'),
    R04: parts && any('TE02', 'TE06', 'TE08'),
    R05: any('PE04', 'PE07'),
    R06:
      s.enrolled.length === 2 &&
      s.enrolled.every((sub) =>
        s.deck.some((c) => c.type === 'subject' && c.subject === sub && !c.temporary),
      ),
  }
  return Object.keys(possible).filter((id) => possible[id] && !s.relics.includes(id))
}
export function drawRelics(s: Run03) {
  if (is04(s)) return relicsFor04(s)
  const pool = relicPool(s)
  const choices: string[] = []
  while (pool.length && choices.length < 2) {
    const i = roll(s, 'relic', choices.length, pool.length)
    choices.push(...pool.splice(i, 1))
  }
  return choices
}

export function unknownWeights(s: Run03, n: MapNode): Record<string, number> {
  const eligible = schoolEligibility(s, n)
  const pool: Record<string, number> = { event: 55, battle: 25, help: 15, shop: 5 }
  if (s.streak >= 2 || s.graph.flat().some((node) => node.kind === 'exam' && n.next.includes(node.id)))
    delete pool.battle
  if (s.lastUnknown && s.lastUnknown !== 'event') delete pool[s.lastUnknown]
  if (!eligible.event) delete pool.event
  if (!eligible.help) delete pool.help
  if (!eligible.shop) delete pool.shop
  return Object.keys(pool).length ? pool : { empty: 1 }
}

export function unknownChances(s: Run03, n: MapNode): Record<string, number> {
  const pool = unknownWeights(s, n)
  const total = Object.values(pool).reduce((sum, x) => sum + x, 0)
  const rate: Record<string, number> = {}
  const ids = Object.keys(pool)
  let remainder = 100
  for (const id of ids) {
    rate[id] = Math.floor((pool[id] * 100) / total)
    remainder -= rate[id]
  }
  ids.sort((a, b) => ((pool[b] * 100) % total) - ((pool[a] * 100) % total))
  for (let i = 0; i < remainder; i++) rate[ids[i]]++
  return rate
}
export function resolveUnknown(s: Run03, n: MapNode): UnknownKind {
  const pool = unknownWeights(s, n)
  let pick = roll(
    s,
    'room',
    0,
    Object.values(pool).reduce((sum, x) => sum + x, 0),
    n.id,
  )
  for (const [kind, weight] of Object.entries(pool)) {
    if (pick < weight) return kind as UnknownKind
    pick -= weight
  }
  throw Error('물음표 방의 추첨 범위가 잘못됐습니다.')
}
