import { fact09 } from './exam09'
import { basic09, row09 } from '../content/cards09'
import { face09, physical09, price09, type Action09, type Actions09 } from './lesson09'
import { hit091, trigger091 } from './gifts091'
import { attachDiscount094, canDiscount094 } from './economy094'
import type { CombatState, Enemy } from './types'

const limit: Record<string, number> = {
  R04: 2,
  R11: 2,
  R15: 2,
  R25: 2,
  R31: 2,
  R35: 2,
  R39: 2,
  R55: 2,
  R56: 2,
  R58: 2,
  R59: 2,
  R60: 3,
  R61: 2,
  R62: 3,
  R63: 2,
  R64: 2,
  R66: 2,
  R68: 2,
  R69: 2,
  R70: 2,
  R72: 2,
  R73: 2,
  R76: 2,
}
const owns = (s: CombatState, id: string) =>
  (s.ruleset === 'run-0.9.1' ||
    s.ruleset === 'run-0.9.2' ||
    s.ruleset === 'run-0.9.3' ||
    s.ruleset === 'run-0.9.4') &&
  (s.runConfig?.relics?.includes(id) || s.runConfig?.majorRelic === id)
const alive = (s: CombatState) => s.phase !== 'WON' && s.phase !== 'LOST'

function ready(s: CombatState, id: string) {
  if (!owns(s, id) || !alive(s)) return false
  return !s.lesson09!.turn['used/' + id] && (s.gifts091!.counts[id] ?? 0) < (limit[id] ?? 1)
}

// A lookup has no side effects. Consume the charge only once the corresponding
// operation (or its reservation) has a legal destination.
export function ordinaryProc091(a: Actions09, id: string) {
  const s = a.s
  if (!ready(s, id)) return false
  s.lesson09!.turn['used/' + id] = 1
  trigger091(s, id)
  return true
}

export function ordinaryDiscount091(s: CombatState, uid: string) {
  if (
    (s.ruleset !== 'run-0.9.1' &&
      s.ruleset !== 'run-0.9.2' &&
      s.ruleset !== 'run-0.9.3' &&
      s.ruleset !== 'run-0.9.4') ||
    !physical09(s, uid)
  )
    return 0
  const t = s.lesson09!.turn,
    { id, kind } = face09(s, uid)
  return (
    (basic09(id) ? (t.R44 ?? 0) + (t.R57 ?? 0) : row09[id] ? (t.R55 ?? 0) : 0) +
    (kind === 'ATTACK' ? (t.R69 ?? 0) : 0)
  )
}
export function canRepeat091(s: CombatState, uid: string) {
  if (!s.cards[uid] || !basic09(s.cards[uid].id) || !ready(s, 'R32') || !physical09(s, uid)) return false
  const prev = s.lesson09!.expression.at(-1)
  return prev !== undefined && prev !== price09(s, uid).base + (s.lesson09!.shifted[uid] ?? 0)
}

function spend(t: Record<string, number>, key: string) {
  const n = t[key] ?? 0
  delete t[key]
  return n
}

/** All counters and reservations are journaled on the battle, never on the
 * resolver, so a save while choosing a discard/target does not lose triggers. */
export class Ordinary091 {
  readonly a: Action09
  constructor(a: Action09) {
    this.a = a
  }
  private get s() {
    return this.a.s
  }
  private get p() {
    return this.s.student
  }
  private get l() {
    return this.s.lesson09!
  }
  private get t() {
    return this.l.turn
  }
  private get k() {
    return this.l.bank
  }
  private get uid() {
    return this.l.source!
  }
  private get id() {
    return this.s.cards[this.uid].id
  }
  private get real() {
    return physical09(this.s, this.uid)
  }
  private proc(id: string) {
    return ordinaryProc091(this.a, id)
  }
  private draw(id: string, n = 1) {
    if (!ready(this.s, id)) return
    const got = this.a.draw(n)
    if (got.length) this.proc(id)
  }
  private refill(id: string) {
    if (!ready(this.s, id)) return
    const { p, a } = this,
      got = a.draw(1)
    if (!got.length && p.energy >= 7) return
    this.proc(id)
    if (p.energy < 7) a.change('energy', p.energy + 1)
  }
  // Only the part actually paid in energy can be refunded. Independent
  // draws may still spend their own relic's charge after that amount is exhausted.
  private refund094(id: string, draw = false) {
    const c = this.s.gifts091!.current
    if (!c || !ready(this.s, id)) return
    const pulled = draw && this.a.draw(1).length > 0
    const used = c.refunded094 ?? 0
    const refund = (c.paid094 ?? 0) > used && this.p.energy < 7
    if (!pulled && !refund) return
    this.proc(id)
    if (refund) {
      c.refunded094 = used + 1
      const before = this.p.energy
      this.p.energy++
      this.a.events.push({
        type: 'RESOURCE_CHANGED',
        resource: 'energy',
        source: 'student',
        target: 'student',
        relicId: id,
        before,
        after: this.p.energy,
      })
    }
  }
  private mostExpensive(id: string, basic: boolean, off: number) {
    const { s } = this
    if (!ready(s, id)) return
    let top = '',
      cost = 0
    for (const u of s.hand) {
      if (!physical09(s, u) || (basic && !basic09(s.cards[u].id))) continue
      if (s.ruleset === 'run-0.9.4' && !canDiscount094(s, u, off)) continue
      if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && s.cards[u].id === 'PE08') continue
      const { paid } = price09(s, u)
      if (paid > cost) {
        cost = paid
        top = u
      }
    }
    if (top && this.proc(id)) this.discount(top, off, id)
  }
  private discount(u: string, n: number, id = 'KO14') {
    const { s } = this
    if (s.ruleset === 'run-0.9.4') return attachDiscount094(s, u, n, id)
    s.cards = { ...s.cards, [u]: { ...s.cards[u], discount: (s.cards[u].discount || 0) + n } }
  }
  // Draws recorded on the command include card, equipment and reward effects.
  // A bonus from R25 is not fed back to R25, but is an actual extra draw.
  extra(count: number) {
    const { a, t, s } = this
    const draws = count > 0 ? a.events.flatMap((v) => (v.type === 'DRAW' ? [v.uid] : [])).slice(-count) : []
    const write = (uids: string[]) => {
      if (!t.writing093) return
      for (const u of uids) {
        if ((t.written093 || 0) >= (s.ruleset === 'run-0.9.4' ? t.writing093 : 5)) break
        if (
          !s.hand.includes(u) ||
          !physical09(s, u) ||
          t['written093/' + u] ||
          face09(s, u).variableCost ||
          (s.ruleset === 'run-0.9.4' ? !canDiscount094(s, u) : price09(s, u).paid <= 0)
        )
          continue
        t['written093/' + u] = 1
        t.written093 = (t.written093 || 0) + 1
        this.discount(u, 1)
      }
    }
    write(draws)
    if (count && (t.extra || 0) + count >= 2 && ready(s, 'R25')) {
      const bonus = a.draw(1)
      if (bonus.length && this.proc('R25')) {
        write(bonus)
        draws.push(...bonus)
      }
    }
    if (owns(s, 'R27')) {
      for (const u of draws) {
        t.drawIndex = (t.drawIndex || 0) + 1
        t['extra/' + u] = t.drawIndex
      }
    }
    if ((t.extra || 0) + draws.length >= 3) {
      if (!t.R59 && this.proc('R59')) t.R59 = 8
      if (!this.l.pending) this.mostExpensive('SP_KO', false, 2)
    }
    return draws.length
  }
  stashDraw() {
    const { s, t } = this
    if (!ready(s, 'R27')) return
    let top = '',
      cost = -1,
      index = Infinity
    for (const u of s.hand) {
      const i = t['extra/' + u]
      if (
        !i ||
        s.cards[u].held ||
        s.gifts091?.selected.B20?.includes(u) ||
        !physical09(s, u) ||
        s.runConfig?.deck.find((c) => c.uid === u)?.temporary
      )
        continue
      const value = face09(s, u).cost
      if (value > cost || (value === cost && i < index)) {
        top = u
        cost = value
        index = i
      }
    }
    if (top && this.proc('R27')) this.a.hold(top)
  }
  discarded(uids: string[], locked = false) {
    const { l, p, a, s } = this
    const eligible = uids.filter((u) => physical09(s, u) && basic09(s.cards[u].id))
    if (!eligible.length) return
    if (ready(s, 'R15')) {
      const before = p.parts
      if (before < 6) a.change('parts', before + 1)
      const pulled = locked ? [] : a.draw(1)
      if (before < 6 || pulled.length) this.proc('R15')
    }
    const u = eligible.find((u) => s.discard.includes(u) && !l.returned.includes(u))
    if (!u || s.hand.length >= 9 || !this.proc('R26')) return
    l.thrown = l.thrown.filter((uid) => uid !== u)
    l.returned.push(u)
    return u
  }
  // Keep actual mana spending and the expression independent. Costs are read
  // before card effects, in particular before food storage or refunds.
  start(paid: number, attack: boolean) {
    const { t, id } = this
    if (!this.real) return
    t.paid091 = paid
    t.empty091 = Number(paid > 0 && this.p.energy === 0)
    if (basic09(id)) {
      delete t.R44
      delete t.R57
    }
    const x = (this.s.ruleset === 'run-0.9.3' || this.s.ruleset === 'run-0.9.4') && id === 'PE08'
    if (row09[id] && !x) delete t.R55
    if (attack) {
      t.attack091 = 1
      if (
        (this.s.ruleset === 'run-0.9.3' || this.s.ruleset === 'run-0.9.4') &&
        t.empty091 &&
        this.proc('R17')
      )
        this.a.block(7, false)
      if (!x && spend(t, 'R69')) t.banner091 = 10
    }
  }
  finish(
    attack: boolean,
    comeback: boolean,
    discount: number,
    heat: number,
    hp: number,
    paidParts: boolean,
    momentum: number,
  ) {
    const { s, a, t, k, p, id, l } = this
    if (!this.real || !alive(s)) return
    const plays = s.played.filter((u) => physical09(s, u))
    const prev = plays.at(-2),
      prior = prev ? s.cards[prev].id : ''
    const basic = basic09(id)
    if (heat > 0 && l.science092) fact09(s, 'spentHeat', heat)
    if (heat > 0) this.draw('R03')
    if (paidParts && p.parts < 6 && this.proc('R04')) a.change('parts', p.parts + 1)
    if (row09[id] && row09[prior] && prior.slice(0, 2) !== id.slice(0, 2) && (s.runConfig?.period ?? 0) > 20)
      this.draw('R06')
    if (heat > 0 && this.proc('R11')) {
      for (const e of s.enemies) if (e.hp && alive(s)) a.auto(e, Math.min(9, heat * 3), 'relic')
    }
    if (!alive(s)) return
    if (hp > 0 && !l.science092) {
      k.paid091 = (k.paid091 ?? 0) + hp
      if (k.paid091 >= 6 && p.heat < 5 && this.proc('R12')) a.change('heat', Math.min(5, p.heat + 2))
    }
    if (basic && l.marks[this.uid]) this.draw('R14', 2)
    if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
      if (attack && t.volley093) {
        if (s.ruleset === 'run-0.9.4') this.refund094('R18', true)
        else this.refill('R18')
      }
      if (id !== 'PE05' || (s.ruleset === 'run-0.9.4' && prior === 'PE05'))
        t.volley093 = Number(s.gifts091?.current?.role === 'BLOCK')
    } else {
      if (comeback && attack && this.proc('R17')) a.block(7, false)
      if (attack && prev && face09(s, prev).kind === 'BLOCK') this.refill('R18')
    }
    if (basic) this.draw('R20')
    if (s.ruleset === 'run-0.9.4') {
      if (t.empty091) this.refund094('R23')
    } else if (t.empty091 && p.energy < 7 && this.proc('R23')) a.change('energy', p.energy + 1)
    if (row09[id] && t.settledAt === s.played.length) {
      if (this.proc('R31')) a.block(4, false)
      if (discount > 0) {
        if (s.ruleset === 'run-0.9.4') {
          if (attack && id.startsWith('MA')) this.refund094('R33', true)
        } else this.refill('R33')
      }
      if (this.proc('R61')) k.R61 = l.expression.at(-1)!
      if (this.proc('SP_MA')) s.dawn!.math = true
    }
    if (s.ruleset === 'run-0.9.4') {
      if (t.paid091 && s.gifts091!.current?.role === 'SKILL') this.refund094('R53')
      if (t.paid091 >= 3) this.refund094('R79')
    }
    if (basic && t.painted) this.draw('R35')
    if (plays.length === 1 && basic && this.proc('R55')) t.R55 = 1
    if (id.startsWith('MU') && t.actualBeat === 3 && this.proc('R57')) {
      a.draw(1)
      t.R57 = 1
    }
    if (l.paint === id) this.mostExpensive('R58', true, 1)
    if (heat > 0 && this.proc('R62')) {
      const attacked = l.records.at(-1)?.target
      const e = s.enemies.find((v) => v.hp && v.instanceId === attacked) ?? s.enemies.find((v) => v.hp)!
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') a.poison(e, Math.min(3, heat))
      else {
        e.poison = (e.poison ?? 0) + Math.min(3, heat)
        a.marker('POISON', e.poison, e.instanceId)
      }
    }
    if (discount >= 2 && s.dawn!.trade < 3 && this.proc('R70')) a.credit(1)
    if (plays.length === 5) this.refill('R74')
    if (t.previousPaid091 === 0 && t.paid091 >= 2 && this.proc('R76')) a.block(6, false)
    t.previousPaid091 = t.paid091
    if (heat >= 3 && l.science092) {
      const n = Math.min(5, l.science092.balance, p.maxHp - p.hp, 12 - (k.healed ?? 0))
      if (n > 0 && this.proc('SP_SC')) {
        l.science092.balance -= n
        k.healed = (k.healed ?? 0) + n
        a.change('hp', p.hp + n)
        this.recovered(n)
      }
    } else if (heat >= 3 && s.dawn!.paidHealth) {
      const n = Math.min(5, s.dawn!.paidHealth, p.maxHp - p.hp, 12 - (k.healed ?? 0))
      if (n > 0 && this.proc('SP_SC')) {
        a.change('hp', p.hp + n)
        this.recovered(n)
        k.healed = (k.healed ?? 0) + n
        s.dawn!.paidHealth -= n
        let remain = n
        for (const op of s.advanced!.payments) {
          const amount = Math.min(op.left, remain)
          op.left -= amount
          remain -= amount
        }
      }
    }
    if (s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4' && momentum >= 3 && this.proc('SP_PE')) {
      a.nextDraw(1)
      a.nextEnergy(1)
    }
    delete t.banner091
  }
  preBonus() {
    if (!this.real) return 0
    return (this.proc('R22') ? 4 : 0) + (this.t.actualBeat === 3 && this.proc('R28') ? 4 : 0)
  }
  basicBonus() {
    if (!this.real || !basic09(this.id)) return 0
    return spend(this.k, 'R63') + spend(this.k, 'R68')
  }
  firstHit(n: number, area: boolean) {
    if (!this.real) return n
    const { t, p } = this
    const award =
      this.l.science092 &&
      this.l.science092.total >= 6 &&
      row09[this.id] &&
      this.id.startsWith('SC') &&
      this.proc('R12')
        ? 18
        : 0
    const fixed = award + this.basicBonus() + spend(t, 'R59') + spend(t, 'R60') + spend(t, 'banner091')
    const shirt = !t.firstHit091 && p.hp * 2 <= p.maxHp && n + fixed > 0 && this.proc('R66')
    t.firstHit091 = 1
    return hit091(this.s, n, area, fixed, shirt)
  }
  afterHit(
    e: Enemy,
    before: number,
    damage: number,
    single: boolean,
    other: Enemy | undefined,
    first: boolean,
  ) {
    const { s, t, a } = this
    if (!this.real || !alive(s)) return
    const killed = before > 0 && e.hp === 0
    if (before - e.hp >= 15 && this.proc('R71')) a.nextEnergy(s.ruleset === 'run-0.9.4' ? 1 : 2)
    if (!first) return
    if (single && t.painted && !this.l.records.at(-1)?.excluded) {
      const target = other ?? e
      const bonus = other ? Math.min(12, Math.floor(damage / 2)) : 4
      if (target.hp && bonus > 0 && this.proc('R64')) a.auto(target, bonus, 'relic')
    }
    if (!alive(s)) return
    if (single && ready(s, 'R72')) {
      // A returned physical card can be used twice. Two uses of the same UID
      // are not two different throwing balls.
      for (const uid of s.played) {
        if (
          uid !== this.uid &&
          t['ball/' + uid] &&
          !t['ball/' + uid + '/' + e.instanceId] &&
          e.hp &&
          this.proc('R72')
        ) {
          a.auto(e, 7, 'relic')
          break
        }
      }
      t['ball/' + this.uid] = 1
      t['ball/' + this.uid + '/' + e.instanceId] = 1
    }
    if (this.id === 'BA03' && killed && other?.hp && this.proc('R73')) a.auto(other, 12, 'relic')
  }
  recovered(n: number) {
    if (n > 0 && !this.k.R68 && this.proc('R68')) this.k.R68 = Math.min(7, n)
  }
  // A completed device has a single expiry. Tearing one down does not enter
  // this path, even if we then install that same physical card again.
  install(device: { uid: string }) {
    if (!this.k.firstDevice091 && owns(this.s, 'SP_TE')) {
      this.k.firstDevice091 = 1
      Object.assign(device, { first091: true })
    }
  }
  expire(device: { remaining: number; first091?: boolean }) {
    if (device.first091 && this.proc('SP_TE')) device.remaining++
    else if (!this.k.R63 && this.proc('R63')) this.k.R63 = 6
  }
  emptyLunch(n: number, moved = false) {
    if (n && !this.s.dawn!.lunch) delete this.k.refilled094
    if (n >= 2 && !moved && this.proc('R42')) {
      for (const e of this.s.enemies) if (e.hp && alive(this.s)) this.a.auto(e, 7, 'relic')
    }
    if (n && !this.s.dawn!.lunch && this.proc('SP_HO')) this.k.refillLunch091 = this.s.turn + 1
  }
  close() {
    const { s, k, t, a, l } = this
    if (!alive(s)) return
    this.stashDraw()
    if (s.played.filter((u) => physical09(s, u)).length === 2) {
      if (this.proc('R29')) a.delay(6)
      if ((k.resetBeat || l.beat) !== 3 && this.proc('SP_MU')) k.resetBeat = 3
    }
    const promise = s.dawn!.promise
    if (promise?.broken && this.proc('R44')) k.R44 = 1
    if (promise?.kept && !t.attack091 && this.proc('R69')) k.R69 = 1
    if (s.turn === 1 && l.paint && !l.taped && this.proc('R36')) k.R36 = 1
  }
  carry() {
    const { a, p } = this
    const remaining = Math.min(
      6,
      this.s.ruleset === 'run-0.9.3' || this.s.ruleset === 'run-0.9.4' ? p.block : p.amplifiable,
      p.block,
    )
    if (remaining > 0 && this.proc('R56')) a.delay(remaining)
    if (ready(this.s, 'R60')) {
      const hit = a.events.find((v) => v.type === 'DAMAGE' && v.cause === 'counter' && v.damage > 0 && v.uid)
      if (hit?.type === 'DAMAGE' && hit.damage >= 2 && this.proc('R60'))
        this.k.R60 = Math.min(9, Math.floor(hit.damage / 2))
    }
  }
  begin() {
    const { k, t, l } = this
    if (Object.hasOwn(k, 'R61')) {
      l.expression.push(spend(k, 'R61'))
      t.carriedTerm091 = 1
    }
    for (const id of ['R44', 'R60', 'R69']) if (k[id]) t[id] = spend(k, id)
    if (k.refillLunch091 === this.s.turn) {
      const d = this.s.dawn!
      if (d.lunch < 3) {
        this.a.marker('LUNCH', ++d.lunch)
        if (this.s.ruleset === 'run-0.9.4') k.refilled094 = 1
      }
      delete k.refillLunch091
    }
  }
}
