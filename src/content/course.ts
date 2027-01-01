import guide from '../../docs/brief/v0.2-b/data/cards.json'
import type { Mode } from '../core/types'
import type { Card, Op } from './index'

export const runRulesetB = 'run-0.2-b.1'
export const runRulesetC = 'run-0.2-c.1'
export const runRuleset03 = 'run-0.3.0'
export const runRuleset04 = 'run-0.4.0'
export const runRuleset05 = 'run-0.5.0'
export const runRuleset06 = 'run-0.6.0'
export const runRuleset07 = 'run-0.7.0'
export const runRuleset071 = 'run-0.7.1'
export const runRuleset094 = 'run-0.9.4'
export const runRuleset093 = 'run-0.9.3'
export const runRuleset092 = 'run-0.9.2'
export const runRuleset091 = 'run-0.9.1'
export const runRuleset09 = 'run-0.9.0'
export const runRuleset08 = 'run-0.8.0'
export function isDawnRuleset(
  value?: string,
): value is
  | typeof runRuleset07
  | typeof runRuleset071
  | typeof runRuleset08
  | typeof runRuleset09
  | typeof runRuleset091
  | typeof runRuleset092
  | typeof runRuleset093
  | typeof runRuleset094 {
  return (
    value === runRuleset07 ||
    value === runRuleset071 ||
    value === runRuleset08 ||
    value === runRuleset09 ||
    value === runRuleset091 ||
    value === runRuleset092 ||
    value === runRuleset093 ||
    value === runRuleset094
  )
}
export function isFestivalRuleset(
  value?: string,
): value is
  | typeof runRuleset06
  | typeof runRuleset07
  | typeof runRuleset071
  | typeof runRuleset08
  | typeof runRuleset09
  | typeof runRuleset091
  | typeof runRuleset092
  | typeof runRuleset093
  | typeof runRuleset094 {
  return value === runRuleset06 || isDawnRuleset(value)
}
export function isAscentRuleset(
  value?: string,
): value is
  | typeof runRuleset05
  | typeof runRuleset06
  | typeof runRuleset07
  | typeof runRuleset071
  | typeof runRuleset08
  | typeof runRuleset09
  | typeof runRuleset091
  | typeof runRuleset092
  | typeof runRuleset093
  | typeof runRuleset094 {
  return value === runRuleset05 || isFestivalRuleset(value)
}
export function isBuildRuleset(
  value?: string,
): value is
  | typeof runRuleset04
  | typeof runRuleset05
  | typeof runRuleset06
  | typeof runRuleset07
  | typeof runRuleset071
  | typeof runRuleset08
  | typeof runRuleset09
  | typeof runRuleset091
  | typeof runRuleset092
  | typeof runRuleset093
  | typeof runRuleset094 {
  return value === runRuleset04 || isAscentRuleset(value)
}
export function isAdvancedRuleset(
  value?: string,
): value is
  | typeof runRuleset03
  | typeof runRuleset04
  | typeof runRuleset05
  | typeof runRuleset06
  | typeof runRuleset07
  | typeof runRuleset071
  | typeof runRuleset08
  | typeof runRuleset09
  | typeof runRuleset091
  | typeof runRuleset092
  | typeof runRuleset093
  | typeof runRuleset094 {
  return value === runRuleset03 || isBuildRuleset(value)
}
export function isCourseRuleset(
  value?: string,
): value is
  | typeof runRulesetB
  | typeof runRulesetC
  | typeof runRuleset03
  | typeof runRuleset04
  | typeof runRuleset05
  | typeof runRuleset06
  | typeof runRuleset07
  | typeof runRuleset071
  | typeof runRuleset08
  | typeof runRuleset09
  | typeof runRuleset091
  | typeof runRuleset092
  | typeof runRuleset093
  | typeof runRuleset094 {
  return value === runRulesetB || value === runRulesetC || isAdvancedRuleset(value)
}
const kinds: Record<string, Card['kind']> = { 공격: 'ATTACK', 방어: 'BLOCK', 보조: 'SKILL', 분기: 'BY_MODE' }
const targets: Record<string, Card['target']> = {
  단일: 'one',
  자신: 'self',
  전체: 'all',
  '학생·단일': 'student-or-one',
  '자신·손패': 'student-or-card',
  손패: 'card',
}

// Only labels and costs come from the brief. The same numeric operations
// drive resolution, live calculations, and descriptions for each upgrade.
function operations(upgraded: boolean): Record<string, Op[]> {
  const pick = (base: number, next: number) => (upgraded ? next : base)
  return {
    BA01: [['hit', pick(7, 10)]],
    BA02: [['block', pick(8, 11)]],
    BA03: [
      ['hit', 4],
      ['opening', pick(1, 2)],
    ],
    EN01: [
      ['hit', pick(6, 8)],
      ['draw', 1],
    ],
    EN02: [['amplify', pick(0, 3)]],
    EN03: [['release', pick(0, 4)]],
    EN04: [
      ['block', pick(5, 8)],
      ['dodge', 1],
    ],
    EN05: [
      ['hit', pick(5, 7)],
      ['guardIfAttack', 4],
    ],
    EN06: [
      ['block', 6],
      ['convert', 5, pick(8, 11)],
    ],
    EN07: [['counter', pick(10, 14)]],
    EN08: [
      ['block', 8],
      ['reserve', pick(8, 12)],
    ],
    SC01: [
      ['pay', 5],
      ['heated', pick(14, 17), 6, 1],
    ],
    SC02: [['eruption', pick(5, 7), 4]],
    SC03: [['cool', pick(6, 8), 5]],
    SC04: [
      ['pay', 3],
      ['hit', pick(10, 13)],
    ],
    SC05: [
      ['pay', 2],
      ['hit', 6, pick(5, 7)],
    ],
    SC06: [
      ['draw', 1],
      ['report', pick(3, 6)],
    ],
    SC07: [['chill', 1], ['draw', 2], ...(upgraded ? [['block', 3] as Op] : [])],
    SC08: [['heated', 9, pick(8, 12), 2]],
    TE01: [
      ['block', pick(6, 8)],
      ['parts', 1],
    ],
    TE02: [['launch', 11, pick(4, 5), 2]],
    TE03: [['arch', pick(11, 14), 6]],
    TE04: [
      ['hit', pick(6, 9)],
      ['parts', 1],
    ],
    TE05: [
      ['parts', 1],
      ['process', pick(6, 9)],
    ],
    TE06: [['chair', pick(12, 16), 3, 2]],
    TE07: [['discard', 1], ['parts', 2], ...(upgraded ? [['block', 4] as Op] : [])],
    TE08: [['launcher', pick(18, 24), 3]],
    PE01: [
      ['hit', pick(3, 5)],
      ['drawOnce', 1],
    ],
    PE02: [['prime', 2], ...(upgraded ? [['draw', 1] as Op] : [])],
    PE03: [['spike', pick(13, 16), 2]],
    PE04: [['land', pick(4, 5), 2, 2]],
    PE05: [
      ['hit', pick(5, 8)],
      ['sprint', 1],
    ],
    PE06: [
      ['hit', pick(11, 14)],
      ['comebackGuard', 8],
    ],
    PE07: [['roll', pick(4, 6), 3]],
    PE08: [['finish', 4, pick(7, 8)]],
  }
}

function describe([op, a, b, c]: Op) {
  switch (op) {
    case 'hit':
      return b ? `무료 피해 ${a}. 지불하면 ${a} + ${b} = ${a + b}.` : `피해 ${a}.`
    case 'block':
      return `방어 ${a} 획득.`
    case 'opening':
      return `명중 후 빈틈 ${a}. ${a === 2 ? '다음 학생 턴까지' : '이번 턴'} 대상에게 직접 공격 피해 +50%. 타격마다 소수점 이하는 버린다. 기간은 더 긴 쪽을 유지한다. 지지대에는 붙지 않는다.`
    case 'draw':
      return `${a}장 뽑기. 손패 최대 9장.`
    case 'amplify':
      return `직접 얻고 아직 증폭하지 않은 방어가 1 이상일 때 그만큼${a ? ' + ' + a : ''} 더 얻는다. 추가된 방어는 다시 증폭할 수 없다.`
    case 'release':
      return `남은 방어가 1 이상이면 전부 소모한다. 피해 = 소모량${a ? ' + ' + a : ''}.`
    case 'dodge':
      return `이번 적 단계의 양수 타격 ${a}회 회피. 방어를 소모하지 않는다.`
    case 'guardIfAttack':
      return `지목할 때 공격 예고가 있으면 방어 ${a}. 조건부 복제도 포함한다.`
    case 'convert':
      return `학생을 택하면 유지한다. 적을 택하면 방어 ${a}를 써서 피해 ${b}. 전환할 때만 직접 공격이다.`
    case 'counter':
      return `첫 양수 타격을 방어로 전부 막으면 피해 ${a}로 반격한다. 회피하거나 일부만 막아도 기회를 잃는다. 중첩 불가.`
    case 'reserve':
      return `모든 적 행동 뒤 남은 방어를 최대 ${a}까지 써서 같은 양의 고정 피해를 준다. 표적이 쓰러지면 취소한다. 중첩 불가.`
    case 'pay':
      if (b)
        return `체력 ${a} 지불. 지불 직전 열이 0이면 열 +${b}, 그 외에는 열 +1. 열 상한 3. 체력이 1 이상 남아야 한다.`
      return `체력 ${a} 지불 시 열 +1. 체력이 1 이상 남아야 한다.`
    case 'heated':
      return `피해 ${a}. 사용 직전 열 ${c} 이상이면 ${a} + ${b} = ${a + b}. 열 소모 없음.`
    case 'eruption':
      return `열 전부 소모. 적마다 피해 ${a} + 소모한 열 × ${b}.`
    case 'cool':
      return `방어 ${a}. 열 1을 쓰면 ${b} 추가.`
    case 'report':
      return `이번 턴 다음 체력 지불에 성공하면 다음 턴 시작에 방어를 지불량 + ${a}만큼 얻는다. 턴당 한 번. 증폭 불가.`
    case 'chill':
      return `열 ${a} 소모. 열이 부족하면 쓸 수 없다.`
    case 'parts':
      return `부품 +${a}. 최대 4개.`
    case 'launch':
      return `부품 0~${c}개를 쓴다. 피해 ${a} + 부품 수 × ${b}.`
    case 'arch':
      return `방어 ${a}. 부품 1개를 쓰면 ${b} 추가.`
    case 'process':
      return `저장하거나 부품 1개를 써서 손의 기본기 한 장을 가공한다. 다음 한 번만 피해 또는 방어 +${a}. 버려도 유지되며 중첩되지 않는다.`
    case 'discard':
      return `손의 다른 카드 ${a}장을 버린다.`
    case 'chair':
      return `부품 ${b}개 소모. 이번과 다음 적 단계 첫 양수 타격 전에 방어 ${a}. 회피보다 먼저 발동한다. 증폭 불가. 공격이 없어도 수명은 줄어든다.`
    case 'launcher':
      return `부품 ${b}개 소모. 이번 적 단계에 처음 방어로 전부 막은 양수 타격에 피해 ${a}로 반격한다. 회피와 부분 방어는 건너뛴다.`
    case 'drawOnce':
      return `매 턴 첫 셔틀런만 ${a}장 뽑기.`
    case 'prime':
      return `이번 턴 다음 직접 공격 한 장의 모든 타격 ${a}배. 중첩 불가.`
    case 'spike':
      return `피해 ${a}. 역전 중에는 ${b}배.`
    case 'land':
      return `기세 전부 소모. 피해 (${a} + 기세 × ${b})를 ${c}번. 기세를 새로 얻지 않는다.`
    case 'sprint':
      return `이번 턴 첫 직접 공격이면 기세를 ${a} 더 얻는다. 최대 3.`
    case 'comebackGuard':
      return `역전 중에는 방어 ${a} 추가.`
    case 'roll':
      return `기세 전부 소모. 방어 ${a} + 기세 × ${b}.`
    case 'finish':
      return `기세 전부 소모. 피해 ${a} + 기세 × ${b}. 이번 턴 더 공격할 수 없다. 방어와 보조는 가능하다.`
    default:
      throw new Error('등반 효과 누락 ' + op)
  }
}

export const upgradeDescription: Record<string, string> = {}
type ModeCards = Record<string, Partial<Record<Mode, Card>>>
export const variants: [ModeCards, ModeCards] = [{}, {}]
function register(level: 0 | 1) {
  const values = operations(!!level)
  const cards: Record<string, Card> = {}
  for (const row of guide) {
    const { id, name, cost } = row
    const kind = kinds[row.kindKo],
      target = targets[row.targetKo],
      ops = values[id]
    if (!name || !kind || !target || !ops || cards[id] || !row.upgradeKo || !Number.isInteger(cost))
      throw new Error('등반 카드 정의 오류 ' + id)
    upgradeDescription[id] = row.upgradeKo
    let text = ops.map(describe).join(' ')
    if (id === 'TE06' || id === 'TE08')
      text += ' 사용 시 소멸. 같은 장치 중첩 불가. 부품이 부족하면 실물마다 전투 중 한 번 보류할 수 있다.'
    if (id === 'PE03' || id === 'PE06')
      text += ' 역전은 체력 절반 이하 또는 직전 적 단계 체력 손실 8 이상일 때 적용한다.'
    const card: Card = { id, name, cost, kind, target, ops, text }
    cards[id] = card
    if (id === 'EN06')
      variants[level][id] = {
        keep: { ...card, kind: 'BLOCK', target: 'self', ops: [ops[0]] },
        convert: { ...card, kind: 'ATTACK', target: 'one' },
      }
    if (id === 'TE05')
      variants[level][id] = {
        store: { ...card, target: 'self', ops: [ops[0]] },
        process: { ...card, target: 'card' },
      }
    if (id === 'SC05')
      variants[level][id] = {
        free: { ...card, ops: [['hit', ops[1][1]]] },
        paid: card,
      }
  }
  if (Object.keys(cards).length !== 35) throw new Error('등반 카드 수 오류')
  return cards
}
export const cardsB = register(0)
export const upgradesB = register(1)

// Only the first payment of this card at zero heat changes in C. The two
// upgrade levels retain the previous cost, payment and damage operations.
export const reactionC = [cardsB.SC04, upgradesB.SC04].map((card) => {
  const ops: Op[] = [['pay', card.ops[0][1], 2], card.ops[1]]
  return { ...card, ops, text: ops.map(describe).join(' ') }
})
