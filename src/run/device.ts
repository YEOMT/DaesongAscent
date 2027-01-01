import {
  applyStudy08,
  blankStudy092,
  migrateStudy092,
  discover08,
  due08,
  type StudyAction08,
} from './study08'
import type { Transfer092 } from './unlock08'
import { migrateRun08 } from './progress08'
import { canCraft05, fusionOptions05 } from './pool05'
import {
  applyRun,
  start04,
  start05,
  start06,
  start07,
  start071,
  start08,
  start09,
  start092,
  start093,
  start094,
  start091,
} from './engine'
import { blankProfile, fullXp07, openedAt, settlement, validateProfile } from './profile'
import { stores, database, Changed, storageOffline, bootStorage } from './storage'
import {
  RUN_KEY,
  writeRun,
  decodeLegacy,
  exportRun,
  loadRun,
  newRunId,
  replayRun,
  type RunSlot,
} from './save'
import {
  isProfileRun,
  isPageRun,
  is06,
  is071,
  is08,
  is09,
  is092,
  is091,
  is07,
  subjects07,
  subjects06,
  is05,
  isC,
  subjects,
  subjects05,
  type Profile,
  type RunState,
} from './types'

const name = database
const key = 'current'
// Keep the validated v1 record in place as slot 1. No destructive rewrite
// of previous runs or copies diverging from an older activeRun/current.
export type Seat = 1 | 2
export const activeKey = (seat: Seat) => (seat === 1 ? key : 'slot2')
export type Active = { raw: string | null; runId: string; rev: number }
export type Device = {
  seat: Seat
  other?: { active?: Active; slot: RunSlot }
  profile: Profile
  active?: Active
  slot: RunSlot
  unavailable: boolean
  profileError?: string
}
export function freshProfile() {
  return { ...blankProfile(newRunId()), study: { ...blankStudy092(), firstExam094: [] } } satisfies Profile
}
export function forfeit(tx: IDBTransaction, profileId: string, previous: RunState | null) {
  if (previous && is08(previous) && previous.phase !== 'RESULT')
    tx.objectStore('receipts').add({ forfeited: true }, [profileId, previous.runId, 'learning'])
}
class InvalidProfile extends Error {}

const migrationKey092 = (id: string) => [id, 'migration', '0.9.2']
export function matchesTransfer(t: Transfer092 | undefined, v: unknown) {
  return (
    !!t &&
    !!v &&
    typeof v === 'object' &&
    Object.keys(v).length === 5 &&
    Object.entries(t).every(([key, value]) => Object.hasOwn(v, key) && v[key as keyof typeof v] === value)
  )
}

// All writers acquire the same three stores. The browser serializes overlapping
// read/write transactions across tabs, including initial profile creation.
function transact<T>(
  seat: Seat,
  fn: (
    profile: Profile,
    active: Active | undefined,
    tx: IDBTransaction,
    other?: Active,
    settled?: boolean,
  ) => T,
  receipt?: IDBValidKey,
): Promise<T> {
  return stores<T>((tx, done, stop) => {
    const profiles = tx.objectStore('profile')
    const first = profiles.get(key)
    const other = tx.objectStore('activeRun').get(activeKey(seat === 1 ? 2 : 1))
    const second = tx.objectStore('activeRun').get(activeKey(seat))
    // Read the old receipt under the same write lock. A restored run may
    // still advance or be replaced, but cannot mint a second settlement.
    const prior = receipt ? tx.objectStore('receipts').get(receipt) : undefined
    const ready = prior ?? second
    ready.onsuccess = () => {
      try {
        if (first.result === undefined) {
          if (second.result !== undefined || other.result !== undefined)
            throw new InvalidProfile('기기 프로필을 찾지 못했습니다.')
          const p = freshProfile()
          profiles.add(p, key)
          done(fn(p, undefined, tx))
        } else {
          try {
            validateProfile(first.result)
          } catch {
            throw new InvalidProfile('기기 연구 기록을 읽을 수 없어 원본을 보존했습니다.')
          }
          const expanded: Profile = {
            graduated: [],
            graduations: 0,
            ...first.result,
            xp: fullXp07(first.result.xp),
          }
          // Read the profile, both slots and migration key under the same
          // lock. Even a second tab starting during this upgrade sees the
          // receipt and the new balance together, or neither after abort.
          const receipts = tx.objectStore('receipts')
          const migration = migrationKey092(expanded.profileId)
          const saved = receipts.get(migration)
          saved.onsuccess = () => {
            try {
              const marker = expanded.study?.transfer092
              if (marker) {
                // A fresh device has no predecessor and no migration receipt.
                if (
                  marker.origin === 'fresh'
                    ? saved.result !== undefined
                    : !matchesTransfer(marker, saved.result)
                )
                  throw new InvalidProfile('학습 이관 영수증과 기록이 일치하지 않습니다.')
              } else {
                if (saved.result !== undefined)
                  throw new InvalidProfile('학습 이관 원본과 영수증을 함께 복구해 주세요.')
                const previous = seat === 1 ? second.result : other.result
                if (!expanded.study) {
                  const old = decodeSlot(expanded, previous, 1)
                  if (old.error)
                    throw new InvalidProfile('기존 등반 기록을 확인할 수 없어 원본을 보존했습니다.')
                  expanded.study = migrateRun08(expanded, old.state ?? undefined)
                  expanded.studyNotice = !!previous || !!old.state || expanded.rev > 0
                }
                try {
                  expanded.study = migrateStudy092(expanded.study)
                  expanded.rev++
                  validateProfile(expanded)
                } catch {
                  throw new InvalidProfile('학습 이관에 실패해 원본을 보존했습니다.')
                }
                receipts.add(expanded.study.transfer092!, migration)
                profiles.put(expanded, key)
              }
              if (expanded.study && !expanded.study.firstExam094) {
                const found: (1 | 2)[] = []
                for (const index of [1, 2] as const) {
                  const a = index === seat ? second.result : other.result
                  if (!a?.raw) continue
                  // Only replay a slot that could establish prior attendance.
                  // Treat damaged records as unknown. Never change the slot.
                  try {
                    const head = JSON.parse(a.raw)
                    if (!(Number(head?.floor ?? head?.period) >= 20)) continue
                  } catch {
                    continue
                  }
                  const old = decodeSlot(expanded, a, index).state
                  if (old && isProfileRun(old) && (isPageRun(old) ? old.floor : old.period) >= 20)
                    found.push(index)
                }
                if (found.length) {
                  expanded.study = { ...expanded.study, firstExam094: found }
                  profiles.put(expanded, key)
                }
              }
              done(fn(expanded, second.result, tx, other.result, prior?.result !== undefined))
            } catch (error) {
              stop(error)
            }
          }
        }
      } catch (error) {
        stop(error)
      }
    }
  })
}
const sender = newRunId()
function channel() {
  try {
    return new BroadcastChannel(name + '-changes')
  } catch {
    return undefined
  }
}
function announce(d: Device) {
  const c = channel()
  c?.postMessage({ sender, profileRev: d.profile.rev, runId: d.active?.runId, rev: d.active?.rev })
  c?.close()
}
export function announceReplacement() {
  const c = channel()
  c?.postMessage({ sender, replaced: true })
  c?.close()
}
export function observeDevice(changed: (replaced: boolean) => void) {
  const c = channel()
  if (c)
    c.onmessage = (e) => {
      if (e.data?.sender !== sender) changed(!!e.data?.replaced)
    }
  return () => c?.close()
}

export async function loadDevice(seat: Seat = 1): Promise<Device> {
  let disk
  try {
    if (storageOffline()) await bootStorage()
    disk = await transact(seat, (profile, active, _tx, other) => ({ profile, active, other }))
  } catch (error) {
    if (error instanceof Changed) throw error
    // Keep invalid data untouched. The in-memory identity is for guest play only.
    if (error instanceof InvalidProfile)
      return {
        seat,
        profile: blankProfile(newRunId()),
        unavailable: true,
        profileError: error.message,
        slot: { state: null, raw: null, error: null, unavailable: true },
      }
    return {
      seat,
      profile: blankProfile(newRunId()),
      slot: seat === 1 && !storageOffline() ? loadRun() : emptySlot(),
      unavailable: true,
    }
  }
  return {
    seat,
    profile: disk.profile,
    active: disk.active,
    unavailable: false,
    slot: decodeSlot(disk.profile, disk.active, seat),
    other: { active: disk.other, slot: decodeSlot(disk.profile, disk.other, seat === 1 ? 2 : 1) },
  }
}
export function selectSlot(d: Device, seat: Seat): Device {
  if (d.seat === seat || !d.other) return d
  return { ...d, seat, ...d.other, other: { active: d.active, slot: d.slot } }
}
function emptySlot(): RunSlot {
  return { state: null, raw: null, unavailable: false, error: null }
}
function decodeSlot(profile: Profile, a: Active | undefined, seat: Seat): RunSlot {
  if (!a || a.raw === null) return legacySlot(a, seat, seat === 1 ? loadRun() : emptySlot())
  return decodeStoredSlot(profile, a, seat, null)
}
function legacySlot(row: Active | undefined, seat: Seat, old: RunSlot): RunSlot {
  if (!row || old.error || old.unavailable) return old
  // The v0.2-C pointer is written at transfer. Later commands only update
  // run.v1, so its replay can be newer but must still identify the same run.
  if (
    seat === 1 &&
    old.state &&
    old.state.runId === row.runId &&
    Number.isSafeInteger(row.rev) &&
    row.rev >= 0 &&
    row.rev <= old.state.rev
  )
    return old
  return { ...old, state: null, error: '구판 등반 원본과 저장 자리가 일치하지 않습니다.' }
}
// Backup validation must never consult a browser's fallback save.
export function decodeStoredSlot(
  profile: Profile,
  a: Active | undefined,
  seat: Seat,
  legacy: string | null,
  replayed?: RunState,
): RunSlot {
  if (!a || a.raw === null) return legacySlot(a, seat, seat === 1 ? decodeLegacy(legacy) : emptySlot())
  try {
    const state = replayed ?? replayRun(a.raw)
    if (
      !isProfileRun(state) ||
      state.mode !== 'regular' ||
      (is091(state) && state.seat091 !== seat) ||
      state.runId !== a.runId ||
      state.rev !== a.rev ||
      state.profileId !== profile.profileId
    )
      throw Error('정규 등반 정보가 맞지 않습니다.')
    if (is08(state)) {
      if (is092(state) && !matchesTransfer(profile.study?.transfer092, state.transfer092))
        throw Error('저장된 이전 권리가 맞지 않습니다.')
      if (!state.learned.every((id) => profile.study?.owned.includes(id)))
        throw Error('저장된 학습 내역이 맞지 않습니다.')
      return { state, raw: a.raw, error: null, unavailable: false }
    }
    const xp = fullXp07(state.previousXp)
    for (const m of state.milestones) xp[m.subject] += m.points
    if (
      (is07(state) ? subjects07 : is06(state) ? subjects06 : is05(state) ? subjects05 : subjects).some(
        (sub) => xp[sub] !== profile.xp[sub],
      )
    )
      throw Error('연구점과 승리 기록이 다릅니다.')
    return { state, raw: a.raw, error: null, unavailable: false }
  } catch (error) {
    return {
      state: null,
      raw: a.raw,
      unavailable: false,
      error: error instanceof Error ? error.message : '등반을 복구하지 못했습니다.',
    }
  }
}

function current(d: Device, p: Profile, a?: Active) {
  return (
    p.profileId === d.profile.profileId &&
    p.rev === d.profile.rev &&
    a?.runId === d.active?.runId &&
    a?.rev === d.active?.rev &&
    a?.raw === d.active?.raw
  )
}
function matchesLegacy(d: Device) {
  return (
    d.seat === 2 ||
    d.active?.raw != null ||
    d.slot.unavailable ||
    localStorage.getItem(RUN_KEY) === d.slot.raw
  )
}
export async function markSeen(d: Device, id: string): Promise<Device | null> {
  if (d.profile.gallerySeen.includes(id) || !subjects07.some((s) => openedAt(d.profile.xp, s).includes(id)))
    return d
  const saved = await transact(d.seat, (p, a, tx) => {
    if (!current(d, p, a)) return null
    const profile = { ...p, gallerySeen: [...p.gallerySeen, id], rev: p.rev + 1 }
    tx.objectStore('profile').put(profile, key)
    return { ...d, profile }
  })
  if (saved) announce(saved)
  return saved
}

// Called only by the regular play path, never by spectator/replay code.
// Derive and verify the candidate before opening a transaction, then compare
// exact prior state, run rev and profile rev before adding a unique receipt.
export async function commitDevice(
  d: Device,
  next: RunState,
  replaceLegacy: string | null = null,
): Promise<Device | null> {
  const previous = d.slot.state
  if (!isProfileRun(next)) {
    if (!previous || !isProfileRun(previous)) {
      if (d.unavailable || d.seat !== 1) return null
      const saved = await transact(d.seat, (p, a) => {
        if (!current(d, p, a)) return null
        const slot = writeRun(d.slot, next)
        return slot && { ...d, slot }
      })
      if (saved) announce(saved)
      return saved
    }
    if (
      !isC(next) ||
      previous.rev !== 0 ||
      next.rev !== 1 ||
      next.runId !== previous.runId ||
      next.course !== 'afterSchool'
    )
      return null
    const raw = exportRun(next)
    const saved = await transact(d.seat, (p, a, tx) => {
      if (!current(d, p, a) || localStorage.getItem(RUN_KEY) !== replaceLegacy) return null
      const active = { runId: next.runId, rev: next.rev, raw: null }
      tx.objectStore('activeRun').put(active, activeKey(d.seat))
      localStorage.setItem(RUN_KEY, raw)
      return { ...d, active, slot: { state: next, raw, unavailable: false, error: null } }
    })
    if (saved) announce(saved)
    return saved
  }
  if (d.unavailable) throw Error('연구점을 저장할 수 없습니다.')
  if (next.mode !== 'regular' || next.profileId !== d.profile.profileId) return null
  const raw = exportRun(next)
  let update: ReturnType<typeof settlement> | undefined
  if (next.rev === 0) {
    if (
      next.runId === previous?.runId ||
      exportRun(
        is091(next)
          ? (next.ruleset === 'run-0.9.4'
              ? start094
              : next.ruleset === 'run-0.9.3'
                ? start093
                : is092(next)
                  ? start092
                  : start091)(next.seed, next.runId, d.profile, 'regular', d.seat)
          : (is09(next)
              ? start09
              : is08(next)
                ? start08
                : is071(next)
                  ? start071
                  : is07(next)
                    ? start07
                    : is06(next)
                      ? start06
                      : is05(next)
                        ? start05
                        : start04)(next.seed, next.runId, d.profile),
      ) !== raw
    )
      return null
  } else {
    if (
      !previous ||
      !isProfileRun(previous) ||
      previous.runId !== next.runId ||
      d.active?.raw !== exportRun(previous) ||
      d.active.rev !== previous.rev ||
      d.active.runId !== previous.runId
    )
      return null
    const check = applyRun(previous, next.commands.at(-1)!)
    if (!check.ok || exportRun(check.state) !== raw) return null
    update = settlement(d.profile, previous, next)
  }
  const saved = await transact(
    d.seat,
    (p, a, tx, _other, settled) => {
      if (!current(d, p, a) || !matchesLegacy(d)) return null
      const active = { raw, runId: next.runId, rev: next.rev }
      const award = settled ? undefined : update
      const profile = award?.profile ?? p
      if (
        !settled &&
        next.ruleset === 'run-0.9.4' &&
        next.ledger.some((x) => x.type === 'once094:firstExam') &&
        !p.study?.firstExam094?.includes(next.seat091)
      ) {
        tx.objectStore('receipts').add({ runId: next.runId }, [
          p.profileId,
          next.seat091,
          'once094:firstExam',
        ])
      }
      if (!settled && is08(next) && next.phase === 'RESULT') {
        tx.objectStore('receipts').add({ points: due08(next.ledger).total }, [
          p.profileId,
          next.runId,
          'learning',
        ])
      }
      if (!settled && next.rev === 0) forfeit(tx, p.profileId, previous)
      // add() is deliberately strict. A duplicate on either teacher aborts all three stores.
      for (const { subject, period, points } of award?.milestones ?? []) {
        tx.objectStore('receipts').add({ points }, [p.profileId, next.runId, period, subject])
      }
      if (award?.graduation)
        tx.objectStore('receipts').add({ major: award.graduation }, [
          p.profileId,
          next.runId,
          100,
          'graduated',
        ])
      tx.objectStore('profile').put(profile, key)
      tx.objectStore('activeRun').put(active, activeKey(d.seat))
      return {
        ...d,
        profile,
        active,
        slot: { state: next, raw, unavailable: false, error: null },
        unavailable: false,
      }
    },
    previous && is08(previous) ? [d.profile.profileId, previous.runId, 'learning'] : undefined,
  )
  if (saved) announce(saved)
  return saved
}

// A local tab change can reveal a choice without consuming a game command.
// Resolve the set again from the saved phase instead of accepting arbitrary IDs.
export type Exposure08 = { kind: 'DUAL' | 'SWAP' | 'CRAFT'; id: string }
export function exposure08(s: RunState | null, x: Exposure08) {
  if (!s || !is08(s) || s.mode !== 'regular') return []
  if (x.kind === 'CRAFT' && s.phase === 'MAINTENANCE')
    return fusionOptions05(s).filter((id) => canCraft05(s, id))
  if (x.kind === 'SWAP' && s.phase === 'SCHOOL' && s.room?.kind === 'help' && s.room.step === 'choose')
    return s.room.offers[x.id] ?? []
  if (x.kind === 'DUAL' && s.phase === 'DUAL_SELECT' && s.dual?.subjects.length === 2) {
    const sub = s.dual.subjects.find((k) => k === x.id)
    if (sub) return s.dual.offers[sub]?.map((c) => c.id) ?? []
  }
  return []
}

export async function editStudy08(
  d: Device,
  action: StudyAction08 | Exposure08 | { kind: 'NOTICE' },
): Promise<Device | null> {
  if (d.unavailable || !d.profile.study) throw Error('현재 기기에 학습 기록을 저장할 수 없습니다.')
  const saved = await transact(
    d.seat,
    (p, a, tx, _other, settled) => {
      if (!current(d, p, a) || !p.study) return null
      if (settled) return d
      const study =
        action.kind === 'NOTICE'
          ? p.study
          : action.kind === 'BUY' || action.kind === 'CLAIM' || action.kind === 'EQUIP'
            ? applyStudy08(p.study, action)
            : discover08(p.study, exposure08(d.slot.state, action as Exposure08))
      if (action.kind !== 'NOTICE' && study === p.study) return d
      const profile = {
        ...p,
        study,
        studyNotice: action.kind === 'NOTICE' ? false : p.studyNotice,
        rev: p.rev + 1,
      }
      validateProfile(profile)
      tx.objectStore('profile').put(profile, key)
      return { ...d, profile }
    },
    (action.kind === 'DUAL' || action.kind === 'SWAP' || action.kind === 'CRAFT') &&
      d.slot.state &&
      is08(d.slot.state)
      ? [d.profile.profileId, d.slot.state.runId, 'learning']
      : undefined,
  )
  if (saved && saved !== d) announce(saved)
  return saved
}
