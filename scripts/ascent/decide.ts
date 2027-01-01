import {
  applyCommand,
  canHold,
  plan,
  playOptions,
  validate,
  type CombatState,
  type Command,
} from '../../src/core'
import { choose } from '../simulate'

export type Group = 'G0' | 'G1' | 'G1a' | 'G1b' | 'G2-7' | 'G2-8' | 'G3' | 'G4' | 'G5'
export type Strategy = 'fixed' | 'greedy' | 'sequence'
export type Decision = {
  commands: Command[]
  safe: Command[]
  risky: Command[]
  low: number
  high: number
  complete: boolean
}

export function fixed(s: CombatState, group: Group): Command {
  const target = s.enemies.find((e) => e.hp > 0)!.instanceId
  const rev = s.rev
  let pick: Command = { kind: 'END_TURN', rev }
  let priority = 0
  for (const uid of s.hand) {
    const { id, upgrade } = s.cards[uid]
    const rank =
      id === 'BA01'
        ? 3 + Number(upgrade)
        : group === 'G0'
          ? 0
          : id === 'BA03'
            ? group === 'G1'
              ? 2
              : 5
            : id === 'BA02'
              ? 1
              : 0
    if (rank <= priority) continue
    const next: Command = { kind: 'PLAY', rev, uid, ...(id === 'BA02' ? {} : { target }) }
    if (!validate(s, next)) {
      priority = rank
      pick = next
    }
  }
  return pick
}

// Enumerate distinct visible decisions. Equal unmodified copies have the same
// effect this turn. The actual physical UID is retained for the replay.
function moves(s: CombatState, basic: boolean): Command[] {
  const options: Command[] = []
  const known = new Set<string>()
  for (const uid of s.hand) {
    const c = s.cards[uid]
    if (basic && !c.id.startsWith('BA')) continue
    const signature = [c.id, c.upgrade, c.processed, c.holdUsed, c.held].join('/')
    if (known.has(signature)) continue
    known.add(signature)
    for (const action of playOptions(s, uid)) if (!validate(s, action)) options.push(action)
    if (canHold(s, uid)) options.push({ kind: 'HOLD', rev: s.rev, uid })
  }
  return options
}

function chooseOne(s: CombatState) {
  const action = choose(s)
  if (action.kind === 'END_TURN') {
    const uid = s.hand.find((u) => canHold(s, u))
    if (uid) return { kind: 'HOLD' as const, rev: s.rev, uid }
  }
  return action
}

// Reuse a decision only for the same visible situation. Never key on the
// seed, draw order, or unknown identities. Remap hand slots to actual UIDs
// and revisions before submitting a cached plan to the normal validator.
type Entry<T> = { value: T; hand: string[]; rev: number }
function remember<T>(
  evaluate: (s: CombatState, basic: boolean) => T,
  translate: (t: T, remap: (c: Command) => Command) => T,
) {
  const cache = new Map<string, Entry<T>>()
  return (s: CombatState, basic = false) => {
    if (s.played.length || s.festival) return evaluate(s, basic)
    const key = JSON.stringify([
      basic,
      s.ruleset,
      s.confiscated?.length,
      s.enemies.map((e) => (e.marked ? s.hand.indexOf(e.marked) : -1)),
      s.config.deck,
      s.config.encounter,
      s.runConfig?.balance,
      s.turn,
      s.student,
      s.enemies,
      s.hand.map((uid) => s.cards[uid]),
      s.draw.length + s.discard.length,
    ])
    const hit = cache.get(key)
    if (hit) {
      const from = (uid: string) => s.hand[hit.hand.indexOf(uid)]
      return translate(hit.value, (c) => {
        const rev = c.rev - hit.rev + s.rev
        if (c.kind === 'END_TURN' || c.kind === 'TRADE092') return { kind: c.kind, rev }
        if (c.kind === 'RELIC_USE') return { ...c, rev, uids: c.uids.map(from) }
        if (c.kind === 'DISCARD') return { kind: c.kind, rev, uids: c.uids.map(from) }
        if (c.kind === 'EXCHANGE') return { kind: 'EXCHANGE', rev, ...(c.uid ? { uid: from(c.uid) } : {}) }
        if (c.kind === 'PAINT') return { ...c, rev }
        if (c.kind === 'HOLD' || c.kind === 'CHOOSE') return { kind: c.kind, rev, uid: from(c.uid) }
        return { ...c, rev, uid: from(c.uid), ...(c.targetUid ? { targetUid: from(c.targetUid) } : {}) }
      })
    }
    if (cache.size >= 18000) cache.clear()
    const value = evaluate(s, basic)
    cache.set(key, { value, rev: s.rev, hand: s.hand })
    return value
  }
}
export const chooseGreedy = remember<Command>(chooseOne, (action, map) => map(action))
export const chooseSequence = remember<Decision>(search, (d, map) => ({
  ...d,
  commands: d.commands.map(map),
  safe: d.safe.map(map),
  risky: d.risky.map(map),
}))

export function pressure(s: CombatState) {
  let amount = 0
  for (const enemy of s.enemies) if (enemy.hp) for (const hit of plan(s, enemy).hits) amount += hit
  return amount
}

// Use only public outcomes: enemy HP, current and next intent, payments,
// exposed hand and the number of newly drawn cards. Never rank by a draw UID
// or continue a plan past an unseen draw. Re-plan after exposing it in play.
export function search(start: CombatState, basic: boolean, budget = 32): Decision {
  const end: Command = { kind: 'END_TURN', rev: start.rev }
  const result: Decision = { commands: [end], safe: [], risky: [], low: Infinity, high: -1, complete: true }
  let best = -Infinity
  let trials = 0
  const enemyHp = (s: CombatState) => s.enemies.reduce((n, e) => n + (e.id === 'stand' ? 0 : e.hp), 0)
  const hp = enemyHp(start)
  type Branch = { state: CombatState; seq: Command[]; quality: number }
  let current: Branch[] = [{ state: start, seq: [], quality: 0 }]
  function evaluate(s: CombatState, seq: Command[], draws: number) {
    const last: Command = { kind: 'END_TURN', rev: s.rev }
    const finish = s.phase === 'PLAYER' ? applyCommand(s, last).state : s
    const loss = start.student.hp - finish.student.hp
    const dealt = hp - enemyHp(finish)
    const path = s.phase !== 'PLAYER' ? seq : [...seq, last]
    if (loss < result.low) {
      result.low = loss
      result.safe = path
    }
    if (loss > result.high) {
      result.high = loss
      result.risky = path
    }
    const won = finish.phase === 'WON'
    // A zero-cost draw can be evaluated again immediately. Preserve unspent
    // energy only for such branches. Need not spend the entire hand to stop.
    const future = finish.phase === 'PLAYER' ? pressure(finish) : 0
    const extra = draws ? 1.9 * draws + 2.9 * s.student.energy : 0
    const p = finish.student
    const score =
      (won ? 1000 : finish.phase === 'LOST' ? -1000 : 0) +
      dealt -
      1.04 * loss -
      0.52 * future +
      extra +
      Math.min(p.parts, 3) * 0.7 +
      (p.nextBlock ?? 0) * 0.5 +
      (p.chair?.stages ?? 0) * 3 +
      (s.student.primed ? 0.2 : 0) +
      start.hand.filter((uid) => s.cards[uid].held).length * 0.9
    if (score > best) {
      best = score
      result.commands = draws ? seq : path
    }
    return score
  }
  evaluate(start, [], 0)
  while (current.length) {
    const next: Branch[] = []
    for (const branch of current) {
      for (const action of moves(branch.state, basic)) {
        if (++trials > budget) {
          result.complete = false
          return result
        }
        const step = applyCommand(branch.state, action)
        if (!step.ok) throw new Error('합법 수 판정 불일치')
        let draws = 0
        for (const event of step.events) if (event.type === 'DRAW') draws++
        const seq = [...branch.seq, action]
        const quality = evaluate(step.state, seq, draws)
        if (draws) result.complete = false
        else if (step.state.phase === 'PLAYER') next.push({ state: step.state, seq, quality })
      }
    }
    // The common bound is 32 card/target/mode branches. If a hand has many
    // possible continuations, visit the strongest disclosed prefixes first.
    current = next.sort((a, b) => b.quality - a.quality)
  }
  return result
}
