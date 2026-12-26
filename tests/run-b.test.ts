import { expect, it, describe } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  advanceRun,
  applyRun,
  commandFor,
  createRun,
  exportRun,
  canRemove,
  draftPools,
  drafts,
  removalWarnings,
  replayRun,
  rulesA,
  rulesB,
  subjects,
  type RunAction,
  type RunState,
  type Subject,
} from '../src/run'
import { policyAction } from '../scripts/simulate-run'
import { run, type Game } from '../scripts/ascent/run'

function apply(s: RunState, a: RunAction) {
  const step = advanceRun(s, a)
  if (!step.ok) throw new Error(step.error)
  return step.state
}
const fixture = (name: string) =>
  readFileSync(new URL('./fixtures/run-a/' + name + '.json', import.meta.url), 'utf8').trim()
describe('L02 A에서 만든 진행 파일과 원래 명령 이력', () => {
  it.each(['battle', 'reward', 'lunch', 'exam', 'result'])('%s 복구와 완료', (name) => {
    const raw = fixture(name)
    let s = replayRun(raw)
    expect(s.ruleset).toBe(rulesA)
    expect(exportRun(s)).toBe(raw)
    expect(s.subject).toBeUndefined()
    expect(s.deck.every((c) => !('source' in c))).toBe(true)
    while (s.phase !== 'RESULT' && s.rev < 200) s = apply(s, policyAction(s, 'BROADCAST', 'EN03', 'greedy'))
    // Fresh bot commands may write independent JSON properties in a
    // different insertion order. Compare every key and value recursively.
    expect(JSON.parse(exportRun(s))).toStrictEqual(JSON.parse(fixture('result')))
    expect(s.result).toEqual({ won: true })
    expect(advanceRun(s, { kind: 'EXAM' }).state).toBe(s)
  })
})

it('수강 누락·대표 불일치·구판 명령 혼합은 무변경', () => {
  const b = createRun(0, 'new'),
    a = createRun(0, 'old', rulesA)
  const old: RunAction = { kind: 'ENROLL', tutorial: false }
  const next: RunAction = { kind: 'ENROLL', tutorial: false, subject: 'EN', starterId: 'EN06' }
  expect(advanceRun(a, next).state).toBe(a)
  expect(advanceRun(b, old).state).toBe(b)
  expect(advanceRun(b, { ...next, starterId: 'TE02' }).state).toBe(b)
  expect(advanceRun(b, { ...next, subject: 'BA' as Subject }).state).toBe(b)
  expect(() => replayRun(fixture('exam').replace(rulesA, rulesB))).toThrow()
})

for (const subject of subjects) {
  it.each(drafts[subject].starters)('D01 %s 예약 및 실습 저장 복구', (starterId) => {
    const start = createRun(13, 'lesson')
    const enrollment = { kind: 'ENROLL' as const, subject, starterId, tutorial: true }
    const waiting = apply(start, enrollment)
    const s = apply(replayRun(exportRun(waiting)), { kind: 'READY' })
    expect(s.battle).toEqual(apply(start, { ...enrollment, tutorial: false }).battle)
    expect(s.decisions).toEqual([{ newSubjects: [subject] }])
    expect(s.deck.map((c) => c.source)).toEqual(Array(8).fill('starter'))
    const b = s.battle!
    expect(b.hand.length).toBe(5)
    expect(b.hand.filter((x) => x === 'r008')).toHaveLength(1)
    expect(b.student).toMatchObject({
      heat: starterId === 'SC03' ? 1 : 0,
      parts: starterId === 'TE02' ? 1 : 0,
    })
    expect(replayRun(exportRun(s))).toStrictEqual(s)
    expect(advanceRun(s, { kind: 'READY' }).state).toBe(s)
  })
  it('D03 모든 제안·거절 이력 열거 ' + subject, () => {
    const d = drafts[subject]
    let count = 0
    const seen = new Set<string>()
    function walk(starter: string, taken: (string | null)[]) {
      if (taken.length === 3) {
        count++
        return
      }
      const owned = [starter, ...taken.filter((id): id is string => id !== null)]
      const pool = taken.length ? draftPools(subject, starter, taken[0], owned) : null
      const choices = pool ? pool.third.map((id) => [...pool.pair, id]) : [d.first]
      for (const path of d.paths)
        if (path[0] === starter && taken.every((id, i) => id === path[i + 1]))
          expect(choices.every((c) => c.includes(path[taken.length + 1]))).toBe(true)
      for (const cards of choices) {
        expect(new Set(cards).size).toBe(3)
        for (const id of cards) {
          expect(id.startsWith(subject)).toBe(true)
          if (['SC06', 'SC07'].includes(id))
            expect(owned.some((i) => ['SC01', 'SC04', 'SC05'].includes(i))).toBe(true)
          if (['TE06', 'TE08'].includes(id))
            expect(
              owned.includes('TE07') || ['TE01', 'TE04', 'TE05'].filter((i) => owned.includes(i)).length >= 2,
            ).toBe(true)
          seen.add(id)
        }
        for (const id of [...cards, null]) walk(starter, [...taken, id])
      }
    }
    for (const id of d.starters) walk(id, [])
    expect(count).toBe({ EN: 1928, SC: 1608, TE: 1288, PE: 1928 }[subject])
    expect(seen.size).toBe(8)
  })
}

it('최종 공격 수단과 생산자 제거 경고. 경고는 영구 편집을 막지 않는다', () => {
  function deck(ids: string[], hp = 80): RunState {
    return { ...createRun(14, 'case'), hp, deck: ids.map((id, i) => ({ id, upgrade: 0, uid: String(i) })) }
  }
  const heat = deck(['SC04', 'SC06', 'SC07', 'SC08', 'BA02', 'BA01'])
  expect(removalWarnings(heat, '0')).toEqual(['SC06', 'SC07', 'SC08'])
  expect(canRemove(heat, '0')).toBe(true)
  expect(removalWarnings(deck(['TE01', 'TE05', 'TE06', 'TE08']), '0')).toEqual(['TE06', 'TE08'])
  expect(canRemove(deck(['BA01', 'SC01', 'SC04', 'BA02', 'SC06', 'SC07'], 3), '0')).toBe(false)
  expect(canRemove(deck(['BA01', 'EN03', 'EN07', 'EN07', 'EN07', 'EN07']), '0')).toBe(false)
  expect(canRemove(deck(['BA01', 'EN03', 'EN07', 'EN07', 'EN07', 'BA02']), '0')).toBe(true)
})

function trace(game: Game, n = 0) {
  const { state } = run(n, game)
  let current = createRun(n, 'proof')
  const steps = [current]
  for (const command of state.commands) {
    const start = current
    const step = applyRun(start, command)
    if (!step.ok) throw Error(step.error)
    current = step.state
    if (
      command.kind !== 'COMBAT' ||
      command.command.kind !== 'PLAY' ||
      command.command.mode ||
      current.period === 20
    )
      expect(replayRun(exportRun(current))).toStrictEqual(current)
    steps.push(current)
  }
  expect(current).toStrictEqual(state)
  return steps
}
it('D04 제안 표시 순서, 구버전 거절, 카드 수령과 다음 전투 원자성', () => {
  const steps = trace({ subject: 'SC', path: 0, route: 'NOISE', group: 'G4', strategy: 'sequence' })
  const proposals = steps.filter((s) => s.offer)
  expect(proposals).toHaveLength(3)
  for (const s of proposals) {
    const fresh = replayRun(exportRun(s))
    expect(fresh.offer).toEqual(s.offer)
    const action = commandFor(fresh, { kind: 'REWARD', offerId: s.offer!.id, card: s.offer!.cards[0] })
    const taken = applyRun(s, action).state
    expect(taken.deck.at(-1)?.source).toBe(s.period)
    expect(taken.deck.at(-1)?.upgrade).toBe(0)
    expect(applyRun(taken, action).state).toBe(taken)
    expect(applyRun(s, { ...action, runId: 'another' }).state).toBe(s)
    expect(() =>
      replayRun(exportRun({ ...s, offer: { ...s.offer!, cards: [...s.offer!.cards].reverse() } })),
    ).toThrow()
  }
})
it('D05 정예 선사용과 복제 실물은 독립. 예약 제거 후 재선택', () => {
  const states = trace({ subject: 'PE', path: 0, route: 'BROADCAST', strategy: 'sequence', group: 'G5' })
  const exam = states.find((s) => s.period === 20)!
  expect(exam.maintenance).toBe('used')
  expect(exam.bonus).toBe('used')
  expect(exam.deck.at(-1)).toMatchObject({ upgrade: 1, id: 'BA01', source: 10 })
  expect(exam.deck.at(-1)?.uid).not.toBe('r001')
  const deferred = apply(states.find((s) => s.phase === 'EARLY')!, { kind: 'DEFER' })
  const lunch = apply(deferred, { kind: 'COPY', uid: 'r001' })
  const study = apply(lunch, { kind: 'RESERVE', uid: 'r001' })
  const pick = apply(study, { kind: 'REMOVE', uid: 'r001' })
  expect(pick.phase).toBe('RESELECT')
  const reserved = pick.deck.at(-1)!.uid
  const start = apply(apply(replayRun(exportRun(pick)), { kind: 'RESERVE', uid: reserved }), { kind: 'EXAM' })
  expect(start.battle!.hand[0]).toBe(reserved)
  expect(replayRun(exportRun(start))).toStrictEqual(start)
})
