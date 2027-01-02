import { expect, test } from 'vitest'
import { applyCommand, createRunBattle, runRuleset094, type CombatState } from '../src/core'
import { contacts073, movesRoom, pulse073 } from '../src/presentation/contact073'
import { tier08 } from '../src/presentation/impactFeedback'
import { responseD } from '../src/presentation/motionD'
import { storyboard } from '../src/presentation/timeline'
import { readPrefs } from '../src/app/prefValues'
import { propMotion } from '../src/ui/mintCassette/props'

const opts = { speed: 2, shake: true, haptics: true, reduced: false }
function finish(s: CombatState) {
  const step = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
  if (!step.ok) throw Error(step.error)
  return step
}
function exam() {
  const start = createRunBattle({
    ruleset: runRuleset094,
    subject: 'AR',
    encounter: 'EXAM',
    seed: 7,
    hp: 80,
    period: 20,
    deck: ['AR01', 'BA01', 'BA03', 'AR04', 'AR11'].map((id, i) => ({ uid: 'd' + i, id, upgrade: 0 })),
  })
  const s = finish(finish(finish(start).state).state).state
  s.student.hp = 80
  s.student.block = 0
  const step = finish(s)
  const film = storyboard(s, step.events, step.state)
  const cut = film.cuts.find((c) => c.action.type === 'ENEMY_ACTED' && c.hits.length)!
  return { s, step, cut }
}

test('민트 타격 수치 · 940px 기준, 실손실의 경계와 구판 설정', () => {
  expect(
    [0, 1, 6, 7, 14, 15, 24, 25, 60].map((n) => {
      const t = tier08(n)
      return [t.push, t.shake, t.chips]
    }),
  ).toEqual([
    [0, 0, 0],
    [11, 0.65, 4],
    [11, 0.65, 4],
    [27, 1.65, 7],
    [27, 1.65, 7],
    [72, 5.7, 14],
    [72, 5.7, 14],
    [136, 14.3, 21],
    [136, 14.3, 21],
  ])
  expect(readPrefs({ shake: false }, true)).toEqual({ shake: false })
  expect(readPrefs({ propsMotion: false, shake: true }, true)).toEqual({ propsMotion: false, shake: true })
  expect(() => readPrefs({ propsMotion: 'on' }, true)).toThrow()
})

test('0.9.4 미술 시험의 20×3 · 한 타마다 20, 마지막에만 진동과 소품 반응', () => {
  const { s, step, cut } = exam()
  expect(step.state.student.hp).toBe(20)
  expect(finish(s)).toEqual(step)
  const groups = contacts073(cut, 'art')
  expect(groups.map((g) => g.loss)).toEqual([20, 20, 20])
  expect(groups.map((g) => g.realtime?.chips)).toEqual([7, 7, 14])
  expect(groups.map((g) => g.realtime?.stopMs)).toEqual([18, 18, 48])
  expect(groups.map((g) => g.amp)).toEqual([2.2, 2.2, 5.7])
  expect(groups.map((g) => movesRoom(g, true, opts))).toEqual([false, false, true])
  for (const g of groups) {
    const scale = responseD(g.style, g.final).slide / responseD(g.style, true).slide
    expect(scale).toBeCloseTo(g.final ? 1 : 0.52)
    expect(pulse073(groups, g.at - 1, g.at, opts)).toBe(g.final ? 22 : 0)
    expect(pulse073(groups, g.at - 1, g.at, { ...opts, reduced: true })).toBe(0)
  }
  expect(propMotion({ age: 158, loss: groups[2].loss, teacher: true, x: 0.23 })?.height).toBeCloseTo(35.55, 1)
  expect(movesRoom(groups[2], true, { ...opts, shake: false })).toBe(true)
  expect(movesRoom(groups[2], true, { ...opts, propsMotion: false })).toBe(false)
  expect(movesRoom(groups[2], true, { ...opts, reduced: true })).toBe(false)
  expect(movesRoom(groups[2], true, { ...opts, speed: 0 })).toBe(false)
  // A final zero does not inherit an earlier loss, including for a teacher.
  const guarded = contacts073(
    { ...cut, hits: cut.hits.map((h, i) => (i === 2 ? { ...h, damage: 0, blocked: 20 } : h)) },
    'art',
  )
  expect(guarded.some((g) => movesRoom(g, true, opts))).toBe(false)
  expect(guarded[2].realtime).toEqual(tier08(0))
  expect(guarded[2].targets[0].response).toBe('guard')
})

test('광역은 최대 한 타의 위치에서만 반응하고 약한 일반 공격은 배경을 움직이지 않는다', () => {
  const { cut } = exam()
  const group = (hits: number[]) =>
    contacts073(
      {
        ...cut,
        id: 'SC02',
        action: { type: 'CARD_PLAYED', source: 'student' },
        hits: hits.map((damage, i) => ({ ...cut.hits[0], target: 'e' + (i + 1), damage })),
      },
      'girl',
    )
  const groups = group([13, 25, 18])
  expect(groups).toHaveLength(1)
  expect(groups[0]).toMatchObject({ loss: 25, focusTarget: 'e2' })
  expect(groups[0].targets.map((r) => r.impact?.push)).toEqual([27, 136, 72])
  expect(movesRoom(groups[0], false, opts)).toBe(true)
  expect(pulse073(groups, 0, groups[0].at, opts)).toEqual([45, 26, 27])
  expect(movesRoom(group([14, 14])[0], false, opts)).toBe(false)
  expect(movesRoom(group([15])[0], false, opts)).toBe(true)
  expect(propMotion({ age: 184, loss: 25, teacher: false, x: 0.75 })?.height).toBeCloseTo(41.6, 1)
})
