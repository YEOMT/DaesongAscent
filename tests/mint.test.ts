import { describe, expect, it } from 'vitest'
import { createReview, createRunBattle, runRuleset04 } from '../src/core'
import { createRun } from '../src/run'
import { locationFor } from '../src/ui/mintCassette/location'
import { room } from '../src/ui/mintCassette/integration/mint'

const deck = ['BA01', 'BA02', 'BA01', 'BA02', 'BA03', 'BA02', 'BA01', 'EN01'].map((id, i) => ({
  id,
  uid: 'r00' + (i + 1),
  upgrade: 0 as const,
}))
describe('민트 카세트 · 장소는 편성이 정해질 때 고정', () => {
  it('교실과 골목, 운동장, 복도, 방과 후를 구분하고 이후 구간을 열지 않는다', () => {
    expect(locationFor()).toMatchObject({ source: 'lab', place: 'indoor', zone: 0, curtain: true })
    for (const encounter of ['SENIOR', 'TAXI', 'HUSTLER'])
      expect(room('regular', 4, encounter).place).toBe('alley')
    for (const encounter of ['RUSH', 'BROADCAST', 'CLEAT', 'SIGN'])
      expect(room('regular', 7, encounter).place).toBe('field')
    expect(room('regular', 21, 'HORNET')).toMatchObject({ zone: 1, place: 'indoor', curtain: false })
    expect(() => room('regular', 41, 'BOOK')).toThrow()
    expect(() => room('afterSchool', 21, 'BOOK')).toThrow()
    const course = createRun(5, 'evening')
    course.course = 'afterSchool'
    expect(locationFor(undefined, course)).toMatchObject({ source: 'afterSchool', zone: 2, curtain: true })
  })
  it('실제 두 번째 시험 출제자를 따르며 퇴장 뒤에도 같은 배경을 쓴다', () => {
    for (const subject of ['PE', 'TE'] as const) {
      const state = createRunBattle({
        deck,
        subject,
        seed: 0,
        hp: 80,
        period: 40,
        encounter: 'EXAM',
        enrolled: ['EN', subject],
        ruleset: runRuleset04,
      })
      const first = locationFor(state)
      expect(first).toMatchObject({ zone: 1, place: subject === 'PE' ? 'field' : 'indoor' })
      expect(locationFor({ ...state, enemies: [] })).toEqual(first)
    }
  })
  it('복습 전투의 연습용 교시 대신 등반의 교시를 사용한다', () => {
    const review = createReview('EN', deck, 'r008')
    const run = createRun(1, 'review', runRuleset04)
    run.period = 24
    expect(locationFor(review, run)).toMatchObject({ zone: 1, period: 24 })
  })
})
