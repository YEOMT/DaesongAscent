import { upgradeDescription, type Card } from '../content'
import { attackBonus } from '../content/advanced'
import type { CombatState, Enemy, ErrorCode } from './types'
import type { FaceEffect } from './face'
import { battleCard, canHold } from './command'
import { paymentHeat, rawPower } from './power'
import { firstTarget, subjectStep } from './subject-step'
import { amounts } from './intent'

type Icon = FaceEffect['icon']
type Tone = NonNullable<FaceEffect['tone']>

// Values and conditions are the exact same pre-card decisions as Resolution.
// The icon stays compact; caption is a complete accessible effect token.
export function subjectFace(
  s: CombatState,
  uid: string,
  card: Card,
  locked: ErrorCode | undefined,
  chosen?: Enemy,
  target?: string,
  waive?: boolean,
) {
  const { id } = card
  const p = s.student,
    a = s.advanced!
  const effects: FaceEffect[] = []
  const formulas: string[] = []
  let active = false
  let firstDamage = 0
  let context = ''
  const opening = chosen?.openingTurns && chosen.id !== 'stand' ? 1.5 : 1
  const first = firstTarget(s, chosen, card.target === 'all')
  function icon(icon: Icon, value: string | number, tone: Tone, caption: string, spent?: number) {
    effects.push({ icon, value: String(value), tone, caption, ...(spent ? { spent } : {}) })
  }
  function guard(n: number) {
    icon('guard', n, 'guard', '방어 ' + n)
    effects.at(-1)!.block074 = n
  }
  function draw(n: number) {
    icon('draw', '+' + n, 'flow', n + '장 뽑기')
  }
  function dodge(n: number) {
    icon('dodge', n, 'guard', n + '회 회피')
  }
  function spend(resource: 'heat' | 'parts' | 'dodge' | 'momentum' | 'block', n: number) {
    const name = { heat: '열', parts: '부품', momentum: '기세', dodge: '회피', block: '방어' }[resource]
    icon(
      resource === 'block' ? 'guard' : resource,
      '−' + n,
      resource === 'block' || resource === 'dodge' ? 'guard' : 'resource',
      name + ' ' + n + (resource === 'dodge' ? '회' : '') + ' 사용',
      n,
    )
  }
  function hit(base: number, bonus = 0, count = 1) {
    const extra = attackBonus(s) + bonus
    const hits = Array.from({ length: count }, (_, i) =>
      rawPower(base, extra + (i ? 0 : first), 1, p.primed ? 2 : 1, opening),
    )
    const value = amounts(hits)
    firstDamage = hits[0]
    icon(
      card.target === 'all' ? 'eruption' : 'blade',
      value,
      'hit',
      (card.target === 'all' ? '모두에게 ' : '') + value + ' 피해',
    )
    effects.at(-1)!.hits074 = hits
    const factors = [p.primed ? '펌핑 ×2' : '', opening > 1 ? '빈틈 ×1.5' : ''].filter(Boolean)
    const terms = [
      String(base),
      extra ? '가산 +' + extra : '',
      first ? '첫 타 +' + first : '',
      ...factors,
    ].filter(Boolean)
    formulas.push(terms.join(' · ') + ' → ' + value + ' 피해')
  }
  for (const op of card.ops) {
    const [kind, n, b, c] = op
    const step = subjectStep(op, s, chosen)
    if (step) {
      if (step.active) active = true
      if (step.hit) hit(step.hit, step.bonus, step.count)
      if (step.block) guard(step.block)
      if (step.draw) draw(step.draw)
      if (step.dodge) dodge(step.dodge)
      if (step.opening && chosen?.id !== 'stand')
        icon('opening', step.opening, 'debuff', '빈틈 ' + step.opening)
      if (step.spend && step.cost) spend(step.spend, step.cost)
      continue
    }
    switch (kind) {
      case 'hit':
        hit(n)
        break
      case 'block':
        guard(n)
        break
      case 'draw':
        draw(n)
        break
      case 'dodge':
        dodge(n)
        break
      case 'parts':
        if (p.parts < 4) {
          const gain = Math.min(n, 4 - p.parts)
          icon('parts', '+' + gain, 'resource', '부품 +' + gain)
        } else context = '부품이 가득 찼다.'
        break
      case 'pay': {
        if (waive || (a.valve && p.hp <= n)) {
          context = '안전 밸브로 체력 지불 면제 · 열 획득 없음'
          break
        }
        icon('hp_cost', '−' + n, 'pay', '체력 ' + n + ' 지불', n)
        const heat = paymentHeat(op, p.heat)
        if (heat) icon('heat', '+' + heat, 'resource', '열 +' + heat)
        if (a.valve) context = '면제 또는 지불 후 다음 턴 방어 +' + a.valve
        break
      }
      case 'chill':
        spend('heat', n)
        break
      case 'thorns':
        icon('counter', n, 'hit', '막은 타마다 반격 ' + n + ' 피해')
        break
      case 'counterFull':
        icon('counter', n, 'hit', '처음 전부 막으면 반격 ' + n + ' 피해')
        break
      case 'dodgeCounter':
        icon('counter', n, 'hit', '회피 시 최대 두 번 반격 ' + n + ' 피해')
        break
      case 'boostCounter':
        icon('counter', '+' + n, 'hit', '이번 적 턴 첫 반격 +' + n)
        break
      case 'nextBlock':
        icon('reserve_guard', '+' + n, 'guard', '다음 턴 방어 +' + n)
        break
      case 'fullDraw':
        icon('draw', '+' + n, 'flow', '전부 막으면 다음 턴 ' + n + '장 추가 뽑기')
        break
      case 'scrap': {
        icon('discard', 1, 'flow', '다른 한 장 버리기')
        if (target && s.hand.includes(target) && target !== uid) {
          const react = battleCard(s, target).ops.find(([op]) => op === 'onScrapAll' || op === 'onScrapBlock')
          if (react) {
            active = true
            context =
              react[0] === 'onScrapAll' ? '버리면 모두에게 ' + react[1] + ' 피해' : '버리면 방어 ' + react[1]
          }
        }
        break
      }
      case 'onScrapAll':
        context = '직접 버리면 모두에게 ' + n + ' 피해'
        break
      case 'onScrapBlock':
        context = '직접 버리면 방어 ' + n
        break
      case 'massMod':
      case 'freeMod':
        icon(
          'process',
          '+' + n,
          'resource',
          (kind === 'massMod' ? '기본기 모두' : '기본기 한 장') + ' 가공 +' + n,
        )
        break
      case 'machine':
        icon('machine', c, 'hit', b + '턴 동안 턴 끝에 모두에게 ' + c + ' 피해')
        spend('parts', n)
        break
      case 'burn':
        if (chosen?.id !== 'stand') {
          const amount = Math.max(chosen?.burn?.amount ?? 0, n)
          icon('burn', amount, 'dot', '화상 ' + amount + ' · 2회')
        } else context = '지지대에는 화상을 남기지 않는다.'
        break
      case 'cashBurn':
        if (chosen?.burn) {
          const due = chosen.burn.amount * chosen.burn.turns
          if (firstDamage < chosen.hp + chosen.block) {
            active = true
            icon('burn', due, 'dot', '남은 화상 ' + due + ' 피해')
          }
        }
        break
      case 'gainMomentum': {
        const gain = Math.min(n, 3 - p.momentum)
        if (gain) icon('momentum', '+' + gain, 'resource', '기세 +' + gain)
        else context = '기세가 가득 찼다.'
        break
      }
      case 'forceComeback':
        icon('comeback', '이번 턴', 'resource', '이번 턴 역전')
        break
    }
  }
  switch (id) {
    case 'EN11':
      context = p.dodge ? '공격에 회피 한 번을 쓴다. 실제로 피한 횟수에는 포함하지 않는다.' : '남은 회피 없음'
      break
    case 'EN12':
      context = '현재 방어를 유지한다.'
      break
    case 'SC09':
    case 'SC15':
      context = '열을 쓰지 않는다.'
      break
    case 'SC14':
      context = active ? '화상은 유지한다.' : '화상 중인 적에게 더 강하다.'
      break
    case 'TE10':
      context = active ? '이번 턴 가공한 기본기를 냈다.' : '가공한 기본기를 먼저 낸다.'
      break
    case 'TE18':
      context = active ? '작동 중인 장치가 있다.' : '작동 중인 장치 없음'
      break
    case 'TE20':
      context = '이번 턴 직접 버리기 ' + (a.scraps ?? 0) + '회'
      break
    case 'PE11':
    case 'PE13':
      context = active ? '직전에 공격 카드를 냈다.' : '공격 카드 다음에 쓴다.'
      break
    case 'PE14':
    case 'PE20':
      context = active ? '직전에 방어 카드를 냈다.' : '방어 카드 다음에 쓴다.'
      break
  }
  if (locked === 'ENERGY') context = '정신력 ' + card.cost + ' 필요'
  if (locked === 'HP_COST') context = '체력 ' + (card.ops[0][1] + 1) + ' 이상 필요'
  if (locked === 'TARGET') context = id === 'TE11' ? '버릴 카드 없음' : '가공할 기본기 없음'
  if (locked === 'CONDITION') {
    if (id === 'TE12')
      context = a.machine
        ? '이미 설치됨'
        : '부품 ' + (card.ops[0][1] - p.parts) + '개 부족' + (canHold(s, uid) ? ' · 보류 가능' : '')
    else if (id === 'EN18') context = '방어 필요'
    else if (id === 'SC16') context = '열 필요'
    else if (p.attackLocked) context = '이번 턴 공격 종료'
  }
  const summary = effects.map((x) => x.caption).join(' · ')
  return {
    card,
    effects,
    summary,
    context,
    formula: formulas.join(' · ') || summary,
    locked,
    active: active && !locked,
    upgradeText: upgradeDescription[id],
  }
}
