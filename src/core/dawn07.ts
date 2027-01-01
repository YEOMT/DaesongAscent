import type { Card } from '../content'
import type { CombatState, Enemy, FestivalState } from './types'
import type { Action06 } from './festival06'
import { thirdBeat, studied093 } from './ascent05'
import { effectiveColor06 } from './festival06'
import { plan } from './intent'

export interface Action07 extends Action06 {
  poison?: number
  poisonOthers?: number
  killPoison?: number
  spend?: number
  individual?: { target: string; hit: number; spend: number }[]
  store?: boolean
  fill?: number
  lunch?: number
  reserveLunch?: number
  refund?: boolean
  trust?: number
  reward?: number
  promise?: number
  reduce?: number
  counterHit?: number
  counterGuard?: number
  trade?: number
  issue?: number
  transfer?: number
  destroy?: number
  market?: number
  openingOthers?: boolean
  burn?: number
  discount?: number
  stop?: boolean
  select?: NonNullable<FestivalState['pending']>['kind']
}
export const history = (e?: Enemy) => (e?.timeline?.[0] ?? 0) + (e?.timeline?.[1] ?? 0)
const hits = (n: number, count: number) => Array<number>(count).fill(n)
// All reads here are pre-payment. A card cannot count its own transfer,
// poison grant, subject switch or charge toward a conditional cost.
export function action07(s: CombatState, card: Card, e?: Enemy): Action07 {
  const d = s.dawn!,
    p = s.student,
    f = s.festival!,
    draft = s.advanced?.manuscript
  const { lunch: l, trust: t, trade: r } = d
  const [, a, b, c] = card.ops[0],
    id = card.id
  const live = s.enemies.filter((x) => x.hp),
    many = live.length > 1
  const rev = s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
  const h = rev ? (e?.poison ?? 0) : history(e),
    both = !!e?.timeline?.every(Boolean),
    poison = e?.poison ?? 0
  const turn = s.played.length + 1,
    third = thirdBeat(s)
  const changed = !!d.lastSubject && d.lastSubject !== 'SO'
  const color = effectiveColor06(s, id),
    red = color === 'ATTACK',
    blue = color === 'BLOCK'
  const room = s.ruleset === 'run-0.9.4' ? Math.max(0, Math.min(3 - l, p.energy - card.cost)) : 3
  const refund = !!l && !d.refund && p.energy - card.cost < 7
  const n = f.length,
    available = () => !!e && plan(s, e).hits.some((x) => x > 0)
  switch (id) {
    case 'HI01':
      return { hits: [a], poison: b }
    case 'HI02':
      return { block: a, poison: b }
    case 'HI03':
      return { all: [a], poison: b }
    case 'HI04':
      return { hits: [a + Math.min(b, h)], active: !!h }
    case 'HI05': {
      const spend = Math.min(a, poison)
      return { hits: spend ? [b * spend] : [], spend }
    }
    case 'HI06':
      return { hits: [a], others: Math.min(h, b) }
    case 'HI07':
      return { block: a + (both ? b : 0), active: both }
    case 'HI08':
      return { poison: a, draw: poison ? 1 : 0, active: !!poison }
    case 'HI09':
      return { block: a, poisonOthers: poison && many ? b : 0 }
    case 'HI10': {
      const spend = Math.min(poison, b)
      return { block: a + spend * c, spend }
    }
    case 'HI11':
      return { hits: [a], draw: h ? 1 : 0, poison: h ? 1 : 0, active: !!h }
    case 'HI12': {
      const spend = Math.min(poison, b)
      return { hits: [a, ...hits(c, spend)], spend }
    }
    case 'HI13':
      return {
        block: a,
        individual: live.map((x) => ({ target: x.instanceId, hit: Math.min(history(x), b), spend: 0 })),
      }
    case 'HI14':
      return { hits: hits(a + Math.min(h, b), both ? 2 : 1), active: !!h }
    case 'HI15':
      return { poison: a }
    case 'HI16':
      return { draw: 2, block: both ? a : 0, active: both }
    case 'HI17':
      return { poison: a, opening: poison ? 1 : 0, active: !!poison }
    case 'HI18':
      return { hits: [a], killPoison: b }
    case 'HI19':
      return { block: a, delay: Math.min(h, b), active: !!h }
    case 'HI20':
      return {
        individual: live.map((x) => {
          const spend = Math.min(b, x.poison ?? 0)
          return { target: x.instanceId, hit: a + spend * c, spend }
        }),
      }
    case 'HO01':
      return { block: a, store: true }
    case 'HO02':
      return { hits: [a], fill: d.filled.includes(id) ? 0 : 1 }
    case 'HO03':
      return { hits: [a], draw: 1, select: id, block: l ? b : 0, lunch: l ? 1 : 0 }
    case 'HO04':
      return { hits: [a], refund, lunch: refund ? 1 : 0 }
    case 'HO05':
      return { block: a + b * l, hits: l === 2 ? [c] : [], lunch: l }
    case 'HO06':
      return { block: a, draw: 1, fill: 1, select: id }
    case 'HO07':
      return { block: a, draw: l ? 1 : 0, active: !!l }
    case 'HO08':
      return { hits: [a + Math.min(2, d.discards) * b], active: !!d.discards }
    case 'HO09':
      return { hits: [a + b * l], lunch: l }
    case 'HO10':
      return { draw: a, store: true }
    case 'HO11':
      return { draw: 2, select: id }
    case 'HO12':
      return { fill: a, draw: 2 }
    case 'HO13':
      return { hits: hits(a, 2 + l), lunch: l }
    case 'HO14':
      return { all: [a + b * l], block: l * c, lunch: l, attackFirst: true }
    case 'HO15':
      return { block: a, refund, lunch: refund ? 1 : 0 }
    case 'HO16':
      return { block: a, fill: d.discards && !d.filled.includes(id) ? 1 : 0 }
    case 'HO17':
      return { hits: [a + (l === 2 ? b : 0)], active: l === 2 }
    case 'HO18':
      return { block: a, reserveLunch: 2 }
    case 'HO19':
      return { select: id }
    case 'HO20':
      return { all: [a], select: id }
    case 'ET01':
    case 'ET11':
    case 'ET20':
      return { block: a, promise: 1 }
    case 'ET02':
    case 'ET12':
      return { hits: [a], promise: b }
    case 'ET03':
      return { hits: [a], promise: 1 }
    case 'ET04':
      return { hits: [a + (turn === 2 ? b : 0)], active: turn === 2 }
    case 'ET05':
      return t && available() ? { block: a, trust: 1, reduce: b } : { block: a }
    case 'ET06':
      return { all: [a + b * t], trust: t }
    case 'ET07':
      return { block: a + (t ? b : 0), active: !!t }
    case 'ET08':
      return { draw: 1, promise: a }
    case 'ET09':
      return { hits: [a + t * b], active: !!t }
    case 'ET10':
      return { draw: 1, trust: t ? 1 : 0, opening: t ? 1 : 0, block: a }
    case 'ET13':
      return t && available() && !d.counters[e!.instanceId]
        ? { block: a, trust: 1, counterHit: b }
        : { block: a }
    case 'ET14':
      return { trust: t, hits: [a, ...hits(b, t)], draw: t === 3 ? 1 : 0 }
    case 'ET15':
      return { block: a + (turn === 1 ? b : 0), active: turn === 1 }
    case 'ET16':
      return { draw: 1, block: d.promise?.broken ? a : 0, active: d.promise?.broken }
    case 'ET17':
      return t && e?.block ? { trust: 1, destroy: Math.min(b, e.block), hits: [a] } : { hits: [a] }
    case 'ET18':
      return { draw: a + t, active: !!t }
    case 'ET19':
      return { block: a, trust: t, hits: t ? [t * b] : [] }
    case 'SO01':
      return { hits: [a], issue: d.issued ? 0 : 1 }
    case 'SO02':
      return { hits: [a], draw: changed ? 1 : 0, active: changed }
    case 'SO03':
      return { block: a + Math.min(b, e?.block ?? 0), transfer: b }
    case 'SO04':
      return { hits: [a], trade: r, block: r * b, attackFirst: true }
    case 'SO05':
      return { block: a + (changed ? b : 0), draw: 1, active: changed }
    case 'SO06':
      return { hits: [a + (d.transfer ? b : 0)], active: !!d.transfer }
    case 'SO07':
      return { block: a, draw: 2, issue: 1, select: id }
    case 'SO08':
      return { draw: 1, block: a, select: r ? id : undefined }
    case 'SO09':
      return { block: a + live.reduce((v, x) => v + Math.min(b, x.block), 0), transfer: b }
    case 'SO10':
      return { hits: hits(a, r ? 2 : 1), trade: r ? 1 : 0 }
    case 'SO11':
      return { hits: [a], nextDraw: changed ? 1 : 0, active: changed }
    case 'SO12':
      return { issue: 2, draw: 1, block: a }
    case 'SO13':
      return { transfer: b, block: Math.min(b, e?.block ?? 0), hits: [a] }
    case 'SO14':
      return { trade: r, all: [a + b * r], draw: r === 2 ? 1 : 0 }
    case 'SO15':
      return { block: a, issue: turn === 1 ? 1 : 0 }
    case 'SO16':
      return { hits: [a], block: d.changed ? b : 0, active: !!d.changed, attackFirst: true }
    case 'SO17':
      return { hits: [a], openingOthers: !!e?.openingTurns }
    case 'SO18':
      return { block: a, delay: Math.min(b, d.transfer) }
    case 'SO19':
      return { draw: 1 + r, trade: r, block: b * r }
    case 'SO20':
      return { market: a }
    case 'HI_KO':
      if (rev) return { hits: [a + (studied093(s, 'KO') ? Math.min(b, h) : 0)] }
      return draft && h ? { hits: [a + Math.min(b, h)], erase: draft } : { hits: [a] }
    case 'HI_MA':
      return { hits: [a], poison: n }
    case 'HI_EN':
      if (rev) return { block: a + Math.min(b, h), active: h > 0 }
      return { block: a + (both ? Math.min(b, h) : 0), active: both }
    case 'HI_SC':
      if (rev) return { hits: [a + Math.min(b, h)], poison: p.heat ? c : 0, active: !!p.heat }
      return { hits: [a + Math.min(b, h)], poison: e?.burn ? c : 0, active: !!h }
    case 'HI_TE':
      return { all: [a], parts: p.parts ? 1 : 0, poison: p.parts ? b : 0 }
    case 'HI_AR':
      return { hits: [a], block: blue ? c : 0, poison: red ? b : 0, attackFirst: true }
    case 'HI_MU': {
      const extra = third ? Math.min(b, rev ? h : Math.max(...(e?.timeline ?? [0]))) : 0
      return { hits: extra ? [a, a, extra] : [a, a], active: !!extra }
    }
    case 'HI_PE':
      if (rev) return { hits: [a + (studied093(s, 'PE') ? 6 : 0)], block: poison ? c : 0, attackFirst: true }
      return {
        hits: [a + p.momentum * b],
        spendMomentum: p.momentum,
        block: poison ? c : 0,
        attackFirst: true,
      }
    case 'HO_KO':
      return draft && (l < (s.lesson09 ? 3 : 2) || draft.kind === 'ATTACK')
        ? { block: a, erase: draft, fill: Math.min(room, 1), hits: draft.kind === 'ATTACK' ? [b] : [] }
        : { block: a }
    case 'HO_MA':
      return { block: a, lunch: l ? 1 : 0, discount: l ? b : 0 }
    case 'HO_EN':
      return { block: a, lunch: l ? 1 : 0, delay: l ? b : 0 }
    case 'HO_SC':
      return { all: [a + (p.heat ? b : 0)], heat: p.heat ? 1 : 0, fill: p.heat && room ? 1 : 0 }
    case 'HO_TE':
      return p.parts && l ? { hits: hits(a, 4), lunch: 1, parts: 1 } : { hits: [a, a] }
    case 'HO_AR':
      return {
        block: a,
        hits: red && l ? [b] : [],
        lunch: red && l ? 1 : 0,
        fill: color === 'SKILL' && room ? 1 : 0,
      }
    case 'HO_MU':
      return { hits: hits(a, third && l ? 5 : 3), lunch: third && l ? 1 : 0 }
    case 'HO_PE':
      if (rev)
        return { hits: [a], lunch: l ? 1 : 0, block: l ? 5 : 0, nextStrike093: l ? 4 : 0, attackFirst: true }
      return {
        hits: [a],
        lunch: l ? 1 : 0,
        block: l ? c : 0,
        momentum: l ? Math.min(b, (s.lesson09 ? 4 : 3) - p.momentum) : 0,
        attackFirst: true,
      }
    case 'ET_KO':
      return draft && (t < 3 || draft.kind === 'BLOCK')
        ? { block: a + (draft.kind === 'BLOCK' ? b : 0), erase: draft, reward: 1 }
        : { block: a }
    case 'ET_MA':
      return n >= 2 && t
        ? { hits: [a + c], block: b + c, trust: 1, attackFirst: true }
        : { hits: [a], block: b, attackFirst: true }
    case 'ET_EN':
      return t && !d.fullCounter ? { block: a, trust: 1, counterGuard: b } : { block: a }
    case 'ET_SC':
      return {
        hits: [a],
        block: p.heat ? b : 0,
        heat: p.heat ? 1 : 0,
        reward: d.promise && !d.promise.broken ? 1 : 0,
        attackFirst: true,
      }
    case 'ET_TE':
      return {
        block: a + (p.parts === (s.lesson09 ? 6 : 4) ? c : 0),
        trust: p.parts < (s.lesson09 ? 6 : 4) && t ? 1 : 0,
        addParts: t ? Math.min((s.lesson09 ? 6 : 4) - p.parts, b) : 0,
      }
    case 'ET_AR':
      return {
        hits: [a + (blue && t ? b : 0)],
        block: red ? c : 0,
        trust: blue && t ? 1 : 0,
        attackFirst: true,
      }
    case 'ET_MU':
      return { block: a, stop: turn === 2 }
    case 'ET_PE':
      if (rev) return t && studied093(s, 'PE') ? { hits: [a, a], trust: 1, draw: 1 } : { hits: [a] }
      return t && p.momentum ? { hits: [a, a], spendMomentum: 1, trust: 1, draw: 1 } : { hits: [a] }
    case 'SO_KO':
      return r && draft ? { hits: [a + Math.min(b, draft.value)], trade: 1 } : { hits: [a] }
    case 'SO_MA': {
      const trade = Math.min(Math.floor(n / 2), r)
      return { hits: [a + trade * b], trade }
    }
    case 'SO_EN':
      return r ? { block: a, hits: [Math.min(b, Math.floor((p.block + a) / 2))], trade: 1 } : { block: a }
    case 'SO_SC':
      return p.heat && r ? { all: [a], heat: 1, trade: 1, burn: b } : { all: [a] }
    case 'SO_TE': {
      const trade = Math.min(
        2,
        r,
        Math.max(
          (s.lesson09 ? 6 : 4) - p.parts,
          Math.min(10 - s.hand.length, s.draw.length + s.discard.length),
        ),
      )
      return { block: a, trade, draw: trade, addParts: Math.min((s.lesson09 ? 6 : 4) - p.parts, trade) }
    }
    case 'SO_AR':
      return {
        all: [a],
        trade: Math.min(r, 2),
        block: Math.min(r, 2) * b,
        draw: blue ? 1 : 0,
        attackFirst: true,
      }
    case 'SO_MU':
      return { hits: hits(a, r ? 3 : 2), trade: r ? 1 : 0, issue: r && third ? 1 : 0 }
    case 'SO_PE':
      if (rev)
        return { hits: [a], trade: r && many ? 1 : 0, others: r && many ? b : 0, nextStrike093: many ? 0 : 4 }
      return {
        hits: [a],
        trade: r && many ? 1 : 0,
        others: r && many ? b : 0,
        momentum: many ? 0 : Math.min((s.lesson09 ? 4 : 3) - p.momentum, 2),
      }
    case 'HI_HO':
      return { block: a, lunch: l ? 1 : 0, poison: l ? 2 * b : b }
    case 'HI_ET':
      return { hits: [a], trust: t && h ? 1 : 0, block: t ? Math.min(h, b) : 0, attackFirst: true }
    case 'HI_SO':
      return { hits: [a], trade: r && h && many ? 1 : 0, others: r ? Math.min(h, b) : 0 }
    case 'HO_ET':
      return { block: a, hits: l ? [l * b] : [], lunch: l, reward: l >= 2 ? 1 : 0 }
    case 'HO_SO': {
      const trade = Math.min(r, 2, room, (s.lesson09 ? 3 : 2) - l)
      return { block: a, trade, fill: trade, draw: l === (s.lesson09 ? 3 : 2) ? 1 : 0 }
    }
    case 'ET_SO':
      return t && r ? { all: [a, a], trust: 1, trade: 1 } : { all: [a] }
    default:
      throw new RangeError('미등록 졸업 카드 ' + id)
  }
}
