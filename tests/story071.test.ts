import { expect, it } from 'vitest'
import {
  advanceRun,
  applyRun,
  exportRun,
  replayRun,
  is071,
  snapshot07,
  start071,
  type Run071,
} from '../src/run'
import { settlement, validateProfile } from '../src/run/profile'
import { strictRarity } from '../src/run/reward06'
import { milkRoute } from './story071'
import { profile07 } from './route07'

function restore(s: Run071) {
  const saved = exportRun(s)
  const next = replayRun(saved)
  if (!is071(next)) throw Error('판본 불일치')
  expect(exportRun(next)).toBe(saved)
  return next
}
const counters = (s: Run071) => [s.rareDrought, s.legendaryMiss]
it('실제 2·45·95층 이야기, 재개, 졸업 구간의 보정과 김우유 승리 지급을 같은 명령으로 복원한다', () => {
  let p = profile07()
  let previous: Run071 | undefined
  const checkpoints = new Map<string, Run071>()
  milkRoute((s) => {
    if (previous) p = settlement(p, previous, s).profile
    previous = s
    if (s.phase === 'SCHOOL' && s.room?.eventId?.startsWith('E8'))
      checkpoints.set(s.room.eventId + s.room.step, s)
    if (
      (s.phase === 'EXAM_GIFT' && s.floor === 80) ||
      s.phase === 'MAJOR' ||
      (s.floor === 81 && s.phase === 'REWARD')
    )
      checkpoints.set(s.phase, s)
    if (s.floor === 95 && s.phase === 'BATTLE') checkpoints.set('fight', s)
    if (s.floor === 96 && !checkpoints.has('next')) checkpoints.set('next', s)
  })
  const read = (key: string) => {
    const s = checkpoints.get(key)
    if (!s) throw Error('누락 ' + key)
    return s
  }
  expect(read('E81receipt').thread?.next).toBe('E82')
  expect(restore(read('E82receipt')).thread).toMatchObject({ next: 'E83', flags: ['named'] })
  expect(counters(read('EXAM_GIFT'))).toEqual(counters(read('MAJOR')))
  expect(counters(read('MAJOR'))[1]).toBeGreaterThan(0)
  const first = restore(read('REWARD'))
  expect(first.offer?.tiers).toEqual(first.offer?.cards.map(strictRarity))
  expect(first.primaryCursor).toBe(1)
  const decision = read('E83choose')
  const reach = advanceRun(decision, { kind: 'SCHOOL', visitId: decision.visitId, action: 'A' })
  if (!reach.ok || !is071(reach.state)) throw Error('손 내밀기')
  expect(reach.state.relics.filter((id) => id === 'R49')).toHaveLength(1)
  expect(reach.state.pendingEffects.hand ?? 0).toBe(0)
  expect(reach.state.thread).toBeNull()
  const battle = read('fight')
  expect(battle.battle?.runConfig?.sourceEvent).toBe('E83')
  expect(battle.resolvedUnknown).toBe('battle')
  expect(battle.lastUnknown).toBe('battle')
  expect(battle.relics).not.toContain('R49')
  const prize = restore(read('E83award'))
  expect(prize.room?.stock.map(strictRarity)).toEqual(['희귀', '희귀'])
  expect(prize.relics.filter((id) => id === 'R49')).toHaveLength(1)
  expect(prize.eventHistory.filter((x) => x.id === 'E83')).toHaveLength(1)
  expect(applyRun(prize, prize.commands.at(-1)!).ok).toBe(false)
  expect(prize.won).toBe(decision.won)
  expect(counters(prize)).toEqual(counters(decision))
  expect(prize.primaryCursor).toBe(decision.primaryCursor)
  expect(prize.milestones).toEqual(decision.milestones)
  expect(read('E83receipt').deck).toEqual(prize.deck)
  expect(read('next').resolvedPath.at(-1)).toBe('battle')
  expect(read('next').path.length).toBe(96)
  validateProfile(p)
  expect(p.gallerySeen.filter((id) => id === 'R49')).toHaveLength(1)
  expect(snapshot07(p.xp).relics).not.toContain('R49')
  expect(start071(42, 'next', p).relics).not.toContain('R49')
}, 30000)
