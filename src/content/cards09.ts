import type { Card } from './index'
import data from '../data09/cards.json'

export const row09: Record<string, typeof data.KO01> = data
const ids = (s: string) => new Set(s.split(' '))
const attacks = ids(
  'KO01 KO04 KO05 KO16 KO19 MA01 MA02 MA05 MA06 MA07 MA11 MA13 MA14 MA16 MA18 MA19 MA20 EN03 EN06 EN18 SC01 SC02 SC04 SC08 SC09 SC10 SC11 SC12 SC13 SC19 SC20 PE03 PE04 PE06 PE08 PE14 PE15 PE17 PE18 PE19 PE20 ET13',
)
const area = ids('MA18 SC02 SC12 SC13 ET13')
const aimed = ids(
  'EN05 HI01 HI02 HI03 HI04 HI05 HI07 HI08 HI09 HI10 HI11 HI12 HI14 HI16 HI17 HI18 HI19 TE02 TE08 TE12 TE14 MU18 ET05 ET10 ET17 SO13',
)
const defense = ids('KO02 KO07 KO18 EN07 EN09 EN12 MA10 ET05 SO13')
export const basic09 = (id: string) => /^BA0[123]$/.test(id)
export const paint09 = ids('AR01 AR02 AR03 AR09 AR11 AR15 AR16')
export const exhaust09 = (id: string) => row09[id]?.effect.includes('소멸')
// Upgrade one axis only. Keep thresholds, prices in HP and exhaust flags.
export const stronger09: Record<string, number> = { MA01: 5, SC01: 6 }
export const efficiency09 = (id: string) => !stronger09[id] && row09[id]?.cost > 0
const zeroAxis09: Record<string, string> = {
  KO03: '첫 뽑기 2장',
  KO08: '위에서 4장 확인',
  KO11: '2장 뽑기',
  KO15: '돌아온 카드 1 할인',
  KO17: '3장 뽑기',
  MA03: '2 할인',
  MA04: '지불만 1 더 할인',
  MA12: '2 할인',
  MA17: '할인량 +1',
  EN06: '최대 15 전환',
  EN14: '최대 7 이월',
  SC03: '열 3',
  SC14: '추가 피해 +2',
  SC16: '75% 증가',
  HI07: '기록 +3',
  HI15: '독 2',
  PE01: '기세 +1 추가',
  PE10: '다음 턴 기세 3',
  PE13: '2 할인',
  TE09: '2회 연장',
  TE16: '2장 뽑기',
  TE19: '2 할인',
  AR01: '추가 피해 7',
  AR05: '타격마다 +2',
  AR06: '사본 2 할인',
  AR07: '회수한 카드 1 할인',
  AR10: '남긴 카드 1 할인',
  AR15: '2 할인',
  MU02: '다음 카드 1 할인',
  MU04: '2 할인',
  MU09: '다음 턴 정신력 +2',
  MU15: '2 할인',
  MU17: '3 할인',
  MU19: '4 할인',
  HO03: '2 할인',
  HO04: '회복 7',
  HO06: '해동 시 추가 1 할인',
  HO10: '정신력 3 반환',
  HO19: '추가 뽑기 3장',
  ET01: '다음 턴 3장 더 뽑기',
  ET05: '최대 15 방어',
  ET08: '다음 턴 2장 더 뽑기',
  ET12: '방어 13',
  ET15: '신뢰 2',
  ET18: '3장 뽑기',
  SO01: '2장 뽑기',
  SO02: '2 할인',
  SO04: '뽑기 선택 시 3장',
  SO10: '교역권 3',
  SO12: '기본기 최대 3장 할인',
  SO15: '교역권 2',
  SO19: '할인량 +1',
}
export function description09(id: string, upgrade = 0) {
  const t = row09[id]?.effect ?? ''
  if (!upgrade) return t
  if (id === 'MA01') return t.replace('25', '30')
  if (id === 'SC01') return t.replace('42', '48')
  return efficiency09(id) ? t : t + ' 강화 시 ' + zeroAxis09[id] + '.'
}
export function regular09(id: string, upgrade = 0): Card {
  const row = row09[id]
  return {
    id,
    name: row.name,
    cost: row.cost - (upgrade && efficiency09(id) ? 1 : 0),
    kind: attacks.has(id) ? 'ATTACK' : defense.has(id) ? 'BLOCK' : 'SKILL',
    target: area.has(id) ? 'all' : attacks.has(id) || aimed.has(id) ? 'one' : 'self',
    ops: [['lesson09']],
    text: description09(id, upgrade),
  }
}
