import { describe, expect, it } from 'vitest'
import { policyAction } from '../scripts/simulate-run'
import { visitorSlots } from '../src/content/visitors'
import {
  advanceRun,
  createRun,
  exportRun,
  replayRun,
  rewardFor,
  rulesA,
  type Route,
  type RunAction,
  type RunState,
} from '../src/run'
import { afterSchool } from '../src/run/afterSchool'

function act(s: RunState, action: RunAction) {
  const step = advanceRun(s, action)
  if (!step.ok) throw new Error(`${s.period}교시 ${s.phase} / ${action.kind} / ${step.error}`)
  return step.state
}

function enroll(seed: number, tutorial = false) {
  return act(createRun(seed, 'after', rulesA), { kind: 'ENROLL', course: 'afterSchool', tutorial })
}

function restore(s: RunState) {
  const restored = replayRun(exportRun(s))
  expect(restored).toStrictEqual(s)
  return restored
}

function until(s: RunState, phase: RunState['phase'], route: Route) {
  while (s.phase !== phase && s.phase !== 'RESULT' && s.rev < 200)
    s = act(s, policyAction(s, route, null, 'greedy'))
  expect(s.phase).toBe(phase)
  return s
}

describe('방과 후 코스', () => {
  it.each([
    [0, 'BROOM', 'COMIC', 'SIGN', 'HUSTLER'],
    [3, 'TORN_BOOK', 'HORNET', 'SIGN', 'TAXI'],
    [4, 'CLEAT', 'SIGN', 'COMIC', 'SENIOR'],
    [8, 'BROOM', 'POLLOCK', 'COMIC', 'TAXI'],
  ] as const)('시드 %i의 시간표가 두 갈림길의 실제 적 편성과 일치한다', (seed, one, four, CAMPUS, STREET) => {
    expect(afterSchool(seed)).toEqual({ one, four, CAMPUS, STREET })
    const first = enroll(seed)
    expect(first.battle?.config.encounter).toBe(one)
    expect(first.battle?.enemies.map((e) => e.id)).toEqual(visitorSlots[one])
    const second = act(until(first, 'REWARD', 'CAMPUS'), { kind: 'REWARD', offerId: 'after-1', card: null })
    expect(second.battle?.config.encounter).toBe(four)
    expect(second.battle?.enemies.map((e) => e.id)).toEqual(visitorSlots[four])
    const fork = restore(until(second, 'ROUTE', 'CAMPUS'))
    for (const [route, foe] of [
      ['CAMPUS', CAMPUS],
      ['STREET', STREET],
    ] as const) {
      const third = act(fork, { kind: 'ROUTE', route })
      expect(third.battle?.config.encounter).toBe(foe)
      expect(third.battle?.enemies.map((e) => e.id)).toEqual(visitorSlots[foe])
    }
  })

  it('교내 경로는 4교시와 겹치지 않고 실습을 거쳐도 첫 손패와 보상 난수가 같다', () => {
    for (let seed = 0; seed < 256; seed++) {
      const { four, CAMPUS } = afterSchool(seed)
      expect(CAMPUS).not.toBe(four)
    }
    const seed = 0xffffffff
    const direct = enroll(seed)
    const tutorial = restore(enroll(seed, true))
    expect(act(tutorial, { kind: 'READY' }).battle).toStrictEqual(direct.battle)
    const regular = act(createRun(seed, 'regular', rulesA), { kind: 'ENROLL', tutorial: false })
    expect(direct.battle?.hand).toEqual(regular.battle?.hand)
    expect(direct.rewardRng).toEqual(regular.rewardRng)
  })

  it('수강한 코스와 다른 경로는 명령과 저장 기록 모두 거부한다', () => {
    const regular = act(createRun(0, 'regular', rulesA), { kind: 'ENROLL', tutorial: false })
    for (const [s, valid, invalid] of [
      [regular, 'NOISE', ['STREET', 'CAMPUS']],
      [enroll(0), 'CAMPUS', ['NOISE', 'BROADCAST']],
    ] as const) {
      const fork = until(s, 'ROUTE', valid)
      const next = act(fork, { kind: 'ROUTE', route: valid })
      for (const route of invalid) {
        const rejected = advanceRun(fork, { kind: 'ROUTE', route })
        expect(rejected.ok).toBe(false)
        expect(rejected.state).toBe(fork)
        const tampered = JSON.parse(exportRun(next))
        tampered.commands.at(-1).route = route
        expect(() => replayRun(JSON.stringify(tampered))).toThrow(/명령/)
      }
      const swapped = JSON.parse(exportRun(next))
      if (s.course) delete swapped.course
      else swapped.course = 'afterSchool'
      expect(() => replayRun(JSON.stringify(swapped))).toThrow()
    }
  })

  it.each(['CAMPUS', 'STREET'] as const)(
    '%s 완주 시 7교시 정예 보너스와 일반 정비를 구분해 복구한다',
    (route) => {
      let s = restore(enroll(0))
      const stages = new Set<RunState['phase']>()
      while (s.phase !== 'RESULT' && s.rev < 200) {
        stages.add(s.phase)
        if (s.phase === 'REWARD') {
          const { cards, rng } = rewardFor(s.seed, s.period as 1 | 4 | 7)
          expect(s.offer?.cards).toEqual(cards)
          expect(s.rewardRng).toEqual(rng)
        }
        if (s.phase === 'BONUS') expect(s.bonus).toBe('pending')
        if (s.phase === 'EARLY') expect(s).toMatchObject({ bonus: 'used', maintenance: 'available' })
        const next = act(s, policyAction(s, route, null, 'greedy'))
        s = next.phase !== s.phase || next.battle?.rev === 1 ? restore(next) : next
      }
      expect(s).toMatchObject({
        phase: 'RESULT',
        result: { won: true },
        course: 'afterSchool',
        route,
        period: 20,
        stats: { battles: 4 },
        maintenance: 'used',
      })
      expect(s.rewards.map((o) => [o.period, o.chosen])).toEqual([
        [1, null],
        [4, null],
        [7, null],
      ])
      const elite = route === 'STREET'
      expect(stages.has('BONUS')).toBe(elite)
      expect(stages.has('EARLY')).toBe(elite)
      expect(s.bonus).toBe(elite ? 'used' : 'none')
      expect(s.deck.filter((c) => c.upgrade).map((c) => c.id)).toEqual(elite ? ['BA01', 'EN06'] : ['EN06'])
    },
  )

  it('첫 교시에서 패배한 기록에도 공격자와 마지막 행동이 남는다', () => {
    let s = enroll(0)
    while (s.phase === 'BATTLE' && s.rev < 40)
      s = act(s, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: s.battle!.rev } })
    expect(restore(s)).toMatchObject({
      phase: 'RESULT',
      hp: 0,
      period: 1,
      result: { won: false, source: 'broom', move: expect.stringMatching(/^(sweep|dust)$/) },
    })
  })
})
