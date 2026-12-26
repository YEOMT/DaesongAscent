import { playOptions, validate, cards, choices, type CombatState, type Command } from '../core'

export type Tap = { uid: string; rev: number; type: string; at: number; x: number; y: number }
// Tap history is scoped to the mounted battle session.
export function paired(a: Tap | undefined, b: Tap) {
  if (!a || a.uid !== b.uid || a.type !== b.type || a.rev !== b.rev) return false
  const mouse = a.type === 'mouse'
  return (
    b.at >= a.at &&
    b.at - a.at <= (mouse ? 300 : 320) &&
    Math.hypot(b.x - a.x, b.y - a.y) <= (mouse ? 12 : 24)
  )
}
export type Aim = { uid: string; spend?: number; mode?: 'paid' | 'free'; confirmed?: string; over?: string }
export const idle: Aim = { uid: '' }
export function handTargets(s: CombatState, uid: string) {
  if (!uid || !['TE05', 'TE07'].includes(s.cards[uid].id)) return []
  return playOptions(s, uid)
    .filter((c) => c.targetUid && !validate(s, c))
    .map((c) => c.targetUid!)
}
export function candidates(s: CombatState, uid: string) {
  if (!uid) return []
  const t = cards[s.cards[uid].id].target
  if (t === 'student-or-card' || t === 'card')
    return [...(t === 'student-or-card' ? ['student'] : []), ...handTargets(s, uid)]
  return [
    ...(t === 'self' || t === 'student-or-one' ? ['student'] : []),
    ...(t === 'self' ? [] : s.enemies.filter((x) => x.hp).map((x) => x.instanceId)),
  ]
}
// 'auto' belongs to a quick activation. 'floor' is only dispatched for drops.
export function resolveGesture(s: CombatState, a: Aim, where: string): { aim: Aim; command?: Command } {
  if (!s.hand.includes(a.uid)) return { aim: idle }
  const { uid } = a
  const t = cards[s.cards[uid].id].target
  const live = candidates(s, uid)
  const multiple = where === 'auto' && live.length > 1 && t !== 'all'
  if (multiple) return { aim: a }
  const dest =
    where === 'auto' ||
    (where === 'floor' && t === 'self') ||
    (t === 'all' && ['student', 'floor'].includes(where))
      ? live[0]
      : where
  if (!dest || !live.includes(dest)) return { aim: idle }
  const opts = choices(s, uid)
  if (opts.length > 1 && a.spend === undefined) return { aim: { ...a, confirmed: dest, over: undefined } }
  const command: Command = { kind: 'PLAY', uid, rev: s.rev }
  if (t === 'student-or-card') command.mode = dest === 'student' ? 'store' : 'process'
  if ((t === 'student-or-card' || t === 'card') && dest !== 'student') command.targetUid = dest
  if (s.cards[uid].id === 'SC05') {
    if (!a.mode && s.student.hp > 2) return { aim: { ...a, confirmed: dest, over: undefined } }
    command.mode = a.mode ?? 'free'
  }
  if (t === 'one' || (t === 'student-or-one' && dest !== 'student')) command.target = dest
  if (t === 'student-or-one') command.mode = dest === 'student' ? 'keep' : 'convert'
  if (opts.length) command.spend = opts.length === 1 ? opts[0] : a.spend
  return { aim: a, command }
}
