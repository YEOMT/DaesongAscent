import { expect, it } from 'vitest'
import { createBattle, createReview, effectiveCard, processPreview, runRulesetC } from '../src/core'
import { intentCopy, following } from '../src/ui/IntentCopy'
import { authored, speech, resolved, strike } from '../src/ui/Effects'
import { baseline } from '../src/ui/CardCopy'

it('연속 타격·낭독·방어 결과를 분리하고 조건과 효과 사이를 유지한다', () => {
  expect(strike([7, 7, 7])).toMatchObject({ text: '7×3 피해', speech: '7 피해씩 3회', tone: 'hit' })
  expect(strike([11, 5])).toMatchObject({ text: '11 + 5 피해', speech: '11 피해, 이어서 5 피해' })
  expect(strike([6, 4, 6]).text).toBe('6 + 4 + 6 피해')
  expect(speech(resolved({ blocked: 7, damage: 0, dodged: false }))).toBe('7 막음 · 완전 방어')
  expect(speech(resolved({ blocked: 1, damage: 6, dodged: false }))).toBe('1 막음 · 실제 6 피해')
  expect(authored('이번 턴 [guard|방어 8] 획득')).toEqual([
    '이번 턴 ',
    { tone: 'guard', text: '방어 8' },
    ' 획득',
  ])
})
it('지금의 의도와 후속 후보를 섞지 않고 예고 계산은 상태를 보존한다', () => {
  const s = createBattle({ deck: 'EN', encounter: 'HUSTLER', seed: 1 })
  const e = s.enemies[0],
    before = structuredClone(s)
  const a = intentCopy(s, e)
  expect(a.label).toContain('7 피해씩 3회')
  expect(a.label).not.toContain('다음 ·')
  expect(speech(following(s, a.p))).toContain('다음 ·')
  expect(speech(intentCopy(s, e, { playedCount: 3 }).effects)).toBe('4 피해')
  expect(speech(intentCopy(s, e, { playedCount: 4 }).effects)).toBe('7 피해씩 3회')
  expect(s).toEqual(before)
})
it('가공 표적 두 종의 실제 결과는 기준값과 구분한다', () => {
  const deck = ['TE05', 'BA01', 'BA02', 'BA01', 'BA02'].map((id, i) => ({
    id,
    uid: 'c0' + (i + 1),
    upgrade: 0 as const,
  }))
  const s = createReview('TE', deck, 'c01')
  expect(processPreview(s, 'c01', 'c02')?.damage).toBe(13)
  expect(processPreview(s, 'c01', 'c03')?.block).toBe(14)
  expect(speech(baseline(effectiveCard('BA01', 0, undefined, runRulesetC))[0])).toBe('7 피해')
})
