import { expect, test, type Page } from '@playwright/test'
import type { Study08 } from '../src/run/study08'

async function account(page: Page, seed?: Study08) {
  return page.evaluate(
    (initial) =>
      new Promise<{ rev: number; study: Study08 }>((resolve, reject) => {
        const open = indexedDB.open('daesongAscent')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction('profile', initial ? 'readwrite' : 'readonly')
          const profiles = tx.objectStore('profile')
          const request = profiles.get('current')
          request.onsuccess = () => {
            if (initial) profiles.put({ ...request.result, study: initial }, 'current')
          }
          tx.oncomplete = () => {
            db.close()
            resolve({ rev: request.result.rev, study: request.result.study })
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
    seed,
  )
}

// Keep a real overlapping transaction open until both tabs dispatch their UI
// actions. Neither tab can see a successful write or a broadcast in advance.
async function together(a: Page, b: Page, testid: string) {
  const barrier = await a.evaluateHandle(
    () =>
      new Promise<() => void>((resolve, reject) => {
        const open = indexedDB.open('daesongAscent')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction('profile', 'readwrite')
          tx.oncomplete = () => db.close()
          tx.onabort = () => {
            db.close()
            reject(tx.error)
          }
          const end = performance.now() + 10000
          let release = false
          function keep() {
            tx.objectStore('profile').count().onsuccess = () => {
              if (release || performance.now() > end) return
              resolve(() => {
                release = true
              })
              keep()
            }
          }
          keep()
        }
      }),
  )
  try {
    await Promise.all([a, b].map((p) => p.getByTestId(testid).click()))
  } finally {
    await barrier.evaluate((release) => release())
    await barrier.dispose()
  }
  const stale = async () => Promise.all([a, b].map((p) => p.getByTestId('stale-run').isVisible()))
  await expect.poll(async () => (await stale()).filter(Boolean)).toHaveLength(1)
  const loser = (await stale())[0] ? a : b
  await loser.getByTestId('reload-run').click()
  await expect(loser.getByTestId('stale-run')).toHaveCount(0)
  return loser
}

test('0.8 두 저장 자리 동시 학습 및 표지 수령 시 한 요청만 반영하고 나머지는 최신 상태를 읽는다', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('learning')).toBeEnabled()
  const initial = {
    ...(await account(page)).study,
    discoveries: ['MA01', 'MA02', 'MA03', 'BA01', 'BA02', 'BA03'].map((id) => 'discovery-v1/card/' + id),
    rp: 6,
    lp: 6,
  }
  const { rev } = await account(page, initial)
  const other = await context.newPage()
  await Promise.all([page.reload(), other.goto('/')])
  await expect(other.getByTestId('learning')).toBeEnabled()
  await other.getByTestId('slot-2').click()
  const tabs = [page, other]
  for (const [i, tab] of tabs.entries()) {
    await expect(tab.getByTestId('slot-' + (i + 1))).toHaveAttribute('aria-pressed', 'true')
    await tab.getByTestId('learning').click()
    await expect(tab.getByTestId('study-lp')).toHaveText('6')
    await tab.getByTestId(i ? 'node-KO.common' : 'node-MA.common').click()
    await expect(tab.getByTestId('study-buy')).toBeEnabled()
  }
  const stale = await together(page, other, 'study-buy')
  const winner = stale === page ? 'KO.common' : 'MA.common'
  const after = await account(page)
  expect(after).toEqual({ rev: rev + 1, study: { ...initial, owned: [...initial.owned, winner], lp: 3 } })
  for (const tab of tabs) {
    if (tab === stale) await tab.getByTestId('learning').click()
    await expect(tab.getByTestId('study-lp')).toHaveText('3')
    await expect(tab.getByTestId('node-' + winner)).toHaveAccessibleName(/학습 완료/)
    await tab.getByTestId('study-close').click()
    await tab.getByTestId('gallery').click()
    await expect(tab.getByTestId('research-claim')).toBeEnabled()
  }
  await together(page, other, 'research-claim')
  expect(await account(other)).toEqual({
    rev: rev + 2,
    study: { ...after.study, claimed: ['apricot'], cover: 'apricot' },
  })
  for (const tab of tabs) {
    await tab.reload()
    await tab.getByTestId('gallery').click()
    await expect(tab.getByTestId('research-rp')).toHaveText('6 / 15 RP')
    await expect(tab.getByTestId('research-claim')).toHaveCount(0)
    await tab.getByTestId('research-covers').click()
    await expect(tab.getByTestId('cover-apricot')).toHaveText('사용 중')
  }
})
