import { room } from '../scripts/late094'
import { turn094 } from '../scripts/policy094'
import { advanceRun, createRun, start094 } from '../src/run/engine'
import { freshProfile } from '../src/run/device'
import { exportRun } from '../src/run/save'
import { applyStudy08, discover08 } from '../src/run/study08'
import { is094, type RunState } from '../src/run/types'
import { createRecord, exportJSON } from '../src/persistence'
import type { Snapshot } from '../src/run/backup'

export const activeRow = (s: RunState) => ({ raw: exportRun(s), runId: s.runId, rev: s.rev })
export function fixture(): Snapshot {
  const p = freshProfile()
  p.profileId = 'fixture'
  let study = applyStudy08({ ...p.study, lp: 25 }, { kind: 'BUY', id: 'SO.common' })
  study = applyStudy08(study, { kind: 'BUY', id: 'PE' })
  study = discover08(study, ['MA01', 'MA02', 'MA03', 'BA01', 'BA02', 'BA03'], true)
  const profile = {
    ...p,
    rev: 9,
    study: { ...applyStudy08(study, { kind: 'CLAIM', id: 'apricot' }), firstExam094: [2 as const] },
  }
  const one = room(room(start094(31, 'dm1', profile)))
  let two = room(room(start094(72, 'dm2', profile, 'regular', 2)))
  for (let i = 0; i < 50 && two.phase === 'BATTLE'; i++) {
    const command = turn094(two.battle!, 24)[0] ?? { kind: 'END_TURN' as const, rev: two.battle!.rev }
    const next = advanceRun(two, { kind: 'COMBAT', command })
    if (!next.ok || !is094(next.state)) throw Error('전투 실패')
    two = next.state
  }
  if (one.phase !== 'BATTLE' || two.phase !== 'REWARD') throw Error(one.phase + ' ' + two.phase)
  return {
    generation: '',
    profile,
    slots: { 1: activeRow(one), 2: activeRow(two) },
    receipts: [
      { key: [p.profileId, 2, 'once094:firstExam'], value: { runId: 'earlier' } },
      { key: [p.profileId, 'earlier', 'learning'], value: { points: 15 } },
    ],
    local: {
      legacyRun: exportRun(createRun(37, 'old', 'run-0.2-c.1')),
      legacyBattle: exportJSON(createRecord({ deck: 'SC', encounter: 'BOOK', seed: 555 })),
      prefs: JSON.stringify({ speed: 1, hero: 'girl', shake: false, masterMuted: true }),
      tutorial: 'skipped',
    },
  }
}
