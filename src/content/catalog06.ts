import regular from '../data06/cards06.json'
import fusions from '../data06/pairs06.json'
import newRelics from '../data06/relics06.json'
import encounters from '../data06/encounters06.json'
import { subjects06, type Subject06, type EnemyId, type FestivalEncounter } from '../core/types'
import { upgradeDescription } from './course'
import { cards05, upgrades05, relics05, pairSubjects05 } from './catalog05'
import type { Card, Op } from './index'

export const cards06: Record<string, Card> = { ...cards05 }
export const upgrades06: Record<string, Card> = { ...upgrades05 }
export const fusion06: Record<string, Card> = {}
export const relics06 = Object.fromEntries(
  [...Object.values(relics05), ...newRelics.map((r) => ({ ...r, name: r.displayName, text: r.rule }))].map(
    (r) => [r.id, r] as const,
  ),
)
export const pairSubjects06: Record<string, [Subject06, Subject06]> = {
  ...pairSubjects05,
  TE_EN: ['TE', 'EN'],
  SC_PE: ['SC', 'PE'],
  TE_SC: ['TE', 'SC'],
  EN_SC: ['EN', 'SC'],
  TE_PE: ['TE', 'PE'],
  EN_PE: ['EN', 'PE'],
  MA_KO: ['MA', 'KO'],
  MA_EN: ['MA', 'EN'],
  MA_SC: ['MA', 'SC'],
  MA_TE: ['MA', 'TE'],
  MA_PE: ['MA', 'PE'],
  MA_MU: ['MA', 'MU'],
  AR_KO: ['AR', 'KO'],
  AR_EN: ['AR', 'EN'],
  AR_SC: ['AR', 'SC'],
  AR_TE: ['AR', 'TE'],
  AR_PE: ['AR', 'PE'],
  AR_MU: ['AR', 'MU'],
  MA_AR: ['MA', 'AR'],
}
export function pairId06(a: Subject06, b: Subject06) {
  if (a === b || !subjects06.includes(a) || !subjects06.includes(b)) throw new RangeError('과목 쌍 오류')
  return subjects06.indexOf(a) < subjects06.indexOf(b) ? a + '_' + b : b + '_' + a
}
export const fusionByPair = Object.freeze(
  Object.fromEntries(Object.entries(pairSubjects06).map(([id, p]) => [pairId06(...p), id])),
)
const roles: Record<string, Card['kind']> = { 공격: 'ATTACK', 방어: 'BLOCK', 유틸: 'SKILL' }
const exhaust = new Set(['MA04', 'MA09', 'MA12', 'MA20', 'AR06', 'AR14', 'AR15', 'AR17', 'AR20'])
// Each tuple names the actual numeric coefficients used by the hand and
// engine. The Korean text is used only for the catalogue and card details.
function values(plus: boolean): Record<string, number[]> {
  const n = (v: number, p: number) => (plus ? p : v)
  return {
    MA01: [7, n(4, 5), 4],
    MA02: [n(10, 13), 6],
    MA03: [n(3, 6), 1],
    MA04: [n(3, 5)],
    MA05: [n(10, 13), 6],
    MA06: [n(9, 12), 4, 8],
    MA07: [n(5, 8), 1],
    MA08: [n(4, 5)],
    MA09: [n(1, 2), 1],
    MA10: [n(4, 7), 3],
    MA11: [2, n(9, 13)],
    MA12: [n(0, 1), 2],
    MA13: [n(5, 6), 2, 2],
    MA14: [n(8, 11), 4, 1],
    MA15: [n(5, 8), 5],
    MA16: [2, n(0, 3)],
    MA17: [n(5, 8), 1],
    MA18: [n(7, 9)],
    MA19: [n(16, 20), 9],
    MA20: [n(3, 4), 2],
    AR01: [n(6, 8), 5],
    AR02: [n(6, 8), 3],
    AR03: [n(5, 8), 8],
    AR04: [n(5, 8), 1],
    AR05: [n(10, 13), 8, 6],
    AR06: [1, n(0, 3)],
    AR07: [1, n(0, 4)],
    AR08: [n(7, 10), 4],
    AR09: [n(6, 9)],
    AR10: [n(6, 9)],
    AR11: [2, n(6, 9)],
    AR12: [n(9, 12), 7, 9, 2],
    AR13: [n(11, 15)],
    AR14: [n(10, 13)],
    AR15: [n(3, 5), 1],
    AR16: [n(4, 5)],
    AR17: [n(1, 2)],
    AR18: [n(10, 14), 6, 2],
    AR19: [n(7, 10), 9],
    AR20: [n(12, 16), 9, 12, 3],
    MA_KO: [9, 10],
    MA_EN: [10, 12],
    MA_SC: [5, 2],
    MA_TE: [10, 2],
    MA_PE: [9, 2, 6],
    MA_MU: [8, 4],
    AR_KO: [9, 8],
    AR_EN: [11, 9],
    AR_SC: [9, 9],
    AR_TE: [10],
    AR_PE: [7, 2, 1],
    AR_MU: [8, 5],
    MA_AR: [10, 6, 8],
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
    throw new RangeError('0.6 카드 오류 ' + id)
  const ops: Op[] = [['festival', ...numbers]]
  if (exhaust.has(id)) ops.push(['exhaust', 1])
  return { id, cost, kind: roles[role], target, name, text, ops }
}
for (const row of regular) {
  cards06[row.id] = define(row, row.baseRule)
  upgrades06[row.id] = define(row, row.baseRule + ' · 강화 시 ' + row.upgradeChange, true)
  upgradeDescription[row.id] = row.upgradeChange
}
for (const row of fusions) fusion06[row.id] = define(row, row.rule)
if (
  Object.keys(cards06).length !== 163 ||
  Object.keys(fusion06).length !== 13 ||
  Object.keys(relics06).length !== 36 ||
  Object.keys(fusionByPair).length !== 28
)
  throw new Error('0.6 카탈로그 수 오류')
export const roster06 = Object.fromEntries([
  ['FEST_INTRO', encounters.intro],
  ...encounters.common.map((c, i) => ['FEST_' + (i + 1), c]),
  ...encounters.elites.map((c) => [c.id, c]),
]) as Record<Exclude<FestivalEncounter, keyof typeof teams08>, Formation>
type Formation = { actors: EnemyId[]; hp: number[]; from?: number; through?: number; place: string }
// Keep the legacy festival catalog
// independent of the 0.8 route-only teams.
const teams08 = {
  CAMPUS_TEAM: { actors: ['broom', 'cleat'], hp: [40, 40], place: 'indoor', from: 10, through: 10 },
  FIELD_TEAM: { actors: ['broom', 'hornet'], hp: [46, 46], place: 'field', from: 30, through: 30 },
  STREET_TEAM: { actors: ['senior', 'broom'], hp: [65, 38], place: 'alley', from: 50, through: 50 },
  FEST_PARADE: { actors: ['hornet', 'cleat'], hp: [58, 54], place: 'field', from: 70, through: 70 },
} satisfies Record<string, Formation>
export const festivalTeams: Record<FestivalEncounter, Formation> = { ...roster06, ...teams08 }
export const slots06 = Object.fromEntries(
  Object.entries(festivalTeams).map(([id, c]) => [id, c.actors]),
) as Record<FestivalEncounter, EnemyId[]>
export function festivalEncounter(id: string): id is FestivalEncounter {
  return Object.hasOwn(festivalTeams, id)
}
