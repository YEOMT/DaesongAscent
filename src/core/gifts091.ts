import { exhaust093, catalog093 } from '../content/cards093'
import { exhaust094, catalog094 } from '../content/cards094'
import { attachDiscount094, cassette094, usePrice094, type Price094 } from './economy094'
import { catalog092, exhaust092 } from '../content/cards092'
import type { CombatState, RunBattleConfig, CombatEvent, Command } from './types'
import { basic09, row09, exhaust09 } from '../content/cards09'
import { hasAttack09 } from '../run/eligibility09'
import { beat09, hpCost09, physical09, price09 } from './lesson09'
import { move, draw } from './setup'
import { plan } from './intent'
import { canRepeat091 } from './ordinary091'
import { playOptions, validate } from './command'

interface Replay {
  id: string
  n: number
  target?: string
}
interface Entry {
  paid094?: number
  refunded094?: number
  shuffled094?: boolean
  uid: string
  id: string
  area: boolean
  role: string
  third: boolean
  replay?: Replay
  returning?: boolean
  change?: boolean
}
const giftCards = (s: CombatState) =>
  s.ruleset === 'run-0.9.4'
    ? catalog094
    : s.ruleset === 'run-0.9.3'
      ? catalog093
      : s.ruleset === 'run-0.9.2'
        ? catalog092
        : row09
const spentCard = (s: CombatState, id: string) =>
  (s.ruleset === 'run-0.9.4'
    ? exhaust094
    : s.ruleset === 'run-0.9.3'
      ? exhaust093
      : s.ruleset === 'run-0.9.2'
        ? exhaust092
        : exhaust09)(id)
export interface Gifts091 {
  cassette094?: number
  carry094?: number
  names: Record<string, number>
  counts: Record<string, number>
  last: Record<string, number>
  stored: string[]
  selected: Record<string, string[]>
  used: Record<string, number>
  played: number
  attacks: number
  direct: boolean
  quiet: boolean
  lastSubjects: string[]
  present?: Replay & { through: number }
  prior?: Entry
  current?: Entry
  opening?: number
}
export function trigger091(s: CombatState, id: string) {
  const g = s.gifts091
  if (!g) return
  g.counts[id] = (g.counts[id] || 0) + 1
  g.last[id] = s.rev
}
export const has091 = (s: CombatState, id: string) =>
  !!s.gifts091 && (s.runConfig?.relics?.includes(id) || s.runConfig?.majorRelic === id)
export const bound091 = (s: CombatState, id: string) => s.runConfig?.bindings091?.[id] ?? []
export const newNames091 = (ids: string[], old: string[]) =>
  new Set(ids.filter((id) => row09[id] && !old.includes(id))).size
export function initGifts091(s: CombatState, input: RunBattleConfig) {
  const config = s.runConfig!
  config.cash091 = input.cash091 ?? 0
  if (!Number.isSafeInteger(config.cash091) || config.cash091 < 0) throw Error('전투 소지금 오류')
  config.bindings091 = structuredClone(input.bindings091 ?? {})
  s.spent091 = 0
  const names: Record<string, number> = {}
  for (const c of input.deck) if (row09[c.id] && !c.temporary) names[c.id] = (names[c.id] ?? 0) + 1
  s.gifts091 = {
    names,
    counts: {},
    last: {},
    stored: [],
    selected: {},
    used: {},
    played: 0,
    attacks: 0,
    quiet: false,
    direct: false,
    lastSubjects: [],
  }
  if (s.ruleset === 'run-0.9.4') {
    if (has091(s, 'B26')) s.student.hp = Math.max(1, s.student.hp - 5)
    if (has091(s, 'B25')) s.gifts091.cassette094 = 1
  }
}
export function bonusEnergy091(s: CombatState, turn: number) {
  const g = s.gifts091
  if (!g) return 0
  const current = s.ruleset === 'run-0.9.4'
  let bonus = 0
  if (current) {
    if (turn % 3 === 0 && has091(s, 'R78')) {
      trigger091(s, 'R78')
      bonus++
    }
    if (turn === 2 && has091(s, 'R51')) {
      trigger091(s, 'R51')
      bonus++
    }
    if (has091(s, 'B25')) return bonus - 2
    for (const id of ['B26', 'B27'])
      if (has091(s, id)) {
        trigger091(s, id)
        return bonus + 1
      }
  }
  for (const [id, n] of [
    ['B01', 1],
    ['B02', turn === 1 ? (current ? 2 : 3) : turn > 2 ? -1 : 0],
    ['B03', turn === 1 ? 0 : g.played < 3 ? (current ? 1 : 2) : g.played > 3 ? -1 : 0],
    ['B04', turn % 2 ? (current ? 1 : 2) : -1],
  ] as const)
    if (has091(s, id)) {
      if (n > 0) trigger091(s, id)
      return n + bonus
    }
  return bonus
}
export function handDelta091(s: CombatState) {
  const g = s.gifts091
  if (!g) return 0
  const bag = has091(s, 'B19')
    ? Math.min(3, Math.floor(newNames091(Object.keys(g.names), bound091(s, 'B19')) / 3))
    : 0
  if (bag) trigger091(s, 'B19')
  if (has091(s, 'B05')) trigger091(s, 'B05')
  return (
    (has091(s, 'B05') ? 2 : 0) +
    bag -
    Number(has091(s, 'B06')) -
    Number(has091(s, 'B20')) -
    Number(s.ruleset === 'run-0.9.4' && has091(s, 'B27'))
  )
}
export function opening091(s: CombatState, normal: number) {
  const g = s.gifts091!
  const valid = (id: string, n: number) =>
    has091(s, id) &&
    bound091(s, id).length === n &&
    bound091(s, id).every((u) => s.hand.includes(u) || s.draw.includes(u))
  const reserve = (uid: string) => {
    if (!s.hand.includes(uid)) move(s, [], 'draw', 'hand', s.draw.indexOf(uid))
  }
  const delta = handDelta091(s) - Number(has091(s, 'B15')) - Number(valid('B22', 2))
  if (valid('B24', 3)) {
    for (const u of bound091(s, 'B24')) reserve(u)
    trigger091(s, 'B24')
    g.opening = delta + (s.ruleset === 'run-0.9.4' ? normal - 5 : 0)
    if (s.ruleset === 'run-0.9.4') return Math.max(3, s.hand.length)
    return Math.min(9, s.hand.length + Math.max(0, normal - 5))
  }
  let total = Math.max(1, Math.min(9, normal + delta))
  if (valid('B07', 1)) {
    const [u] = bound091(s, 'B07')
    if (total > 1 && (s.hand.includes(u) ? s.hand.length <= total - 1 : s.hand.length < total - 1)) {
      reserve(u)
      total--
      trigger091(s, 'B07')
    }
  }
  return Math.max(s.hand.length, total)
}
export function giftPrice091(s: CombatState, uid: string, base: number, discounts: number) {
  const g = s.gifts091!,
    l = s.lesson09!,
    c = s.cards[uid],
    id = c.id,
    row = giftCards(s)[id],
    original = !!row && physical09(s, uid)
  let price = base
  if (original && has091(s, 'B13') && l.fixed[uid] === undefined) {
    const printed = row.cost
    price = Math.max(0, 3 - printed - Math.max(0, printed - base))
  }
  if (g.played >= 3 && has091(s, 'B10')) price++
  if (basic09(id) && has091(s, 'B11')) price++
  if (original) {
    if (has091(s, 'B14') && g.names[id] > 1) price++
    if (has091(s, 'B17') && g.lastSubjects.at(-1) === id.slice(0, 2)) price++
    if (s.turn === 1 && g.counts.B07 && bound091(s, 'B07')[0] === uid) discounts++
    if (g.stored.includes(uid)) discounts++
  }
  const t = l.turn
  if (l.society092) price += (t.tax092 || 0) - (g.played ? 0 : t.exempt092 || 0)
  const social = l.society092
    ? (t['off092/' + uid] || 0) + (physical09(s, uid) ? t['scale/' + id] || 0 : 0)
    : 0
  const socialFree = !!(l.society092 && t['free092/' + uid])
  const free =
    socialFree || !!l.turn.ET14 || !!(g.selected.B14?.includes(uid) && !g.used.B14 && g.names[id] === 1)
  const shoe093 =
    (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
    original &&
    id.startsWith('PE') &&
    has091(s, 'R16') &&
    !g.counts.R16 &&
    base > 0 &&
    !free &&
    price > discounts + social
  const discount = Math.min(price, discounts + social + Number(shoe093))
  const due = price - discount
  const deficit = due - s.student.energy
  const blood =
    !free && g.selected.B18?.includes(uid) && !g.used.B18 && deficit >= 1 && deficit <= 2 ? deficit * 5 : 0
  if (l.society092) {
    const effective = price > discounts && !t.ET14 && (socialFree || (!free && social > 0))
    return {
      base,
      paid: free ? 0 : blood ? s.student.energy : due,
      discount: free ? 0 : discount,
      due: socialFree ? 0 : due,
      blood,
      social092: effective,
      ...(shoe093 ? { shoe093: true } : {}),
    }
  }
  return { base, paid: free ? 0 : blood ? s.student.energy : due, discount, due, blood }
}
export function lock091(s: CombatState, role: string) {
  return (
    role === 'ATTACK' && ((has091(s, 'B23') && s.turn === 1) || (has091(s, 'B09') && !!s.gifts091?.attacks))
  )
}
export function startCard091(
  s: CombatState,
  uid: string,
  role: string,
  area: boolean,
  price: { blood?: number; due?: number; shoe093?: boolean; source094?: string },
) {
  const g = s.gifts091!
  if (!physical09(s, uid)) return
  const id = s.cards[uid].id,
    subject = giftCards(s)[id] ? id.slice(0, 2) : undefined
  const current: Entry = { uid, id, role, area, third: beat09(s.lesson09!) === 3 }
  g.current = current
  if (s.ruleset === 'run-0.9.4') {
    current.paid094 = (price as Price094).paid
    usePrice094(s, uid, price as Price094)
  }
  if (price.shoe093) trigger091(s, 'R16')
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && role === 'ATTACK')
    s.lesson09!.turn['attack093/' + uid] = 1
  const x = (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id === 'PE08'
  if (g.selected.B20?.includes(uid)) {
    g.selected.B20 = g.selected.B20.filter((u) => u !== uid)
    if (!g.selected.B20.length) delete g.selected.B20
  }
  if (price.blood) {
    trigger091(s, 'B18')
    g.used.B18 = 1
  }
  if (
    !x &&
    g.selected.B14?.includes(uid) &&
    (price.due ?? 0) > 0 &&
    (s.ruleset === 'run-0.9.4' ? price.source094 === 'B14' : !s.lesson09!.turn.ET14)
  ) {
    trigger091(s, 'B14')
    g.used.B14 = 1
  }
  if (
    !x &&
    has091(s, 'B13') &&
    giftCards(s)[id] &&
    (s.ruleset === 'run-0.9.4'
      ? s.lesson09!.fixed[uid] === undefined && (price as Price094).printed !== 2
      : giftCards(s)[id].cost >= 2)
  )
    trigger091(s, 'B13')
  if (!x) {
    if (s.ruleset !== 'run-0.9.4' || g.selected.B14?.includes(uid)) delete g.selected.B14
    if (s.ruleset !== 'run-0.9.4' || g.selected.B18?.includes(uid)) delete g.selected.B18
  }
  delete g.selected.R32
  g.played++
  if (role === 'ATTACK') g.attacks++
  const prev = g.lastSubjects.at(-1)
  if (subject && prev && prev !== subject && has091(s, 'B17')) {
    if (!g.used.swap) {
      current.change = true
      g.used.swap = 1
    }
    if (!g.used.back && g.lastSubjects.at(-2) === subject) {
      current.returning = true
      g.used.back = 1
    }
  }
  g.lastSubjects = subject ? [...g.lastSubjects.slice(-1), subject] : []
}
function mixer(s: CombatState) {
  const c = s.gifts091?.current
  if (!c?.returning) return 0
  delete c.returning
  trigger091(s, 'B17')
  return 12
}
export function hit091(s: CombatState, n: number, area: boolean, fixed = 0, shirt = false) {
  const g = s.gifts091,
    c = g?.current
  if (!g || !c || n <= 0) return n
  const first = !g.direct
  g.direct = true
  let subtotal = n + fixed + mixer(s)
  if (!c.replay && has091(s, 'B09') && g.attacks === 1 && c.role === 'ATTACK' && !area && !c.area) {
    subtotal += 20
    trigger091(s, 'B09')
  }
  if (first && g.quiet && has091(s, 'B23')) {
    subtotal += 24
    trigger091(s, 'B23')
  }
  const phone =
    first && has091(s, 'B06') ? Math.min(g.quiet ? 30 : 15, Math.floor(subtotal * (g.quiet ? 1 : 0.5))) : 0
  if (phone) trigger091(s, 'B06')
  return subtotal + phone + (first && shirt ? Math.min(8, Math.floor(subtotal * 0.3)) : 0)
}
export function block091(s: CombatState, n: number) {
  return n > 0 ? n + mixer(s) : n
}
export function recordValue091(s: CombatState, n: number, target?: string) {
  const c = s.gifts091?.current
  if (c && !c.replay && n > 0) c.replay = { id: c.id, n, ...(target ? { target } : {}) }
}
type Copy = (r: Replay) => void
export function finishCard091(s: CombatState, events: CombatEvent[], copy: Copy) {
  const g = s.gifts091,
    c = g?.current
  if (!g || !c || s.lesson09?.pending || s.phase !== 'PLAYER') return
  if (g.cassette094 !== undefined) cassette094(s, events)
  delete g.current
  const { uid, id, replay } = c
  if (c.change && drawCount091(s, events, 1)) trigger091(s, 'B17')
  const pair = bound091(s, 'B22')
  if (has091(s, 'B22') && !g.counts.B22 && pair.length === 2 && pair.includes(uid)) {
    const other = pair.find((u) => u !== uid)!
    for (const pile of ['draw', 'discard'] as const)
      if (s.hand.length < 9 && s[pile].includes(other)) move(s, events, pile, 'hand', s[pile].indexOf(other))
    if (s.hand.includes(other)) {
      if (s.ruleset === 'run-0.9.4') attachDiscount094(s, other, 1, 'B22')
      else if (s.ruleset !== 'run-0.9.3' || s.cards[other].id !== 'PE08')
        s.cards = { ...s.cards, [other]: { ...s.cards[other], discount: (s.cards[other].discount || 0) + 1 } }
      trigger091(s, 'B22')
    }
  }
  const eligible = (e: Entry) =>
    !!e.replay &&
    !e.area &&
    !spentCard(s, e.id) &&
    giftCards(s)[e.id]?.rarity !== '전설' &&
    !s.cards[e.uid].exhaust &&
    !s.runConfig?.deck.find((x) => x.uid === e.uid)?.temporary
  const requests: Replay[] = []
  function request(id: string, cap: number, r = replay) {
    if (r && has091(s, id) && (!r.target || s.enemies.some((e) => e.hp && e.instanceId === r.target))) {
      requests.push({ ...r, id, n: Math.min(cap, r.n) })
      trigger091(s, id)
      g!.used[id] = 1
    }
  }
  // B15 copies just the first crescendo value even though the original
  // lesson exhausts. This is a value replay, not a second use of the card.
  if (
    (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
    id === 'KO19' &&
    replay?.target &&
    !g.used.B15 &&
    g.names[id] >= 2 &&
    !s.runConfig?.deck.find((x) => x.uid === uid)?.temporary
  )
    request('B15', 16)
  if (eligible(c) && replay) {
    if (g.played === 3) request('B10', 16)
    if (g.names[id] >= 2 && !g.used.B15) request('B15', 16)
    if (basic09(id)) {
      if (has091(s, 'B11') && !g.used.exhibit && !g.counts.B11 && !g.present) {
        g.present = { ...replay, id: 'B11', n: Math.min(12, replay.n), through: s.turn + 2 }
      }
      if (s.turn === 2 && g.used.carry && !g.used.R75) request('R75', 12)
    }
  }
  const p = g.prior
  if (
    c.third &&
    basic09(id) &&
    p &&
    row09[p.id] &&
    !p.id.startsWith('MU') &&
    p.replay?.target &&
    eligible(p) &&
    !g.used.R65 &&
    (g.counts.R65 ?? 0) < 2 &&
    (s.runConfig?.period ?? 0) > 20
  )
    request('R65', 12, p.replay)
  g.prior = c
  const best = requests.sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1))[0]
  if (best) copy(best)
}
function drawCount091(s: CombatState, events: CombatEvent[], n: number) {
  const before = s.hand.length
  draw(s, events, n)
  return s.hand.length > before
}
export function next091(s: CombatState) {
  const g = s.gifts091!
  if (s.ruleset === 'run-0.9.4') {
    if (has091(s, 'B25')) g.cassette094 = 1
    if (has091(s, 'R80')) g.carry094 = Math.min(2, s.student.energy)
  }
  g.quiet = g.attacks === 0
  g.attacks = 0
  g.played = 0
  g.direct = false
  if (g.quiet && s.turn === 1 && has091(s, 'B23')) trigger091(s, 'B23')
  delete g.prior
  delete g.current
  g.lastSubjects = []
  g.used = s.turn === 1 && s.student.energy >= 2 ? { carry: 1 } : {}
  g.stored = (g.selected.B20 ?? []).filter((u) => s.hand.includes(u))
  if (g.stored.length) trigger091(s, 'B20')
  g.selected = {}
}
export function exhibit091(s: CombatState, copy: Copy) {
  const g = s.gifts091!
  if (g.present) {
    const r = g.present
    if (r.through <= s.turn) delete g.present
    trigger091(s, 'B11')
    copy(r)
  }
}
export function wallet091(s: CombatState) {
  const g = s.gifts091
  if (!g?.selected.B12) return false
  delete g.selected.B12
  s.spent091 = (s.spent091 ?? 0) + 60
  trigger091(s, 'B12')
  return true
}

export const manual091 = ['B12', 'B14', 'B16', 'B18', 'B20', 'B21', 'R32']
const selections = ['B14', 'B18', 'R32']
type Use = Extract<Command, { kind: 'RELIC_USE' }>
function safeShred(s: CombatState, u: string) {
  const raw = s.runConfig!,
    c = s.cards[u]
  if (
    spentCard(s, c.id) ||
    c.exhaust ||
    c.held ||
    Object.values(s.gifts091!.selected).some((picks) => picks.includes(u)) ||
    s.lesson09!.stored.some((item) => item.uid === u) ||
    s.gifts091!.stored.includes(u) ||
    raw.reservedUid === u ||
    raw.reservedUids?.includes(u) ||
    ['B07', 'B22', 'B24'].some((id) => bound091(s, id).includes(u))
  )
    return false
  if (!s.draw.length && !s.discard.length) return false
  const deck = raw.deck.filter((x) => x.uid !== u && !x.temporary && !s.exhaust.includes(x.uid))
  // Check the same guaranteed attack sources as deck editing, even in a lab battle without card types.
  if (
    !hasAttack09(
      deck.map((x) => (x.type ? x : { ...x, type: basic09(x.id) ? 'basic' : 'subject' })),
      s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4',
    )
  )
    return false
  const required = s.exam09?.code ?? s.dawn?.question
  if (required && c.id.startsWith(required) && !deck.some((x) => x.id.startsWith(required))) return false
  if (s.exam09 && basic09(c.id) && !deck.some((x) => x.id === c.id)) return false
  return true
}
export function giftOptions091(s: CombatState, id: string): string[] {
  const g = s.gifts091!
  if (
    !g ||
    !has091(s, id) ||
    s.phase !== 'PLAYER' ||
    s.lesson09?.pending ||
    s.festival?.pending ||
    g.used[id]
  )
    return []
  if (id === 'B21' && ((g.counts.B21 ?? 0) >= 3 || g.used.B16)) return []
  if (id === 'B16' && s.student.energy >= 7) return []
  if (s.ruleset === 'run-0.9.4' && ((id === 'B16' && g.counts.B16 >= 2) || (id === 'B14' && g.counts.B14)))
    return []
  const candidates = s.hand.filter((u) => {
    const c = s.cards[u]
    if (!physical09(s, u) || s.runConfig!.deck.find((v) => v.uid === u)?.temporary) return false
    if (id === 'B20')
      return (
        !!row09[c.id] &&
        !c.held &&
        !s.runConfig!.deck.find((v) => v.uid === u)?.copiedFrom &&
        (((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && c.id === 'PE08') ||
          price09(s, u).paid > 0) &&
        !g.stored.includes(u) &&
        !s.lesson09!.stored.some((x) => x.uid === u)
      )
    if (id === 'B21') return safeShred(s, u)
    if (id === 'B16') return !c.held && c.id !== 'MED' && c.id !== 'CRAMP'
    if (id === 'R32') return canRepeat091(s, u)
    if (id !== 'B14' && id !== 'B18') return false
    if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && c.id === 'PE08') return false
    if (id === 'B14' && g.names[c.id] !== 1) return false
    const projected = { ...s, gifts091: { ...g, selected: { ...g.selected, [id]: [u] } } }
    const price = price09(projected, u)
    if (
      id === 'B14' &&
      (!price.due || (s.ruleset === 'run-0.9.4' ? price.source094 !== 'B14' : !!s.lesson09!.turn.ET14))
    )
      return false
    // TE_SC may waive the original card's health cost, but never the B18
    // shortfall. Check the combined cost per legal play option below.
    if (
      id === 'B18' &&
      (!price.blood || s.student.hp <= price.blood + (s.ruleset === 'run-0.9.4' ? 0 : hpCost09(s, c.id) || 0))
    )
      return false
    return playOptions(projected, u).some((a) => !validate(projected, a))
  })
  return s.ruleset === 'run-0.9.4' && id === 'B16' && candidates.length < 2 ? [] : candidates
}
export function validUse091(s: CombatState, c: Use) {
  const g = s.gifts091
  if (
    !g ||
    !manual091.includes(c.id) ||
    !has091(s, c.id) ||
    Object.keys(c).length !== 4 ||
    !Array.isArray(c.uids)
  )
    return false
  const { id, uids } = c
  if (!uids.length && g.selected[id]) return true
  if (id === 'B12')
    return (
      !uids.length &&
      (s.runConfig?.cash091 ?? 0) - (s.spent091 ?? 0) >= 60 &&
      (g.counts.B12 ?? 0) < 2 &&
      s.enemies.some((e) => e.hp && e.intent && plan(s, e).hits.some((x) => x > 0))
    )
  if (s.ruleset === 'run-0.9.4' && id === 'B16' && uids.length !== 2) return false
  const max =
    id === 'B16' ? (s.ruleset === 'run-0.9.4' ? 2 : Math.min(3, 7 - s.student.energy)) : id === 'B20' ? 2 : 1
  if (!uids.length || uids.length > max || new Set(uids).size !== uids.length) return false
  const valid = giftOptions091(s, id)
  return Array.from(uids).every((u) => valid.includes(u))
}
export function use091(
  s: CombatState,
  events: CombatEvent[],
  { id, uids }: Use,
  discard: (uids: string[]) => void,
) {
  const g = s.gifts091!
  if (!uids.length && g.selected[id]) {
    delete g.selected[id]
    return
  }
  if (id === 'B16' || id === 'B21') {
    g.used[id] = 1
    for (const uid of uids) move(s, events, 'hand', id === 'B16' ? 'discard' : 'exhaust', s.hand.indexOf(uid))
    if (id === 'B16') {
      const before = s.student.energy
      s.student.energy += s.ruleset === 'run-0.9.4' ? 1 : uids.length
      events.push({
        type: 'RESOURCE_CHANGED',
        resource: 'energy',
        before,
        after: s.student.energy,
        source: 'student',
        target: 'student',
        relicId: id,
      })
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
        const thrown = s.lesson09!.thrown
        for (const uid of uids) if (!thrown.includes(uid)) thrown.push(uid)
      }
      discard(uids)
    } else draw(s, events, 2)
    trigger091(s, id)
    for (const [k, picks] of Object.entries(g.selected)) {
      if (!picks.some((u) => uids.includes(u))) continue
      g.selected[k] = picks.filter((u) => !uids.includes(u))
      if (!g.selected[k].length) delete g.selected[k]
    }
    return
  }
  if (selections.includes(id)) for (const k of selections) delete g.selected[k]
  g.selected[id] = uids.slice()
}
