import {
  applyCommand,
  createBattle,
  decks,
  encounters,
  labConfig,
  ruleset,
  type BattleConfig,
  type CombatEvent,
  type CombatState,
  type Command,
  type ErrorCode,
} from '../core'

import { localKeys } from '../run/storage'
export const SAVE_KEY = localKeys.legacyBattle

type Stats = {
  damageTaken: number
  maxHit: number
  cardsPlayed: number
}

export type BattleRecord = {
  schemaVersion: 1
  ruleset: string
  config: BattleConfig
  state: CombatState
  commands: readonly Command[]
  stats: Stats
  events: readonly CombatEvent[]
}

export function createRecord(config: BattleConfig): BattleRecord {
  const state = createBattle(config)
  return {
    schemaVersion: 1,
    ruleset,
    config: state.config,
    state,
    commands: [],
    events: [],
    stats: { damageTaken: 0, maxHit: 0, cardsPlayed: 0 },
  }
}

function tally(stats: Stats, events: readonly CombatEvent[]) {
  for (const event of events) {
    if (event.type === 'CARD_PLAYED') stats.cardsPlayed++
    if (event.type !== 'DAMAGE') continue
    // Keep HP paid as a card cost separate from damage received.
    if (event.target === 'student') stats.damageTaken += event.damage
    if (event.source === 'student') stats.maxHit = Math.max(stats.maxHit, event.raw)
  }
}

type AdvanceResult =
  | { ok: true; record: BattleRecord; events: readonly CombatEvent[] }
  | { ok: false; error: ErrorCode }

// Keep incidental UI metadata out of exported command traces.
function snapshot(command: Command): Command {
  const { kind, rev } = command
  if (kind === 'END_TURN' || kind === 'TRADE092') return { kind, rev }
  if (kind === 'PAINT') return { kind, rev, color: command.color }
  if (kind === 'RELIC_USE') return { kind, rev, id: command.id, uids: [...command.uids] }
  if (kind === 'DISCARD') return { kind, rev, uids: [...command.uids] }
  if (kind === 'HOLD' || kind === 'CHOOSE') return { kind, rev, uid: command.uid }
  if (kind === 'EXCHANGE') return command.uid === undefined ? { kind, rev } : { kind, rev, uid: command.uid }
  const { uid, target, spend, mode, targetUid, waive } = command
  return {
    kind,
    rev,
    uid,
    ...(command.repeat091 ? { repeat091: true } : {}),
    ...(mode === undefined ? {} : { mode }),
    ...(targetUid === undefined ? {} : { targetUid }),
    ...(target === undefined ? {} : { target }),
    ...(spend === undefined ? {} : { spend }),
    ...(waive === undefined ? {} : { waive }),
  }
}

export function advance(record: BattleRecord, command: Command): AdvanceResult {
  const result = applyCommand(record.state, command)
  if (!result.ok) return { ok: false, error: result.error }
  const stats = { ...record.stats }
  tally(stats, result.events)
  return {
    ok: true,
    events: result.events,
    record: {
      ...record,
      state: result.state,
      stats,
      commands: [...record.commands, snapshot(command)],
      events: [...record.events, ...result.events],
    },
  }
}

// The event log is derived from the commands on load, not trusted as input.
export function exportJSON(record: BattleRecord): string {
  const { schemaVersion, ruleset, config, state, commands, stats } = record
  return JSON.stringify({ schemaVersion, ruleset, config, state, commands, stats })
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Compare against a known, finite JSON tree. Object key order is immaterial,
// whereas pile order, array lengths, absent fields and numeric types matter.
function matches(input: unknown, expected: unknown): boolean {
  if (input === expected) return true
  if (Array.isArray(expected)) {
    return (
      Array.isArray(input) &&
      input.length === expected.length &&
      expected.every((item, i) => matches(input[i], item))
    )
  }
  if (!isObject(expected) || !isObject(input)) return false
  const keys = Object.keys(expected)
  return (
    Object.keys(input).length === keys.length &&
    keys.every((key) => Object.hasOwn(input, key) && matches(input[key], expected[key]))
  )
}

function isConfig(c: unknown): c is BattleConfig {
  if (
    !isObject(c) ||
    typeof c.seed !== 'number' ||
    !Number.isInteger(c.seed) ||
    c.seed < 0 ||
    c.seed > 0xffffffff ||
    typeof c.deck !== 'string' ||
    !Object.hasOwn(decks, c.deck) ||
    typeof c.encounter !== 'string' ||
    !Object.hasOwn(encounters, c.encounter)
  )
    return false
  if (c.lab === 'WALL' || c.lab === 'PARTS') return matches(c, labConfig(c.lab))
  if (c.lab === 'THRESHOLD') return (c.hp === 45 || c.hp === 46) && matches(c, labConfig(c.lab, c.hp))
  return matches(c, { deck: c.deck, encounter: c.encounter, seed: c.seed })
}

function isCommand(c: unknown, rev: number): c is Command {
  if (!isObject(c) || c.rev !== rev) return false
  if (c.kind === 'END_TURN') return Object.keys(c).length === 2
  return (
    c.kind === 'PLAY' &&
    typeof c.uid === 'string' &&
    (!('target' in c) || typeof c.target === 'string') &&
    (!('spend' in c) || Number.isInteger(c.spend)) &&
    Object.keys(c).every((k) => ['kind', 'rev', 'uid', 'target', 'spend'].includes(k))
  )
}

/** The CLI also accepts a minimal { config, commands } trace. Saves must always
 * contain a complete snapshot, validated against the entire replay. */
export function replayJSON(raw: string, allowTrace = false): BattleRecord {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('저장 파일이 올바른 JSON 형식이 아닙니다.')
  }
  if (!isObject(data)) throw new Error('저장 파일 구조가 잘못됐습니다.')
  const trace = allowTrace && Object.keys(data).length === 2 && 'config' in data && 'commands' in data
  if (!trace && (data.schemaVersion !== 1 || data.ruleset !== ruleset)) {
    throw new Error('지원하지 않는 저장 버전 또는 전투 규칙입니다.')
  }
  if (!isConfig(data.config)) throw new Error('시드나 전투 시작 설정이 잘못됐습니다.')
  if (
    !Array.isArray(data.commands) ||
    (!trace && (!isObject(data.state) || data.state.rev !== data.commands.length))
  ) {
    throw new Error('저장된 진행 단계와 명령 수가 다릅니다.')
  }
  const record = createRecord(data.config)
  const events: CombatEvent[] = []
  const commands: Command[] = []
  for (const command of data.commands) {
    const rev = record.state.rev
    if (!isCommand(command, rev)) throw new Error(`${rev + 1}번째 명령 형식이 잘못됐습니다.`)
    const result = applyCommand(record.state, command)
    if (!result.ok) throw new Error(`${rev + 1}번째 명령을 재현할 수 없습니다 (${result.error}).`)
    record.state = result.state
    tally(record.stats, result.events)
    commands.push(command)
    events.push(...result.events)
  }
  if (
    !trace &&
    (Object.keys(data).length !== 6 ||
      !matches(data.state, record.state) ||
      !matches(data.stats, record.stats))
  ) {
    throw new Error('저장된 카드, 전투 상태 또는 통계가 재현 결과와 다릅니다.')
  }
  return { ...record, commands, events }
}

export type LoadResult = {
  record: BattleRecord | null
  raw: string | null
  error: string | null
  unavailable: boolean
}

export function loadRecord(): LoadResult {
  let raw
  try {
    raw = localStorage.getItem(SAVE_KEY)
  } catch {
    return { record: null, raw: null, error: null, unavailable: true }
  }
  try {
    return { record: raw === null ? null : replayJSON(raw), raw, error: null, unavailable: false }
  } catch (reason) {
    const error = reason instanceof Error ? reason.message : '전투 기록을 복구할 수 없습니다.'
    return { record: null, raw, error, unavailable: false }
  }
}

// Only call on explicit initialization or successful input. A failed write
// leaves the old value and the app's in-memory record intact.
export function saveRecord(record: BattleRecord): boolean {
  try {
    localStorage.setItem(SAVE_KEY, exportJSON(record))
    return true
  } catch {
    return false
  }
}
