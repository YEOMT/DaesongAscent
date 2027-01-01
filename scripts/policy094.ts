import { applyCommand, playOptions, validate, type Command, type CombatState } from '../src/core'
import { passed09 } from '../src/core/exam09'
const hp = (s: CombatState) => s.enemies.reduce((sum, e) => sum + e.hp, 0)
const finish = (s: CombatState): Command => ({ kind: 'END_TURN', rev: s.rev })
function pending(s: CombatState): Command | undefined {
  const p = s.lesson09?.pending
  if (!p) return
  const attempt = (uids: string[]): Command | undefined => {
    if (uids.length >= p.min && (uids.length || !p.candidates.length)) {
      const c = { kind: 'DISCARD' as const, rev: s.rev, uids }
      if (!validate(s, c)) return c
    }
    if (uids.length < p.max)
      for (const id of p.candidates) {
        if (uids.includes(id)) continue
        const legal = attempt([...uids, id])
        if (legal) return legal
      }
  }
  const chosen = attempt([])
  if (!chosen && p.min === 0) return { kind: 'DISCARD', rev: s.rev, uids: [] }
  if (!chosen) throw Error('no legal selection ' + JSON.stringify(p))
  return chosen
}
function play(s: CombatState, c: Command) {
  const invalid = validate(s, c)
  if (invalid) throw Error(JSON.stringify([invalid, c, s.lesson09?.pending]))
  const step = applyCommand(s, c)
  if (!step.ok) throw Error(JSON.stringify([step.error, c, s.lesson09?.pending]))
  return step.state
}
// Bounded search, one turn only. Stop at the first draw so unknown cards
// are not used to choose a preceding action. Keep the best legal prefix.
export function turn094(
  start: CombatState,
  limit: number,
  preferHistory = false,
  useTrade = false,
): Command[] {
  const choice = pending(start)
  if (choice) return [choice]
  const trade: Command = { kind: 'TRADE092', rev: start.rev }
  if (useTrade && start.student.energy && !validate(start, trade)) return [trade]
  let best = -Infinity,
    path: Command[] = [],
    left = limit
  const q = [{ s: start, seq: [] as Command[] }]
  for (const { s, seq } of q) {
    const seen = new Set<string>()
    const moves = playOptions(s).filter((c) => {
      const card = s.cards[c.uid]
      const key = [card.id, card.upgrade, card.processed, c.target, c.spend].join('/')
      if (seen.has(key) || validate(s, c)) return false
      seen.add(key)
      return true
    })
    for (const c of [finish(s), ...moves]) {
      if (left-- === 0) return path
      if (seq.length && c.kind === 'END_TURN') continue // scored at the parent
      let n = play(s, c)
      const next = [...seq, c]
      // A chained discard and a discount can also queue three separate KO20 targets.
      // Resolve every mandatory selection before evaluating the end of this turn.
      for (let p = pending(n); p; p = pending(n)) {
        if (next.length > 32) throw Error('choice cycle ' + JSON.stringify(n.lesson09?.pending))
        n = play(n, p)
        next.push(p)
      }
      const done = n.turn !== start.turn || n.phase !== 'PLAYER'
      const result = done ? n : play(n, finish(n))
      const draws = !done && n.hand.some((uid) => !start.hand.includes(uid))
      const qn = n.exam09,
        met = qn && passed09(qn)
      const score =
        (result.phase === 'WON' ? 1000 : result.phase === 'LOST' ? -1000 : 0) +
        hp(start) -
        hp(result) +
        1.25 * (result.student.hp - start.student.hp) +
        (met ? 12 : 0) +
        (result.exam09?.pending?.ok ? 20 : 0) +
        (draws ? 3 + 2 * n.student.energy : 0) +
        (n.student.parts + n.student.momentum + n.student.heat) * 0.6 +
        (preferHistory
          ? result.enemies.reduce((sum, e) => sum + Math.min(e.hp, 1.6 * (e.poison ?? 0)), 0)
          : 0) +
        next.length * 0.05
      if (score > best) {
        path = next
        best = score
      }
      if (!draws && !done && next.length < 9) q.push({ s: n, seq: next })
    }
  }
  return path
}
