import { relics091, type Relic091 } from './relics091'
import updates from '../data092/relics092.json'
import fixes from '../data092/exampleFixes092.json'
import art from '../data092/art092.json'
import combos from '../data091/combos.json'
import replacements from '../data092/combos092.json'

export const relics092: Record<string, Relic091> = { ...relics091 }
for (const item of updates) {
  const prior = relics091[item.id]
  const picture = art.find((row) => row.id === item.id)!
  relics092[item.id] = {
    ...(prior ?? {
      subject: '사회',
      old: '',
      oldLimit: '',
      cost: '',
      where: '사회 준비물 · 7 LP',
      play: '투표가 동률이면 지지할 쪽을 선택합니다.',
      art: '신규',
      origin: '',
      artNote: picture.reason,
      relates: '',
    }),
    ...item,
    file: picture.path,
    gitBlob: picture.gitBlob,
  }
}
for (const [id, play] of Object.entries(fixes)) relics092[id] = { ...relics092[id], play }
export const activeRelics092 = Object.keys(relics092).filter((id) => relics092[id].decision !== '제외')
export const normalRelics092 = activeRelics092.filter((id) => relics092[id].kind === '일반')
export const combos092 = combos.map((r) => replacements.find((p) => p.pair === r.pair) ?? r)
