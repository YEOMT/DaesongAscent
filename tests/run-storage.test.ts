import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  RUN_KEY,
  advanceRun,
  commitRun,
  createRun,
  exportRun,
  loadRun,
  replayRun,
  newRunId,
  type RunSlot,
  type RunState,
} from '../src/run'
import { policyAction } from '../scripts/simulate-run'

const enrolled = () =>
  advanceRun(createRun(10, 'test', 'run-0.2-a.1'), { kind: 'ENROLL', tutorial: false }).state

function store(initial: string | null) {
  const original = { value: initial }
  const fake = {
    getItem: vi.fn((_key: string) => original.value),
    setItem: vi.fn((_key: string, data: string) => {
      original.value = data
    }),
  }
  vi.stubGlobal('localStorage', fake)
  return { original, ...fake }
}

const oneStep = (state: RunState) => advanceRun(state, policyAction(state, 'NOISE', null, 'greedy')).state
const step = (slot: RunSlot) => commitRun(slot, oneStep(slot.state!))
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('R04 / R05 등반 저장 정합성', () => {
  it('저장 시점에 확정된 제안과 고유 실물 ID를 재현하고 범위 밖 덱·체력·규칙을 거절한다', () => {
    let s = enrolled()
    while (s.phase === 'BATTLE' && s.rev < 40) s = oneStep(s)
    const raw = exportRun(s)
    expect(s.phase).toBe('REWARD')
    expect(replayRun(raw)).toStrictEqual(s)
    const data = JSON.parse(raw)
    for (const tampered of [
      { ruleset: 'lab-0.1.0' },
      { schemaVersion: 0 },
      { hp: 81 },
      { period: 21 },
      { phase: 'RESULT' },
      { rev: 1 },
      { rewardRng: { ...s.rewardRng, calls: 3 } },
      { nextUid: 1 },
      { deck: [s.deck[1], ...s.deck.slice(1)] },
      { offer: { ...s.offer, cards: ['EN01', 'EN02', 'EN03'] } },
      { commands: [{ ...s.commands[0], extra: 'unknown' }, ...s.commands.slice(1)] },
      { commands: [{ ...s.commands[0], runId: 'old' }, ...s.commands.slice(1)] },
      {
        commands: [
          s.commands[0],
          { ...s.commands[1], command: { kind: 'PLAY', rev: 0, uid: 'r008' } },
          ...s.commands.slice(2),
        ],
      },
    ])
      expect(() => replayRun(JSON.stringify({ ...data, ...tampered }))).toThrow()
  })

  it('동일 저장에서 두 탭이 명령을 동시에 보내면 Web Lock 안에서 하나만 쓴다', async () => {
    const fake = store(exportRun(enrolled()))
    let tail: Promise<unknown> = Promise.resolve()
    const request = vi.fn((_name: string, _options: LockOptions, fn: () => RunSlot | null) => {
      tail = tail.then(fn)
      return tail
    })
    vi.stubGlobal('navigator', { locks: { request } })
    const left = loadRun(),
      right = loadRun()
    const [first, second] = await Promise.all([step(left), step(right)])
    expect(first?.state?.rev).toBe(left.state!.rev + 1)
    expect(second).toBeNull()
    expect(request).toHaveBeenCalledTimes(2)
    expect(request).toHaveBeenCalledWith(RUN_KEY, { mode: 'exclusive' }, expect.any(Function))
    expect(fake.setItem).toHaveBeenCalledExactlyOnceWith(RUN_KEY, first!.raw)
    expect(loadRun().state).toEqual(first?.state)
  })

  it('잠금 지원이 없어도 저장 직전 바뀐 runId와 구버전 명령을 거절한다', async () => {
    vi.stubGlobal('navigator', {})
    const fake = store(exportRun(enrolled()))
    const old = loadRun()
    expect(await commitRun(old, old.state!)).toBeNull()
    const retry = createRun(old.state!.seed, newRunId(), 'run-0.2-a.1')
    fake.original.value = exportRun(retry)
    expect(await step(old)).toBeNull()
    expect(fake.setItem).not.toHaveBeenCalled()
    expect(loadRun().state).toStrictEqual(retry)
  })

  it('손상 원본은 사용자 확인 전까지 보존하고 다른 탭에서 바뀌면 교체를 중단한다', async () => {
    const fake = store('{')
    const slot = loadRun()
    expect(slot.raw).toBe('{')
    expect(slot.state).toBeNull()
    expect(slot.error).toBeTruthy()
    expect(fake.setItem).not.toHaveBeenCalled()
    fake.original.value = '{}'
    expect(await commitRun(slot, enrolled())).toBeNull()
    expect(fake.original.value).toBe('{}')
    expect((await commitRun(loadRun(), enrolled()))?.state).toEqual(enrolled())
  })

  it('저장 권한이 없으면 쓰지 않고 같은 세션에서만 진행한다', async () => {
    const fake = store('original')
    fake.getItem.mockImplementation(() => {
      throw new DOMException('차단', 'SecurityError')
    })
    const slot = loadRun()
    expect(slot.unavailable).toBe(true)
    const next = await commitRun(slot, enrolled())
    expect((await step(next!))?.state?.rev).toBe(2)
    expect(fake.setItem).not.toHaveBeenCalled()
    expect(fake.original.value).toBe('original')
  })

  it('할당량 초과 시 메모리에 최신 진행을 유지하고 이전 원본은 보존한다', async () => {
    const saved = exportRun(enrolled())
    const fake = store(saved)
    fake.setItem.mockImplementation(() => {
      throw new DOMException('초과', 'QuotaExceededError')
    })
    const slot = await step(loadRun())
    expect(slot).toMatchObject({ unavailable: true, state: { rev: 2 } })
    expect((await step(slot!))?.state?.rev).toBe(3)
    expect(fake.original.value).toBe(saved)
  })
})
