import {
  cardFace,
  isAscentRuleset,
  cardKind,
  choiceInfo,
  choices,
  processPreview,
  scrapPreview,
  type Card,
  type CombatState,
  type FaceEffect,
} from '../core'
import { unspent } from '../content/advanced'
import { summary094 } from './v09/copy094'
import { exhaust094 } from '../content/cards094'
import { overflow094 } from '../core/lesson09'
import { summary093 } from './v09/copy093'
import { exhaust093, row093 } from '../content/cards093'
import { fusion093 } from '../content/fusion093'
import { current093, current092 } from './v09/revision'
import { summary092 } from './v09/copy092'
import { exhaust092 } from '../content/cards092'
import { exhaust09, row09 } from '../content/cards09'
import { summary09 } from './v09/copy09'
import { cardUI, cardView, displayCopy, targetName } from './catalog041'
import { authored, part, separate, type Line, type Part } from './Effects'
import { handTargets, idle, type Aim } from './gesture'
import terms from './v072/terms072.json'
import { condition074, decision074, ordinary074 } from './v074/projection074'
import { lateRows074 } from './v074/lateRows074'
export { project074 } from './v074/projection074'

type Face = ReturnType<typeof cardFace>
export interface HandView041 {
  amounts?: readonly FaceEffect[]
  rows: Line[]
  cost: number
  role: string
  target: string
  kind: Card['kind']
  active: boolean
  reason: string
  context: string
  condition?: boolean
  badge?: string
  exhaust074?: boolean
}

const labels = terms.role
const guard = (n: string | number): Part => ({ ...part('guard', '방어 ' + n), value074: 'guard' })
const resource = (text: string) => part('resource', text)
const flow = (text: string) => part('flow', text)
const draw = (n: number) => flow(n + '장 뽑기')
const exhaust = flow('소멸')
const hit = (n: string | number, prefix = ''): Part => ({
  ...part('hit', prefix + n + ' 피해'),
  value074: 'hit',
})
function compact(first: Line, second: Line = []): Line[] {
  return [first, second].filter((row) => row.length)
}
const combine = (...parts: Array<Part | false | undefined>) => separate(parts.filter((p): p is Part => !!p))

function enemyTarget(s: CombatState, a: Aim) {
  const address = a.confirmed || a.over
  return s.enemies.find((e) => e.hp && e.instanceId === address)?.instanceId
}

// A mode determines what the card actually counts as. In particular the
// damage reduction from Feint is a skill even though its number is blue.
function modeRows(s: CombatState, face: Face, kind: Card['kind']) {
  const { card, effects } = face
  const [one, two] = card.ops
  if (card.id === 'EN06') {
    const conversion = effects.find((e) => e.icon === 'convert')!
    const keep = [guard(one[1])]
    if (kind === 'BLOCK' || conversion.muted) return [keep]
    const attack = combine(hit(conversion.damage!), guard('+' + (one[1] - conversion.cost!)))
    return kind === 'ATTACK'
      ? [attack]
      : [
          ['나 ', ...keep],
          ['적 ', ...attack],
        ]
  }
  const attack = [hit(effects[0].value)]
  const evade: Line = [part('guard', '한 타 −' + two[1]), ' · 다음 ', part('hit', '공격 +' + two[2])]
  if (kind === 'SKILL')
    return [[part('guard', '한 타 최대 ' + two[1] + ' 감소')], ['다음 ', part('hit', '공격 +' + two[2])]]
  if (kind === 'ATTACK') return [attack]
  if (s.student.attackLocked) return [evade]
  if (s.advanced?.feintBonus || s.advanced?.reduce) return [attack]
  return [
    ['적 ', ...attack],
    ['나 ', ...evade],
  ]
}

// Use the same legal choices and integer results as the cost chips. No
// simulated plays, access to future draws or conversion of copy into rules.
function paymentRows(s: CombatState, uid: string, face: Face, a: Aim) {
  const { card } = face
  const target = enemyTarget(s, a)
  const optional = card.id === 'SC05'
  const hasValve = !!s.advanced?.valve
  const waive = hasValve ? (a.waive ?? s.student.hp <= card.ops[0][1]) : undefined
  const paid = choiceInfo(s, uid, undefined, optional ? 'paid' : undefined, target, waive)
  const cost = part('pay', waive ? '체력 지불 면제' : '체력 −' + paid.hpCost)
  const heat = paid.heatGain > 0 && resource('열 +' + paid.heatGain)
  if (optional) {
    const free = choiceInfo(s, uid, undefined, 'free', target)
    if (a.mode === 'free' || !paid.legal || (!a.mode && waive)) return [[hit(free.damage)]]
    if (!a.mode && !waive)
      return isAscentRuleset(s.ruleset)
        ? [
            ['무료 ', hit(free.damage)],
            [cost, '면 ', hit(paid.damage), ...(heat ? [' · ', heat] : [])],
          ]
        : [[hit(free.damage)], combine(cost, hit(paid.damage), heat)]
  }
  const result = combine(hit(paid.damage), card.id === 'SC18' && draw(card.ops[2][1]))
  if (isAscentRuleset(s.ruleset) && card.id === 'EN_SC' && !waive)
    return [[...result, ' · ', part('heal', '완전 방어 시 환급')], combine(cost, heat)]
  return [result, combine(cost, heat, card.id === 'EN_SC' && !waive && part('heal', '전부 막으면 반환'))]
}
function resourceRows(s: CombatState, uid: string, card: Card, a: Aim) {
  const options = choices(s, uid)
  const name = card.id === 'SC03' ? '열' : '부품'
  function value(n: number) {
    const q = choiceInfo(s, uid, n, undefined, enemyTarget(s, a))
    return q.damage ? hit(q.damage) : guard(q.block)
  }
  if (a.spend !== undefined || options.length === 1) {
    const n = a.spend ?? 0
    return compact([value(n)], n ? [resource(name + ' ' + n + ' 사용')] : [])
  }
  if (isAscentRuleset(s.ruleset)) {
    const max = options.at(-1)!
    const range = options.map((n) => choiceInfo(s, uid, n, undefined, enemyTarget(s, a)))
    return [
      [
        range[0].damage
          ? hit(range.map((q) => q.damage).join('/'))
          : guard(range.map((q) => q.block).join('/')),
      ],
      [resource(name + ' 0~' + max + ' 선택')],
    ]
  }
  return [
    [value(0)],
    options
      .slice(1)
      .flatMap((n, i) => [i ? ' / ' : '', resource((i ? '' : name + ' ') + n), ' → ', value(n)]),
  ]
}

// Current primary values always come from cardFace by UID, including
// processing, opening, priming, relics and the first hit of a combo.
function normalRows(s: CombatState, uid: string, face: Face, a: Aim, kind: Card['kind']): Line[] {
  const { card, effects } = face
  const { id, ops } = card
  const entry = cardUI[id]
  const modern = isAscentRuleset(s.ruleset)
  // Keep the supplied short copy for invariant clauses. The engine supplies
  // each live result; never parse numbers out of these Korean labels.
  const hand = (s.cards[uid].upgrade && entry.plusHand) || entry.hand
  const [first, second, third] = ops
  const [op, n, b, c] = first
  const visible = effects.filter((e) => !e.muted)
  const find = (icon: FaceEffect['icon']) => visible.find((e) => e.icon === icon)
  const value = (icon: FaceEffect['icon']) => find(icon)?.value ?? ''
  const blade = () => {
    const effect = find('blade') ?? find('eruption') ?? find('release')
    return effect
      ? hit(effect.value, modern && card.target === 'all' ? '전체 ' : '')
      : part('quiet', '공격 조건 필요')
  }
  const shield = () => guard(value('guard'))
  const parts = () => find('parts') && resource('부품 ' + value('parts'))
  const status = (icon: FaceEffect['icon']) => {
    const e = find(icon)
    return e?.block074 ? guard(e.block074) : e?.caption && e.tone ? part(e.tone, e.caption) : undefined
  }
  const used = (what: string, amount: number) => amount > 0 && resource(what + ' ' + amount + ' 사용')
  const p = s.student
  if (card.kind === 'BY_MODE') return modeRows(s, face, kind)
  if (op === 'pay') return paymentRows(s, uid, face, a)
  if (op === 'launch' || op === 'cool' || op === 'arch') return resourceRows(s, uid, card, a)
  if (modern) {
    const extra = (hint: string, main = blade()) => compact([main], [part('quiet', hint)])
    switch (id) {
      case 'BA03':
        return compact(
          [blade()],
          find('opening') ? [part('debuff', '빈틈 ' + second[1]), ' · 후속타 +50%'] : [],
        )
      case 'TE14':
        return extra('골라 버리면 전체 ' + second[1] + ' 피해')
      case 'TE17':
        return extra('골라 버리면 방어 ' + second[1], shield())
      case 'EN05':
        return find('guard') ? [[blade()], [shield()]] : extra('공격 예고면 방어 ' + second[1])
      case 'EN11':
        if (!p.dodge) return extra('회피 1 쓰면 ' + b + ' 피해')
        break
      case 'EN12':
        return extra('방어로 최대 +' + b)
      case 'EN18':
        return p.block
          ? [[blade()], [resource('방어 ' + find('guard')?.spent + ' 소모')]]
          : [[part('hit', '방어 → 전체 피해')]]
      case 'SC02':
        return [
          [blade()],
          [p.heat ? resource('열 ' + p.heat + ' 소모') : part('quiet', '열 1당 +' + b + ' · 전부 소모')],
        ]
      case 'SC08':
        return extra(p.heat >= c ? '열 보너스 +' + b + ' 포함' : '열 ' + c + ' 이상이면 +' + b)
      case 'SC09':
        return extra('열 1당 +' + b)
      case 'SC10':
        if (!p.heat) return extra('열 1 쓰면 방어 ' + second[1])
        break
      case 'SC12':
        return p.heat
          ? [[blade()], [resource('열 ' + p.heat + ' 전부 소모')]]
          : extra('열 1당 +' + b + ' · 전부 소모')
      case 'SC14':
        return face.active ? [[blade()]] : extra('화상이면 ' + b + ' 피해')
      case 'SC15':
        return extra('열 1당 +' + b, shield())
      case 'SC16':
        return [
          combine(draw(second[1]), !!find('guard') && shield()),
          combine(resource('열 ' + n + ' 소모'), exhaust),
        ]
      case 'SC17':
        return p.heat
          ? [[shield()], combine(resource('열 1 소모'), draw(second[1]))]
          : extra('열 있으면 ' + second[1] + '장 뽑기', shield())
      case 'SC19':
        if (!p.heat) return extra('열 1 쓰면 빈틈 ' + second[1])
        break
      case 'SC20':
        if (!find('burn')) return extra('남은 화상 즉시 적용')
        break
      case 'TE10':
        return face.active ? [[blade()]] : extra('가공 카드 냈으면 ' + b + ' 피해')
      case 'TE15':
        return find('parts')
          ? [[blade()], [resource('부품 ' + n + ' 소모')]]
          : extra('부품 ' + n + ' 쓰면 ' + c + ' 피해')
      case 'TE18':
        if (!face.active) return extra('장치 있으면 ' + b + '회')
        break
      case 'TE20':
        return extra('골라 버린 장당 +' + b)
      case 'PE03':
        if (!find('comeback')) return extra('역전이면 ' + b + '배')
        break
      case 'PE04':
        if (!p.momentum) return extra('기세당 타격마다 +' + b)
        break
      case 'PE06':
        if (!find('comeback')) return extra('역전이면 방어 ' + second[1])
        break
      case 'PE07':
        if (!p.momentum) return extra('기세당 +' + b + ' · 전부 소모', shield())
        break
      case 'PE08':
        if (!p.momentum) return extra('기세당 +' + b + ' · 공격 끝')
        break
      case 'PE09':
        if (p.momentum < 2) return extra('기세 2부터 ' + c + '회')
        break
      case 'PE11':
        if (!find('draw')) return extra('직전 공격이면 ' + second[1] + '장 뽑기', shield())
        break
      case 'PE13':
        if (!find('dodge')) return extra('직전 공격이면 회피 ' + second[1], shield())
        break
      case 'PE14':
        if (!face.active) return extra('직전 방어면 ' + b + ' 피해')
        break
      case 'PE15':
      case 'PE18':
        if (!p.momentum) return extra('기세 1당 +' + b + ' · 전부 소모')
        break
      case 'PE16':
        if (!face.active) return extra('역전이면 방어 ' + b, shield())
        break
      case 'PE17':
        if (!find('draw')) return extra('역전이면 ' + second[1] + '장 뽑기')
        break
      case 'PE19':
        if (!face.active) return extra('역전이면 2회')
        break
      case 'PE20':
        if (!find('guard')) return extra('직전 방어면 방어 ' + second[1])
        break
    }
  }
  switch (id) {
    case 'BA03':
      return compact(
        combine(blade(), !!find('opening') && part('debuff', '빈틈 ' + second[1])),
        find('opening')
          ? modern
            ? [second[1] === 1 ? '이번 턴 ' : '다음 내 턴까지 ', part('hit', '직접 공격 피해 +50%')]
            : authored(hand[1])
          : [],
      )
    case 'BA02':
    case 'EN09':
    case 'SC15':
    case 'PE16':
      return [[shield()]]
    case 'TE17':
      return modern ? [[shield()], ['골라 버리면 대신 ', guard(second[1])]] : [[shield()]]
    case 'TE14':
      return modern
        ? [
            ['적 하나 ', blade()],
            ['골라 버리면 대신 적 전체 ', hit(second[1])],
          ]
        : [[blade()]]
    case 'EN01':
    case 'PE01':
      return compact([blade()], find('draw') ? [draw(second[1])] : [])
    case 'EN02':
      return find('amplify') ? [[guard(value('amplify'))]] : [[part('guard', '직접 방어 증폭')]]
    case 'EN03':
      return p.block
        ? [[blade()], [part('guard', '방어 ' + p.block + (modern ? ' 소모' : ' 사용'))]]
        : [[part('guard', '방어 전부'), ' → ', part('hit', '피해' + (n ? ' +' + n : ''))]]
    case 'EN04':
      return [[shield()], authored(hand[1])]
    case 'EN05':
      return compact([blade()], find('guard') ? [shield()] : [])
    case 'EN07':
      return [[part('hit', n + ' 반격 피해')], authored(hand[1])]
    case 'EN08':
      return [[shield()], ['남으면 최대 ', hit(second[1])]]
    case 'EN10':
      return [[shield()], ['막을 때마다 ', part('hit', second[1] + ' 반격 피해')]]
    case 'EN13':
      return [[shield()], ['다 막으면 다음 턴 ', flow('+' + second[1] + '장')]]
    case 'EN14':
      return [combine(part('guard', '한 타 회피'), !!find('guard') && shield()), authored(hand[1])]
    case 'EN15':
      return [[shield()], ['다음 턴 ', guard(second[1])]]
    case 'EN16':
      return [[shield()], ['다 막으면 ', part('hit', second[1] + ' 반격')]]
    case 'EN17':
      return [[blade()], authored(hand[1])]
    case 'EN19':
      return [['첫 ', part('hit', '반격 +' + n)], [draw(second[1])]]
    case 'EN20':
      return [authored(hand[0]), ['피하면 ', part('hit', second[1] + ' 반격'), ' · ', exhaust]]
    case 'SC02':
      return modern
        ? compact(['적 전체 ', blade()], combine(p.heat > 0 && resource('열 ' + p.heat + ' 소모')))
        : compact([blade()], combine(used('열', p.heat)))
    case 'SC06':
      return [[draw(n)], ['다음 턴 ', part('guard', '방어 = 낸 체력 +' + second[1])]]
    case 'SC07':
      return [[draw(second[1])], combine(used('열', n), !!third && shield())]
    case 'SC10':
    case 'SC19':
      return compact([blade()], combine(status('heat'), status('guard'), status('opening')))
    case 'SC11':
    case 'SC13':
      return compact([blade()], find('burn') ? [part('dot', '화상 ' + value('burn') + ' · 2턴')] : [])
    case 'SC16':
      return [combine(draw(second[1]), !!find('guard') && shield()), combine(used('열', n), exhaust)]
    case 'SC17':
      return compact([shield()], combine(status('heat'), status('draw')))
    case 'SC20':
      return compact([blade()], find('burn') ? [part('dot', '남은 화상 ' + value('burn') + ' 피해')] : [])
    case 'TE01':
    case 'TE09':
      return compact([shield()], combine(parts()))
    case 'TE04':
      return compact([blade()], combine(parts()))
    case 'TE05': {
      const process = a.mode === 'process' || s.hand.includes(a.confirmed || a.over || '')
      const gain = parts() || resource('부품 가득')
      if (a.mode === 'store' || (a.confirmed || a.over) === 'student' || !handTargets(s, uid).length)
        return [[gain]]
      return [[gain], [resource('부품 1'), process ? ' 사용 · ' : '로 ', resource('가공 +' + second[1])]]
    }
    case 'TE06':
      return [
        ['첫 타 전 ', guard(n)],
        [c + '턴 · ', resource('부품 −' + b), ' · ', exhaust],
      ]
    case 'TE07':
      return [combine(parts() || resource('부품 가득'), !!third && shield()), [flow('다른 1장 버리기')]]
    case 'TE08':
      return [['다 막으면 ', part('hit', n + ' 반격')], combine(resource('부품 −' + b), exhaust)]
    case 'TE11':
      return [[shield()], [flow(n + '장 버리고 ' + third[1] + '장 뽑기')]]
    case 'TE12':
      return [
        ['매 턴 모두 ', hit(c)],
        [b + '턴 · ', resource('부품 −' + n), ' · ', exhaust],
      ]
    case 'TE13':
      return [[shield()], ['기본기 하나 ', resource('가공 +' + second[1])]]
    case 'TE16':
      return [['손의 기본기 ', resource('가공 +' + second[1])], combine(parts(), exhaust)]
    case 'TE19':
      return [['기본기 하나 ', resource('가공 +' + n)], authored(hand[1])]
    case 'PE02':
      return [['다음 공격 ', part('hit', n + '배')], second ? ['이번 턴 · ', draw(second[1])] : ['이번 턴만']]
    case 'PE04':
      return compact([blade()], combine(p.momentum > 0 && resource('기세 ' + p.momentum + ' 소모')))
    case 'PE07':
    case 'PE08':
      return compact(
        [id === 'PE07' ? shield() : blade()],
        combine(used('기세', p.momentum), id === 'PE08' && part('control', '공격 끝')),
      )
    case 'PE05':
      return compact([blade()], find('momentum') ? [resource('기세 ' + value('momentum'))] : [])
    case 'PE06':
      return compact([blade()], find('comeback') ? [guard(second[1])] : [])
    case 'PE10':
      return [[shield()], authored(hand[1])]
    case 'PE11':
    case 'PE13':
      return compact([shield()], combine(status('draw'), status('dodge')))
    case 'PE12':
      return compact(combine(status('momentum')), combine(exhaust, status('draw')))
    case 'PE17':
    case 'PE20':
      return compact([blade()], combine(status('draw'), status('guard')))
    case 'SC_PE': {
      const credit = Math.min(unspent(s), b)
      if (!credit || a.mode === 'boost') return [[blade()]]
      const q = (mode: 'heal' | 'boost') => choiceInfo(s, uid, undefined, mode, enemyTarget(s, a))
      const heal = combine(hit(q('heal').damage), part('heal', '체력 +' + Math.min(credit, p.maxHp - p.hp)))
      return a.mode === 'heal' ? [heal] : [heal, ['또는 ', hit(q('boost').damage)]]
    }
    case 'TE_EN': {
      const use = Math.min(p.block + n, second[1])
      return [combine(guard('+' + n), blade()), [part('guard', '방어 ' + use + ' 사용'), ' · 다음 턴 반환']]
    }
    case 'TE_PE':
      return [[shield()], ['첫 완전 방어만큼 ', part('hit', '최대 ' + second[1] + ' 반격')]]
    case 'TE_SC':
      return [[shield()], [part('pay', '면제'), ' 또는 ', part('guard', '다음 턴 방어 +' + second[1])]]
    default:
      // One numeric result, with at most one mandatory payment. Conditional
      // bonuses are already folded into that result, not a second damage line.
      return compact(
        [blade()],
        combine(
          status('dodge'),
          status('guard'),
          status('parts'),
          status('momentum'),
          id === 'SC12' && status('heat'),
        ),
      )
  }
}

function lockReason(s: CombatState, face: Face, kind: Card['kind']) {
  const { locked, card, context } = face
  if (locked === 'ENERGY') return '정신력 ' + (card.cost - s.student.energy) + ' 부족'
  if (locked === 'HP_COST') return '체력 ' + (card.ops[0][1] + 1) + ' 이상 필요'
  if (locked === 'TARGET')
    return card.id === 'TE07' || card.id === 'TE11' ? '버릴 카드 없음' : '가공할 기본기 없음'
  if (s.student.attackLocked && kind === 'ATTACK') return '이번 턴 공격 끝'
  if (card.id === 'EN_PE' && kind === 'SKILL' && (s.advanced?.feintBonus || s.advanced?.reduce))
    return '이미 준비함'
  if (locked === 'CONDITION') {
    if (card.id === 'TE06' || card.id === 'TE08' || card.id === 'TE12') {
      const need = card.id === 'TE12' ? card.ops[0][1] : card.ops[0][2]
      const installed =
        card.id === 'TE12' ? s.advanced?.machine : card.id === 'TE06' ? s.student.chair : s.student.launcher
      return installed ? '이미 설치됨' : '부품 ' + (need - s.student.parts) + '개 부족'
    }
    if (card.id === 'SC07' || card.id === 'SC16') return '열 ' + (card.ops[0][1] - s.student.heat) + ' 부족'
    if (card.id === 'EN03' || card.id === 'EN18') return '방어 1 이상 필요'
    if (card.id === 'EN02') return '늘릴 방어 없음'
    if (card.id === 'SC06') return '이미 예약함'
    if (card.id === 'TE_SC' || card.id === 'TE_PE' || card.id === 'EN_SC') return '이미 준비함'
    if (card.id === 'EN07' || card.id === 'EN08' || card.id === 'PE02') return '이미 준비함'
    return context ? displayCopy(context) : '지금 사용 불가'
  }
  return locked ? '지금 사용 불가' : ''
}

function discardView(s: CombatState, uid: string, view: Omit<HandView041, 'rows'>): HandView041 {
  const scrap = scrapPreview(s, uid)
  if (scrap) {
    return {
      ...view,
      active: true,
      context: '',
      target: scrap.damage ? '적 전체' : '나',
      rows: [
        scrap.damage
          ? [hit(scrap.damage, isAscentRuleset(s.ruleset) ? '전체 ' : '모두에게 ')]
          : [guard(scrap.block)],
        [flow('골라 버릴 때')],
      ],
    }
  }
  return { ...view, active: false, context: '', target: '손패', rows: [[flow('이 카드 버리기')]] }
}
/** A single read-only projection for the 0.4 hand, its drag image and details. */
export function live041(s: CombatState, uid: string, aim: Aim): HandView041 {
  const selected = aim.uid === uid
  const a = selected ? aim : idle
  const address = a.confirmed || a.over
  const dest = address === 'student' || (address && s.hand.includes(address)) ? address : enemyTarget(s, a)
  // A mandatory continuation locks commands. Display the cards' effects,
  // not the validator's generic "target required" reason for that input lock.
  const preview = ordinary074(s)
  const face = cardFace(preview, uid, a.spend, dest, a.mode, a.waive)
  const { card, active, context } = face
  if ('condition09' in face) {
    const physical = s.cards[uid]
    const reason =
      face.locked === 'ENERGY'
        ? '정신력 부족'
        : face.locked === 'HP_COST'
          ? '체력 부족'
          : face.locked
            ? '조건 미충족'
            : ''
    const wall = !!s.lesson09?.v094
    const lines = row09[card.id]
      ? (wall
          ? summary094
          : current093(s.ruleset)
            ? summary093
            : current092(s.ruleset)
              ? summary092
              : summary09)(card.id, !!physical.upgrade)
      : cardView({ ...physical, ruleset: s.ruleset }).hand
    const rows = lines.map(authored)
    const direct = face.effects.find((e) => e.hits074?.length)
    const guard = face.effects.find((e) => e.block074)
    if (direct || guard) {
      const hits = direct?.hits074 ?? []
      const value =
        hits.length > 1 && hits.every((n) => n === hits[0]) ? hits[0] + '×' + hits.length : hits.join('+')
      const result = combine(
        direct && hit(value, card.target === 'all' ? '전체 ' : ''),
        guard && part('guard', '방어 ' + guard.value),
      )
      if (wall && row09[card.id]) {
        if (card.id === 'KO05') rows.splice(0, rows.length, result, authored('1장 뽑기'))
        else if (card.id === 'KO07') {
          rows.splice(0, rows.length, result)
          if (s.hand.length > 3) rows.push([flow('한 장 버리기')])
        } else if (card.id === 'PE04')
          rows.splice(0, rows.length, result, [part('control', '이번 턴 공격 끝')])
        else if (card.id === 'PE06' || card.id === 'SC19' || card.id === 'SC20') rows[1] = result
        else if (
          [
            'PE02',
            'PE08',
            'PE10',
            'PE20',
            'HI14',
            'HI17',
            'KO19',
            'MA01',
            'MA02',
            'MA05',
            'MA06',
            'MA07',
            'MA11',
            'MA13',
            'MA14',
            'MA16',
            'MA18',
            'MA19',
            'MA20',
            'MA10',
            'EN12',
            'EN09',
            'EN02',
            'EN07',
            'SC08',
            'SC09',
            'SC10',
          ].includes(card.id)
        )
          rows.splice(0, rows.length, result)
        else if (
          [
            'KO01',
            'KO02',
            'KO04',
            'KO18',
            'PE01',
            'PE03',
            'PE07',
            'PE09',
            'PE14',
            'PE16',
            'PE18',
            'PE19',
            'SC01',
            'SC02',
            'SC04',
            'SC11',
            'SC12',
            'SC13',
          ].includes(card.id)
        )
          rows[0] = result
        else if (['EN03', 'EN06', 'EN18'].includes(card.id)) {
          const used =
            card.id === 'EN03'
              ? s.student.block
              : card.id === 'EN06'
                ? Math.min(physical.upgrade ? 20 : 14, s.student.block)
                : Math.floor(s.student.block / 2)
          rows.splice(0, rows.length, result, authored('[guard|방어 −' + used + ']'))
        }
      } else if (current093(s.ruleset) && (row093[card.id] || fusion093[card.id])) {
        if (card.id === 'KO05') rows.splice(0, 2, result, authored('1장 뽑기'))
        else if (card.id === 'PE02' || card.id === 'KO19' || card.id === 'HI_EN' || card.id === 'HI14')
          rows.splice(0, 2, result)
        else if (!fusion093[card.id]) rows[0] = result
      } else if (
        !row09[card.id] ||
        (current092(s.ruleset) && ['SC08', 'SC09'].includes(card.id)) ||
        [
          'KO04',
          'KO05',
          'MA01',
          'MA02',
          'MA05',
          'MA06',
          'MA07',
          'MA10',
          'MA11',
          'MA13',
          'MA14',
          'MA16',
          'MA18',
          'MA19',
          'MA20',
          'EN02',
          'EN07',
          'EN09',
          'EN12',
          'PE06',
          'PE19',
        ].includes(card.id)
      ) {
        rows.splice(0, rows.length, result)
        if (card.id === 'BA03' && direct) rows.push([part('debuff', '빈틈 ' + card.ops[1][1])])
      }
    }
    if (wall && !reason && ['SO12', 'HO14', 'HO01', 'HO19'].includes(card.id)) {
      const excess = overflow094(s, uid, a.spend ?? Number(card.id === 'HO01' || card.id === 'HO19'))
      if (excess) rows.splice(1, 0, [part('pay', '상한 초과 ' + excess)])
    }
    return {
      rows,
      cost: card.cost,
      role: card.kind === 'BY_MODE' ? '선택' : labels[card.kind],
      target: terms.target[card.target],
      kind: card.kind,
      amounts: face.effects,
      active: !reason && active,
      condition: typeof face.condition09 === 'boolean' ? face.condition09 : undefined,
      reason,
      context,
      exhaust074:
        !!physical.exhaust ||
        (wall
          ? exhaust094
          : current093(s.ruleset)
            ? exhaust093
            : current092(s.ruleset)
              ? exhaust092
              : exhaust09)(card.id),
    }
  }
  const entry = cardUI[card.id]
  const kind = cardKind(s, uid, dest, a.mode)
  const role = kind === 'BY_MODE' ? entry.role : labels[kind]
  let target = targetName(entry?.target ?? '자신')
  if (card.kind === 'BY_MODE' && kind !== 'BY_MODE') target = kind === 'ATTACK' ? '적 하나' : '나'
  if (card.id === 'TE05' && dest) target = dest === 'student' ? '나' : s.hand.includes(dest) ? '손패' : target
  const modern = isAscentRuleset(s.ruleset)
  const view = {
    exhaust074: !!(
      s.cards[uid].exhaust ||
      card.ops.some(([op]) => op === 'exhaust' || op === 'chair' || op === 'launcher' || op === 'machine')
    ),
    cost: card.cost,
    role,
    target,
    kind,
    amounts: face.effects,
    active,
    reason: '',
    context: context ? displayCopy(context) : '',
  }
  const pending = s.festival?.pending
  if (pending && pending.kind !== 'AR07' && pending.candidates.includes(uid)) {
    if (pending.kind !== 'SO08' && pending.kind !== 'MA09') return discardView(s, uid, view)
    const cost = pending.kind === 'SO08' ? Math.max(1, card.cost - 2) : Math.max(0, card.cost - 1)
    return { ...view, active: false, context: '', rows: [[flow('할인 후 비용 ' + cost)]] }
  }
  if (s.advanced?.exchange) return { ...view, active: false, context: '', rows: [[flow('눌러서 교환')]] }
  if (!selected && s.hand.includes(aim.uid) && handTargets(s, aim.uid).includes(uid)) {
    const source = s.cards[aim.uid].id
    if (source === 'MU20')
      return { ...view, active: false, context: '', target: '손패', rows: [[flow('이 카드 남기기')]] }
    const pointed = (aim.confirmed || aim.over) === uid
    if ((source === 'TE11' || source === 'TE07') && (!modern || pointed)) return discardView(s, uid, view)
    const mod = processPreview(s, aim.uid, uid)
    if (mod)
      return {
        ...view,
        active: true,
        context: '',
        rows: [
          ['가공 후 ', mod.damage ? hit(mod.damage) : guard(mod.block)],
          [resource('가공 +' + mod.bonus)],
        ],
      }
  }
  if (!entry) return { ...view, rows: [[face.summary]] }
  const condition = condition074(preview, face, dest)
  const late = decision074(face)
  const reason =
    late && face.locked && face.locked !== 'ENERGY'
      ? preview.student.attackLocked && kind === 'ATTACK'
        ? '이번 턴 공격 끝'
        : context
      : lockReason(preview, face, kind)
  if (!modern && reason)
    return { ...view, active: false, reason, context: '', rows: [[part('quiet', reason)]] }
  const rendered: HandView041 = late
    ? lateRows074(preview, uid, face, { ...view, condition }, late, dest)
    : {
        ...view,
        rows: normalRows(preview, uid, face, a, kind),
        condition,
        context: reason ? '' : view.context,
      }
  const tokens = rendered.rows.flat().filter((x): x is Part => typeof x !== 'string')
  if (modern && ['TE14', 'TE17'].includes(card.id)) rendered.context = ''
  if (reason) {
    rendered.active = false
    rendered.context = ''
    for (const token of tokens) delete token.armed074
    rendered.reason = reason
    if (rendered.rows.length < 2) rendered.rows.push([part('quiet', reason)])
    else if (!rendered.badge) rendered.badge = reason
    else rendered.rows[1].push(' · ', part('quiet', reason))
  } else if (condition) {
    // Mark the particular result the condition enables, never the first
    // available number. Spending a resource alone is not a synergy.
    const id = card.id
    const atom =
      tokens.find((x) => x.armed074) ??
      (id === 'MA_AR'
        ? tokens.find((x) => x.value074 === (s.festival?.previous === 1 ? 'hit' : 'guard'))
        : [
              'EN05',
              'SC10',
              'PE06',
              'PE20',
              'KO02',
              'KO12',
              'MU08',
              'MU12',
              'MA05',
              'MA06',
              'MA11',
              'AR05',
              'AR11',
              'HI07',
              'HI16',
              'HO03',
              'ET07',
              'ET15',
              'PE16',
              'ET16',
              'SO05',
              'SO16',
            ].includes(id)
          ? tokens.find((x) => x.value074 === 'guard')
          : [
                'PE01',
                'SC17',
                'PE11',
                'PE17',
                'KO15',
                'MU04',
                'MA07',
                'AR04',
                'AR15',
                'HI08',
                'HI11',
                'HO07',
                'SO02',
              ].includes(id)
            ? tokens.find((x) => x.tone === 'flow')
            : ['PE05', 'PE13', 'SC19', 'SC20', 'KO16', 'MU18', 'HI17'].includes(id)
              ? tokens.at(-1)
              : [
                    'SC08',
                    'SC14',
                    'TE10',
                    'TE18',
                    'TE20',
                    'PE03',
                    'PE09',
                    'PE14',
                    'PE19',
                    'KO01',
                    'KO05',
                    'KO06',
                    'KO13',
                    'KO14',
                    'KO20',
                    'KO_EN',
                    'MU03',
                    'MU07',
                    'MU10',
                    'MU11',
                    'MU14',
                    'MA08',
                    'MA18',
                    'MA19',
                    'AR01',
                    'AR02',
                    'AR08',
                    'AR14',
                    'AR16',
                    'HI14',
                    'HO08',
                    'HO17',
                    'ET04',
                    'ET09',
                    'SO06',
                  ].includes(id)
                ? tokens.find((x) => x.value074 === 'hit')
                : undefined)
    if (atom) atom.armed074 = true
  }
  return rendered
}
