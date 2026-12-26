import {
  cards,
  disruption,
  effectiveCard,
  primeFactor,
  upgrades,
  runRulesetB,
  upgradeDescription,
  type Card,
  type Op,
} from '../content'
import { choices, playOptions, validate } from './command'
import { canDisrupt, threatens } from './intent'
import { powerOf, rawPower } from './power'
import type { CombatState, Mode } from './types'
import { courseFace } from './course-face'

export type FaceEffect = {
  icon:
    | 'blade'
    | 'guard'
    | 'disrupt'
    | 'draw'
    | 'amplify'
    | 'release'
    | 'dodge'
    | 'parts'
    | 'hp_cost'
    | 'eruption'
    | 'cool'
    | 'prime'
    | 'counter'
    | 'reserve'
    | 'convert'
    | 'charge'
    | 'opening'
    | 'heat'
    | 'reserve_guard'
    | 'process'
    | 'device'
    | 'discard'
    | 'comeback'
    | 'momentum'
    | 'finish'
  value: string
  muted?: boolean
}

function upgradeText(id: string) {
  const old = cards[id],
    next = upgrades[id]
  if (!next) return ''
  if (old.cost !== next.cost) return `정신력 ${old.cost} → ${next.cost}`
  const index = old.ops.findIndex((op, i) => op !== next.ops[i])
  const [kind, a, b] = old.ops[index]
  const [, x, y] = next.ops[index]
  if (kind === 'convert') return `전환 피해 ${b} → ${y}`
  const name =
    kind === 'block'
      ? '방어'
      : kind === 'counter'
        ? '반격'
        : kind === 'reserve'
          ? '소모 상한'
          : kind === 'release'
            ? '추가 피해'
            : '피해'
  return `${name} ${a ?? 0} → ${x}`
}

function formula(card: Card, s?: CombatState, spend?: number) {
  const p = s?.student
  const primed = p?.primed && card.kind === 'ATTACK' ? primeFactor : 1
  function damage(op: Op, expression: string, consumed = 0) {
    if (!p) return expression
    const { base, bonus, condition } = powerOf(op, p, consumed)
    const expr = primed === 1 ? expression : `(${expression}) × ${primed}`
    return `${expr} = ${rawPower(base, bonus, condition, primed)}`
  }
  return card.ops
    .map((op) => {
      const [kind, a, b, c] = op
      switch (kind) {
        case 'hit':
          return '피해 ' + (primed === 1 ? a : damage(op, String(a)))
        case 'block':
          return '방어 +' + a
        case 'parts':
          return '부품 +' + a + ' (최대 4)'
        case 'draw':
          return '뽑기 +' + a + ' (최대 9장)'
        case 'dodge':
          return '피해 1 이상인 공격 회피 ' + a + '회'
        case 'pay':
          return '체력 −' + a + ' (1 이상 남겨야 함) · 열 +1'
        case 'disrupt':
          return '가속 약화 또는 첫 타 −' + disruption + ' (중첩 불가)'
        case 'launch': {
          if (!p) return `${a} + 소모 부품 × ${b}`
          const amounts =
            spend === undefined ? Array.from({ length: Math.min(c, p.parts) + 1 }, (_, i) => i) : [spend]
          return amounts.map((n) => damage(op, `${a} + ${n} × ${b}`, n)).join(' / ')
        }
        case 'cool': {
          if (!p) return `방어 ${a} + 소모한 열 × ${b}`
          const amounts = spend === undefined ? (p.heat ? [0, 1] : [0]) : [spend]
          return amounts.map((n) => `방어 ${a} + ${n} × ${b} = ${a + b * n}`).join(' / ')
        }
        case 'eruption':
          return damage(op, `${a} + ${p?.heat ?? '열'} × ${b}`)
        case 'spike':
          if (!p) return `기본 ${a} · 체력 절반 이하 ${a} × ${b} = ${a * b}`
          return damage(op, `${a} × ${powerOf(op, p, 0).condition}`)
        case 'land':
          return `한 타 ${damage(op, `${a} + ${p?.momentum ?? '기세'} × ${b}`)} · ${c}회`
        case 'prime':
          return '다음 공격 카드 ×' + a
        case 'drawOnce':
          return '이번 턴 추가 뽑기 ' + (p?.runDrawUsed ? 0 : a) + '장'
        case 'amplify':
          return '증폭 가능한 직접 방어' + (p ? ' +' + p.amplifiable : '만큼 추가')
        case 'release':
          if (!p) return '피해 = 남은 방어' + (a ? ' + ' + a : '')
          return !p.block ? '방어 1 이상 필요' : damage(op, `${p.block} + ${a ?? 0}`)
        case 'guardIfAttack':
          return '공격 예고 시 방어 +' + a
        case 'convert':
          return `전환하면 방어 −${a} · 피해 ${b}`
        case 'counter':
          return `첫 타를 방어로 모두 막으면 반격 ${a}`
        case 'reserve':
          return `남은 방어와 ${a} 중 작은 값만큼 소모하고 피해`
      }
    })
    .join(' · ')
}

export function cardDetails(id: string, upgrade: 0 | 1 = 0, ruleset?: string) {
  const card = effectiveCard(id, upgrade, undefined, ruleset)
  if (ruleset === runRulesetB) {
    const formula =
      card.kind === 'ATTACK' || card.kind === 'BY_MODE'
        ? '직접 타격마다 (기본 + 가공 + 조건 가산) × 카드 배율 × 펌핑 × 빈틈. 소수점 이하는 버린다.'
        : '직접 얻은 방어는 이번 적 단계가 끝날 때까지 유지된다.'
    return { card, formula, upgradeText: upgradeDescription[id] }
  }
  return { card, formula: formula(card), upgradeText: upgradeText(id) }
}

// The hand is a projection of public values only. It never simulates draw,
// shuffle, the end of turn or conditional enemy actions.
export function cardFace(s: CombatState, uid: string, spend?: number, target?: string, mode?: Mode) {
  if (s.ruleset === runRulesetB) return courseFace(s, uid, spend, target, mode)
  const { id, upgrade } = s.cards[uid]
  const card = effectiveCard(id, upgrade)
  const p = s.student
  const candidate = playOptions(s, uid)[0]
  const locked = candidate ? validate(s, candidate) : undefined
  const amounts = choices(s, uid)
  const maxSpend = amounts.at(-1) ?? 0
  const effects: FaceEffect[] = []
  function icon(key: FaceEffect['icon'], value: number | string, muted = false) {
    effects.push({ icon: key, value: String(value), ...(muted ? { muted } : {}) })
  }
  const enemy = s.enemies.find((e) => e.instanceId === target && e.hp > 0)
  for (const op of card.ops) {
    const [kind, a, b] = op
    function power(n = 0) {
      const terms = powerOf(op, p, n)
      const multiplier = kind !== 'cool' && p.primed ? primeFactor : 1
      return rawPower(terms.base, terms.bonus, terms.condition, multiplier)
    }
    const range = () =>
      spend !== undefined ? power(spend) : maxSpend ? power() + '~' + power(maxSpend) : power()
    switch (kind) {
      case 'hit':
      case 'spike':
        icon('blade', power())
        break
      case 'block':
        icon('guard', a)
        break
      case 'parts':
        icon('parts', '+' + a, p.parts >= 4)
        break
      case 'draw':
        icon('draw', '+' + a)
        break
      case 'dodge':
        icon('dodge', a)
        break
      case 'pay':
        icon('hp_cost', '−' + a)
        break
      case 'launch':
        icon('blade', range())
        icon('parts', spend ? '−' + spend : '', !maxSpend)
        break
      case 'cool':
        icon('guard', range())
        icon('cool', spend ? '−' + spend : '', !maxSpend)
        break
      case 'eruption':
        icon('eruption', power())
        break
      case 'land':
        icon('blade', power() + '×' + op[3])
        break
      case 'prime':
        icon('prime', '×' + a, p.primed)
        break
      case 'drawOnce':
        icon('draw', '+' + a, p.runDrawUsed)
        break
      case 'amplify':
        icon('amplify', '+' + p.amplifiable, p.amplifiable === 0)
        break
      case 'release':
        icon('release', p.block ? power() : 0, !p.block)
        break
      case 'guardIfAttack':
        icon('guard', a, !enemy || !threatens(s, enemy))
        break
      case 'convert':
        icon('convert', '−' + a + '→' + (p.primed ? power() : b), target === 'student')
        break
      case 'counter':
        icon('counter', a, !!p.counter)
        break
      case 'reserve':
        icon('reserve', a, !!p.reserve)
        break
      case 'disrupt': {
        const chosen = enemy ?? s.enemies.find((e) => e.hp > 0 && canDisrupt(s, e))
        const possible = !!chosen && canDisrupt(s, chosen)
        if (chosen?.intent === 'charge') icon('charge', '', !possible)
        else icon('disrupt', disruption, !possible)
        break
      }
    }
  }
  return {
    card,
    effects,
    formula: formula(card, s, spend),
    upgradeText: upgradeText(id),
    locked,
    summary: card.text,
    context: '',
  }
}
