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
import { cardUI, displayCopy, targetName } from './catalog041'
import { authored, part, separate, type Line, type Part } from './Effects'
import { handTargets, idle, type Aim } from './gesture'
import terms from './v072/terms072.json'
import { ink } from './v05/catalog'

type Face = ReturnType<typeof cardFace>
export interface HandView041 {
  rows: Line[]
  cost: number
  role: string
  target: string
  kind: Card['kind']
  active: boolean
  reason: string
  context: string
}

const labels = terms.role
const guard = (n: string | number) => part('guard', '방어 ' + n)
const resource = (text: string) => part('resource', text)
const flow = (text: string) => part('flow', text)
const draw = (n: number) => flow(n + '장 뽑기')
const exhaust = flow('소멸')
const hit = (n: string | number) => part('hit', n + ' 피해')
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
    if (!a.mode && !waive) return [[hit(free.damage)], combine(cost, hit(paid.damage), heat)]
  }
  const result = combine(hit(paid.damage), card.id === 'SC18' && draw(card.ops[2][1]))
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
  const value = (icon: FaceEffect['icon']) => find(icon)!.value
  const blade = () => hit((find('blade') ?? find('eruption') ?? find('release'))!.value)
  const shield = () => guard(value('guard'))
  const parts = () => find('parts') && resource('부품 ' + value('parts'))
  const status = (icon: FaceEffect['icon']) => {
    const e = find(icon)
    return e?.caption && e.tone ? part(e.tone, e.caption) : undefined
  }
  const used = (what: string, amount: number) => amount > 0 && resource(what + ' ' + amount + ' 사용')
  const p = s.student
  if (card.kind === 'BY_MODE') return modeRows(s, face, kind)
  if (op === 'pay') return paymentRows(s, uid, face, a)
  if (op === 'launch' || op === 'cool' || op === 'arch') return resourceRows(s, uid, card, a)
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
      return [[guard(value('amplify'))]]
    case 'EN03':
      return [[blade()], [part('guard', '방어 ' + find('release')!.spent + (modern ? ' 소모' : ' 사용'))]]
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
    if (card.id === 'EN07' || card.id === 'PE02') return '이미 준비함'
    return context ? displayCopy(context) : '지금 사용 불가'
  }
  return locked ? '지금 사용 불가' : ''
}

/** Live 05 rows mirror resolved operations, including mixed single/area attacks.
 * The only unresolved attack/block choice shows both legal faces. */
function ascentRows(s: CombatState, uid: string, face: Face, view: Omit<HandView041, 'rows'>): HandView041 {
  const { card, effects, context, locked } = face
  const target =
    card.target === 'self'
      ? '나'
      : card.target === 'card'
        ? '손패'
        : card.target === 'all'
          ? '적 전체'
          : card.target === 'one'
            ? '적 하나'
            : view.target
  if (locked) {
    const reason = locked === 'ENERGY' ? '정신력 ' + (card.cost - s.student.energy) + ' 부족' : context
    return { ...view, target, context: '', reason, rows: [[part('quiet', reason)]] }
  }
  if (card.id === 'KO19' && view.kind === 'BY_MODE') {
    const attack = cardFace(s, uid, undefined, undefined, 'convert')
    if (!attack.locked)
      return {
        ...view,
        target,
        rows: [
          ['나 ', guard(effects[0].value)],
          ['적 ', hit(attack.effects[0].value)],
        ],
      }
  }
  const results = effects.map((e) =>
    e.icon === 'blade' || e.icon === 'eruption' ? hit(e.value) : part(e.tone ?? 'ink', e.caption ?? e.value),
  )
  const done = (...rows: Line[]) => ({ ...view, target, rows: rows.filter((r) => r.length), context: '' })
  const first = separate(results)
  const { id, ops } = card
  const [, a, b] = ops[0]
  const d = s.dawn
  switch (id) {
    case 'KO01':
      return done(first, s.advanced?.manuscript ? [resource('원고 지우기')] : [])
    case 'MU01':
      return done(['적 하나 ', results[0]], results[1] ? ['이어서 적 전체 ', results[1]] : [])
    case 'MA01':
      return done(first, [resource('수열 ' + s.festival!.length + '칸 결산')])
    case 'MA02':
      return done(separate(results.slice().reverse()))
    case 'AR03':
    case 'HI04':
    case 'SO02':
      return done(first)
    case 'HO03':
      return done(
        [results[0], ' · ', flow('1장 뽑고'), ' ', flow('1장 버리기')],
        d?.lunch ? combine(resource('도시락 1칸 소모'), guard(b)) : [],
      )
    case 'HO19':
      return done([flow('2장까지 버리고 다시 뽑기')], ['버린 장당 ', guard(a)])
    case 'HO20':
      return done(
        ['적 전체 ', results[0], ' · ', exhaust],
        [flow('3장까지 교환'), ' · 장당 ', part('hit', '+' + b + ' 피해')],
      )
    case 'HO06':
    case 'SO07':
      return done(
        [flow('1장 버리고 ' + (id === 'HO06' ? 1 : 2) + '장 뽑기')],
        combine(
          id === 'HO06' ? d!.lunch < 2 && resource('도시락 +1') : d!.trade < 2 && resource('교역권 +1'),
          !!a && guard(a),
        ),
      )
    case 'HO11':
      return done([flow('2장 뽑고 1장 버리기')], ['버린 기본 비용 2 이상 ', guard(a)])
    case 'SO08':
      return done(first, d?.trade ? [resource('교역권 1장'), ' · ', flow('타 과목 2 할인')] : [])
    case 'ET01':
      if (d?.promise) return done(first)
      return done(
        [...first, ' · ', part('control', '이후 1장까지')],
        ['지키면 ', ...combine(d!.trust < 3 && resource('신뢰 1'), flow('다음 턴 1장 더 뽑기'))],
      )
    case 'ET02':
    case 'ET03':
    case 'ET08':
    case 'ET11':
    case 'ET12':
    case 'ET20': {
      if (d?.promise) return done(combine(...results, id === 'ET20' && exhaust))
      const [line1, line2] = (s.cards[uid].upgrade && cardUI[id].plusHand) || cardUI[id].hand
      const constraint = line1.split(' · ').slice(1).join(' · ')
      return done([...first, ' · ', ...authored(constraint)], authored(line2))
    }
  }
  const detail = context
    .split(' · ')
    .filter((x) => x && !x.endsWith(' +0'))
    .map((x) => x.replace('두 장에서 멈추면 ', '쉼표 · '))
  const prefix = card.target === 'all' && effects.some((e) => e.icon === 'eruption') ? ['적 전체 '] : []
  if (effects.some((e) => e.icon === 'eruption') && effects.some((e) => e.icon === 'blade')) {
    const entries = effects.map((e, i) => [
      e.icon === 'eruption' ? '적 전체 ' : e.icon === 'blade' ? '적 하나 ' : '',
      results[i],
    ])
    return {
      ...view,
      target,
      rows: [entries[0], entries.slice(1).flatMap((x, i) => (i ? [' · ', ...x] : x))],
      context,
    }
  }
  const main: Line = [...prefix, ...first]
  const extra = detail.map((x) => authored(ink(x)))
  if (!main.length) {
    const rows = extra.slice(0, 2)
    return {
      ...view,
      target,
      rows: rows.length ? rows : [[part('quiet', '변화 없음')]],
      context: detail.slice(2).join(' · '),
    }
  }
  if (!extra.length && results.length > 1) return done([...prefix, results[0]], separate(results.slice(1)))
  return { ...view, target, rows: compact(main, extra[0]), context: detail.slice(1).join(' · ') }
}

function discardView(s: CombatState, uid: string, view: Omit<HandView041, 'rows'>): HandView041 {
  const scrap = scrapPreview(s, uid)
  if (scrap) {
    return {
      ...view,
      active: true,
      context: '',
      target: scrap.damage ? '적 전체' : '나',
      rows: [scrap.damage ? ['모두에게 ', hit(scrap.damage)] : [guard(scrap.block)], [flow('골라 버릴 때')]],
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
  const preview = s.festival?.pending ? { ...s, festival: { ...s.festival, pending: undefined } } : s
  const face = cardFace(preview, uid, a.spend, dest, a.mode, a.waive)
  const { card, active, context } = face
  const entry = cardUI[card.id]
  const kind = cardKind(s, uid, dest, a.mode)
  const role = kind === 'BY_MODE' ? entry.role : labels[kind]
  let target = targetName(entry?.target ?? '자신')
  if (card.kind === 'BY_MODE' && kind !== 'BY_MODE') target = kind === 'ATTACK' ? '적 하나' : '나'
  if (card.id === 'TE05' && dest) target = dest === 'student' ? '나' : s.hand.includes(dest) ? '손패' : target
  const view = {
    cost: card.cost,
    role,
    target,
    kind,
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
    if (source === 'TE11' || source === 'TE07') return discardView(s, uid, view)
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
  if (card.ops[0][0] === 'ascent' || card.ops[0][0] === 'festival' || card.ops[0][0] === 'dawn')
    return ascentRows(s, uid, face, view)
  const reason = lockReason(s, face, kind)
  if (reason) return { ...view, active: false, reason, context: '', rows: [[part('quiet', reason)]] }
  if (!entry) return { ...view, rows: [[face.summary]] }
  return { ...view, rows: normalRows(s, uid, face, a, kind) }
}
