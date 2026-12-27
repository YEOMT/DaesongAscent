import { runRuleset05, type CombatState } from '../../core'
import { is05, isTermRun, type RunState } from '../../run/types'
import { room } from './integration/mint'

// Only the resolved encounter is public. Do not select a room from a future
// question node or from the list of enemies that happen to be alive.
export function locationFor(state?: CombatState, run?: RunState) {
  const combat = state ?? run?.battle
  const config = combat?.runConfig
  const modern = run && is05(run) ? run : undefined
  const source =
    modern || combat?.ruleset === runRuleset05
      ? 'ascent'
      : run?.course === 'afterSchool'
        ? 'afterSchool'
        : run || config
          ? 'regular'
          : 'lab'
  const period = state?.review && run ? run.period : (config?.period ?? run?.period ?? 1)
  const term = run && isTermRun(run) ? run : undefined
  const node =
    term && ['RESULT', 'REWARD', 'EXAM_GIFT'].includes(term.phase)
      ? term.graph.flat().find((n) => n.id === term.currentNode)
      : undefined
  const encounter =
    combat?.config.encounter ??
    modern?.encounter ??
    node?.encounter ??
    node?.questionBattle ??
    (period === 20 || period === 40 || period === 60 ? 'EXAM' : 'BOOK')
  const exam =
    encounter === 'EXAM'
      ? (config?.subject ?? modern?.currentTeacher ?? term?.currentTeacher ?? run?.subject)
      : undefined
  const teacher = exam
    ? ({ PE: 'pe', EN: 'teacher', SC: 'science', TE: 'technology', MU: 'music', KO: 'korean' } as const)[exam]
    : undefined
  return { ...room(source, period, encounter, teacher), period, source }
}
