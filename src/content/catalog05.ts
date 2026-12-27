import added from '../data05/cards05.json'
import fusions from '../data05/pairs05.json'
import relicData from '../data05/relics05.json'
import { cards04, upgrades04, relics04 } from './subjects'
import { upgradeDescription } from './course'
import type { Card, Op } from './index'
import type { Subject } from '../core/types'

// Numeric operations, not the prose in the kit, are authoritative in combat.
// The first arguments are the base line and the card-specific modifier or cap.
function lines(up: boolean): Record<string, number[]> {
  const n = (base: number, plus: number) => (up ? plus : base)
  return {
    KO01: [n(5, 7), 6],
    KO02: [5, n(5, 8)],
    KO03: [n(5, 8)],
    KO04: [n(12, 15)],
    KO05: [5, n(6, 9)],
    KO06: [6, n(7, 10)],
    KO07: [n(13, 16)],
    KO08: [n(9, 13)],
    KO09: [n(6, 9)],
    KO10: [n(0, 4)],
    KO11: [n(6, 9)],
    KO12: [8, n(12, 16)],
    KO13: [n(3, 4), 9],
    KO14: [n(8, 11), 10],
    KO15: [n(6, 9)],
    KO16: [n(5, 8)],
    KO17: [n(1, 2)],
    KO18: [n(6, 9), 18],
    KO19: [n(15, 19), 7],
    KO20: [n(10, 14), 12],
    MU01: [6, n(4, 6)],
    MU02: [n(7, 10)],
    MU03: [n(6, 8), 4, 2],
    MU04: [n(4, 7)],
    MU05: [n(11, 15)],
    MU06: [n(6, 9), 3],
    MU07: [n(7, 10), 5],
    MU08: [6, n(6, 9)],
    MU09: [6, n(7, 10)],
    MU10: [n(12, 15), 4],
    MU11: [n(6, 7)],
    MU12: [n(7, 10)],
    MU13: [n(12, 16)],
    MU14: [9, n(9, 14)],
    MU15: [n(3, 6)],
    MU16: [n(6, 9), 4],
    MU17: [n(10, 14)],
    MU18: [n(5, 8)],
    MU19: [n(7, 11)],
    MU20: [n(12, 16)],
    KO_EN: [8, 12],
    KO_SC: [9, 12],
    KO_TE: [9, 14],
    KO_PE: [8, 3],
    EN_MU: [10, 4],
    SC_MU: [7],
    TE_MU: [4],
    PE_MU: [4, 8],
    KO_MU: [8, 12],
  }
}
const base = lines(false),
  plus = lines(true)
const roles: Record<string, Card['kind']> = {
  공격: 'ATTACK',
  방어: 'BLOCK',
  유틸: 'SKILL',
  '공격·방어': 'BY_MODE',
}
const shapes: Record<string, Card['target']> = {
  KO14: 'all',
  KO19: 'student-or-one',
  MU07: 'all',
  MU14: 'all',
  SC_MU: 'all',
}
const exhaust = new Set(['KO17', 'KO20', 'MU15', 'MU20'])
export const cards05: Record<string, Card> = { ...cards04 }
export const upgrades05: Record<string, Card> = { ...upgrades04 }
export const fusion05: Record<string, Card> = {}
export const relics05 = Object.fromEntries(
  [...Object.values(relics04), ...relicData.map((r) => ({ ...r, name: r.displayName, text: r.rule }))].map(
    (row) => [row.id, row] as const,
  ),
)
function define(
  id: string,
  name: string,
  cost: number,
  kind: Card['kind'],
  text: string,
  values: number[],
): Card {
  if (!kind || !values?.length || !Number.isInteger(cost) || cost < 0) throw new Error('카드 등록 오류 ' + id)
  const target = shapes[id] ?? (kind === 'ATTACK' ? 'one' : 'self')
  const ops: Op[] = [['ascent', ...values]]
  if (exhaust.has(id)) ops.push(['exhaust', 1])
  return { id, name, cost, kind, text, target, ops }
}
for (const row of added) {
  const { id, displayName, cost, role, baseRule, upgradeChange } = row
  if (Object.hasOwn(cards05, id)) throw new Error('신규 정규 카드 중복 ' + id)
  const kind = roles[role]
  const text = baseRule + (id === 'KO06' ? ' · 원고를 보관한 턴에는 이 카드를 한 턴만 손에 남깁니다.' : '')
  cards05[id] = define(id, displayName, cost, kind, text, base[id])
  upgrades05[id] = define(id, displayName, cost, kind, text + ' · 강화 시 ' + upgradeChange, plus[id])
  upgradeDescription[id] = upgradeChange
}
export const pairSubjects05: Record<string, [Subject, Subject]> = {
  KO_EN: ['KO', 'EN'],
  KO_SC: ['KO', 'SC'],
  KO_TE: ['KO', 'TE'],
  KO_PE: ['KO', 'PE'],
  EN_MU: ['EN', 'MU'],
  SC_MU: ['SC', 'MU'],
  TE_MU: ['TE', 'MU'],
  PE_MU: ['PE', 'MU'],
  KO_MU: ['KO', 'MU'],
}
for (const { id, displayName, cost, rule } of fusions) {
  if (!pairSubjects05[id] || fusion05[id]) throw new Error('융합 등록 오류 ' + id)
  // 오역 정정은 원고가 없을 때 방어로만, 있으면 단일 공격으로 확정한다.
  const kind = id === 'EN_MU' || id === 'KO_TE' ? 'BLOCK' : 'ATTACK'
  fusion05[id] = define(id, displayName, cost, kind, rule, base[id])
}
if (
  Object.keys(cards05).length !== 123 ||
  Object.keys(fusion05).length !== 9 ||
  Object.keys(relics05).length !== 30
)
  throw new Error('0.5 콘텐츠 수 오류')
