import { fusionPreview093 } from './fusionPreview093'
import { battleCard, playOptions, validate } from './command'
import type { CombatState, Mode } from './types'
import { action05 } from './ascent05'
import { firstTarget } from './subject-step'
import { attackBonus } from '../content/advanced'
import { rawPower } from './power'
import { amounts } from './intent'
import { upgradeDescription } from '../content'
import type { FaceEffect } from './face'

export function face05(s: CombatState, uid: string, target?: string, mode?: Mode) {
  const physical = s.cards[uid]
  const resolved =
    mode ??
    (physical.id === 'KO19' && target && s.advanced?.manuscript
      ? target === 'student'
        ? 'keep'
        : 'convert'
      : undefined)
  const card = battleCard(s, uid, resolved)
  const action = action05(s, card)
  const living = s.enemies.filter((e) => e.hp)
  const chosen = living.find((e) => e.instanceId === target) ?? (living.length === 1 ? living[0] : undefined)
  const p = s.student
  const options = playOptions(s, uid).filter((c) => !resolved || c.mode === resolved)
  const locked = options.length
    ? options.map((c) => validate(s, c)).reduce((a, b) => a && b)
    : ('TARGET' as const)
  const reason =
    locked === 'ENERGY'
      ? '정신력 ' + card.cost + ' 필요'
      : locked === 'CONDITION'
        ? card.id === 'KO17'
          ? '원고 필요'
          : '이번 턴 공격 종료'
        : locked
          ? '대상 필요'
          : ''
  function values(hits: number[] | undefined, area: boolean) {
    if (!hits) return []
    const before = card.id === 'MU01' ? !area || !action.hits : !area ? !action.all : true
    const initial = before ? firstTarget(s, chosen, area) : 0
    const opening = chosen?.openingTurns && chosen.id !== 'stand' ? 1.5 : 1
    return hits.map((n, index) =>
      rawPower(
        n,
        attackBonus(s) + (index ? 0 : initial),
        1,
        p.primed && card.kind === 'ATTACK' ? 2 : 1,
        opening,
      ),
    )
  }
  const projected = fusionPreview093(s, uid, target, mode)
  const hits = projected && action.hits ? projected.hits : values(action.hits, false),
    all = projected && action.all ? projected.hits : values(action.all, true)
  const block = projected?.block ?? action.block ?? 0,
    draw = action.draw ?? 0
  const detail: string[] = []
  const saved = s.advanced?.manuscript?.saved
  if (action.erase) detail.push('원고 ' + action.erase.value + ' 지우기')
  const record = action.edit ?? (!saved || action.erase ? action.write : undefined)
  if (record && (s.runConfig?.enrolled?.includes('KO') || card.id.startsWith('KO'))) {
    detail.push(
      (record.kind === 'ATTACK' ? '공격 ' : '방어 ') + record.value + ' 원고' + (record.saved ? ' 보관' : ''),
    )
  }
  if (action.bonus) detail.push('다음 공격 첫 타 +' + action.bonus)
  if (action.opening && chosen?.id !== 'stand') detail.push('빈틈 1')
  if (action.heat) detail.push('열 −1')
  if (action.parts) detail.push('부품 −1')
  if (action.keep) detail.push('1장 남기기')
  if (action.nextEnergy) detail.push('다음 턴 정신력 +' + action.nextEnergy)
  if (action.nextDraw) detail.push('다음 턴 ' + action.nextDraw + '장 추가')
  if (action.counter) detail.push('완전 방어마다 ' + action.counter + ' 반격')
  if (action.musicBox) detail.push('다음 턴 ' + action.musicBox + '×2 피해')
  const rest = action.rest
  if (rest)
    detail.push(
      '두 장에서 멈추면 ' +
        (rest.energy
          ? '다음 정신력 +' + rest.energy
          : rest.draw
            ? '다음 손패 +' + rest.draw
            : rest.block
              ? '다음 방어 ' + rest.block
              : '첫 타 회피'),
    )
  if (card.id === 'KO06' && s.advanced?.manuscript?.saved === 'pending' && !physical.holdUsed)
    detail.push('손에 남김')
  const active =
    !locked && !!(action.active || action.erase || action.edit || action.rest || action.heat || action.parts)
  return { action, hits, all, block, draw, active, detail: detail.join(' · '), reason, locked }
}

export function courseFace05(s: CombatState, uid: string, target?: string, mode?: Mode) {
  const card = battleCard(s, uid, mode)
  const result074 = face05(s, uid, target, mode)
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
  if (card.id === 'MU14') effects.reverse()
  if (block) effects.push({ icon: 'guard', tone: 'guard', value: String(block), caption: '방어 ' + block })
  if (draw) effects.push({ icon: 'draw', tone: 'flow', value: String(draw), caption: draw + '장 뽑기' })
  const summary = effects.map((e) => e.caption).join(' · ') || detail
  return {
    card,
    result074,
    effects,
    active,
    locked,
    context: reason || detail,
    summary,
    formula: card.text,
    upgradeText: upgradeDescription[card.id] ?? '',
  }
}
