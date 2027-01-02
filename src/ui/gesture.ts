import {
  playOptions,
  validate,
  battleCard,
  choices,
  advancedChoices,
  type Mode,
  type CombatState,
  type Command,
} from '../core'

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
// Scrubbing may still turn into a drag when the finger leaves the tray.
export function handMotion(type: string, dx: number, dy: number) {
  if (Math.hypot(dx, dy) < 10) return 'tap'
  return type === 'touch' && Math.abs(dx) > Math.abs(dy) ? 'scrub' : 'play'
}

export function toggleDiscard(chosen: string[], uid: string, limit: number) {
  if (chosen.includes(uid)) return chosen.filter((id) => id !== uid)
  return chosen.length < limit ? [...chosen, uid] : chosen
}

export type Aim = {
  uid: string
  spend?: number
  mode?: Mode
  waive?: boolean
  confirmed?: string
  over?: string
}
export const idle: Aim = { uid: '' }

export function previewAim(s: CombatState, aim: Aim, chosen?: string): Aim {
  if (!s.hand.includes(aim.uid)) return idle
  const pointed = aim.confirmed || aim.over
  if (pointed) {
    if (s.enemies.some((e) => e.instanceId === pointed && !e.hp)) return idle
    return aim
  }
  if (!chosen) return aim
  return battleCard(s, aim.uid).target === 'one' && candidates(s, aim.uid, aim.mode).includes(chosen)
    ? { ...aim, over: chosen }
    : aim
}

export function handTargets(s: CombatState, uid: string) {
  if (!uid || !['card', 'student-or-card'].includes(battleCard(s, uid).target)) return []
  return playOptions(s, uid)
    .filter((c) => c.targetUid && !validate(s, c))
    .map((c) => c.targetUid!)
}
export function branchChoices(s: CombatState, a: Aim) {
  if (!a.uid || !s.advanced || (s.cards[a.uid].id === 'SC05' && !s.advanced.valve)) return []
  const target = a.confirmed || a.over
  return advancedChoices(
    s,
    a.uid,
    s.enemies.some((e) => e.instanceId === target) ? target : undefined,
  ).filter((c) => c.legal && (!a.mode || c.mode === a.mode) && (a.waive === undefined || c.waive === a.waive))
}
export function candidates(s: CombatState, uid: string, mode?: Mode) {
  if (!uid) return []
  if (s.cards[uid].id === 'EN_PE' || s.cards[uid].id === 'HI05')
    return playOptions(s, uid)
      .filter((c) => (!mode || c.mode === mode) && !validate(s, c))
      .map((c) => c.target ?? 'student')
  const t = battleCard(s, uid).target
  if (t === 'student-or-card' || t === 'card')
    return [...(t === 'student-or-card' ? ['student'] : []), ...handTargets(s, uid)]
  return [
    ...(t === 'self' || t === 'student-or-one' ? ['student'] : []),
    ...(t === 'self' ? [] : s.enemies.filter((x) => x.hp).map((x) => x.instanceId)),
  ]
}
// Only PC quick activation may infer a target. Empty drops always cancel.
export function resolveGesture(
  s: CombatState,
  a: Aim,
  where: string,
  chosen?: string,
): { aim: Aim; command?: Command } {
  if (!s.hand.includes(a.uid)) return { aim: idle }
  const { uid } = a
  const t = battleCard(s, uid).target
  const live = candidates(s, uid, a.mode)
  if (chosen && live.includes(chosen) && where === 'auto' && (t === 'one' || t === 'student-or-one'))
    where = chosen
  const multiple = where === 'auto' && live.length > 1 && t !== 'all'
  if (multiple) return { aim: a }
  const dest = where === 'auto' ? live[0] : where
  if (!dest || !live.includes(dest)) return { aim: idle }
  const branches = branchChoices(s, a)
  if (branches.length) {
    // Explicit student/enemy drops also settle Feint's mode. Other modes
    // remain independent of the target until the player chooses a chip.
    const valid = playOptions(s, uid).filter(
      (cmd) =>
        ((s.lesson09?.v094 && t === 'all') || (cmd.target ?? 'student') === dest) &&
        branches.some((b) => b.mode === cmd.mode && b.waive === cmd.waive) &&
        !validate(s, cmd),
    )
    if (valid.length === 1) return { aim: a, command: valid[0] }
    if (valid.length > 1) return { aim: { ...a, confirmed: dest, over: undefined } }
    return { aim: idle }
  }
  const opts = choices(s, uid)
  if (opts.length > 1 && a.spend === undefined) return { aim: { ...a, confirmed: dest, over: undefined } }
  const command: Command = { kind: 'PLAY', uid, rev: s.rev }
  if (t === 'student-or-card') command.mode = dest === 'student' ? 'store' : 'process'
  if ((t === 'student-or-card' || t === 'card') && dest !== 'student') command.targetUid = dest
  if (!s.lesson09 && s.cards[uid].id === 'SC05') {
    if (!a.mode && s.student.hp > 2) return { aim: { ...a, confirmed: dest, over: undefined } }
    command.mode = a.mode ?? 'free'
  }
  if (t === 'one' || (t === 'student-or-one' && dest !== 'student')) command.target = dest
  if (t === 'student-or-one') command.mode = dest === 'student' ? 'keep' : 'convert'
  if (opts.length) command.spend = opts.length === 1 ? opts[0] : a.spend
  return { aim: a, command }
}
