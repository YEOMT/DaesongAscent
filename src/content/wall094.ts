import data from '../data094/encounters094.json'
import type { EnemyId } from '../core/types'

// Rigs retain the original Mint anchors and contact timing. Each character
// has its own art, label and mechanics, independent of the rig's original AI.
export const teams094 = {
  SHOE94: { actors: ['cleat'], from: 10, through: 10 },
  MIC94: { actors: ['speaker', 'senior'], from: 22, through: 39 },
  PRINT94: { actors: ['textbook'], from: 22, through: 39 },
  ROPE94: { actors: ['senior'], from: 26, through: 35 },
  HOMEROOM94: { actors: ['sign'], from: 42, through: 59 },
  ERASER94: { actors: ['tornBook'], from: 42, through: 59 },
  CURTAIN94: { actors: ['gradBanner'], from: 62, through: 79 },
  CAM94: { actors: ['gradCamera'], from: 82, through: 96 },
} as const satisfies Record<string, { actors: readonly EnemyId[]; from: number; through: number }>
export type WallEncounter = keyof typeof teams094
export function wall094(id: string): id is WallEncounter {
  return Object.hasOwn(teams094, id)
}
export const wallRows = Object.fromEntries(data.map((row) => [row.id, row])) as Record<
  WallEncounter,
  (typeof data)[number]
>
export function name094(encounter: string, id: EnemyId) {
  if (!wall094(encounter)) return
  if (encounter === 'MIC94') return id === 'speaker' ? '켜진 마이크' : '방송부원'
  return wallRows[encounter].name
}
export const labels094 = Object.fromEntries(data.map((row) => [row.id, row.name])) as Record<
  WallEncounter,
  string
>
