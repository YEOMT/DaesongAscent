import { expect, it } from 'vitest'
import {
  advanceRun,
  applyRun,
  canReselect071,
  commandFor,
  exportRun,
  is071,
  replayRun,
  type Run071,
  type RunStep,
} from '../src/run'
import { route07 } from './route07'

function tapeSelection(): Run071 {
  // Seed 42 takes music first. For tape5 the hidden roll at s2f22c0 is 5/100
  // and its scene roll is 2311/10000. No injected deck, event or reservation.
  let target: Run071 | undefined
  const stop = new Error('22교시 대상 선택 도착')
  try {
    route07(
      42,
      (s) => {
        if (s.floor > 22) throw new Error('22교시에서 방송실을 지나쳤습니다.')
        if (is071(s) && s.room?.eventId === 'E94' && s.room.step === 'target') {
          target = s
          throw stop
        }
      },
      'intern',
      {
        runId: 'tape5',
        score: (_, n) => (n.id === 's2f22c0' ? 200 : n.kind === 'unknown' ? -60 : 0),
        action: (s) =>
          s.room?.eventId === 'E94' && s.room.step === 'choose'
            ? { kind: 'SCHOOL', visitId: s.visitId, action: 'B' }
            : undefined,
      },
    )
  } catch (e) {
    if (e !== stop) throw e
  }
  if (!target) throw new Error('방송실 B면 제거 선택에 도달하지 못했습니다.')
  return target
}

function accepted(step: RunStep) {
  if (!step.ok) throw new Error(step.error)
  if (!is071(step.state)) throw new Error('규칙판이 달라졌습니다.')
  return step.state
}

function restore(s: Run071) {
  const raw = exportRun(s)
  const restored = replayRun(raw)
  if (!is071(restored)) throw new Error('규칙판이 달라졌습니다.')
  expect(exportRun(restored)).toBe(raw)
  return restored
}

it('E94 되감기 도중 복구하면 선택지가 유지되고 예약 재지정과 제거·첫 손 +2가 한 번만 적용된다', () => {
  const original = tapeSelection()
  expect(original.floor).toBe(22)
  expect(original.room).toMatchObject({ choice: 'B', task: 'REMOVE', paid: false, receipts: [] })
  expect(original.pendingEffects.hand).toBeUndefined()
  const { visitId, reservedUid: uid, companionUid } = original
  if (!uid || !companionUid) throw new Error('입문과 보상 예약이 모두 필요합니다.')
  const s = restore(original)
  expect(s.room!.targets).toEqual(original.room!.targets)
  expect(s.room!.targets).toContain(uid)
  const action = { kind: 'SCHOOL', visitId, action: 'TARGET', uid } as const
  expect(advanceRun(s, { ...action, visitId: 'tape5-s1f2c0' }).ok).toBe(false)
  const target = commandFor(s, action)
  const removed = accepted(applyRun(s, target))
  expect(removed.phase).toBe('RESELECT')
  expect(removed.reservedUid).toBeNull()
  expect(removed.companionUid).toBe(companionUid)
  expect(removed.deck).toEqual(s.deck.filter((c) => c.uid !== uid))
  expect(removed.pendingEffects.hand).toBe(2)
  expect(removed.room).toMatchObject({
    step: 'receipt',
    targetUid: uid,
    paid: true,
    gain: { hand: 2 },
    receipts: [[s.runId, visitId, 'E94', 'choice'].join('/')],
  })

  const pending = restore(removed)
  expect(advanceRun(pending, { kind: 'RESERVE', visitId, uid: companionUid }).ok).toBe(false)
  const next = pending.deck.find((c) => canReselect071(pending, c.uid))!.uid
  const reserve = commandFor(pending, { kind: 'RESERVE', visitId, uid: next })
  const receipt = accepted(applyRun(pending, reserve))
  expect(receipt.phase).toBe('SCHOOL')
  expect(receipt.reservedUid).toBe(next)
  expect(receipt.companionUid).toBe(companionUid)
  expect(receipt.won).toBe(original.won)
  expect(receipt.room).toEqual(removed.room)
  for (const invalid of [
    applyRun(receipt, target),
    applyRun(receipt, reserve),
    advanceRun(receipt, { ...action, uid: next }),
  ]) {
    expect(invalid.ok).toBe(false)
    expect(invalid.state).toBe(receipt)
  }
  const left = accepted(advanceRun(receipt, { kind: 'SCHOOL', visitId, action: 'LEAVE' }))
  expect(left.phase).toBe('MAP')
  expect(left.deck).toEqual(removed.deck)
  expect(left.pendingEffects.hand).toBe(2)
  expect(left.eventHistory.filter((e) => e.id === 'E94')).toHaveLength(1)
}, 15000)
