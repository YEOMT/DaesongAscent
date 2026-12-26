import { effectiveCard, isCourseRuleset, primeFactor, runRulesetC } from '../content'
import { battleCard, playOptions, validate } from './command'
import { paymentHeat, powerOf, rawPower } from './power'
import type { CombatState, Mode } from './types'

/** A process target can be eligible even if not playable with the energy
 * left this turn. Use the current public attack bonuses without spending any. */
export function processPreview(s: CombatState, glueUid: string, targetUid: string, target?: string) {
  if (s.cards[glueUid]?.id !== 'TE05') return
  const play = playOptions(s, glueUid).find((c) => c.mode === 'process' && c.targetUid === targetUid)
  if (!play || validate(s, play)) return
  const [[, gain], [, bonus]] = battleCard(s, glueUid).ops
  const [op] = battleCard(s, targetUid).ops
  const p = s.student
  const parts = Math.min(4, p.parts + gain) - 1
  if (op[0] === 'block') return { damage: 0, block: op[1] + bonus, parts, bonus }
  const next = { ...s, cards: { ...s.cards, [targetUid]: { ...s.cards[targetUid], processed: bonus } } }
  const { damage } = choiceInfo(next, targetUid, undefined, undefined, target)
  return { damage, block: 0, parts, bonus }
}

/** Read the cost and result of one mode or resource chip. An unresolved
 * enemy choice with several live targets shows unmarked power. */
export function choiceInfo(s: CombatState, uid: string, spend?: number, mode?: Mode, target?: string) {
  const card = battleCard(s, uid, mode)
  const p = s.student
  const candidate = playOptions(s, uid).find(
    (c) => c.spend === spend && c.mode === mode && (!c.target || !target || c.target === target),
  )
  const legal = !!candidate && !validate(s, candidate)
  const living = s.enemies.filter((e) => e.hp)
  const enemy = target
    ? living.find((e) => e.instanceId === target)
    : living.length === 1
      ? living[0]
      : undefined
  const opening = enemy?.openingTurns && enemy.id !== 'stand' ? 1.5 : 1
  let damage = 0,
    block = 0,
    hpCost = 0,
    heatGain = 0,
    cost = ''
  for (const op of card.ops) {
    const [kind, a] = op
    if (kind === 'pay') {
      hpCost = a
      heatGain = legal ? paymentHeat(op, p.heat) : 0
      cost = '체력 −' + a
    } else if (kind === 'cool' || kind === 'arch') {
      cost = (kind === 'cool' ? '열 ' : '부품 ') + (spend ?? 0)
      const terms = powerOf(op, p, spend ?? 0)
      block = terms.base + terms.bonus
    } else if (kind === 'block') {
      block = a
    } else if (kind === 'launch' || kind === 'hit' || kind === 'convert') {
      if (kind === 'launch') cost = '부품 ' + (spend ?? 0)
      if (kind === 'convert') cost = '방어 −' + a
      const terms = powerOf(op, p, spend ?? 0)
      damage = rawPower(
        terms.base,
        terms.bonus,
        terms.condition,
        p.primed ? primeFactor : 1,
        opening,
        s.cards[uid].processed,
      )
    }
  }
  const effect = damage ? damage + ' 피해' : '방어 ' + block
  const label = [cost, effect, heatGain ? '열 +' + heatGain : ''].filter(Boolean).join(' · ')
  return { legal, cost, effect, label, damage, block, heatGain, hpCost }
}

// The proposal and the deck use the same numeric operations as the hand.
// B and C deliberately differ on only the cold-start payment of SC04.
export function offerSummary(id: string, upgrade: 0 | 1 = 0, ruleset: string = runRulesetC) {
  const card = effectiveCard(id, upgrade, undefined, ruleset)
  // The lab and A have different operations for the same names. In particular,
  // their pencil case disrupts a hit, and their arch never consumes parts.
  if (!isCourseRuleset(ruleset)) return card.text
  const [one, two, three] = card.ops
  const [, a, b, c] = one
  const [, x, y] = two ?? []
  switch (id) {
    case 'BA01':
      return a + ' 피해'
    case 'BA02':
      return '방어 ' + a
    case 'BA03':
      return a + ' 피해 · ' + (x === 2 ? '다음 턴까지' : '이번 턴') + ' 빈틈'
    case 'EN01':
      return a + ' 피해 · ' + x + '장 뽑기'
    case 'EN02':
      return '직접 얻고 남은 방어만큼 더 방어' + (a ? ' +' + a : '')
    case 'EN03':
      return '남은 방어를 모두 써서 그만큼' + (a ? ' +' + a : '') + ' 피해'
    case 'EN04':
      return '방어 ' + a + ' · 한 타 회피'
    case 'EN05':
      return a + ' 피해 · 적이 공격하면 방어 ' + x
    case 'EN06':
      return '방어 ' + a + ' 유지 또는 ' + x + '를 써서 ' + y + ' 피해'
    case 'EN07':
      return '첫 타를 완전히 막으면 ' + a + ' 반격'
    case 'EN08':
      return '방어 ' + a + ' · 적 행동 뒤 남은 방어로 최대 ' + x + ' 피해'
    case 'SC01':
      return '체력 −' + a + ' · 열 +1 · ' + x + ' 피해, 사용 전 열 1 이상이면 ' + (x + y)
    case 'SC02':
      return '모든 적에게 ' + a + ' 피해 · 열 전부 소모, 열당 +' + b
    case 'SC03':
      return '방어 ' + a + ' · 열 1을 쓰면 방어 ' + (a + b)
    case 'SC04':
      return '체력 −' + a + ' · ' + x + ' 피해 · 열 +1' + (b ? ' (열 0이면 +' + b + ')' : '')
    case 'SC05':
      return x + ' 피해 또는 체력 −' + a + ' · ' + (x + y) + ' 피해 · 열 +1'
    case 'SC06':
      return a + '장 뽑기 · 다음 체력 지불량 +' + x + '만큼 다음 턴 방어'
    case 'SC07':
      return '열 −' + a + ' · ' + x + '장 뽑기' + (three ? ' · 방어 ' + three[1] : '')
    case 'SC08':
      return a + ' 피해 · 열 ' + c + ' 이상이면 ' + (a + b) + ' 피해'
    case 'TE01':
      return '방어 ' + a + ' · 부품 +' + x
    case 'TE02':
      return a + ' 피해 · 부품 ' + c + '개까지 개당 +' + b
    case 'TE03':
      return '방어 ' + a + ' · 부품 1개를 쓰면 방어 ' + (a + b)
    case 'TE04':
      return a + ' 피해 · 부품 +' + x
    case 'TE05':
      return '부품 +' + a + ' · 1개를 쓰면 기본기 한 번 +' + x
    case 'TE06':
      return '부품 −' + b + ' · 두 턴 동안 첫 타 전 방어 ' + a + ' · 소멸'
    case 'TE07':
      return '다른 한 장 버리기 · 부품 +' + x + (three ? ' · 방어 ' + three[1] : '')
    case 'TE08':
      return '부품 −' + b + ' · 첫 완전 방어 시 ' + a + ' 반격 · 소멸'
    case 'PE01':
      return a + ' 피해 · 턴마다 첫 사용 시 ' + x + '장 뽑기'
    case 'PE02':
      return '이번 턴 다음 공격 ' + a + '배' + (x ? ' · ' + x + '장 뽑기' : '')
    case 'PE03':
      return a + ' 피해 · 역전 중 ' + a * b + ' 피해'
    case 'PE04':
      return a + '×' + c + ' 피해 · 기세 전부 소모, 한 타에 기세당 +' + b
    case 'PE05':
      return a + ' 피해 · 첫 공격이면 기세 ' + x + ' 추가'
    case 'PE06':
      return a + ' 피해 · 역전 중 방어 ' + x
    case 'PE07':
      return '방어 ' + a + ' · 기세 전부 소모, 기세당 +' + b
    case 'PE08':
      return a + ' 피해 · 기세 전부 소모, 기세당 +' + b + ' · 공격 종료'
    default:
      throw new RangeError('제안 카드 누락 ' + id)
  }
}
