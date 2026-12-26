import { expect, it } from 'vitest'
import {
  advanceRun,
  applyRun,
  commandFor,
  exportRun,
  nextNodes,
  replayRun,
  unknownChances,
  unknownWeights,
  canCopy,
  canReserve,
  canUpgrade,
  relicPool,
  type Run03,
} from '../src/run'
import { take03, toFirstMap, walk03 } from './term-path'

function branch(s: Run03, index: number) {
  return take03(s, { kind: 'ENTER', nodeId: nextNodes(s)[index].id })
}

it('첫 수업 800원으로 카드 구입 후 한 번만 지불하며 첫 보상 실물은 다음 전투까지 대기한다', () => {
  const shop = branch(toFirstMap(0), 1)
  expect(shop.room?.kind).toBe('shop')
  const action = { kind: 'SCHOOL', visitId: shop.visitId, action: 'BUY', id: shop.room!.stock[0] } as const
  const bought = take03(shop, action)
  expect(bought.won).toBe(100)
  expect(bought.reservedUid).toBe('r009')
  expect(bought.deck).toHaveLength(10)
  expect(replayRun(exportRun(bought))).toEqual(bought)
  expect(advanceRun(bought, action).ok).toBe(false)
  const next = branch(take03(bought, { kind: 'SCHOOL', visitId: shop.visitId, action: 'LEAVE' }), 0)
  expect(next.battle?.hand[0]).toBe('r009')
  expect(next.reservedUid).toBeNull()
})

it('정예 승리금 800원, 카드 거절, 미보유 유물, 프로젝트 미루기 순으로만 진행한다', () => {
  const map = walk03(toFirstMap(3), (s) => s.period === 4 && s.phase === 'MAP')
  const elite = branch(map, 1)
  const reward = walk03(elite, (s) => s.phase === 'REWARD')
  expect(reward.won).toBe(map.won + 800)
  const relic = take03(reward, { kind: 'REWARD', offerId: reward.offer!.id, card: null })
  expect(relic.phase).toBe('RELIC')
  expect([...relic.relicOffer].sort()).toEqual(['R01', 'R04'])
  const visitId = relic.visitId
  expect(advanceRun(relic, { kind: 'DEFER', visitId }).ok).toBe(false)
  const pick = commandFor(relic, { kind: 'RELIC', id: 'R04', visitId })
  const choice = take03(relic, pick)
  expect(replayRun(exportRun(choice))).toEqual(choice)
  expect(applyRun(choice, pick).ok).toBe(false)
  expect(relicPool(choice)).not.toContain('R04')
  const deferred = take03(choice, { kind: 'DEFER', visitId })
  expect(deferred).toMatchObject({ phase: 'MAP', projectUsed: false, studyUsed: false, relics: ['R04'] })
  const study = walk03(deferred, (s) => s.period === 17)
  expect(study.phase).toBe('PROJECT')
})

it('물음표 확률 공개와 실제 추첨을 분리하고, 연속 전투 및 직전 비사건 방을 제외한다', () => {
  const s = toFirstMap(7)
  const node = nextNodes(s)[1]
  const before = exportRun(s)
  const weights = unknownWeights({ ...s, streak: 2, lastUnknown: 'shop' }, node)
  expect(weights).toEqual({ event: 55, help: 15 })
  expect(unknownChances({ ...s, streak: 2, lastUnknown: 'shop' }, node)).toEqual({ event: 79, help: 21 })
  expect(exportRun(s)).toBe(before)
  const room = branch(s, 1)
  expect(room.room?.eventId).toBe('E06')
  const a = { kind: 'SCHOOL', visitId: room.visitId, action: 'A' } as const
  const paid = take03(room, a)
  expect(paid).toMatchObject({ hp: 75, won: 1450, room: { step: 'receipt' } })
  expect(advanceRun(paid, a).ok).toBe(false)
  const bonus = take03(room, { ...a, action: 'B' })
  const battle = branch(take03(bonus, { ...a, action: 'LEAVE' }), 0)
  expect(battle.pendingEffects).toEqual({})
  expect(battle.battle?.runConfig?.effects?.block).toBe(8)
})

it('두 번째 수강 뒤 E12에서 같은 묶음 백지 세 장을 한 번만 지급한다', () => {
  const map = walk03(toFirstMap(24), (s) => s.period === 21 && s.phase === 'MAP')
  const room = branch(map, 1)
  expect(room.room?.eventId).toBe('E12')
  const visitId = room.visitId
  const action = { kind: 'SCHOOL', action: 'A', uid: 'r008', visitId } as const
  const result = take03(room, action)
  expect(result.room).toMatchObject({ step: 'receipt', roll: 92 })
  const blanks = result.deck.filter((c) => c.id === 'BLANK')
  expect(blanks).toHaveLength(3)
  for (const c of blanks) {
    expect(c.groupId).toBe(visitId)
    expect(canCopy(result, c.uid) || canReserve(result, c.uid) || canUpgrade(result, c.uid)).toBe(false)
  }
  expect(advanceRun(result, action).ok).toBe(false)
  expect(replayRun(exportRun(result))).toEqual(result)
}, 15000)
