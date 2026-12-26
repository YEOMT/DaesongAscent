// Preserve the A.1 baseline. Re-run the same starter-deck policy for each route. Keep reward RNG and seeds paired.
import { isDeepStrictEqual } from 'node:util'
import { advanceRun, createRun, exportRun, replayRun, rulesA } from '../src/run'
import { policyAction } from './simulate-run'

function sample(seed: number, route: 'CAMPUS' | 'STREET') {
  const start = advanceRun(createRun(seed, 'after-school', rulesA), {
    kind: 'ENROLL',
    tutorial: false,
    course: 'afterSchool',
  })
  if (!start.ok) throw new Error(start.error)
  let state = start.state
  let foe: string | undefined,
    damage = 0
  while (state.phase !== 'RESULT') {
    if (state.rev > 500) throw new Error(`Command limit reached at ${seed} / ${route}`)
    const next = advanceRun(state, policyAction(state, route, null, 'greedy'))
    if (!next.ok) throw new Error(next.error)
    if (state.period === 7 && state.phase === 'BATTLE') {
      foe = state.battle!.config.encounter
      damage += next.state.stats.damageTaken - state.stats.damageTaken
    }
    state = next.state
  }
  if (!isDeepStrictEqual(replayRun(exportRun(state)), state))
    throw new Error(`Replay mismatch at ${seed} / ${route}`)
  return { foe, damage, won: state.result!.won }
}

const routes = ['CAMPUS', 'STREET'] as const
for (const route of routes) {
  const runs = Array.from({ length: 100 }, (_, seed) => sample(seed, route))
  const foes = [...new Set(runs.map((r) => r.foe).filter(Boolean))]
  const mean = (rows: typeof runs) =>
    Number((rows.reduce((n, r) => n + r.damage, 0) / rows.length).toFixed(2))
  const encounters = foes.map((foe) => {
    const rows = runs.filter((r) => r.foe === foe)
    return { foe, samples: rows.length, averageDamage: mean(rows) }
  })
  console.log(
    JSON.stringify({ route, runs: runs.length, wins: runs.filter((r) => r.won).length, encounters }),
  )
}
