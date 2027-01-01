import { version } from '../../package.json'
import { readPrefs } from '../app/prefValues'
import { replayJSON } from '../persistence'
import { decodeStoredSlot, matchesTransfer, type Active, type Seat } from './device'
import { validateProfile } from './profile'
import { replaySteps } from './save'
import { due08, type Study08 } from './study08'
import { is08, is094, isProfileRun, subjects07, type Profile, type RunState } from './types'
import type { LocalValues } from './storage'

export const backupLimit = 16 * 1024 * 1024
const format = 'DaesongAscentBackup'
export const seats = [1, 2] as const
export type Receipt = { key: IDBValidKey; value: unknown }
export type Snapshot = {
  generation: string
  profile: Profile | undefined
  slots: Record<Seat, Active | null>
  receipts: Receipt[]
  local: LocalValues
}
export type Backup = {
  format: typeof format
  formatVersion: 1
  gameVersion: string
  exportedAt: string
  profile: Profile & { study: Study08 }
  slots: Snapshot['slots']
  receipts: Receipt[]
  local: {
    legacyRun: string | null
    legacyBattle: string | null
    prefs: ReturnType<typeof readPrefs> | null
    tutorial: 'done' | 'skipped' | null
  }
}
export type Verified = { data: Backup; runs: Record<Seat, RunState | null> }
export class BackupError extends Error {}
const invalid = '백업 파일을 확인할 수 없습니다.'
function ensure(ok: unknown, message = invalid): asserts ok {
  if (!ok) throw new BackupError(message)
}
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0
const number = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
function fields(input: unknown, required: string[], optional: string[] = []) {
  ensure(input && typeof input === 'object' && !Array.isArray(input))
  ensure(
    required.every((k) => Object.hasOwn(input, k)) &&
      Object.keys(input).every((k) => required.includes(k) || optional.includes(k)),
  )
}
function parse(source: string) {
  return JSON.parse(source, (key, value: unknown) => {
    ensure(!['__proto__', 'constructor', 'prototype'].includes(key))
    if (typeof value === 'number') ensure(Number.isFinite(value))
    return value
  })
}
function receiptIndex(data: Backup) {
  const { profile: p } = data
  const found = new Map<string, Record<string, unknown>>()
  for (const item of data.receipts) {
    fields(item, ['key', 'value'])
    const { key, value } = item
    ensure(Array.isArray(key) && (key.length === 3 || key.length === 4) && key[0] === p.profileId)
    const id = JSON.stringify(key)
    ensure(!found.has(id))
    const v = value as Record<string, unknown>
    const [, run, kind, subject] = key
    if (key.length === 4) {
      ensure(text(run))
      if (kind === 100 && subject === 'graduated') {
        fields(v, ['major'])
        ensure(p.graduated?.some((s) => s === v.major))
      } else {
        fields(v, ['points'])
        ensure(
          number(kind) &&
            [1, 20, 21, 40, 41, 60, 61, 80].includes(kind) &&
            subjects07.some((s) => s === subject) &&
            number(v.points) &&
            v.points <= (kind % 20 === 0 ? 2 : 1),
        )
      }
    } else if (kind === 'learning') {
      ensure(text(run))
      if (v?.forfeited === true) fields(v, ['forfeited'])
      else {
        fields(v, ['points'])
        ensure(number(v.points))
      }
    } else if (run === 'migration' && kind === '0.9.2') {
      ensure(p.study.transfer092?.origin === 'legacy' && matchesTransfer(p.study.transfer092, v))
    } else {
      fields(v, ['runId'])
      ensure(
        kind === 'once094:firstExam' &&
          (run === 1 || run === 2) &&
          p.study.firstExam094?.includes(run) &&
          text(v.runId),
      )
    }
    found.set(id, v)
  }
  function get(...parts: (string | number)[]) {
    return found.get(JSON.stringify([p.profileId, ...parts]))
  }
  ensure(!!get('migration', '0.9.2') === (p.study.transfer092?.origin === 'legacy'))
  return get
}
function verifyLedger(s: RunState, seat: Seat, p: Backup['profile'], get: ReturnType<typeof receiptIndex>) {
  const paid = get(s.runId, 'learning')
  if (is08(s) && s.phase === 'RESULT')
    ensure(paid?.forfeited === true || paid?.points === due08(s.ledger).total)
  else ensure(!paid)
  if (is094(s)) {
    const marked = p.study.firstExam094?.includes(seat)
    const earned = s.ledger.some((entry) => entry.type === 'once094:firstExam')
    ensure(!!marked === (!s.firstExamDue094 || earned))
    if (earned) ensure(get(seat, 'once094:firstExam')?.runId === s.runId)
  }
  if (isProfileRun(s)) {
    for (const m of s.milestones) ensure(get(s.runId, m.period, m.subject)?.points === m.points)
  }
}

function checkLength(bytes: number) {
  ensure(bytes > 0)
  ensure(bytes <= backupLimit, '백업 파일은 16 MiB까지 열 수 있습니다.')
}
async function pause(signal?: AbortSignal) {
  await new Promise((resolve) => setTimeout(resolve, 0))
  signal?.throwIfAborted()
}
async function decode(data: Backup, seat: Seat, get: ReturnType<typeof receiptIndex>, signal?: AbortSignal) {
  try {
    const row = data.slots[seat]
    if (row !== null) {
      fields(row, ['raw', 'runId', 'rev'])
      ensure(text(row.runId) && number(row.rev))
      ensure(text(row.raw) || (row.raw === null && seat === 1 && data.local.legacyRun !== null))
    }
    if (seat === 1 && row?.raw != null) ensure(data.local.legacyRun === null)
    const raw = row?.raw ?? (seat === 1 ? data.local.legacyRun : null)
    let replayed: RunState | undefined
    if (raw !== null) {
      ensure(text(raw))
      parse(raw)
      if (row?.raw) {
        const steps = replaySteps(raw)
        let step = steps.next()
        while (!step.done) {
          await pause(signal)
          step = steps.next()
        }
        replayed = step.value
      }
    }
    const slot = decodeStoredSlot(data.profile, row ?? undefined, seat, data.local.legacyRun, replayed)
    ensure(!slot.error && !slot.unavailable)
    if (slot.state) {
      verifyLedger(slot.state, seat, data.profile, get)
    }
    return slot.state
  } catch {
    signal?.throwIfAborted()
    throw new BackupError('저장 ' + seat + '을 확인할 수 없어 불러오기를 취소했습니다.')
  }
}

export async function verifyBackup(source: string, signal?: AbortSignal): Promise<Verified> {
  checkLength(new Blob([source]).size)
  await pause(signal)
  const data: Backup = parse(source)
  ensure(data?.format === format, '전체 백업 파일을 선택해 주세요.')
  ensure(data.formatVersion === 1, '이 버전에서는 열 수 없는 백업입니다.')
  fields(data, [
    'format',
    'formatVersion',
    'gameVersion',
    'exportedAt',
    'profile',
    'slots',
    'receipts',
    'local',
  ])
  const { profile, slots, local, receipts, gameVersion, exportedAt } = data
  ensure(
    text(gameVersion) &&
      text(exportedAt) &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(exportedAt) &&
      Number.isFinite(Date.parse(exportedAt)) &&
      new Date(exportedAt).toISOString().slice(0, 19) === exportedAt.slice(0, 19),
  )
  fields(
    profile,
    ['schema', 'profileId', 'rev', 'xp', 'study', 'gallerySeen', 'newlyAvailable'],
    ['graduations', 'graduated', 'studyNotice'],
  )
  ensure(profile.studyNotice === undefined || typeof profile.studyNotice === 'boolean')
  fields(
    profile.study,
    ['lp', 'rp', 'owned', 'discoveries', 'pending', 'claimed', 'cover', 'transfer092', 'version'],
    ['firstExam094'],
  )
  validateProfile(profile) // includes validateStudy08, discovery rights and learning tree
  fields(slots, ['1', '2'])
  fields(local, ['legacyRun', 'legacyBattle', 'prefs', 'tutorial'])
  ensure(local.tutorial === null || local.tutorial === 'done' || local.tutorial === 'skipped')
  if (local.prefs !== null) local.prefs = readPrefs(local.prefs, true)
  if (local.legacyBattle !== null) {
    ensure(text(local.legacyBattle))
    parse(local.legacyBattle)
    replayJSON(local.legacyBattle)
  }
  ensure(Array.isArray(receipts))
  const get = receiptIndex(data)
  const one = await decode(data, 1, get, signal)
  await pause(signal)
  const two = await decode(data, 2, get, signal)
  ensure(!one || !two || one.runId !== two.runId)
  return { data, runs: { 1: one, 2: two } }
}

export async function openBackup(file: File, signal: AbortSignal) {
  checkLength(file.size)
  const source = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  signal.throwIfAborted()
  return verifyBackup(source, signal)
}
export async function exportBackup(snapshot: Snapshot, signal?: AbortSignal) {
  const { profile, slots, receipts, local } = snapshot
  const now = new Date()
  const prefs = local.prefs === null ? null : readPrefs(parse(local.prefs), true)
  const source = JSON.stringify({
    format,
    formatVersion: 1,
    gameVersion: version,
    exportedAt: now.toISOString(),
    profile,
    slots,
    receipts: receipts.filter(
      ({ key }) => !Array.isArray(key) || !text(key[0]) || key[0] === profile?.profileId,
    ),
    local: { ...local, prefs, legacyRun: slots[1]?.raw != null ? null : local.legacyRun },
  })
  await verifyBackup(source, signal)
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate())
  const time = pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds())
  return { source, filename: 'DaesongAscent_Backup_' + date + '_' + time + '.json' }
}
