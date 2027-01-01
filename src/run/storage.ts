// All writers, including preferences, share an IndexedDB write lock. The two
// management keys live beside (never inside) profile/current in the v1 store.
export const database = 'daesongAscent'
export const generationKey = 'deviceGeneration'
export const journalKey = 'localUndo'
export const staleMessage = '다른 창에서 기록이 바뀌었습니다.'
export class Changed extends Error {
  constructor() {
    super(staleMessage)
  }
}
export class RecoveryRequired extends Error {
  constructor() {
    super('기록을 복구하는 중입니다.')
  }
}
export const localKeys = {
  legacyRun: 'daesongAscent.run.v1',
  legacyBattle: 'daesongAscent.lab.v1',
  prefs: 'daesongAscent.prefs.v1',
  tutorial: 'daesongAscent.tutorial.v1',
} as const
export type LocalValues = Record<keyof typeof localKeys, string | null>
export type Undo = { id: string; before: LocalValues; after: LocalValues }
const fields = Object.keys(localKeys) as (keyof LocalValues)[]
export function readLocal(): LocalValues {
  return Object.fromEntries(fields.map((k) => [k, localStorage.getItem(localKeys[k])])) as LocalValues
}
export function writeLocal(values: LocalValues) {
  if (!values || fields.some((k) => values[k] !== null && typeof values[k] !== 'string'))
    throw new RecoveryRequired()
  const current = readLocal()
  // Free space before writing larger values, including during rollback.
  for (const k of fields) {
    if (current[k] !== null && values[k] !== current[k]) localStorage.removeItem(localKeys[k])
  }
  for (const k of fields) {
    const value = values[k]
    if (value !== null && current[k] !== value) localStorage.setItem(localKeys[k], value)
  }
  const result = readLocal()
  if (fields.some((k) => result[k] !== values[k])) throw Error('저장 값을 확인할 수 없습니다.')
}

// Bound once per page, before mounting the game. Never adopt a new generation
// into a page that could still dispatch a callback from a previous session.
let pageGeneration = ''
// A browser may temporarily withhold IndexedDB. Keep memory play available,
// but do not read or write local records until the undo check can run.
let offline = false
export function storageOffline() {
  return offline
}
type Guard = { generation: string; undo?: Undo }
type Options = { recovery?: boolean; owner?: string; expected?: string; strict?: boolean }
export function stores<T>(
  run: (tx: IDBTransaction, done: (result: T) => void, stop: (error: unknown) => void, guard: Guard) => void,
  options: Options = {},
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (offline && !options.recovery) throw Error('저장소에 접근할 수 없습니다.')
    const request = indexedDB.open(database, 1)
    request.onupgradeneeded = () => {
      for (const name of ['profile', 'activeRun', 'receipts']) request.result.createObjectStore(name)
    }
    request.onerror = () => reject(request.error)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(Error('다른 창에서 기록을 사용 중입니다.'))
    }
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      try {
        if (blocked) return
        const tx = db.transaction(
          ['profile', 'activeRun', 'receipts'],
          'readwrite',
          options.strict ? { durability: 'strict' } : undefined,
        )
        let result: T, failure: unknown
        const stop = (error: unknown) => {
          failure = error
          try {
            tx.abort()
          } catch {
            /* An already aborted request will still trigger onabort. */
          }
        }
        tx.oncomplete = () => resolve(result)
        tx.onabort = () => reject(failure ?? tx.error ?? Error('등반 저장이 중단되었습니다.'))
        const profiles = tx.objectStore('profile')
        const gen = profiles.get(generationKey)
        const journal = profiles.get(journalKey)
        journal.onsuccess = () => {
          try {
            const generation = gen.result ?? ''
            const undo = journal.result
            if (typeof generation !== 'string') throw new RecoveryRequired()
            if (!options.recovery) {
              if (generation !== (options.expected ?? pageGeneration)) throw new Changed()
              if (undo?.id !== options.owner || (undo !== undefined && !options.owner)) throw new Changed()
            }
            run(
              tx,
              (v) => {
                result = v
              },
              stop,
              { generation, undo },
            )
          } catch (error) {
            stop(error)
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

// Web Locks also cover the gap between the durable prepare and commit. On
// origins without Web Locks the undo owner is checked under the IDB lock
// before touching localStorage. Recovery can safely invalidate an unstarted
// commit but can never run concurrently with its synchronous local writes.
export async function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  if (navigator.locks) return await navigator.locks.request(database + '-management', fn)
  return fn()
}
export function recover(owner?: string) {
  return stores<string>(
    (tx, done, _stop, { generation, undo }) => {
      if (undo !== undefined) {
        if (!undo?.id || (owner && undo.id !== owner)) throw new RecoveryRequired()
        writeLocal(undo.before)
        tx.objectStore('profile').delete(journalKey)
      }
      done(generation)
    },
    { recovery: true, strict: true },
  )
}
export async function bootStorage() {
  if (typeof indexedDB === 'undefined') {
    offline = true
    return
  }
  pageGeneration = await exclusive(() => recover())
  offline = false
}
export function checkGeneration() {
  return stores<void>((_tx, done) => done())
}

// Preserve input order even when successive slider updates open the database
// asynchronously. Management waits for these writes before taking a snapshot.
let drained = Promise.resolve()
export function guardedWrite<T>(fn: () => T) {
  const pending = drained.then(() => stores<T>((_tx, done) => done(fn())))
  drained = pending.then(
    () => {},
    () => {},
  )
  return pending
}
export function flushWrites() {
  return drained
}
