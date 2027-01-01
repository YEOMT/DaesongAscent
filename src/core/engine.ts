import { energy094, returnCarry094 } from './economy094'
import { setTarget094 } from './exam06'
import { advanceWall094 } from './wall094'
import { boost093 } from './history093'
import {
  startCard091,
  finishCard091,
  bonusEnergy091,
  exhibit091,
  handDelta091,
  next091,
  recordValue091,
  block091,
  use091,
  trigger091,
  wallet091,
} from './gifts091'
import {
  beginSocietyPlay092,
  afterSocietyPlay092,
  routeReady092,
  selection092,
  spendTrade092,
  societyCard092,
  physicalSelection093,
} from './society092'
import { physical09, face09 } from './lesson09'
const revisedTriggers091 = new Set(
  'R03 R04 R05 R06 R07 R08 R11 R12 R14 R15 R17 R18 R20 R23 R25 R26 R27 R29 R30 R31 R32 R33 R34 R35 R36 R39 R41 R42 R44 SP_KO SP_MA SP_EN SP_SC SP_TE SP_AR SP_MU SP_PE SP_HI SP_HO'.split(
    ' ',
  ),
)
import { LessonBattle } from './battle09'
import { basic09, row09 } from '../content/cards09'
import { cool092 } from './science092'
import { fact09 } from './exam09'
import { beat09 } from './lesson09'
import { relicStep071, type StorySignal071 } from './relics071'
import { action07, type Action07, history } from './dawn07'
import { scripted07, beginDawn07 } from './exam07'
import { solve06 } from './exam06'
import { beginExam09, collectExam09, consumeExam09, finishExam09, grantExam09 } from './exam09'
import { countCard, countContact, prepareVisitors } from './visitors'
import { isVisitorMove } from '../content/visitors'
import {
  base,
  primeFactor,
  runRuleset08,
  isCourseRuleset,
  isRegularEncounter,
  isAscentRuleset,
  isBuildRuleset,
  courseSubject,
  type Card,
} from '../content'
import { subjectStep } from './subject-step'
import {
  actorOrder06,
  crossPractice06,
  finishExam06,
  resetFestival06,
  scripted06,
  teacherMove06,
} from './exam06'
import {
  action06,
  color06,
  cost06,
  discountTargets06,
  extends06,
  matches06,
  settlement06,
  type Action06,
} from './festival06'
import type { CardRole } from './types'
import { action05, studied093, fixedLine, type Action05 } from './ascent05'
import { cardPlayed, clearLine, preparePaper, setDust } from './regular'
import { battleCard, validate } from './command'
import { isRush, nextMove, plan, threatens, loopOf, pressure } from './intent'
import { createBattle, createRunBattle, draw, move, newEnemy, hasSubject, expireDiscount } from './setup'
import { powerOf, rawPower, comeback, paymentHeat } from './power'
import { attackBonus, unspent, standHit, standBonus } from '../content/advanced'
import type {
  Cause,
  Device,
  Mode,
  Resource,
  RunBattleConfig,
  CombatEvent,
  CombatState,
  Command,
  Enemy,
  Move,
  PublicForecast,
  Result,
  Strike,
  Student,
} from './types'

type Play = Extract<Command, { kind: 'PLAY' }>

// Only these writable structures are shared across substeps of one command.
// Unchanged physical cards and configs are shared. Temporary marks are
// copy-on-write so branching previews never touch the previous command.
// The new lesson journals contain plain objects and arrays only. Branching for
// a forecast must isolate their nested counters and lists, including pending choices.
function copyJournal<T>(value: T): T {
  if (!value || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(copyJournal) as T
  const copy = { ...value }
  for (const key in copy) if (typeof copy[key] === 'object') copy[key] = copyJournal(copy[key])
  return copy
}
function fork(s: CombatState): CombatState {
  const journal = s.lesson09 ? copyJournal : structuredClone
  return {
    ...s,
    ...(s.lesson09 ? { lesson09: journal(s.lesson09) } : {}),
    ...(s.gifts091 ? { gifts091: journal(s.gifts091) } : {}),
    student: { ...s.student },
    enemies: s.enemies.map((e) => ({ ...e, ...(e.decline093 ? { decline093: journal(e.decline093) } : {}) })),
    hand: [...s.hand],
    draw: [...s.draw],
    discard: [...s.discard],
    resolving: [...s.resolving],
    exhaust: [...s.exhaust],
    played: [...s.played],
    ...(s.advanced ? { advanced: journal(s.advanced) } : {}),
    ...(s.dawn ? { dawn: journal(s.dawn) } : {}),
    ...(s.exam09 ? { exam09: journal(s.exam09) } : {}),
    ...(s.festival ? { festival: journal(s.festival) } : {}),
    ...(s.confiscated ? { confiscated: [...s.confiscated] } : {}),
  }
}

// A Resolution never escapes applyCommand. No delayed events can mutate a battle.
class Resolution {
  readonly s: CombatState
  readonly events: CombatEvent[] = []
  private origin: {
    source: string
    cardId?: string
    uid?: string
    cause?: Cause
    cycle?: number
    relicId?: string
    mode?: Mode
  } = {
    source: 'student',
  }

  constructor(input: CombatState) {
    this.s = fork(input)
    this.s.rev++
  }

  private get course() {
    return isCourseRuleset(this.s.ruleset)
  }
  private get builds() {
    return isBuildRuleset(this.s.ruleset)
  }
  private get modern() {
    return isAscentRuleset(this.s.ruleset)
  }
  private spentGuard = false
  private burnt = false
  private scrapped?: string

  private signal(effect: string, amount?: number) {
    this.events.push({
      type: 'ADVANCED',
      source: 'student',
      target: 'student',
      effect,
      ...(amount === undefined ? {} : { amount }),
    })
  }

  // A committed command resolves before presentation. All hits, including
  // the second kick, share that transaction. Rendering cannot resubmit one.
  private storyRelics(signal: StorySignal071) {
    const { s, events } = this,
      prior = s.relics071!
    const owned = s.runConfig!.relics ?? []
    // 094 includes the bean in the capped recharge and the B-side in the shared refund budget.
    const step = relicStep071(
      prior,
      s.ruleset === 'run-0.9.4' ? owned.filter((id) => id !== 'R51' && id !== 'R53') : owned,
      { ...signal, seq: prior.last + 1 },
    )
    s.relics071 = step.state
    for (const { id, op, value } of step.effects) {
      if (s.gifts091) trigger091(s, id)
      s.advanced!.usedRelics.push(id)
      events.push({
        type: 'ADVANCED',
        effect: id,
        relicId: id,
        source: 'student',
        target: 'student',
        amount: value,
      })
      switch (op) {
        case 'focus':
        case 'refund':
          this.change('energy', s.student.energy + value)
          break
        case 'block':
          this.block(value, false)
          break
        case 'draw':
          draw(s, events, value)
          break
        case 'reduce':
          break // The returned packet is already reduced.
      }
    }
    return step.hpDamage
  }

  private link(id: string) {
    const a = this.s.advanced
    if (!a || a.link !== id || a.linkUsed) return false
    a.linkUsed = true
    this.signal(id)
    return true
  }

  private sportsLink(id: string) {
    const s = this.s
    if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
      if (this.link(id)) boost093(s, 2)
      return
    }
    if (s.student.momentum < (s.lesson09 ? 4 : 3) && this.link(id))
      this.change('momentum', s.student.momentum + 1)
  }

  private relic(id: string) {
    if (this.s.gifts091) {
      if (revisedTriggers091.has(id)) return false
      const k = this.origin.cardId
      if ((id === 'R22' || id === 'R28') && (this.s.gifts091.counts[id] || (k && (row09[k] || basic09(k)))))
        return false
      if (id === 'R24' && this.s.hand.length >= base.handLimit) return false
    }
    const a = this.s.advanced
    if (
      !a ||
      (!this.s.runConfig?.relics?.includes(id) && this.s.runConfig?.majorRelic !== id) ||
      a.usedRelics.includes(id)
    )
      return false
    a.usedRelics.push(id)
    if (this.s.gifts091) trigger091(this.s, id)
    this.signal(id)
    return true
  }

  private marker(effect: string, amount: number, target = 'student') {
    this.events.push({ type: 'ADVANCED', effect, amount, ...this.origin, target })
  }

  private diaryCards() {
    if (this.s.lesson09) return
    const s = this.s
    const pending = s.advanced?.manuscript?.saved === 'pending'
    for (const uid of s.hand) {
      const card = s.cards[uid]
      if (card.id !== 'KO06' || card.holdUsed) continue
      if (pending === !!card.held) continue
      // This is a reservation until cleanup. A same-turn edit that spends
      // the manuscript releases it without consuming the physical diary.
      const copy = { ...card }
      if (pending) copy.held = true
      else delete copy.held
      s.cards = { ...s.cards, [uid]: copy }
      this.events.push({
        type: 'HELD',
        source: 'student',
        target: 'student',
        uid,
        cardId: card.id,
        active: pending,
      })
    }
  }

  private applyAscent(
    card: Card,
    c: Play,
    action: Action05,
    extra: number,
    multiplier: number,
    selected?: Enemy,
  ) {
    const { s, events } = this,
      a = s.advanced!,
      p = s.student
    if (action.heat) this.change('heat', p.heat - action.heat)
    if (action.parts) this.change('parts', p.parts - action.parts)
    if (action.erase) {
      delete a.manuscript
      this.marker('ERASE', action.erase.value)
    }
    if (action.edit) {
      a.manuscript = action.edit
      this.marker(action.edit.saved === 'pending' ? 'STORE' : 'WRITE', action.edit.value)
    }
    if (action.block) this.block(action.block)
    if (action.draw) draw(s, events, action.draw)
    if (action.bonus) {
      a.firstHitBonus = (a.firstHitBonus ?? 0) + action.bonus
      this.marker('FIRST_HIT', a.firstHitBonus)
    }
    if (action.nextDraw) a.bonusDraw = (a.bonusDraw ?? 0) + action.nextDraw
    if (action.nextEnergy) a.nextEnergy = (a.nextEnergy ?? 0) + action.nextEnergy
    if (action.rest) {
      a.rest = { ...a.rest, ...action.rest }
      this.marker('REST', s.played.length)
    }
    if (action.keep && c.targetUid) this.hold(c.targetUid)
    if (action.counter) {
      a.ensembleCounter = { uid: c.uid, amount: action.counter }
      this.prepared('counter', c.uid, 'student', action.counter)
    }
    if (action.musicBox && selected) {
      ;(a.musicBox ??= []).push({ uid: c.uid, target: selected.instanceId, amount: action.musicBox })
      this.marker('MUSIC_BOX', action.musicBox, selected.instanceId)
    }
    // MU01 explicitly hits the selected target first. MU14 adds its solo
    // only after the group hit. A new wave takes a fresh roster of survivors.
    const numbers = new Map<Enemy, number>()
    const hit = (e: Enemy, n: number) => {
      if (!e.hp || s.phase !== 'RESOLVING') return
      const index = (numbers.get(e) ?? 0) + 1
      numbers.set(e, index)
      this.strike(e, index, n, { bonus: extra, multiplier })
    }
    const solo = () => {
      if (selected) for (const n of action.hits ?? []) hit(selected, n)
    }
    if (card.id !== 'MU14') solo()
    for (const n of action.all ?? []) for (const e of s.enemies) hit(e, n)
    if (card.id === 'MU14') solo()
    if (action.opening && selected?.hp && selected.id !== 'stand' && s.phase === 'RESOLVING')
      this.opening(selected, Math.max(action.opening, selected.openingTurns ?? 0))
  }

  private payment06?: { base: number; paid: number; discount?: number; due?: number; blood?: number }
  private chosenColor?: CardRole

  private poisonBefore: string[] = []
  private carriedContacts: string[] = []
  private lunchBefore = false
  private guardCost = 0
  private pulled: { enemy: Enemy; amount: number }[] = []
  private otherScraps: string[] = []
  private poison(e: Enemy, n: number) {
    if (!e.hp || !n) return
    const from = e.poison ?? 0
    if (this.s.ruleset === 'run-0.9.3' || this.s.ruleset === 'run-0.9.4') {
      if (e.id === 'stand' || n < 0) return
      e.poison = from + n + Number(this.relic('R37'))
      this.events.push({
        type: 'ADVANCED',
        effect: 'POISON',
        ...this.origin,
        amount: e.poison,
        before093: from,
        target: e.instanceId,
      })
      if (e.poison >= 8 && this.relic('R38')) this.delay(6)
      if (this.s.student.heat > 0 && this.link('HI_SC')) this.block(5, false)
      return
    }
    e.poison = this.s.lesson09 ? from + n : Math.min(12, from + n)
    if (e.poison === from) return
    this.marker('POISON', e.poison, e.instanceId)
    if ((this.s.lesson09 || e.poison < 12) && this.relic('R37'))
      this.marker('POISON', ++e.poison, e.instanceId)
  }
  private food(change: number) {
    const d = this.s.dawn!,
      before = d.lunch
    d.lunch = Math.max(0, Math.min(this.s.lesson09 ? 3 : 2, before + change))
    if (before === d.lunch) return false
    this.marker('LUNCH', d.lunch)
    if (change < 0 && this.s.lesson09) this.s.lesson09.turn.lunchSpent = before - d.lunch
    if (change > 0) {
      d.flags.push('fill')
      if (this.relic('R40')) this.block(5, false)
    } else d.flags.push('lunch')
    return true
  }
  private credit(change: number) {
    const d = this.s.dawn!,
      before = d.trade
    d.trade = Math.max(0, Math.min(this.s.lesson09 ? 3 : 2, before + change))
    if (d.trade === before) return false
    if (this.s.lesson09) fact09(this.s, 'trade')
    this.marker('TRADE', d.trade)
    if (this.s.lesson09?.society092) {
      const spent = before - d.trade
      if (spent < 0 && this.relic('R46') && d.trade < 3) {
        d.trade++
        this.marker('TRADE', d.trade)
      }
      if (spent > 0) {
        d.flags.push('trade')
        if (spent === 3 && this.relic('SP_SO')) d.nextTrade = 1
      }
      return true
    }
    if (change > 0 && this.relic('R46')) this.block(4, false)
    if (change < 0) {
      d.flags.push('trade')
      if (this.relic('R47')) this.bonusDraw(2)
      if (change === -2 && this.relic('SP_SO')) d.nextTrade = 1
    }
    return true
  }
  private trust(change: number) {
    const d = this.s.dawn!,
      before = d.trust
    d.trust = Math.max(0, Math.min(3, before + change))
    if (d.trust !== before) this.marker('TRUST', d.trust)
  }
  private bonusDraw(n: number) {
    const a = this.s.advanced!
    a.bonusDraw = (a.bonusDraw ?? 0) + n
  }
  private nextEnergy(n: number) {
    const a = this.s.advanced!
    a.nextEnergy = (a.nextEnergy ?? 0) + n
  }
  private dawnCard(card: Card, uid: string, x: Action07, extra: number, multiplier: number, e?: Enemy) {
    const { s, events } = this,
      d = s.dawn!,
      f = s.festival!,
      id = card.id
    const targets = s.enemies.slice()
    if (x.destroy || x.transfer) {
      for (const other of targets) {
        if (!other.hp || (e && other !== e)) continue
        const take = Math.min(other.block, (x.transfer ?? x.destroy)!)
        if (!take) continue
        events.push({
          type: 'RESOURCE_CHANGED',
          ...this.origin,
          target: other.instanceId,
          resource: 'block',
          before: other.block,
          after: other.block - take,
        })
        other.block -= take
        if (x.transfer) d.transfer += take
      }
    }
    if (x.trust) this.trust(-x.trust)
    if (x.lunch && id !== 'HO03') this.food(-x.lunch)
    if (x.trade) this.credit(-x.trade)
    const pulled = this.pulled
    for (const enemy of targets) {
      const amount = enemy === e ? x.spend : x.individual?.find((z) => z.target === enemy.instanceId)?.spend
      if (!amount) continue
      enemy.poison = enemy.poison! - amount
      pulled.push({ enemy, amount })
      this.marker('POISON', enemy.poison, enemy.instanceId)
    }
    // Some selections happen before the draw. The hand and payment are
    // committed already, but the submitted UID cannot re-enter that draw.
    const before = ['HO06', 'SO07', 'HO19', 'HO20'].includes(id)
    if (!before)
      this.festivalCard(card, uid, id === 'HO03' ? { hits: x.hits, draw: x.draw } : x, extra, multiplier, e)
    if (s.phase !== 'RESOLVING') return
    if (x.select) {
      const candidates =
        x.select === 'SO08'
          ? s.hand.filter((other) => {
              const subject = courseSubject(s.cards[other].id)
              return subject && subject !== 'SO' && cost06(s, other).paid >= 2
            })
          : s.hand.slice()
      if (candidates.length) {
        const multi = id === 'HO19' || id === 'HO20'
        f.pending = {
          kind: x.select,
          ...(id === 'HO03'
            ? {
                contacts: events.flatMap((e) =>
                  e.type === 'DAMAGE' && e.direct && e.raw > 0 ? [e.target] : [],
                ),
              }
            : {}),
          uid,
          candidates,
          ...this.payment06!,
          ...(multi ? { extra, multiplier, max: Math.min(id === 'HO19' ? 2 : 3, candidates.length) } : {}),
        }
        s.phase = 'PLAYER'
        return
      }
      if (before || id === 'HO03') this.choice07(card, [], extra, multiplier)
    }
    if (x.individual)
      for (const enemy of targets) {
        const hit = x.individual.find((row) => row.target === enemy.instanceId)?.hit
        if (hit && enemy.hp) this.strike(enemy, 1, hit, { bonus: extra, multiplier })
        if (s.phase !== 'RESOLVING') return
      }
    for (const other of targets) {
      if (!other.hp) continue
      if (x.poison && (!e || e === other)) this.poison(other, x.poison)
      if (x.poisonOthers && other !== e) this.poison(other, x.poisonOthers)
      if (x.killPoison && !e?.hp && other !== e) this.poison(other, x.killPoison)
      if (((x.opening && other === e) || (x.openingOthers && other !== e)) && other.id !== 'stand')
        this.opening(other, Math.max(1, other.openingTurns ?? 0))
      if (x.burn && other.id !== 'stand') {
        other.burn =
          other.burn && other.burn.amount > x.burn
            ? { ...other.burn, turns: 2 }
            : { amount: x.burn, turns: 2, uid }
        this.burnt = true
        this.marker('BURN', other.burn.amount, other.instanceId)
      }
    }
    if (x.store) d.store = true
    if (x.fill && this.food(x.fill)) {
      if (s.ruleset === 'run-0.9.4' && ['HO_KO', 'HO_AR', 'HO_SO', 'HO_SC'].includes(id))
        this.change('energy', s.student.energy - x.fill)
      d.filled.push(id)
    }
    if (x.reserveLunch) d.nextLunch = (d.nextLunch ?? 0) + x.reserveLunch
    if (x.refund) {
      this.change('energy', s.student.energy + 1)
      d.refund = true
    }
    if (x.issue && this.credit(x.issue) && id === 'SO01') d.issued = true
    if (x.stop) d.flags.push('stop')
    if (x.nextDraw) this.bonusDraw(x.nextDraw)

    if (x.discount) d.nextDiscount = x.discount
    if (x.reward) this.trust(x.reward)
    if (x.reduce && e) d.reductions[e.instanceId] = (d.reductions[e.instanceId] ?? 0) + x.reduce
    if (x.counterHit && e) d.counters[e.instanceId] = { uid, amount: x.counterHit }
    if (x.counterGuard) d.fullCounter = uid
    if (x.promise && !d.promise) {
      d.promise = { id, index: f.roles.length, bonus: x.promise }
      this.marker('PROMISE', 1)
    }
  }

  private dawnRelics(x: Action07 | undefined) {
    const { s, events } = this
    const canDraw = s.hand.length < base.handLimit && (s.draw.length || s.discard.length)
    if (x?.refund && canDraw && this.relic('R41')) draw(s, events, 1)
    if (x?.trust && x.trust >= 2 && this.relic('R45')) this.trust(1)
    if (x?.lunch === 2 && this.relic('R42')) this.autoAll(7, 'relic', undefined, 'R42')
    for (const { enemy, amount } of this.pulled) {
      if (amount >= 3 && canDraw && this.relic('R39')) draw(s, events, 2)
      if (enemy.hp && amount >= 2 && this.relic('SP_HI')) {
        enemy.poison = Math.min(12, enemy.poison! + Math.min(4, Math.floor(amount / 2)))
        this.marker('POISON', enemy.poison, enemy.instanceId)
      }
    }
  }

  private choice07(card: Card, uids: string[], extra = 0, multiplier = 1) {
    const { s, events } = this,
      d = s.dawn!,
      [, a, b] = card.ops[0],
      n = uids.length
    if (card.id === 'SO08') {
      const other = uids[0]
      if (other) {
        const off = Math.min(2, cost06(s, other).paid - 1)
        this.credit(-1)
        this.discount(other, off)
      }
      return
    }
    for (const other of uids) this.scrap(other)
    switch (card.id) {
      case 'HO03':
        if (d.lunch) {
          this.food(-1)
          this.block(b)
        }
        break
      case 'HO06':
        draw(s, events, 1)
        this.food(1)
        if (a) this.block(a)
        break
      case 'SO07':
        draw(s, events, 2)
        this.credit(1)
        if (a) this.block(a)
        break
      case 'HO11':
        if (n && cost06(s, uids[0]).base >= 2) this.block(a)
        break
      case 'HO19':
        if (n) {
          draw(s, events, n)
          this.block(a * n)
        }
        break
      case 'HO20':
        for (const other of s.enemies)
          if (other.hp && s.phase === 'RESOLVING')
            this.strike(other, 1, a + n * b, { bonus: extra, multiplier })
        if (s.phase === 'RESOLVING') draw(s, events, n)
        break
    }
  }
  private discount(uid: string, amount = 1) {
    const s = this.s,
      card = s.cards[uid]
    if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && card.id === 'PE08') return
    s.cards = { ...s.cards, [uid]: { ...card, discount: (card.discount ?? 0) + amount } }
    this.events.push({
      type: 'ADVANCED',
      effect: 'DISCOUNT',
      amount,
      source: 'student',
      target: 'student',
      uid,
      cardId: card.id,
    })
  }
  private festivalCard(
    card: Card,
    uid: string,
    action: Action06,
    extra: number,
    multiplier: number,
    selected?: Enemy,
  ) {
    const { s, events } = this,
      f = s.festival!,
      p = s.student
    if (action.heat) this.change('heat', p.heat - action.heat)
    if (action.parts) this.change('parts', p.parts - action.parts)
    if (action.spendMomentum) this.change('momentum', p.momentum - action.spendMomentum)
    if (action.erase) {
      delete s.advanced!.manuscript
      this.marker('ERASE', action.erase.value)
    }
    const hit = () => {
      const numbers = new Map<Enemy, number>()
      const strike = (enemy: Enemy, n: number) => {
        if (!enemy.hp || s.phase !== 'RESOLVING') return
        const index = 1 + (numbers.get(enemy) ?? 0)
        numbers.set(enemy, index)
        this.strike(enemy, index, n, { bonus: extra, multiplier })
      }
      if (selected) for (const n of action.hits ?? []) strike(selected, n)
      for (const n of action.all ?? []) for (const e of s.enemies) strike(e, n)
      if (action.others) for (const e of s.enemies) if (e !== selected) strike(e, action.others)
    }
    if (action.attackFirst) hit()
    if (s.phase !== 'RESOLVING') return
    if (action.draw && card.kind === 'SKILL') draw(s, events, action.draw)
    if (action.block) this.block(action.block)
    if (!action.attackFirst) hit()
    if (s.phase !== 'RESOLVING') return
    if (action.draw && card.kind !== 'SKILL') draw(s, events, action.draw)
    if (action.delay) this.delay(action.delay)
    if (action.nextStrike093) boost093(s, action.nextStrike093)
    if (action.momentum) this.change('momentum', p.momentum + action.momentum)
    if (action.dodge) this.change('dodge', p.dodge + action.dodge)
    if (action.addParts) this.change('parts', p.parts + action.addParts)
    if (action.fullCounter) this.prepareReaction('counterFull', uid, action.fullCounter)
    if (action.ticket) {
      f.tickets.push(action.ticket)
      f.discounts.push(action.ticket)
      this.marker('DISCOUNT', card.ops[0][2])
    }
    if (action.discountCount) {
      const targets = discountTargets06(s).sort((a, b) => cost06(s, b).base - cost06(s, a).base)
      for (const other of targets.slice(0, action.discountCount)) this.discount(other)
    }
    if (action.choice) {
      const candidates =
        action.choice === 'MA09' ? discountTargets06(s) : action.choice === 'AR07' ? [] : s.hand.slice()
      if (candidates.length || action.choice === 'AR07') {
        f.pending = { kind: action.choice, uid, candidates, ...this.payment06! }
        s.phase = 'PLAYER'
      }
    }
  }
  // Resume *after* the original draw: the first command paid and moved the
  // card to resolving. Replays never draw, charge or count a second time.
  continue06(c: Extract<Command, { kind: 'CHOOSE' | 'PAINT' | 'DISCARD' }>) {
    const s = this.s,
      f = s.festival!,
      p = s.student
    const { uid, base, paid, kind, bookmark = false, extra, multiplier } = f.pending!
    this.carriedContacts = f.pending!.contacts ?? []
    if (s.dawn) this.poisonBefore = s.enemies.filter((e) => e.poison).map((e) => e.instanceId)
    const card = { ...battleCard(s, uid), cost: paid }
    this.origin = { source: 'student', uid, cardId: card.id }
    this.payment06 = { base, paid }
    s.phase = 'RESOLVING'
    delete f.pending
    const dawn = card.ops[0][0] === 'dawn'
    if (dawn)
      this.choice07(
        card,
        c.kind === 'DISCARD' ? c.uids : c.kind === 'CHOOSE' ? [c.uid] : [],
        extra,
        multiplier,
      )
    else if (c.kind === 'PAINT') this.chosenColor = c.color
    else if (c.kind === 'DISCARD') throw new RangeError('수업 선택 오류')
    else if (kind === 'MA09') this.discount(c.uid)
    else this.scrap(c.uid)
    this.finishPlay(card, uid, dawn ? {} : action06(s, card, base), {
      startingHeat: p.heat,
      startingParts: p.parts,
      startingMomentum: p.momentum,
      processed: 0,
      wasComeback: comeback(p),
      empty: paid > 0 && !p.energy,
      bookmark,
    })
  }
  private queueLink(id: string, amount: number) {
    const s = this.s,
      d = s.dawn!,
      a = s.advanced!
    if (!a.linkUsed && a.link === id && !d.delayed) d.delayed = { id, amount }
  }
  private breakPromise() {
    const d = this.s.dawn!
    if (!d.promise || d.promise.broken) return
    d.promise.broken = true
    this.marker('PROMISE', 0)
    if (this.relic('R44')) this.block(4, false)
  }
  private checkPromise(final: boolean) {
    const s = this.s,
      f = s.festival!,
      d = s.dawn!,
      v = d.promise
    if (s.lesson09 && v && row09[v.id]) {
      // Rev C has already evaluated this promise in close09. The older
      // question with the same card id must never overwrite its result.
      if (final && v.kept) {
        if (this.relic('R43')) this.block(5, false)
        if (this.relic('SP_ET')) {
          this.trust(1)
          this.bonusDraw(1)
        }
      }
      if (final && v.broken && this.relic('R44')) this.block(4, false)
      return
    }
    if (!v || v.broken || v.kept) return
    const rows = f.roles.slice(v.index),
      n = rows.length
    switch (v.id) {
      case 'ET01':
        if (n > 1) this.breakPromise()
        break
      case 'ET02':
        if (
          (final && !rows.includes('BLOCK')) ||
          (!final &&
            n &&
            this.events.some(
              (e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'hp' && e.after < e.before,
            ))
        )
          this.breakPromise()
        break
      case 'ET03':
        if (rows.includes('ATTACK')) this.breakPromise()
        break
      case 'ET08':
        if (final && f.remaining! < 1) this.breakPromise()
        break
      case 'ET11':
        if (final && new Set(rows).size < 2) this.breakPromise()
        break
      case 'ET12':
        if (n) this.breakPromise()
        break
      case 'ET20':
        if (n > 1 || (final && !n)) this.breakPromise()
        break
    }
    if (!final || v.broken) return
    v.kept = true
    this.marker('PROMISE', 2)
    this.trust(v.id === 'ET11' ? 2 : 1)
    switch (v.id) {
      case 'ET01':
        this.bonusDraw(1)
        break
      case 'ET02':
      case 'ET12':
        this.block(v.bonus, false)
        break
      case 'ET03':
        this.nextEnergy(1)
        break
      case 'ET08':
        this.delay(v.bonus)
        break
      case 'ET20':
        this.bonusDraw(1)
        this.nextEnergy(2)
        break
    }
    if (this.relic('R43')) this.block(5, false)
    if (this.relic('SP_ET')) {
      this.trust(1)
      this.bonusDraw(1)
    }
  }
  private closeDawn() {
    const s = this.s,
      d = s.dawn!,
      f = s.festival!,
      p = s.student
    this.checkPromise(true)
    if (
      s.ruleset !== 'run-0.9.3' &&
      s.ruleset !== 'run-0.9.4' &&
      s.lesson09 &&
      s.enemies.some((e) => e.timeline?.every(Boolean)) &&
      this.relic('R38')
    )
      this.delay(6)
    const stored = d.store && d.lunch < 2 && f.remaining! > 0
    if (stored) {
      this.change('energy', p.energy - 1)
      this.food(1)
    }
    const flag = (key: string) => d.flags.includes(key)
    if (flag('heat') && (flag('fill') || flag('lunch')) && this.link('HO_SC')) this.block(5, false)
    if (f.roles.length === 2) {
      if (stored) this.queueLink('HO_MU', 1)
      if (flag('stop')) {
        if (s.ruleset === 'run-0.9.4') this.delay(6)
        else this.nextEnergy(1)
      }
      if (this.relic('SP_MU')) d.flags.push('nextMusic')
    }
    if (!d.promise?.kept) return
    if (flag('erase')) this.queueLink('ET_KO', 1)
    if (f.paid === 4) this.queueLink('ET_MA', 1)
    if (f.healthPaid && p.hp < p.maxHp && this.link('ET_SC')) {
      const heal = Math.min(3, p.maxHp - p.hp)
      this.change('hp', p.hp + heal)
      d.paidHealth = Math.max(0, (d.paidHealth ?? 0) - heal)
    }
    if (flag('parts')) this.queueLink('ET_TE', 1)
    if (f.roles.includes('ATTACK') && f.roles.includes('BLOCK')) this.queueLink('ET_AR', 6)
    if (f.roles.length === 2) this.queueLink('ET_MU', 6)
    if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
      if (studied093(s, 'PE')) this.queueLink('ET_PE', 2)
      if (s.lesson09!.turn.historyAtPromise093) this.queueLink('HI_ET', 1)
    } else {
      if (flag('momentum')) this.queueLink('ET_PE', 1)
      if (s.enemies.some((e) => e.hp && history(e))) this.queueLink('HI_ET', 1)
    }
    if (stored) this.queueLink('HO_ET', 1)
    if (flag('switch')) this.queueLink('ET_SO', 1)
  }
  private resetDawn() {
    const s = this.s,
      d = s.dawn!
    const music = d.flags.includes('nextMusic')
    d.flags = []
    d.poisoned = []
    d.reductions = {}
    d.counters = {}
    d.filled = []
    if (!s.lesson09) d.trade = 0
    d.transfer = d.sales = d.discards = 0
    for (const key of [
      'promise',
      'lastRole',
      'lastSubject',
      'priorSubject',
      'issued',
      'changed',
      'market',
      'store',
      'refund',
      'fullCounter',
      'nextDiscount',
      'math',
      'music',
      'color',
    ] as const)
      delete d[key]
    if (music) d.music = true
    beginDawn07(s)
    if (d.nextLunch) {
      this.food(d.nextLunch)
      delete d.nextLunch
    }
    if (d.nextTrade) {
      if (this.s.gifts091) {
        d.trade = Math.min(3, d.trade + d.nextTrade)
        this.marker('TRADE', d.trade)
      } else this.credit(d.nextTrade)
      delete d.nextTrade
    }
  }
  private releaseLink() {
    const s = this.s,
      d = s.dawn!,
      p = s.student
    if (!d.delayed) return
    const { id, amount } = d.delayed
    delete d.delayed
    switch (id) {
      case 'ET_KO':
      case 'HO_MU':
      case 'HO_ET':
      case 'SO_MU': {
        const count = s.hand.length
        draw(s, this.events, amount)
        if (s.hand.length === count) return
        break
      }
      case 'ET_MA':
      case 'SO_SC':
        if (p.energy >= 7) return
        this.change('energy', p.energy + amount)
        break
      case 'ET_TE':
        if (p.parts >= (s.lesson09 ? 6 : 4)) return
        this.change('parts', p.parts + amount)
        break
      case 'ET_PE':
        if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
          boost093(s, amount, true)
          break
        }
        if (p.momentum >= (s.lesson09 ? 4 : 3)) return
        this.change('momentum', p.momentum + amount)
        break
      case 'HI_HO':
        if (!this.food(amount)) return
        if (s.lesson09?.v094) s.lesson09.bank.refilled094 = (s.lesson09.bank.refilled094 || 0) + 1
        break
      case 'ET_EN':
      case 'HI_ET':
        if (d.trust >= 3) return
        this.trust(amount)
        break
      case 'ET_SO':
        if (!this.credit(amount)) return
        break
      case 'HI_EN':
      case 'ET_AR':
      case 'ET_MU':
        this.block(amount, false)
        break
      default:
        throw new RangeError('연계 오류 ' + id)
    }
    this.link(id)
  }

  private afterDawn(
    card: Card,
    action: Action06 | undefined,
    n: number,
    old: CardRole | undefined,
    settle: boolean,
    extended: boolean,
    third: boolean,
  ) {
    const { s, events } = this,
      p = s.student,
      d = s.dawn!,
      f = s.festival!,
      a = s.advanced!
    const id = card.id,
      kind = card.kind as CardRole,
      subject = courseSubject(id)
    const prior = d.lastSubject,
      lastRole = d.lastRole,
      alternate = !!prior && !!subject && prior !== subject
    const flag = (key: string) => d.flags.includes(key)
    const mark = (key: string) => {
      if (!flag(key)) d.flags.push(key)
    }
    const linkDraw = (key: string) => {
      if (s.hand.length < base.handLimit && (s.draw.length || s.discard.length) && this.link(key))
        draw(s, events, 1)
    }
    const tradeLink = (key: string) => {
      if (d.trade < (s.lesson09 ? 3 : 2) && this.link(key)) this.credit(1)
    }
    const use = (key: Resource) =>
      events.reduce(
        (total, e) =>
          e.type === 'RESOURCE_CHANGED' && e.resource === key && e.target === 'student'
            ? total + Math.max(0, Number(e.before) - Number(e.after))
            : total,
        0,
      )
    const heat = use('heat'),
      parts = use('parts'),
      momentum = use('momentum')
    const lunch =
      !!(s.lesson09 && ['HO04', 'HO10', 'HO11', 'HO14'].includes(id)) ||
      !!(action as Action07 | undefined)?.lunch ||
      (!s.lesson09 && id === 'HO03' && events.some((e) => e.type === 'ADVANCED' && e.effect === 'LUNCH'))
    const filled = events.some((e) => e.type === 'ADVANCED' && e.effect === 'LUNCH') && !lunch
    const contact = this.carriedContacts.concat(
      events.flatMap((e) => (e.type === 'DAMAGE' && e.direct && e.raw > 0 ? [e.target] : [])),
    )
    const priorPoison = this.poisonBefore
    const poisonedHit = contact.some((x) => priorPoison.includes(x))
    const gave = events.flatMap((e) =>
      e.type === 'ADVANCED' &&
      e.effect === 'POISON' &&
      e.amount &&
      (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
        ? e.amount > (e.before093 ?? 0)
        : s.lesson09
          ? id !== 'HI19'
          : !['HI05', 'HI10', 'HI12', 'HI20'].includes(id))
        ? [e.target]
        : [],
    )
    const broke = action?.erase
    const priorSettle = flag('settled'),
      priorLunch = this.lunchBefore
    if (parts) mark('parts')
    if (momentum) mark('momentum')
    if (heat) mark('heat')
    if (extended) mark('extended')
    if (broke) mark('erase')
    if (settle) mark('settled')
    if (alternate) {
      mark('switch')
      if (!s.lesson09 && this.credit(1)) {
        d.changed = true
        if (d.market && d.sales < 2) {
          d.sales++
          draw(s, events, 1)
          this.block(d.market, false)
        }
      }
    }
    if (!s.lesson09 && id === 'SO20') d.market = Math.max(d.market ?? 0, card.ops[0][1])
    if (broke) {
      const recorded = s.enemies.find(
        (e) => e.hp && history(e) && contact.includes(e.instanceId) && (e.poison ?? 0) < 12,
      )
      if (s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4' && recorded && this.link('HI_KO'))
        this.poison(recorded, 2)
      if (flag('fill')) linkDraw('HO_KO')
    }
    if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && subject === 'KO' && kind === 'ATTACK') {
      const recorded = contact
        .map((x) => s.enemies.find((e) => e.hp && e.instanceId === x && priorPoison.includes(x)))
        .find(Boolean)
      if (recorded && this.link('HI_KO')) this.poison(recorded, 2)
    }
    if (gave.length && extended) linkDraw('HI_MA')
    if (
      s.ruleset !== 'run-0.9.3' &&
      s.ruleset !== 'run-0.9.4' &&
      s.enemies.some((e) => e.hp && e.poison && e.burn) &&
      this.link('HI_SC')
    )
      this.block(5, false)
    if (parts && poisonedHit && p.parts < (s.lesson09 ? 6 : 4) && this.link('HI_TE'))
      this.change('parts', p.parts + 1)
    if (old === 'BLOCK' && gave.length && this.link('HI_AR')) this.block(6, false)
    if (poisonedHit && third) linkDraw('HI_MU')
    if (contact.some((target) => d.poisoned.some((x) => x !== target))) this.sportsLink('HI_PE')
    d.poisoned.push(...gave)
    if (!priorSettle && settle && priorLunch && flag('extended')) linkDraw('HO_MA')
    if (this.spentGuard && contact.length && d.lunch && this.link('HO_EN')) this.block(5, false)
    if (flag('heat') && (flag('lunch') || flag('fill')) && this.link('HO_SC')) this.block(5, false)
    if (flag('parts') && flag('lunch')) linkDraw('HO_TE')
    if (old && f.color && old !== f.color && filled && this.link('HO_AR')) this.block(5, false)
    if (lunch && !d.lunch) this.sportsLink('HO_PE')
    if (alternate) {
      if (broke) tradeLink('SO_KO')
      if (extended) linkDraw('SO_MA')
      if (f.blocks?.includes(s.played.length) && this.link('SO_EN')) this.block(5, false)
      if (heat) this.queueLink('SO_SC', 1)
      if (lastRole && lastRole !== kind && lastRole !== 'SKILL' && kind !== 'SKILL') tradeLink('SO_AR')
      if (third) this.queueLink('SO_MU', 1)
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4' ? subject === 'PE' : momentum)
        tradeLink('SO_PE')
      if (poisonedHit && this.link('HI_SO')) this.block(5, false)
      if (filled) tradeLink('HO_SO')
    }
    if (flag('parts') && flag('trade') && p.parts < (s.lesson09 ? 6 : 4) && this.link('SO_TE'))
      this.change('parts', p.parts + 1)
    if (lunch && poisonedHit) this.queueLink('HI_HO', 1)
    if (subject) {
      if (
        (!s.lesson09 || (s.runConfig?.period ?? 0) > 20) &&
        alternate &&
        d.priorSubject === subject &&
        p.energy < 7 &&
        this.relic('R48')
      )
        this.change('energy', p.energy + 1)
      if (prior) d.priorSubject = prior
      d.lastSubject = subject
      d.lastRole = kind
    }
    this.checkPromise(false)
    if (s.lesson09 && row09[id]) {
      if ((id === 'ET13' || id === 'ET14') && this.relic('R45')) this.trust(1)
      if (
        lunch &&
        events.some((e) => e.type === 'ADVANCED' && e.effect === 'LUNCH' && e.amount === 0) &&
        (id === 'HO11' || id === 'HO14') &&
        s.lesson09.turn.lunchSpent >= 2 &&
        this.relic('R42')
      )
        this.autoAll(7, 'relic', undefined, 'R42')
    }
    this.dawnRelics(action)
    if (s.phase !== 'RESOLVING') return
    if (broke && !a.manuscript && broke.value >= 2 && this.relic('SP_KO')) {
      a.manuscript = { kind: broke.kind, value: Math.floor(broke.value / 2) }
      this.marker('WRITE', a.manuscript.value)
    }
    if (
      s.ruleset !== 'run-0.9.4' &&
      settle &&
      n >= 3 &&
      s.runConfig?.majorRelic === 'SP_MA' &&
      !a.usedRelics.includes('SP_MA')
    )
      d.math = true
    const spend = this.guardCost
    if (spend >= 8 && contact.length && id !== 'TE_EN' && this.relic('SP_EN')) this.delay(Math.min(8, spend))
    if (heat >= 3 && d.paidHealth && p.hp < p.maxHp && this.relic('SP_SC')) {
      const heal = Math.min(5, d.paidHealth, p.maxHp - p.hp)
      this.change('hp', p.hp + heal)
      d.paidHealth -= heal
      let left = heal
      for (const entry of a.payments) {
        const n = Math.min(entry.left, left)
        entry.left -= n
        left -= n
      }
    }
    if (momentum >= 3 && this.relic('SP_PE')) {
      this.bonusDraw(1)
      this.nextEnergy(1)
    }
    if (lunch && !d.lunch && this.relic('SP_HO')) d.nextLunch = (d.nextLunch ?? 0) + 1
    const prev = f.roles.at(-2)
    if (d.color) {
      delete d.color
      this.relic('SP_AR')
    }
    if (
      prev &&
      prev !== kind &&
      kind !== 'SKILL' &&
      prev !== 'SKILL' &&
      s.runConfig?.majorRelic === 'SP_AR' &&
      !a.usedRelics.includes('SP_AR')
    )
      d.color = true
  }

  private afterFestival(
    card: Card,
    action: Action06 | undefined,
    startingHeat: number,
    startingParts: number,
  ) {
    const { s, events } = this,
      f = s.festival!,
      p = s.student
    const { base: cost } = this.payment06!
    const prior = f.roles.at(-2),
      role = card.kind
    const old = f.color,
      n = f.length,
      third = s.lesson09
        ? s.lesson09.turn.actualBeat === 3
        : (s.played.length + (s.dawn?.music ? 2 : 0)) % 3 === 0,
      previous = f.previous
    const settle =
      s.lesson09 && row09[card.id] ? s.lesson09.turn.settledAt === s.played.length : settlement06(card.id)
    const extended = !settle && extends06(f, cost)
    const broken = !settle && !extended && n >= 2
    const draft = action?.erase
    if (settle) {
      f.length = card.id === 'MA_MU' && third && n > 0 ? 1 : 0
      if (!f.length) delete f.end
    } else {
      f.end = cost
      f.length = extended ? Math.min(4, n + 1) : 1
    }
    f.previous = cost
    const next =
      card.id === 'AR_TE' && action?.preserve
        ? old
        : s.lesson09 && row09[card.id]
          ? (role as CardRole)
          : color06(f, card, this.chosenColor)
    if (next) f.color = next
    else delete f.color
    f.preserve = Math.max(0, f.preserve - 1, action?.preserve ?? 0)
    if (action?.nextColor) f.nextColor = action.nextColor
    const canDraw = () => s.hand.length < base.handLimit && !!(s.draw.length + s.discard.length)
    const linkDraw = (id: string) => {
      if (canDraw() && this.link(id)) draw(s, events, 1)
    }
    // A selected link runs at most once per fight; inactive cap-limited
    // changes never spend the activation.
    if (n >= 2 && draft) linkDraw('MA_KO')
    if (extended && role === 'BLOCK' && this.link('MA_EN')) this.block(4, false)
    if (extended && startingHeat > p.heat && this.link('MA_SC')) this.block(6, false)
    if (n >= 2 && settle && p.parts < (s.lesson09 ? 6 : 4) && this.link('MA_TE'))
      this.change('parts', p.parts + 1)
    if (extended && role === 'ATTACK') this.sportsLink('MA_PE')
    if (third && extended) linkDraw('MA_MU')
    if (draft && draft.kind === old && this.link('AR_KO')) this.block(5, false)
    if (old === 'BLOCK' && role === 'BLOCK') linkDraw('AR_EN')
    if (old === 'ATTACK' && startingHeat > p.heat) linkDraw('AR_SC')
    const spentPart = startingParts > p.parts || card.ops.some(([op]) => op === 'process')
    if (old === 'SKILL' && spentPart && p.parts < (s.lesson09 ? 6 : 4) && this.link('AR_TE'))
      this.change('parts', p.parts + 1)
    if (old === 'ATTACK' && role === 'BLOCK') this.sportsLink('AR_PE')
    if (old && next && old !== next && third && this.link('AR_MU')) this.block(5, false)
    if (previous !== undefined && cost === previous + 1 && prior && prior !== role) linkDraw('MA_AR')
    if (s.dawn) this.afterDawn(card, action, n, old, settle, extended, third)
    if (s.phase !== 'RESOLVING') return
    if (n === 2 && extended && this.relic('R31')) this.block(5, false)
    if (broken && this.relic('R32')) f.length = n
    if (settle && n >= 3 && this.relic('R33'))
      this.change('energy', Math.max(p.energy, Math.min(6, p.energy + 1)))
    if (role === 'BLOCK' && prior === 'BLOCK' && this.relic('R34')) this.block(5, false)
    if (role === 'BLOCK' && prior === 'ATTACK' && this.relic('R35')) draw(s, events, 1)
    if (hasSubject(s, 'MA')) this.marker('SERIES', f.length)
    if (hasSubject(s, 'AR')) this.marker('PAINT', next ? ['ATTACK', 'BLOCK', 'SKILL'].indexOf(next) + 1 : 0)
  }

  private afterAscent(
    card: Card,
    action: Action05 | undefined,
    processed: number,
    startingParts: number,
    startingHeat: number,
  ) {
    const { s, events } = this,
      p = s.student,
      a = s.advanced!
    const third = s.lesson09
      ? (row09[card.id] || basic09(card.id) ? s.lesson09.turn.actualBeat : beat09(s.lesson09)) === 3
      : (s.played.length + (s.dawn?.music ? 2 : 0)) % 3 === 0
    const draft = action?.erase
    const ko = hasSubject(s, 'KO')
    const lesson = s.lesson09
    const own = lesson && (row09[card.id] || basic09(card.id))
    if (lesson && !own) {
      // Fusions use the existing card script, but occupy a real beat and
      // a place in the expression just like a regular play.
      lesson.turn.actualBeat = beat09(lesson)
      lesson.beat = (lesson.beat % 3) + 1
      lesson.expression.push(this.payment06!.base)
      const hit = events.find((e) => e.type === 'DAMAGE' && e.direct && e.raw > 0)
      const guard = events.find(
        (e) =>
          e.type === 'BLOCK_GAINED' &&
          e.target === 'student' &&
          ((s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') || e.immediate093),
      )
      lesson.lastBlock = guard?.type === 'BLOCK_GAINED' ? guard.amount : 0
      lesson.records.push({
        id: card.id,
        ...(hit?.type === 'DAMAGE'
          ? { attack: hit.raw }
          : lesson.lastBlock
            ? { block: lesson.lastBlock }
            : {}),
      })
    }
    // Only an actual KO fusion reads manuscripts on Rev C. Never pass a
    // redesigned card through the legacy id-indexed fixedLine coefficients.
    const legacyKO =
      ko && (!lesson || s.runConfig?.deck.some((c) => c.id.includes('_') && c.id.split('_').includes('KO')))
    const entry = lesson?.records.at(-1)
    const line =
      legacyKO && !a.manuscript?.saved
        ? action
          ? action.write
          : own
            ? entry?.attack
              ? { kind: 'ATTACK' as const, value: entry.attack }
              : entry?.block
                ? { kind: 'BLOCK' as const, value: entry.block }
                : undefined
            : fixedLine(card, processed)
        : undefined
    if (line) {
      a.manuscript = line
      this.marker('WRITE', line.value)
    }
    // A link only spends its charge when the corresponding change exists.
    const canDraw = () => s.hand.length < base.handLimit && !!(s.draw.length + s.discard.length)
    if (draft?.kind === 'BLOCK' && canDraw() && this.link('KO_EN')) draw(s, events, 1)
    if (draft && p.heat && this.link('KO_SC')) {
      this.change('heat', p.heat - 1)
      this.block(6, false)
    }
    if (
      line &&
      (processed || s.lesson09?.marks[s.played.at(-1)!]) &&
      card.id.startsWith('BA') &&
      p.parts < (s.lesson09 ? 6 : 4) &&
      this.link('KO_TE')
    )
      this.change('parts', p.parts + 1)
    if (
      s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
        ? courseSubject(card.id) === 'KO' && card.kind === 'ATTACK'
        : draft?.kind === 'ATTACK'
    )
      this.sportsLink('KO_PE')
    if (third) {
      if (card.kind === 'BLOCK' && this.link('EN_MU')) this.block(6, false)
      if (p.heat && this.link('SC_MU')) {
        this.change('heat', p.heat - 1)
        draw(s, events, 1)
      }
      if (
        (p.parts < startingParts || card.ops.some(([op]) => op === 'process')) &&
        p.parts < (s.lesson09 ? 6 : 4) &&
        this.link('TE_MU')
      )
        this.change('parts', p.parts + 1)
      if (card.kind === 'ATTACK') this.sportsLink('PE_MU')
      if (draft && canDraw() && this.link('KO_MU')) draw(s, events, 1)
    }
    if (s.festival) this.afterFestival(card, action, startingHeat, startingParts)
    if (s.phase !== 'RESOLVING') return
    if (draft && this.relic('R25')) draw(s, events, 1)
    if (draft?.kind === 'ATTACK' && action?.block && this.relic('R26')) this.block(5, false)
    const previous = s.played.at(-2)
    const prior = previous ? courseSubject(s.cards[previous].id) : undefined,
      current = courseSubject(card.id)
    if (
      prior &&
      current &&
      prior !== current &&
      hasSubject(s, prior) &&
      hasSubject(s, current) &&
      this.relic('R30')
    )
      a.nextEnergy = (a.nextEnergy ?? 0) + 1
  }

  private finishBeat() {
    const { s } = this,
      a = s.advanced!
    if (s.played.length === 2) {
      const { energy, draw, block, dodge } = a.rest ?? {}
      if (energy) a.nextEnergy = (a.nextEnergy ?? 0) + energy
      if (draw) a.bonusDraw = (a.bonusDraw ?? 0) + draw
      if (block) this.delay(block)
      if (dodge) this.change('dodge', s.student.dodge + 1)
      if (this.relic('R29')) this.delay(6)
    }
    delete a.rest
    delete a.firstHitBonus
    const line = a.manuscript
    if (!line) return
    if (!line.saved && this.relic('R27')) {
      a.manuscript = { ...line, saved: 'pending' }
      this.marker('STORE', line.value)
      this.diaryCards()
    }
    if (a.manuscript?.saved === 'pending') a.manuscript = { ...line, saved: 'stored' }
    else delete a.manuscript
  }

  private afterCard(
    card: Card,
    heat: number,
    parts: number,
    momentum: number,
    processed: number,
    wasComeback: boolean,
    empty: boolean,
  ) {
    const { s, events } = this
    const { id, kind } = card
    const a = s.advanced!
    const p = s.student
    // Compare only card-resolution deltas, never cleanup or overheat.
    if (heat > p.heat && this.relic('R03')) draw(s, events, 1)
    if (parts - p.parts >= 2 && this.relic('R04'))
      this.change('parts', Math.min(s.lesson09 ? 6 : 4, p.parts + 1))
    if (
      (s.lesson09 ? momentum - p.momentum >= 2 : (id === 'PE04' || id === 'PE07') && momentum >= 2) &&
      this.relic('R05')
    )
      this.block(3, false)
    const previous = s.played.at(-2)
    if (previous) {
      const other = s.cards[previous].id
      const subject = courseSubject(id),
        prior = courseSubject(other)
      if (
        (!s.lesson09 || (s.runConfig?.period ?? 0) > 20) &&
        subject &&
        prior &&
        subject !== prior &&
        this.relic('R06')
      )
        draw(s, events, 1)
    }
    if (!this.builds) return
    if (this.spentGuard && this.relic('R07')) this.block(5, false)
    if (kind === 'BLOCK' && this.relic('R08')) this.block(4, false)
    if (heat > p.heat && this.relic('R11')) this.autoAll(4, 'relic', undefined, 'R11')
    if (s.phase !== 'RESOLVING') return
    if (this.burnt && this.relic('R12')) this.block(6, false)
    if ((processed || s.lesson09?.marks[s.played.at(-1)!]) && this.relic('R14')) draw(s, events, 2)
    if (this.scrapped && this.relic('R15')) draw(s, events, 2)
    if (wasComeback && kind === 'ATTACK' && this.relic('R17')) this.block(7, false)
    if (a.lastKind === 'BLOCK' && kind === 'ATTACK' && this.relic('R18')) {
      draw(s, events, 1)
      this.change('energy', Math.max(p.energy, Math.min(6, p.energy + 1)))
    }
    if (id.startsWith('BA') && this.relic('R20')) draw(s, events, 1)
    if (empty && this.relic('R23')) this.change('energy', Math.max(p.energy, Math.min(6, p.energy + 1)))
    if (kind !== 'BY_MODE') a.lastKind = kind
    if (processed || s.lesson09?.marks[s.played.at(-1)!]) a.modified = true
  }

  private delay(amount: number) {
    const a = this.s.advanced!
    a.nextGuard = (a.nextGuard ?? 0) + amount
  }

  private payment(uid: string, amount: number) {
    const { s } = this,
      a = s.advanced!,
      p = s.student
    if (s.dawn) s.dawn.paidHealth = (s.dawn.paidHealth ?? 0) + amount
    if (!s.lesson09 && s.dawn?.promise?.id === 'ET02' && amount > 0) this.breakPromise()
    if (s.festival && amount > 0) s.festival.healthPaid = true
    if (a.valve) {
      this.delay(a.valve)
      delete a.valve
    }
    const reserved = s.cards[uid].id === 'EN_SC'
    a.payments.push({ id: s.rev, amount, left: reserved ? 0 : amount })
    if (reserved) a.refund = amount
    if (p.hp * 2 <= p.maxHp && (p.hp + amount) * 2 > p.maxHp && this.link('SC_PE')) this.block(5, false)
    if (this.link('TE_SC')) a.upgradeDraw = true
    if (this.link('EN_SC')) a.exchange = true
    if (!s.lesson09?.science092 && this.relic('R02')) this.block(3, false)
  }

  private clearUpgrade(uid: string) {
    const s = this.s,
      card = { ...s.cards[uid] }
    delete card.temporaryUpgrade
    s.cards = { ...s.cards, [uid]: { ...card, upgrade: 0 } }
  }

  exchange(uid?: string) {
    const { s, events } = this
    if (s.festival?.exchange) delete s.festival.exchange
    delete s.advanced!.exchange
    this.signal('EXCHANGE', uid ? 1 : 0)
    if (!uid) return
    if (s.cards[uid].held) this.hold(uid, false)
    for (const e of s.enemies) if (e.id === 'paper' && e.marked === uid) clearLine(s, events, e)
    move(s, events, 'hand', 'resolving', s.hand.indexOf(uid))
    draw(s, events, 1)
    move(s, events, 'resolving', 'draw')
    if (this.modern) this.diaryCards()
  }

  private change<K extends Resource>(resource: K, after: Required<Student>[K]) {
    const before = this.s.student[resource] ?? 0
    if (before === after) return
    this.s.student[resource] = after
    this.events.push({ type: 'RESOURCE_CHANGED', ...this.origin, target: 'student', resource, before, after })
  }

  hold(uid: string, active = true) {
    const s = this.s
    const card = { ...s.cards[uid], holdUsed: true }
    if (active) card.held = true
    else delete card.held
    s.cards = { ...s.cards, [uid]: card }
    this.events.push({ type: 'HELD', source: 'student', target: 'student', uid, cardId: card.id, active })
  }

  private process(uid: string, amount: number) {
    const s = this.s
    const card = { ...s.cards[uid] }
    if (amount) card.processed = amount
    else delete card.processed
    s.cards = { ...s.cards, [uid]: card }
    this.events.push({
      type: 'PROCESSED',
      source: 'student',
      target: 'student',
      uid,
      cardId: card.id,
      amount,
    })
  }

  private opening(e: Enemy, after: number) {
    const before = e.openingTurns ?? 0
    if (after) e.openingTurns = after
    else delete e.openingTurns
    this.events.push({ type: 'OPENING_CHANGED', ...this.origin, target: e.instanceId, before, after })
  }

  private charge(e: Enemy, after: number) {
    const before = e.chargeLoss ?? 0,
      threshold = e.threshold!
    e.chargeLoss = after
    e.weak = after >= threshold
    this.events.push({
      type: 'CHARGE_CHANGED',
      ...this.origin,
      target: e.instanceId,
      before,
      after,
      threshold,
    })
  }

  private block(amount: number, direct = true, e?: Enemy) {
    if (this.s.gifts091 && direct && !e && this.s.phase === 'RESOLVING') {
      amount = block091(this.s, amount)
      recordValue091(this.s, amount)
    }
    const actor = e ?? this.s.student
    const before = actor.block
    actor.block += amount
    if (direct && !e && amount > 0 && this.s.dawn && this.s.phase === 'RESOLVING')
      this.s.festival!.blocks!.push(this.s.played.length)
    if (!e && this.s.festival) this.s.festival.gained += amount
    this.events.push({
      type: 'BLOCK_GAINED',
      ...((this.s.ruleset === 'run-0.9.3' || this.s.ruleset === 'run-0.9.4') &&
      direct &&
      !e &&
      this.s.phase === 'RESOLVING'
        ? { immediate093: true as const }
        : {}),
      ...this.origin,
      target: e?.instanceId ?? 'student',
      before,
      after: actor.block,
      amount,
    })
    if (direct && !e) this.change('amplifiable', this.s.student.amplifiable + amount)
  }

  private intent(e: Enemy, after: Move | null, disrupted = false) {
    const before = e.intent
    e.intent = after
    e.disrupted = disrupted
    this.events.push({
      type: 'INTENT_CHANGED',
      ...this.origin,
      target: e.instanceId,
      before,
      after,
      disrupted,
    })
  }

  private strike(
    enemy: Enemy,
    hit: number,
    power: number,
    {
      bonus = 0,
      condition = 1,
      multiplier = 1,
      disrupted = 0,
      processed = 0,
      move,
    }: {
      bonus?: number
      condition?: number
      multiplier?: number
      disrupted?: number
      processed?: number
      move?: Move
    } = {},
  ) {
    const s = this.s
    const target = move ? 'student' : enemy.instanceId
    const actor = move ? s.student : enemy
    const direct = !move && !this.origin.cause
    const beforeOpening = enemy.openingTurns ?? 0
    const opening = direct && beforeOpening && enemy.id !== 'stand' ? 1.5 : 1
    if (direct && this.builds && this.relic('R22')) bonus += 4
    if (direct && this.modern && (!s.festival || s.festival.roles.at(-1) === 'ATTACK')) {
      const a = s.advanced!
      if (a.firstHitBonus) {
        bonus += a.firstHitBonus
        delete a.firstHitBonus
      }
      if (
        (s.lesson09
          ? (this.origin.cardId && (row09[this.origin.cardId] || basic09(this.origin.cardId))
              ? s.lesson09.turn.actualBeat
              : beat09(s.lesson09)) === 3
          : (s.played.length + (s.dawn?.music ? 2 : 0)) % 3 === 0) &&
        this.relic('R28')
      )
        bonus += 4
    }
    if (s.gifts091 && direct) {
      const id = this.origin.cardId
      if (id && !row09[id] && !basic09(id)) {
        power = this.lesson(this.origin.uid).fusionHit091(
          rawPower(power, bonus, condition, multiplier, 1, processed),
          !!s.gifts091.current?.area,
        )
        bonus = processed = 0
        multiplier = condition = 1
      }
      recordValue091(s, rawPower(power, bonus, condition, multiplier, 1, processed), enemy.instanceId)
    }
    const hinge = direct ? standBonus(s, this.origin.cardId, enemy.id) : 0
    const beforeBreak = rawPower(power, bonus, condition, multiplier, opening, processed) + hinge
    const sports093 = direct && (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
    const dunk =
      sports093 && this.origin.cardId === 'PE19' && actor.block > 0 && beforeBreak >= actor.block
        ? s.cards[this.origin.uid!].upgrade
          ? s.ruleset === 'run-0.9.4'
            ? 19
            : 15
          : s.ruleset === 'run-0.9.4'
            ? 12
            : 10
        : 0
    const raw = beforeBreak + dunk
    let incoming = Math.max(0, raw - disrupted)
    const dodged = !!move && incoming > 0 && s.student.dodge > 0
    if (move && incoming && !dodged && s.advanced?.reduce) {
      const reduction = Math.min(s.advanced.reduce, incoming)
      disrupted += reduction
      incoming -= reduction
      this.signal('REDUCE', reduction)
      delete s.advanced.reduce
    }
    const hpBefore = actor.hp
    const blockBefore = actor.block
    if (dodged) {
      if (s.advanced?.schoolDodge) delete s.advanced.schoolDodge
      this.change('dodge', s.student.dodge - 1)
      this.events.push({ type: 'DODGED', ...this.origin, target, hit, move })
    }
    const blocked =
      dodged ||
      (sports093 && this.origin.cardId === 'PE16') ||
      this.origin.cause === 'poison' ||
      this.origin.cause === 'resonance' ||
      (s.config.encounter === 'SHOE94' && this.origin.cause === 'return')
        ? 0
        : Math.min(incoming, blockBefore)
    actor.block -= blocked
    if (move && blocked) this.change('amplifiable', Math.max(0, s.student.amplifiable - blocked))
    const through = dodged ? 0 : incoming - blocked
    const loss =
      move && s.relics071
        ? this.storyRelics({ kind: 'hit', hpDamage: through, source: 'enemyAttack' })!
        : through
    const reduced = through - loss
    const damage = Math.min(hpBefore, loss)
    actor.hp -= damage
    if (direct && raw > 0) countContact(enemy, damage)
    if (direct && raw > 0 && s.config.encounter === 'ERASER94')
      enemy.tally = Math.min(2, (enemy.tally ?? 0) + 1)
    this.events.push({
      type: 'DAMAGE',
      ...this.origin,
      target,
      hit,
      ...(move ? { move } : {}),
      base: power,
      bonus,
      condition,
      multiplier,
      ...(this.course
        ? {
            direct,
            beforeOpening,
            openingBonus:
              opening === 1 ? 0 : beforeBreak - rawPower(power, bonus, condition, multiplier, 1, processed),
          }
        : {}),
      ...(opening !== 1 ? { opening } : {}),
      ...(processed ? { processed } : {}),
      raw,
      disrupted,
      blocked,
      dodged,
      damage,
      ...(reduced ? { reduced } : {}),
      overkill: loss - damage,
      hpBefore,
      hpAfter: actor.hp,
      blockBefore,
      blockAfter: actor.block,
    })
    if (
      !move &&
      !s.exam09?.floor094 &&
      (s.runConfig?.period === 40 || (this.modern && s.runConfig?.period === 60)) &&
      enemy === s.enemies[0] &&
      actor.hp > 0 &&
      actor.hp * 2 <= enemy.maxHp &&
      !enemy.application &&
      !enemy.applicationNext
    ) {
      enemy.applicationNext = true
      this.signal('APPLICATION_NEXT')
    }
    if (direct && s.festival && raw > 0) {
      if (damage > 0) s.festival.damages?.push(s.played.length)
      s.festival.contacts++
      if (s.festival.gained > 0) s.festival.afterGuard = true
      s.festival.lost += damage
      if (damage > 0 && enemy.sheets) {
        enemy.sheets--
        this.marker('SHEETS', enemy.sheets, enemy.instanceId)
      }
    }
    if (actor.hp === 0) {
      this.events.push({ type: 'ACTOR_DEFEATED', ...this.origin, target })
      if (move) s.phase = 'LOST'
      else {
        if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
          delete enemy.decline093
          if (enemy.id !== 'stand') {
            const k = s.lesson09!.bank
            k.fallen093 = (k.fallen093 ?? 0) + 1
          }
        }
        delete enemy.burn
        enemy.intent = null
        enemy.disrupted = false
        if (enemy.openingTurns) this.opening(enemy, 0)
        if (enemy.id === 'stand') {
          this.removeStand(hpBefore)
          if (s.enemies[0]?.hp) this.automatic(s.enemies[0], standHit(s), 'stand')
        } else {
          if (s.config.encounter === 'FEST_ECHO' && s.enemies[1].echo) {
            delete s.enemies[1].echo
            this.marker('ECHO', 0, s.enemies[1].instanceId)
          }
          if (s.config.encounter === 'MIC94' && enemy === s.enemies[1] && s.enemies[0].hp) {
            const mic = s.enemies[0]
            mic.hp = 0
            mic.intent = null
            delete mic.decline093
            this.events.push({ type: 'ACTOR_DEFEATED', ...this.origin, target: mic.instanceId })
          }
          if (enemy.id === 'candy') this.split(enemy, loss - damage)
          if (enemy.id === 'paper') clearLine(s, this.events, enemy)
          if (enemy.id === 'chalk' && enemy.dust === 'pending') setDust(this.events, enemy, 'cancelled')
          if (enemy.id === 'technology' && !s.festival?.exam) this.removeStand()
          if (s.enemies.every((e) => !e.hp)) s.phase = 'WON'
          else if (this.course && enemy.id === 'scooter' && s.phase === 'RESOLVING') {
            const listener = s.enemies.find((e) => e.hp && e.intent === 'echo')
            if (listener)
              this.events.push({
                type: 'LINK_CANCELLED',
                source: enemy.instanceId,
                target: listener.instanceId,
                reason: 'defeated',
              })
          }
        }
      }
    } else if (this.course && !move && s.phase === 'RESOLVING' && enemy.intent === 'charge' && damage) {
      this.charge(enemy, (enemy.chargeLoss ?? 0) + damage)
    }
    if (!move && s.dawn && damage > 0 && this.origin.cause !== 'resonance') {
      const d = s.dawn
      if (enemy.id === 'lastBell') {
        d.loss += damage
        if (enemy.hp && d.loss >= 35) this.bellSlot()
      }
      if (enemy.id === 'gradCamera' && s.turn % 3 === 1 && !d.soloSince) {
        d.loss += damage
        if (d.loss >= 14) d.flashBroken = true
      }
      if (enemy.id === 'principal') {
        if (!enemy.hp) {
          delete d.order
          delete d.radio
        } else if (d.radio) d.loss += damage
      }
    }
    return { damage, blocked, dodged, reduced }
  }

  private split(candy: Enemy, overkill: number) {
    let remaining = overkill
    const mixed = ['FEST_3', 'DAWN_5'].includes(this.s.config.encounter)
    const pieces = (mixed ? ['e3', 'e4'] : ['e2', 'e3']).map((id) => {
      const piece = newEnemy(this.s, 'piece', id)
      const carry = Math.min(piece.hp, remaining)
      piece.hp -= carry
      remaining -= carry
      piece.intent = null
      if (piece.hp) piece.sleeping = true
      return piece
    })
    // Replace the roster, never append to an in-flight AoE/attack iterator.
    // Carry is already final damage. It is neither a second hit nor a fresh
    // target for the original attack or a reserved shot.
    this.s.enemies = mixed ? [this.s.enemies[0], ...pieces] : pieces
    this.events.push({
      type: 'SPLIT',
      source: candy.instanceId,
      target: candy.instanceId,
      overkill,
      pieces: pieces.map((e) => ({ ...e })),
    })
  }

  private spendBlock(amount: number) {
    if (this.s.phase === 'RESOLVING' && amount > 0) {
      this.spentGuard = true
      this.guardCost += amount
    }
    const p = this.s.student
    this.change('amplifiable', Math.max(0, p.amplifiable - amount))
    this.change('block', p.block - amount)
  }

  private note(e: Enemy, after: number) {
    const before = e.note ?? 0
    e.note = after
    this.events.push({
      type: 'NOTE_CHANGED',
      source: e.instanceId,
      target: e.instanceId,
      before,
      after,
      cycle: Math.ceil(this.s.turn / 3),
    })
  }

  private prepared(cause: 'reserve' | 'counter' | Device, uid: string, target: string, amount: number) {
    this.events.push({
      type: 'PREPARED',
      cause,
      uid,
      cardId: this.s.cards[uid].id,
      source: 'student',
      target,
      amount,
    })
  }

  // Triggered damage is its own action for rendering and the log. It never
  // plays another card, grants momentum or recursively releases a note.
  private automatic(e: Enemy, amount: number, cause: Cause, uid?: string, relicId?: string) {
    const previous = this.origin
    const info = uid
      ? { uid, cardId: this.s.cards[uid].id }
      : relicId
        ? { relicId }
        : { cycle: Math.ceil(this.s.turn / 3) }
    const a = this.s.advanced
    if (a?.boostCounter && (cause === 'counter' || cause === 'launcher')) {
      amount += a.boostCounter
      delete a.boostCounter
    }
    this.origin = { source: 'student', cause, ...info }
    this.events.push({ type: 'TRIGGERED', source: 'student', cause, ...info, target: e.instanceId })
    if (cause === 'reserve') this.spendBlock(amount)
    this.strike(e, 1, amount)
    if (this.s.phase !== 'WON') this.origin = previous
  }

  private autoAll(amount: number, cause: 'scrap' | 'machine' | 'relic', uid?: string, relicId?: string) {
    // Iteration retains the old array when a candy splits. The support
    // structure is a direct-attack target only.
    for (const enemy of this.s.enemies) {
      if (this.s.phase === 'WON') break
      if (enemy.hp && enemy.id !== 'stand') this.automatic(enemy, amount, cause, uid, relicId)
    }
  }

  private scrap(uid: string) {
    const { s, events } = this
    if (s.cards[uid].held) this.hold(uid, false)
    for (const e of s.enemies) if (e.id === 'paper' && e.marked === uid) clearLine(s, events, e)
    // In 0.4 a directly discarded card cannot be redrawn by its own
    // discard reaction, the resolving card, or a relic it activates.
    move(s, events, 'hand', this.builds ? 'resolving' : 'discard', s.hand.indexOf(uid))
    if (!this.builds) return
    if (this.scrapped) this.otherScraps.push(this.scrapped)
    this.scrapped = uid
    if (s.dawn) s.dawn.discards++
    const a = s.advanced!
    a.scraps = (a.scraps ?? 0) + 1
    events.push({
      type: 'ADVANCED',
      effect: 'SCRAP',
      source: 'student',
      target: 'student',
      amount: a.scraps,
      uid,
      cardId: s.cards[uid].id,
    })
  }

  private scrapReaction(uid: string) {
    for (const [op, n] of battleCard(this.s, uid).ops) {
      if (op === 'onScrapAll') this.autoAll(n, 'scrap', uid)
      if (op === 'onScrapBlock') {
        const previous = this.origin
        this.origin = { source: 'student', uid, cardId: this.s.cards[uid].id }
        this.block(n, false)
        this.origin = previous
      }
    }
  }

  private prepareReaction(op: 'thorns' | 'dodgeCounter' | 'counterFull', uid: string, amount: number) {
    const a = this.s.advanced!
    const old = a[op]
    if (!old) a.counters.push(op)
    if (old && old.amount >= amount) return
    if (op === 'dodgeCounter') a.dodgeCounter = { uid, amount, remaining: a.dodgeCounter?.remaining ?? 2 }
    else a[op] = { uid, amount }
    this.prepared('counter', uid, 'student', amount)
  }

  private releaseReserve() {
    const { student, enemies } = this.s
    const pending = student.reserve
    if (!pending) return
    delete student.reserve
    this.prepared('reserve', pending.uid, pending.target, 0)
    const chosen = enemies.find((e) => e.instanceId === pending.target)
    if (!chosen?.hp || !student.block) return
    this.automatic(chosen, Math.min(pending.cap, student.block), 'reserve', pending.uid)
  }

  private removeStand(hpBefore?: number) {
    const { enemies } = this.s
    const stand = enemies.find((e) => e.id === 'stand')
    if (!stand) return
    enemies.splice(enemies.indexOf(stand), 1)
    this.events.push({
      type: 'STAND_CHANGED',
      ...this.origin,
      target: stand.instanceId,
      before: hpBefore ?? stand.hp,
      after: 0,
    })
  }

  private revision(e: Enemy, success: boolean) {
    e.revision = success
    this.events.push({ type: 'REVISION', ...this.origin, target: e.instanceId, success, amount: e.note ?? 0 })
    if (success && e.note) this.automatic(e, e.note, 'return')
  }

  private beaker(e: Enemy, after: number) {
    const before = e.beaker ?? 0
    e.beaker = after
    this.events.push({ type: 'BEAKER_CHANGED', ...this.origin, target: e.instanceId, before, after })
  }

  private gradeCard(card: Card) {
    const { id, kind } = card
    const attack = kind === 'ATTACK'
    const e = this.s.enemies[0]
    if (this.modern && kind !== 'BY_MODE') {
      const position = this.s.played.length
      if (position === 1 && e.intent === 'dictation') {
        e.recordedKind = kind
        this.marker('GRADE', 1, e.instanceId)
      } else if (position === 1 && e.intent === 'edit') {
        e.edited =
          kind !== e.recordedKind &&
          (this.s.ruleset !== runRuleset08 || this.s.runConfig?.period !== 20 || !!e.recordedKind)
        this.marker('GRADE', e.edited ? 1 : 0, e.instanceId)
      } else if (position === 3 && e.intent === 'ensemble') {
        e.thirdKind = kind
        this.marker('GRADE', kind === 'BLOCK' ? 2 : 4, e.instanceId)
      }
    }
    if (e.intent === 'return' && this.s.student.plays === (e.application ? 1 : 2)) this.revision(e, attack)
    if (e.intent === 'switch' && e.application && attack && e.stamps?.length === 1 && e.stamps[0] === id)
      e.lockedBeaker = true
    if (e.intent === 'switch' && attack && !e.lockedBeaker && !e.stamps?.includes(id)) {
      e.stamps = [...(e.stamps ?? []), id]
      if (e.beaker) this.beaker(e, e.beaker - 1)
    }
  }

  private examTransition(e: Enemy) {
    switch (e.intent) {
      case 'return':
        if (e.revision === undefined) this.revision(e, false)
        break
      case 'writing':
        delete e.revision
        break
      case 'preheat':
        this.beaker(e, 2)
        break
      case 'explosion':
        delete e.lockedBeaker
        this.beaker(e, 0)
        e.stamps = []
        break
      case 'assemble': {
        const stand = newEnemy(this.s, 'stand', 'e2')
        this.s.enemies.push(stand)
        this.events.push({
          type: 'STAND_CHANGED',
          source: e.instanceId,
          target: stand.instanceId,
          before: 0,
          after: stand.hp,
        })
        break
      }
      case 'weld':
        e.durability = this.s.enemies.find((x) => x.id === 'stand')?.hp ?? 0
        this.removeStand()
        break
      case 'drop':
        delete e.durability
        break
      case 'land':
        delete e.landing
        break
      case 'recital':
        delete e.recordedKind
        delete e.edited
        break
      case 'edit':
        e.edited ??= false
        break
      case 'ensemble':
        delete e.thirdKind
        break
    }
    if (this.s.turn === 6 || this.s.turn === 9)
      this.events.push({
        type: 'BELL',
        source: e.instanceId,
        target: e.instanceId,
        amount: pressure(this.s.turn + 1),
      })
  }

  private lesson(uid = '') {
    return new LessonBattle({
      relic: (id) => this.relic(id),
      s: this.s,
      events: this.events,
      uid,
      change: (r, n) => this.change(r, n),
      block: (n, d) => this.block(n, d),
      spendBlock: (n) => this.spendBlock(n),
      auto: (e, n, c, u) => this.automatic(e, n, c, u),
      marker: (key, n, target) => this.marker(key, n, target),
      trust: (n) => this.trust(n),
      nextEnergy: (n) => this.nextEnergy(n),
      nextDraw: (n) => this.bonusDraw(n),
      delay: (n) => this.delay(n),
      direct: (e, n, i) => {
        this.strike(e, i, n)
      },
      hold: (u) => this.hold(u),
      credit: (n) => this.credit(n),
      food: (n) => this.food(n),
      payment: (u, n) => this.payment(u, n),
      poison: (e, n) => this.poison(e, n),
    })
  }
  private copy091 = (r: { id: string; n: number; target?: string }) => {
    if (!r.target) this.block(r.n, false)
    else {
      const alive = this.s.enemies.filter((e) => e.hp && e.id !== 'stand')
      const e = alive.find((e) => e.instanceId === r.target) ?? (r.id === 'B11' ? alive[0] : undefined)
      if (e) this.automatic(e, r.n, 'relic', undefined, r.id)
    }
  }
  useGift(c: Extract<Command, { kind: 'RELIC_USE' }>) {
    const lesson = this.lesson()
    use091(this.s, this.events, c, (uids) => lesson.discarded091(uids))
    const drawn = this.events.filter((e) => e.type === 'DRAW').length
    if (drawn) lesson.extra(drawn)
  }
  select09(uids: string[]) {
    const s = this.s,
      uid = s.lesson09!.source
    if (uid) this.origin = { source: 'student', uid, cardId: s.cards[uid].id }
    const lesson = this.lesson(uid)
    s.phase = 'RESOLVING'
    lesson.select(uids)
    if (s.phase === 'RESOLVING') s.phase = 'PLAYER'
    if (s.gifts091) finishCard091(s, this.events, this.copy091)
    lesson.extra(this.events.filter((v) => v.type === 'DRAW').length)
    if (s.lesson09!.turn.stop && !s.lesson09!.pending && s.phase === 'PLAYER') this.endTurn()
  }
  society092(play?: Play, uids?: string[]) {
    const { s } = this,
      l = s.lesson09!,
      prev = l.pending?.plan092
    delete l.pending
    if (uids && !uids.length) return
    const c = prev?.play ?? play,
      choices = [...(prev?.choices ?? []), ...(uids ?? [])]
    const next = selection092(s, c, choices)
    if (next) {
      l.pending = next
      return
    }
    if (c) this.play(c, choices)
    else spendTrade092(s, choices, (n) => this.credit(n))
  }
  play(c: Play, answers092: string[] = []) {
    const { s, events } = this
    const p = s.student
    const uid = c.uid
    const cardId = s.cards[uid].id
    const upgrade = s.cards[uid].upgrade
    const card = battleCard(s, uid, c.mode)
    if (s.dawn) {
      this.poisonBefore = s.enemies.filter((e) => e.hp && e.poison).map((e) => e.instanceId)
      this.lunchBefore = s.dawn.flags.includes('lunch')
    }
    if (s.festival) this.payment06 = cost06(s, uid)
    const social092 = s.lesson09?.society092
      ? beginSocietyPlay092(
          s,
          uid,
          answers092,
          (id) => this.relic(id),
          (key, n) => this.marker(key, n),
        )
      : undefined
    if (s.gifts091) {
      if (s.gifts091.selected.R32?.includes(uid)) c = { ...c, repeat091: true }
      startCard091(s, uid, card.kind, card.target === 'all', this.payment06!)
    }
    const action =
      card.ops[0][0] === 'dawn'
        ? action07(
            s,
            card,
            s.enemies.find((e) => e.instanceId === c.target),
          )
        : card.ops[0][0] === 'festival'
          ? action06(s, card, this.payment06!.base)
          : card.ops[0][0] === 'ascent'
            ? action05(s, card)
            : undefined
    const processed = s.cards[uid].processed ?? 0
    const startingHeat = p.heat
    const wasComeback = comeback(p)
    const empty = card.cost > 0 && p.energy === card.cost
    const priorDiscount = s.cards[uid].discount ?? 0
    const startingParts = p.parts,
      startingMomentum = p.momentum
    const extra = attackBonus(s)
    const adv = s.advanced
    if (adv && card.kind === 'ATTACK') {
      delete adv.feintBonus
      delete adv.feintUntil
    }
    const spent = c.spend ?? 0
    const target = c.target ?? (card.target === 'all' ? 'all' : 'student')
    this.origin = { source: 'student', uid, cardId, ...(this.course && c.mode ? { mode: c.mode } : {}) }
    s.phase = 'RESOLVING'
    if (s.cards[uid].held) this.hold(uid, false)
    move(s, events, 'hand', 'resolving', s.hand.indexOf(uid))
    s.played.push(uid)
    events.push({
      type: 'CARD_PLAYED',
      ...(s.ruleset === 'run-0.9.4' ? { payment094: this.payment06 as import('./economy094').Price094 } : {}),
      ...(social092?.length ? { social092 } : {}),
      uid,
      cardId,
      source: 'student',
      target,
      ...(c.mode ? { mode: c.mode } : {}),
      ...(c.waive === undefined ? {} : { waive: c.waive }),
      ...(c.targetUid ? { targetUid: c.targetUid } : {}),
      ...(upgrade !== undefined ? { upgrade } : {}),
      ...(c.spend !== undefined ? { spend: spent } : {}),
    })
    if (this.course) {
      p.plays = (p.plays ?? 0) + 1
      if (card.kind === 'ATTACK') p.attacks = (p.attacks ?? 0) + 1
    }
    if (this.modern) {
      if (hasSubject(s, 'MU'))
        this.marker(
          'BEAT',
          s.lesson09 ? beat09(s.lesson09) : ((s.played.length - 1 + (s.dawn?.music ? 2 : 0)) % 3) + 1,
        )
      if (s.played.length === 3 && adv?.rest) {
        delete adv.rest
        this.marker('REST', 0)
      }
    }
    this.change('energy', p.energy - card.cost)
    if (s.gifts091 && !row09[card.id] && !basic09(card.id)) {
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
        const t = s.lesson09!.turn
        delete t.fusionHit093
        t.multi093 = Number(
          !!action &&
            ((action.hits?.length ?? 0) > 1 ||
              !!action.all?.length ||
              ('others' in action && !!action.others)),
        )
      }
      this.lesson(uid).fusionStart091(card)
    }
    if (this.payment06?.blood) {
      const before = p.hp
      p.hp -= this.payment06.blood
      events.push({
        type: 'RESOURCE_CHANGED',
        resource: 'hp',
        before,
        after: p.hp,
        ...this.origin,
        target: 'student',
        relicId: 'B18',
      })
    }
    if (s.festival) {
      const f = s.festival
      const price = this.payment06!
      f.paid += price.paid
      f.saved += price.discount ?? price.base - price.paid
      const mathApplies =
        s.dawn?.math &&
        price.base -
          (s.dawn.nextDiscount ?? 0) -
          priorDiscount -
          f.tickets.reduce((v, key) => v + (matches06(key, price.base) ? (key === 'MA12' ? 2 : 1) : 0), 0) >
          0
      const x093 = (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && cardId === 'PE08'
      if (!x093) f.tickets = f.tickets.filter((key) => !matches06(key, price.base))
      f.roles.push(card.kind as CardRole)
      f.ids?.push(card.id)
      if (s.dawn && !x093 && (s.ruleset !== 'run-0.9.4' || physical09(s, uid))) {
        if (mathApplies) this.relic('SP_MA')
        delete s.dawn.math
        delete s.dawn.nextDiscount
      }
      delete f.exchange
    }
    const bookmark = countCard(s, uid, card.kind === 'ATTACK', card.cost)
    if (
      isRegularEncounter(s.config.encounter) ||
      s.config.encounter === 'FEST_1' ||
      s.config.encounter === 'FEST_5' ||
      s.config.encounter === 'DAWN_1' ||
      s.config.encounter === 'DAWN_4'
    )
      cardPlayed(s, events, uid)
    const multiplier = p.primed && card.kind === 'ATTACK' ? primeFactor : 1
    if (multiplier !== 1) this.change('primed', false)

    const targets = s.enemies
    const selected = targets.find((e) => e.instanceId === target)
    const steps = this.builds ? card.ops.map((op) => subjectStep(op, s, selected)) : undefined
    const guarded = cardId === 'EN05' && selected && threatens(s, selected)
    const attack = (amount: number, bonus = 0, condition = 1, count = 1) => {
      for (const e of targets) {
        if (selected !== e && target !== 'all') continue
        for (let i = 1; i <= count && e.hp > 0 && s.phase === 'RESOLVING'; i++) {
          this.strike(e, i, amount, { bonus: bonus + extra, condition, multiplier, processed })
        }
      }
    }
    if (s.lesson09 && (card.ops[0][0] === 'lesson09' || basic09(cardId))) {
      this.lesson(uid).play(c, card, this.payment06!.base, extra, this.payment06!.discount ?? 0)
      if (cardId === 'BA03' && selected?.hp && card.kind === 'ATTACK')
        this.opening(
          selected,
          Math.max(selected.openingTurns ?? 0, Number(card.ops.find((v) => v[0] === 'opening')?.[1] ?? 1)),
        )
    } else
      for (const [i, tuple] of card.ops.entries()) {
        if (s.phase !== 'RESOLVING') break
        const [op, a, cost, stages] = tuple
        const step = steps?.[i]
        if (step) {
          if (step.spend && step.cost) {
            if (step.spend === 'block') this.spendBlock(step.cost)
            else this.change(step.spend, p[step.spend] - step.cost)
            if (step.spend === 'dodge' && !p.dodge) delete adv!.schoolDodge
          }
          if (step.hit) attack(step.hit, step.bonus, 1, step.count)
          if (step.block) this.block(step.block)
          if (step.draw) draw(s, events, step.draw)
          if (step.dodge) this.change('dodge', p.dodge + step.dodge)
          if (step.opening && selected?.hp && selected.id !== 'stand')
            this.opening(selected, Math.max(step.opening, selected.openingTurns ?? 0))
          continue
        }
        const power = powerOf(tuple, p, spent, startingHeat)
        switch (op) {
          case 'dawn':
            this.dawnCard(card, uid, action!, extra, multiplier, selected)
            break
          case 'festival':
            this.festivalCard(card, uid, action!, extra, multiplier, selected)
            break
          case 'ascent':
            this.applyAscent(card, c, action!, extra, multiplier, selected)
            break
          case 'exhaust':
          case 'onScrapBlock':
          case 'onScrapAll':
            break
          case 'thorns':
          case 'dodgeCounter':
          case 'counterFull':
            this.prepareReaction(op, uid, a)
            break
          case 'fullDraw':
            adv!.fullDraw = Math.max(a, adv!.fullDraw ?? 0)
            break
          case 'boostCounter':
            adv!.boostCounter = Math.max(a, adv!.boostCounter ?? 0)
            break
          case 'nextBlock':
            this.delay(a)
            break
          case 'burn':
            for (const e of targets) {
              if (!e.hp || e.id === 'stand' || (target !== 'all' && e !== selected)) continue
              const burn =
                e.burn && e.burn.amount > a ? { ...e.burn, turns: 2 } : { amount: a, turns: 2, uid }
              e.burn = burn
              this.burnt = true
              events.push({
                type: 'ADVANCED',
                effect: 'BURN',
                uid,
                cardId,
                amount: burn.amount,
                source: 'student',
                target: e.instanceId,
              })
            }
            break
          case 'cashBurn':
            if (selected?.hp && selected.burn) {
              const { amount, turns } = selected.burn
              delete selected.burn
              this.automatic(selected, amount * turns, 'burn', uid)
            }
            break
          case 'freeMod':
            this.process(c.targetUid!, a)
            break
          case 'massMod':
            for (const other of s.hand) {
              if (s.cards[other].id.startsWith('BA') && !s.cards[other].processed) this.process(other, a)
            }
            break
          case 'machine':
            this.change('parts', p.parts - a)
            if (s.dawn) s.dawn.device ??= uid
            adv!.machine = { uid, amount: stages, stages: cost }
            events.push({
              type: 'ADVANCED',
              effect: 'MACHINE',
              uid,
              cardId,
              amount: cost,
              source: 'student',
              target: 'student',
            })
            break
          case 'forceComeback':
            this.change('forcedComeback', true)
            break
          case 'gainMomentum':
            this.change('momentum', Math.min(s.lesson09 ? 4 : 3, p.momentum + a))
            break
          case 'house': {
            const use = Math.min(p.block, a)
            this.spendBlock(use)
            this.delay(use)
            attack(use)
            break
          }
          case 'lactate': {
            const use = Math.min(unspent(s), cost)
            let left = use
            for (const entry of adv!.payments) {
              const deduct = Math.min(left, entry.left)
              entry.left -= deduct
              left -= deduct
            }
            attack(a, c.mode === 'boost' ? use : 0)
            if (c.mode === 'heal') {
              if (s.dawn)
                s.dawn.paidHealth = Math.max(0, (s.dawn.paidHealth ?? 0) - Math.min(use, p.maxHp - p.hp))
              this.change('hp', Math.min(p.maxHp, p.hp + use))
            }
            break
          }
          case 'valve':
            adv!.valve = a
            break
          case 'spring':
            adv!.spring = { uid, amount: a }
            adv!.counters.push('spring')
            this.prepared('counter', uid, 'student', a)
            break
          case 'feint':
            adv!.reduce = a
            adv!.feintBonus = cost
            adv!.feintUntil = s.turn + 1
            break
          case 'hit':
          case 'heated':
          case 'spike':
          case 'launch':
          case 'eruption':
          case 'release':
          case 'convert':
          case 'land':
          case 'finish':
            if (op === 'launch') this.change('parts', p.parts - spent)
            if (op === 'eruption') this.change('heat', 0)
            if (op === 'release') this.spendBlock(p.block)
            if (op === 'convert') this.spendBlock(a)
            if (op === 'land' || op === 'finish') this.change('momentum', 0)
            if (op === 'finish') this.change('attackLocked', true)
            attack(power.base, c.waive && cardId === 'SC05' ? 0 : power.bonus, power.condition, power.count)
            break
          case 'block':
            this.block(a + processed)
            break
          case 'opening':
            if (selected?.hp && selected.id !== 'stand')
              this.opening(selected, Math.max(a, selected.openingTurns ?? 0))
            break
          case 'draw':
            draw(s, events, a)
            break
          case 'parts':
            this.change('parts', Math.min(s.lesson09 ? 6 : 4, p.parts + a))
            break
          case 'dodge':
            this.change('dodge', p.dodge + a)
            break
          case 'disrupt':
            if (
              selected?.intent &&
              (!isVisitorMove(selected.intent) || threatens(s, selected)) &&
              selected.intent !== 'close' &&
              selected.intent !== 'fall' &&
              selected.intent !== 'return' &&
              !selected.disrupted
            ) {
              this.intent(selected, selected.intent, true)
            }
            break
          case 'amplify':
            this.block(p.amplifiable + (a ?? 0), false)
            this.change('amplifiable', 0)
            break
          case 'guardIfAttack':
            if (guarded) this.block(a)
            break
          case 'counter':
            adv?.counters.push('counter')
            p.counter = { uid, amount: a }
            this.prepared('counter', uid, 'student', a)
            break
          case 'reserve':
            p.reserve = { uid, target, cap: a }
            this.prepared('reserve', uid, target, a)
            break
          case 'pay':
            if (c.waive) {
              delete adv!.valve
              this.signal('WAIVE', a)
              break
            }
            this.change('hp', p.hp - a)
            if (s.ruleset !== 'run-0.9.4' || s.cards[uid].id !== 'EN_SC')
              this.change('heat', p.heat + paymentHeat(tuple, p.heat))
            if (p.report) {
              this.change('nextBlock', a + p.report)
              this.change('report', 0)
            }
            if (adv) this.payment(uid, a)
            break
          case 'report':
            this.change('report', a)
            break
          case 'chill':
            this.change('heat', p.heat - a)
            break
          case 'arch':
            this.change('parts', p.parts - spent)
            this.block(power.base + power.bonus)
            break
          case 'process':
            this.change('parts', p.parts - 1)
            this.process(c.targetUid!, a)
            break
          case 'scrap':
          case 'discard':
            this.scrap(c.targetUid!)
            break
          case 'chair':
          case 'launcher':
            this.change('parts', p.parts - cost)
            if (s.dawn) s.dawn.device ??= uid
            if (op === 'chair') p.chair = { uid, amount: a, stages }
            else {
              p.launcher = { uid, amount: a }
              adv?.counters.push('launcher')
            }
            this.prepared(op, uid, 'student', a)
            break
          case 'sprint':
            if (hasSubject(s, 'PE') && p.attacks === 1) this.change('momentum', Math.min(3, p.momentum + a))
            break
          case 'comebackGuard':
            if (comeback(p)) this.block(a)
            break
          case 'roll':
            this.change('momentum', 0)
            this.block(power.base + power.bonus)
            break
          case 'cool':
            this.change('heat', p.heat - spent)
            this.block(power.base + power.bonus)
            break
          case 'drawOnce':
            if (!p.runDrawUsed) {
              this.change('runDrawUsed', true)
              draw(s, events, a)
            }
            break
          case 'prime':
            this.change('primed', true)
            break
        }
      }
    if (s.festival?.pending) {
      if (bookmark) s.festival.pending.bookmark = true
      return
    }
    this.finishPlay(card, uid, action, {
      startingHeat,
      startingParts,
      startingMomentum,
      processed,
      wasComeback,
      empty,
      bookmark,
      selected,
    })
  }

  private finishPlay(
    card: Card,
    uid: string,
    action: Action05 | undefined,
    {
      startingHeat,
      startingParts,
      startingMomentum,
      processed,
      wasComeback,
      empty,
      bookmark,
      selected,
    }: {
      startingHeat: number
      startingParts: number
      startingMomentum: number
      processed: number
      wasComeback: boolean
      empty: boolean
      bookmark: boolean
      selected?: Enemy
    },
  ) {
    const { s, events } = this,
      p = s.student,
      adv = s.advanced
    if (s.lesson09?.society092) afterSocietyPlay092(this.lesson(uid).a)
    if (s.gifts091 && !row09[card.id] && !basic09(card.id))
      this.lesson(uid).fusionFinish091(card, this.payment06!.discount ?? 0)
    for (const other of this.otherScraps) if (s.phase === 'RESOLVING') this.scrapReaction(other)
    if (s.phase === 'RESOLVING' && this.scrapped) this.scrapReaction(this.scrapped)
    if (s.phase === 'RESOLVING' && bookmark) draw(s, events, 1)
    if (processed && !s.lesson09) this.process(uid, 0)
    if (s.cards[uid].temporaryUpgrade) this.clearUpgrade(uid)
    if (adv && s.phase === 'RESOLVING') {
      if ((processed || s.lesson09?.marks[uid]) && this.link('TE_PE')) this.block(4, false)
      const bodyHeat = p.heat,
        bodyParts = p.parts
      if (this.modern) this.afterAscent(card, action, processed, startingParts, startingHeat)
      if (s.phase === 'RESOLVING')
        this.afterCard(
          card,
          startingHeat + (p.heat - bodyHeat),
          startingParts + (p.parts - bodyParts),
          startingMomentum,
          processed,
          wasComeback,
          empty,
        )
      if (this.modern) this.diaryCards()
      if (!s.hand.length) delete adv.exchange
    }
    if (s.relics071 && s.phase === 'RESOLVING' && (!s.gifts091 || physical09(s, uid))) {
      const role = s.festival!.roles.at(-1)!
      this.storyRelics({
        kind: 'card',
        approved: true,
        direct: true,
        source: 'player',
        paid: this.payment06!.paid,
        cardKind: role,
        blockCard: role === 'BLOCK',
      })
    }
    if (s.festival && s.phase === 'RESOLVING') crossPractice06(s, events)
    if (
      this.course &&
      s.phase === 'RESOLVING' &&
      s.config.encounter === 'EXAM' &&
      !s.festival?.exam &&
      !s.exam09
    )
      this.gradeCard(card)
    if (
      !this.course &&
      s.phase === 'RESOLVING' &&
      card.kind === 'ATTACK' &&
      selected?.intent === 'return' &&
      selected.note
    ) {
      const amount = selected.note
      this.note(selected, 0)
      this.automatic(selected, amount, 'return')
    }
    if (s.phase === 'RESOLVING') {
      if (
        card.kind === 'ATTACK' &&
        !s.lesson09 &&
        (!this.course || hasSubject(s, 'PE')) &&
        !['MA_PE', 'HI_PE', 'ET_PE'].includes(card.id) &&
        !card.ops.some(([op]) => op === 'land' || op === 'finish' || op === 'jump')
      ) {
        this.change('momentum', Math.min(3, p.momentum + 1))
      }
      s.phase = 'PLAYER'
    }
    for (const other of this.otherScraps) move(s, events, 'resolving', 'discard', s.resolving.indexOf(other))
    if (this.scrapped) move(s, events, 'resolving', 'discard', s.resolving.indexOf(this.scrapped))
    move(s, events, 'resolving', s.cards[uid].exhaust ? 'exhaust' : 'discard')
    if (s.lesson09 && s.phase === 'PLAYER') {
      if (s.gifts091) finishCard091(s, events, this.copy091)
      this.lesson(uid).extra(events.filter((v) => v.type === 'DRAW').length)
      if (s.lesson09.turn.stop && !s.lesson09.pending && s.phase === 'PLAYER') this.endTurn()
    }
  }

  private deviceShield() {
    const chair = this.s.student.chair
    if (!chair) return
    const previous = this.origin
    this.origin = { source: 'student', cause: 'chair', uid: chair.uid, cardId: this.s.cards[chair.uid].id }
    this.events.push({ type: 'TRIGGERED', ...this.origin, target: 'student', cause: 'chair' })
    this.block(chair.amount, false)
    this.origin = previous
  }

  private tickDevice(cause: Device) {
    const p = this.s.student
    const current = p[cause]
    if (!current) return
    const before = 'stages' in current ? current.stages : 1
    const uid = current.uid,
      d = this.s.dawn
    if (cause === 'launcher' && d?.flags.includes('launcherWait')) return
    let after = before - 1
    if (!after && d?.device === uid && this.relic('SP_TE')) {
      after = 1
      if (cause === 'launcher') d.flags.push('launcherWait')
    }
    this.events.push({
      type: 'DEVICE_CHANGED',
      source: 'student',
      target: 'student',
      uid,
      cardId: this.s.cards[uid].id,
      cause,
      before,
      after,
    })
    if (after) {
      if (cause === 'chair') p.chair = { ...current, stages: after }
    } else {
      delete p[cause]
      this.prepared(cause, uid, 'student', 0)
    }
  }

  private confiscate() {
    const { s, events } = this
    // Release last turn's card at this cleanup, after all extra draws of the
    // skipped turn, and before shuffling for the next student turn.
    if (s.confiscated?.length) move(s, events, 'confiscated', 'discard')
    const paper = s.enemies.find((e) => e.id === 'paper' && e.marked)
    if (!paper?.marked) return
    const uid = paper.marked
    const index = s.hand.indexOf(uid)
    clearLine(s, events, paper)
    if (index < 0) return
    if (s.cards[uid].held) this.hold(uid, false)
    move(s, events, 'hand', paper.hp && paper.intent === 'redLine' ? 'confiscated' : 'discard', index)
  }

  private respond(e: Enemy, blocked: number, full: boolean, dodged: boolean) {
    const { student: p, advanced: a } = this.s
    if (full && a!.fullDraw) {
      a!.bonusDraw = (a!.bonusDraw ?? 0) + a!.fullDraw
      delete a!.fullDraw
    }
    for (const key of a!.counters) {
      if (!e.hp) break
      if (key === 'thorns' || key === 'dodgeCounter' || key === 'counterFull') {
        const reaction = a![key]
        if (!reaction) continue
        if (key === 'thorns' && blocked === 0) continue
        if (key === 'counterFull') {
          if (!full) continue
          delete a!.counterFull
        }
        if (key === 'dodgeCounter') {
          if (!dodged) continue
          if (!--a!.dodgeCounter!.remaining) delete a!.dodgeCounter
        }
        this.automatic(e, reaction.amount, 'counter', reaction.uid)
        continue
      }
      const item = key === 'spring' ? a!.spring : p[key]
      if (!item || !e.hp || (key !== 'counter' && !full)) continue
      if (key === 'launcher') {
        if (this.s.dawn?.flags.includes('launcherWait')) continue
        this.tickDevice('launcher')
      } else {
        if (key === 'counter') delete p.counter
        else delete a!.spring
        this.prepared('counter', item.uid, 'student', 0)
      }
      if (full)
        this.automatic(
          e,
          key === 'spring' ? Math.min(blocked, item.amount) : item.amount,
          key === 'launcher' ? 'launcher' : 'counter',
          item.uid,
        )
    }
    if (full && e.hp && a?.ensembleCounter)
      this.automatic(e, a.ensembleCounter.amount, 'counter', a.ensembleCounter.uid)
    if (full && this.link('TE_EN')) a!.bonusDraw = (a!.bonusDraw ?? 0) + 1
    if (dodged && this.link('EN_PE')) a!.nextBonus = 2
    if (full && this.relic('R01')) this.delay(3)
    if (dodged && e.hp && this.relic('R09')) this.automatic(e, 8, 'relic', undefined, 'R09')
  }

  private bellSlot() {
    const s = this.s,
      d = s.dawn!,
      bell = s.enemies[0]
    if (d.charged || !bell.hp || !s.student.hp) return
    d.charged = true
    this.marker('SLOT', ++d.slots, bell.instanceId)
    if (d.slots === 3) {
      d.slots = 0
      d.cancel = true
      this.automatic(bell, 45, 'resonance')
    }
  }
  private answerDawn(afterHits = false) {
    const { s, events } = this,
      d = s.dawn!,
      question = d.question
    if (!question) return
    const hits = events.flatMap((e) =>
      e.type === 'DAMAGE' &&
      e.source === s.enemies[0].instanceId &&
      e.target === 'student' &&
      e.raw > e.disrupted
        ? [e.damage === 0 && !e.reduced]
        : [],
    )
    const solved = solve06(question, s.festival!, s.student.energy, hits)
    switch (s.config.encounter) {
      case 'BELL_100':
        if (solved) this.bellSlot()
        break
      case 'DAWN_PAPER':
        if (solved && !d.practice.includes(question)) {
          d.practice.push(question)
          this.delay(4)
        }
        break
      case 'HEAD_98':
        if (afterHits) d.failures = solved ? 0 : Math.min(2, d.failures + 1)
        break
    }
  }
  private finishDawn(acted: Set<Enemy>) {
    const s = this.s,
      d = s.dawn!,
      [front, back] = s.enemies
    this.answerDawn(true)
    switch (s.config.encounter) {
      case 'DAWN_PHOTO':
      case 'DAWN_HALL':
        if (!front.hp || !back.hp) {
          d.soloSince ??= s.turn + 1
          delete d.flashBroken
        } else if (front.id === 'gradCamera') {
          if (s.turn % 3 === 1) {
            d.flashBroken = !acted.has(front) || d.loss >= 14
            if (acted.has(back)) {
              this.origin = { source: back.instanceId }
              this.block(10, false, front)
            }
          } else delete d.flashBroken
        }
        break
      case 'ADMIN_99':
        if (s.turn % 3 === 1 && front.hp && back.hp && acted.has(back) && d.loss < 12) {
          d.order = true
          this.marker('ORDER', 1, front.instanceId)
        } else if (d.order) {
          delete d.order
          this.marker('ORDER', 0, front.instanceId)
        }
        break
    }
  }
  private poisonTick() {
    const s = this.s
    for (const e of s.enemies) {
      if (!e.hp) continue
      const n = e.poison ?? 0,
        hp = e.hp
      if (n) this.automatic(e, n, 'poison')
      e.timeline = [e.timeline?.[1] ?? 0, Math.min(hp, n)]
      if (n) {
        e.poison = n - 1
        this.marker('POISON', n - 1, e.instanceId)
      }
      if (s.phase !== 'ENEMY') return
      if (e.timeline.every(Boolean) && this.relic('R38')) this.delay(6)
    }
  }

  private beforeEnemies() {
    const { s, events } = this
    const machine = s.advanced!.machine
    if (machine) {
      this.autoAll(machine.amount, 'machine', machine.uid)
      if (s.phase !== 'ENEMY') return
      machine.stages--
      if (!machine.stages && s.dawn?.device === machine.uid && this.relic('SP_TE')) machine.stages++
      events.push({
        type: 'ADVANCED',
        effect: 'MACHINE',
        source: 'student',
        target: 'student',
        uid: machine.uid,
        cardId: s.cards[machine.uid].id,
        amount: machine.stages,
      })
      if (!machine.stages) delete s.advanced!.machine
    }
    for (const e of s.enemies) {
      if (!e.hp || !e.burn) continue
      const { uid, turns, amount } = e.burn
      if (turns > 1) e.burn = { uid, turns: turns - 1, amount }
      else delete e.burn
      this.automatic(e, amount, 'burn', uid)
      if (s.phase !== 'ENEMY') return
    }
  }

  private finishEvent06(acted: Set<Enemy>) {
    const s = this.s,
      id = s.config.encounter
    if (id !== 'FEST_ECHO' && id !== 'FEST_SWEEP') return
    const [left, right] = s.enemies
    if (!left.hp || !right.hp) {
      s.festival!.soloSince ??= s.turn + 1
      if (right.sheets) {
        delete right.sheets
        this.marker('SHEETS', 0, right.instanceId)
      }
      return
    }
    this.origin = { source: left.instanceId }
    if (id === 'FEST_ECHO') {
      if (s.turn % 3 === 1 && acted.has(left)) {
        right.echo = true
        this.marker('ECHO', 1, right.instanceId)
      } else if (right.echo) {
        delete right.echo
        this.marker('ECHO', 0, right.instanceId)
      }
    } else if (s.turn % 2 && acted.has(left)) {
      right.sheets = Math.min(2, (right.sheets ?? 0) + 1)
      this.marker('SHEETS', right.sheets, right.instanceId)
      this.block(8, false, right)
    }
  }

  endTurn() {
    const { s, events } = this
    if (s.lesson09 && this.lesson().aimDevices()) return
    if (this.builds) {
      s.phase = 'ENEMY'
      if (s.dawn) {
        s.festival!.remaining = s.student.energy
        if (s.lesson09) this.lesson().close()
        if (s.phase !== 'ENEMY') return
        this.closeDawn()
        this.answerDawn()
        if (s.phase !== 'ENEMY') return
        if (!s.lesson09) this.poisonTick()
        if (s.phase !== 'ENEMY') return
      }
      this.beforeEnemies()
      if (s.phase !== 'ENEMY') return
    }
    // Read hand size and armour while the public intent is still on screen.
    if (this.modern && !s.lesson09) this.finishBeat()
    // No hostile action on submission. Resolve a reserved hit before grading
    // and freeze the answer while the student's hand and turn still exist.
    const submitting = !!s.exam09 && s.turn % 4 === 3
    if (submitting) {
      this.releaseReserve()
      if (s.phase !== 'ENEMY') return
    }
    if (s.lesson09?.science092) {
      cool092(s, events)
      if (s.phase !== 'ENEMY') return
    }
    if (submitting) finishExam09(s, events)
    const announced = s.enemies.map((e) =>
      isVisitorMove(e.intent) || e.intent === 'wall094' ? plan(s, e) : undefined,
    )
    s.phase = 'ENEMY'
    let drawPenalty = 0
    if (s.confiscated) this.confiscate()
    // A first-turn cramp expires even when it was discarded by a card,
    // exchanged, or shuffled instead of occupying a forced slot.
    if (s.advanced && s.turn === 1) {
      for (const pile of ['hand', 'discard', 'draw'] as const) {
        for (let i = s[pile].length - 1; i >= 0; i--)
          if (s.cards[s[pile][i]].id === 'CRAMP') move(s, events, pile, 'exhaust', i)
      }
    }
    const hpBefore = s.student.hp
    const adv = s.advanced
    let positives = 0,
      fullyBlocked = 0
    let shield = !!s.student.chair
    for (const e of s.enemies) if (e.openingTurns) this.opening(e, e.openingTurns - 1)
    let retained = 0
    for (let i = 0; i < s.hand.length; ) {
      const uid = s.hand[i]
      if (s.gifts091?.selected.B20?.includes(uid)) {
        expireDiscount(s, uid)
        i++
      } else if (s.cards[uid].held) {
        if (this.modern) retained++
        if (s.festival) expireDiscount(s, uid)
        this.hold(uid, false)
        i++
      } else move(s, events, 'hand', 'discard', i)
    }
    for (const e of s.enemies) {
      if (!e.block) continue
      events.push({
        type: 'RESOURCE_CHANGED',
        source: e.instanceId,
        target: e.instanceId,
        resource: 'block',
        before: e.block,
        after: 0,
      })
      e.block = 0
    }
    // Keep all current intents until everyone has acted. In particular, echo
    // must still see the exact strength and result of this turn's rush.
    const lesson = s.lesson09 ? this.lesson() : undefined
    const total = lesson
      ? s.enemies.reduce(
          (sum, e, i) =>
            sum + (e.hp && e.intent ? (announced[i] ?? plan(s, e)).hits.filter((n) => n > 0).length : 0),
          0,
        )
      : 0
    const acted = new Set<Enemy>()
    for (const e of actorOrder06(s)) {
      if (!e.hp || !e.intent) continue
      this.origin = { source: e.instanceId }
      const action = announced[s.enemies.indexOf(e)] ?? plan(s, e)
      if (s.exam09) consumeExam09(s)
      events.push({
        type: 'ENEMY_ACTED',
        ...this.origin,
        target: action.hits.length ? 'student' : e.instanceId,
        move: e.intent,
        cancelled: action.cancelled,
      })
      if (s.dawn && e.id === 'lastBell' && s.turn % 3 === 0) delete s.dawn.cancel
      if (action.cancelled) {
        if (e.intent === 'redLine' && s.confiscated?.length) move(s, events, 'confiscated', 'discard')
        if (e.dust === 'pending') setDust(events, e, 'cancelled')
        continue
      }
      acted.add(e)
      if (e.sheets && s.turn % 2 === 0 && action.hits.length) {
        delete e.sheets
        this.marker('SHEETS', 0, e.instanceId)
      }
      // Dust becomes final at the start of the actual attack. Dodge, full
      // block and a later counterkill do not undo it.
      if (e.intent === 'powder' && e.dust === 'pending') {
        setDust(events, e, 'applied')
        drawPenalty = 1
      }
      if (action.block && s.config.encounter !== 'CURTAIN94') this.block(action.block, false, e)
      let spikeLoss = 0
      for (const [i, power] of action.base.entries()) {
        if (shield && action.hits[i] > 0) {
          this.deviceShield()
          shield = false
        }
        const intent = e.intent
        if (s.gifts091 && action.hits[i] > 0 && wallet091(s)) this.block(20, false)
        const cut = lesson?.before(e, i + 1, total, action.hits[i]) ?? 0
        const { damage, blocked, dodged, reduced } = this.strike(e, i + 1, power, {
          disrupted: power - action.hits[i] + cut,
          move: e.intent,
        })
        if (!s.student.hp) return
        lesson?.after(e, i + 1, action.hits[i], blocked, dodged, damage + reduced)
        if (s.phase !== 'ENEMY') return
        if (
          s.config.encounter === 'SHOE94' &&
          e.hp &&
          s.turn % 2 === 1 &&
          (dodged || (!damage && !reduced && blocked > 0))
        ) {
          this.automatic(e, 18, 'return')
          if (s.phase !== 'ENEMY') return
        }
        if (e.intent === 'example') this.note(e, Math.min(blocked, 8))
        if (e.intent === 'writing' && e.note) this.note(e, 0)
        if (e.intent === 'splash' || isRush(e.intent)) e.fallen = damage === 0
        if (e.intent === 'spike') {
          spikeLoss += damage
          e.landing = !spikeLoss ? 0 : spikeLoss <= 4 ? 6 : 18
          if (i === action.base.length - 1)
            events.push({ type: 'LANDING', source: e.instanceId, target: e.instanceId, amount: e.landing })
        }
        if (s.dawn && action.hits[i] > 0) {
          const d = s.dawn,
            full = blocked > 0 && !damage && !dodged && !reduced
          const counter = d.counters[e.instanceId]
          if (counter) delete d.counters[e.instanceId]
          if (full) {
            if (e.poison) this.queueLink('HI_EN', 5)
            if (d.promise?.kept && !positives) this.queueLink('ET_EN', 1)
            if (counter) this.automatic(e, counter.amount, 'counter', counter.uid)
            if (e.hp && d.fullCounter) {
              this.automatic(e, 10, 'counter', d.fullCounter)
              delete d.fullCounter
            }
          }
          if (s.phase !== 'ENEMY') return
        }
        if (adv && action.hits[i] > 0) {
          const full = blocked > 0 && !damage && !dodged && !reduced
          positives++
          if (full) fullyBlocked++
          this.respond(e, blocked, full, dodged)
          if (damage && this.relic('R21')) this.delay(8)
          if (s.phase !== 'ENEMY') return
        }
        const counter = s.student.counter
        if (!adv && counter && action.hits[i] > 0) {
          delete s.student.counter
          this.prepared('counter', counter.uid, 'student', 0)
          if (!dodged && !damage && blocked > 0) this.automatic(e, counter.amount, 'counter', counter.uid)
          if (s.phase !== 'ENEMY') return
        }
        const launcher = s.student.launcher
        if (!adv && e.hp && launcher && blocked > 0 && !damage && !dodged) {
          this.tickDevice('launcher')
          this.automatic(e, launcher.amount, 'launcher', launcher.uid)
          if (s.phase !== 'ENEMY') return
        }
        if (this.course && isRush(intent) && (!e.hp || !damage)) {
          const listener = s.enemies.find((x) => x.hp && x.intent === 'echo')
          if (listener)
            events.push({
              type: 'LINK_CANCELLED',
              source: e.instanceId,
              target: listener.instanceId,
              reason: e.hp ? 'stopped' : 'defeated',
            })
        }
        if (!e.hp) break
      }
      if (e.hp && s.config.encounter === 'CURTAIN94' && action.block) this.block(action.block, false, e)
    }
    if (s.student.counter) {
      this.prepared('counter', s.student.counter.uid, 'student', 0)
      delete s.student.counter
    }
    if (!submitting) this.releaseReserve()
    if (s.phase !== 'ENEMY') return
    if (s.festival) {
      if (s.dawn) this.finishDawn(acted)
      if (s.phase !== 'ENEMY') return
      this.finishEvent06(acted)
      if (!s.exam09) finishExam06(s, events)
      else if (!submitting) finishExam09(s, events)
      const f = s.festival
      if (f.color && !f.nextColor && s.turn === 1 && this.relic('R36')) f.nextColor = f.color
      resetFestival06(f)
    }
    if (this.course && s.config.encounter === 'EXAM' && !s.festival?.exam && !s.exam09) {
      this.origin = { source: s.enemies[0].instanceId }
      this.examTransition(s.enemies[0])
    }
    // Advance left to right. A listening speaker sees next turn's scooter.
    for (const e of s.enemies) {
      if (e.stunned) delete e.stunned
      if (e.hp && e.intent === 'wall094') {
        advanceWall094(s, e)
        this.origin = { source: e.instanceId }
        this.intent(e, 'wall094')
        continue
      }
      if (s.exam09 && e.hp) {
        this.origin = { source: e.instanceId }
        this.intent(e, nextMove(s, e))
        continue
      }
      if (s.festival?.exam && e.hp) {
        this.origin = { source: e.instanceId }
        this.intent(e, teacherMove06(s.festival.exam, e.subject!))
        continue
      }
      if (scripted06(s)) {
        if (e.hp) {
          this.origin = { source: e.instanceId }
          this.intent(e, scripted07(s) ? 'dawn' : 'festival')
        }
        continue
      }
      if (e.dust) delete e.dust
      if (e.hp && e.sleeping) {
        delete e.sleeping
        this.origin = { source: e.instanceId }
        this.intent(e, 'fizz')
        continue
      }
      if (!e.hp || !e.intent) continue
      this.origin = { source: e.instanceId }
      const next = nextMove(s, e)
      e.index = (e.index + 1) % loopOf(s, e).length
      if (e.index === 0 && e.applicationNext) {
        e.application = true
        delete e.applicationNext
        this.signal('APPLICATION')
      }
      if (this.course) {
        if (next === 'charge') this.charge(e, 0)
        if (next === 'echo') e.linked = s.enemies[0].instanceId
        else delete e.linked
      }
      e.fallen = next === 'fall' || (next === 'slide' && e.fallen)
      this.intent(e, next)
    }
    this.origin = { source: 'student' }
    if (this.course) {
      this.tickDevice('chair')
      this.tickDevice('launcher')
      this.change('report', 0)
      this.change('attackLocked', false)
      s.student.attacks = 0
      s.student.plays = 0
    }
    if (s.gifts091) lesson?.carry091()
    this.change('block', 0)
    this.change('amplifiable', 0)
    this.change('dodge', adv?.schoolDodge ? 1 : 0)
    if (!s.lesson09) this.change('momentum', 0)
    this.change('primed', false)
    this.change('runDrawUsed', false)
    const overheat = !s.lesson09 && s.student.heat === 3
    if (overheat) this.change('heat', 0)
    if (this.course) this.change('lastLoss', hpBefore - s.student.hp)
    if (adv) {
      if (this.builds) {
        delete adv.ensembleCounter
        delete adv.boostCounter
        delete adv.counterFull
        delete adv.thorns
        delete adv.fullDraw
        delete adv.dodgeCounter
        delete adv.modified
        delete adv.scraps
        delete adv.lastKind
        if (s.student.forcedComeback) this.change('forcedComeback', false)
      }
      if (adv.refund && positives && positives === fullyBlocked) {
        this.signal('REFUND', adv.refund)
        if (s.dawn)
          s.dawn.paidHealth = Math.max(
            0,
            (s.dawn.paidHealth ?? 0) - Math.min(adv.refund, s.student.maxHp - s.student.hp),
          )
        this.change('hp', Math.min(s.student.maxHp, s.student.hp + adv.refund))
      }
      delete adv.refund
      delete adv.valve
      delete adv.reduce
      if (adv.spring) this.prepared('counter', adv.spring.uid, 'student', 0)
      delete adv.spring
      adv.counters = []
      adv.payments = []
      if (adv.feintUntil === s.turn) {
        delete adv.feintUntil
        delete adv.feintBonus
      }
      adv.directBonus = adv.nextBonus ?? 0
      delete adv.nextBonus
    }
    const adjustment = adv && s.turn === 1 ? (s.runConfig?.effects?.energy2 ?? 0) : 0
    const grade = grantExam09(s)
    const bonus = grade?.ok ? 1 : 0
    const energy =
      (s.ruleset === 'run-0.9.4' ? energy094(s.runConfig?.focus094, s.turn + 1) : base.energy) -
      (overheat ? 1 : 0) +
      adjustment +
      (adv?.nextEnergy ?? 0) +
      (s.ruleset === 'run-0.9.4' ? 0 : bonus) +
      bonusEnergy091(s, s.turn + 1)
    if (s.gifts091) next091(s)
    this.change('energy', Math.max(0, Math.min(s.dawn ? 7 : this.modern ? 6 : base.energy, energy)))
    if (s.ruleset === 'run-0.9.4') returnCarry094(s, events)
    if (adv) delete adv.nextEnergy
    s.played = []
    s.turn++
    beginExam09(s)
    if (s.dawn) {
      if (s.student.launcher) adv!.counters.push('launcher')
      this.resetDawn()
    }
    events.push({
      type: 'TURN_CHANGED',
      source: 'student',
      target: 'student',
      before: s.turn - 1,
      after: s.turn,
    })
    if (s.relics071) this.storyRelics({ kind: 'turn', turn: s.turn, source: 'engine' })
    if (grade?.reserve) this.block(grade.reserve, false)
    if (s.student.nextBlock) {
      this.block(s.student.nextBlock, false)
      this.change('nextBlock', 0)
    }
    if (adv?.nextGuard) {
      this.block(adv.nextGuard, false)
      delete adv.nextGuard
    }
    if (adv?.musicBox) {
      const boxes = adv.musicBox
      delete adv.musicBox
      for (const box of boxes) {
        const target = s.enemies.find((e) => e.instanceId === box.target)
        if (!target?.hp) continue
        for (let n = 0; n < 2 && target.hp; n++) {
          this.automatic(target, box.amount, 'machine', box.uid)
          if (s.phase !== 'ENEMY') return
        }
      }
    }
    if (lesson) {
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
        retained += s.lesson09!.stored.filter((v) => v.kind === 'PE15').length
      lesson.begin()
      if (s.gifts091 && s.phase === 'ENEMY') exhibit091(s, this.copy091)
      if (s.phase !== 'ENEMY') return
    }
    if (!s.review || s.turn <= 2) {
      const normal = s.gifts091
        ? Math.min(
            9,
            Math.max(1, base.draw + handDelta091(s) + (s.turn === 2 ? (s.gifts091.opening ?? 0) : 0)),
          ) -
          retained -
          drawPenalty
        : base.draw - retained - drawPenalty
      draw(s, events, normal + (!lesson ? (adv?.bonusDraw ?? 0) : Math.min(0, adv?.bonusDraw ?? 0)))
      const fetch = s.lesson09?.bank.fetch093
      if (fetch) {
        delete s.lesson09!.bank.fetch093
        for (let i = 0; i < fetch && s.hand.length < 9; i++) {
          const index = s.draw.findIndex((uid) => face09(s, uid).kind === 'ATTACK')
          if (index < 0) break
          move(s, events, 'draw', 'hand', index)
        }
      }
      const firstExtra = events.length
      if (lesson) draw(s, events, Math.max(0, adv?.bonusDraw ?? 0) + bonus)
      if (s.turn === 2 && this.relic('R24')) draw(s, events, 2)
      lesson?.extra(events.slice(firstExtra).filter((v) => v.type === 'DRAW').length)
      if (s.phase !== 'ENEMY') return
      if (s.exam09) collectExam09(s, events.slice(firstExtra))
    }
    if (s.dawn) this.releaseLink()
    if (adv) delete adv.bonusDraw
    if (s.ruleset === 'run-0.9.4') setTarget094(s)
    s.phase = 'PLAYER'
    prepareVisitors(s)
    preparePaper(s, events)
  }

  result(): Result {
    const { s: state, events, origin } = this
    const phase = state.phase
    if (state.lesson09?.society092) {
      if (phase === 'WON' || phase === 'LOST') {
        state.lesson09.society092 = { routes: [] }
        state.dawn!.trade = 0
        delete state.lesson09.pending
      } else routeReady092(state)
    }
    if (state.exam09 && phase !== 'WON' && phase !== 'LOST' && !events.some((e) => e.type === 'TURN_CHANGED'))
      collectExam09(state, events)
    if (phase === 'LOST' || phase === 'WON') {
      if (state.exam09) delete state.exam09.pending
      if (state.festival?.exam) state.festival.exam = { phase: 'done', order: [], crossed: [] }
      if (this.builds) {
        for (const e of state.enemies) delete e.burn
        delete state.student.forcedComeback
      }
      if (this.course) {
        if (state.advanced) {
          const { usedRelics, link, linkUsed } = state.advanced
          state.advanced = {
            usedRelics,
            ...(link ? { link } : {}),
            ...(linkUsed ? { linkUsed } : {}),
            payments: [],
            counters: [],
          }
        }
        for (const e of state.enemies) if (e.openingTurns) this.opening(e, 0)
        for (const uid of Object.keys(state.cards)) {
          if (state.festival) expireDiscount(state, uid)
          if (state.cards[uid].temporaryUpgrade) this.clearUpgrade(uid)
          if (state.cards[uid].held) this.hold(uid, false)
          if (state.cards[uid].processed) this.process(uid, 0)
        }
      }
      events.push({ type: 'BATTLE_ENDED', ...origin, target: 'student', phase })
    }
    if (this.builds)
      events.forEach((event, i) => {
        event.eventId = state.rev + '.' + i
      })
    return { ok: true, state, events }
  }
}

export function applyCommand(s: CombatState, c: Command): Result {
  const error = validate(s, c)
  if (error) return { ok: false, state: s, events: [], error }
  const resolution = new Resolution(s)
  if (c.kind === 'TRADE092') resolution.society092()
  else if (
    c.kind === 'PLAY' &&
    s.lesson09?.society092 &&
    (societyCard092(s.cards[c.uid].id) ||
      basic09(s.cards[c.uid].id) ||
      ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && physicalSelection093(s.cards[c.uid].id)))
  )
    resolution.society092(c)
  else if (c.kind === 'DISCARD' && s.lesson09?.pending?.plan092) resolution.society092(undefined, c.uids)
  else if (c.kind === 'PLAY') resolution.play(c)
  else if (c.kind === 'RELIC_USE') resolution.useGift(c)
  else if (c.kind === 'DISCARD' && s.lesson09?.pending) resolution.select09(c.uids)
  else if (c.kind === 'DISCARD' || c.kind === 'CHOOSE' || c.kind === 'PAINT') resolution.continue06(c)
  else if (c.kind === 'EXCHANGE') resolution.exchange(c.uid)
  else if (c.kind === 'HOLD') resolution.hold(c.uid)
  else resolution.endTurn()
  return resolution.result()
}

function replayFrom(s: CombatState, commands: readonly Command[]) {
  for (const c of commands) {
    const result = applyCommand(s, c)
    if (!result.ok) throw new Error(`명령 ${s.rev + 1} 재현 실패 · ${result.error}`)
    s = result.state
  }
  return s
}

export function replay(config: CombatState['config'], commands: readonly Command[]): CombatState {
  return replayFrom(createBattle(config), commands)
}

export function replayRunBattle(config: RunBattleConfig, commands: readonly Command[]): CombatState {
  return replayFrom(createRunBattle(config), commands)
}

// Whitelist public values explicitly. Never spread events or return a simulated
// CombatState: draw identities, reshuffle order and future RNG must stay hidden.
function strikes(events: readonly CombatEvent[], outgoing: boolean): Strike[] {
  const hits: Strike[] = []
  for (const e of events) {
    if (e.type !== 'DAMAGE' || (e.source === 'student') !== outgoing) continue
    hits.push({
      source: e.source,
      target: e.target,
      hit: e.hit,
      ...(e.move ? { move: e.move } : {}),
      ...(e.cause ? { cause: e.cause } : {}),
      ...(e.relicId ? { relicId: e.relicId } : {}),
      ...(e.cycle ? { cycle: e.cycle } : {}),
      ...(e.opening ? { opening: e.opening } : {}),
      ...(e.processed ? { processed: e.processed } : {}),
      ...(e.direct !== undefined
        ? { direct: e.direct, beforeOpening: e.beforeOpening, openingBonus: e.openingBonus }
        : {}),
      ...(e.mode ? { mode: e.mode } : {}),
      base: e.base,
      bonus: e.bonus,
      condition: e.condition,
      multiplier: e.multiplier,
      ...(e.reduced ? { reduced: e.reduced } : {}),
      raw: e.raw,
      disrupted: e.disrupted,
      dodged: e.dodged,
      blocked: e.blocked,
      damage: e.damage,
      overkill: e.overkill,
      hpBefore: e.hpBefore,
      hpAfter: e.hpAfter,
      blockBefore: e.blockBefore,
      blockAfter: e.blockAfter,
    })
  }
  return hits
}

/** Aiming projects one card only. Never run the enemy phase, return the
 * resulting piles, or leak reshuffled cards to the UI. */
export function projectPlay(s: CombatState, c: Command) {
  if (c.kind !== 'PLAY') return { ok: false, error: 'PHASE' } as const
  const result = applyCommand(s, c)
  if (!result.ok) return { ok: false, error: result.error } as const
  const spent = result.events.find(
    (e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'block' && e.target === 'student',
  )
  const blockSpent = spent?.type === 'RESOURCE_CHANGED' ? Number(spent.before) - Number(spent.after) : 0
  function used(resource: Resource) {
    let value = 0
    for (const event of result.ok ? result.events : [])
      if (event.type === 'RESOURCE_CHANGED' && event.resource === resource)
        value += Math.max(0, Number(event.before) - Number(event.after))
    return value
  }
  return {
    ok: true,
    hits: strikes(result.events, true),
    blockSpent,
    // Keep older rulesets' public projections unchanged.
    ...(isBuildRuleset(s.ruleset)
      ? {
          dodgeSpent: used('dodge'),
          partsSpent: used('parts'),
          heatSpent: used('heat'),
          momentumSpent: used('momentum'),
          machine: result.state.advanced?.machine,
        }
      : {}),
    ...(isCourseRuleset(s.ruleset) || isRegularEncounter(s.config.encounter)
      ? {
          enemies: result.state.enemies,
          student: result.state.student,
          heatDelta: result.state.student.heat - s.student.heat,
          handCount: result.state.hand.length,
          playedCount: result.state.played.length,
        }
      : {}),
  } as const
}

export function preview(s: CombatState, c: Command): PublicForecast {
  const result = applyCommand(s, c)
  if (!result.ok) return { ok: false, error: result.error }
  const { state, events } = result
  const projected = state.advanced?.exchange
    ? applyCommand(state, { kind: 'EXCHANGE', rev: state.rev }).state
    : state
  const after =
    c.kind !== 'END_TURN' && state.phase === 'PLAYER'
      ? applyCommand(projected, { kind: 'END_TURN', rev: projected.rev })
      : result
  const hits = strikes(events, true)
  const incoming = strikes(after.events, false)
  return {
    ok: true,
    cost: c.kind === 'PLAY' ? battleCard(s, c.uid, c.mode).cost : 0,
    hpCost: c.kind === 'PLAY' ? Math.max(0, s.student.hp - state.student.hp) : 0,
    student: state.student,
    enemies: state.enemies,
    hits,
    incoming,
    drawCount: events.filter((e) => e.type === 'DRAW').length,
    dealt: hits.reduce((total, hit) => total + hit.damage, 0),
    loss: incoming.reduce((total, hit) => total + hit.damage, 0),
    finalHp: after.state.student.hp,
  }
}
