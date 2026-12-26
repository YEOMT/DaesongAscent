import { describe, expect, it } from 'vitest'
import {
  advanceRun,
  applyRun,
  commandFor,
  createRun,
  canRemove,
  canUpgrade,
  periodSeed,
  rewardFor,
  replayRun,
  exportRun,
  periods,
  type RunAction,
  type RunState,
  type Route,
} from '../src/run'
import { compareRuns, policyAction } from '../scripts/simulate-run'

function act(s: RunState, action: RunAction) {
  const result = advanceRun(s, action)
  if (!result.ok) throw new Error(`등반 ${s.rev} / ${s.phase} / ${action.kind} / ${result.error}`)
  return result.state
}

function reject(s: RunState, action: RunAction) {
  const snapshot = structuredClone(s)
  const result = advanceRun(s, action)
  expect(result.ok).toBe(false)
  expect(result.state).toBe(s)
  expect(s).toStrictEqual(snapshot)
}

const start = (seed = 20261226) =>
  act(createRun(seed, 'test', 'run-0.2-a.1'), { kind: 'ENROLL', tutorial: false })
const restore = (s: RunState) => {
  const copy = replayRun(exportRun(s))
  expect(copy).toStrictEqual(s)
  return copy
}

function until(s: RunState, phase: RunState['phase'], route: Route = 'BROADCAST') {
  while (s.phase !== phase && s.rev < 200) s = act(s, policyAction(s, route, null, 'greedy'))
  expect(s.phase).toBe(phase)
  return s
}

describe('등반 RNG와 첫 수업', () => {
  it('교시와 용도별 파생값을 고정하고, 수업 보상 세 장은 겹치지 않는다', () => {
    expect(periodSeed(0, 1, 'combat')).toBe(1614702472)
    expect(periodSeed(20261226, 20, 'combat')).toBe(2182808706)
    expect(periodSeed(0xffffffff, 7, 'reward')).toBe(815355276)
    expect(rewardFor(20261226, 1)).toEqual({
      cards: ['EN03', 'EN07', 'EN01'],
      rng: { state: 3500025493, calls: 0 },
    })
    expect(rewardFor(20261226, 4)).toEqual({
      cards: ['EN01', 'EN02', 'BA03'],
      rng: { state: 4135903101, calls: 3 },
    })
    expect(rewardFor(20261226, 7)).toEqual({
      cards: ['EN02', 'EN05', 'EN03'],
      rng: { state: 795839268, calls: 3 },
    })
    const observed = new Set<string>()
    for (let seed = 0; seed < 1000; seed++)
      for (const period of [4, 7] as const) {
        const { cards } = rewardFor(seed, period)
        if (new Set(cards).size !== 3 || !cards[0].startsWith('EN') || !cards[1].startsWith('EN'))
          throw new Error(`중복 또는 과목 오류 ${seed} ${period}`)
        observed.add(cards[2])
      }
    expect(observed.size).toBe(11)
  })
  it('실습 대기 저장과 건너뛰기는 첫 손패·체력·난수에 영향이 없다', () => {
    const s = act(createRun(20261226, 'test', 'run-0.2-a.1'), { kind: 'ENROLL', tutorial: true })
    expect(s).toMatchObject({ phase: 'TUTORIAL', hp: 80, decisions: [{ newSubjects: ['EN'] }], battle: null })
    expect(s.deck.map((c) => c.id)).toEqual(['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03', 'EN06'])
    expect(s.deck.every((c) => c.upgrade === 0)).toBe(true)
    reject(s, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: 0 } })
    const ready = act(restore(s), { kind: 'READY' })
    expect(ready.battle).toEqual(start().battle)
    expect(ready.battle?.hand[0]).toBe(s.reservedUid)
    expect(ready.reservedUid).toBeNull()
    reject(ready, { kind: 'READY' })
  })
  it('대표 실물 하나를 뺀 7장 중 4장 조합 35개에서 34개에 방어가 있다', () => {
    const seen = new Map<string, boolean>()
    for (let seed = 0; seed < 1000; seed++) {
      const b = start(seed).battle!
      const ids = [...b.hand, ...b.draw]
      if (
        new Set(ids).size !== 8 ||
        ids.length !== 8 ||
        b.hand.length !== 5 ||
        b.cards[b.hand[0]].id !== 'EN06'
      )
        throw new Error('첫 손 예약·보존 오류 ' + seed)
      seen.set(
        b.hand.slice(1).sort().join(),
        b.hand.some((uid) => b.cards[uid].id === 'BA02'),
      )
    }
    expect(seen.size).toBe(35)
    expect([...seen.values()].filter(Boolean)).toHaveLength(34)
  })
  it.each(['keep', 'convert'] as const)('E03 등반 저장에 대표 모드 %s를 보존한다', (mode) => {
    const s = start()
    const uid = s.battle!.hand[0]
    const played = act(s, {
      kind: 'COMBAT',
      command: { kind: 'PLAY', uid, mode, rev: 0, ...(mode === 'convert' ? { target: 'e1' } : {}) },
    })
    expect(restore(played).commands.at(-1)).toMatchObject({ command: { uid, mode } })
    const next = act(played, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: 1 } })
    expect(next.hp).toBe(mode === 'keep' ? 79 : 74)
    reject(played, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: 0 } })
  })
  it('한 턴을 더 소비해도 다음 교시의 제안은 같다', () => {
    const s = start()
    const later = act(s, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: 0 } })
    const fast = until(s, 'ROUTE'),
      slow = until(later, 'ROUTE')
    expect(slow.commands).not.toEqual(fast.commands)
    expect(slow.rewards).toEqual(fast.rewards)
    expect(slow.rewardRng).toEqual(fast.rewardRng)
  })
})

describe('시간표 진행, 영구 선택과 결과', () => {
  it.each(['NOISE', 'BROADCAST'] as const)(
    'R01 %s 모든 보상을 거절하고 완주하며 매 명령 뒤 새로고침한다',
    (route) => {
      let s = start()
      const visited = new Set<number>()
      while (s.phase !== 'RESULT' && s.rev < 200) {
        visited.add(s.period)
        const action = policyAction(s, route, null, 'greedy')
        s = restore(act(s, action))
        if (s.battle?.rev === 0) {
          expect(s.battle.student).toMatchObject({
            hp: s.hp,
            block: 0,
            dodge: 0,
            heat: 0,
            momentum: 0,
            parts: 0,
            energy: 5,
          })
          expect(s.battle.hand).toHaveLength(5)
        }
      }
      expect([...visited]).toEqual(periods)
      expect(s.deck).toHaveLength(8)
      expect(s.rewards.map((o) => [o.period, o.chosen])).toEqual([
        [1, null],
        [4, null],
        [7, null],
      ])
      expect(s.result).toEqual({ won: true })
      expect(s.stats.battles).toBe(4)
      expect(s.bonus).toBe(route === 'NOISE' ? 'none' : 'used')
      reject(s, { kind: 'EXAM' })
    },
  )
  it('R02 정예에서 두 권리를 각각 선사용해도 17교시 정비는 한 번이다', () => {
    const bonus = restore(until(start(), 'BONUS'))
    expect(bonus.rewards[2].chosen).toBeNull()
    reject(bonus, { kind: 'DEFER' })
    reject(bonus, { kind: 'SKIP_BONUS' })
    const early = restore(act(bonus, { kind: 'UPGRADE', uid: bonus.deck[0].uid }))
    expect(early).toMatchObject({ bonus: 'used', maintenance: 'available' })
    reject(early, { kind: 'UPGRADE', uid: early.deck[0].uid })
    const counsel = restore(act(early, { kind: 'UPGRADE', uid: early.deck[1].uid }))
    const study = until(counsel, 'STUDY')
    expect(study.deck.filter((c) => c.upgrade)).toHaveLength(2)
    expect(study.maintenance).toBe('used')
    reject(study, { kind: 'REMOVE', uid: study.deck[2].uid })
    expect(act(study, { kind: 'EXAM' }).period).toBe(20)
  })
  it('R02 / R03 선사용을 미룬 뒤 강화본을 복사하고 예약 원본을 제거하면 재선택을 요구한다', () => {
    const counsel = restore(until(start(), 'COUNSEL'))
    expect(counsel.maintenance).toBe('available')
    const original = counsel.deck.find((c) => c.upgrade === 1)!
    const lunch = act(counsel, { kind: 'COPY', uid: original.uid })
    const clone = lunch.deck.at(-1)!
    expect(clone).toEqual({ ...original, uid: 'r009' })
    expect(clone.uid).not.toBe(original.uid)
    expect(lunch.decisions).toEqual([{ newSubjects: ['EN'] }])
    const study = act(lunch, { kind: 'RESERVE', uid: original.uid })
    const reselect = restore(act(study, { kind: 'REMOVE', uid: original.uid }))
    expect(reselect).toMatchObject({ phase: 'RESELECT', reservedUid: null, maintenance: 'used', nextUid: 10 })
    expect(reselect.deck).toContainEqual(clone)
    reject(reselect, { kind: 'EXAM' })
    reject(reselect, { kind: 'RESERVE', uid: original.uid })
    const ready = act(reselect, { kind: 'RESERVE', uid: clone.uid })
    const exam = restore(act(ready, { kind: 'EXAM' }))
    expect(exam.reservedUid).toBeNull()
    expect(exam.battle?.hand[0]).toBe(clone.uid)
    expect(exam.battle?.cards[clone.uid].upgrade).toBe(1)
    expect(exam.battle?.cards[original.uid]).toBeUndefined()
  })
  it('R03 일반 경로 예약 카드 강화는 동일 UID를 유지하고 회복량은 최대 80이다', () => {
    const lunch = until(start(), 'LUNCH', 'NOISE')
    const uid = lunch.deck[2].uid
    expect(act(lunch, { kind: 'HEAL' }).hp).toBe(Math.min(80, lunch.hp + 12))
    expect(act({ ...lunch, hp: 77 }, { kind: 'HEAL' }).hp).toBe(80)
    const study = act(lunch, { kind: 'RESERVE', uid })
    reject(study, { kind: 'EXAM' })
    reject(study, { kind: 'FALLBACK' })
    const ready = act(study, { kind: 'UPGRADE', uid })
    const exam = act(ready, { kind: 'EXAM' })
    expect(exam.battle?.cards[uid].upgrade).toBe(1)
    expect(exam.battle!.hand.filter((id) => id === uid)).toHaveLength(1)
    expect(ready.bonus).toBe('none')
  })
  it('R03 실물이 5장이거나 마지막 공격이면 제거할 수 없고 정비 불가능 시 회복한다', () => {
    const study = until(start(), 'STUDY')
    const deck = study.deck
      .slice(0, 5)
      .map((card, i) => ({ ...card, id: i === 0 ? 'BA01' : 'BA02', upgrade: 1 as const }))
    const small = { ...study, deck, hp: 73 }
    expect(canRemove(small, deck[1].uid)).toBe(false)
    expect(canUpgrade(small, deck[0].uid)).toBe(false)
    expect(canRemove({ ...small, deck: [...deck, { ...deck[1], uid: 'r012' }] }, deck[0].uid)).toBe(false)
    expect(act(small, { kind: 'FALLBACK' })).toMatchObject({ hp: 80, maintenance: 'used' })
  })
  it('R04 제안 ID·등반·단계·rev 검증, 수락과 이동은 단일 명령이다', () => {
    const s = restore(until(start(), 'REWARD'))
    const claim = commandFor(s, { kind: 'REWARD', offerId: s.offer!.id, card: 'EN03' })
    for (const patch of [
      { runId: 'other' },
      { rev: 0 },
      { phase: 'RESULT' as const },
      { offerId: 'other' },
      { card: 'EN08' },
    ]) {
      expect(applyRun(s, { ...claim, ...patch }).ok).toBe(false)
    }
    const taken = applyRun(s, claim)
    expect(taken.ok).toBe(true)
    const after = restore(taken.state)
    expect(after.rev).toBe(s.rev + 1)
    expect(after.period).toBe(4)
    expect(after.offer).toBeNull()
    expect(after.deck.at(-1)).toEqual({ id: 'EN03', uid: 'r009', upgrade: 0 })
    expect(after.rewards[0].chosen).toBe('EN03')
    expect(applyRun(after, claim).ok).toBe(false)
  })
  it('R05 패배는 마지막 실제 공격을 남기고 같은 시드 새 등반은 진행과 보상을 초기화한다', () => {
    let s = start(0)
    while (s.phase === 'BATTLE' && s.rev < 30)
      s = act(s, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: s.battle!.rev } })
    expect(restore(s)).toMatchObject({
      phase: 'RESULT',
      hp: 0,
      result: { won: false, source: 'textbook', move: 'read' },
    })
    const again = act(createRun(s.seed, 'retry', 'run-0.2-a.1'), { kind: 'ENROLL', tutorial: false })
    expect(again.battle).toEqual(start(0).battle)
    expect(again.stats.damageTaken).toBe(0)
    expect(again.rewards).toEqual([])
    expect(again.runId).not.toBe(s.runId)
  })
})

it('대조 시드 두 개의 6개 조건, 보조 정책 한 시드의 재현과 지표 분모', () => {
  const result = compareRuns(2, 1)
  expect(result.attempts).toBe(18)
  expect(result.failures).toEqual([])
  expect(result.rows).toHaveLength(6)
  for (const row of result.rows) {
    expect(row.greedy.count).toBe(2)
    expect(row.combo?.count).toBe(1)
    expect(row.pairedGreedy?.count).toBe(1)
    if (row.firstReward !== 'EN07') expect(row.greedy.counterRate).toBeNull()
  }
})
