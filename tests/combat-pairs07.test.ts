import { test, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  runRuleset07,
  subjects07,
  currentIntent,
  type Subject07,
  type CombatState,
} from '../src/core'
import { startExam06, advanceExam06 } from '../src/core/exam06'
import { bellPair } from '../src/run/major07'
function battle(a: Subject07, b: Subject07, seed: number) {
  return createRunBattle({
    ruleset: runRuleset07,
    period: 80,
    seed,
    enrolled: [a, b],
    subject: b,
    hp: 80,
    encounter: 'EXAM',
    deck: ['BA01', 'BA02', 'BA02', 'BA01', 'BA03'].map((id, i) => ({ uid: 'c' + i, id, upgrade: 0 })),
  })
}
const hits = (s: CombatState) => s.enemies.map((e) => currentIntent(s, e).hits)
const phase = (s: CombatState) => s.festival!.exam!.phase
const cross = (s: CombatState) => s.festival!.exam!.crossed
test('66조 × 선공 2 × 성공 조합 4의 공동 타격·정신력·다음 주기 순서', () => {
  let checked = 0
  for (const [i, a] of subjects07.entries())
    for (const b of subjects07.slice(i + 1)) {
      const seeds = new Map<Subject07, number>()
      for (let seed = 0; seeds.size < 2 && seed < 100; seed++) {
        const exam = startExam06([a, b], seed)
        expect(startExam06([b, a], seed)).toEqual(exam)
        seeds.set(exam.order[0], seed)
      }
      expect(seeds.size).toBe(2)
      for (const seed of seeds.values())
        for (const wonA of [false, true])
          for (const wonB of [false, true]) {
            let s = battle(a, b, seed)
            const order = s.festival!.exam!.order
            expect(s.enemies.map((e) => e.hp)).toEqual([110, 110])
            for (const [i, success] of [wonA, wonB].entries()) {
              expect(hits(s).flat()).toEqual([10])
              if (success)
                Object.assign(s.festival!, {
                  roles: order[i] === 'ET' ? ['ATTACK'] : ['BLOCK', 'ATTACK', 'BLOCK'],
                  ids: ['BA02', 'BA01', 'BA02'],
                  blocks: [1],
                  damages: [2],
                  paid: 4,
                  contacts: 2,
                  gained: 8,
                  lost: 15,
                  afterGuard: true,
                })
              s = applyCommand(s, { kind: 'END_TURN', rev: s.rev }).state
            }
            expect(phase(s)).toBe('joint')
            expect(s.student.energy).toBe(5 + Number(wonA && wonB))
            expect(cross(s)).toHaveLength(Number(wonA) + Number(wonB))
            const ready = order.map((t) => s.enemies.find((e) => e.subject === t)!)
            expect(ready.map((e) => currentIntent(s, e).hits[0])).toEqual([wonB ? 6 : 12, wonA ? 6 : 12])
            expect(ready.every((e) => currentIntent(s, e).heavy)).toBe(!(wonA && wonB))
            s.student.block = 14
            const result = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
            expect(result.events.flatMap((e) => (e.type === 'DAMAGE' ? [e.source] : []))).toEqual(
              ready.map((e) => e.instanceId),
            )
            expect(result.state.student.hp).toBe(
              60 - Math.max(0, 24 - 6 * (Number(wonA) + Number(wonB)) - 14),
            )
            expect(result.state.festival!.exam).toEqual({
              phase: 'first',
              order: [...order].reverse(),
              crossed: [],
            })
            checked++
          }
    }
  expect(checked).toBe(528)
})

test('두 출제 순서와 132가지 마지막 종, 교사 한 명 퇴장 뒤 단독 채점', () => {
  const pairs = new Set<string>()
  for (const first of subjects07)
    for (const major of subjects07) {
      if (first === major) continue
      const others = subjects07.filter((k) => k !== first && k !== major).slice(0, 3)
      const exam = startExam06([first, major], 7)
      const solo = advanceExam06(exam, false, [major])
      expect(solo).toEqual({ phase: 'solo', crossed: [], order: [major] })
      expect(advanceExam06(solo, true, [major])).toMatchObject({ phase: 'grade', solved: true })
      const ordered = bellPair([first, ...others, major], major)
      expect(ordered).toEqual([first, major])
      expect(bellPair([major, first, ...others], major)).toEqual(ordered)
      pairs.add(ordered.join('_'))
    }
  expect(pairs.size).toBe(132)
})
