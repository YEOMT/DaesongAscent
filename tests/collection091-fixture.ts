import { blankProfile, start09, start091, exportRun, type Run09 } from '../src/run'
import learning from '../src/data08/learning.json'
import pool from '../src/data08/pool.json'
import { activeRelics091 } from '../src/content/relics091'
import { applyStudy08, blankStudy08, discover08 } from '../src/run/study08'

export function museum091() {
  const legacy = discover08(
    { ...blankStudy08(), lp: 43, owned: learning.nodes.map((n) => n.id) },
    [...Object.keys(pool.cards), ...Object.keys(pool.relics)],
    true,
  )
  const study = applyStudy08(legacy, { kind: 'CLAIM', id: 'gold' })
  const profile = { ...blankProfile('museum'), study }
  const active = (s: Run09) => ({ runId: s.runId, rev: s.rev, raw: exportRun(s) })
  const old = [active(start09(100, 'one', profile)), active(start09(200, 'two', profile))]
  const current = discover08(
    applyStudy08(applyStudy08(study, { kind: 'BUY', id: 'gp3' }), { kind: 'BUY', id: 'gp4' }),
    activeRelics091,
    true,
  )
  const updated = { ...profile, study: current }
  return { profile, old, updated, second: active(start091(200, 'newTwo', updated, 'regular', 2)) }
}
