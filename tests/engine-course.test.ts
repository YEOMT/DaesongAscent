import { expect, test } from 'vitest'
import {
  createRunBattle,
  applyCommand,
  hasSubject,
  runRuleset03,
  runRulesetC,
  replayRunBattle,
  type RunBattleConfig,
} from '../src/core'

test('두 번째 수강은 체육 기세를 유지하고 시작 효과는 새 과목의 첫 교시에만 적용한다', () => {
  const config: RunBattleConfig = {
    deck: ['PE01', 'BA01', 'SC03', 'BA02', 'BA03'].map((id, i) => ({ uid: 'c' + i, id, upgrade: 0 })),
    period: 21,
    ruleset: runRuleset03,
    subject: 'SC',
    enrolled: ['PE', 'SC'],
    seed: 3,
    hp: 42,
    encounter: 'BOOK',
    reservedUid: 'c2',
  }
  const s = createRunBattle(config)
  expect(s.hand[0]).toBe('c2')
  expect(s.student.heat).toBe(1)
  expect(hasSubject(s, 'PE')).toBe(true)
  expect(s.config.deck).toBe('SC')
  const action = { kind: 'PLAY', rev: 0, uid: 'c0', target: 'e1' } as const
  const a = applyCommand(s, action).state
  expect(a.student.momentum).toBe(1)
  expect(a).toEqual(replayRunBattle(config, [action]))
  expect(createRunBattle({ ...config, period: 24, encounter: 'M07' }).student.heat).toBe(0)
  expect(createRunBattle({ ...config, period: 40, encounter: 'EXAM' }).enemies[0]).toMatchObject({
    id: 'science',
    hp: 132,
  })
  expect(
    createRunBattle({ ...config, period: 20, encounter: 'EXAM', ruleset: runRulesetC }).enemies[0].hp,
  ).toBe(116)
  expect(() => createRunBattle({ ...config, period: 40, encounter: 'EXAM', ruleset: runRulesetC })).toThrow()
})
