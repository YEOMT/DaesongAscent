import { battleCard, playOptions, validate } from './command'
import { action06, cost06, settlement06 } from './festival06'
import { firstTarget } from './subject-step'
import { rawPower } from './power'
import { amounts } from './intent'
import { attackBonus } from '../content/advanced'
import { upgradeDescription } from '../content'
import type { CombatState } from './types'
import type { FaceEffect } from './face'

export function face06(s: CombatState, uid: string, target?: string) {
  const card = battleCard(s, uid)
  const { base } = cost06(s, uid)
  const action = action06(s, card, base)
  const options = playOptions(s, uid)
  const locked = options.length
    ? options.map((c) => validate(s, c)).reduce((a, b) => a && b)
    : ('TARGET' as const)
  const reason =
    locked === 'ENERGY'
      ? '정신력 ' + card.cost + ' 필요'
      : locked === 'CONDITION'
        ? '이번 턴 공격 종료'
        : locked
          ? '대상 필요'
          : ''
  const living = s.enemies.filter((e) => e.hp)
  const chosen = living.find((e) => e.instanceId === target) ?? (living.length === 1 ? living[0] : undefined)
  const opening = chosen?.openingTurns && chosen.id !== 'stand' ? 1.5 : 1
  const prime = s.student.primed && card.kind === 'ATTACK' ? 2 : 1
  const damage = (numbers: number[] | undefined, area: boolean) => {
    if (!numbers) return []
    const initial =
      card.kind === 'ATTACK'
        ? firstTarget(s, chosen, area)
        : area && living[0] !== chosen
          ? 0
          : s.runConfig?.relics?.includes('R22') && !s.advanced?.usedRelics.includes('R22')
            ? 4
            : 0
    return numbers.map((value, i) => rawPower(value, attackBonus(s) + (i ? 0 : initial), 1, prime, opening))
  }
  const hits = damage(action.hits, false),
    all = damage(action.all, true)
  const others = action.others && living.length > 1 ? rawPower(action.others, attackBonus(s), 1, prime, 1) : 0
  const block = action.block ?? 0,
    draw = action.draw ?? 0
  const details: string[] = []
  if (settlement06(card.id))
    details.push(
      '수열 ' +
        s.festival!.length +
        '칸 결산' +
        (card.id === 'MA_MU' && action.active ? ' · 끝 숫자 유지' : ''),
    )
  if (action.ticket)
    details.push(
      action.ticket === 'MA03'
        ? '다음 비용 2 카드 −1'
        : action.ticket === 'MA17'
          ? '다음 비용 2 이상 −1'
          : '다음 비용 3 이상 −2',
    )
  if (action.choice === 'MA09') details.push('한 장 비용 −1')
  if (action.choice === 'MA16') details.push('한 장 버리기')
  if (action.choice === 'AR07') details.push('밑색 선택')
  if (action.discountCount) details.push('고비용 두 장 −1')
  if (action.delay) details.push('다음 턴 방어 +' + action.delay)
  if (action.heat) details.push('열 −' + action.heat)
  if (action.parts) details.push('부품 −' + action.parts)
  if (action.addParts) details.push('부품 +' + action.addParts)
  if (action.spendMomentum) details.push('기세 −1')
  if (action.momentum) details.push('기세 +' + action.momentum)
  if (action.dodge) details.push('회피 +' + action.dodge)
  if (action.preserve) details.push('다음 ' + action.preserve + '장까지 밑색 유지')
  if (action.nextColor) details.push('다음 턴 밑색 유지')
  if (action.fullCounter) details.push('첫 완전 방어 시 ' + action.fullCounter + ' 반격')
  if (action.erase) details.push('원고 지우기')
  if (others) details.push('다른 적에게 ' + others + ' 피해')
  if (action.write && s.runConfig?.enrolled?.includes('KO') && !s.advanced?.manuscript?.saved)
    details.push((action.write.kind === 'BLOCK' ? '방어 ' : '공격 ') + action.write.value + ' 원고')
  const active =
    !locked &&
    !!(
      action.active ||
      action.heat ||
      action.parts ||
      action.preserve ||
      action.nextColor ||
      action.erase ||
      action.fullCounter ||
      action.momentum ||
      action.spendMomentum ||
      action.dodge ||
      action.addParts ||
      card.cost < base
    )
  return { hits, all, others, block, draw, active, detail: details.join(' · '), reason, locked }
}
export function courseFace06(s: CombatState, uid: string, target?: string) {
  const card = battleCard(s, uid)
  const { hits, all, block, draw, active, detail, reason, locked } = face06(s, uid, target)
  const effects: FaceEffect[] = []
  if (hits.length)
    effects.push({ icon: 'blade', tone: 'hit', value: amounts(hits), caption: amounts(hits) + ' 피해' })
  if (all.length)
    effects.push({
      icon: 'eruption',
      tone: 'hit',
      value: amounts(all),
      caption: '모두에게 ' + amounts(all) + ' 피해',
    })
  if (block) effects.push({ icon: 'guard', tone: 'guard', value: String(block), caption: '방어 ' + block })
  if (draw) effects.push({ icon: 'draw', tone: 'flow', value: String(draw), caption: draw + '장 뽑기' })
  return {
    card,
    effects,
    active,
    locked,
    summary: effects.map((e) => e.caption).join(' · ') || detail,
    context: reason || detail,
    formula: card.text,
    upgradeText: upgradeDescription[card.id] ?? '',
  }
}
