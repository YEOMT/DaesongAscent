import type { Page } from '@playwright/test'
import type { Profile, Run06, Run07 } from '../src/run'
export type Save = {
  profile: Profile
  active: { raw: string; rev: number; runId: string }
  milestones: Run06['milestones']
  id: string
}

export async function install(page: Page, save: Save, collision = false) {
  await page.evaluate(
    ({ save, collision }) =>
      new Promise<void>((resolve, reject) => {
        const { profile, active, milestones } = save
        localStorage.setItem(
          'daesongAscent.prefs.v1',
          JSON.stringify({ speed: 0, reduced: true, masterMuted: true, shake: false }),
        )
        const request = indexedDB.open('daesongAscent')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction(['profile', 'activeRun', 'receipts'], 'readwrite')
          tx.objectStore('activeRun').put(active, 'current')
          tx.objectStore('profile').put(profile, 'current')
          const receipts = tx.objectStore('receipts')
          receipts.clear()
          for (const { subject, period, points } of milestones)
            receipts.add({ points }, [profile.profileId, active.runId, period, subject])
          if (collision) receipts.add({ points: 1 }, [profile.profileId, active.runId, 61, 'AR'])
          tx.onabort = () => reject(tx.error)
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
        }
      }),
    { save, collision },
  )
  await page.reload()
  await page.getByTestId('resume-run').click()
}
export async function read<T extends Run06 | Run07 = Run06>(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ profile: Profile; run: T; receipts: { points: number }[]; keys: IDBValidKey[] }>(
        (resolve, reject) => {
          const request = indexedDB.open('daesongAscent')
          request.onerror = () => reject(request.error)
          request.onsuccess = () => {
            const db = request.result
            const tx = db.transaction(['profile', 'receipts', 'activeRun'])
            const profile = tx.objectStore('profile').get('current')
            const active = tx.objectStore('activeRun').get('current')
            const keys = tx.objectStore('receipts').getAllKeys()
            const receipts = tx.objectStore('receipts').getAll()
            tx.onabort = () => reject(tx.error)
            tx.oncomplete = () => {
              db.close()
              resolve({
                profile: profile.result,
                run: JSON.parse(active.result.raw),
                receipts: receipts.result,
                keys: keys.result,
              })
            }
          }
        },
      ),
  )
}
