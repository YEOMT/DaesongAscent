import type { CombatState } from '../../core'
import { isTermRun, type RunState } from '../../run/types'
import { room } from './integration/mint'

// Only the resolved encounter is public. Do not select a room from a future
// question node or from the list of enemies that happen to be alive.
export function locationFor(state?: CombatState, run?: RunState) {
  const combat = state ?? run?.battle
  const config = combat?.runConfig
  const source = run?.course === 'afterSchool' ? 'afterSchool' : run || config ? 'regular' : 'lab'
  const period = state?.review && run ? run.period : (config?.period ?? run?.period ?? 1)
  const term = run && isTermRun(run) ? run : undefined
  const node =
    term && ['RESULT', 'REWARD', 'EXAM_GIFT'].includes(term.phase)
      ? term.graph.flat().find((n) => n.id === term.currentNode)
      : undefined
  const encounter =
    combat?.config.encounter ??
    node?.encounter ??
    node?.questionBattle ??
    (period === 20 || period === 40 ? 'EXAM' : 'BOOK')
  const exam = encounter === 'EXAM' ? (config?.subject ?? term?.currentTeacher ?? run?.subject) : undefined
  const teacher = exam
    ? ({ PE: 'pe', EN: 'teacher', SC: 'science', TE: 'technology' } as const)[exam]
    : undefined
  return { ...room(source, period, encounter, teacher), period, source }
}
