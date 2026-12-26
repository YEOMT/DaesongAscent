import { it, expect } from 'vitest'
import { fixedDeck, payment } from '../scripts/course-c/checks'
import { rulesB, rulesC, replayRun } from '../src/run'
import { batch } from '../scripts/course-c/measure'

it('SC03 + SC02 시드 0~999의 원본 중복 제안과 예약 전후 첫 손 빈도가 기준과 같다', () => {
  expect(fixedDeck(rulesB)).toEqual({
    overlap: [0, 0, 512, 488],
    starter: 548,
    reward: 585,
    both: 283,
    neither: 150,
  })
  expect(fixedDeck(rulesC)).toEqual({
    overlap: [0, 0, 1000, 0],
    starter: 511,
    reward: 1000,
    both: 511,
    neither: 0,
  })
}, 30000)

it.each([0, 1, 2, 3])('열 %i에서 시작하는 동일 손·예고에서 두 지불 뒤 단열 용기까지 비교한다', (heat) => {
  const old = payment(rulesB, heat, 'SC04'),
    changed = payment(rulesC, heat, 'SC04')
  const paid = payment(rulesC, heat, 'SC05')
  expect(paid).toEqual(payment(rulesB, heat, 'SC05'))
  expect(changed).toMatchObject({
    hand: paid.hand,
    intent: paid.intent,
    hp: 77,
    enemy: 23,
    energy: 2,
    heat: heat === 0 ? 2 : Math.min(3, heat + 1),
  })
  expect(paid).toMatchObject({ hp: 78, enemy: heat === 0 ? 30 : 22, energy: 2, heat: Math.min(3, heat + 1) })
  expect(old).toEqual(heat === 0 ? { ...changed, heat: 1, enemy: 31 } : changed)
})

it('실전 경로 지표와 저장은 탐색 캐시가 달라도 똑같다', () => {
  const t = { subject: 'SC', starter: 'SC08', route: 'NOISE', kind: 'live' } as const
  const first = batch(t, 2)
  expect(batch(t, 2)).toEqual(first)
  expect(first.row.sums.totals.reservedSeen).toBe(2)
  expect(replayRun(first.proof).result?.won).toBe(true)
}, 30000)
