import {
  activeKey,
  announceReplacement,
  forfeit,
  freshProfile,
  selectSlot,
  type Device,
  type Seat,
} from './device'
import { exportBackup, seats, type Snapshot, type Verified } from './backup'
import { is08, type RunState } from './types'
import { newRunId } from './save'
import {
  Changed,
  exclusive,
  flushWrites,
  generationKey,
  journalKey,
  readLocal,
  recover,
  RecoveryRequired,
  stores,
  writeLocal,
  type Undo,
  type LocalValues,
} from './storage'

type Update =
  | { kind: 'abandon'; seat: Seat; state: RunState }
  | { kind: 'reset' }
  | { kind: 'import'; file: Verified }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// No initialization or migrations here. A damaged current profile must still
// be replaceable without ever saving the temporary in-memory guest.
function inspect<T>(
  use: (snapshot: Snapshot, tx: IDBTransaction) => T,
  options?: Parameters<typeof stores>[1],
) {
  return stores<T>((tx, done, stop, { generation }) => {
    const profile = tx.objectStore('profile').get('current')
    const active = tx.objectStore('activeRun')
    const first = active.get(activeKey(1)),
      second = active.get(activeKey(2))
    const ledger = tx.objectStore('receipts')
    const keys = ledger.getAllKeys(),
      values = ledger.getAll()
    values.onsuccess = () => {
      try {
        done(
          use(
            {
              profile: profile.result,
              generation,
              slots: { 1: first.result ?? null, 2: second.result ?? null },
              receipts: keys.result.map((key, i) => ({ key, value: values.result[i] })),
              local: readLocal(),
            },
            tx,
          ),
        )
      } catch (error) {
        stop(error)
      }
    }
  }, options)
}

export async function snapshot(device?: Device) {
  await flushWrites()
  return inspect((s) => {
    if (device && !device.unavailable) {
      if (s.profile?.profileId !== device.profile.profileId || s.profile.rev !== device.profile.rev)
        throw new Changed()
      for (const n of seats) {
        const d = selectSlot(device, n)
        if (
          !same(s.slots[n], d.active ?? null) ||
          (n === 1 && d.active?.raw == null && d.slot.raw !== s.local.legacyRun)
        )
          throw new Changed()
      }
    }
    return s
  })
}
export async function downloadData(signal: AbortSignal) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const before = await snapshot()
    const file = await exportBackup(before, signal)
    if (same(before, await snapshot())) return file
    signal.throwIfAborted()
  }
  throw new Changed()
}
export function canAbandon(s: Snapshot, seat: Seat, state?: RunState | null): state is RunState {
  if (!state || state.phase === 'RESULT' || !s.profile) return false
  const row = s.slots[seat]
  if (row?.raw == null && (seat !== 1 || !s.local.legacyRun)) return false
  if (row?.raw != null && (row.runId !== state.runId || row.rev !== state.rev)) return false
  if (is08(state) && s.receipts.some((r) => same(r.key, [s.profile!.profileId, state.runId, 'learning'])))
    return false
  return true
}

function replacement(update: Update, before: Snapshot, generation: string): Snapshot {
  if (update.kind === 'abandon') {
    const { seat, state } = update
    if (!canAbandon(before, seat, state)) throw new Changed()
    return {
      ...before,
      generation,
      slots: { ...before.slots, [seat]: null },
      local: seat === 1 ? { ...before.local, legacyRun: null } : before.local,
    }
  }
  if (update.kind === 'reset')
    return {
      generation,
      profile: freshProfile(),
      slots: { 1: null, 2: null },
      receipts: [],
      local: { legacyRun: null, legacyBattle: null, prefs: null, tutorial: null },
    }
  const { profile, slots, local, receipts } = update.file.data
  return {
    generation,
    profile,
    slots,
    receipts,
    local: { ...local, prefs: local.prefs === null ? null : JSON.stringify(local.prefs) },
  }
}

function install(tx: IDBTransaction, next: Snapshot, update: Update) {
  const profiles = tx.objectStore('profile')
  const active = tx.objectStore('activeRun')
  const receipts = tx.objectStore('receipts')
  if (update.kind === 'abandon') {
    active.delete(activeKey(update.seat))
    forfeit(tx, next.profile!.profileId, update.state)
  } else {
    profiles.put(next.profile, 'current')
    for (const seat of seats) {
      const row = next.slots[seat]
      if (row) active.put(row, activeKey(seat))
      else active.delete(activeKey(seat))
    }
    receipts.clear()
    for (const r of next.receipts) receipts.add(r.value, r.key)
  }
  profiles.put(next.generation, generationKey)
  profiles.delete(journalKey)
}

export class ReadAgain extends Error {
  constructor() {
    super('저장한 기록을 다시 읽어 주세요.')
  }
}
function verifyRollback(local: LocalValues) {
  return inspect((now) => {
    if (!same(local, now.local)) throw new RecoveryRequired()
  })
}
export async function applyManagement(before: Snapshot, update: Update) {
  await flushWrites()
  const id = newRunId()
  const next = replacement(update, before, id)
  const journal: Undo = { id, before: before.local, after: next.local }
  await exclusive(async () => {
    await inspect(
      (now, tx) => {
        if (!same(before, now)) throw new Changed()
        tx.objectStore('profile').add(journal, journalKey)
      },
      { strict: true },
    )
    let touched = false
    try {
      await inspect(
        (now, tx) => {
          if (!same(before, now)) throw new Changed()
          touched = true
          writeLocal(next.local)
          install(tx, next, update)
        },
        { owner: id, strict: true },
      )
    } catch (error) {
      try {
        if (touched) {
          await recover(id)
          await verifyRollback(before.local)
        } else {
          // A conflict before local writes must preserve the other tab's values.
          await stores<void>(
            (tx, done) => {
              tx.objectStore('profile').delete(journalKey)
              done()
            },
            { owner: id, strict: true },
          )
        }
      } catch {
        throw new RecoveryRequired()
      }
      throw error
    }
  })
  const seat = update.kind === 'abandon' ? update.seat : 1
  try {
    sessionStorage.setItem('daesongAscent.slot', String(seat))
  } catch {
    try {
      sessionStorage.removeItem('daesongAscent.slot')
    } catch {
      /* Optional session selection. */
    }
  }
  // Never replay the undo log after oncomplete, even on post-commit read failure.
  try {
    await inspect(
      (now) => {
        if (update.kind !== 'abandon') {
          const ordered = [...next.receipts].sort((a, b) => indexedDB.cmp(a.key, b.key))
          if (!same(ordered, now.receipts)) throw new ReadAgain()
        }
        if (!same(next.slots, now.slots) || !same(next.profile, now.profile) || !same(next.local, now.local))
          throw new ReadAgain()
      },
      { expected: id },
    )
    announceReplacement()
  } catch {
    throw new ReadAgain()
  }
}
