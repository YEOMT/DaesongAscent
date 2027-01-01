import { fusionPreview093 } from './fusionPreview093'
import { upgradeDescription, subjectCatalog, type Op } from '../content'
import { subjectFace } from './subject-face'
import { firstTarget } from './subject-step'
import { attackBonus, unspent, standBonus } from '../content/advanced'
import { battleCard, canHold, choices, playOptions, validate } from './command'
import type { FaceEffect } from './face'
import { threatens } from './intent'
import { comeback, powerOf, rawPower, paymentHeat } from './power'
import type { CombatState, ErrorCode, Mode } from './types'

// Sino-Korean readings of the last digit determine the object particle.
function amount(n: number) {
  return n + ([0, 1, 3, 6, 7, 8].includes(n % 10) ? '을' : '를')
}

// Read the same operations as Resolution. Do not advance draws or simulate an
// enemy phase to populate a card. A single enemy is an implicit aim target.
export function courseFace(
  s: CombatState,
  uid: string,
  spend?: number,
  target?: string,
  mode?: Mode,
  waive?: boolean,
) {
  const card = battleCard(s, uid)
  const { id, processed = 0 } = s.cards[uid]
  const p = s.student
  const living = s.enemies.filter((e) => e.hp)
  const chosen = living.find((e) => e.instanceId === target) ?? (living.length === 1 ? living[0] : undefined)
  const opening = chosen?.openingTurns && chosen.id !== 'stand' ? 1.5 : 1
  const multiplier = p.primed ? 2 : 1
  const options = playOptions(s, uid)
  let locked: ErrorCode | undefined = 'TARGET'
  for (const c of options) {
    locked = validate(s, c)
    if (!locked) break
  }
  if (subjectCatalog[id]?.legacy === false) return subjectFace(s, uid, card, locked, chosen, target, waive)
  const firstBonus = firstTarget(s, chosen, card.target === 'all')
  const effects: FaceEffect[] = []
  const formulas: string[] = []
  let summary: string,
    context = ''
  function icon(icon: FaceEffect['icon'], value: string | number = '', muted = false) {
    const e: FaceEffect = { icon, value: String(value), ...(muted ? { muted } : {}) }
    if (!muted && typeof value === 'number') {
      if (icon === 'guard') e.block074 = value
      if (icon === 'blade' || icon === 'release' || icon === 'eruption') e.hits074 = [value]
    }
    effects.push(e)
  }
  function damage(op: Op, n = 0, initial = true) {
    const { base, bonus: cardBonus, condition, count } = powerOf(op, p, n)
    const bonus = cardBonus + attackBonus(s) + (initial ? firstBonus : 0)
    const hinge = standBonus(s, id, chosen?.id)
    const result = rawPower(base, bonus, condition, multiplier, opening, processed) + hinge
    const parts = [base, ...(bonus ? [bonus] : []), ...(processed ? [processed] : [])]
    const factors = [condition, multiplier, opening].filter((x) => x !== 1)
    const expression = [parts.length > 1 ? '(' + parts.join(' + ') + ')' : base, ...factors].join(' × ')
    formulas.push(
      '피해 ' +
        (opening !== 1 ? '내림(' + expression + ')' : expression) +
        (hinge ? ' + ' + hinge : '') +
        (expression === String(result) ? '' : ' = ' + result) +
        (count > 1 ? ' · ' + count + '회' : ''),
    )
    return result
  }
  function block(a: number) {
    icon('guard', a)
    formulas.push('방어 +' + a)
    return a
  }
  function draw(a: number, muted = false) {
    icon('draw', '+' + a, muted)
    if (!muted) formulas.push('뽑기 +' + a)
  }
  function parts(a: number) {
    icon('parts', '+' + Math.min(4 - p.parts, a), p.parts === 4)
  }
  const [first, second, third] = card.ops
  const [, a, b, c] = first
  const [, x, y] = second ?? []
  const reversal = comeback(p)
  const reversalText = p.forcedComeback
    ? '작전 시간 · 이번 턴 역전'
    : (p.lastLoss ?? 0) >= 8
      ? '직전 적 단계에 체력을 ' + p.lastLoss + ' 잃어 역전.'
      : p.hp * 2 <= p.maxHp
        ? '체력이 절반 이하여서 역전.'
        : '체력 절반 이하 또는 직전 적 단계 손실 8 이상이면 역전.'
  const values = choices(s, uid)
  const max = values.at(-1) ?? 0
  switch (id) {
    case 'MED':
    case 'BURNT':
    case 'BLANK':
    case 'CRAMP':
      summary = card.text
      context = id === 'MED' || id === 'CRAMP' ? '임시 오염' : '지속 오염'
      icon('discard', a ? '소멸' : '불가', !a)
      break
    case 'TE_EN': {
      const used = Math.min(p.block + a, x)
      block(a)
      const hit = fusionPreview093(s, uid, target)?.hits[0] ?? damage(['hit', used])
      icon('blade', hit)
      summary = '방어 ' + a + ' 획득 · 방어 ' + used + ' 소모 · ' + hit + ' 피해'
      context = '남는 방어 ' + (p.block + a - used) + ' · 다음 턴 방어 +' + used
      break
    }
    case 'SC_PE': {
      const credit = Math.min(unspent(s), b)
      const low =
          fusionPreview093(s, uid, target, credit ? 'heal' : undefined)?.hits[0] ?? damage(['hit', a]),
        high = credit
          ? (fusionPreview093(s, uid, target, 'boost')?.hits[0] ?? damage(['hit', a, credit]))
          : low
      icon('blade', mode === 'boost' ? high : mode === 'heal' || !credit ? low : low + '~' + high)
      summary = credit ? low + ' 피해 후 체력 ' + credit + ' 회복 또는 ' + high + ' 피해' : low + ' 피해'
      context = '이번 턴에 다시 쓸 수 있는 지불액 ' + unspent(s)
      break
    }
    case 'TE_SC':
      block(a)
      icon('reserve_guard', '+' + x, !!s.advanced?.valve)
      summary = '방어 ' + a + ' · 이번 턴 다음 체력 비용 면제 또는 지불'
      context = s.advanced?.valve ? '이미 면제를 준비했다.' : '실제로 내면 다음 턴 방어 +' + x
      break
    case 'TE_PE':
      block(a)
      icon('counter', x, !!s.advanced?.spring)
      summary = '방어 ' + a + ' · 이번 적 단계 첫 완전 방어 시 최대 ' + x + ' 반격'
      context = '회피·부분 방어는 건너뛴다.'
      break
    case 'EN_PE': {
      const hit = fusionPreview093(s, uid, target, 'attack')?.hits[0] ?? damage(first)
      icon('blade', hit, mode === 'evade')
      icon('guard', '−' + x, mode === 'attack')
      summary = hit + ' 피해 또는 첫 타 최대 ' + x + ' 감소 · 다음 공격에 +' + y
      context = '피한 타격은 건너뛴다. 공격 강화는 다음 턴까지.'
      break
    }
    case 'BA01':
    case 'BA03':
    case 'EN01':
    case 'EN05':
    case 'PE01':
    case 'PE03':
    case 'PE05':
    case 'PE06':
    case 'TE04':
    case 'SC08': {
      const d = damage(first)
      icon('blade', d)
      summary = '피해 ' + amount(d) + ' 준다.'
      if (id === 'BA01')
        context =
          chosen?.id === 'stand'
            ? '지지대에는 빈틈이 생기지 않는다.'
            : opening === 1
              ? '빈틈이 있는 적에게는 ' + Math.floor(d * 1.5) + '.'
              : '빈틈으로 직접 공격 피해 +50%.'
      if (id === 'BA03') {
        icon('opening', x, chosen?.id === 'stand')
        summary = '피해 ' + amount(d) + (chosen?.id === 'stand' ? ' 준다.' : ' 주고 빈틈을 만든다.')
        context =
          chosen?.id === 'stand'
            ? '지지대에는 빈틈을 만들 수 없다.'
            : (x === 1 ? '이번 턴' : '다음 학생 턴까지') + ' 이 적에게 하는 직접 공격이 50% 강해진다.'
      }
      if (id === 'EN01' || id === 'PE01') {
        const used = id === 'PE01' && p.runDrawUsed
        draw(x, used)
        if (!used) summary = '피해 ' + amount(d) + ' 주고 한 장 뽑는다.'
        context =
          id === 'EN01'
            ? '손패는 9장까지.'
            : used
              ? '이번 턴에는 이미 셔틀런으로 뽑았다.'
              : '매 턴 첫 셔틀런만 한 장 뽑는다.'
      }
      if (id === 'EN05') {
        const active = chosen && threatens(s, chosen)
        icon('guard', x, !active)
        summary += ' 공격을 예고한 적이면 방어 ' + x + '도 얻는다.'
        context = chosen
          ? active
            ? '지금 방어도 얻는다.'
            : '이 대상에게서는 방어를 얻지 못한다.'
          : '지목할 때 공격 예고를 확인한다.'
      }
      if (id === 'TE04') {
        parts(x)
        summary += ' 부품 ' + x + '개를 얻는다.'
        context = p.parts === 4 ? '부품이 이미 가득 찼다.' : '부품은 최대 4개.'
      }
      if (id === 'SC08') {
        icon('heat', c, p.heat < c)
        context = '열 ' + c + ' 이상이면 피해 +' + b + '. 열은 쓰지 않는다.'
      }
      if (id === 'PE03' || id === 'PE06') {
        icon('comeback', id === 'PE03' ? '×' + b : '+' + x, !reversal)
        context = reversalText
        summary +=
          id === 'PE03'
            ? reversal
              ? ' 역전 배율을 적용했다.'
              : ' 역전 중에는 두 배다.'
            : ' 역전 중에는 방어 ' + x + '도 얻는다.'
      }
      if (id === 'PE05') {
        icon('momentum', '+' + Math.min(3 - p.momentum, p.attacks ? 1 : 1 + x), p.momentum >= 3)
        context = p.attacks
          ? '이미 직접 공격을 해서 추가 기세는 없다.'
          : '첫 직접 공격이면 기세를 ' + x + ' 더 얻는다.'
      }
      break
    }
    case 'BA02':
    case 'EN04':
    case 'EN08':
    case 'TE01': {
      summary = '방어 ' + amount(block(a + processed)) + ' 얻는다.'
      if (id === 'EN04') {
        icon('dodge', x)
        summary += ' 다음 한 타를 피한다.'
        context = '피한 타격에는 방어를 쓰지 않는다.'
      }
      if (id === 'EN08') {
        icon('reserve', x, !!p.reserve)
        summary += ' 적 행동 뒤 남은 방어로 공격한다.'
        context = p.reserve ? '이미 예약한 공격이 있다.' : '최대 ' + x + '을 쓴다. 표적이 쓰러지면 취소한다.'
      }
      if (id === 'TE01') {
        parts(x)
        summary += ' 부품 ' + x + '개를 얻는다.'
        context = p.parts === 4 ? '부품이 이미 가득 찼다.' : '부품은 최대 4개.'
      }
      break
    }
    case 'EN02': {
      const gain = p.amplifiable ? p.amplifiable + a : 0
      icon('amplify', '+' + gain, !gain)
      effects.at(-1)!.block074 = gain
      summary = '증폭하지 않은 직접 방어만큼' + (a ? ' + ' + a : '') + ' 방어를 더 얻는다.'
      context = gain
        ? '남은 방어 ' + p.block + ' 중 직접 쌓은 ' + p.amplifiable + '만 반영한다.'
        : '늘릴 방어 없음'
      formulas.push(gain ? '방어 ' + p.amplifiable + (a ? ' + ' + a + ' = ' + gain : '') : context)
      break
    }
    case 'EN03': {
      const d = p.block ? damage(first) : 0
      icon('release', d, !p.block)
      if (p.block) effects.at(-1)!.spent = p.block
      summary = p.block
        ? '방어 ' + amount(p.block) + ' 모두 써서 피해 ' + amount(d) + ' 준다.'
        : '방어를 전부 써서 쓴 만큼' + (a ? ' + ' + a : '') + ' 피해를 준다.'
      context = p.block ? '방출 뒤에는 방어가 남지 않는다.' : '방어 필요'
      break
    }
    case 'EN06': {
      block(a)
      const d = damage(second)
      icon('convert', '−' + x + '→' + d, target === 'student' || mode === 'keep' || !!p.attackLocked)
      Object.assign(effects.at(-1)!, { cost: x, damage: d })
      summary =
        '방어 ' + amount(a) + ' 얻는다. 적을 고르면 방어 ' + amount(x) + ' 써서 피해 ' + amount(d) + ' 준다.'
      context = p.attackLocked ? '이번 턴에는 유지로만 쓸 수 있다.' : '학생을 고르면 방어를 전부 남긴다.'
      break
    }
    case 'EN07':
      icon('counter', a, !!p.counter)
      summary = '첫 공격을 방어로 모두 막으면 피해 ' + amount(a) + ' 돌려준다.'
      context = p.counter ? '이미 준비했다.' : '첫 타를 피하거나 일부만 막으면 기회를 잃는다.'
      break
    case 'SC01':
    case 'EN_SC':
    case 'SC04':
    case 'SC05': {
      const optional = id === 'SC05'
      const fused = s.lesson09?.v094 && id === 'EN_SC'
      const free = optional ? damage(battleCard(s, uid, 'free').ops[0]) : 0
      const paid =
        optional && waive ? free : (fusionPreview093(s, uid, target, mode, waive)?.hits[0] ?? damage(second))
      const canPay = p.hp > a
      const heat = fused ? 0 : paymentHeat(first, p.heat)
      const gain = fused ? '' : heat ? '열 +' + heat : '열 상한 3'
      icon(
        'blade',
        optional && mode !== 'paid' ? (mode === 'free' || !canPay ? free : free + '~' + paid) : paid,
      )
      icon('hp_cost', '−' + a, !canPay || mode === 'free' || waive)
      if (b && id === 'SC04' && canPay && heat && !waive) icon('heat', '+' + heat)
      if (canPay && mode !== 'free' && !waive)
        formulas.push((optional ? '유료 선택 시 ' : '') + '체력 −' + a + (gain ? ' · ' + gain : ''))
      summary = optional
        ? '피해 ' + amount(free) + ' 준다. 체력 ' + amount(a) + ' 내면 ' + amount(paid) + ' 준다.'
        : '체력 ' + amount(a) + ' 내고 피해 ' + amount(paid) + ' 준다.'
      context = !canPay
        ? optional
          ? '체력이 부족해 무료만 가능하다.'
          : '체력이 ' + (a + 1) + ' 이상이어야 한다.'
        : id === 'SC01'
          ? '지불 전 열이 있으면 피해 +' + y + '. ' + gain
          : mode === 'free'
            ? '무료 사용 시 열은 그대로다.'
            : heat
              ? '체력 지불 시 ' + gain + '.'
              : '열이 가득 차서 더 오르지 않는다.'
      if (id === 'EN_SC' && canPay)
        context = '한 타 이상을 전부 방어로 막으면 체력 ' + a + ' 환급' + (gain ? ' · ' + gain : '')
      if (s.advanced?.valve && mode !== 'free') {
        context = waive
          ? '체력 지불 없음 · 열 획득 없음'
          : canPay
            ? '면제 또는 지불 후 다음 턴 방어 +' + s.advanced.valve
            : '체력 비용 면제 가능'
        if (waive) summary = paid + ' 피해 · 체력 지불 면제'
      }
      break
    }
    case 'SC02': {
      const d = damage(first)
      icon('eruption', d)
      icon('heat', '−' + p.heat, !p.heat)
      summary = '열을 모두 써서 모든 적을 공격한다.'
      context =
        '열 ' + p.heat + '에서 ' + d + ' 피해.' + (living.length > 1 ? ' 조준할 때 대상별로 보정한다.' : '')
      break
    }
    case 'SC03':
    case 'TE03':
    case 'TE02': {
      const cool = id === 'SC03',
        attack = id === 'TE02'
      function value(n: number) {
        if (attack) return damage(first, n)
        const { base, bonus } = powerOf(first, p, n)
        formulas.push('방어 ' + base + ' + ' + bonus + ' = ' + (base + bonus))
        return base + bonus
      }
      const display = spend !== undefined ? value(spend) : max ? value(0) + '~' + value(max) : value(0)
      icon(attack ? 'blade' : 'guard', display)
      icon(cool ? 'cool' : 'parts', spend ? '−' + spend : '', !max)
      summary =
        (attack ? '피해 ' : '방어 ') + display + '. ' + (cool ? '열' : '부품') + ' 1당 ' + b + ' 추가.'
      context = max ? '0~' + max + '개를 고른다.' : '지금은 소모 없이 쓸 수 있다.'
      break
    }
    case 'SC06':
      draw(a)
      icon('reserve_guard', '+' + x, !!(p.report || p.nextBlock))
      summary = '한 장 뽑고 이번 턴 다음 체력 지불을 기다린다.'
      context =
        p.nextBlock || p.report
          ? '이미 이번 턴에 사유서를 썼다.'
          : '다음 턴에 지불량보다 ' + x + ' 많은 방어를 얻는다.'
      break
    case 'SC07':
      icon('cool', '−' + a, p.heat < a)
      draw(x)
      summary = '열 ' + a + '을 써서 두 장 뽑는다.'
      if (third) summary += ' 방어 ' + block(third[1]) + ' 추가.'
      context = p.heat === 3 ? '과열을 막는다.' : '열 ' + a + ' 이상 필요.'
      break
    case 'TE05':
      parts(a)
      icon('process', '+' + x, mode === 'store')
      summary = '부품 ' + a + '개를 얻는다. 1개를 써서 손의 기본기 한 장을 가공할 수 있다.'
      context = '다음 한 번만 공격이나 방어가 ' + x + ' 오른다.'
      break
    case 'TE06':
    case 'TE08': {
      const chair = id === 'TE06'
      const active = chair ? p.chair : p.launcher
      icon('parts', '−' + b, p.parts < b)
      icon(chair ? 'device' : 'counter', a, !!active)
      summary =
        '부품 ' +
        b +
        '개로 ' +
        (chair
          ? '두 적 단계의 첫 타 전에 방어 ' + amount(a) + ' 얻는다.'
          : '이번에 처음 완전히 막은 타격에 피해 ' + amount(a) + ' 돌려준다.')
      context = active
        ? '같은 장치가 작동 중이다.'
        : p.parts < b
          ? '부품 ' +
            (b - p.parts) +
            '개 부족. ' +
            (canHold(s, uid)
              ? '한 번 보류할 수 있다.'
              : s.cards[uid].held
                ? '다음 손까지 보류 중.'
                : '보류 기회를 썼다.')
          : chair
            ? '소멸. 적이 쉬어도 한 단계가 지난다.'
            : '소멸. 회피와 부분 방어는 건너뛴다.'
      break
    }
    case 'TE07':
      icon('discard', a)
      parts(x)
      summary = '다른 손패 한 장을 버리고 부품 ' + x + '개를 얻는다.'
      if (third) summary += ' 방어 ' + block(third[1]) + ' 추가.'
      context = '분해한 카드는 버린 더미로 간다.'
      break
    case 'PE02':
      icon('prime', '×' + a, p.primed)
      summary = '이번 턴 다음 직접 공격 한 장을 ' + a + '배로 만든다.'
      if (second) {
        draw(x)
        summary += ' 한 장 뽑는다.'
      }
      context = p.primed ? '이미 펌핑 중이다.' : '여러 타격을 모두 강화한다.'
      break
    case 'PE04':
    case 'PE07':
    case 'PE08': {
      const mat = id === 'PE04',
        roll = id === 'PE07'
      const d = roll ? block(a + b * p.momentum) : damage(first)
      const secondHit = mat && firstBonus ? damage(first, 0, false) : d
      const hits = mat ? (firstBonus ? d + '+' + secondHit : d + '×' + c) : d
      if (!roll) {
        icon('blade', hits)
        if (mat) effects.at(-1)!.hits074 = [d, secondHit]
      }
      if (p.momentum || id !== 'PE08') icon('momentum', '−' + p.momentum, !p.momentum)
      if (id === 'PE08') icon('finish')
      summary =
        '기세 ' +
        amount(p.momentum) +
        ' 모두 써서 ' +
        (roll ? '방어 ' + amount(d) + ' 얻는다.' : hits + ' 피해를 준다.')
      context = mat
        ? '착지 뒤에도 공격할 수 있다.'
        : roll
          ? '기세가 없어도 방어 ' + amount(a) + ' 얻는다.'
          : '이번 턴 더 공격할 수 없다. 방어와 보조는 가능하다.'
      break
    }
    default:
      throw new RangeError('등반 손패 문안 누락 ' + id)
  }
  if (processed) formulas.push('가공 +' + processed + ' 포함 · 다음 한 번만 적용')
  if (opening > 1 && (card.kind === 'ATTACK' || card.kind === 'BY_MODE')) formulas.push('빈틈 ×1.5 적용')
  if (locked === 'ENERGY') context = '정신력 ' + card.cost + ' 필요.'
  if (p.attackLocked && card.kind === 'ATTACK') context = '이번 턴에는 더 공격할 수 없다.'
  return {
    card,
    effects,
    locked,
    active:
      !locked &&
      (!!processed ||
        ((id === 'PE03' || id === 'PE06') && reversal) ||
        (id === 'SC08' && p.heat >= c) ||
        (id === 'SC01' && !!p.heat) ||
        (id === 'PE05' && !p.attacks)),
    summary,
    context,
    formula: formulas.join(' · ') || context,
    upgradeText: upgradeDescription[id] ?? '',
  }
}
