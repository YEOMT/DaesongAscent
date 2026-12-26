import { it, expect } from 'vitest'
import {
  advanceRun,
  applyRun,
  commandFor,
  canCraft,
  exportRun,
  firstExamRecovery,
  fusionId,
  is03,
  nextNodes,
  previewNode,
  qualified,
  replayRun,
  validDeck,
  type Run03,
} from '../src/run'
import { start03, take03, toSecond, toStudy, walk03 } from './term-path'

function resume(s: Run03) {
  const restored = replayRun(exportRun(s))
  if (!is03(restored)) throw Error('다른 규칙판')
  expect(restored).toEqual(s)
  return restored
}

it('첫 제안을 확정하기 전에는 수강 이력과 덱이 바뀌지 않는다. 연결되지 않은 방과 낡은 명령은 거절한다', () => {
  const registration = take03(start03(), { kind: 'CHOOSE_SUBJECT', subject: 'TE' })
  expect(registration.enrolled).toEqual([])
  expect(registration.deck).toHaveLength(7)
  const picked = take03(registration, { kind: 'COMMIT_COURSE', tutorial: false, id: 'TE02' })
  expect(picked.battle?.student.parts).toBe(1)
  const reward = walk03(picked, (s) => s.phase === 'REWARD')
  expect(reward.won).toBe(800)
  const choice = commandFor(reward, { kind: 'REWARD', offerId: reward.offer!.id, card: 'TE05' })
  const map = resume(take03(reward, choice))
  expect(applyRun(map, choice).ok).toBe(false)
  expect(advanceRun(map, { kind: 'ENTER', nodeId: map.graph[5][0].id }).ok).toBe(false)
  const n = nextNodes(map)[0]
  const b = previewNode(map, n)
  const next = take03(map, { kind: 'ENTER', nodeId: n.id })
  expect(next.battle).toEqual(b)
  expect(b.hand[0]).toBe('r009')
  expect(b.student.parts).toBe(0)
  expect(next.reservedUid).toBeNull()
})

it('20교시 정산 뒤 새 카드와 기본기 교체를 한 명령으로 확정한다', () => {
  expect(firstExamRecovery(23)).toBe(29)
  const s = resume(toSecond())
  expect(s.won).toBe(2300)
  expect(s.enrolled).toEqual(['TE'])
  expect(s.deck).toHaveLength(9)
  expect(advanceRun(s, { kind: 'CHOOSE_SUBJECT', subject: 'TE' }).ok).toBe(false)
  const pending = resume(take03(s, { kind: 'CHOOSE_SUBJECT', subject: 'SC' }))
  expect(pending.currentTeacher).toBe('TE')
  const pick = { kind: 'COMMIT_COURSE', id: 'SC03', tutorial: false } as const
  expect(advanceRun(pending, { ...pick, replaceUid: 'r008' }).ok).toBe(false)
  const next = resume(take03(pending, { ...pick, replaceUid: 'r004' }))
  expect(next.enrolled).toEqual(['TE', 'SC'])
  expect(next.currentTeacher).toBe('SC')
  expect(next.deck).toHaveLength(9)
  expect(next.deck.some((c) => c.uid === 'r004')).toBe(false)
  expect(next.battle?.hand[0]).toBe('r010')
  expect(next.battle?.student).toMatchObject({ heat: 1, parts: 0 })
  expect(next.graph[2][1].encounter).not.toBe(next.previousGraph![2][1].encounter)
  expect(next.path).toHaveLength(8)
}, 20000)

it('기술 → 영어의 자습 융합은 1회다. 원본을 제거해도 제작물과 40교시 수료가 보존된다', () => {
  const s = resume(toStudy())
  expect(s.enrolled).toEqual(['TE', 'EN'])
  expect(s.rewards.find((r) => r.period === 21)?.cards.map((id) => id.slice(0, 2))).toEqual([
    'EN',
    'EN',
    'TE',
  ])
  expect(s.activeLink).toBe('TE_EN')
  expect(fusionId(s)).toBe('TE_EN')
  expect(canCraft(s)).toBe(true)
  expect(
    qualified(
      s.deck.map((c) => (c.uid === 'r009' ? { ...c, copiedFrom: 'copy' } : c)),
      'TE',
    ),
  ).toBe(1)
  expect(validDeck(s.deck.filter((c) => c.type === 'subject'))).toBe(false)
  const visitId = s.visitId
  expect(advanceRun(s, { kind: 'CRAFT', visitId: 'previous' }).ok).toBe(false)
  const crafted = resume(take03(s, { kind: 'CRAFT', visitId }))
  expect(crafted.phase).toBe('MAINTENANCE')
  expect(crafted.madePairs).toEqual(['EN+TE'])
  expect(crafted.deck.at(-1)?.id).toBe('TE_EN')
  expect(advanceRun(crafted, { kind: 'CRAFT', visitId }).ok).toBe(false)
  const cleaned = take03(crafted, { kind: 'REMOVE', uid: 'r009', visitId })
  expect(cleaned.deck.at(-1)?.id).toBe('TE_EN')
  expect(qualified(cleaned.deck, 'TE')).toBe(1)
  const off = take03(cleaned, { kind: 'LINK', enabled: false })
  expect(off.activeLink).toBe(false)
  const exam = walk03(crafted, (q) => q.period === 40)
  expect(exam.battle?.enemies[0].maxHp).toBe(132)
  expect(exam.battle?.runConfig?.enrolled).toEqual(['TE', 'EN'])
  const result = resume(walk03(exam, (q) => q.phase === 'RESULT'))
  expect(result.path).toHaveLength(14)
  expect(result.won).toBe(exam.won)
  expect(result.result?.won).toBe(true)
}, 30000)
