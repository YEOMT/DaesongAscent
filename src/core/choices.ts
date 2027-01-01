import { hpCost09, overflow094 } from './lesson09'
import { courseFace09 } from './face09'
import { fusionPreview093 } from './fusionPreview093'
import { effectiveCard, isCourseRuleset, primeFactor, runRulesetC } from '../content'
import { battleCard, playOptions, validate } from './command'
import { paymentHeat, powerOf, rawPower } from './power'
import type { CombatState, Mode } from './types'
import {
  attackBonus,
  unspent,
  pairs07,
  specialCards,
  relics,
  advancedLabel,
  standBonus,
} from '../content/advanced'
import { plain, subjectCatalog } from '../content/subjects'
import { relics07, specialRelics07, cards07, fusion07 } from '../content/catalog07'
import { eventRelics071 } from '../content/catalog071'
import { runRuleset07 } from '../content/course'
import { cards06, fusion06 } from '../content/catalog06'
import { face06 } from './face06'
import { cards05, fusion05 } from '../content/catalog05'
import { runRuleset04, runRuleset05, runRuleset06, isAscentRuleset, isBuildRuleset } from '../content/course'
import { face05 } from './face05'
import { firstTarget } from './subject-step'

/** A process target can be eligible even if not playable with the energy
 * left this turn. Use the current public attack bonuses without spending any. */
export function processPreview(s: CombatState, glueUid: string, targetUid: string, target?: string) {
  if (!s.cards[glueUid]) return
  const card = battleCard(s, glueUid)
  const mod = card.ops.find(([op]) => op === 'process' || op === 'freeMod')
  if (!mod) return
  const play = playOptions(s, glueUid).find((c) => c.targetUid === targetUid)
  if (!play || validate(s, play)) return
  const bonus = mod[1]
  const [op] = battleCard(s, targetUid).ops
  const p = s.student
  const parts = mod[0] === 'freeMod' ? p.parts : Math.min(4, p.parts + card.ops[0][1]) - 1
  if (op[0] === 'block') return { damage: 0, block: op[1] + bonus, parts, bonus }
  const next = { ...s, cards: { ...s.cards, [targetUid]: { ...s.cards[targetUid], processed: bonus } } }
  const { damage } = choiceInfo(next, targetUid, undefined, undefined, target)
  return { damage, block: 0, parts, bonus }
}
export function scrapPreview(s: CombatState, targetUid: string) {
  if (!s.hand.includes(targetUid)) return
  for (const [op, n] of battleCard(s, targetUid).ops) {
    if (op === 'onScrapAll') return { damage: n, block: 0 }
    if (op === 'onScrapBlock') return { damage: 0, block: n }
  }
}

/** Read the cost and result of one mode or resource chip. An unresolved
 * enemy choice with several live targets shows unmarked power. */
export function choiceInfo(
  s: CombatState,
  uid: string,
  spend?: number,
  mode?: Mode,
  target?: string,
  waive?: boolean,
) {
  const card = battleCard(s, uid, mode)
  const p = s.student
  const candidate = playOptions(s, uid).find(
    (c) =>
      c.spend === spend &&
      c.mode === mode &&
      c.waive === waive &&
      (!c.target || !target || c.target === target),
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
    if (kind === 'pay' && waive) cost = '체력 지불 면제'
    else if (kind === 'pay') {
      hpCost = a
      heatGain = legal && !(s.lesson09?.v094 && card.id === 'EN_SC') ? paymentHeat(op, p.heat) : 0
      cost = '체력 −' + a
    } else if (kind === 'cool' || kind === 'arch') {
      cost = (kind === 'cool' ? '열 ' : '부품 ') + (spend ?? 0)
      const terms = powerOf(op, p, spend ?? 0)
      block = terms.base + terms.bonus
    } else if (kind === 'block') {
      block = a
    } else if (
      kind === 'launch' ||
      kind === 'hit' ||
      kind === 'convert' ||
      kind === 'heated' ||
      kind === 'lactate' ||
      kind === 'house'
    ) {
      if (kind === 'launch') cost = '부품 ' + (spend ?? 0)
      if (kind === 'convert') cost = '방어 −' + a
      const terms = powerOf(op, p, spend ?? 0)
      damage =
        rawPower(
          kind === 'house' ? Math.min(a, p.block + block) : terms.base,
          (waive && card.id === 'SC05' ? 0 : terms.bonus) +
            attackBonus(s) +
            firstTarget(s, enemy, card.target === 'all') +
            (kind === 'lactate' && mode === 'boost' ? Math.min(op[2], unspent(s)) : 0),
          terms.condition,
          p.primed ? primeFactor : 1,
          opening,
          s.cards[uid].processed,
        ) + standBonus(s, card.id, enemy?.id)
    }
  }
  if (card.ops[0][0] === 'ascent') {
    const face = face05(s, uid, target, mode)
    damage = face.hits[0] ?? face.all[0] ?? 0
    block = face.block
  }
  if (card.ops[0][0] === 'festival' || card.ops[0][0] === 'dawn') {
    const face = face06(s, uid, target)
    damage = face.hits[0] ?? face.all[0] ?? 0
    block = face.block
  }
  if (s.lesson09?.v094 && ['TE_EN', 'EN_SC', 'EN_PE', 'SC_PE'].includes(card.id)) {
    damage = fusionPreview093(s, uid, target, mode, waive)?.hits[0] ?? damage
  }
  if (s.lesson09 && !s.lesson09.v094 && card.id === 'PE14') {
    damage = Math.floor((9 + (spend ? 10 : 0)) * opening)
    cost = '기세 ' + (spend ?? 0)
  }
  if (s.lesson09?.v094 && (card.id === 'HO01' || card.id === 'HO19')) {
    cost = '정신력 ' + spend + ' 보관'
    if (card.id === 'HO01') block = s.cards[uid].upgrade ? 10 : 6
    const excess = overflow094(s, uid, spend)
    const effect = excess
      ? '상한 초과 ' + excess
      : block
        ? '방어 ' + block
        : spend && spend >= 2
          ? '다음 턴 뽑기 +' + (s.cards[uid].upgrade ? 3 : 2)
          : '다음 턴 반환'
    return { legal, cost, effect, label: cost + ' · ' + effect, damage, block, heatGain, hpCost }
  }
  if (s.lesson09?.v094 && hpCost09(s, card.id) && waive !== undefined) {
    const face = courseFace09(s, uid, spend, target, waive)
    const hits = face.effects.find((e) => e.hits074)?.hits074
    hpCost = waive ? 0 : hpCost09(s, card.id)!
    cost = waive ? '체력 지불 면제' : '체력 −' + hpCost
    const effect = hits ? hits.join('+') + ' 피해' : ''
    damage = hits?.reduce((x, y) => x + y, 0) ?? 0
    heatGain = card.id === 'SC01' && legal && p.heat < 5 ? 1 : 0
    return {
      legal,
      cost,
      effect,
      label: [cost, effect].filter(Boolean).join(' · '),
      damage,
      block,
      heatGain,
      hpCost,
    }
  }
  const effect = damage ? damage + ' 피해' : '방어 ' + block
  const label = [cost, effect, heatGain ? '열 +' + heatGain : ''].filter(Boolean).join(' · ')
  return { legal, cost, effect, label, damage, block, heatGain, hpCost }
}

// One entry for each real decision. Enemy selection is a separate axis;
// until a target is chosen show unmarked power rather than the first enemy.
export function advancedChoices(s: CombatState, uid: string, target?: string) {
  const card = battleCard(s, uid)
  const id = card.id
  const payment =
    !!s.advanced?.valve && ((s.lesson09?.v094 && hpCost09(s, id)) || card.ops.some(([op]) => op === 'pay'))
  const out: {
    mode?: Mode
    waive?: boolean
    label: string
    legal: boolean
    damage: number
    hpCost: number
    heatGain: number
  }[] = []
  if (s.lesson09 && id === 'SC05') return out
  if (!payment && id !== 'SC05' && id !== 'EN_PE' && !(id === 'SC_PE' && unspent(s))) return out
  for (const cmd of playOptions(s, uid)) {
    if (out.some((x) => x.mode === cmd.mode && x.waive === cmd.waive)) continue
    const { mode, waive } = cmd
    const { damage, hpCost, heatGain, label, legal } = choiceInfo(s, uid, undefined, mode, target, waive)
    let text = label
    if (mode === 'evade') text = '한 타 최대 ' + card.ops[1][1] + ' 감소 · 다음 공격 +' + card.ops[1][2]
    if (mode === 'heal') text += ' · 체력 ' + Math.min(unspent(s), card.ops[0][2]) + ' 회복'
    if (mode === 'free') text = '무료 · ' + text
    if (waive === false) text += ' · 다음 턴 방어 +' + s.advanced!.valve
    out.push({
      ...(mode ? { mode } : {}),
      ...(waive === undefined ? {} : { waive }),
      label: text,
      legal,
      damage,
      hpCost,
      heatGain,
    })
  }
  return out
}

export function advancedStatus(s: CombatState) {
  const a = s.advanced
  const lines: string[] = []
  const e = s.enemies[0]
  if (!a) return lines
  if (!isAscentRuleset(s.ruleset) && (e.application || e.applicationNext)) {
    const goal = (
      {
        teacher: '첫 카드로 공격',
        science: '첫 두 공격의 이름을 다르게',
        technology: '내구 14 · 철거 시 12 피해',
        pe: '스파이크 9×2 · 두 타의 손실을 합산',
      } as Record<string, string>
    )[e.id]
    lines.push((e.application ? '응용 · ' : '다음 주기 응용 · ') + goal)
  }
  if (a.link)
    lines.push(advancedLabel(a.link) + ' ' + (a.linkUsed ? '0/1' : '1/1') + ' · ' + pairs07[a.link].link)
  if (a.nextGuard) lines.push('다음 턴 방어 +' + a.nextGuard)
  if (a.machine)
    lines.push(
      '자동 연필깎이 · 턴 끝에 모두에게 ' + a.machine.amount + ' 피해 · ' + a.machine.stages + '회 남음',
    )
  if (a.thorns) lines.push('듣기 평가 · 막은 타마다 ' + a.thorns.amount + ' 반격')
  if (a.counterFull) lines.push('첫 완전 방어 시 ' + a.counterFull.amount + ' 반격')
  if (a.dodgeCounter)
    lines.push('회피 시 ' + a.dodgeCounter.amount + ' 반격 · ' + a.dodgeCounter.remaining + '회 남음')
  if (a.boostCounter) lines.push('이번 적 턴 첫 반격 +' + a.boostCounter)
  if (a.fullDraw) lines.push('전부 막으면 다음 턴 ' + a.fullDraw + '장 추가 뽑기')
  if (a.bonusDraw) lines.push('다음 턴 ' + a.bonusDraw + '장 추가 뽑기')
  if (a.valve) lines.push('다음 체력 비용 면제 또는 지불 후 다음 턴 방어 +' + a.valve)
  if (a.spring) lines.push('첫 완전 방어 시 최대 ' + a.spring.amount + ' 반격')
  if (a.refund) lines.push('모든 타격 완전 방어 시 체력 ' + a.refund + ' 환급')
  if (a.upgradeDraw) lines.push('다음 미강화 기본기·과목 카드 임시 강화')
  if (a.reduce) lines.push('다음 한 타 최대 ' + a.reduce + ' 감소')
  if (a.feintBonus) lines.push('다음 직접 공격 +' + a.feintBonus + ' · ' + a.feintUntil + '턴까지')
  if (a.directBonus) lines.push('이번 턴 직접 공격 +' + a.directBonus)
  if (a.schoolDodge) lines.push('체육복 대여 · 다음 한 타 회피')
  if (s.turn === 1 && s.runConfig?.effects?.energy2)
    lines.push('2턴 정신력 −' + Math.abs(s.runConfig.effects.energy2))
  for (const id of [
    ...(s.runConfig?.relics ?? []),
    ...(s.runConfig?.majorRelic ? [s.runConfig.majorRelic] : []),
  ]) {
    if (isBuildRuleset(s.ruleset)) {
      const row = specialRelics07[id] ?? relics07[id] ?? eventRelics071[id]
      lines.push(row.name + ' ' + (a.usedRelics.includes(id) ? '0/1' : '1/1') + ' · ' + plain(row.text))
      continue
    }
    const relic = relics[id]
    lines.push(
      relic.name +
        ' ' +
        (a.usedRelics.includes(id) ? '0/1' : '1/1') +
        ' · ' +
        relic.trigger +
        ' · ' +
        relic.effect,
    )
  }
  return lines
}

// The proposal and the deck use the same numeric operations as the hand.
// B and C deliberately differ on only the cold-start payment of SC04.
export function offerSummary(
  id: string,
  upgrade: 0 | 1 = 0,
  ruleset: string = cards07[id]?.ops[0][0] === 'dawn' || fusion07[id]
    ? runRuleset07
    : cards06[id]?.ops[0][0] === 'festival' || fusion06[id]
      ? runRuleset06
      : cards05[id]?.ops[0][0] === 'ascent' || fusion05[id]
        ? runRuleset05
        : subjectCatalog[id]?.legacy === false
          ? runRuleset04
          : runRulesetC,
) {
  const card = effectiveCard(id, upgrade, undefined, ruleset)
  if (
    card.ops[0][0] === 'ascent' ||
    card.ops[0][0] === 'festival' ||
    card.ops[0][0] === 'dawn' ||
    specialCards[id] ||
    subjectCatalog[id]?.legacy === false
  )
    return card.text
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
