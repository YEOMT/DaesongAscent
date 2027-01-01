import { basic09, row09 } from '../content/cards09'
import { beat09, face09, physical09 } from './lesson09'
import { bound091, has091, trigger091 } from './gifts091'
import type { CombatEvent, CombatState } from './types'

/** The focus tier is frozen at registration. No turn carries its opening balance forward. */
export function energy094(focus = 0, turn = 1) {
  return 4 + Number(focus >= 3 || (focus >= 2 && turn === 1) || (focus >= 1 && turn === 2))
}

export interface Price094 {
  base: number
  printed: number
  adjusted: number
  paid: number
  discount: number
  due: number
  blood: number
  source094?: string
  social092?: boolean
  shoe093?: boolean
  copy094: boolean
}

/** A physical card keeps the largest individual voucher until it leaves the hand. */
export function attachDiscount094(s: CombatState, uid: string, n: number, source: string) {
  const card = s.cards[uid]
  if (!card || card.id === 'PE08' || !physical09(s, uid) || n <= (card.discount ?? 0)) return
  s.cards = { ...s.cards, [uid]: { ...card, discount: n, source094: source } }
}

const formulaTarget = (s: CombatState, uid: string, printed: number) =>
  printed >= 2 && s.lesson09!.fixed[uid] !== 1 && s.cards[uid].id !== 'PE08' && physical09(s, uid)

/** Quotes are pure. base is the expression value, adjusted includes all surcharges,
 * and only the winning discount can create savings or social exam evidence. */
export function price094(s: CombatState, uid: string): Price094 {
  const l = s.lesson09!,
    t = l.turn,
    g = s.gifts091!,
    c = face09(s, uid)
  const { id, cost: printed } = c
  const copy094 = !physical09(s, uid)
  if (id === 'PE08') {
    const x = s.student.energy
    return { base: x, printed: x, adjusted: x, paid: x, due: x, discount: 0, blood: 0, copy094 }
  }
  const fixed = l.fixed[uid] ?? l.copies[uid]
  const base = fixed ?? printed
  const basic = basic09(id),
    physical = !copy094,
    subject = physical && !!row09[id]
  const previous = s.played.at(-1)
  const last = previous && physical09(s, previous) ? s.cards[previous].id : ''
  const reverse = subject && fixed === undefined && has091(s, 'B13')
  let adjusted = reverse ? (printed < 2 ? 3 : printed === 2 ? 2 : 1) : base
  if (g.played >= 3 && has091(s, 'B10')) adjusted++
  if (basic && has091(s, 'B11')) adjusted++
  if (subject && has091(s, 'B14') && g.names[id] > 1) adjusted++
  if (subject && has091(s, 'B17') && g.lastSubjects.at(-1) === id.slice(0, 2)) adjusted++
  if (t.tax092 && (!t.exempt092 || s.played.length)) adjusted++

  let amount = 0,
    source = '',
    stamp = ''
  // The turn journal inserts each named reservation when granted and removes
  // it when spent. Its key order survives save/restore. Resolve ties inside
  // one class only, preserving the instance → card → relic → gift priority.
  let group = 0,
    selectedGroup = -1
  function offer(value: number | undefined, from: string, key = from) {
    if (!value || value < amount) return
    if (value === amount) {
      if (group !== selectedGroup || !stamp || !(key in t)) return
      const order = Object.keys(t)
      if (order.indexOf(key) >= order.indexOf(stamp)) return
    }
    if (value >= amount) {
      amount = value
      source = from
      selectedGroup = group
      stamp = key in t ? key : ''
    }
  }
  if (physical) {
    const instance = s.cards[uid]
    offer(instance.discount, instance.source094 ?? 'card')
    offer(t['pass093/' + uid], 'PE13', 'pass093/' + uid)
    offer(t['off092/' + uid], 'SO', 'off092/' + uid)
    offer(l.bank['sanded/' + uid], 'TE19')
    group = 1
    if (basic) {
      if (!l.taped || l.taped.uid === uid) {
        if (
          l.paint === 'AR15' ||
          l.paint === 'AR03' ||
          (id !== 'BA02' && (l.paint === 'AR01' || l.paint === 'AR02'))
        )
          offer(1, l.paint)
      }
      if (t.home094) offer(1, 'HO', 'home094')
      if (t.ethics094) offer(1, 'ET', 'ethics094')
      for (const key of ['MU04', 'MU17', 'HO12']) if (t[key]) offer(1, key)
    }
    if (formulaTarget(s, uid, printed)) offer(t.mathOff094, 'MA', 'mathOff094')
    if (id === 'KO04' && t.extra) offer(1, 'KO04', 'extra')
    if (id === 'EN12' && l.lastBlock) offer(1, 'EN12')
    if (id === 'PE04' && last === 'PE05') offer(1, 'PE05')
    if (subject && id.startsWith('SC')) offer(t.SC17, 'SC17')
    if (subject && id.startsWith('MA') && c.kind === 'ATTACK') {
      offer(t.MA12, 'MA12')
      offer(t.exchange093, 'MA15', 'exchange093')
    }
    if (subject && beat09(l) === 3 && !id.startsWith('MU')) offer(t.MU19, 'MU19')
    if (basic || (subject && !id.startsWith('SO'))) offer(t.transfer, 'SO', 'transfer')
    offer(t['scale/' + id], 'SO08', 'scale/' + id)
    offer(t.nextOff, 'MU', 'nextOff')
    offer(s.dawn?.nextDiscount, 'HO_MA')
    group = 2
    if (basic) {
      offer(t.R44, 'R44')
      offer(t.R57, 'R57')
    }
    if (subject) offer(t.R55, 'R55')
    if (c.kind === 'ATTACK') offer(t.R69, 'R69')
    if (s.dawn?.math) offer(2, 'SP_MA')
    if (subject && id.startsWith('PE') && id !== 'PE05' && base > 1 && !g.counts.R16 && has091(s, 'R16'))
      offer(1, 'R16')
    group = 3
    if (s.turn === 1 && g.counts.B07 && bound091(s, 'B07')[0] === uid && !g.used.discount07) offer(1, 'B07')
    if (g.stored.includes(uid)) offer(1, 'B20')
  }
  const free =
    copy094 && fixed === 0
      ? 'copy'
      : physical && id === 'PE05' && last === 'PE03'
        ? 'PE03'
        : physical && basic && t.ET14
          ? 'ET14'
          : physical && basic && t['free092/' + uid]
            ? 'SO18'
            : subject && g.names[id] === 1 && !g.counts.B14 && g.selected.B14?.includes(uid)
              ? 'B14'
              : ''
  const discount = free ? 0 : Math.min(amount, Math.max(0, adjusted - 1))
  const due = free && free !== 'B14' ? 0 : adjusted - discount
  const deficit = due - s.student.energy
  const blood =
    physical && !free && !g.used.B18 && g.selected.B18?.includes(uid) && deficit >= 1 && deficit <= 2
      ? deficit * 5
      : 0
  const source094 = free || (discount ? source : '')
  return {
    base,
    printed,
    adjusted,
    paid: free ? 0 : due - blood / 5,
    due,
    blood,
    discount,
    copy094,
    ...(source094 ? { source094 } : {}),
    ...(source094 === 'R16' ? { shoe093: true } : {}),
    ...(source094.startsWith('SO') ? { social092: true } : {}),
  }
}

export function canDiscount094(s: CombatState, uid: string, amount = 1) {
  if (!physical09(s, uid) || s.cards[uid].id === 'PE08') return false
  const price = price094(s, uid)
  return price.paid > 1 && amount > price.discount
}

export function usePrice094(s: CombatState, uid: string, p: Pick<Price094, 'base' | 'printed'>) {
  const l = s.lesson09!,
    g = s.gifts091!
  if (formulaTarget(s, uid, p.printed)) delete l.turn.mathOff094
  if (s.cards[uid].id === 'PE08') return
  if (bound091(s, 'B07')[0] === uid) g.used.discount07 = 1
  if (g.stored.includes(uid)) g.stored = g.stored.filter((u) => u !== uid)
}

export function returnCarry094(s: CombatState, events: CombatEvent[]) {
  const g = s.gifts091
  if (!g?.carry094) return
  const before = s.student.energy
  s.student.energy = Math.min(7, before + g.carry094)
  delete g.carry094
  if (s.student.energy > before) {
    trigger091(s, 'R80')
    events.push({
      type: 'RESOURCE_CHANGED',
      source: 'student',
      target: 'student',
      resource: 'energy',
      before,
      after: s.student.energy,
      relicId: 'R80',
    })
  }
}

/** All valid reshuffles during a single direct play count once. Pending choices
 * may cross commands, so the pending mark travels with the physical card. */
export function cassette094(s: CombatState, events: CombatEvent[]) {
  const g = s.gifts091!,
    c = g.current
  if (!c?.shuffled094 || c.refunded094 || g.cassette094 === undefined) return
  if (!g.cassette094) {
    g.cassette094 = 1
    return
  }
  g.cassette094 = 0
  const before = s.student.energy
  s.student.energy = Math.min(7, before + 2)
  trigger091(s, 'B25')
  events.push({
    type: 'RESOURCE_CHANGED',
    source: 'student',
    target: 'student',
    resource: 'energy',
    before,
    after: s.student.energy,
    relicId: 'B25',
  })
}
