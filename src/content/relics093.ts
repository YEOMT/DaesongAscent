import { relics092, combos092 } from './relics092'
import type { Relic091 } from './relics091'
import changes from '../data093/relics093.json'
import additions from '../data093/combos093.json'
import art from '../data093/art093.json'
export const relics093: Record<string, Relic091> = { ...relics092 }
for (const entry of changes) {
  const picture = art.find((p) => p.id === entry.id)!
  const sample = additions.find((c) => c.ids.includes(entry.id))
  relics093[entry.id] = {
    ...relics092[entry.id],
    ...entry,
    file: picture.path,
    gitBlob: picture.gitBlob,
    ...(sample ? { play: sample.order + ' · ' + sample.math } : {}),
  }
}
export const combos093 = [
  ...combos092.filter((c) => !additions.some((row) => row.pair === c.pair)),
  ...additions,
]
