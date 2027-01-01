import { fusionPreview093 } from './fusionPreview093'
import { action07, type Action07 } from './dawn07'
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
  const living = s.enemies.filter((e) => e.hp)
  const chosen = living.find((e) => e.instanceId === target) ?? (living.length === 1 ? living[0] : undefined)
  const dawn = card.ops[0][0] === 'dawn'
  const action: Action07 = dawn ? action07(s, card, chosen) : action06(s, card, base)
  const options = playOptions(s, uid)
  const locked = options.length
    ? options.map((c) => validate(s, c)).reduce((a, b) => a && b)
    : ('TARGET' as const)
  const reason =
    locked === 'ENERGY'
      ? '정신력 ' + card.cost + ' 필요'
      : locked === 'CONDITION'
        ? dawn
          ? ['HO06', 'SO07'].includes(card.id) && s.hand.length < 2
            ? '버릴 다른 카드 필요'
            : '이번 턴 사용함'
          : '이번 턴 공격 종료'
        : locked
          ? card.id === 'HI05'
            ? '독이 있는 적 필요'
            : '대상 필요'
          : ''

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
  const projected = fusionPreview093(s, uid, target)
  const hits = projected && action.hits ? projected.hits : damage(action.hits, false),
    all = projected && action.all ? projected.hits : damage(action.all, true)
  const others =
    s.lesson09?.v094 && !action.others
      ? 0
      : (projected?.others ??
        (action.others && living.length > 1 ? rawPower(action.others, attackBonus(s), 1, prime, 1) : 0))
  const block = projected?.block ?? action.block ?? 0,
    draw = action.draw ?? 0
  const details: string[] = []
  if (dawn) {
    const d = s.dawn!
    if (action.individual) {
      const x = action.individual.map(({ target, hit }) => {
        const e = living.find((y) => y.instanceId === target)!
        return hit
          ? rawPower(hit, attackBonus(s) + firstTarget(s, e, true), 1, prime, e.openingTurns ? 1.5 : 1)
          : 0
      })
      if (x.length === 1 && x[0]) all.push(x[0])
      else details.push('적별 피해 ' + x.join(' / '))
    }
    if (action.poison)
      details.push(
        (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4' ? '쇠퇴 +' : '독 +') + action.poison,
      )
    if (action.spend) details.push('독 −' + action.spend)
    if (action.poisonOthers) details.push('다른 적 독 +' + action.poisonOthers)
    if (action.killPoison) details.push('처치 시 다른 적 독 +' + action.killPoison)
    if (action.store) details.push('남은 정신력 1 보관')
    if (action.fill)
      details.push(
        s.lesson09?.v094
          ? '정신력 ' + action.fill + ' 보관'
          : '도시락 +' + Math.min(2 - d.lunch, action.fill),
      )
    if (s.lesson09?.v094 && action.stop) details.push('멈추면 다음 턴 방어 6')
    if (action.lunch) details.push('도시락 −' + action.lunch)
    if (action.reserveLunch) details.push('다음 턴 도시락 +' + action.reserveLunch)
    if (action.refund) details.push('정신력 +1')
    if (action.trust) details.push('신뢰 −' + action.trust)
    if (action.reward) details.push('신뢰 +' + Math.min(3 - d.trust, action.reward))
    if (action.promise && !d.promise) details.push('약속 선언')
    if (action.reduce) details.push('첫 타 −' + action.reduce)
    if (action.counterHit || action.counterGuard)
      details.push('완전 방어 시 반격 ' + (action.counterHit ?? action.counterGuard))
    if (action.trade) details.push('교역권 −' + action.trade)
    if (action.issue) details.push('교역권 +' + Math.min(2 - d.trade + (action.trade ?? 0), action.issue))
    if (action.destroy) details.push('적 방어 −' + action.destroy)
    if (action.burn) details.push('화상 ' + action.burn + ' × 2턴')
    if (action.opening) details.push('빈틈 +1')
    if (action.openingOthers) details.push('다른 적 빈틈 +1')
    if (action.discount) details.push('다음 비용 −' + action.discount)
    if (action.nextDraw) details.push('다음 턴 뽑기 +' + action.nextDraw)
    if (action.stop) details.push('멈추면 정신력 +1')
    if (action.market) details.push('전환 시 뽑기 1 · 방어 ' + action.market)
    if (action.select)
      details.push(
        action.select === 'SO08'
          ? '다른 과목 비용 −2'
          : action.select === 'HO19'
            ? '최대 2장 교환'
            : action.select === 'HO20'
              ? '최대 3장 교환'
              : '한 장 버리기',
      )
  }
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
  if (action.spendMomentum) details.push('기세 −' + action.spendMomentum)
  if (action.nextStrike093) details.push('다음 직접 공격 +' + action.nextStrike093)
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
      action.lunch ||
      action.spend ||
      action.trust ||
      action.trade ||
      action.poisonOthers ||
      action.heat ||
      action.parts ||
      action.preserve ||
      action.nextColor ||
      action.erase ||
      action.fullCounter ||
      action.nextStrike093 ||
      action.momentum ||
      action.spendMomentum ||
      action.dodge ||
      action.addParts ||
      card.cost < base
    )
  return { action, hits, all, others, block, draw, active, detail: details.join(' · '), reason, locked }
}
export function courseFace06(s: CombatState, uid: string, target?: string) {
  const card = battleCard(s, uid)
  const result074 = face06(s, uid, target)
  const { hits, all, block, draw, active, detail, reason, locked } = result074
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
    result074,
    effects,
    active,
    locked,
    summary: effects.map((e) => e.caption).join(' · ') || detail,
    context: reason || detail,
    formula: card.text,
    upgradeText: upgradeDescription[card.id] ?? '',
  }
}
