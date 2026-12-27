import { start04, blankProfile, applyRun, exportRun, is04, type Run03 } from '../src/run'
import { settlement } from '../src/run/profile'
import { take03, walk03 } from './term-path'

// Reach the two-course deck with the real seed, combat and gift routes. This
// snapshot is shared by the production web run and the isolated offline file.
export function artCheckpoint() {
  let profile = blankProfile('art-checkpoint')
  const initial = start04(3, 'art041', profile)
  let s: Run03 = take03(initial, { kind: 'CHOOSE_SUBJECT', subject: 'TE' })
  s = take03(s, { kind: 'COMMIT_COURSE', id: 'TE11', tutorial: false })
  while (s.phase !== 'EXAM_GIFT') {
    s = walk03(s, (v) => ['REWARD', 'EXAM_GIFT', 'RESULT'].includes(v.phase))
    if (s.phase === 'RESULT') throw Error('시험 통과 실패')
    if (s.phase === 'REWARD')
      s = take03(s, { kind: 'REWARD', offerId: s.offer!.id, card: s.period === 1 ? 'TE14' : null })
  }
  s = take03(s, { kind: 'RELIC', id: s.relicOffer[0], visitId: s.visitId! })
  s = walk03(s, (v) => v.phase === 'REWARD' || v.phase === 'RESULT')
  if (s.phase !== 'REWARD' || s.enrolled.length !== 2) throw Error('두 번째 수강 실패')
  let previous = initial
  for (const command of s.commands) {
    const step = applyRun(previous, command)
    if (!step.ok || !is04(step.state)) throw Error('기록 판정 불일치')
    profile = settlement(profile, previous, step.state).profile
    previous = step.state
  }
  return {
    profile,
    active: { raw: exportRun(previous), runId: previous.runId, rev: previous.rev },
    milestones: previous.milestones,
    relic: s.relics[0],
  }
}
