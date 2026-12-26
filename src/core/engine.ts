import { base, effectiveCard, enemies, primeFactor } from '../content'
import { validate } from './command'
import { countCard, countContact, prepareVisitors } from './visitors'
import { isVisitorMove } from '../content/visitors'
import { isRush, nextMove, plan, threatens } from './intent'
import { createBattle, createRunBattle, draw, move } from './setup'
import { powerOf, rawPower } from './power'
import type {
  Cause,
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
// Card instances and config stay immutable for the whole lifetime of a battle.
function fork(s: CombatState): CombatState {
  return {
    ...s,
    student: { ...s.student },
    enemies: s.enemies.map((e) => ({ ...e })),
    hand: [...s.hand],
    draw: [...s.draw],
    discard: [...s.discard],
    resolving: [...s.resolving],
    exhaust: [...s.exhaust],
    played: [...s.played],
  }
}

// A Resolution never escapes applyCommand. No delayed events can mutate a battle.
class Resolution {
  readonly s: CombatState
  readonly events: CombatEvent[] = []
  private origin: { source: string; cardId?: string; uid?: string; cause?: Cause; cycle?: number } = {
    source: 'student',
  }

  constructor(input: CombatState) {
    this.s = fork(input)
    this.s.rev++
  }

  private change<K extends Resource>(resource: K, after: Student[K]) {
    const before = this.s.student[resource]
    if (before === after) return
    this.s.student[resource] = after
    this.events.push({ type: 'RESOURCE_CHANGED', ...this.origin, target: 'student', resource, before, after })
  }

  private block(amount: number, direct = true, e?: Enemy) {
    const actor = e ?? this.s.student
    const before = actor.block
    actor.block += amount
    this.events.push({
      type: 'BLOCK_GAINED',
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
      move,
    }: {
      bonus?: number
      condition?: number
      multiplier?: number
      disrupted?: number
      move?: Move
    } = {},
  ) {
    const s = this.s
    const target = move ? 'student' : enemy.instanceId
    const actor = move ? s.student : enemy
    const raw = rawPower(power, bonus, condition, multiplier)
    const incoming = Math.max(0, raw - disrupted)
    const dodged = !!move && incoming > 0 && s.student.dodge > 0
    const hpBefore = actor.hp
    const blockBefore = actor.block
    if (dodged) {
      this.change('dodge', s.student.dodge - 1)
      this.events.push({ type: 'DODGED', ...this.origin, target, hit, move })
    }
    const blocked = dodged ? 0 : Math.min(incoming, blockBefore)
    actor.block -= blocked
    if (move && blocked) this.change('amplifiable', Math.max(0, s.student.amplifiable - blocked))
    const loss = dodged ? 0 : incoming - blocked
    const damage = Math.min(hpBefore, loss)
    actor.hp -= damage
    if (!move && !this.origin.cause && raw > 0) countContact(enemy, damage)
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
      raw,
      disrupted,
      blocked,
      dodged,
      damage,
      overkill: loss - damage,
      hpBefore,
      hpAfter: actor.hp,
      blockBefore,
      blockAfter: actor.block,
    })
    if (actor.hp === 0) {
      this.events.push({ type: 'ACTOR_DEFEATED', ...this.origin, target })
      if (move) s.phase = 'LOST'
      else {
        enemy.intent = null
        enemy.disrupted = false
        if (s.enemies.every((e) => !e.hp)) s.phase = 'WON'
      }
    }
    return { damage, blocked, dodged }
  }

  private spendBlock(amount: number) {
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

  private prepared(cause: 'reserve' | 'counter', uid: string, target: string, amount: number) {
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
  private automatic(e: Enemy, amount: number, cause: Cause, uid?: string) {
    const previous = this.origin
    const info = uid ? { uid, cardId: this.s.cards[uid].id } : { cycle: Math.ceil(this.s.turn / 3) }
    this.origin = { source: 'student', cause, ...info }
    this.events.push({ type: 'TRIGGERED', source: 'student', cause, ...info, target: e.instanceId })
    if (cause === 'reserve') this.spendBlock(amount)
    this.strike(e, 1, amount)
    if (this.s.phase !== 'WON') this.origin = previous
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

  play(c: Play) {
    const { s, events } = this
    const p = s.student
    const uid = c.uid
    const cardId = s.cards[uid].id
    const upgrade = s.cards[uid].upgrade
    const card = effectiveCard(cardId, upgrade, c.mode)
    const spent = c.spend ?? 0
    const target = c.target ?? (card.target === 'all' ? 'all' : 'student')
    this.origin = { source: 'student', uid, cardId }
    s.phase = 'RESOLVING'
    move(s, events, 'hand', 'resolving', s.hand.indexOf(uid))
    s.played.push(uid)
    events.push({
      type: 'CARD_PLAYED',
      uid,
      cardId,
      source: 'student',
      target,
      ...(c.mode ? { mode: c.mode } : {}),
      ...(upgrade !== undefined ? { upgrade } : {}),
      ...(c.spend !== undefined ? { spend: spent } : {}),
    })
    this.change('energy', p.energy - card.cost)
    const bookmark = countCard(s, uid, card.kind === 'ATTACK', card.cost)
    const multiplier = p.primed && card.kind === 'ATTACK' ? primeFactor : 1
    if (multiplier !== 1) this.change('primed', false)

    const selected = s.enemies.find((e) => e.instanceId === target)
    const guarded = cardId === 'EN05' && selected && threatens(s, selected)
    const attack = (amount: number, bonus = 0, condition = 1, count = 1) => {
      for (const e of s.enemies) {
        if (selected !== e && target !== 'all') continue
        for (let i = 1; i <= count && e.hp > 0; i++) {
          this.strike(e, i, amount, { bonus, condition, multiplier })
        }
      }
    }
    for (const tuple of card.ops) {
      if (s.phase !== 'RESOLVING') break
      const [op, a] = tuple
      const power = powerOf(tuple, p, spent)
      switch (op) {
        case 'hit':
        case 'spike':
        case 'launch':
        case 'eruption':
        case 'release':
        case 'convert':
        case 'land':
          if (op === 'launch') this.change('parts', p.parts - spent)
          if (op === 'eruption') this.change('heat', 0)
          if (op === 'release') this.spendBlock(p.block)
          if (op === 'convert') this.spendBlock(a)
          if (op === 'land') this.change('momentum', 0)
          attack(power.base, power.bonus, power.condition, power.count)
          break
        case 'block':
          this.block(a)
          break
        case 'draw':
          draw(s, events, a)
          break
        case 'parts':
          this.change('parts', Math.min(4, p.parts + a))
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
          this.block(p.amplifiable, false)
          this.change('amplifiable', 0)
          break
        case 'guardIfAttack':
          if (guarded) this.block(a)
          break
        case 'counter':
          p.counter = { uid, amount: a }
          this.prepared('counter', uid, 'student', a)
          break
        case 'reserve':
          p.reserve = { uid, target, cap: a }
          this.prepared('reserve', uid, target, a)
          break
        case 'pay':
          this.change('hp', p.hp - a)
          this.change('heat', Math.min(3, p.heat + 1))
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
    if (s.phase === 'RESOLVING' && bookmark) draw(s, events, 1)
    if (s.phase === 'RESOLVING' && card.kind === 'ATTACK' && selected?.intent === 'return' && selected.note) {
      const amount = selected.note
      this.note(selected, 0)
      this.automatic(selected, amount, 'return')
    }
    if (s.phase === 'RESOLVING') {
      if (card.kind === 'ATTACK' && !card.ops.some(([op]) => op === 'land')) {
        this.change('momentum', Math.min(3, p.momentum + 1))
      }
      s.phase = 'PLAYER'
    }
    move(s, events, 'resolving', s.cards[uid].exhaust ? 'exhaust' : 'discard')
  }

  endTurn() {
    const { s, events } = this
    // Read hand size and armour while the public intent is still on screen.
    const announced = s.enemies.map((e) => (isVisitorMove(e.intent) ? plan(s, e) : undefined))
    s.phase = 'ENEMY'
    while (s.hand.length) move(s, events, 'hand', 'discard')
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
    for (const [slot, e] of s.enemies.entries()) {
      if (!e.hp || !e.intent) continue
      this.origin = { source: e.instanceId }
      const action = announced[slot] ?? plan(s, e)
      events.push({
        type: 'ENEMY_ACTED',
        ...this.origin,
        target: action.hits.length ? 'student' : e.instanceId,
        move: e.intent,
        cancelled: action.cancelled,
      })
      if (action.cancelled) continue
      if (action.block) this.block(action.block, false, e)
      for (const [i, power] of action.base.entries()) {
        const { damage, blocked, dodged } = this.strike(e, i + 1, power, {
          disrupted: power - action.hits[i],
          move: e.intent,
        })
        if (!s.student.hp) return
        if (e.intent === 'example') this.note(e, blocked)
        if (e.intent === 'writing' && e.note) this.note(e, 0)
        if (e.intent === 'splash' || isRush(e.intent)) e.fallen = damage === 0
        const counter = s.student.counter
        if (counter && action.hits[i] > 0) {
          delete s.student.counter
          this.prepared('counter', counter.uid, 'student', 0)
          if (!dodged && !damage && blocked > 0) this.automatic(e, counter.amount, 'counter', counter.uid)
          if (s.phase !== 'ENEMY') return
          if (!e.hp) break
        }
      }
    }
    if (s.student.counter) {
      this.prepared('counter', s.student.counter.uid, 'student', 0)
      delete s.student.counter
    }
    this.releaseReserve()
    if (s.phase !== 'ENEMY') return
    // Advance left to right. A listening speaker sees next turn's scooter.
    for (const e of s.enemies) {
      if (!e.hp) continue
      this.origin = { source: e.instanceId }
      const next = nextMove(s, e)
      e.index = (e.index + 1) % enemies[e.id].loop.length
      e.fallen = next === 'fall' || (next === 'slide' && e.fallen)
      this.intent(e, next)
    }
    this.origin = { source: 'student' }
    this.change('block', 0)
    this.change('amplifiable', 0)
    this.change('dodge', 0)
    this.change('momentum', 0)
    this.change('primed', false)
    this.change('runDrawUsed', false)
    const overheat = s.student.heat === 3
    if (overheat) this.change('heat', 0)
    this.change('energy', base.energy - (overheat ? 1 : 0))
    s.played = []
    s.turn++
    events.push({
      type: 'TURN_CHANGED',
      source: 'student',
      target: 'student',
      before: s.turn - 1,
      after: s.turn,
    })
    draw(s, events, base.draw)
    s.phase = 'PLAYER'
    prepareVisitors(s)
  }

  result(): Result {
    const { s: state, events, origin } = this
    const phase = state.phase
    if (phase === 'LOST' || phase === 'WON') {
      events.push({ type: 'BATTLE_ENDED', ...origin, target: 'student', phase })
    }
    return { ok: true, state, events }
  }
}

export function applyCommand(s: CombatState, c: Command): Result {
  const error = validate(s, c)
  if (error) return { ok: false, state: s, events: [], error }
  const resolution = new Resolution(s)
  if (c.kind === 'PLAY') resolution.play(c)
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
      ...(e.cycle ? { cycle: e.cycle } : {}),
      base: e.base,
      bonus: e.bonus,
      condition: e.condition,
      multiplier: e.multiplier,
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
  return { ok: true, hits: strikes(result.events, true), blockSpent } as const
}

export function preview(s: CombatState, c: Command): PublicForecast {
  const result = applyCommand(s, c)
  if (!result.ok) return { ok: false, error: result.error }
  const { state, events } = result
  const after =
    c.kind === 'PLAY' && state.phase === 'PLAYER'
      ? applyCommand(state, { kind: 'END_TURN', rev: state.rev })
      : result
  const hits = strikes(events, true)
  const incoming = strikes(after.events, false)
  return {
    ok: true,
    cost: c.kind === 'PLAY' ? s.student.energy - state.student.energy : 0,
    hpCost: c.kind === 'PLAY' ? s.student.hp - state.student.hp : 0,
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
