import regular from '../data07/cards07.json'
import fusions from '../data07/pairs07.json'
import newRelics from '../data07/relics07.json'
import encounters from '../data07/encounters07.json'
import { subjects07, type Subject07, type EnemyId, type DawnEncounter } from '../core/types'
import { upgradeDescription } from './course'
import { cards06, upgrades06, relics06, pairSubjects06 } from './catalog06'
import type { Card, Op } from './index'

export const cards07: Record<string, Card> = { ...cards06 }
export const upgrades07: Record<string, Card> = { ...upgrades06 }
export const fusion07: Record<string, Card> = {}
const additions = newRelics.map((r) => ({ ...r, name: r.displayName, text: r.rule }))
export const relics07 = Object.fromEntries(
  [...Object.values(relics06), ...additions.filter((r) => !r.special)].map((r) => [r.id, r] as const),
)
export const specialRelics07 = Object.fromEntries(
  additions.filter((r) => r.special).map((r) => [r.id, r] as const),
)
export const pairSubjects07: Record<string, [Subject07, Subject07]> = { ...pairSubjects06 }
for (const { id } of fusions) pairSubjects07[id] = id.split('_') as [Subject07, Subject07]
export function pairId07(a: Subject07, b: Subject07) {
  if (a === b || !subjects07.includes(a) || !subjects07.includes(b)) throw new RangeError('과목 쌍 오류')
  return subjects07.indexOf(a) < subjects07.indexOf(b) ? a + '_' + b : b + '_' + a
}
export const fusionByPair07 = Object.freeze(
  Object.fromEntries(Object.entries(pairSubjects07).map(([id, p]) => [pairId07(...p), id])),
)
const roles: Record<string, Card['kind']> = { 공격: 'ATTACK', 방어: 'BLOCK', 유틸: 'SKILL' }
const exhaust = new Set([
  'HI14',
  'HI15',
  'HI20',
  'HO10',
  'HO12',
  'HO14',
  'HO20',
  'ET14',
  'ET15',
  'ET18',
  'ET20',
  'SO12',
  'SO14',
  'SO15',
  'SO20',
])
// Base coefficients, then upgraded coefficients in the same order. Conditional
// branches are evaluated once in action07 and shared with the live card face.
function values(plus: boolean): Record<string, number[]> {
  const n = (base: number, improved: number) => (plus ? improved : base)
  return {
    HI01: [4, n(2, 3)],
    HI02: [n(5, 8), 2],
    HI03: [n(5, 7), 2],
    HI04: [n(6, 9), 8],
    HI05: [n(6, 8), 2],
    HI06: [n(8, 11), 12],
    HI07: [n(6, 9), 5],
    HI08: [n(3, 4)],
    HI09: [n(5, 8), 2],
    HI10: [n(5, 8), 4, 2],
    HI11: [n(5, 8)],
    HI12: [5, 5, n(3, 4)],
    HI13: [n(9, 13), 10],
    HI14: [n(8, 11), 12],
    HI15: [n(1, 2)],
    HI16: [n(6, 9)],
    HI17: [n(2, 3)],
    HI18: [n(11, 15), 4],
    HI19: [n(6, 9), 10],
    HI20: [n(8, 12), 8, 3],
    HO01: [n(6, 9)],
    HO02: [n(5, 8)],
    HO03: [n(5, 8), 4],
    HO04: [n(6, 9)],
    HO05: [n(8, 12), 4, 8],
    HO06: [n(0, 4)],
    HO07: [n(5, 8)],
    HO08: [n(6, 9), 3],
    HO09: [n(10, 13), 6],
    HO10: [n(1, 2)],
    HO11: [n(6, 9)],
    HO12: [n(1, 2)],
    HO13: [n(5, 6)],
    HO14: [n(9, 12), 4, 5],
    HO15: [n(5, 8)],
    HO16: [n(6, 9)],
    HO17: [n(5, 8), 6],
    HO18: [n(10, 14)],
    HO19: [n(5, 7)],
    HO20: [n(8, 12), 4],
    ET01: [n(6, 9)],
    ET02: [n(6, 9), 5],
    ET03: [n(5, 8)],
    ET04: [n(5, 8), 5],
    ET05: [5, n(6, 9)],
    ET06: [n(6, 9), 3],
    ET07: [n(6, 8), 3],
    ET08: [n(8, 12)],
    ET09: [n(5, 8), 2],
    ET10: [n(0, 4)],
    ET11: [n(10, 14)],
    ET12: [n(13, 16), 10],
    ET13: [10, n(14, 20)],
    ET14: [10, n(6, 8)],
    ET15: [n(3, 5), 3],
    ET16: [n(7, 11)],
    ET17: [n(6, 9), 8],
    ET18: [n(1, 2)],
    ET19: [n(10, 14), 5],
    ET20: [n(8, 12)],
    SO01: [n(5, 8)],
    SO02: [n(6, 9)],
    SO03: [6, n(5, 8)],
    SO04: [n(10, 13), 5],
    SO05: [n(5, 8), 4],
    SO06: [n(6, 9), 5],
    SO07: [n(0, 4)],
    SO08: [n(0, 5)],
    SO09: [n(8, 12), 4],
    SO10: [n(5, 7)],
    SO11: [n(5, 8)],
    SO12: [n(0, 5)],
    SO13: [n(12, 16), 10],
    SO14: [n(9, 13), 5],
    SO15: [n(3, 6)],
    SO16: [n(11, 15), 8],
    SO17: [n(6, 9)],
    SO18: [n(12, 16), 12],
    SO19: [n(3, 5)],
    SO20: [n(5, 8)],
    HI_KO: [8, 12],
    HI_MA: [9],
    HI_EN: [9, 10],
    HI_SC: [8, 10, 2],
    HI_TE: [6, 2],
    HI_AR: [8, 3, 8],
    HI_MU: [5, 10],
    HI_PE: [9, 3, 6],
    HO_KO: [9, 7],
    HO_MA: [8, 2],
    HO_EN: [10, 8],
    HO_SC: [7, 4],
    HO_TE: [5],
    HO_AR: [9, 10],
    HO_MU: [4],
    HO_PE: [9, 2, 5],
    ET_KO: [9, 5],
    ET_MA: [8, 6, 5],
    ET_EN: [11, 10],
    ET_SC: [10, 7],
    ET_TE: [9, 2, 7],
    ET_AR: [9, 10, 7],
    ET_MU: [9],
    ET_PE: [8],
    SO_KO: [8, 12],
    SO_MA: [10, 6],
    SO_EN: [9, 12],
    SO_SC: [7, 3],
    SO_TE: [10],
    SO_AR: [6, 4],
    SO_MU: [5],
    SO_PE: [9, 7],
    HI_HO: [9, 2],
    HI_ET: [8, 12],
    HI_SO: [9, 12],
    HO_ET: [8, 5],
    HO_SO: [9],
    ET_SO: [7],
  }
}
const base = values(false),
  improved = values(true)
function define(
  row: { id: string; role: string; displayName: string; cost: number; target: string },
  text: string,
  plus = false,
): Card {
  const { id, cost, role, target, displayName: name } = row
  const numbers = (plus ? improved : base)[id]
  if (!numbers || !roles[role] || (target !== 'one' && target !== 'self' && target !== 'all'))
    throw new RangeError('0.7 카드 오류 ' + id)
  const ops: Op[] = [['dawn', ...numbers]]
  if (exhaust.has(id)) ops.push(['exhaust', 1])
  return { id, cost, kind: roles[role], target, name, text, ops }
}
for (const row of regular) {
  cards07[row.id] = define(row, row.baseRule)
  upgrades07[row.id] = define(row, row.baseRule + ' · 강화 시 ' + row.upgradeChange, true)
  upgradeDescription[row.id] = row.upgradeChange
}
for (const row of fusions) fusion07[row.id] = define(row, row.rule)

if (
  Object.keys(cards07).length !== 243 ||
  Object.keys(relics07).length !== 48 ||
  Object.keys(specialRelics07).length !== 12 ||
  Object.keys(fusionByPair07).length !== 66 ||
  Object.keys(fusion07).length !== 38
)
  throw new Error('0.7 카탈로그 수 오류')
export const roster07 = Object.fromEntries(
  [encounters.intro, ...encounters.common, ...encounters.elites, ...encounters.final].map((c) => [c.id, c]),
) as unknown as Record<
  Exclude<DawnEncounter, 'DAWN_RALLY'>,
  { actors: EnemyId[]; hp: number[]; floor?: number; from?: number; through?: number; place: string }
>
export const dawnTeams: Record<DawnEncounter, (typeof roster07)['DAWN_PAPER']> = {
  ...roster07,
  DAWN_RALLY: { actors: ['broom', 'sign'], hp: [74, 64], floor: 90, place: 'field' },
}
export function dawnEncounter(id: string): id is DawnEncounter {
  return Object.hasOwn(dawnTeams, id)
}
