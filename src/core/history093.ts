import { base } from '../content'
import type { Actions09 } from './lesson09'
import { ordinaryProc091 } from './ordinary091'
import type { CombatState, Enemy } from './types'

const active = (s: CombatState) => s.phase !== 'WON' && s.phase !== 'LOST'
const living = (s: CombatState) => s.enemies.filter((e) => e.hp > 0 && e.id !== 'stand')
const level = (e?: Enemy) => e?.poison ?? 0

// Direct attack carryovers have independent expiry. Gifts earned this turn
// survive through the next one; the promise payment is usable only next turn.
export function boost093(s: CombatState, amount: number, promised = false) {
  const bank = s.lesson09!.bank
  const key = 'boost093/' + (s.turn + Number(!promised))
  bank[key] = (bank[key] ?? 0) + amount
}
export function takeBoost093(s: CombatState) {
  if (s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') return 0
  const bank = s.lesson09!.bank
  let amount = 0
  for (const turn of [s.turn, s.turn + 1]) {
    const key = 'boost093/' + turn
    amount += bank[key] ?? 0
    delete bank[key]
  }
  return amount
}
export function canHistory093(s: CombatState, id: string, target?: Enemy) {
  const live = living(s)
  if (target?.id === 'stand') return false
  switch (id) {
    case 'HI04':
    case 'HI05':
    case 'HI08':
      if (s.lesson09?.v094 && id === 'HI08') return true
      return level(target) > 0
    case 'HI12':
    case 'HI17':
    case 'HI19':
      return level(target) > 0
    case 'HI06':
      return live.some((e) => level(e) > 0 && !e.decline093?.extra)
    case 'HI13':
      return live.length > 1 && live.some((e) => level(e) > 0)
    case 'HI14':
    case 'HI20':
      return live.some((e) => level(e) > 0)
    default:
      return true
  }
}

function reduce093(a: Actions09, e: Enemy, n: number) {
  const before = level(e)
  if (before === n) return
  e.poison = n
  a.events.push({
    type: 'ADVANCED',
    effect: 'POISON',
    source: 'student',
    target: e.instanceId,
    amount: n,
    before093: before,
  })
}

// The normal automatic-hit path handles lethal resolution and split enemies.
// Preserve its provenance, but distinguish natural, repeated and relic damage.
function pulse(a: Actions09, e: Enemy, n: number, kind: 'natural' | 'repeat' | 'relic', uid?: string) {
  const { s, events } = a
  if (!e.hp || !n || !active(s)) return
  const index = events.length
  a.auto(e, n, 'poison', uid)
  const hit = events
    .slice(index)
    .find((x) => x.type === 'DAMAGE' && x.target === e.instanceId && x.cause === 'poison')
  if (hit?.type !== 'DAMAGE') return
  hit.decline093 = kind
  if (kind === 'relic') hit.relicId = 'R67'
  if (kind !== 'repeat' || !hit.damage || !active(s)) return
  if (
    s.hand.length < base.handLimit &&
    !s.gifts091?.used.B16 &&
    (s.draw.length || s.discard.length) &&
    ordinaryProc091(a, 'R39')
  )
    a.draw(1)
  if (!e.hp || !active(s)) return
  const amount = Math.min(4, Math.floor(hit.damage / 2))
  if (amount > 0 && ordinaryProc091(a, 'SP_HI')) a.poison(e, amount)
  if (ordinaryProc091(a, 'R67')) (e.decline093 ??= {}).locker = true
}

export function historyCard093(a: Actions09, id: string, target?: Enemy) {
  const { s, uid } = a
  const up = s.cards[uid].upgrade ?? 0
  const wall = s.lesson09?.v094
  const live = living(s)
  const e = target!,
    other = live.find((v) => v !== e)
  const increase = (v: Enemy, n: number) => {
    if (!v.hp || !n || !active(s)) return
    const before = level(v)
    a.poison(v, n)
    a.paintPoison(v, level(v) - before)
  }
  const repeat = (enemy: Enemy, n: number) => pulse(a, enemy, n, 'repeat', uid)
  switch (id) {
    case 'HI01':
      increase(e, (wall ? 4 : 3) + up)
      a.draw(1)
      break
    case 'HI02':
      increase(e, wall ? 4 + up : 3 + 2 * up)
      if (other) increase(other, wall ? 3 + up : 2)
      break
    case 'HI03':
      increase(e, 5 + 2 * up)
      break
    case 'HI04':
      repeat(e, level(e) + 3 * up)
      break
    case 'HI05':
      if (other) increase(other, Math.min(5 + (wall ? 2 * up : 0), level(e)))
      else increase(e, 2 + (wall ? 1 : 2) * up)
      break
    case 'HI06':
      for (const v of live)
        if (level(v) > 0 && !v.decline093?.extra) {
          if (wall && up) increase(v, 1)
          ;(v.decline093 ??= {}).extra = uid
        }
      break
    case 'HI07':
      increase(e, (wall ? 3 : 2) + up)
      break
    case 'HI08': {
      if (wall) increase(e, 2)
      const d = (e.decline093 ??= {})
      d.hold = Math.max(d.hold ?? 0, 3 + 2 * up)
      break
    }
    case 'HI09':
      ;((e.decline093 ??= {}).annals ??= []).push(3 + up)
      break
    case 'HI10':
      increase(e, (e.block ? 6 + 2 * up : 3) + Number(!!wall))
      break
    case 'HI11':
      increase(e, (wall ? 5 : 4) + 2 * up + 2 * (s.lesson09!.bank.fallen093 ?? 0))
      break
    case 'HI12':
      increase(e, Math.min(12 + 6 * up, level(e)))
      break
    case 'HI13': {
      const first = live.reduce((x, y) => (level(x) >= level(y) ? x : y))
      const amount = Math.min(10 + 4 * up, level(first))
      for (const v of live) if (v !== first) increase(v, amount)
      break
    }
    case 'HI14':
      repeat(e, live.reduce((n, v) => n + level(v), 0) * (2 + up))
      break
    case 'HI15':
      for (const v of live) increase(v, (wall ? 3 : 1) + up)
      break
    case 'HI16':
      increase(e, level(e) ? 7 + 2 * up : 3)
      break
    case 'HI17':
      a.block(Math.min(8 + up * 3, level(e)))
      break
    case 'HI18':
      increase(e, wall ? 6 + 2 * up : 4 + up * 3)
      repeat(e, level(e))
      break
    case 'HI19': {
      const n = level(e)
      for (let i = 0; i < 2 + up && e.hp && active(s); i++) repeat(e, n)
      if (e.hp && active(s)) reduce093(a, e, Math.floor(level(e) / 2))
      break
    }
    case 'HI20': {
      const snapshot = live.map((v) => ({ v, n: level(v) }))
      for (const { v, n } of snapshot) for (let i = 0; i < 3 + up && v.hp && n && active(s); i++) repeat(v, n)
      break
    }
  }
}

export function endHistory093(a: Actions09) {
  const { s } = a,
    bank = s.lesson09!.bank
  if (bank.historyTurn093 === s.turn) return
  bank.historyTurn093 = s.turn
  delete bank['boost093/' + s.turn]
  for (const e of living(s)) {
    const d = e.decline093
    if (!d?.annals?.length) continue
    for (const left of d.annals) if (left > 0) a.poison(e, 2)
    d.annals = d.annals.map((n) => n - 1).filter(Boolean)
    if (!d.annals.length) delete d.annals
  }
  for (const e of living(s)) {
    if (!active(s)) break
    const n = level(e),
      d = e.decline093 ?? {},
      extra = d.extra,
      locker = d.locker
    delete d.extra
    if (!e.hp || !n) continue
    pulse(a, e, n, 'natural')
    if (!active(s) || !e.hp) continue
    if (d.hold) {
      if (!--d.hold) delete d.hold
    } else reduce093(a, e, n - 1)
    if (locker) {
      delete d.locker
      pulse(a, e, Math.min(5, n), 'relic')
    }
    if (extra) pulse(a, e, n, 'repeat', extra)
  }
}
