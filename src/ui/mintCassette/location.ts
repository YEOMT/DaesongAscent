import {
  runRuleset08,
  runRuleset09,
  runRuleset071,
  runRuleset07,
  runRuleset05,
  runRuleset06,
  type CombatState,
} from '../../core'
import { is07, is06, isPageRun, isTermRun, type RunState } from '../../run/types'
import visual from '../../data07/visual07.json'
import { room, type ActorID } from './integration/mint'

// Only the resolved encounter is public. Do not select a room from a future
// question node or from the list of enemies that happen to be alive.
export function locationFor(state?: CombatState, run?: RunState) {
  const combat = state ?? run?.battle
  const config = combat?.runConfig
  const modern = run && isPageRun(run) ? run : undefined
  const source =
    (run && is07(run)) ||
    combat?.ruleset === runRuleset07 ||
    combat?.ruleset === runRuleset071 ||
    combat?.ruleset === runRuleset08 ||
    combat?.ruleset === runRuleset09 ||
    combat?.ruleset === 'run-0.9.1' ||
    combat?.ruleset === 'run-0.9.2' ||
    combat?.ruleset === 'run-0.9.3' ||
    combat?.ruleset === 'run-0.9.4'
      ? 'graduation'
      : (run && is06(run)) || combat?.ruleset === runRuleset06
        ? 'festival'
        : modern || combat?.ruleset === runRuleset05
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
    (period === 20 || period === 40 || period === 60 || period === 80 ? 'EXAM' : 'BOOK')
  const exam =
    encounter === 'EXAM'
      ? (config?.subject ?? modern?.currentTeacher ?? term?.currentTeacher ?? run?.subject)
      : undefined
  const teacher = exam ? (visual.codeToActor[exam] as ActorID) : undefined
  return { ...room(source, period, encounter, teacher), period, source }
}
