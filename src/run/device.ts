import { applyRun, start04, start05, start06, start07, start071 } from './engine'
import { blankProfile, fullXp07, openedAt, settlement, validateProfile } from './profile'
import { RUN_KEY, commitRun, exportRun, loadRun, newRunId, replayRun, type RunSlot } from './save'
import {
  isProfileRun,
  is06,
  is071,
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

const name = 'daesongAscent'
const key = 'current'
type Active = { raw: string | null; runId: string; rev: number }
export type Device = {
  profile: Profile
  active?: Active
  slot: RunSlot
  unavailable: boolean
  profileError?: string
}
class InvalidProfile extends Error {}

// All writers acquire the same three stores. The browser serializes overlapping
// read/write transactions across tabs, including initial profile creation.
function transact<T>(
  fn: (profile: Profile, active: Active | undefined, tx: IDBTransaction) => T,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    request.onupgradeneeded = () => {
      for (const store of ['profile', 'activeRun', 'receipts']) request.result.createObjectStore(store)
    }
    request.onerror = () => reject(request.error)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(Error('다른 창에서 기록을 사용 중입니다.'))
    }
    request.onsuccess = () => {
      const db = request.result
      if (blocked) {
        db.close()
        return
      }
      try {
        const tx = db.transaction(['profile', 'activeRun', 'receipts'], 'readwrite')
        const profiles = tx.objectStore('profile')
        const first = profiles.get(key)
        const second = tx.objectStore('activeRun').get(key)
        let result: T
        tx.oncomplete = () => resolve(result)
        tx.onabort = () => reject(tx.error ?? Error('등반 저장이 중단되었습니다.'))
        second.onsuccess = () => {
          try {
            if (first.result === undefined) {
              if (second.result !== undefined) throw new InvalidProfile('기기 프로필을 찾지 못했습니다.')
              const p = blankProfile(newRunId())
              profiles.add(p, key)
              result = fn(p, undefined, tx)
            } else {
              try {
                validateProfile(first.result)
              } catch {
                throw new InvalidProfile('기기 연구 기록을 읽을 수 없어 원본을 보존했습니다.')
              }
              const expanded = {
                graduated: [],
                graduations: 0,
                ...first.result,
                xp: fullXp07(first.result.xp),
              }
              if (
                Object.keys(first.result.xp).length !== subjects07.length ||
                first.result.graduations === undefined
              )
                profiles.put(expanded, key)
              result = fn(expanded, second.result, tx)
            }
          } catch (error) {
            tx.abort()
            reject(error)
          }
        }
      } catch (error) {
        reject(error)
      } finally {
        db.close()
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
export function observeDevice(changed: () => void) {
  const c = channel()
  if (c)
    c.onmessage = (e) => {
      if (e.data?.sender !== sender) changed()
    }
  return () => c?.close()
}

export async function loadDevice(): Promise<Device> {
  let disk
  try {
    disk = await transact((profile, active) => ({ profile, active, unavailable: false }))
  } catch (error) {
    // Keep invalid data untouched. The in-memory identity is for guest play only.
    if (error instanceof InvalidProfile)
      return {
        profile: blankProfile(newRunId()),
        unavailable: true,
        profileError: error.message,
        slot: { state: null, raw: null, error: null, unavailable: true },
      }
    return { profile: blankProfile(newRunId()), slot: loadRun(), unavailable: true }
  }
  // A missing marker is an existing installation. A null payload is a
  // deliberate transfer back to the original 20-period after-school course.
  const a = disk.active
  if (!a || a.raw === null) return { ...disk, slot: loadRun() }
  try {
    const state = replayRun(a.raw)
    if (
      !isProfileRun(state) ||
      state.mode !== 'regular' ||
      state.runId !== a.runId ||
      state.rev !== a.rev ||
      state.profileId !== disk.profile.profileId
    )
      throw Error('정규 등반 정보가 맞지 않습니다.')
    const xp = fullXp07(state.previousXp)
    for (const m of state.milestones) xp[m.subject] += m.points
    if (
      (is07(state) ? subjects07 : is06(state) ? subjects06 : is05(state) ? subjects05 : subjects).some(
        (sub) => xp[sub] !== disk.profile.xp[sub],
      )
    )
      throw Error('연구점과 승리 기록이 다릅니다.')
    return { ...disk, slot: { state, raw: a.raw, error: null, unavailable: false } }
  } catch (error) {
    return {
      ...disk,
      slot: {
        state: null,
        raw: a.raw,
        unavailable: false,
        error: error instanceof Error ? error.message : '등반을 복구하지 못했습니다.',
      },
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
  return d.active?.raw != null || d.slot.unavailable || localStorage.getItem(RUN_KEY) === d.slot.raw
}
export async function markSeen(d: Device, id: string): Promise<Device | null> {
  if (d.profile.gallerySeen.includes(id) || !subjects07.some((s) => openedAt(d.profile.xp, s).includes(id)))
    return d
  const saved = await transact((p, a, tx) => {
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
      if (!d.unavailable && !(await transact((p, a) => current(d, p, a)))) return null
      const slot = await commitRun(d.slot, next)
      return slot && { ...d, slot }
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
    const saved = await transact((p, a, tx) => {
      if (!current(d, p, a) || localStorage.getItem(RUN_KEY) !== replaceLegacy) return null
      const active = { runId: next.runId, rev: next.rev, raw: null }
      tx.objectStore('activeRun').put(active, key)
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
        (is071(next)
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
  const saved = await transact((p, a, tx) => {
    if (!current(d, p, a) || !matchesLegacy(d)) return null
    const active = { raw, runId: next.runId, rev: next.rev }
    const profile = update?.profile ?? p
    // add() is deliberately strict. A duplicate on either teacher aborts all three stores.
    for (const { subject, period, points } of update?.milestones ?? []) {
      tx.objectStore('receipts').add({ points }, [p.profileId, next.runId, period, subject])
    }
    if (update?.graduation)
      tx.objectStore('receipts').add({ major: update.graduation }, [
        p.profileId,
        next.runId,
        100,
        'graduated',
      ])
    tx.objectStore('profile').put(profile, key)
    tx.objectStore('activeRun').put(active, key)
    return {
      profile,
      active,
      slot: { state: next, raw, unavailable: false, error: null },
      unavailable: false,
    }
  })
  if (saved) announce(saved)
  return saved
}
