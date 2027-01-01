import { expect, test, type Page } from '@playwright/test'
import type { Profile } from '../src/run/types'

function inspect(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ p: Profile; raw: string[]; keys: IDBValidKey[]; receipts: unknown[] }>(
        (resolve, reject) => {
          const req = indexedDB.open('daesongAscent')
          req.onerror = () => reject(req.error)
          req.onsuccess = () => {
            const db = req.result,
              tx = db.transaction(['profile', 'activeRun', 'receipts'])
            const p = tx.objectStore('profile').get('current'),
              a = tx.objectStore('activeRun').get('current'),
              b = tx.objectStore('activeRun').get('slot2')
            const keys = tx.objectStore('receipts').getAllKeys(),
              receipts = tx.objectStore('receipts').getAll()
            tx.onabort = () => reject(tx.error)
            tx.oncomplete = () => {
              db.close()
              resolve({
                p: p.result,
                raw: [a.result.raw, b.result.raw],
                keys: keys.result,
                receipts: receipts.result,
              })
            }
          }
        },
      ),
  )
}
function load(page: Page, seat: 1 | 2) {
  return page.evaluate(async (seat) => {
    const path = '/src/run/device.ts'
    const { loadDevice } = (await import(path)) as typeof import('../src/run/device')
    const d = await loadDevice(seat)
    return {
      profile: d.profile,
      failed: d.unavailable,
      error: d.profileError,
      raw: d.slot.raw,
      other: d.other?.slot.raw,
      phase: d.slot.state?.phase,
    }
  }, seat)
}
test('0.9.2 구판 체육·사회 전투 두 자리, 중단 복구와 동시 환급 및 이관 영수증 검증', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  await Promise.all([page.goto('/badge.svg'), other.goto('/badge.svg')])
  await page.evaluate(async () => {
    const path = '/src/run/index.ts',
      fixture = '/tests/collection091-fixture.ts'
    const { start091, advanceRun, exportRun } = (await import(path)) as typeof import('../src/run')
    const { museum091 } = (await import(fixture)) as typeof import('./collection091-fixture')
    const { updated: profile } = museum091()
    function battle(seat: 1 | 2, subject: 'PE' | 'SO', id: string) {
      let seed = 0
      let s = start091(seed, 'previous' + seat, profile, 'regular', seat)
      while (!s.candidates.includes(subject)) s = start091(++seed, s.runId, profile, 'regular', seat)
      const picked = advanceRun(s, { kind: 'CHOOSE_SUBJECT', subject })
      if (!picked.ok) throw Error('구판 수강 거절')
      let joined = advanceRun(picked.state, { kind: 'COMMIT_COURSE', id, tutorial: false })
      if (
        joined.ok &&
        joined.state.phase === 'RELIC' &&
        'visitId' in joined.state &&
        typeof joined.state.visitId === 'string'
      )
        joined = advanceRun(joined.state, { kind: 'RELIC', visitId: joined.state.visitId, id: 'R01' })
      if (!joined.ok || joined.state.phase !== 'BATTLE') throw Error('구판 전투 진입 실패')
      return { raw: exportRun(joined.state), runId: s.runId, rev: joined.state.rev }
    }
    const slots = [battle(1, 'PE', 'PE05'), battle(2, 'SO', 'SO03')]
    await new Promise<void>((resolve, reject) => {
      const r = indexedDB.open('daesongAscent', 1)
      r.onupgradeneeded = () => {
        for (const key of ['profile', 'receipts', 'activeRun']) r.result.createObjectStore(key)
      }
      r.onerror = () => reject(r.error)
      r.onsuccess = () => {
        const db = r.result,
          tx = db.transaction(['profile', 'activeRun'], 'readwrite')
        tx.objectStore('profile').put(profile, 'current')
        tx.objectStore('activeRun').put(slots[0], 'current')
        tx.objectStore('activeRun').put(slots[1], 'slot2')
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onabort = () => reject(tx.error)
      }
    })
  })
  const before = await inspect(page)
  expect(before.p.study).toMatchObject({ lp: 17, rp: 417 })
  expect(before.keys).toEqual([])
  // Abort after the profile write has been enqueued, before the transaction can commit.
  const interrupted = await page.evaluate(async () => {
    const path = '/src/run/device.ts'
    const { loadDevice } = (await import(path)) as typeof import('../src/run/device')
    const write = IDBObjectStore.prototype.put
    try {
      IDBObjectStore.prototype.put = function (...args: Parameters<typeof write>) {
        const req = write.apply(this, args)
        if (this.name === 'profile') this.transaction.abort()
        return req
      }
      return (await loadDevice()).unavailable
    } finally {
      IDBObjectStore.prototype.put = write
    }
  })
  expect(interrupted).toBe(true)
  expect(await inspect(page)).toEqual(before)
  const [pe, so] = await Promise.all([load(page, 1), load(other, 2)])
  expect(pe.profile).toEqual(so.profile)
  expect([pe.phase, so.phase]).toEqual(['BATTLE', 'BATTLE'])
  expect([pe.raw, so.raw]).toEqual(before.raw)
  expect([so.other, pe.other]).toEqual(before.raw)
  const after = await inspect(page)
  const marker = { origin: 'legacy', pe: true, ho: true, so19: true, refund: 28 }
  expect(after.p.study).toMatchObject({
    version: '0.9.2',
    transfer092: marker,
    lp: 45,
    rp: 417,
    cover: 'gold',
    claimed: ['gold'],
  })
  expect(after.p.rev).toBe(before.p.rev + 1)
  expect(after.keys).toEqual([[after.p.profileId, 'migration', '0.9.2']])
  expect(after.receipts).toEqual([marker])
  expect(after.raw).toEqual(before.raw)
  await page.reload()
  await load(page, 1)
  expect(await inspect(page)).toEqual(after)
  // Finish each legacy battle from the actual command log and ensure no second settlement.
  for (const seat of [1, 2] as const) {
    const status = await page.evaluate(async (seat) => {
      const path = '/src/run/index.ts'
      const { loadDevice, commitDevice, advanceRun } = (await import(path)) as typeof import('../src/run')
      let d = await loadDevice(seat)
      const other = d.other?.slot.raw
      for (let n = 0; n < 50; n++) {
        const s = d.slot.state!
        if (s.phase === 'RESULT')
          return { profile: d.profile, otherSame: other === d.other?.slot.raw, phase: s.phase }
        if (!s.battle) throw Error('이전 전투 없음')
        const r = advanceRun(s, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: s.battle.rev } })
        if (!r.ok) throw Error(r.error)
        const saved = await commitDevice(d, r.state)
        if (!saved || (await commitDevice(d, r.state))) throw Error('이전 정산 충돌')
        d = saved
      }
      throw Error('이전 전투가 끝나지 않음')
    }, seat)
    expect(status).toMatchObject({ otherSame: true, phase: 'RESULT' })
    expect(status.profile.study?.lp).toBe(45)
  }
  const settled = await inspect(page)
  expect(settled.keys).toHaveLength(3)
  for (const id of ['previous1', 'previous2']) expect(settled.keys).toContainEqual(['museum', id, 'learning'])
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('daesongAscent')
        req.onsuccess = () => {
          const tx = req.result.transaction('receipts', 'readwrite')
          tx.objectStore('receipts').delete(['museum', 'migration', '0.9.2'])
          tx.onabort = () => reject(tx.error)
          tx.oncomplete = () => {
            req.result.close()
            resolve()
          }
        }
      }),
  )
  expect((await load(page, 1)).error).toContain('영수증')
  expect((await inspect(page)).p).toEqual(settled.p)
})
test('0.9.2 학습 경로, 방향키와 새 무료 교과', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
  await page.getByTestId('learning').click()
  await page.getByTestId('node-mind').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('node-SO')).toBeFocused()
  await expect(page.getByTestId('node-SO')).toHaveAccessibleName(/사회.*학습 완료/)
  for (const [key, price] of [
    ['PE', 10],
    ['HO', 23],
    ['SO.relic', 10],
  ] as const) {
    await page.getByTestId('node-' + key).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('study-remaining')).toContainText(price + '점')
  }
  await page.getByTestId('study-fit').click()
  if (process.env.CAPTURE092)
    await page.screenshot({ path: 'docs/verification/v0.9.2/study092.png', animations: 'disabled' })
})
