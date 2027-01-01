import { physical09, price09 } from './lesson09'
import { row09, basic09 } from '../content/cards09'
import { effectiveCard, type Card } from '../content'
import type { CardRole, CombatState, FestivalState } from './types'
import type { Action05 } from './ascent05'
import { thirdBeat, studied093 } from './ascent05'

export function exchangeOptions06(s: CombatState) {
  const c = s.runConfig
  if (
    !s.festival?.exchange ||
    !c ||
    !s.draw.length ||
    s.played.length ||
    s.turn !== 1 ||
    s.phase !== 'PLAYER'
  )
    return []
  const reserved = new Set([c.reservedUid, c.companionUid, ...(c.reservedUids ?? [])])
  return s.hand.filter((uid) => !reserved.has(uid))
}
export function matches06(ticket: string, base: number) {
  return ticket === 'MA03' ? base === 2 : ticket === 'MA12' ? base >= 3 : ticket === 'MA17' && base >= 2
}
export function cost06(s: CombatState, uid: string) {
  if (s.lesson09) return price09(s, uid)
  const { id, upgrade, discount } = s.cards[uid]
  const base = effectiveCard(id, upgrade, undefined, s.ruleset).cost
  const off =
    s.festival?.tickets.reduce((v, key) => v + (matches06(key, base) ? (key === 'MA12' ? 2 : 1) : 0), 0) ?? 0
  return {
    base,
    paid: Math.max(0, base - off - (discount ?? 0) - (s.dawn?.nextDiscount ?? 0) - (s.dawn?.math ? 2 : 0)),
  }
}
export function target06(s: CombatState, uid: string, card: Card) {
  const f = s.festival!
  const { paid } = cost06(s, uid)
  if (s.lesson09 && (row09[card.id] || basic09(card.id))) {
    if (card.id === 'KO05' && !s.lesson09.lastBlock)
      return { ...card, kind: 'BLOCK' as const, target: 'self' as const, cost: paid }
    if (
      basic09(card.id) &&
      (!s.lesson09.v094 || physical09(s, uid)) &&
      (!s.lesson09.taped || s.lesson09.taped.uid === uid) &&
      s.lesson09.paint === 'AR16'
    )
      return card.id === 'BA02'
        ? { ...card, kind: 'ATTACK' as const, target: 'one' as const, cost: paid }
        : { ...card, kind: 'BLOCK' as const, target: 'self' as const, cost: paid }
    return { ...card, cost: paid }
  }
  if ((card.id === 'MA02' && f.previous !== 2) || (card.id === 'MA_EN' && f.length < 2))
    return { ...card, target: 'self' as const, cost: paid }
  return paid === card.cost ? card : { ...card, cost: paid }
}
export function discountTargets06(s: CombatState) {
  return s.hand.filter(
    (uid) =>
      ((s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') || s.cards[uid].id !== 'PE08') &&
      cost06(s, uid).paid > 0,
  )
}
export const settlement06 = (id: string) =>
  ['MA01', 'MA10', 'MA14', 'MA_TE', 'MA_PE', 'MA_MU', 'HI_MA', 'ET_MA', 'SO_MA'].includes(id)
export function extends06(f: FestivalState, base: number) {
  return f.end !== undefined && f.length > 0 && base === f.end + 1
}
export function color06(f: FestivalState, card: Card, chosen?: CardRole) {
  const old = f.color,
    id = card.id
  const keep =
    !!f.preserve ||
    id === 'AR06' ||
    (id === 'AR09' && old === 'BLOCK') ||
    (!!old && ['AR10', 'AR13', 'AR17', 'AR20'].includes(id))
  return keep ? old : (chosen ?? (card.kind as CardRole))
}

export interface Action06 extends Action05 {
  nextStrike093?: number
  choice?: 'MA09' | 'MA16' | 'AR07'
  others?: number
  delay?: number
  attackFirst?: boolean
  addParts?: number
  spendMomentum?: number
  momentum?: number
  dodge?: number
  preserve?: number
  nextColor?: CardRole
  ticket?: string
  discountCount?: number
  fullCounter?: number
}
const guard = (value: number) => (value ? { kind: 'BLOCK' as const, value } : undefined)
const hit = (value: number) => ({ kind: 'ATTACK' as const, value })

// All conditional amounts are read before play. A validating call and hand
// display use this same calculation without touching draws or writing state.
export function effectiveColor06(s: CombatState, id: string) {
  const f = s.festival!
  if (!s.dawn?.color) return f.color
  if (['AR01', 'AR02', 'AR04', 'AR14', 'AR16', 'AR18', 'HO_AR'].includes(id)) return 'ATTACK'
  if (['AR03', 'AR05', 'AR08', 'AR09', 'AR15', 'AR19', 'AR_EN', 'SO_AR'].includes(id)) return 'BLOCK'
  if (
    ['AR12', 'AR20', 'AR_SC', 'AR_PE', 'AR_MU', 'HI_AR', 'ET_AR'].includes(id) &&
    (f.color === 'ATTACK' || f.color === 'BLOCK')
  )
    return f.color
  return f.roles.at(-1)
}
export function action06(s: CombatState, card: Card, base: number): Action06 {
  const f = s.festival!,
    p = s.student,
    draft = s.advanced?.manuscript
  const [, a, b, c, d] = card.ops[0]
  const n = f.length,
    same = f.previous === base,
    joined = extends06(f, base),
    third = thirdBeat(s)
  const saved = f.saved + base - card.cost
  const color = effectiveColor06(s, card.id),
    red = color === 'ATTACK',
    blue = color === 'BLOCK',
    yellow = color === 'SKILL'
  const repeat = (value: number, count: number) => Array<number>(count).fill(value)
  const canReserve = !f.discounts.includes(card.id)
  switch (card.id) {
    case 'MA01':
      return { hits: [a + b * n], block: n >= 3 ? c : 0, attackFirst: true, active: !!n }
    case 'MA02':
      return { block: a, hits: same ? [b] : undefined, active: same, write: guard(a) }
    case 'MA03':
      return { hits: [a], ticket: canReserve ? card.id : undefined, write: hit(a) }
    case 'MA04':
      return { hits: [a], write: hit(a) }
    case 'MA05':
      return { hits: [a], block: same ? b : 0, attackFirst: true, active: same, write: hit(a) }
    case 'MA06':
      return { block: a + Math.min(c, b * saved), active: !!saved }
    case 'MA07':
      return { block: a, draw: joined ? b : 0, active: joined, write: guard(a) }
    case 'MA08':
      return { hits: repeat(a, same ? 2 : 1), active: same }
    case 'MA09':
      return { draw: a, choice: 'MA09' }
    case 'MA10':
      return { block: a + n * b, active: !!n }
    case 'MA11':
      return { draw: a, block: same ? b : 0, active: same }
    case 'MA12':
      return { draw: a, ticket: card.id }
    case 'MA13':
      return { hits: repeat(a, b + Math.min(c, saved)), active: !!saved }
    case 'MA14':
      return { all: [a + b * n], draw: n >= 3 ? c : 0, attackFirst: true, active: !!n }
    case 'MA15':
      return { block: a, delay: same ? b : 0, active: same, write: guard(a) }
    case 'MA16':
      return { draw: a, choice: joined ? undefined : 'MA16', block: b, active: joined, write: guard(b) }
    case 'MA17':
      return { block: a, ticket: canReserve ? card.id : undefined, write: guard(a) }
    case 'MA18':
      return { all: repeat(a, same ? 2 : 1), active: same }
    case 'MA19':
      return { block: a, all: joined ? [b] : undefined, active: joined, write: guard(a) }
    case 'MA20':
      return { draw: a, discountCount: b }
    case 'AR01':
      return { hits: [a + (red ? b : 0)], active: red }
    case 'AR02':
      return { block: a, all: red ? [b] : undefined, active: red, write: guard(a) }
    case 'AR03':
      return { block: a + (blue ? b : 0), active: blue }
    case 'AR04':
      return { hits: [a], attackFirst: true, draw: red ? b : 0, active: red, write: hit(a) }
    case 'AR05':
      return {
        hits: [a],
        attackFirst: true,
        block: blue ? b : 0,
        others: yellow ? c : 0,
        active: blue || yellow,
      }
    case 'AR06':
      return { draw: a, block: b, preserve: f.color ? 1 : 0, write: guard(b) }
    case 'AR07':
      return { draw: a, block: b, choice: f.preserve ? undefined : 'AR07', write: guard(b) }
    case 'AR08':
      return { all: [a + (blue || yellow ? b : 0)], active: blue || yellow }
    case 'AR09':
      return { hits: [a], write: hit(a), active: blue }
    case 'AR10':
      return { block: a, write: guard(a) }
    case 'AR11':
      return { draw: a, block: yellow ? b : 0, active: yellow }
    case 'AR12':
    case 'AR20':
      return {
        hits: [a + (red ? b : 0)],
        block: blue ? c : 0,
        draw: yellow ? d : 0,
        attackFirst: true,
        active: !!f.color,
      }
    case 'AR13':
      return { block: a, nextColor: f.color, write: guard(a) }
    case 'AR14':
      return { all: repeat(a, red ? 2 : 1), active: red }
    case 'AR15':
      return { hits: [a], draw: blue ? b : 0, attackFirst: true, active: blue, write: hit(a) }
    case 'AR16':
      return { hits: repeat(a, red ? 4 : 2), active: red }
    case 'AR17':
      return { draw: a, preserve: f.color ? 2 : 0 }
    case 'AR18':
      return {
        block: a,
        all: red ? [b] : undefined,
        draw: yellow ? c : 0,
        active: red || yellow,
        write: guard(a),
      }
    case 'AR19':
      return { block: a, delay: blue ? b : 0, active: blue, write: guard(a) }
    case 'MA_KO':
      return { hits: [a + (n >= 2 ? Math.min(b, draft?.value ?? 0) : 0)], active: n >= 2 && !!draft }
    case 'MA_EN':
      return {
        block: a,
        hits: n >= 2 ? [Math.min(b, Math.floor((p.block + a) / 2))] : undefined,
        active: n >= 2,
      }
    case 'MA_SC':
      return { heat: Math.min(n, p.heat), hits: repeat(a, b + Math.min(n, p.heat)) }
    case 'MA_TE':
      return { block: a, addParts: Math.min(n, b, (s.lesson09 ? 6 : 4) - p.parts) }
    case 'MA_PE':
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
        return { hits: [a + b * n + (studied093(s, 'PE') ? 6 : 0)] }
      return { hits: [a + b * n + (p.momentum ? c : 0)], spendMomentum: p.momentum ? 1 : 0 }
    case 'MA_MU':
      return { hits: [a + b * n], active: third && !!n }
    case 'AR_KO':
      return {
        hits: [a + (draft?.kind === 'BLOCK' ? b : 0)],
        erase: draft,
        block: draft?.kind === 'ATTACK' ? b : 0,
        attackFirst: true,
      }
    case 'AR_EN':
      return { block: a, fullCounter: blue ? b : 0 }
    case 'AR_SC':
      return {
        heat: p.heat && (red || blue) ? 1 : 0,
        hits: [a + (red && p.heat ? b : 0)],
        block: blue && p.heat ? b : 0,
        attackFirst: true,
      }
    case 'AR_TE':
      return { block: a, parts: f.color && p.parts ? 1 : 0, preserve: f.color && p.parts ? 1 : 0 }
    case 'AR_PE':
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
        return { block: a, nextStrike093: red ? 4 : 0, dodge: blue ? 1 : 0 }
      return {
        block: a,
        momentum: red ? Math.min((s.lesson09 ? 4 : 3) - p.momentum, b) : 0,
        dodge: blue ? c : 0,
      }
    case 'AR_MU':
      return {
        hits: [a + (red ? b * (third ? 2 : 1) : 0)],
        block: blue ? b * (third ? 2 : 1) : 0,
        draw: yellow ? (third ? 2 : 1) : 0,
        attackFirst: true,
      }
    case 'MA_AR':
      return {
        hits: [a + (f.previous === 1 ? b : 0)],
        block: f.roles.at(-1) === 'BLOCK' ? c : 0,
        attackFirst: true,
      }
    default:
      throw new RangeError('미등록 축제 카드 ' + card.id)
  }
}
