import { expect, test } from 'vitest'
import {
  amounts,
  applyCommand,
  createRunBattle,
  processPreview,
  runRulesetC,
  spokenAmounts,
} from '../src/core'

test('손패의 가공 대상 미리보기와 결산은 부품 상한과 공격 배율을 공유한다', () => {
  const s = createRunBattle({
    deck: ['TE05', 'BA01', 'BA02', 'TE01', 'BA03'].map((id, i) => ({ uid: 'c' + i, id, upgrade: 0 })),
    encounter: 'BOOK',
    hp: 80,
    seed: 3,
    ruleset: runRulesetC,
    period: 1,
    subject: 'TE',
  })
  expect(processPreview(s, 'c0', 'c1')).toMatchObject({ damage: 13, parts: 0 })
  expect(processPreview(s, 'c0', 'c2')).toMatchObject({ block: 14, parts: 0 })
  expect(processPreview(s, 'c0', 'c3')).toBeUndefined()
  s.student.parts = 4
  s.enemies[0].openingTurns = 1
  const expected = processPreview(s, 'c0', 'c1')
  expect(expected).toMatchObject({ damage: 19, parts: 3 })
  const t = applyCommand(s, { kind: 'PLAY', uid: 'c0', mode: 'process', targetUid: 'c1', rev: 0 }).state
  const r = applyCommand(t, { kind: 'PLAY', uid: 'c1', target: 'e1', rev: 1 })
  expect(r.state.student.parts).toBe(expected?.parts)
  expect(r.state.enemies[0].hp).toBe(32 - expected!.damage)
  expect(s.cards.c1.processed).toBeUndefined()
})

test('연속 타격만 묶고 낭독 순서도 보존한다', () => {
  expect(spokenAmounts([7, 7, 7])).toBe('7씩 3회')
  expect(amounts([6, 4, 6])).toBe('6+4+6')
  expect(spokenAmounts([11, 5])).toBe('11, 이어서 5')
})
