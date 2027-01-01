import { playSociety092, startSocietyTurn092, reserveDiscard092, societyCard092 } from './society092'
import { basic09, paint09, row09, stronger09 } from '../content/cards09'
import { takeBoost093 } from './history093'
import { Ordinary091, ordinaryProc091 } from './ordinary091'
import { fact09 } from './exam09'
import { move, draw } from './setup'
import { beforeHit09, afterHit09, respondCard09, begin09, close09, poison09 } from './responses09'
import {
  beat09,
  device09,
  face09,
  heat09,
  hpCost09,
  momentum09,
  original09,
  parts09,
  physical09,
  picks09,
  subject09,
  trade09,
  type Action09,
  type Echo09,
} from './lesson09'
import type { CombatState, Enemy, PlayCommand } from './types'
import type { Card } from '../content'
type Port = Omit<Action09, 'draw' | 'hit' | 'choose' | 'paintPoison'>
const half = (n: number) => Math.floor(n / 2)
const next = (x: number) => (x % 3) + 1
const add = (t: Record<string, number>, key: string, n = 1) => (t[key] = (t[key] || 0) + n)
const take = (t: Record<string, number>, key: string) => {
  const n = t[key] || 0
  delete t[key]
  return n
}
const active = (s: CombatState) => s.phase !== 'WON' && s.phase !== 'LOST'

/** Each operation belongs to the engine transaction. Choices persist only identifiers. */
export class LessonBattle {
  readonly a: Action09
  readonly ordinary?: Ordinary091
  constructor(port: Port) {
    this.a = {
      ...port,
      hit: (n, e) => this.attack([n], e),
      draw: (n) => this.pull(n),
      choose: (kind, candidates, min = 1, max = min) => {
        if (!candidates.length || !active(port.s)) return
        this.l.pending = {
          kind,
          candidates,
          min: Math.min(min, candidates.length),
          max: Math.min(max, candidates.length),
        }
      },
      paintPoison: (e, n) => {
        if (this.l.paint === 'AR02' && n) {
          const other = this.live.find((v) => v !== e)
          this.a.poison(other ?? e, other ? half(n) : 2)
          this.usePaint()
        }
      },
    }
    if (port.s.ruleset === 'run-0.9.1' || port.s.ruleset === 'run-0.9.2' || port.s.ruleset === 'run-0.9.3')
      this.ordinary = new Ordinary091(this.a)
  }
  get s() {
    return this.a.s
  }
  get p() {
    return this.s.student
  }
  get l() {
    return this.s.lesson09!
  }
  get t() {
    return this.l.turn
  }
  get k() {
    return this.l.bank
  }
  get live() {
    return this.s.enemies.filter((v) => v.hp)
  }
  get record() {
    return this.l.records.at(-1)!
  }
  get uid() {
    return this.l.source ?? this.a.uid
  }
  get id() {
    return this.s.cards[this.uid]?.id
  }
  get target() {
    return this.live.find((v) => v.instanceId === this.l.target)
  }
  basic = (u: string) => basic09(this.s.cards[u].id)
  private change(key: 'heat' | 'parts' | 'momentum' | 'energy', delta: number) {
    this.a.change(
      key,
      Math.max(0, Math.min({ heat: 5, parts: 6, momentum: 4, energy: 7 }[key], this.p[key] + delta)),
    )
  }
  private discount(u: string, n = 1) {
    const s = this.s
    if (s.ruleset === 'run-0.9.3' && s.cards[u].id === 'PE08') return
    s.cards = { ...s.cards, [u]: { ...s.cards[u], discount: (s.cards[u].discount || 0) + n } }
  }
  private pull(n: number) {
    if (!active(this.s)) return []
    const before = this.s.hand.length
    draw(this.s, this.a.events, n)
    const got = this.s.hand.slice(before)
    return got
  }
  // Count DRAW events, never selections, creations, recovery or opening hands.
  extra(count: number) {
    const { t, k } = this
    if (this.ordinary && active(this.s)) count = this.ordinary.extra(count)
    if (!count || !active(this.s)) return
    add(t, 'extra', count)
    if (k.KO20) {
      const n = Math.min(count, 3 - (t.essay || 0))
      add(t, 'essay', n)
      add(t, 'queue', n)
      this.essay()
    }
  }
  private essay() {
    while (this.t.queue && active(this.s) && !this.l.pending) {
      if (this.live.length > 1) {
        this.a.choose(
          'KO20',
          this.live.map((e) => e.instanceId),
        )
        return
      }
      this.essayHit(this.live[0])
    }
  }
  private essayHit(e: Enemy) {
    this.t.queue--
    this.a.block(2, false)
    this.a.auto(e, 4, 'machine')
  }
  private discard(u: string) {
    const { s, l } = this
    move(s, this.a.events, 'hand', physical09(s, u) ? 'discard' : 'exhaust', s.hand.indexOf(u))
    if (physical09(s, u) && !l.thrown.includes(u)) l.thrown.push(u)
    if (l.society092) reserveDiscard092(s, this.a.events, [u])
  }
  discarded091(uids: string[], locked = true) {
    if (locked && this.l.society092) reserveDiscard092(this.s, this.a.events, uids)
    const uid = this.ordinary?.discarded(uids, locked)
    if (uid) this.recover(uid, 1)
  }
  // Fusions retain their own resolver. Share only direct-play counters, actual
  // payments and hit bonuses, leaving their original targeting/order untouched.
  fusionStart091(card: Card) {
    if (!this.ordinary) return
    this.l.source = this.a.uid
    delete this.t.painted
    this.t.comeback091 = Number(this.p.hp * 2 <= this.p.maxHp || (this.p.lastLoss ?? 0) >= 8)
    this.ordinary.start(card.cost, card.kind === 'ATTACK')
  }
  fusionHit091(n: number, area: boolean) {
    if (!this.ordinary) return n
    if (this.s.ruleset === 'run-0.9.3') {
      n += this.k.strength093 || 0
      if (this.t.fusionHit093) return n
      this.t.fusionHit093 = 1
      n += this.volley093(!area && !this.t.multi093) + takeBoost093(this.s)
    } else if (this.s.gifts091?.current?.replay) return n
    return this.ordinary.firstHit(n, area)
  }
  fusionFinish091(card: Card, discount: number) {
    if (!this.ordinary || !active(this.s)) return
    let heat = 0,
      hp = 0,
      momentum = 0
    for (const event of this.a.events) {
      if (event.type === 'RESOURCE_CHANGED' && event.target === 'student') {
        const paid = Math.max(0, Number(event.before) - Number(event.after))
        if (event.resource === 'heat') heat += paid
        if (event.resource === 'momentum') momentum += paid
        if (event.resource === 'hp') {
          hp += paid
          if (event.after > event.before) this.ordinary.recovered(Number(event.after) - Number(event.before))
        }
      }
      if (event.type === 'DAMAGE' && event.direct && event.damage >= 15 && ordinaryProc091(this.a, 'R71'))
        this.a.nextEnergy(2)
    }
    this.ordinary.finish(card.kind === 'ATTACK', !!this.t.comeback091, discount, heat, hp, false, momentum)
  }
  carry091() {
    this.ordinary?.carry()
  }
  private recover(u: string, off = 0) {
    const { s } = this
    if (s.hand.length >= 9) return
    const pile = s.draw.includes(u) ? 'draw' : s.discard.includes(u) ? 'discard' : 'exhaust'
    const idx = s[pile].indexOf(u)
    if (idx < 0) return
    move(s, this.a.events, pile, 'hand', idx)
    if (off) this.discount(u, off)
  }
  private copy(u: string, cost: number, split = false) {
    const { s, l } = this
    if (!this.basic(u) || !physical09(s, u) || s.hand.length >= 9 || s.cards[u].exhaust) return
    const key = 'copy09/' + s.rev + '/' + Object.keys(l.copies).length
    l.copies[key] = cost
    if (split) this.t['split/' + key] = 1
    const { id, upgrade } = s.cards[u]
    s.cards = { ...s.cards, [key]: { id, upgrade, exhaust: true } }
    s.hand.push(key)
  }
  private store(u: string, off: number, kind: string) {
    const { s, l } = this
    const pile = s.hand.includes(u) ? 'hand' : 'discard'
    move(s, this.a.events, pile, 'exhaust', s[pile].indexOf(u))
    l.stored.push({ uid: u, off, kind })
  }
  private thaw(u: string) {
    const i = this.l.stored.findIndex((x) => x.uid === u)
    if (i < 0) return
    const r = this.l.stored.splice(i, 1)[0]
    if (this.s.hand.length < 9) {
      if (r.kind === 'PE15') {
        this.recover(u)
        add(this.t, 'pass093/' + u, r.off)
      } else this.recover(u, r.off)
      this.l.stash.push(u)
    } else move(this.s, this.a.events, 'exhaust', 'discard', this.s.exhaust.indexOf(u))
  }
  private heal(n: number) {
    const amount = Math.min(12 - (this.k.healed || 0), this.p.maxHp - this.p.hp, n)
    if (amount > 0) {
      this.a.change('hp', this.p.hp + amount)
      add(this.k, 'healed', amount)
      this.t.healed = 1
      this.ordinary?.recovered(amount)
    }
  }
  private echo(r: Echo09, factor = 1, cap = Infinity, sourceUid?: string) {
    if (!active(this.s)) return
    if (r.attack) {
      const e = r.target ? this.live.find((v) => v.instanceId === r.target) : this.live[0]
      if (e) this.a.auto(e, Math.min(cap, Math.floor(r.attack * factor)), 'machine', sourceUid)
    } else if (r.block) this.a.block(Math.min(cap, Math.floor(r.block * factor)), false)
  }
  private usePaint() {
    const { l, s, t } = this
    fact09(s, 'paintApplied')
    t.painted = 1
    if (
      !take(t, 'AR17') &&
      !(this.ordinary && basic09(this.id) && physical09(s, this.uid) && ordinaryProc091(this.a, 'SP_AR'))
    )
      delete l.paint
    delete l.taped
    if (basic09(this.id) && take(t, 'AR06'))
      this.copy(this.uid, Math.max(0, face09(s, this.uid).cost - (t['up/AR06'] ? 2 : 1)))
  }
  private prints() {
    if (this.t.painted && this.k.AR20) {
      this.k.AR20--
      this.echo(this.record, 1, 16)
      this.echo(this.record, 1, 16)
    }
  }
  private split(n: number, count: number, plus: number) {
    return Array.from({ length: count }, (_, i) => Math.floor(n / count) + (i ? 0 : n % count) + plus)
  }
  private volley093(single: boolean) {
    return take(this.t, 'receive093') + (single ? take(this.t, 'toss093') : 0)
  }
  private attack(amounts: number[], enemy?: Enemy, area = false) {
    const { l, s, t, id, record, a } = this,
      single = !area && amounts.length === 1
    if (!amounts.length) return 0
    let contacts = 0
    const rev = s.ruleset === 'run-0.9.3'
    const split093 = single && ((id.startsWith('MA') && t.MA08) || t.AR05 || t.MU16)
    const attackBonus = rev ? take(t, 'bonus') : 0
    const strength = (l.bank.strength093 || 0) * (id === 'PE14' ? 3 : 1) + attackBonus
    const volley = rev ? this.volley093(single && !split093 && l.paint !== 'AR02' && id !== 'ET13') : 0
    const firstOnly = volley + takeBoost093(s)
    const sports = !!(t.PE02 || t.PE05)
    const reaction = take(t, 'SC05')
    let n =
      amounts[0] +
      (split093 ? 0 : strength + firstOnly) +
      reaction +
      take(t, 'KO09/' + this.uid) +
      take(t, 'bonus')
    // A shared AOE value must not spread a first-target relic across enemies.
    const bonus = !basic09(id) && !record.attack && this.ordinary ? this.ordinary.preBonus() : 0
    let following = n - firstOnly - (l.science092 ? reaction : 0)
    n += bonus
    if (id.startsWith('SC') && take(t, 'SC16')) {
      const scale = t['up/SC16'] ? 1.75 : 1.5
      n = Math.floor(n * scale)
      following = Math.floor(following * scale)
    }
    if (basic09(id)) n += take(t, 'SC14')
    if (single) n = (n + take(t, 'PE05')) * (take(t, 'PE02') ? 2 : 1)
    const penalty = take(t, 'ET17')
    n = Math.max(0, n - penalty)
    following = Math.max(0, following - penalty)
    let spread = false
    if (l.paint === 'AR01' && !id.startsWith('AR')) {
      n += t['up/AR01'] ? 7 : 5
      following += t['up/AR01'] ? 7 : 5
      this.usePaint()
    }
    if (l.paint === 'AR11') {
      a.block(n - half(n))
      n = half(n)
      following = half(following)
      this.usePaint()
    }
    if (l.paint === 'AR02' && !area) {
      spread = true
      this.usePaint()
    }
    const dots = single && !!t.AR05
    if (single && id.startsWith('MA') && t.MA08) amounts = this.split(n, 2, take(t, 'MA08') - 1)
    else if (dots) {
      delete t.AR05
      amounts = this.split(n, 3, t['up/AR05'] ? 2 : 1)
    } else if (single && t.MU16) amounts = this.split(n, 3, take(t, 'MU16') - 1)
    else amounts[0] = n
    const focus = enemy ?? this.target ?? this.live[0]
    const other = this.live.filter((v) => v !== (this.ordinary && !area ? focus : enemy))
    const decal = !area && take(t, 'AR04'),
      mural = !area && take(t, 'AR08'),
      pop = !area && take(t, 'AR14'),
      cymbal = take(t, 'MU07')
    const targets = area ? this.live : [focus]
    for (const e of targets) {
      if (!e?.hp || !active(s)) continue
      for (const [i, value] of amounts.entries()) {
        if (!e.hp || !active(s)) break
        const firstHit = !i && !record.attack
        let damage =
          area && (bonus || firstOnly || (l.science092 && reaction)) && !firstHit && !i
            ? following
            : value + (spread && !other.length && (!i || dots) ? 2 : 0)
        if (split093 || i) damage += strength + (!i ? firstOnly : 0)
        if (firstHit) {
          if (this.ordinary) damage = this.ordinary.firstHit(damage, area || id === 'ET13')
          record.attack = damage
          record.target = e.instanceId
        }
        if (!rev && (id.startsWith('PE') || (sports && basic09(id)))) fact09(s, 'maxSportsHit', damage)
        const before = e.hp
        const start = a.events.length
        a.direct(e, damage, i + 1)
        if (
          rev &&
          physical09(s, this.uid) &&
          (id.startsWith('PE') || (basic09(id) && (l.bank.strength093 || (!i && volley))))
        ) {
          const event = a.events
            .slice(start)
            .find((evt) => evt.type === 'DAMAGE' && evt.direct && evt.target === e.instanceId)
          if (event?.type === 'DAMAGE') {
            fact09(s, 'maxSportsHit', event.raw)
            if (id.startsWith('PE') && event.raw >= 20 && ordinaryProc091(a, 'SP_PE')) {
              a.nextEnergy(1)
              a.nextDraw(1)
            }
          }
        }
        if (!i) contacts++
        this.ordinary?.afterHit(
          e,
          before,
          damage,
          !area && id !== 'ET13',
          other.find((v) => v !== e && v.hp),
          firstHit,
        )
        if (spread && other[0]?.hp && (!i || dots)) a.auto(other[0], half(value), 'machine')
        if (i) continue
        if (decal) {
          const target = other[0] ?? e
          if (target.hp) a.auto(target, Math.floor((damage * decal) / (other.length ? 2 : 4)), 'machine')
        }
        if (mural || cymbal)
          for (const target of other)
            if (target.hp) a.auto(target, Math.floor(damage * (mural ? 0.5 : 0.4)), 'machine')
        if (pop)
          for (let j = 0; j < 2; j++)
            for (const target of this.live) a.auto(target, Math.min(18, damage), 'machine')
      }
    }
    return contacts
  }
  private playBasic(card: Card) {
    const { a, l, s, id, uid, t } = this,
      craft = l.marks[uid],
      flip = l.paint === 'AR16'
    let n = Number(card.ops[0][1])
    if (this.ordinary && (id === 'BA02') === flip) n += this.ordinary.preBonus()
    if (t['split/' + uid]) n = half(n)
    if (craft) {
      fact09(s, 'craftedUsed')
      if (craft === 'TE05') n += 5
      if (craft === 'TE15') n *= 2
      if (craft === 'TE13') a.delay(5)
    }
    if (t.MU10) n += t.MU10-- === 2 ? 2 : 5
    if (t.ET14) n *= 2
    n *= take(t, 'oath') || 1
    if (t.AR12) {
      n *= 3
      delete t.AR12
    }
    if (t.HO20 && l.stash.includes(uid)) {
      n *= 3
      delete t.HO20
    }
    if (l.society092) n += take(t, 'socialBonus')
    const stamp = l.paint === 'AR09'
    if (l.paint === 'AR03') n *= 2
    if (flip || stamp || l.paint === 'AR03' || l.paint === 'AR15') this.usePaint()
    if ((id === 'BA02') !== flip) {
      n += this.ordinary?.basicBonus() ?? 0
      const before = this.p.block
      a.block(n)
      this.record.block = this.ordinary ? this.p.block - before : n
    } else {
      this.attack([n])
      if (t.HO05) {
        this.echo(this.record)
        delete t.HO05
      }
    }
    if (stamp) this.echo(this.record, 0.5)
    if (t.AR13) {
      delete t.AR13
      if (this.record.attack) a.block(this.record.attack)
      else if (this.live[0]) a.auto(this.live[0], n, 'machine')
    }
    if (l.society092) {
      const repeats = take(t, 'socialEcho')
      for (let i = 0; i < repeats && active(s); i++) this.echo(this.record, 1, Infinity, uid)
    }
    if (t.SO04) {
      delete t.SO04
      this.echo(this.record)
    }
  }
  private device(d: (typeof this.l.devices)[number]) {
    const { s, a } = this
    if (!active(s)) return
    const id = s.cards[d.uid].id
    if (id === 'TE04') {
      const i = s.discard.findIndex(this.basic)
      if (i < 0) return
      move(s, a.events, 'discard', 'draw', i)
      s.draw.unshift(s.draw.pop()!)
    } else if (id === 'TE03' || id === 'TE06') a.block(d.power, false)
    else {
      const target = this.live.find((e) => e.instanceId === d.target) ?? this.live[0]
      if (target) a.auto(target, d.power, 'machine', d.uid)
    }
    fact09(s, 'deviceProc')
  }
  private install(id: string) {
    const { l, p, s, uid, k } = this
    const boost = id === 'TE02' && p.parts > 0
    if (boost) this.change('parts', -1)
    const pens = [...s.hand, ...s.draw, ...s.discard].filter(
      (u) => l.marks[u] && s.cards[u].id === 'BA01',
    ).length
    const powers: Record<string, number> = {
      TE02: boost ? 9 : 4,
      TE03: 5,
      TE04: 0,
      TE06: 9,
      TE08: 10,
      TE12: 8 + Math.min(2, pens) * 6,
      TE14: 6,
    }
    const d = { uid, remaining: device09[id], power: powers[id], target: l.target }
    l.devices = l.devices.filter((v) => v.uid !== uid)
    if (l.devices.length >= (k.TE20 ? 2 : 1)) l.devices.shift()
    this.ordinary?.install(d)
    l.devices.push(d)
    if (d.target) this.t['aim/' + uid] = 1
    if (k.TE20) this.device(d)
  }

  // Choose each actual device's opponent before the first end-of-turn effect.
  aimDevices() {
    if (this.live.length < 2) return false
    const d = this.l.devices.find(
      (v) => v.target && (!this.t['aim/' + v.uid] || !this.live.some((e) => e.instanceId === v.target)),
    )
    if (!d) return false
    this.l.source = d.uid
    this.t.stop = 1
    this.a.choose(
      this.id + 'aim',
      this.live.map((e) => e.instanceId),
    )
    return true
  }

  select(uids: string[]) {
    const { l, s, t, k, a } = this,
      { kind } = l.pending!,
      [u] = uids
    const up = t['up/' + kind] || 0
    const basic = this.basic,
      cost = (v: string) => face09(s, v).cost
    const bottom = (v: string) => move(s, a.events, 'hand', 'draw', s.hand.indexOf(v))
    const d = l.devices.find((x) => x.uid === u)
    const before = l.thrown.length
    const choose = a.choose
    delete l.pending
    if (kind.endsWith('aim')) {
      const device = l.devices.find((v) => v.uid === this.uid)!
      device.target = u
      t['aim/' + device.uid] = 1
      return
    }
    switch (kind) {
      case 'KO03':
        this.discard(u)
        a.draw((basic(u) ? 2 : 1) + up)
        break
      case 'KO06':
        l.returned.push(u)
        this.recover(u, 1)
        break
      case 'KO07':
        this.discard(u)
        break
      case 'KO08':
        s.draw.splice(0, uids.length, ...uids)
        a.draw(1)
        break
      case 'KO13':
        uids.forEach(bottom)
        choose(
          'KO13b',
          l.fresh.filter((x) => s.hand.includes(x)),
        )
        break
      case 'KO13b':
      case 'MA03':
      case 'PE13':
        this.discount(u, 1 + up)
        break
      case 'KO14':
      case 'ET04':
        uids.forEach((v) => this.discount(v))
        break
      case 'KO15':
      case 'HO03':
      case 'HO09':
      case 'HO18':
      case 'HO20':
        if (kind === 'HO20' && uids.length === 3) k.HO20 = 1
        for (const v of uids)
          this.store(v, kind === 'HO20' ? 2 : kind === 'HO18' || kind === 'HO03' ? 1 + up : up, kind)
        if (kind === 'HO09') this.heal(5)
        break
      case 'KO16':
        this.discard(u)
        a.hit(5)
        if (cost(u) >= 2) a.draw(2)
        break
      case 'KO20':
        this.essayHit(this.live.find((v) => v.instanceId === u)!)
        break
      case 'MA04':
        if (up) this.discount(u)
        l.fixed[u] = 1
        l.shifted[u] = 0
        break
      case 'MA09':
      case 'AR19':
        this.discard(u)
        for (let i = 0; i < 2; i++) this.copy(u, kind === 'MA09' ? 1 : 0, kind === 'MA09')
        break
      case 'MA15':
        uids.forEach((v) => add(l.shifted, v))
        break
      case 'MA17':
        this.discount(u, t.MA17 + up)
        break
      case 'PE10':
        a.hold(u)
        add(k, 'PE10', 2 + up)
        break
      case 'TE01':
        this.discard(u)
        this.change('parts', s.cards[u].id === 'BA02' ? 3 : 2)
        break
      case 'TE05':
      case 'TE13':
      case 'TE15':
      case 'TE19':
        l.marks[u] = kind
        if (kind === 'TE19') k['sanded/' + u] = 1 + up
        s.cards = {
          ...s.cards,
          [u]: { ...s.cards[u], processed: kind === 'TE05' ? 5 : kind === 'TE15' ? 7 : 1 },
        }
        break
      case 'TE07':
        this.change('parts', d!.remaining)
        l.devices.splice(l.devices.indexOf(d!), 1)
        break
      case 'TE09':
        d!.remaining += 1 + up
        break
      case 'TE10':
      case 'HO17':
        l.returned.push(u)
        this.recover(u, 1)
        break
      case 'TE11':
        if (s.discard.includes(u)) move(s, a.events, 'discard', 'exhaust', s.discard.indexOf(u))
        else this.discard(u)
        this.change('parts', 2)
        break
      case 'TE17':
        this.discard(u)
        this.change('parts', cost(u))
        break
      case 'TE18':
        this.device(d!)
        break
      case 'AR07':
        delete l.paint
        this.recover(u, up)
        break
      case 'AR10':
        if (up) k['mask/' + u] = 1
        l.taped = { paint: l.paint!, uid: u }
        delete l.paint
        a.hold(u)
        break
      case 'AR18':
        this.recover(u, 1)
        choose('AR18b', s.discard.filter(basic))
        break
      case 'AR18b':
        this.recover(u, 1)
        break
      case 'HO06':
        this.thaw(u)
        if (t['up/HO06']) this.discount(u)
        break
      case 'HO07':
        a.hold(u)
        k['ice/' + u] = 1
        break
      case 'HO08':
        this.discard(u)
        this.heal(6)
        break
      case 'HO15':
        this.discount(u, 2)
        break
      case 'ET09':
        l.vote = u
        break
      case 'MU06':
      case 'SO07':
        this.discard(u)
        choose(
          kind + 'b',
          s.discard.filter((v) => v !== u && basic(v)),
        )
        if (kind === 'SO07') a.credit(1)
        break
      case 'MU06b':
        this.recover(u, t.MU06)
        break
      case 'SO07b':
      case 'SO17':
        this.recover(u)
        break
      case 'SO01':
        this.discard(u)
        a.credit(1)
        a.draw(1 + up)
        break
      case 'SO03': {
        this.discard(u)
        const opts = s.draw.filter((v) => original09(s, v) && subject09(s, v) !== 'SO')
        if (opts.length) choose('SO03b', opts)
        else choose('SO03b', s.draw.filter(basic), 1, 2)
        break
      }
      case 'SO03b':
        uids.forEach((v) => this.recover(v))
        fact09(s, 'trade')
        break
      case 'SO04':
        if (u === 'draw') a.draw(2 + up)
        else t.SO04 = 1
        break
      case 'SO06':
        this.discard(u)
        choose(
          'SO06b',
          s.hand.filter((v) => subject09(s, v) && subject09(s, v) !== 'SO'),
        )
        break
      case 'SO06b':
      case 'SO16':
        this.discount(u, 2)
        fact09(s, 'trade')
        break
      case 'SO10':
        this.discard(u)
        a.credit(2 + up)
        break
      case 'SO11':
      case 'SO20': {
        const pool = kind === 'SO20' ? [...s.discard, ...s.draw] : s.draw
        const opts = pool.filter((v) => subject09(s, v) && subject09(s, v) !== subject09(s, u))
        this.recover(u, kind === 'SO20' ? 3 : 0)
        choose(kind + 'b', opts)
        break
      }
      case 'SO11b':
      case 'SO20b':
        this.recover(u, kind === 'SO20b' ? 3 : 0)
        break
      case 'SO12':
        if (uids.length) a.credit(-uids.length)
        uids.forEach((v) => this.discount(v))
        break
      case 'SO19':
        this.discount(u, s.dawn!.trade + up)
        a.credit(-s.dawn!.trade)
        break
    }
    if (this.ordinary) {
      for (const uid of l.thrown.slice(before)) t['discard091/' + uid] = 1
      if (!l.pending) {
        const drops = l.thrown.filter((uid) => take(t, 'discard091/' + uid))
        if (drops.length) this.discarded091(drops, false)
      }
    }
    this.essay()
  }
  private sports093(card: Card, up: number) {
    const { s, l, a, t, k, p, id, target: e } = this
    const pick = l.society092!.answers?.[0]
    delete l.society092!.answers
    switch (id) {
      case 'PE01':
        a.hit(Math.floor((p.maxHp * (20 + up * 5)) / 100))
        break
      case 'PE02':
        a.hit(Math.floor((p.maxHp * (25 + up * 5)) / 100))
        a.block(10)
        break
      case 'PE03':
        a.block(7 + up * 3)
        add(t, 'receive093', 3)
        break
      case 'PE04':
        a.hit(20 + up * 5)
        a.change('attackLocked', true)
        break
      case 'PE05':
        add(t, 'toss093', 6 + up * 3)
        break
      case 'PE06':
        this.strip(e!, 12)
        a.hit(6 + up * 3)
        break
      case 'PE07':
        a.block(5 + up * 3)
        add(k, 'strength093')
        break
      case 'PE08':
        a.hit(card.cost * (13 + up * 2))
        break
      case 'PE09':
        a.hit(9 + up * 3)
        break
      case 'PE10':
        a.hit(e!.block ? 8 : 14 + up * 4)
        break
      case 'PE11':
        add(k, 'strength093', 2 + up)
        break
      case 'PE12':
        t.dodge093 = Math.max(t.dodge093 || 0, 1 + up)
        break
      case 'PE13':
        add(t, 'pass093/' + pick!, 1 + up)
        break
      case 'PE14':
        a.hit(12 + up * 4)
        break
      case 'PE15':
        this.store(pick!, 1 + up, 'PE15')
        break
      case 'PE16':
        a.hit(17 + up * 4)
        break
      case 'PE17':
        this.recover(pick!)
        add(t, 'pass093/' + pick!, 1 + up)
        break
      case 'PE18': {
        const start = a.events.length
        a.hit(22 + up * 6)
        if (!e!.hp && active(s)) {
          const event = a.events
            .slice(start)
            .findLast((evt) => evt.type === 'DAMAGE' && evt.direct && evt.target === e!.instanceId)
          const next = this.live[0]
          if (next && event?.type === 'DAMAGE') {
            const excess = event.raw - event.disrupted - event.blocked - event.damage - (event.reduced || 0)
            if (excess > 0) a.auto(next, excess, 'machine', this.uid)
          }
        }
        break
      }
      case 'PE19':
        a.hit(18)
        break
      case 'PE20':
        this.attack([p.hp * 2 <= p.maxHp ? 44 + 10 * up : 22], undefined, true)
        break
      default:
        throw Error('Unknown sports card ' + id)
    }
  }
  play(c: PlayCommand, card: Card, base: number, extra: number, discount = 0) {
    const { s, l, a, t, k, p } = this,
      { uid } = c,
      { id } = card,
      up = s.cards[uid].upgrade || 0
    l.source = uid
    l.target = c.target
    delete t.painted
    const hidden = l.taped && l.taped.uid !== uid ? l.paint : undefined
    if (hidden) delete l.paint
    const e = this.target,
      b = beat09(l),
      third = b === 3,
      prev = l.records.at(-1),
      first = !prev
    t.actualBeat = b
    const xCost = s.ruleset === 'run-0.9.3' && id === 'PE08'
    const x = l.expression.at(-2)!,
      y = l.expression.at(-1)!,
      z =
        id === 'MA12' || (c.repeat091 && this.ordinary && ordinaryProc091(a, 'R32'))
          ? y
          : xCost
            ? card.cost
            : base + (l.shifted[uid] || 0)
    const ba = basic09(id),
      subject = subject09(s, uid)
    const revised = s.ruleset === 'run-0.9.3'
    const saved = s.festival!.saved - (revised ? 0 : s.gifts091 ? discount : base - card.cost)
    const hp = hpCost09(s, id),
      heat = p.heat,
      m = p.momentum,
      comeback = p.hp * 2 <= p.maxHp || (p.lastLoss || 0) >= 8
    const beforeBlock = s.festival!.gained,
      firstEvent = a.events.length
    const paidInstallation = !!device09[id] && (id === 'TE02' ? p.parts > 0 : parts09[id] > 0)
    const lunch = s.dawn!.lunch
    this.ordinary?.start(card.cost, card.kind === 'ATTACK')
    if (extra && (s.ruleset !== 'run-0.9.3' || card.kind === 'ATTACK')) t.bonus = extra
    if (third && physical09(s, uid)) fact09(s, 'thirdBeatPlayed')
    if (physical09(s, uid) && l.stash.includes(uid)) fact09(s, 'storedUsed')
    if (row09[id]?.cost === 0 || (l.science092 && id === 'SC16')) t['up/' + id] = up
    if (hp) {
      a.change('hp', p.hp - hp)
      a.payment(uid, hp)
    }
    const heatCost = heat09[id] || (id === 'SC14' && heat ? 1 : id === 'SC10' || id === 'SC20' ? heat : 0)
    if (heatCost) {
      this.change('heat', -heatCost)
      if (!l.science092 && k.SC15) {
        this.change('heat', 1)
        k.SC15--
      }
    }
    if (parts09[id]) this.change('parts', -parts09[id])
    if (s.ruleset !== 'run-0.9.3' && momentum09[id]) this.change('momentum', -momentum09[id])
    if (!l.society092 && trade09[id]) a.credit(-trade09[id])
    if (subject === 'SC') delete t.SC17
    if (subject === 'MA' && card.kind === 'ATTACK') {
      delete t.MA12
      delete t.exchange093
    }
    if (ba) {
      delete t.MU04
      delete t.MU17
      delete t.HO12
      if (t.SO09) {
        t.SO09--
        fact09(s, 'trade')
      }
    }
    if (!xCost && third && original09(s, uid) && subject !== 'MU') delete t.MU19
    if (!xCost && subject && subject !== 'SO' && take(t, 'transfer')) fact09(s, 'trade')
    if (!xCost) delete t.nextOff
    const free = !xCost && t.ET14
    if (t.MU13) t.MU13--
    else l.beat = next(l.beat)
    const records = l.records.slice(-2)
    l.records.push({
      id,
      ...(!physical09(s, uid) || s.cards[uid].exhaust || row09[id]?.rarity === '전설'
        ? { excluded: true }
        : {}),
    })
    const math = (n: number, success: boolean, all = false) => {
      if (success) {
        fact09(s, 'mathBonus')
        t.settledAt = s.played.length
      }
      this.attack([n], e, all)
    }
    const hit = a.hit,
      draw = a.draw
    const streak = (v: boolean[]) => Math.min(3, v.slice(-3).reverse().concat(false).indexOf(false))
    const opts = l.society092 && societyCard092(id) ? undefined : picks09(s, id, uid)
    const bodyHeat = p.heat
    if (id === 'MA17') t.MA17 = y === 1 ? 2 : 1
    if (id === 'MU06') t.MU06 = Number(third)
    if (ba) this.playBasic(card)
    else if (s.ruleset === 'run-0.9.3' && id.startsWith('PE')) this.sports093(card, up)
    else if (revised && id === 'KO06') {
      const u = l.society092!.answers![0]
      delete l.society092!.answers
      l.returned.push(u)
      this.recover(u, 2 + up)
    } else if (l.society092 && societyCard092(id))
      playSociety092(a, (u) => {
        this.discard(u)
        this.discarded091([u], false)
      })
    else if (/^(EN|HI|ET)/.test(id)) respondCard09(a, id, e)
    else if (opts) {
      const min = id === 'MA15' ? 2 : 1,
        max = id === 'HO18' ? 2 : id === 'HO20' ? 3 : min
      a.choose(id, opts, min, max)
    } else if (device09[id]) this.install(id)
    else if (paint09.has(id)) {
      l.paint = id
      if (id === 'AR15') t.AR15 = 1 + up
      if (!l.palette.includes(id)) l.palette.push(id)
    } else
      switch (id) {
        case 'KO01':
          hit(4)
          draw(1)
          break
        case 'KO02':
          a.block(4)
          draw(1)
          break
        case 'KO04':
          this.attack(Array(Math.min(5, 2 + (t.extra || 0))).fill(2))
          break
        case 'KO05':
          if (l.lastBlock) hit(6 + (revised ? 3 * up : 0))
          else a.block(3)
          if (revised) draw(1)
          break
        case 'KO07':
          if (s.hand.length <= 2) a.block(7)
          else {
            a.block(4)
            a.choose(id, [...s.hand])
          }
          break
        case 'KO08':
          a.choose(id, s.draw.slice(0, 3 + up), 3 + up)
          break
        case 'KO09': {
          const [v] = draw(1)
          if (v && face09(s, v).kind === 'ATTACK') t['KO09/' + v] = 4
          break
        }
        case 'KO10':
          draw(1)
          a.nextDraw(2)
          break
        case 'KO11':
          move(s, a.events, 'hand', 'draw', s.hand.length - 1)
          draw(1 + up)
          t.KO11 = 1
          break
        case 'KO12': {
          const n = s.hand.length
          ;[...s.hand].forEach((v) => this.discard(v))
          draw(Math.min(n + 2, 6))
          break
        }
        case 'KO13':
          l.fresh = draw(3)
          a.choose(id, [...s.hand], 2)
          break
        case 'KO14':
          if (revised) {
            t.writing093 = 1
            draw(3 + up)
            break
          }
          draw(3)
          a.choose(id, [...s.hand], 0, 3)
          break
        case 'KO17':
          draw(2 + up)
          break
        case 'KO18':
          a.block(Math.min(12, 3 * t.extra))
          if (t.extra >= 3) draw(1)
          break
        case 'KO19':
          if (revised) {
            this.attack(Array.from({ length: Math.min(6 + up, 3 + (t.extra || 0)) }, (_, i) => i + 1))
            break
          }
          hit(10)
          draw(3)
          break
        case 'KO20':
          k.KO20 = 3
          draw(2)
          break
        case 'MA01': {
          const ok = x === 0 && y === 1
          math(ok ? 25 + up * stronger09.MA01 : 5, ok)
          break
        }
        case 'MA02':
          math(y === 1 ? 12 : 3, y === 1)
          break
        case 'MA05': {
          const ok = x !== undefined && x === y
          math(ok ? 16 : 3, ok)
          break
        }
        case 'MA06':
          math(6 + (revised ? 4 * up : 0) + Math.min(21, saved * 7), saved > 0)
          break
        case 'MA15':
          l.expression.splice(-2, 2, y, x)
          if (up) t.exchange093 = 1
          break
        case 'MA07':
          math(Math.abs(x - y) * 5, x !== y)
          break
        case 'MA08':
          t.MA08 = y === 1 ? 5 : 1
          break
        case 'MA10':
          a.block(Math.min(13, 3 * y + 4))
          break
        case 'MA11': {
          const ok = x % 2 === 1 && y % 2 === 0 && z % 2 === 1
          math(ok ? 17 : 4, ok)
          break
        }
        case 'MA12':
          t.MA12 = 1 + up
          break
        case 'MA13': {
          const count = streak(l.expression.map((v) => v === 1))
          math(6 * 2 ** count, count > 0)
          break
        }
        case 'MA14': {
          const count = streak(l.records.slice(0, -1).map((v) => v.id.startsWith('MA')))
          math(10 * 2 ** count, count > 0)
          break
        }
        case 'MA16': {
          const ok = x + y === 3 && x !== y
          math(ok ? 18 : 4, ok)
          break
        }
        case 'MA18':
          math(15, true, true)
          break
        case 'MA19':
          math(6 + Math.min(3, y) ** 3, y > 0)
          break
        case 'MA20':
          math(5 * (Math.min(3, x) ** 2 + Math.min(3, y) ** 2), x + y > 0)
          break
        case 'SC01':
          hit(42 + up * stronger09.SC01)
          this.change('heat', 1)
          break
        case 'SC02':
          this.attack([13], undefined, true)
          break
        case 'SC03':
          this.change('heat', 2 + up)
          break
        case 'SC04':
          hit(9)
          this.change('heat', 1)
          break
        case 'SC05':
          this.change('heat', 2)
          add(t, 'SC05', 4)
          break
        case 'SC06':
          this.change('heat', Math.min(3, l.science092?.last ?? s.advanced!.payments.length))
          break
        case 'SC07':
          a.nextEnergy(2)
          break
        case 'SC08':
          hit(heat ? 16 : 22)
          break
        case 'SC09':
          if (l.science092 && l.science092.last >= 3) this.attack([5 + 3 * heat, 5 + 3 * heat])
          else hit(5 + 3 * heat)
          break
        case 'SC10':
          hit(heat * 6)
          break
        case 'SC11':
          hit(8)
          if (l.science092) l.science092.ribbon += 2
          else add(k, 'SC11', 2)
          break
        case 'SC12':
          this.attack([this.live.length === 1 ? 84 : 52], undefined, true)
          break
        case 'SC13': {
          const n = this.live.length
          const struck = this.attack([14], undefined, true)
          this.change('heat', l.science092 ? struck : n)
          break
        }
        case 'SC14':
          add(t, 'SC14', (heat ? 10 : 6) + 2 * up)
          break
        case 'SC15':
          if (l.science092) l.science092.insulation = 2
          else k.SC15 = 2
          break
        case 'SC16':
          if (l.science092) this.change('heat', 2)
          t.SC16 = 1
          break
        case 'SC17':
          t.SC17 = 2
          break
        case 'SC18':
          this.change('energy', 3)
          if (l.science092) this.change('heat', 3)
          break
        case 'SC19':
          this.strip(e!, 16)
          hit(22)
          break
        case 'SC20':
          this.attack(Array.from({ length: heat }, (_, i) => 8 + 3 * i))
          break
        case 'PE01':
          this.change('momentum', (s.played.length === 2 ? 2 : 1) + up)
          break
        case 'PE02':
          t.PE02 = 1
          break
        case 'PE03':
          hit(comeback ? 26 : 13)
          a.change('attackLocked', true)
          break
        case 'PE04':
          this.change('momentum', -m)
          hit(m * 8)
          if (e!.hp && !take(t, 'PE16')) a.nextDraw(-1)
          break
        case 'PE05':
          this.change('momentum', 2)
          add(t, 'PE05', 5)
          break
        case 'PE06':
          hit(p.lastLoss ? 20 : 12)
          break
        case 'PE07':
          this.change('momentum', -m)
          a.block(m * 4)
          break
        case 'PE08':
          this.change('momentum', -m)
          hit(m * 10 + (p.energy ? 0 : 20))
          t.stop = 1
          break
        case 'PE09':
          this.change('momentum', records.length === 2 && records.every((v) => basic09(v.id)) ? 3 : 1)
          break
        case 'PE11':
        case 'PE16':
          t[id] = 1
          break
        case 'PE12':
          this.change('momentum', first ? 3 : 1)
          break
        case 'PE14':
          if (c.spend) this.change('momentum', -1)
          hit(c.spend ? 19 : 9)
          break
        case 'PE15':
          hit(25)
          if (e!.hp && !take(t, 'PE16')) a.nextEnergy(-1)
          break
        case 'PE17':
          if (comeback) this.change('momentum', -m)
          hit(8 + (comeback ? 6 * m : 0))
          break
        case 'PE18':
          hit(20)
          if (!e!.hp && this.live.length) a.auto(this.live[0], 12, 'machine')
          break
        case 'PE19':
          hit(e!.hp * 4 <= e!.maxHp ? 30 : 6)
          break
        case 'PE20':
          hit(comeback ? 76 : 38)
          if (e!.hp && !take(t, 'PE16')) k.PE20 = 1
          break
        case 'TE16':
          add(k, 'TE16', Math.min(3, 6 - p.parts))
          this.change('parts', 3)
          draw(1 + up)
          break
        case 'TE20':
          k.TE20 = 1
          l.devices.forEach((v) => this.device(v))
          break
        case 'AR04':
          t.AR04 = l.paint ? 2 : 1
          break
        case 'AR05':
        case 'AR06':
        case 'AR08':
        case 'AR12':
        case 'AR13':
        case 'AR14':
        case 'AR17':
          t[id] = 1
          break
        case 'AR20':
          k.AR20 = 2
          break
        case 'MU01':
        case 'MU05':
          add(t, 'musicReduction', id === 'MU05' ? 4 : third ? 11 : 3)
          if (id === 'MU05' && third) a.nextEnergy(1)
          break
        case 'MU02':
          if (up) t.nextOff = 1
          l.beat = ((l.beat + 1) % 3) + 1
          break
        case 'MU03':
          this.echo(prev!, third ? 1 : 0.5)
          break
        case 'MU04':
          l.beat = next(l.beat)
          t.MU04 = 1 + up
          break
        case 'MU07':
          t.MU07 = 1
          break
        case 'MU08':
          l.beat = t.MU12 ? 2 : 3
          t.nextOff = 1
          break
        case 'MU09':
          k.resetBeat = 3
          a.nextEnergy(1 + up)
          t.stop = 1
          break
        case 'MU10':
          t.MU10 = 2
          break
        case 'MU11':
          this.echo(prev!)
          if (third) this.echo(prev!)
          break
        case 'MU12':
          t.MU12 = t.MU12 ? 0 : 1
          draw(1)
          break
        case 'MU13':
          t.MU13 = 2
          draw(1)
          break
        case 'MU14':
          for (const v of records) {
            this.echo(v, 1, 16)
            this.echo(v, 1, 16)
          }
          break
        case 'MU15':
          t.nextOff = 1 + up
          break
        case 'MU16':
          t.MU16 = third ? 4 : 1
          break
        case 'MU17':
          t.MU17 = 2 + up
          break
        case 'MU18':
          if (third) t['reduce/' + e!.instanceId] = 15
          else k.resetBeat = 1
          break
        case 'MU19':
          t.MU19 = 3 + up
          break
        case 'MU20':
          l.encore = l.records.find((v) => !v.excluded && !v.id.startsWith('MU') && (v.attack || v.block))
          k.MU20 = 2
          this.echo(l.encore!, 1, 20)
          break
        case 'HO01':
        case 'HO19': {
          const n = Math.min(p.energy, id === 'HO01' ? 2 : 3, 3 - s.dawn!.lunch)
          this.change('energy', -n)
          a.food(n)
          if (id === 'HO19' && n >= 2) a.nextDraw(2 + up)
          break
        }
        case 'HO02':
          this.heal(p.hp * 2 <= p.maxHp ? 7 : 4)
          break
        case 'HO04':
          a.food(-1)
          this.heal(5 + 2 * up)
          break
        case 'HO05':
          a.nextEnergy(2)
          k.HO05 = 1
          break
        case 'HO10':
          a.food(-1)
          add(k, 'due/' + (s.turn + 2), 2 + up)
          break
        case 'HO11':
        case 'HO14': {
          const n = s.dawn!.lunch
          a.food(-n)
          if (id === 'HO11') draw(n)
          else {
            this.heal(4 * n)
            a.nextEnergy(n)
            a.nextDraw(n)
          }
          break
        }
        case 'HO12':
          k.HO12 = 2
          break
        case 'HO13':
          k.HO13 = 3
          break
        case 'HO16':
          if (!p.energy) this.heal(5)
          break
        case 'SO02':
          t.transfer = 1 + up
          break
        case 'SO04':
          a.choose(id, ['draw', 'echo'])
          break
        case 'SO05':
          if (prev && !prev.id.startsWith('SO')) a.credit(1)
          t.transfer = 1
          break
        case 'SO08': {
          const mixed =
            new Set(s.played.filter((v) => original09(s, v)).map((v) => subject09(s, v))).size >= 2
          draw(
            mixed ||
              (l.records.some((v) => v.id === 'BA02') &&
                l.records.some((v) => v.id === 'BA01' || v.id === 'BA03'))
              ? 2
              : 1,
          )
          if (mixed) a.credit(1)
          break
        }
        case 'SO09':
          t.SO09 = 2
          break
        case 'SO12':
          a.credit(3)
          a.nextEnergy(-1)
          a.choose(id, s.hand.filter(this.basic), 0, 2 + up)
          break
        case 'SO13':
          a.block(this.strip(e!, 18))
          break
        case 'SO14':
          k.SO14 = 4
          break
        case 'SO15':
          if (first) a.credit(1 + up)
          break
        case 'SO18':
          a.nextEnergy(2)
          k.SO18 = 1
          break
        default:
          throw new Error('미등록 교과 카드 ' + id)
      }
    if (free) t.ET14--
    if (t.ET12) t.stop = 1
    if (
      id !== 'SO14' &&
      k.SO14 &&
      prev &&
      subject &&
      prev.id.slice(0, 2) !== subject &&
      (t.port || 0) < 2 &&
      active(s)
    ) {
      this.change('energy', 1)
      draw(1)
      add(t, 'port')
      fact09(s, 'trade')
    }
    // Only the card's immediate guard is a source for KO05 and EN12.
    l.lastBlock = revised
      ? !physical09(s, uid)
        ? 0
        : a.events
            .slice(firstEvent)
            .reduce((sum, v) => sum + (v.type === 'BLOCK_GAINED' && v.immediate093 ? v.amount : 0), 0)
      : s.festival!.gained - beforeBlock
    if (
      l.lastBlock &&
      !this.record.attack &&
      !this.record.block &&
      !['MU03', 'MU11', 'MU14', 'MU20'].includes(id)
    )
      this.record.block = l.lastBlock
    if (l.science092 && subject === 'SC' && active(s)) {
      fact09(s, 'heatRaised', p.heat - bodyHeat)
      if (physical09(s, uid) && ordinaryProc091(a, 'R10')) this.change('heat', 1)
    }
    this.prints()
    if (hidden && l.taped && !l.paint) l.paint = hidden
    if (!revised || id !== 'MA15') l.expression.push(z)
    if (this.ordinary && active(s)) {
      if (s.dawn!.lunch < lunch) this.ordinary.emptyLunch(lunch - s.dawn!.lunch, id === 'HO10')
      this.ordinary.finish(
        card.kind === 'ATTACK',
        comeback,
        discount,
        heatCost,
        hp ?? 0,
        paidInstallation,
        m - p.momentum,
      )
    }
    delete t.bonus
  }
  private strip(e: Enemy, n: number) {
    const before = e.block
    e.block = Math.max(0, e.block - n)
    this.a.events.push({
      type: 'RESOURCE_CHANGED',
      source: 'student',
      target: e.instanceId,
      resource: 'block',
      before,
      after: e.block,
    })
    return before - e.block
  }

  before(e: Enemy, i: number, total: number, raw: number) {
    if (raw <= 0) return 0
    const { a, t } = this
    const n = beforeHit09(a, e, i, total, raw)
    if (this.p.dodge) return n
    if (t.incoming === 1 && t.dodge093) {
      t.peDodge093 = take(t, 'dodge093')
      a.change('dodge', 1)
      return 0
    }
    const amount = Math.min(
      raw,
      n +
        take(t, 'musicReduction') +
        take(t, 'reduce/' + e.instanceId) +
        (take(t, 'PE11') ? ((t.peCheck = 1), 5) : 0),
    )
    return amount
  }
  after(e: Enemy, i: number, raw: number, blocked: number, dodged: boolean, damage: number) {
    if (!raw) return
    const pe = take(this.t, 'peDodge093')
    if (pe && dodged) this.k.fetch093 = pe
    if (take(this.t, 'peCheck') && !damage) this.change('momentum', 2)
    afterHit09(this.a, e, i, raw, blocked, dodged, damage)
  }
  close() {
    const { s, l, k, a } = this
    close09(a)
    for (const d of l.devices) {
      if (!active(s)) return
      this.device(d)
      d.remaining--
      if (!d.remaining && active(s)) {
        if (this.ordinary) this.ordinary.expire(d)
        else if (a.relic('SP_TE')) d.remaining++
      }
    }
    l.devices = l.devices.filter((v) => v.remaining > 0)
    if (!active(s)) return
    poison09(a)
    this.ordinary?.close()
    for (const key of ['KO20', 'SO14']) if (k[key]) k[key]--
    l.previous = [...s.played]
    for (let i = s.hand.length - 1; i >= 0; i--)
      if (!physical09(s, s.hand[i])) move(s, a.events, 'hand', 'exhaust', i)
  }
  begin() {
    const { s, a, l, k, p } = this
    l.turn = {}
    if (l.society092) startSocietyTurn092(s, a.events)
    l.fixed = {}
    l.shifted = {}
    l.lastBlock = 0
    l.records = []
    l.expression = []
    l.thrown = []
    l.returned = []
    l.stash = []
    l.fresh = []
    delete l.source
    delete l.target
    if (!take(k, 'R36')) delete l.paint
    l.beat = s.dawn?.music ? 3 : take(k, 'resetBeat') || l.beat
    begin09(a)
    if (l.taped && s.hand.includes(l.taped.uid)) l.paint = l.taped.paint
    else delete l.taped
    if (k.HO12) {
      this.t.HO12 = 1
      k.HO12--
    }
    if (k.HO13) {
      this.heal(4)
      k.HO13--
    }
    if (take(k, 'HO05')) this.t.HO05 = 1
    if (take(k, 'HO20')) this.t.HO20 = 1
    if (take(k, 'PE20')) a.change('attackLocked', true)
    this.change('momentum', take(k, 'PE10'))
    if (l.science092) {
      const heat = p.heat
      if (l.science092.ribbon) {
        this.change('heat', l.science092.ribbon)
        l.science092.ribbon = 0
        fact09(s, 'heatRaised', p.heat - heat)
      }
      if (l.science092.guard) {
        a.block(l.science092.guard, false)
        delete l.science092.guard
      }
    } else this.change('heat', take(k, 'SC11'))
    if (k.TE16) {
      const n = take(k, 'TE16')
      if (p.parts < n) a.nextDraw(p.parts - n)
      this.change('parts', -n)
    }
    const energy = s.dawn!.lunch + take(k, 'due/' + s.turn)
    if (energy) {
      const before = p.energy
      this.change('energy', energy)
      if (p.energy > before) {
        fact09(s, 'returnedEnergy', p.energy - before)
        if (
          (s.draw.length || s.discard.length) &&
          (!this.ordinary ? a.relic('R41') : s.dawn!.lunch > 0 && ordinaryProc091(a, 'R41'))
        )
          a.nextDraw(1)
      }
      if (s.dawn!.lunch) {
        const boxes = s.dawn!.lunch
        a.food(-boxes)
        this.ordinary?.emptyLunch(boxes)
      }
    }
    this.ordinary?.begin()
    for (const v of [...l.stored]) {
      if (v.kind === 'KO15') {
        move(s, a.events, 'exhaust', 'draw', s.exhaust.indexOf(v.uid))
        s.draw.unshift(s.draw.pop()!)
        if (v.off) this.discount(v.uid, v.off)
        l.stored.splice(l.stored.indexOf(v), 1)
      } else this.thaw(v.uid)
    }
    for (const u of s.hand) if (take(k, 'mask/' + u)) this.discount(u)
    for (const u of s.hand) if (take(k, 'ice/' + u)) this.discount(u, 2)
    if (take(k, 'SO18')) {
      const v = s.draw.find(this.basic)
      if (v) this.recover(v)
    }
    if (k.MU20 && l.encore) {
      k.MU20--
      this.echo(l.encore, 1, 20)
    }
  }
}
