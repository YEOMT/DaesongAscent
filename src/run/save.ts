import { localKeys } from './storage'
import { blankStudy08, blankStudy092 } from './study08'
import {
  rulesA,
  rulesB,
  rulesC,
  rules03,
  rules04,
  rules05,
  rules06,
  rules071,
  rules08,
  rules091,
  rules092,
  rules093,
  rules094,
  type Run092,
  rules09,
  rules07,
  isProfileRun,
  type Run04,
} from './types'
import {
  applyRun,
  createRun,
  start04,
  start05,
  start06,
  start07,
  start071,
  start08,
  start09,
  start091,
  start092,
  start093,
  start094,
} from './engine'
import { blankProfile } from './profile'
import type { RunState } from './types'

export const RUN_KEY = localKeys.legacyRun
export type RunSlot = {
  state: RunState | null
  raw: string | null
  error: string | null
  unavailable: boolean
}

/** The identifier is independent of the seed. A retry is a new writer. */
export function newRunId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join(
    '',
  )
}

export function exportRun(state: RunState): string {
  // The current log is fully derived. All other fields are independently
  // checked against the reconstructed snapshot before the UI can resume.
  return JSON.stringify({ ...state, events: undefined })
}

function object(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function matches(x: unknown, expected: unknown): boolean {
  if (x === expected) return true
  if (Array.isArray(expected))
    return Array.isArray(x) && x.length === expected.length && expected.every((v, i) => matches(x[i], v))
  if (!object(x) || !object(expected)) return false
  const keys = Object.keys(expected)
  return (
    Object.keys(x).length === keys.length &&
    keys.every((k) => Object.hasOwn(x, k) && matches(x[k], expected[k]))
  )
}

export function replayRun(raw: string): RunState {
  const steps = replaySteps(raw)
  let result = steps.next()
  while (!result.done) result = steps.next()
  return result.value
}
// Long imports can yield to the cancel button without using a second reducer.
export function* replaySteps(raw: string): Generator<void, RunState> {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('등반 기록의 JSON 형식이 잘못됐습니다.')
  }
  if (
    !object(data) ||
    data.schemaVersion !== 1 ||
    (data.ruleset !== rulesA &&
      data.ruleset !== rulesB &&
      data.ruleset !== rulesC &&
      data.ruleset !== rules03 &&
      data.ruleset !== rules04 &&
      data.ruleset !== rules05 &&
      data.ruleset !== rules06 &&
      data.ruleset !== rules07 &&
      data.ruleset !== rules071 &&
      data.ruleset !== rules08 &&
      data.ruleset !== rules09 &&
      data.ruleset !== rules091 &&
      data.ruleset !== rules092 &&
      data.ruleset !== rules093 &&
      data.ruleset !== rules094)
  )
    throw new Error('지원하지 않는 등반 저장 버전 또는 규칙판입니다.')
  if (
    typeof data.seed !== 'number' ||
    typeof data.runId !== 'string' ||
    !Array.isArray(data.commands) ||
    data.rev !== data.commands.length
  )
    throw new Error('등반 시작 정보나 명령 수가 잘못됐습니다.')
  const source = data as unknown as Run04
  let s: RunState =
    data.ruleset === rules092 || data.ruleset === rules093 || data.ruleset === rules094
      ? (data.ruleset === rules094 ? start094 : data.ruleset === rules093 ? start093 : start092)(
          data.seed,
          data.runId,
          {
            ...blankProfile(source.profileId),
            study: {
              ...blankStudy092(),
              ...(data.ruleset === rules094 && !data.firstExamDue094
                ? { firstExam094: [data.seat091 as 1 | 2] }
                : {}),
              owned: data.learned as string[],
              transfer092: data.transfer092 as Run092['transfer092'],
            },
          },
          source.mode,
          data.seat091 as 1 | 2,
        )
      : data.ruleset === rules091
        ? start091(
            data.seed,
            data.runId,
            {
              ...blankProfile(source.profileId),
              study: { ...blankStudy08(), owned: data.learned as string[] },
            },
            source.mode,
            data.seat091 as 1 | 2,
          )
        : data.ruleset === rules08 || data.ruleset === rules09
          ? (data.ruleset === rules09 ? start09 : start08)(
              data.seed,
              data.runId,
              {
                ...blankProfile(source.profileId),
                study: { ...blankStudy08(), owned: data.learned as string[] },
              },
              source.mode,
            )
          : data.ruleset === rules04 ||
              data.ruleset === rules05 ||
              data.ruleset === rules06 ||
              data.ruleset === rules07 ||
              data.ruleset === rules071
            ? (data.ruleset === rules071
                ? start071
                : data.ruleset === rules07
                  ? start07
                  : data.ruleset === rules06
                    ? start06
                    : data.ruleset === rules05
                      ? start05
                      : start04)(
                data.seed,
                data.runId,
                {
                  ...blankProfile(source.profileId),
                  xp: source.previousXp,
                  newlyAvailable: source.priorityIds,
                },
                source.mode,
              )
            : createRun(data.seed, data.runId, data.ruleset)
  for (const command of data.commands) {
    const step = applyRun(s, command)
    if (!step.ok) throw new Error(`등반 명령 ${s.rev + 1}번을 재현할 수 없습니다. ${step.error}`)
    s = step.state
    if (s.rev % 24 === 0) yield
  }
  if (!matches(data, JSON.parse(exportRun(s)))) throw new Error('등반 상태가 명령 재현 결과와 다릅니다.')
  return s
}

export function loadRun(): RunSlot {
  let raw
  try {
    raw = localStorage.getItem(RUN_KEY)
  } catch {
    return { state: null, raw: null, unavailable: true, error: null }
  }
  return decodeLegacy(raw)
}
export function decodeLegacy(raw: string | null): RunSlot {
  try {
    const state = raw === null ? null : replayRun(raw)
    if (state && isProfileRun(state)) throw Error('기기 프로필에서 새 규칙판을 열어 주세요.')
    return { state, raw, unavailable: false, error: null }
  } catch (error) {
    return {
      state: null,
      raw,
      unavailable: false,
      error: error instanceof Error ? error.message : '등반 기록을 복구할 수 없습니다.',
    }
  }
}

/** Call only on accepted input or an explicitly confirmed new run.
 * Compare the entire original value (including runId, rev and corrupt bytes)
 * inside the lock. null means another tab won and the UI must stop. */
export function writeRun(slot: RunSlot, next: RunState): RunSlot | null {
  if (isProfileRun(next)) return null
  if (slot.state?.runId === next.runId && next.rev !== slot.state.rev + 1) return null
  const memory: RunSlot = { state: next, raw: slot.raw, error: null, unavailable: true }
  const raw = exportRun(next)

  try {
    if (slot.unavailable && slot.raw === null) return memory
    const current = localStorage.getItem(RUN_KEY)
    if (current !== slot.raw) return null
    localStorage.setItem(RUN_KEY, raw)
    return { state: next, raw, error: null, unavailable: false }
  } catch {
    return memory
  }
}
export async function commitRun(slot: RunSlot, next: RunState): Promise<RunSlot | null> {
  const write = () => writeRun(slot, next)
  try {
    if (typeof navigator !== 'undefined' && navigator.locks)
      return await navigator.locks.request(RUN_KEY, { mode: 'exclusive' }, write)
  } catch {
    /* Some private or file contexts prohibit Web Locks. */
  }
  return write()
}
