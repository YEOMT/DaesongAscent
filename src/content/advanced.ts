import source from '../../docs/brief/v0.3/data/content.json'
import fusions from '../data05/pairs05.json'
import { pairSubjects05 } from './catalog05'
import { isAscentRuleset, runRuleset06 } from './course'
import graduation from '../data07/pairs07.json'
import { pairSubjects07, relics07, specialRelics07 } from './catalog07'
import { isDawnRuleset } from './course'
import { eventRelics071 } from './catalog071'
import additions from '../data06/pairs06.json'
import { pairSubjects06, relics06 } from './catalog06'
import { courseSubject, relics04 } from './subjects'
import type { Card } from './index'
import type { Mode, RunBattleConfig, CombatState } from '../core/types'

export const pairs = Object.fromEntries(source.pairs.map((p) => [p.id, p]))
export const pairs05: typeof pairs = { ...pairs }
for (const p of fusions)
  pairs05[p.id] = {
    id: p.id,
    subjects: pairSubjects05[p.id],
    name: p.displayName,
    cost: p.cost,
    effect: p.rule,
    rule: p.rule,
    example: '',
    link: p.link,
    linkLimit: 1,
  }
export const pairs06: typeof pairs05 = { ...pairs05 }
for (const p of additions)
  pairs06[p.id] = {
    id: p.id,
    subjects: pairSubjects06[p.id],
    name: p.displayName,
    cost: p.cost,
    effect: p.rule,
    rule: p.rule,
    example: '',
    link: p.link,
    linkLimit: 1,
  }
export const pairs07: typeof pairs06 = { ...pairs06 }
for (const p of graduation)
  pairs07[p.id] = {
    id: p.id,
    subjects: pairSubjects07[p.id],
    name: p.displayName,
    cost: p.cost,
    effect: p.rule,
    rule: p.rule,
    example: '',
    link: p.link,
    linkLimit: 1,
  }
export const relics = Object.fromEntries(source.relics.map((p) => [p.id, p]))
const definitions: Record<string, Pick<Card, 'kind' | 'target' | 'ops'>> = {
  TE_EN: {
    kind: 'ATTACK',
    target: 'one',
    ops: [
      ['block', 4],
      ['house', 12],
    ],
  },
  SC_PE: { kind: 'ATTACK', target: 'one', ops: [['lactate', 9, 6]] },
  TE_SC: {
    kind: 'SKILL',
    target: 'self',
    ops: [
      ['block', 7],
      ['valve', 9],
    ],
  },
  EN_SC: {
    kind: 'ATTACK',
    target: 'one',
    ops: [
      ['pay', 4],
      ['hit', 17],
    ],
  },
  TE_PE: {
    kind: 'BLOCK',
    target: 'self',
    ops: [
      ['block', 10],
      ['spring', 15],
    ],
  },
  EN_PE: {
    kind: 'BY_MODE',
    target: 'student-or-one',
    ops: [
      ['hit', 7],
      ['feint', 8, 6],
    ],
  },
}
export const specialCards: Record<string, Card> = Object.fromEntries(
  source.pairs.map(({ id, name, cost, effect }) => {
    const def = definitions[id]
    if (!def) throw new Error('융합 효과 누락 ' + id)
    return [id, { id, name, cost, text: effect, ...def }]
  }),
)

function pollution(id: string, name: string, cost: 0 | 1, text: string): Card {
  return { id, name, cost, text, kind: 'SKILL', target: 'self', ops: [['pollution', cost]] }
}
specialCards.MED = pollution('MED', '소화제', 1, '정신력 1로 소멸 · 이번 전투에만 등장')
specialCards.CRAMP = pollution('CRAMP', '쥐 난 다리', 0, '사용 불가 · 첫 턴 종료 시 소멸')
specialCards.BURNT = pollution(
  'BURNT',
  '탄 보고서',
  1,
  '정신력 1로 이번 전투에서만 소멸 · 상담·매점·보건실·자습에서 제거',
)
specialCards.BLANK = pollution(
  'BLANK',
  '백지',
  0,
  '사용 불가 · 턴 종료 시 버리기 · 자습에서 같은 묶음을 한꺼번에 반납',
)

const subjects: Record<string, string> = {
  TE: '기술',
  SC: '과학',
  EN: '영어',
  PE: '체육',
  KO: '국어',
  MU: '음악',
  MA: '수학',
  AR: '미술',
  HI: '역사',
  HO: '가정',
  ET: '도덕',
  SO: '사회',
}
const labels: Record<string, string> = {
  UPGRADE: '임시 강화',
  EXCHANGE: '손패 교환',
  WAIVE: '체력 지불 면제',
  APPLICATION_NEXT: '다음 주기 응용',
  APPLICATION: '응용 시작',
  REDUCE: '피해 감소',
  REFUND: '체력 환급',
  BURN: '화상',
  MACHINE: '자동 연필깎이',
  SCRAP: '직접 버리기',
  CROSS: '취소선',
  SERIES: '수열',
  PAINT: '밑색',
  DISCOUNT: '할인',
  ECHO: '소리 선',
  SHEETS: '종이',
  WRITE: '원고 기록',
  SLOT: '눈금',
  ORDER: '방송 지시',
  POISON: '독',
  TRADE: '교역권',
  TRUST: '신뢰',
  PROMISE: '약속',
  LUNCH: '도시락',
  ERASE: '원고 지우기',
  STORE: '원고 보관',
  BEAT: '박자',
  REST: '쉼표',
  GRADE: '채점',
  MUSIC_BOX: '태엽 오르골',
  FIRST_HIT: '다음 공격의 첫 타',
}
export function advancedLabel(effect: string) {
  if (pairs07[effect]) return pairs07[effect].subjects.map((id) => subjects[id]).join(' × ') + ' 연계'
  return (
    relics04[effect]?.name ??
    relics06[effect]?.name ??
    relics07[effect]?.name ??
    eventRelics071[effect]?.name ??
    specialRelics07[effect]?.name ??
    labels[effect] ??
    effect
  )
}
export function specialCard(id: string, mode?: Mode): Card {
  const card = specialCards[id]
  if (id === 'EN_PE' && mode) {
    if (mode === 'attack') return { ...card, kind: 'ATTACK', target: 'one', ops: [card.ops[0]] }
    if (mode === 'evade') return { ...card, kind: 'SKILL', target: 'self', ops: [card.ops[1]] }
  }
  return card
}
export function activeLink(config: RunBattleConfig) {
  const current = isAscentRuleset(config.ruleset)
  const found = (
    current
      ? Object.values(
          isDawnRuleset(config.ruleset) ? pairs07 : config.ruleset === runRuleset06 ? pairs06 : pairs05,
        )
      : source.pairs
  ).find(
    (p) =>
      (!current || p.id === config.link) &&
      p.subjects.every(
        (subject) =>
          config.enrolled?.some((id) => id === subject) &&
          config.deck.some((c) => courseSubject(c.id) === subject && !c.copiedFrom && !c.temporary),
      ),
  )
  return found && (config.link === undefined || config.link === found.id) ? found.id : undefined
}
export function attackBonus(s: CombatState) {
  return (s.advanced?.directBonus ?? 0) + (s.advanced?.feintBonus ?? 0)
}
export function unspent(s: CombatState) {
  return s.advanced?.payments.reduce((n, p) => n + p.left, 0) ?? 0
}
// The cracked hinge takes a flat three after multipliers, once per basic hit.
export function standBonus(s: CombatState, id?: string, enemy?: string) {
  return isAscentRuleset(s.ruleset) && s.runConfig?.period === 60 && enemy === 'stand' && id?.startsWith('BA')
    ? 3
    : 0
}
export function standHP(s: CombatState) {
  return s.enemies[0]?.application ? 14 : 11
}
export function standHit(s: CombatState) {
  return s.enemies[0]?.application ? 12 : 8
}
