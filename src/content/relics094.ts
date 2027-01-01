import type { Relic091 } from './relics091'
import { relics093 } from './relics093'
import additions from '../data094/relics094.json'

export const relics094: Record<string, Relic091 & { rarity?: string; lore?: string }> = { ...relics093 }
for (const item of additions) {
  relics094[item.id] = {
    ...item,
    old: '',
    oldLimit: '',
    relates: '',
    file: 'src/ui/mintCassette/mint/relics/' + item.id + '.svg',
    gitBlob: '',
  }
}
const balance: Record<string, [string, string?, string?]> = {
  B02: ['첫 턴 정신력 +2.', '셋째 턴부터 정신력 −1.'],
  B03: ['직전 턴 실물 2장 이하 사용 시 정신력 +1.', '4장 이상이면 −1.', '둘째 턴부터'],
  B04: ['홀수 턴 정신력 +1.', '짝수 턴 정신력 −1.'],
  B13: ['교과 실물의 비용 0·1은 3, 2는 2, 3 이상은 1이 됩니다.', '고정가와 X는 제외.'],
  B14: [
    '한 장뿐인 유료 교과 카드 한 장을 지정해 무료로 사용합니다.',
    '중복 교과 카드 비용 +1.',
    '전투당 1회',
  ],
  B16: ['손의 실물 2장을 버리고 정신력 1을 얻습니다.', '이번 턴 추가 뽑기 금지.', '턴당 1회, 전투당 2회'],
  R16: ['처음 할인 가능한 체육 카드 비용 −1.', '', '전투당 1회'],
  R71: ['직접 한 타로 체력을 15 이상 깎으면 다음 턴 정신력 +1.', '', '전투당 1회'],
  R74: ['다섯 번째 실물을 내면 1장 뽑고 정신력 +1.', '', '전투당 1회'],
  SP_HO: ['도시락을 비우면 다음 턴 자동 반환 뒤 한 칸을 채웁니다.', '', '전투당 1회'],
  SP_PE: ['체육의 원래 한 타가 20 이상이면 다음 턴 정신력 +1, 1장 뽑기.', '', '전투당 1회'],
}
for (const [id, [effect, cost, limit]] of Object.entries(balance)) {
  const old = relics093[id]
  relics094[id] = {
    ...old,
    effect,
    cost: cost ?? old.cost,
    limit: limit ?? old.limit,
    play: '',
    condition: limit ?? old.limit,
  }
}
export const activeRelics094 = Object.keys(relics094).filter((id) => relics094[id].decision !== '제외')
export const gifts094 = activeRelics094.filter((id) => relics094[id].kind === '보스')
export const normalRelics094 = activeRelics094.filter((id) => relics094[id].kind === '일반')
