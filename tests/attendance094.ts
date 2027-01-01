import { start094, advanceRun, exportRun, blankProfile, is094 } from '../src/run'
import { blankStudy092 } from '../src/run/study08'
import { steps094 } from '../src/run/unlock08'
import { room } from '../scripts/late094'
import routes from './fixtures/relicRecovery094.json'

// Exercise the last map command with the real transaction writer in the browser.
export function attendance094(repeat = false) {
  const { seed, runId, fights } = routes.find((r) => r.id === (repeat ? 'B27' : 'B26'))!
  const profile = {
    ...blankProfile('attendance'),
    study: {
      ...blankStudy092(),
      ...(repeat ? { firstExam094: [1 as const] } : {}),
      owned: steps094.map((n) => n.id),
    },
  }
  let run = start094(seed, runId, profile)
  while (run.phase !== 'MAP' || run.floor !== 19) {
    if (run.floor > 19 || run.phase === 'RESULT') throw Error('시험 직전 경로 오류')
    if (run.phase !== 'BATTLE') {
      run = room(run)
      continue
    }
    const line = (fights as Record<string, string>)[run.floor]
    for (const card of line.split(' ')) {
      const [uid, target] = card.split('@')
      const rev = run.battle!.rev
      const next = advanceRun(run, {
        kind: 'COMBAT',
        command:
          card === '|'
            ? { kind: 'END_TURN', rev }
            : { kind: 'PLAY', uid, rev, ...(target ? { target } : {}) },
      })
      if (!next.ok || !is094(next.state)) throw Error('명령 오류 ' + card)
      run = next.state
    }
  }
  return { profile, active: { raw: exportRun(run), runId, rev: run.rev } }
}
