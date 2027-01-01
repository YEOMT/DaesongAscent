import { roll05 } from './map05'
import type { Run094 } from './types'
import type { EncounterId } from '../core'

export function additions094(stage: number): EncounterId[] {
  return stage === 2 ? ['MIC94', 'PRINT94'] : stage === 3 ? ['HOMEROOM94', 'ERASER94'] : []
}
export function formation094(
  s: Run094,
  kind: 'intro' | 'battle' | 'exam' | 'elite',
): EncounterId | undefined {
  const fixed = (key: string, max: number) => roll05({ ...s, currentNode: 'stage094' }, key, 0, max)
  if (kind === 'elite' && s.stage === 2 && s.floor === [26, 35][fixed('rope', 2)]) return 'ROPE94'
  if (kind !== 'battle' || s.resolvedUnknown) return
  const free = s.graph[s.local - 1].filter((n) => n.kind === 'battle')
  const lane = free.findIndex((n) => n.id === s.currentNode)
  if (lane === -1) return
  if (s.floor === 10 && lane === fixed('shoe', 2)) return 'SHOE94'
  if (s.stage === 1) return
  // Only actual visits to plain battle pins count. Unknowns resolved into
  // battles, including event fights, never spend the guaranteed placements.
  const visited = s.graph
    .slice(0, s.local - 1)
    .filter((row) => row.some((n) => n.kind === 'battle' && s.path.includes(n.id))).length
  if (s.stage === 4) return visited === 0 ? 'CURTAIN94' : undefined
  if (s.stage === 5) return visited === 0 ? 'CAM94' : undefined
  const fresh = additions094(s.stage).filter((id) => !s.seenEncounters.includes(id))
  if (fresh.length) return fresh[(fixed('free', fresh.length) + lane) % fresh.length]
}
