import actors from '../ui/mintCassette/mint/actors.json'

// Sample only the existing cut time, already held across a multi-hit burst by scene.ts.
// The 3 extra frames change the drawing. They never create new contacts, timers or sounds.
// Students have their own prop and stance controller.
const fullPoses = new Set(
  Object.entries(actors)
    .filter(
      ([key, { frames }]) =>
        key !== 'boy' &&
        key !== 'girl' &&
        ['idle', 'windup', 'attack', 'follow', 'guard', 'hurt'].every((pose) => Object.hasOwn(frames, pose)),
    )
    .map(([key]) => key),
)
export function hasTeacherPoses(id: string) {
  return fullPoses.has(id)
}
export function teacherPose072(
  ms: number,
  impact: number,
  end: number,
  reduced: boolean,
  timing?:
    | { contactMs: number; windupEndMs: number; recoverMs: number }
    | { contactMs: number; anticipationMs: number; returnMs: number },
): 'idle' | 'windup' | 'attack' | 'follow' {
  const home = timing?.contactMs === impact ? timing : undefined
  const heavy = impact === 190
  const release = home
    ? 'windupEndMs' in home
      ? home.windupEndMs
      : home.anticipationMs
    : Math.max(0, impact - (heavy ? 100 : 50))
  const stop = Math.min(
    end,
    home ? ('recoverMs' in home ? home.recoverMs : home.returnMs) : heavy ? 520 : 240,
  )
  if (ms <= 0 || ms >= stop) return 'idle'
  if (reduced) return ms >= impact && ms < impact + 70 ? 'attack' : 'idle'
  if (ms < release) return 'windup'
  // paint.trail lasts through contact + 85 ms. Finish the reaction before lowering the arm.
  if (ms < impact + 85) return 'attack'
  if (ms < stop - (stop - impact >= 200 ? 54 : 12)) return 'follow'
  return 'idle'
}
