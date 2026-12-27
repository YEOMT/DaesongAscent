import { it, expect } from 'vitest'
import { createRunBattle, runRuleset071, applyCommand, type CombatState } from '../src/core'
import { storyboard } from '../src/presentation/timeline'
import { motion07, hit07 } from '../src/presentation/dawn'
function battle() {
  return createRunBattle({
    ruleset: runRuleset071,
    subject: 'EN',
    encounter: 'MILK071',
    period: 88,
    seed: 3,
    hp: 80,
    relics: ['R54'],
    deck: Array.from({ length: 5 }, (_, i) => ({ uid: 'c' + i, id: 'BA01', upgrade: 0 as const })),
  })
}
function turn(before: CombatState) {
  const step = applyCommand(before, { kind: 'END_TURN', rev: before.rev })
  if (!step.ok) throw Error(step.error)
  return { s: step.state, film: storyboard(before, step.events, step.state) }
}
it('방어를 초과한 피해 7 감소는 체력과 별도로 한 번만 보인다', () => {
  const s = battle()
  s.student.block = 4
  const first = turn(s)
  expect(first.s.student.hp).toBe(80)
  expect(first.film.cuts[0].hits[0]).toMatchObject({ blocked: 4, reduced: 7, damage: 0 })
  expect(first.film.activations.filter((a) => a.id === 'R54')).toEqual([
    { id: 'R54', at: 195, icon: true, target: 'student' },
  ])
  expect(first.film.cues.some((c) => c.key === 'hit.hp' || c.key === 'guard.partial')).toBe(false)
  const third = turn(turn(first.s).s)
  const cut = third.film.cuts.find((c) => c.id === 'milkKick')!
  expect(cut).toMatchObject({ impact: 195, anticipation: 110, spacing: 145 })
  expect(cut.end - cut.start).toBe(410)
  expect(third.film.cues.filter((c) => c.key === 'hit.hp').map((c) => c.at - cut.start)).toEqual([195, 340])
  expect(third.film.activations.some((a) => a.id === 'R54')).toBe(false)
})
it('김우유는 피격에서 착지한 뒤 서랍으로 퇴장하고 모션 감소 설정에서는 제자리를 지킨다', () => {
  const timing = motion07('milk071')!
  expect(hit07('milk071', timing, 90, true, false).pose).toBe('hurt')
  expect(hit07('milk071', timing, 140, true, false)).toMatchObject({ pose: 'idle', sx: 1 })
  expect(hit07('milk071', timing, 140 + 370, true, false).opacity).toBe(0)
  expect(hit07('milk071', timing, 280, true, true)).toMatchObject({ x: 0, y: 0, sx: 1, sy: 1, rotate: 0 })
})
