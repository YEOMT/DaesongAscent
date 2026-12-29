import { hasMintAsset } from './assets'
import { cardKey } from './mint'

// These names refer to the untouched originals. A move never follows
// another move or a new painting at the source ID.
const moved: Record<string, string> = {
  KO03: 'KO02',
  KO07: 'KO03',
  MA01: 'MA13',
  MA13: 'MA16',
  MA20: 'MA05',
  MU06: 'MU12',
  MU08: 'MU06',
}

export function cardArt09(id: string, hero: Parameters<typeof cardKey>[1]) {
  if (Object.hasOwn(moved, id)) return moved[id]
  if (hasMintAsset('cards/rev09/' + id + '.svg')) return 'rev09/' + id
  return cardKey(id, hero, false)
}
