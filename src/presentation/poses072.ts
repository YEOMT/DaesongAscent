// Sample only the existing cut time, already held across a multi-hit burst by scene.ts.
// The 3 extra frames change the drawing. They never create new contacts, timers or sounds.
export function hasTeacherPoses(id: string) {
  return (
    id === 'ethics' ||
    id === 'science' ||
    id === 'social' ||
    id === 'vice' ||
    id === 'teacher' ||
    id === 'homeEc' ||
    id === 'pe' ||
    id === 'history' ||
    id === 'principal' ||
    id === 'technology'
  )
}
export function teacherPose072(
  ms: number,
  impact: number,
  end: number,
  reduced: boolean,
  timing?: { contactMs: number; windupEndMs: number; recoverMs: number },
): 'idle' | 'windup' | 'attack' | 'follow' {
  const home = timing && impact === timing.contactMs ? timing : undefined
  const heavy = impact === 190
  const release = home?.windupEndMs ?? Math.max(0, impact - (heavy ? 100 : 50))
  const stop = Math.min(end, home?.recoverMs ?? (heavy ? 520 : 240))
  if (ms <= 0 || ms >= stop) return 'idle'
  if (reduced) return ms >= impact && ms < impact + 70 ? 'attack' : 'idle'
  if (ms < release) return 'windup'
  // paint.trail lasts through contact + 85 ms. Finish the reaction before lowering the arm.
  if (ms < impact + 85) return 'attack'
  if (ms < stop - (stop - impact >= 200 ? 54 : 12)) return 'follow'
  return 'idle'
}
