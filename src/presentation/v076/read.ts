import { comeback, type CombatState } from '../../core'
import { thirdBeat, previousCourse } from '../../core/ascent05'
import { effectiveColor06 } from '../../core/festival06'
import { unspent } from '../../content/advanced'
import type { Cut } from '../timeline'
import { isAttack076, type AttackId076 } from './ids076'
import type { Added09 } from './lesson09'
import { ink, mint, gold, coral } from './ink'

const palette: Record<string, string> = {
  BA: '#D7E6E4',
  KO: '#F2CFDF',
  MA: '#F8E9A8',
  EN: '#BDE2F7',
  SC: mint,
  TE: gold,
  MU: '#D7D1F6',
  AR: '#FFD1AE',
  PE: '#FFB6A5',
  HI: '#CCA78F',
  HO: '#FFC0C8',
  ET: '#CCDFAB',
  SO: '#A6DCE3',
}

// Only the two explicit automatic sources own a prop. Delayed damage,
// counters, poison and resonance never play the original card again.
export function signature(c: Cut) {
  const a = c.action
  if (a.type === 'CARD_PLAYED' && isAttack076(a.cardId)) return a.cardId
  if (a.type === 'TRIGGERED') {
    if (a.cardId === 'TE14' && a.cause === 'scrap') return 'TE14'
    if (a.cardId === 'TE_MU' && a.cause === 'machine') return 'TE_MU'
  }
}

// Project confirmed resources once per target. Counters in ADVANCED are
// absolute snapshots. A later refund must not cancel the visible payment.
export function readShot(id: AttackId076 | Added09, cut: Cut, before: CombatState, target: string) {
  const { entries: events, action } = cut
  const person = before.enemies.find((e) => e.instanceId === target)
  const { dawn: d, festival: f, advanced: adv, student } = before
  const start = person?.poison ?? 0
  const markers = events.filter((e) => e.type === 'ADVANCED')
  const marked = (key: string) => markers.some((e) => e.effect === key)
  const entry = (key: string) => markers.find((e) => e.effect === key)?.amount ?? 0
  const guard = events.reduce(
    (total, e) => total + (e.type === 'BLOCK_GAINED' && e.target === 'student' ? e.amount : 0),
    0,
  )
  const draw = events.filter((e) => e.type === 'DRAW').length
  const diffs = (key: string, initial: number) => {
    let prev = initial,
      spent = 0,
      gain = 0
    for (const e of markers)
      if (e.effect === key && e.amount !== undefined && (key !== 'POISON' || e.target === target)) {
        spent += Math.max(0, prev - e.amount)
        gain += Math.max(0, e.amount - prev)
        prev = e.amount
      }
    return { spent, gain }
  }
  const delta = (key: string, inc = false) =>
    events.reduce(
      (v, e) =>
        v +
        (e.type === 'RESOURCE_CHANGED' && e.resource === key && e.target === 'student'
          ? Math.max(0, (Number(e.before) - Number(e.after)) * (inc ? -1 : 1))
          : 0),
      0,
    )
  const trust = diffs('TRUST', d?.trust ?? 0),
    trade = diffs('TRADE', d?.trade ?? 0),
    lunch = diffs('LUNCH', d?.lunch ?? 0),
    poison = diffs('POISON', start)
  const prev = previousCourse(before),
    draft = adv?.manuscript,
    third = thirdBeat(before),
    series = f?.length ?? 0
  const history = (id === 'HI_SO' ? before.enemies.find((e) => e.instanceId === action.target) : person)
      ?.timeline ?? [0, 0],
    record = history[0] + history[1]
  const opening = events.some((e) => e.type === 'OPENING_CHANGED' && e.after > e.before)
  const burn = markers.some((e) => e.effect === 'BURN' && e.target === target && e.amount)
  const baseColor = f ? effectiveColor06(before, id) : undefined
  const color =
    baseColor === 'ATTACK' ? coral : baseColor === 'BLOCK' ? '#72B6E5' : baseColor === 'SKILL' ? gold : ink
  const auto = action.type === 'TRIGGERED',
    main = action.target === 'all' || action.target === target
  const mode = action.type === 'CARD_PLAYED' ? action.mode : undefined
  const up = !!(
    (action.type === 'CARD_PLAYED' ? action.upgrade : undefined) ?? before.cards[action.uid ?? '']?.upgrade
  )
  const spend = cut.spentParts || (action.type === 'CARD_PLAYED' ? (action.spend ?? 0) : 0)
  const momentum = delta('momentum'),
    hot = delta('heat')
  const c = palette[id.slice(0, 2)],
    b = palette[id.slice(3)] ?? palette[prev ?? ''] ?? c
  const v = (n = 0, ok = !!n, extra = 0) => ({ n, ok, extra })
  function branch() {
    if (before.lesson09 && !id.includes('_')) {
      const strikes = cut.hits.filter((h) => h.target === target)
      const force = strikes[0]?.raw ?? 0
      const [x, y] = before.lesson09.expression.slice(-2)
      switch (id) {
        case 'BA03':
          return v(0, opening)
        case 'KO01':
        case 'KO16':
        case 'KO19':
          return v(draw)
        case 'KO04':
          return v(strikes.length, strikes.length > 2)
        case 'KO05':
          return v(before.lesson09.lastBlock)
        case 'MA01':
          return v(2, x === 0 && y === 1)
        case 'MA05':
          return v(2, y !== undefined && x === y)
        case 'EN03':
        case 'EN06':
        case 'EN18':
          return v(delta('block'))
        case 'SC12':
          return v(hot, before.enemies.filter((enemy) => enemy.hp).length === 1)
        case 'SC20':
          return v(hot, strikes.length > 1)
        case 'PE04':
        case 'PE08':
        case 'PE14':
        case 'PE17':
          return v(momentum)
        case 'PE06':
          return v(student.lastLoss ?? 0)
        case 'PE19':
          return v(0, !!person && person.hp * 4 <= person.maxHp)
        case 'ET13':
          return v(trust.spent)
      }
      if (id.startsWith('SC')) return v(hot, !!force, delta('hp'))
      if (id.startsWith('MA')) return v(Math.min(3, before.lesson09.expression.length), !!force)
    }
    switch (id) {
      case 'BA03':
      case 'KO16':
      case 'MU18':
      case 'SC19':
      case 'SO17':
        return v(0, opening)
      case 'EN01':
      case 'AR04':
      case 'AR15':
      case 'HI11':
      case 'MU04':
      case 'PE01':
      case 'SC18':
      case 'SO02':
        return v(draw)
      case 'EN03':
      case 'EN18':
      case 'TE_EN':
        return v(delta('block'))
      case 'EN05':
      case 'KO12':
      case 'MA05':
      case 'PE06':
      case 'SO13':
      case 'SO16':
        return v(guard)
      case 'EN11':
        return v(delta('dodge'))
      case 'EN12':
        return v(Math.min(8, student.block))
      case 'EN17':
        return v(delta('dodge', true))
      case 'KO01':
      case 'KO05':
      case 'KO06':
      case 'KO13':
      case 'KO14':
      case 'KO20':
      case 'KO_EN':
      case 'AR_KO':
      case 'KO_PE':
        return v(entry('ERASE'), marked('ERASE'), student.momentum)
      case 'KO04':
        return v(entry('WRITE'))
      case 'KO09':
        return v(draft?.value)
      case 'MA01':
      case 'MA14':
      case 'HI_MA':
        return v(series)
      case 'MA03':
        return v(entry('DISCOUNT'))
      case 'MU03':
        return v(0, !!prev && prev !== 'MU', Number(adv?.lastKind === 'BLOCK'))
      case 'MU05':
        return v(0, marked('REST'))
      case 'MU07':
      case 'MU10':
      case 'AR_MU':
      case 'KO_MU':
      case 'PE_MU':
        return v(entry('ERASE'), third)
      case 'AR01':
      case 'AR16':
        return v(0, baseColor === 'ATTACK')
      case 'AR08':
        return v(0, baseColor === 'BLOCK' || baseColor === 'SKILL')
      case 'AR09':
        return v(0, baseColor === 'BLOCK')
      case 'AR20':
      case 'AR12':
      case 'HI_AR':
        return v(0, !!baseColor)
      case 'PE03':
        return v(0, comeback(student))
      case 'PE04':
      case 'PE08':
      case 'PE15':
      case 'PE18':
      case 'HI_PE':
        return v(momentum)
      case 'PE05':
        return v(delta('momentum', true))
      case 'PE14':
      case 'PE20':
        return v(0, adv?.lastKind === 'BLOCK' || d?.lastRole === 'BLOCK')
      case 'PE17':
        return v(draw, draw > 1)
      case 'SC01':
      case 'SC09':
        return v(student.heat)
      case 'SC02':
      case 'SC12':
      case 'SC10':
      case 'AR_SC':
      case 'SC_MU':
        return v(hot)
      case 'SC04':
        return v(delta('heat', true))
      case 'SC05':
      case 'EN_SC':
        return v(delta('hp'))
      case 'SC08':
        return v(student.heat, student.heat >= 2)
      case 'SC11':
      case 'SC13':
      case 'SO_SC':
        return v(0, burn)
      case 'SC14':
      case 'SC20':
        return v(0, !!person?.burn)
      case 'TE02':
      case 'TE15':
      case 'TE_MU':
      case 'HI_TE':
        return v(spend)
      case 'TE04':
        return v(delta('parts', true))
      case 'TE10':
        return v(0, !!adv?.modified)
      case 'TE14':
        return v(0, auto)
      case 'TE20':
        return v(adv?.scraps)
      case 'HI01':
      case 'HI03':
      case 'HI15':
        return v(poison.gain)
      case 'HI04':
        return v(history[0], !!record, history[1])
      case 'HI14':
      case 'HI_MU':
        return v(record, !!record, Math.max(...history))
      case 'HI05':
      case 'HI12':
      case 'HI20':
        return v(poison.spent)
      case 'HI18':
        return v(
          0,
          markers.some((e) => e.effect === 'POISON' && e.target !== target),
        )
      case 'HO02':
        return v(lunch.gain)
      case 'HO03':
      case 'HO09':
      case 'HO14':
      case 'HO13':
      case 'HO_PE':
      case 'HO_MU':
      case 'HO_TE':
        return v(lunch.spent)
      case 'HO04':
        return v(delta('energy', true))
      case 'HO08':
        return v(Math.min(d?.discards ?? 0, 2))
      case 'HO17':
        return v(d?.lunch, d?.lunch === 2)
      case 'HO20':
        return v(markers.filter((e) => e.effect === 'SCRAP').length)
      case 'ET04':
        return v(0, before.played.length === 1)
      case 'ET06':
      case 'ET14':
      case 'ET17':
      case 'ET_AR':
      case 'ET_SO':
      case 'ET_PE':
        return v(trust.spent)
      case 'ET09':
        return v(d?.trust)
      case 'SO01':
        return v(trade.gain)
      case 'SO04':
      case 'SO10':
      case 'SO14':
      case 'SO_AR':
        return v(trade.spent)
      case 'SO06':
        return v(d?.transfer)
      case 'SO11':
        return v(0, !!d?.lastSubject && d.lastSubject !== 'SO')
      case 'ET_SC':
        return v(hot, !!hot, trust.gain)
      case 'ET_MA':
        return v(series, !!trust.spent)
      case 'HI_KO':
        return v(record, marked('ERASE'))
      case 'HI_ET':
        return v(record, !!trust.spent)
      case 'HI_SC':
        return v(record, !!person?.burn)
      case 'HI_SO':
        return v(record, !!trade.spent)
      case 'HO_SC':
        return v(hot, !!hot, lunch.gain)
      case 'KO_SC':
        return v(hot, !!hot && marked('WRITE'))
      case 'MA_AR':
        return v(guard, f?.previous === 1)
      case 'MA_KO':
        return v(series, series >= 2 && !!draft, draft?.value ?? 0)
      case 'MA_MU':
        return v(series, third && !!series)
      case 'MA_PE':
        return v(series, !!momentum)
      case 'MA_SC':
        return v(series, !!hot, hot)
      case 'SC_PE':
        return v(mode === 'heal' ? delta('hp', true) : unspent(before), mode === 'heal')
      case 'SO_KO':
        return v(draft?.value, !!trade.spent)
      case 'SO_MA':
        return v(series, !!trade.spent, trade.spent)
      case 'SO_MU':
        return v(trade.spent, !!trade.spent && !!trade.gain && third)
      case 'SO_PE':
        return v(trade.spent, !!trade.spent, delta('momentum', true))
      default:
        return v()
    }
  }
  return {
    id,
    auto,
    main,
    mode,
    up,
    spend,
    baseColor,
    color,
    c,
    b,
    guard,
    draw,
    before,
    events,
    target,
    ...branch(),
  }
}
