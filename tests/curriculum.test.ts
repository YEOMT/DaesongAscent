import { describe, expect, it } from 'vitest'
import fixture from '../docs/brief/fixtures/curriculum.json'
import { appendDecision, type Decision, type SubjectId } from '../src/curriculum'

const ids = Object.keys(fixture.subjects) as SubjectId[]
const stages: Decision[] = [
  { newSubjects: ['TE'] },
  { newSubjects: ['EN'] },
  { newSubjects: ['SC'] },
  { newSubjects: ['PE', 'MU'] },
  { newSubjects: [], major: 'EN' },
]

describe('A11 수강 이력과 심화', () => {
  it('신규 1·1·1·2·0, 누적 1·2·3·5·5와 4구간 이후 공동 출제를 유지한다', () => {
    const plans = stages.map((decision, i) => appendDecision(stages.slice(0, i), decision))
    expect(plans.map((plan) => plan.enrollments.at(-1)?.length)).toEqual([1, 1, 1, 2, 0])
    expect(plans.map((plan) => plan.enrollments.flat().length)).toEqual([1, 2, 3, 5, 5])
    expect(plans.map((plan) => plan.jointExam)).toEqual([null, null, null, ['MU', 'PE'], ['MU', 'PE']])
    expect(plans.at(-1)).toEqual(fixture.case)
  })

  it('237,600가지 시간표와 주력, 공동시험 66쌍 전체를 검사한다', () => {
    let count = 0
    const pairs = new Set<string>()
    for (const a of ids)
      for (const b of ids)
        for (const c of ids) {
          if (new Set([a, b, c]).size !== 3) continue
          const first = [a, b, c].map((id) => ({ newSubjects: [id] }))
          const rest = ids.filter((id) => ![a, b, c].includes(id))
          for (const [i, d] of rest.entries())
            for (const e of rest.slice(i + 1)) {
              const pair = [d, e].sort().join()
              const reversed = appendDecision(first, { newSubjects: [e, d] })
              if (reversed.jointExam?.join() !== pair || reversed.enrollments[3].join() !== [e, d].join()) {
                throw new Error(`신청 순서 반전 오류 ${d} ${e}`)
              }
              const four = [...first, { newSubjects: [d, e] }]
              const all = [a, b, c, d, e]
              for (const major of all) {
                const plan = appendDecision(four, { newSubjects: [], major })
                if (
                  plan.jointExam?.join() !== pair ||
                  plan.major !== major ||
                  plan.enrollments.flat().join() !== all.join()
                ) {
                  throw new Error(`심화 오류 ${all} ${major}`)
                }
                pairs.add(plan.jointExam.join())
                count++
              }
            }
        }
    expect(count).toBe(237600)
    expect(pairs.size).toBe(66)
  }, 15000)
})

describe('A12 잘못된 수강은 일부도 반영하지 않는다', () => {
  const bad: [number, unknown][] = [
    [0, undefined],
    [0, {}],
    [0, { newSubjects: [] }],
    [0, { newSubjects: ['ADMIN'] }],
    [0, { newSubjects: ['toString'] }],
    [0, { newSubjects: ['KO'], major: undefined }],
    [1, { newSubjects: ['TE'] }],
    [2, { newSubjects: ['SC', 'AR'] }],
    [3, { newSubjects: ['KO'] }],
    [3, { newSubjects: ['KO', 'KO'] }],
    [3, { newSubjects: ['KO', 'EN'] }],
    [3, { newSubjects: ['KO', 'SO'], major: 'EN' }],
    [4, { newSubjects: ['KO'], major: 'EN' }],
    [4, { newSubjects: [] }],
    [4, { newSubjects: [], major: 'KO' }],
    [4, { newSubjects: [], major: ['TE', 'EN'] }],
    [4, { newSubjects: [], major: 'EN', major2: 'TE' }],
    [5, { newSubjects: [], major: 'PE' }],
  ]
  it.each(bad)('이전 결정 %i건에서 %j 거부', (count, next) => {
    const previous = structuredClone(stages.slice(0, count))
    const original = structuredClone(previous)
    expect(() => appendDecision(previous, next)).toThrow()
    expect(previous).toEqual(original)
  })
  it('이미 잘못 저장된 과거 결정도 거부한다', () => {
    expect(() => appendDecision([stages[0], stages[0]], stages[2])).toThrow()
  })
})
