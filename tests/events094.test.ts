import { fixture } from './wallFixture094'
import { expect, it } from 'vitest'
import { createRun, advanceRun } from '../src/run/engine'
import { addCard } from '../src/run/term'
import { makePage08 } from '../src/run/map08'
import { schoolStep05, publicEvent05 } from '../src/run/school05'
import { candidates094, night094 } from '../src/run/events094'
import { rows071 } from '../src/run/events071'
import { roll05 } from '../src/run/map05'
import { createRunBattle, applyCommand } from '../src/core'
import type { SceneId, Run094, Room05, EventId071 } from '../src/run/types'
import data from '../src/data094/events094.json'
import catalog from '../src/data094/cards094.json'

function scene(id: SceneId, seed = 1) {
  const s = createRun(seed, 'campus094', 'run-0.9.4')
  s.stage = id === 'E57' ? 5 : id === 'E18' || id === 'E37' ? 4 : 3
  s.local = 2
  s.floor = s.period = (s.stage - 1) * 20 + s.local
  s.graph = makePage08(seed, s.stage)
  s.currentNode = s.graph[1].find((n) => n.kind === 'unknown')!.id
  s.visitId = s.runId + '-' + s.currentNode
  s.phase = 'SCHOOL'
  s.resolvedUnknown = 'event'
  s.enrolled = ['KO', 'EN', 'MA']
  s.currentTeacher = 'MA'
  s.major = 'KO'
  s.hp = 50
  s.won = 1200
  s.unlockedCardIds = catalog.map((c) => c.id)
  for (const c of ['KO01', 'EN04', 'MA01']) addCard(s, c, 'starter')
  s.room = {
    kind: 'event',
    step: 'choose',
    eventId: id,
    visitId: s.visitId,
    stock: [],
    sold: [],
    offers: {},
    targets: [],
    services: [],
    receipts: [],
    canFight: true,
  }
  return s
}
function run(s: Run094, choice: 'A' | 'B') {
  const a = { kind: 'SCHOOL' as const, visitId: s.visitId, action: choice }
  const initial = schoolStep05(s, a)
  if (!initial) throw Error('failed ' + s.room!.eventId + ' ' + choice)
  const r = s.room as Room05
  if (r.step === 'target' || r.step === 'award') {
    const pick =
      r.step === 'target'
        ? { ...a, action: 'TARGET' as const, uid: r.targets[0] }
        : { ...a, action: 'AWARD' as const, id: r.stock[0] }
    const restored = JSON.parse(JSON.stringify(s))
    expect(schoolStep05(s, pick)).toBe('stay')
    expect(schoolStep05(restored, pick)).toBe('stay')
    expect(s).toEqual(restored)
  }
  expect(s.eventHistory).toHaveLength(1)
  expect(schoolStep05(s, a)).toBe(false)
  expect(s.eventHistory).toHaveLength(1)
  return initial
}
it.each(data)('$id · 양쪽 선택과 영수증 재개', ({ id }) => {
  for (const side of ['A', 'B'] as const) {
    const s = scene(id as SceneId)
    expect(publicEvent05(s)).toBeTruthy()
    const restored = JSON.parse(JSON.stringify(s))
    run(s, side)
    run(restored, side)
    expect(s).toEqual(restored)
    expect(s.pendingEffects.energy ?? 0).toBeLessThanOrEqual(0)
    expect(s.ledger).toEqual([])
    if (
      (side === 'B' && ['E11', 'E12', 'E14', 'E78'].includes(id)) ||
      (side === 'A' && ['E33', 'E54', 'E57'].includes(id))
    ) {
      expect([s.hp, s.won, s.pendingEffects]).toEqual([50, 1200, {}])
    }
    if (id === 'E07')
      expect([s.hp, s.won, s.pendingEffects.hand]).toEqual(
        side === 'A' ? [46, 1900, undefined] : [50, 1200, -1],
      )
    if (id === 'E31' && side === 'A') expect([s.hp, s.won]).toEqual([56, 1050])
    if (id === 'E34')
      expect([s.hp, s.won, s.pendingEffects.hand]).toEqual(
        side === 'A' ? [50, 1700, -1] : [44, 1200, undefined],
      )
    if (id === 'E18' && side === 'B') expect(s.won).toBe(1250)
    if (id === 'E102' && side === 'B') {
      expect(s.won).toBe(900)
      expect(s.eventUid).toBeTruthy()
    }
    if (id === 'E104' && side === 'A') {
      expect(s.night094).toBe(true)
      expect([s.hp, s.won]).toEqual([38, 400])
    }
  }
})
it('E101 강제전은 현재 칸에서 한 번만, 전투 불가 시 옆 반 처리', () => {
  const s = scene('E101')
  while (roll05(s, 'event/E101/A', 0, 100) < 80) s.seed++
  const t = structuredClone(s)
  t.room!.canFight = false
  expect(run(t, 'A')).toBe('stay')
  expect(t.room?.line).toContain('옆 반')
  delete s.major
  const r = advanceRun(s, { kind: 'SCHOOL', visitId: s.visitId, action: 'A' })
  if (!r.ok) throw Error(r.error)
  expect(r.state).toMatchObject({
    floor: s.floor,
    phase: 'BATTLE',
    questionFight: true,
    resolvedUnknown: 'battle',
  })
  expect(r.state.battle?.runConfig?.encounter).not.toBe('MILK071')
})
it('E102·E103 지불과 소유 조건, 3분기 난수, 첫 턴만 차감', () => {
  const short = scene('E102')
  short.hp = 3
  short.won = 299
  expect(candidates094(short)).toEqual(['E101'])
  for (const id of ['E101', 'E102', 'E103'] as const) {
    const branches = new Set()
    for (let seed = 1; seed <= 80 && branches.size < 3; seed++) {
      const s = scene(id, seed)
      run(s, 'A')
      branches.add(s.room?.outcomeId)
      if (id === 'E103' && s.room?.outcomeId === 2) expect(s.pendingEffects.energy).toBe(-1)
    }
    expect([...branches].sort()).toEqual([0, 1, 2])
  }
})
it('E104 최초 적격 시드에 한해 3% 추첨, 첫 턴에만 지급', () => {
  const s = scene('E104')
  s.hp = 12
  expect(night094(s)).toBe(false)
  expect(s.nightChecked094).toBeUndefined()
  s.hp = 13
  s.won = 800
  while (roll05(s, 'event094/night', 0, 100) >= 3) s.seed++
  expect(night094(s)).toBe(true)
  expect(night094(s)).toBe(false)
  run(s, 'A')
  expect([s.hp, s.won]).toEqual([1, 0])
  for (const [focus094, night, energy, t1, t2] of [
    [0, 1, 0, 5, 4],
    [3, 1, 0, 6, 5],
    [0, 0, -1, 3, 4],
  ]) {
    const b = createRunBattle({
      ruleset: 'run-0.9.4',
      seed: s.seed,
      encounter: 'BOOK',
      subject: 'MA',
      enrolled: s.enrolled,
      period: 42,
      hp: 80,
      deck: s.deck,
      focus094,
      night094: !!night,
      effects: { energy },
    })
    expect(b.student.energy).toBe(t1)
    const next = applyCommand(b, { kind: 'END_TURN', rev: b.rev })
    if (!next.ok) throw Error(next.error)
    expect(next.state.student.energy).toBe(t2)
  }
})
it('연속 사건의 예약 유지 및 정신력 대체, 급식 줄 40·35·25', () => {
  const s = scene('E61')
  expect(rows071(s, 'E61', 'A').map((x) => x.weight)).toEqual([40, 35, 25])
  for (const id of ['E66', 'E71', 'E72', 'E82', 'E83', 'E85', 'E86', 'E88', 'E91', 'E92', 'E96']) {
    const rows = rows071(s, id as EventId071, ['E72', 'E92'].includes(id) ? 'A' : 'B')
    expect(rows.flatMap((x) => x.ops).some(([op]) => op === 'focus')).toBe(false)
  }
  expect(rows071(s, 'E82', 'B')[0].ops).toEqual([
    ['block', 6],
    ['next', 'E83'],
  ])
  const late = scene('E37')
  run(late, 'A')
  expect(late.pendingEffects).toEqual({ hand: 2, energy2: -1 })
})

it('화면 입력과 같은 순서로 체육복 수령 후 10층 양쪽에서 실제 전투 개시', () => {
  const s = fixture()
  const choose = advanceRun(s, { kind: 'SCHOOL', visitId: s.visitId, action: 'B' })
  if (!choose.ok) throw Error(choose.error)
  const leave = advanceRun(choose.state, { kind: 'SCHOOL', visitId: s.visitId, action: 'LEAVE' })
  if (!leave.ok) throw Error(leave.error)
  const paths = s.graph[8].find((n) => n.id === s.currentNode)!.next
  expect(
    paths
      .map((nodeId) => {
        const b = advanceRun(leave.state, { kind: 'ENTER', nodeId })
        if (!b.ok) throw Error(b.error)
        expect(b.state.battle?.student.block).toBe(8)
        return b.state.battle?.config.encounter
      })
      .sort(),
  ).toEqual(['CAMPUS_TEAM', 'SHOE94'])
})
