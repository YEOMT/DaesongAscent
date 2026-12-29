import catalogue from '../data091/relics091.json'

export type Relic091 = (typeof catalogue)[number]
export const relics091: Record<string, Relic091> = Object.fromEntries(catalogue.map((r) => [r.id, r]))
export const activeRelics091 = catalogue.filter((r) => r.decision !== '제외').map((r) => r.id)
export const normalRelics091 = activeRelics091.filter((id) => relics091[id].kind === '일반')
export const gifts091 = activeRelics091.filter((id) => relics091[id].kind === '보스')
