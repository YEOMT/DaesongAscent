import { canDiscount094, energy094, price094 } from './economy094'
import { row092 } from '../content/cards092'
import { selection092, societyCard092 } from './society092'
import { bonusEnergy091, has091, giftPrice091 } from './gifts091'
import { ordinaryDiscount091 } from './ordinary091'
import { effectiveCard } from '../content'
import { basic09, paint09, row09 } from '../content/cards09'
import type { CombatState, Enemy, CombatEvent, PlayCommand, ErrorCode } from './types'
import { canRespond09 } from './responses09'

export interface Actions09 {
  poison: (e: Enemy, n: number) => void
  relic: (id: string) => boolean
  s: CombatState
  events: CombatEvent[]
  uid: string
  change: (
    resource: 'dodge' | 'amplifiable' | 'attackLocked' | 'energy' | 'hp' | 'heat' | 'parts' | 'momentum',
    n: number | boolean,
  ) => void
  block: (n: number, direct?: boolean) => void
  hit: (n: number, e?: Enemy) => void
  spendBlock: (n: number) => void
  auto: (e: Enemy, n: number, cause: 'counter' | 'machine' | 'poison' | 'relic', uid?: string) => void
  marker: (effect: string, n: number, target?: string) => void
  trust: (delta: number) => void
  nextEnergy: (n: number) => void
  nextDraw: (n: number) => void
  draw: (n: number) => string[]
  delay: (n: number) => void
  choose: (kind: string, candidates: string[], min?: number, max?: number) => void
  paintPoison: (e: Enemy, n: number) => void
}
export interface Action09 extends Actions09 {
  direct: (e: Enemy, n: number, i: number) => void
  hold: (uid: string) => void
  credit: (n: number) => void
  food: (n: number) => void
  payment: (uid: string, n: number) => void
}
export type Echo09 = { id: string; excluded?: boolean; attack?: number; block?: number; target?: string }
export type Selection09 = {
  plan092?: import('./society092').Plan092
  kind: string
  candidates: string[]
  min: number
  max: number
}
export interface Lesson09 {
  v094?: boolean
  society092?: import('./society092').Society092
  science092?: {
    last: number
    total: number
    balance: number
    insulation: number
    ribbon: number
    settled: number
    guard?: number
  }
  beat: number
  turn: Record<string, number>
  bank: Record<string, number>
  vote?: string
  pending?: Selection09
  expression: number[]
  waitingUid093?: string
  lastBlock: number
  records: Echo09[]
  previous: string[]
  thrown: string[]
  returned: string[]
  fresh: string[]
  marks: Record<string, string>
  devices: { uid: string; remaining: number; power: number; target?: string }[]
  paint?: string
  palette: string[]
  taped?: { paint: string; uid: string; up?: number }
  stored: { uid: string; off: number; kind: string }[]
  stash: string[]
  copies: Record<string, number>
  fixed: Record<string, number>
  shifted: Record<string, number>
  encore?: Echo09
  promise?: string
  source?: string
  target?: string
}
export function lesson09(): Lesson09 {
  return {
    beat: 1,
    turn: {},
    bank: {},
    expression: [],
    lastBlock: 0,
    records: [],
    previous: [],
    thrown: [],
    returned: [],
    fresh: [],
    marks: {},
    devices: [],
    palette: [],
    stored: [],
    stash: [],
    copies: {},
    fixed: {},
    shifted: {},
  }
}
export function beat09(l: Lesson09) {
  if (l.turn.MU13 || l.turn.forceBeat094) return 3
  return l.turn.MU12 && l.beat > 1 ? 5 - l.beat : l.beat
}
export const physical09 = (s: CombatState, uid: string) => !Object.hasOwn(s.lesson09!.copies, uid)
export const original09 = (s: CombatState, uid: string) => physical09(s, uid) && !!row09[s.cards[uid].id]
export function face09(s: CombatState, uid: string) {
  const { id, upgrade } = s.cards[uid]
  const c = effectiveCard(id, upgrade, undefined, s.ruleset)
  return (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
    id === 'KO05' &&
    s.lesson09!.lastBlock > 0
    ? { ...c, kind: 'ATTACK' as const, target: 'one' as const }
    : c
}
export function price09(
  s: CombatState,
  uid: string,
): {
  base: number
  paid: number
  discount?: number
  due?: number
  blood?: number
  social092?: boolean
  source094?: string
} {
  if (s.ruleset === 'run-0.9.4') return price094(s, uid)
  const l = s.lesson09!,
    t = l.turn,
    c = face09(s, uid)
  const id = c.id,
    ba = basic09(id),
    subject = id.slice(0, 2),
    atk = c.kind === 'ATTACK'
  if (s.ruleset === 'run-0.9.3' && id === 'PE08') {
    const x = s.student.energy
    return { base: x, paid: x, due: x, discount: 0 }
  }
  const base = l.fixed[uid] ?? l.copies[uid] ?? Math.max(0, c.cost - (l.bank['sanded/' + uid] || 0))
  const discounts =
    (ba
      ? ((!l.taped || l.taped.uid === uid) && l.paint === 'AR15' ? l.turn.AR15 || 1 : 0) +
        (t.MU04 || 0) +
        (t.MU17 || 0) +
        (t.HO12 || 0) +
        Number(!!t.SO09)
      : 0) +
    (subject === 'SC' ? t.SC17 || 0 : 0) +
    (subject === 'MA' && atk ? (t.MA12 || 0) + (t.exchange093 || 0) : 0) +
    (beat09(l) === 3 && subject !== 'MU' && original09(s, uid) ? t.MU19 || 0 : 0) +
    (ba || (original09(s, uid) && subject !== 'SO') ? t.transfer || 0 : 0) +
    (t.nextOff || 0) +
    (t['pass093/' + uid] || 0) +
    (s.cards[uid].discount ?? 0) +
    (s.dawn?.nextDiscount ?? 0) +
    (s.dawn?.math ? 2 : 0)
  if (s.gifts091) return giftPrice091(s, uid, base, discounts + ordinaryDiscount091(s, uid))
  return { base, paid: t.ET14 ? 0 : Math.max(0, base - discounts) }
}
export const hp09: Record<string, number> = {
  SC01: 6,
  SC02: 3,
  SC03: 2,
  SC04: 3,
  SC05: 2,
  SC08: 4,
  SC09: 2,
  SC11: 2,
  SC12: 10,
  SC13: 4,
  SC14: 2,
  SC16: 3,
  SC18: 4,
  SC19: 3,
  SC20: 6,
}
export function hpCost09(s: CombatState, id: string) {
  if (s.lesson09?.v094) return id === 'SC01' ? 4 : id === 'SC12' ? 8 : id === 'SC20' ? 5 : undefined
  return (s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && row092[id]
    ? row092[id].hpCost
    : hp09[id]
}
export const heat09: Record<string, number> = { SC02: 1, SC07: 2, SC12: 3, SC17: 1, SC19: 2 }
export const parts09: Record<string, number> = {
  TE03: 1,
  TE04: 1,
  TE06: 3,
  TE08: 2,
  TE12: 2,
  TE14: 1,
  TE15: 2,
  TE18: 1,
  TE20: 2,
}
export const trade09: Record<string, number> = {
  SO04: 1,
  SO09: 1,
  SO11: 1,
  SO13: 2,
  SO16: 1,
  SO17: 1,
  SO18: 2,
  SO20: 2,
}
export const momentum09: Record<string, number> = { PE02: 2, PE13: 1, PE18: 2, PE20: 3 }
export const device09: Record<string, number> = {
  TE02: 2,
  TE03: 3,
  TE04: 2,
  TE06: 3,
  TE08: 3,
  TE12: 3,
  TE14: 2,
}
export const subject09 = (s: CombatState, u: string) =>
  original09(s, u) ? s.cards[u].id.slice(0, 2) : basic09(s.cards[u].id) ? 'BA' : ''
export function basicInk094(s: CombatState, uid: string) {
  const l = s.lesson09!
  if (!l.v094 || !basic09(s.cards[uid].id) || !physical09(s, uid) || (l.taped && l.taped.uid !== uid))
    return false
  return l.paint === 'AR03' || (s.cards[uid].id !== 'BA02' && (l.paint === 'AR01' || l.paint === 'AR02'))
}

export function basicAdd094(s: CombatState, uid: string) {
  if (!s.lesson09?.v094 || !basic09(s.cards[uid].id) || !physical09(s, uid)) return 0
  const t = s.lesson09.turn
  return t.ethics094 ? 5 : t.home094 ? 4 : 0
}

export function lunchChoices094(s: CombatState, uid: string) {
  const id = s.cards[uid].id
  if (!s.lesson09?.v094 || (id !== 'HO01' && id !== 'HO19')) return []
  const left = s.student.energy - price09(s, uid).paid
  return [1, 2, 3].slice(0, Math.max(0, Math.min(left, id === 'HO01' ? 2 : 3, 3 - s.dawn!.lunch)))
}

// The warning assumes no further spending. Project queued bonuses on a local
// gift ledger so reading a card cannot redeem a per-turn or per-battle trigger.
export function overflow094(s: CombatState, uid: string, amount = 0) {
  if (!s.lesson09?.v094 || !s.gifts091) return 0
  const id = s.cards[uid].id
  const left = s.student.energy - price09(s, uid).paid
  if (id === 'SO12') return Math.max(0, left + 3 - 7)
  if (!['HO01', 'HO14', 'HO19'].includes(id)) return 0
  const next = s.turn + 1
  const g = s.gifts091
  const after = {
    ...s,
    gifts091: { ...g, played: g.played + 1, counts: { ...g.counts }, last: { ...g.last } },
  }
  const fuel =
    energy094(s.runConfig?.focus094, next) +
    bonusEnergy091(after, next) +
    (s.advanced?.nextEnergy ?? 0) +
    (s.turn === 1 ? (s.runConfig?.effects?.energy2 ?? 0) : 0)
  const carry = has091(s, 'R80') ? Math.min(2, Math.max(0, left - amount)) : 0
  const due = (s.lesson09.bank['due/' + next] || 0) + (s.lesson09.bank['HO14/' + next] || 0)
  const queued = amount + s.dawn!.lunch + due + Number(id === 'HO14')
  return Math.min(queued, Math.max(0, fuel + carry + queued - 7))
}

export function validSharing094(s: CombatState, uids: string[], uid = s.lesson09?.source) {
  return !s.lesson09?.v094 || !!(uid && s.cards[uid].upgrade) || uids.some((u) => canDiscount094(s, u))
}

export function picks09(s: CombatState, id: string, source: string) {
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id === 'MA15') return undefined
  const l = s.lesson09!,
    hand = s.hand.filter((u) => u !== source),
    isBasic = (u: string) => basic09(s.cards[u].id),
    ba = hand.filter((u) => isBasic(u) && (!l.v094 || physical09(s, u))),
    raw = ba.filter((u) => !l.marks[u] && physical09(s, u))
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id.startsWith('PE')) {
    const fixed = (u: string) => physical09(s, u) && s.cards[u].id !== 'PE08'
    if (id === 'PE17')
      return s.discard.filter((u) => {
        const original = s.runConfig?.deck.find((card) => card.uid === u)
        return (
          fixed(u) &&
          !s.cards[u].exhaust &&
          !original?.temporary &&
          !original?.copiedFrom &&
          s.played.includes(u) &&
          !!l.turn['attack093/' + u]
        )
      })
    if (id === 'PE13' || id === 'PE15')
      return hand.filter((u) => {
        if (!fixed(u) || face09(s, u).kind !== 'ATTACK') return false
        if (id === 'PE13') return !!l.v094 || price09(s, u).paid > 0
        return (
          price09(s, u).base > 0 &&
          !s.cards[u].held &&
          !l.stored.some((r) => r.uid === u) &&
          !s.gifts091?.stored.includes(u) &&
          !s.gifts091?.selected.B20?.includes(u)
        )
      })
    return
  }
  const other = (u: string) => original09(s, u) && !s.cards[u].id.startsWith('SO')
  const stack = [...s.discard, ...s.draw],
    prior = l.records
      .map((x) => x.id.slice(0, 2))
      .filter((x) => x !== 'BA')
      .at(-1)
  switch (id) {
    case 'KO03':
    case 'KO15':
    case 'KO16':
    case 'MA15':
    case 'HO03':
    case 'HO18':
    case 'HO20':
    case 'AR10':
    case 'SO03':
      return hand.filter(
        (u) => physical09(s, u) || (id === 'KO16' && !l.v094) || ['KO03', 'SO03', 'MA15'].includes(id),
      )
    case 'KO06':
    case 'HO09':
      return l.thrown.filter((u) => s.discard.includes(u) && !l.returned.includes(u))
    case 'MA03':
      return hand.filter(
        (u) => face09(s, u).cost === 2 && (!l.v094 || (physical09(s, u) && canDiscount094(s, u))),
      )
    case 'MA04':
    case 'TE01':
    case 'TE17':
    case 'HO07':
    case 'HO08':
    case 'HO15':
    case 'AR19':
    case 'SO01':
    case 'SO06':
      return ba.filter((u) => physical09(s, u))
    case 'MA09':
      return ba.filter((u) => physical09(s, u) && face09(s, u).cost === 2)
    case 'MA17':
    case 'PE10':
    case 'PE13':
      return hand.filter(
        (u) =>
          face09(s, u).kind === 'ATTACK' &&
          (id !== 'MA17' ||
            (face09(s, u).cost === 3 &&
              (!l.v094 || (physical09(s, u) && (l.expression.at(-1) === 1 || canDiscount094(s, u)))))) &&
          (id !== 'PE13' || price09(s, u).paid > 0),
      )
    case 'TE05':
    case 'TE19':
      return raw.filter((u) => !l.v094 || id !== 'TE19' || face09(s, u).cost >= 2)
    case 'TE13':
      return raw.filter((u) => s.cards[u].id === 'BA02')
    case 'TE15':
      return raw.filter((u) => s.cards[u].id === 'BA01')
    case 'TE10':
      return stack.filter((u) => l.marks[u] && !l.returned.includes(u))
    case 'TE11':
      return s.discard.some(isBasic) ? s.discard.filter(isBasic) : ba
    case 'TE07':
    case 'TE09':
    case 'TE18':
      return l.devices.map((d) => d.uid)
    case 'AR07':
      return s.discard.filter((u) => paint09.has(s.cards[u].id) && s.played.includes(u))
    case 'AR18':
      return s.discard.filter((u) => paint09.has(s.cards[u].id) && !s.cards[u].exhaust)
    case 'HO06':
      return l.stored
        .filter((r) => r.kind === 'HO03' || (l.v094 && ['HO18', 'HO20'].includes(r.kind)))
        .map((r) => r.uid)
    case 'HO17':
      return s.discard.filter((u) => isBasic(u) && l.previous.includes(u) && (!l.v094 || physical09(s, u)))
    case 'SO07':
    case 'MU06':
      return s.discard.some(isBasic) ? ba : []
    case 'SO10':
      return hand.filter((u) => face09(s, u).cost === Math.max(...hand.map((v) => face09(s, v).cost)))
    case 'SO11':
      return s.draw.filter((u) => original09(s, u))
    case 'SO16':
      return prior
        ? hand.filter((u) => original09(s, u) && !s.cards[u].id.startsWith(prior) && price09(s, u).paid > 0)
        : []
    case 'SO17':
      return s.discard.filter(other)
    case 'SO19':
      return hand.filter((u) => other(u) && price09(s, u).paid > 0)
    case 'SO20':
      return stack.filter((u) => subject09(s, u))
  }
}
export function check09(s: CombatState, c: PlayCommand): ErrorCode | undefined {
  const { uid, target } = c,
    { id } = s.cards[uid],
    p = s.student,
    l = s.lesson09!,
    t = l.turn,
    d = s.dawn!,
    e = s.enemies.find((v) => v.instanceId === target && v.hp),
    a = l.expression,
    b = beat09(l)
  if ('mode' in c || 'targetUid' in c) return 'CHOICE'
  const valve = l.v094 && s.advanced?.valve && hpCost09(s, id)
  if (valve ? typeof c.waive !== 'boolean' : 'waive' in c) return 'CHOICE'
  if (l.v094 && (id === 'HO01' || id === 'HO19')) {
    const opts = lunchChoices094(s, uid)
    if (!opts.length) return 'CONDITION'
    if (!opts.includes(c.spend ?? (opts.length === 1 ? 1 : 0))) return 'CHOICE'
  } else if (
    s.ruleset !== 'run-0.9.3' &&
    s.ruleset !== 'run-0.9.4' &&
    id === 'PE14' &&
    !p.lastLoss &&
    p.momentum
  ) {
    if (c.spend !== 1 && c.spend !== 0) return 'CHOICE'
  } else if ('spend' in c) return 'CHOICE'
  const card = face09(s, uid)
  const swap =
      basic09(id) &&
      (!l.v094 || physical09(s, uid)) &&
      (!l.taped || l.taped.uid === uid) &&
      l.paint === 'AR16',
    defense = id === 'KO05' && !l.lastBlock
  if ((swap ? id === 'BA02' : card.target === 'one' && !defense) ? !e : 'target' in c) return 'TARGET'
  if (price09(s, uid).paid > p.energy) return 'ENERGY'
  if (p.attackLocked && (swap ? id === 'BA02' : card.kind === 'ATTACK' && !defense)) return 'CONDITION'
  if (!c.waive && p.hp <= (hpCost09(s, id) || 0)) return 'HP_COST'
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id.startsWith('PE')) {
    if (id === 'PE08' && !p.energy) return 'ENERGY'
    return picks09(s, id, uid)?.length === 0 ? 'CONDITION' : undefined
  }
  if (l.society092 && societyCard092(id)) {
    const next = selection092(s, c)
    return next && !next.candidates.length ? 'CONDITION' : undefined
  }
  if (/^(EN|HI|ET)/.test(id)) return canRespond09(s, id, e, uid) ? undefined : 'CONDITION'
  if (
    p.heat < (heat09[id] || 0) ||
    p.momentum < (momentum09[id] || 0) ||
    p.parts < (parts09[id] || 0) - Number(!!l.v094 && id === 'TE20' && !!s.cards[uid].upgrade) ||
    d.trade < (trade09[id] || 0)
  )
    return 'CONDITION'
  const opts = picks09(s, id, uid)
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id === 'MA15' && a.length < 2)
    return 'CONDITION'
  if (opts && opts.length < (id === 'MA15' ? 2 : 1)) return 'CONDITION'
  const last = l.records.at(-1)
  if (
    (['KO08', 'SO12'].includes(id) && (l.v094 ? s.played.some((u) => physical09(s, u)) : s.played.length)) ||
    (l.v094 && id === 'SC18' && p.heat >= 5) ||
    (id === 'KO08' && !s.draw.length) ||
    (id === 'KO11' && (t.KO11 || s.hand.length < 2)) ||
    ((id === 'KO17' || (id === 'KO19' && s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4')) &&
      s.hand.length > 2) ||
    (id === 'KO18' && !t.extra) ||
    (['MA10', 'MA12', 'MA19'].includes(id) && !a.length) ||
    (['MA07', 'MA20'].includes(id) && a.length < 2) ||
    (id === 'MA18' && (a.length < 2 || a.at(-1) !== a.at(-2))) ||
    (id === 'SC06' &&
      (s.lesson09?.science092 ? !s.lesson09.science092.last || p.heat >= 5 : !s.advanced!.payments.length)) ||
    (['SC10', 'SC20'].includes(id) && !p.heat) ||
    (['PE04', 'PE07', 'PE08'].includes(id) && !p.momentum) ||
    (id === 'PE02' && !!t.PE02) ||
    (id === 'TE20' && l.bank.TE20) ||
    (id === 'AR12' && l.palette.length < 3) ||
    (['AR17', 'AR10'].includes(id) && !l.paint) ||
    (id === 'AR18' && !s.discard.some((u) => basic09(s.cards[u].id))) ||
    (['MU07', 'AR08'].includes(id) && s.enemies.filter((v) => v.hp).length < 2) ||
    (['MU07', 'MU13', 'MU14', 'MU20', 'MU17'].includes(id) && b !== 3) ||
    (id === 'MU15' && b !== 1) ||
    (id === 'MU03' && (!last || last.excluded || !basic09(last.id) || (!last.attack && !last.block))) ||
    (id === 'MU11' &&
      (!last || last.excluded || last.id.startsWith('MU') || (!last.attack && !last.block))) ||
    (id === 'MU14' &&
      (l.records.length < 2 || l.records.slice(-2).some((x) => x.excluded || (!x.attack && !x.block)))) ||
    (id === 'MU20' &&
      !l.records.some((x) => !x.excluded && !x.id.startsWith('MU') && (x.attack || x.block))) ||
    (['HO04', 'HO10', 'HO11', 'HO14'].includes(id) && !d.lunch) ||
    (id === 'HO05' && !t.healed) ||
    (['HO01', 'HO19'].includes(id) && (p.energy <= price09(s, uid).paid || d.lunch === 3)) ||
    (id === 'SO19' && !d.trade) ||
    (id === 'SO13' && !e?.block) ||
    (['SO11', 'SO20', 'AR18'].includes(id) && s.hand.length > 8) ||
    (id === 'SC03' && p.heat === 5) ||
    (id === 'TE16' && p.parts === 6) ||
    (id === 'TE04' && ![...s.hand, ...s.discard, ...s.draw].some((v) => basic09(s.cards[v].id))) ||
    (id === 'KO13' && s.hand.length - 1 + Math.min(3, s.draw.length + s.discard.length) < 2) ||
    (id === 'SO03' && !s.draw.some((v) => subject09(s, v) && subject09(s, v) !== 'SO')) ||
    (['SO11', 'SO20'].includes(id) && new Set(opts?.map((u) => subject09(s, u))).size < 2) ||
    (id === 'SO06' &&
      s.hand.filter((u) => u !== uid && subject09(s, u) && subject09(s, u) !== 'SO').length < 2)
  )
    return 'CONDITION'
}
