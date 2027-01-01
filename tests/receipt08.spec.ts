import { expect, test, type Page } from '@playwright/test'
import type { Run08, RunAction, Profile } from '../src/run/types'

type Checkpoint = { runId: string; rev: number; raw: string }
type Record08 = {
  profile: Profile
  current: Checkpoint
  second: Checkpoint
  keys: IDBValidKey[]
  receipts: unknown[]
}

async function records(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Record08>((resolve, reject) => {
        const req = indexedDB.open('daesongAscent')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction(['profile', 'activeRun', 'receipts'], 'readonly')
          const profile = tx.objectStore('profile').get('current')
          const active = tx.objectStore('activeRun')
          const current = active.get('current'),
            second = active.get('slot2')
          const receipts = tx.objectStore('receipts').getAll(),
            keys = tx.objectStore('receipts').getAllKeys()
          tx.oncomplete = () => {
            db.close()
            resolve({
              profile: profile.result,
              current: current.result,
              second: second.result,
              keys: keys.result,
              receipts: receipts.result,
            })
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
  )
}

// All commands pass the production run reducer and IDB revision checks. Keep
// the other slot populated so a test cannot pass by resetting the database.
async function beforeDefeat(page: Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('learning')).toBeEnabled()
  await page.evaluate(async () => {
    const devicePath = '/src/run/device.ts',
      enginePath = '/src/run/engine.ts'
    const { loadDevice, commitDevice } = (await import(devicePath)) as typeof import('../src/run/device')
    const { start08, advanceRun } = (await import(enginePath)) as typeof import('../src/run/engine')
    // Restore both slots as 0.8 runs, before a modern account can purchase PE.
    const profilePath = '/src/run/profile.ts',
      studyPath = '/src/run/study08.ts',
      savePath = '/src/run/save.ts'
    const { blankProfile } = (await import(profilePath)) as typeof import('../src/run/profile')
    const { blankStudy08 } = (await import(studyPath)) as typeof import('../src/run/study08')
    const { exportRun } = (await import(savePath)) as typeof import('../src/run/save')
    const profile = { ...blankProfile('receipt-owner08'), study: blankStudy08() }
    const second = start08(8, 'other-seat', profile)
    let s = start08(1, 'receipt08', profile)
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('daesongAscent')
      req.onerror = () => reject(req.error)
      req.onsuccess = () => {
        const db = req.result
        const tx = db.transaction(['profile', 'activeRun'], 'readwrite')
        tx.objectStore('profile').put(profile, 'current')
        for (const [seat, run] of [
          ['current', s],
          ['slot2', second],
        ] as const)
          tx.objectStore('activeRun').put({ raw: exportRun(run), runId: run.runId, rev: 0 }, seat)
        tx.onabort = () => reject(tx.error)
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
      }
    })
    let d = await loadDevice(1)
    if (d.slot.raw !== exportRun(s) || d.other?.slot.raw !== exportRun(second))
      throw Error('0.8 두 자리 복구 실패')
    async function commit(next: Run08) {
      const saved = await commitDevice(d, next)
      if (!saved) throw Error('저장 충돌 ' + next.rev)
      d = saved
      s = next
    }
    async function step(action: RunAction) {
      const r = advanceRun(s, action)
      if (!r.ok) throw Error(s.phase + ' ' + r.error)
      await commit(r.state as Run08)
    }
    await step({ kind: 'CHOOSE_SUBJECT', subject: 'MA' })
    await step({ kind: 'COMMIT_COURSE', id: 'MA01', tutorial: false })
    for (const uid of ['r003', null, 'r007', 'r002', 'r003', null, 'r001', 'r002']) {
      const rev = s.battle!.rev
      await step({
        kind: 'COMBAT',
        command: uid ? { kind: 'PLAY', uid, target: 'e1', rev } : { kind: 'END_TURN', rev },
      })
    }
    await step({ kind: 'REWARD', offerId: s.offer!.id, card: null })
    for (const nodeId of ['s1f2c2', 's1f3c2']) {
      await step({ kind: 'ENTER', nodeId })
      await step({ kind: 'SCHOOL', visitId: s.visitId, action: 'LEAVE' })
    }
    await step({ kind: 'ENTER', nodeId: 's1f4c2' })
    for (let rev = 0; rev < 10; rev++) await step({ kind: 'COMBAT', command: { kind: 'END_TURN', rev } })
  })
  const staged = await records(page)
  expect(staged.keys).toEqual([[staged.profile.profileId, 'migration', '0.9.2']])
  expect(staged.receipts).toEqual([{ origin: 'legacy', pe: true, ho: false, so19: false, refund: 0 }])
  expect(staged.profile.study?.lp).toBe(0)
  expect(JSON.parse(staged.current.raw)).toMatchObject({
    phase: 'BATTLE',
    floor: 4,
    ledger: [{ floor: 2, type: 'clear' }],
  })
  return staged
}

// Re-import only the old active slot bytes, as on restoring a backup. Neither
// the profile nor the receipt store is rewound. The normal loader still checks
// each replay, and a forged ledger in an otherwise valid export is rejected.
async function restore(page: Page, old: Checkpoint) {
  const check = await page.evaluate(async (saved) => {
    const path = '/src/run/save.ts'
    const { exportRun, replayRun } = (await import(path)) as typeof import('../src/run/save')
    const untrusted = JSON.parse(saved.raw)
    untrusted.ledger.push({ floor: 100, type: 'boss' })
    let rejected = false
    try {
      replayRun(JSON.stringify(untrusted))
    } catch {
      rejected = true
    }
    const raw = exportRun(replayRun(saved.raw))
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('daesongAscent')
      req.onerror = () => reject(req.error)
      req.onsuccess = () => {
        const db = req.result
        const tx = db.transaction('activeRun', 'readwrite')
        tx.objectStore('activeRun').put({ ...saved, raw }, 'current')
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onabort = () => reject(tx.error)
      }
    })
    return rejected && raw === saved.raw
  }, old)
  expect(check).toBe(true)
}

async function finish(page: Page) {
  const status = await page.evaluate(async () => {
    const devicePath = '/src/run/device.ts',
      enginePath = '/src/run/engine.ts'
    const { loadDevice, commitDevice } = (await import(devicePath)) as typeof import('../src/run/device')
    const { advanceRun } = (await import(enginePath)) as typeof import('../src/run/engine')
    const d = await loadDevice(1)
    if (!d.slot.state) throw Error(d.slot.error ?? '등반 없음')
    const end = advanceRun(d.slot.state, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: 10 } })
    if (!end.ok) throw Error(end.error)
    const saved = await commitDevice(d, end.state)
    const duplicate = await commitDevice(d, end.state)
    return { phase: saved?.slot.state?.phase, duplicate }
  })
  expect(status).toEqual({ phase: 'RESULT', duplicate: null })
  return records(page)
}

for (const forfeited of [false, true]) {
  test(
    '0.8 ' +
      (forfeited ? '교체로 미정산 금액 소멸' : '첫 패배 정산') +
      ' 후 직전 내보내기 복원·재완주·결과 재열람 시 영수증 유지',
    async ({ page }) => {
      test.setTimeout(120_000)
      const prev = await beforeDefeat(page)
      let settled: Record08
      if (forfeited) {
        await page.reload({ waitUntil: 'domcontentloaded' })
        await page.getByTestId('new-run').click()
        await expect(page.getByRole('dialog')).toContainText('학습 포인트')
        await page.getByRole('button', { name: '취소' }).click()
        expect(await records(page)).toEqual(prev)
        await page.getByTestId('new-run').click()
        await page.getByTestId('create-run').click()
        await expect.poll(async () => (await records(page)).current.runId).not.toBe(prev.current.runId)
        settled = await records(page)
        expect(settled.profile).toEqual(prev.profile)
      } else {
        settled = await finish(page)
        expect(settled.profile.study?.lp).toBe(1)
        expect(settled.profile.rev).toBe(prev.profile.rev + 1)
      }
      expect(settled.keys).toEqual([...prev.keys, [prev.profile.profileId, prev.current.runId, 'learning']])
      expect(settled.receipts).toEqual([...prev.receipts, forfeited ? { forfeited: true } : { points: 1 }])
      expect(settled.second).toEqual(prev.second)
      await restore(page, prev.current)
      const restored = await finish(page)
      expect(restored).toEqual({ ...settled, current: restored.current })
      expect(JSON.parse(restored.current.raw)).toMatchObject({ phase: 'RESULT', result: { won: false } })
      await page.reload({ waitUntil: 'domcontentloaded' })
      for (let i = 0; i < 2; i++) {
        await page.getByTestId('resume-run').click()
        await expect(page.getByTestId('retry-run')).toBeVisible()
        expect(await records(page)).toEqual(restored)
        await page.getByTestId('home').click()
      }
      await page.getByTestId('learning').click()
      await expect(page.getByTestId('study-lp')).toHaveText(forfeited ? '0' : '1')
    },
  )
}
