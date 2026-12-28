import { contacts073 } from './contact073'
import type { Cut } from './timeline'

/** Track playback and storyboard time separately. A contact, its HP change and
 * its sound are still sampled from the same event, even across speed changes.
 * Only stretch the attack itself. Later deaths, transfers and procs keep
 * their authored lengths, and simultaneous receivers share one beat. */
export function attackPace(cuts: readonly Cut[], duration: number) {
  const points = [{ time: 0, frame: 0 }]
  function append(frame: number, minimum = 0) {
    const prev = points[points.length - 1]
    if (frame <= prev.frame) return
    points.push({ time: prev.time + Math.max(frame - prev.frame, minimum), frame })
  }
  for (const c of cuts) {
    const player = c.action.type === 'CARD_PLAYED'
    if (!player && c.action.type !== 'ENEMY_ACTED') continue
    if (c.action.type === 'ENEMY_ACTED' && c.action.cancelled) continue
    if (!c.hits.some((h) => h.raw > h.disrupted)) continue
    // Respect custom timings such as the milk carton's two kicks.
    if (!player && (c.impact !== 105 || c.firstHit !== 1)) continue
    const contacts = contacts073(c, player ? 'student' : '')
    const style = contacts[0].style
    const approach = !player
      ? 190
      : c.heavy
        ? 340
        : style === 'melee'
          ? 250
          : style === 'arc'
            ? 320
            : style === 'area'
              ? 300
              : 280
    append(c.start)
    // Stretch only the movement between beats. A uniform stretch would
    // turn a 12 ms combo stop into 21 ms and lengthen the shorter flashes.
    let settle = 0
    for (const [i, group] of contacts.entries()) {
      const beats = i ? (group.at - contacts[i - 1].at) / c.spacing : 0
      append(group.at, i ? beats * (player ? 155 : 130) - settle : approach)
      settle = Math.max(group.hold, ...group.targets.map((t) => t.inkMs))
      append(Math.min(c.end, group.at + settle))
    }
    // The standard cut gives only 135 ms after contact. Lengthen the return
    // without delaying the next cut or changing the total playback budget.
    if (c.impact === 105) {
      const final = contacts.at(-1)!.at
      append(Math.min(c.end, final + 135), (player ? 250 : 210) - settle)
    }
  }
  append(duration)
  const length = points[points.length - 1].time
  return {
    duration: length,
    frameAt(time: number) {
      if (time <= 0) return 0
      for (let i = 1; i < points.length; i++) {
        const next = points[i]
        if (time > next.time) continue
        const prev = points[i - 1]
        return prev.frame + ((time - prev.time) * (next.frame - prev.frame)) / (next.time - prev.time)
      }
      return duration
    },
  }
}
