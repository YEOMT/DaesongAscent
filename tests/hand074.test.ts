import { it, expect } from 'vitest'
import {
  createRunBattle,
  runRuleset071,
  playOptions,
  applyCommand,
  type CombatEvent,
  type CombatState,
  type Pile,
} from '../src/core'
import { reduceHand074, type Snapshot074 } from '../src/ui/v074/handDelta074'
import { departures074, slides074, drawOrigin074 } from '../src/ui/v074/moves074'
import { project074 } from '../src/ui/v074/projection074'
import { drawFrames073 } from '../src/ui/v073/plans'

function setup(ids: string[]) {
  const deck = ids.map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 as const }))
  return createRunBattle({
    ruleset: runRuleset071,
    seed: 5,
    hp: 80,
    period: 1,
    encounter: 'BOOK',
    subject: 'TE',
    enrolled: ['MA', 'AR', 'EN', 'SC', 'TE'],
    link: false,
    deck,
    reservedUids: deck.slice(0, 5).map((c) => c.uid),
  })
}
const snapshot = (s: CombatState): Snapshot074 => ({
  battleKey: 'run/visit/1',
  rev: s.rev,
  cards: s.hand.map((uid) => project074(s, uid)),
})
function play(s: CombatState, target?: string) {
  const prior = structuredClone(s)
  const command = playOptions(s, 'u0').find((c) => !target || c.targetUid === target)!
  const r = applyCommand(s, command)
  if (!r.ok) throw Error(r.error)
  const result = reduceHand074(snapshot(s), { kind: 'commit', snapshot: snapshot(r.state), events: r.events })
  expect(s).toEqual(prior)
  return { ...result, ...r }
}
const move = (uid: string, from: Pile, to: Pile): CombatEvent => ({
  type: 'CARD_MOVED',
  uid,
  from,
  to,
  source: 'student',
  target: 'student',
})
it('074 · 교과서 방어 하나로 수학 공격, 미술 방어, 영어 잠금과 같은 카드 두 실물을 각각 갱신', () => {
  const s = setup(['BA02', 'MA02', 'AR03', 'EN03', 'AR03'])
  expect(project074(s, 'u3').playable).toBe(false)
  const r = play(s)
  const changes = (uid: string) => r.groups.find((g) => g.uid === uid)!.changes
  expect(r.groups.map((g) => g.uid)).toEqual(r.state.hand)
  expect(changes('u1')).toEqual(
    expect.arrayContaining([
      { kind: 'condition', before: false, after: true },
      expect.objectContaining({ kind: 'damage', after: expect.objectContaining({ hits: [6] }) }),
    ]),
  )
  expect(changes('u1').some((c) => c.kind === 'block')).toBe(false)
  expect(changes('u2')).toContainEqual({ kind: 'block', before: 5, after: 13 })
  expect(changes('u4')).toEqual(changes('u2'))
  expect(changes('u3')).toContainEqual({ kind: 'unlock', before: false, after: true })
  expect(project074(r.state, 'u3').damage?.hits).toEqual([8])
  expect(departures074(r.events)).toEqual([{ uid: 'u0', played: true, to: 'discard' }])
  expect(
    reduceHand074(r.cursor, { kind: 'commit', snapshot: snapshot(r.state), events: r.events }).groups,
  ).toEqual([])
})
it('074 · 열 2에서 냉각 코일, 뚜껑 발사 20→15와 새 실물의 드로우는 서로 겹치지 않는다', () => {
  const s = setup(['SC17', 'SC12', 'BA02', 'BA01', 'BA01', 'SC12'])
  s.student.heat = 2
  const r = play(s)
  expect(r.state.student.block).toBe(7)
  expect(r.groups.find((g) => g.uid === 'u1')?.changes).toContainEqual(
    expect.objectContaining({
      kind: 'damage',
      before: expect.objectContaining({ hits: [20] }),
      after: expect.objectContaining({ hits: [15] }),
    }),
  )
  expect(r.groups.some((g) => g.uid === 'u5')).toBe(false)
  const frame = drawFrames073(s.hand, r.events)
  expect(frame(r.state.hand)).toEqual([{ uid: 'u5', delay: 0 }])
  expect(frame(r.state.hand)).toEqual([])
})
it('074 · 분리수거는 사용했지만 함께 골라 버린 캔은 사용하지 않았다', () => {
  const s = setup(['TE11', 'TE14', 'BA02', 'BA01', 'BA01', 'BA03'])
  const r = play(s, 'u1')
  expect(departures074(r.events)).toEqual(
    expect.arrayContaining([
      { uid: 'u0', played: true, to: 'discard' },
      { uid: 'u1', played: false, to: 'discard' },
    ]),
  )
  expect(r.groups.some((g) => g.uid === 'u0' || g.uid === 'u1')).toBe(false)
  const start = snapshot(s)
  for (const kind of ['aim', 'preview', 'selection', 'drawFrame', 'cancel'] as const)
    expect(reduceHand074(start, { kind })).toEqual({ cursor: start, groups: [] })
})
it('074 · 같은 실물의 첫 목적지만 추적한다. 보류, 교환, 압수와 재생에는 잔상이 없다', () => {
  const played: CombatEvent = {
    type: 'CARD_PLAYED',
    uid: 'a',
    cardId: 'EN04',
    source: 'student',
    target: 'student',
  }
  expect(departures074([played])).toEqual([])
  const events = [
    move('a', 'hand', 'resolving'),
    played,
    move('b', 'hand', 'resolving'),
    move('b', 'resolving', 'draw'),
    move('c', 'hand', 'confiscated'),
    move('c', 'confiscated', 'discard'),
    move('a', 'resolving', 'exhaust'),
    move('d', 'hand', 'discard'),
    move('d', 'discard', 'draw'),
    move('d', 'draw', 'hand'),
    move('d', 'hand', 'exhaust'),
  ]
  expect(departures074(events)).toEqual([
    { uid: 'a', to: 'exhaust', played: true },
    { uid: 'd', to: 'discard', played: false },
  ])
})
it('074 · 유실된 rev, 복구, 배치 순서, 재드로우, 다른 전투와 다른 실물은 조용히 동기화한다', () => {
  const old = snapshot(setup(['BA02', 'MA02', 'AR03', 'EN03', 'AR03']))
  const changed = {
    ...old,
    rev: old.rev + 1,
    cards: old.cards.map((c) => (c.uid === 'u1' ? { ...c, cost: 0 } : c)),
  }
  const commit = { kind: 'commit' as const, snapshot: changed, events: [] }
  expect(reduceHand074(old, commit).groups[0].changes).toContainEqual(
    expect.objectContaining({ kind: 'cost', after: 0 }),
  )
  for (const kind of ['baseline', 'restore'] as const)
    expect(reduceHand074(old, { kind, snapshot: changed })).toEqual({ cursor: changed, groups: [] })
  expect(reduceHand074(old, { ...commit, silent: true }).groups).toEqual([])
  expect(
    reduceHand074(old, { ...commit, events: [move('u1', 'hand', 'discard'), move('u1', 'draw', 'hand')] })
      .groups,
  ).toEqual([])
  expect(reduceHand074(changed, { ...commit, snapshot: old })).toEqual({ cursor: changed, groups: [] })
  for (const next of [
    { ...changed, rev: old.rev + 2 },
    { ...changed, battleKey: 'other' },
    { ...changed, cards: [...old.cards].reverse() },
    { ...changed, cards: changed.cards.map((c) => ({ ...c, uid: 'new' + c.uid })) },
    { ...changed, cards: changed.cards.map((c) => ({ ...c, id: 'other' })) },
  ])
    expect(reduceHand074(old, { ...commit, snapshot: next }).groups).toEqual([])
})
it('074 · 가로 자리 이동은 1px 초과와 연속 보유만, 드로우 방향은 더미 쪽으로 최대 24px 또는 12px', () => {
  const old = {
    width: 620,
    left: 90,
    scroll: 17,
    cards: new Map([
      ['a', 105],
      ['b', 230],
      ['c', 355],
    ]),
  }
  const next = {
    ...old,
    cards: new Map([
      ['a', 106],
      ['c', 220],
      ['b', 350],
      ['new', 475],
    ]),
  }
  const excluded = new Set(['b'])
  expect(slides074(old, next, excluded)).toEqual([{ uid: 'c', dx: 135 }])
  expect(slides074(old, { ...next, scroll: 20 }, excluded)).toEqual([])
  expect(slides074(old, { ...next, width: 560 }, excluded)).toEqual([])
  expect(drawOrigin074({ x: 200, y: 45 }, { x: 50, y: 45 }, false)).toEqual({ x: -24, y: 0 })
  expect(drawOrigin074({ x: 20, y: 45 }, { x: 220, y: 45 }, true)).toEqual({ x: 12, y: 0 })
  expect(drawOrigin074({ x: 0, y: 0 }, undefined, false)).toEqual({ x: -6, y: 7 })
})
