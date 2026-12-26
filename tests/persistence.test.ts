import { afterEach, describe, expect, it, vi } from 'vitest'
import { labConfig, replay, type Command } from '../src/core'
import {
  advance,
  createRecord,
  exportJSON,
  loadRecord,
  replayJSON,
  saveRecord,
  SAVE_KEY,
  type BattleRecord,
} from '../src/persistence'

function roundTrip(record: BattleRecord): BattleRecord {
  const restored = replayJSON(exportJSON(record))
  expect(restored).toStrictEqual(record)
  expect(replay(restored.config, restored.commands)).toStrictEqual(record.state)
  return restored
}

function step(record: BattleRecord, command: Command) {
  const before = roundTrip(record)
  const result = advance(before, command)
  if (!result.ok) throw new Error(result.error)
  expect(before).toStrictEqual(record)
  expect(result.record.events).toStrictEqual([...before.events, ...result.events])
  expect(result.record.commands).toHaveLength(before.commands.length + 1)
  return roundTrip(result.record)
}

describe('A09 매 명령 직전과 직후의 저장과 사건 재현', () => {
  it('검증용 내보내기에는 재현과 무관한 입력 메타데이터를 남기지 않는다', () => {
    const start = createRecord(labConfig('PARTS'))
    const command = {
      kind: 'PLAY',
      rev: 0,
      uid: start.state.hand[0],
      spend: 0,
      target: 'e1',
      client: 'not-for-export',
    } as const
    const next = step(start, command)
    expect(exportJSON(next)).not.toContain('not-for-export')
    expect(next.commands[0]).toEqual({ kind: 'PLAY', rev: 0, uid: command.uid, spend: 0, target: 'e1' })
  })

  it('방어 증폭 후 방출하면 돌진과 복제의 실피해 합계를 보존한다', () => {
    let record = createRecord(labConfig('WALL'))
    const [arch, amplify, release] = record.state.hand
    record = step(record, { kind: 'PLAY', uid: arch, rev: 0 })
    record = step(record, { kind: 'PLAY', uid: amplify, rev: 1 })
    record = step(record, { kind: 'PLAY', uid: release, rev: 2, target: 'e1' })
    record = step(record, { kind: 'END_TURN', rev: 3 })
    expect(record.stats).toEqual({ damageTaken: 24, maxHit: 34, cardsPlayed: 3 })
    expect(record.state.student.hp).toBe(56)
  })

  it.each([45, 46])('체력 %i 실험의 지불액과 실제 받은 피해를 구분한다', (hp) => {
    let record = createRecord(labConfig('THRESHOLD', hp))
    const [fission, pump, spike] = record.state.hand
    record = step(record, { kind: 'PLAY', uid: fission, rev: 0, target: 'e1' })
    record = step(record, { kind: 'PLAY', uid: pump, rev: 1 })
    record = step(record, { kind: 'PLAY', uid: spike, rev: 2, target: 'e1' })
    record = step(record, { kind: 'END_TURN', rev: 3 })
    expect(record.stats).toEqual({ damageTaken: 4, maxHit: hp === 45 ? 60 : 30, cardsPlayed: 3 })
    expect(record.state.student.hp).toBe(hp - 9)
  })

  it('부품 사용 직후 승리와 거부된 재입력을 구분한다', () => {
    const start = createRecord(labConfig('PARTS'))
    const command: Command = { kind: 'PLAY', rev: 0, uid: start.state.hand[0], spend: 2, target: 'e1' }
    const won = step(start, command)
    expect(won.state.phase).toBe('WON')
    const json = exportJSON(won)
    expect(advance(won, command)).toEqual({ ok: false, error: 'PHASE' })
    expect(exportJSON(won)).toBe(json)
    expect(won.events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
  })

  it('시드 0에서 여러 셔플과 패배를 명령열만으로도 재현한다', () => {
    let record = createRecord({ deck: 'PE', encounter: 'BROADCAST', seed: 0 })
    for (let rev = 0; rev < 20 && record.state.phase === 'PLAYER'; rev++) {
      record = step(record, { kind: 'END_TURN', rev })
    }
    expect(record.state.phase).toBe('LOST')
    expect(record.stats.damageTaken).toBe(80)
    expect(record.events.filter((e) => e.type === 'SHUFFLE').length).toBeGreaterThan(1)
    const trace = JSON.stringify({ config: record.config, commands: record.commands })
    expect(replayJSON(trace, true)).toStrictEqual(record)
    expect(() => replayJSON(trace)).toThrow()
  })
})

function storage(raw: string | null) {
  const fake = {
    getItem: vi.fn(() => raw),
    setItem: vi.fn((_key: string, value: string) => {
      raw = value
    }),
  }
  vi.stubGlobal('localStorage', fake)
  return fake
}

describe('A10 저장 거부와 원본 유지', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })
  const start = createRecord(labConfig('WALL'))

  it('지정된 키 하나만 쓰고 이어하기에는 이벤트를 다시 확정하지 않는다', () => {
    const fake = storage(null)
    expect(loadRecord()).toEqual({ record: null, raw: null, error: null, unavailable: false })
    expect(saveRecord(start)).toBe(true)
    expect(loadRecord().record).toStrictEqual(start)
    expect(fake.setItem).toHaveBeenCalledExactlyOnceWith(SAVE_KEY, exportJSON(start))
    expect(fake.getItem.mock.calls).toEqual([[SAVE_KEY], [SAVE_KEY]])
    expect(Object.keys(JSON.parse(exportJSON(start))).sort()).toEqual([
      'commands',
      'config',
      'ruleset',
      'schemaVersion',
      'state',
      'stats',
    ])
  })

  it('접근 차단과 용량 부족 시에도 메모리 전투를 진행한다', () => {
    const fake = storage('원본')
    fake.getItem.mockImplementationOnce(() => {
      throw new DOMException('차단', 'SecurityError')
    })
    fake.setItem.mockImplementation(() => {
      throw new DOMException('용량 초과', 'QuotaExceededError')
    })
    expect(loadRecord().unavailable).toBe(true)
    expect(saveRecord(start)).toBe(false)
    const continued = step(start, { kind: 'END_TURN', rev: 0 })
    expect(continued.state.turn).toBe(2)
    expect(saveRecord(continued)).toBe(false)
    expect(loadRecord().raw).toBe('원본')
  })

  const { config, state } = start
  const withState = (patch: object) => exportJSON({ ...start, state: { ...state, ...patch } })
  const withCommand = (command: object) =>
    JSON.stringify({ ...JSON.parse(withState({ rev: 1 })), commands: [command] })
  const cases: [string, string][] = [
    ['빈 문자열', ''],
    ['손상 JSON', '{'],
    ['배열', '[]'],
    ['규칙판', exportJSON({ ...start, ruleset: '미지원' })],
    ['저장 형식', JSON.stringify({ ...start, schemaVersion: 2 })],
    ['시드', exportJSON({ ...start, config: { ...config, seed: -1 } })],
    ['실험 변경', exportJSON({ ...start, config: { ...config, deck: 'PE' } })],
    ['중복 실물', withState({ hand: [state.hand[1], ...state.hand.slice(1)] })],
    ['미등록 실물', withState({ hand: ['c99', ...state.hand.slice(1)] })],
    ['미등록 원형', withState({ cards: { ...state.cards, c01: { id: 'ADMIN' } } })],
    ['패턴', withState({ enemies: [{ ...state.enemies[0], index: 99 }, state.enemies[1]] })],
    ['다음 난수', withState({ rngState: state.rngState + 1 })],
    ['체력', withState({ student: { ...state.student, hp: -1 } })],
    ['rev', withState({ rev: 1 })],
    ['통계', exportJSON({ ...start, stats: { ...start.stats, maxHit: 99 } })],
    ['오래된 명령', withCommand({ kind: 'END_TURN', rev: 1 })],
    ['무효 명령', withCommand({ kind: 'PLAY', rev: 0, uid: 'missing' })],
    ['미등록 필드', withCommand({ kind: 'END_TURN', rev: 0, extra: 'unused' })],
  ]
  it.each(cases)('%s 오류를 알리고 원본 내보내기를 허용한다', (_name, raw) => {
    const fake = storage(raw)
    const loaded = loadRecord()
    expect(loaded.record).toBeNull()
    expect(loaded.raw).toBe(raw)
    expect(loaded.error).toBeTruthy()
    expect(fake.setItem).not.toHaveBeenCalled()
  })
})
