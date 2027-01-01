import { expect, test } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import type { museum091 } from './collection091-fixture'

test('두 자리 복원과 375점 승계, 417점 도감의 108개 유물', async ({ page }) => {
  const fixture: ReturnType<typeof museum091> = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        "import {museum091} from './tests/collection091-fixture.ts';process.stdout.write(JSON.stringify(museum091()))",
      ],
      { encoding: 'utf8' },
    ),
  )
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (id: string) => page.getByTestId(id)
  const click = async (id: string) => button(id).click()
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
  await expect(button('new-run')).toBeEnabled()
  async function seed(full = false) {
    await page.evaluate(
      ({ f, full }) =>
        new Promise<void>((resolve, reject) => {
          const req = indexedDB.open('daesongAscent')
          req.onerror = () => reject(req.error)
          req.onsuccess = () => {
            const db = req.result
            const tx = db.transaction(['profile', 'activeRun', 'receipts'], 'readwrite')
            // Each fixture is a complete pre-migration database, including its receipt store.
            tx.objectStore('receipts').delete([f.profile.profileId, 'migration', '0.9.2'])
            tx.objectStore('profile').put(full ? f.updated : f.profile, 'current')
            if (!full) tx.objectStore('activeRun').put(f.old[0], 'current')
            tx.objectStore('activeRun').put(full ? f.second : f.old[1], 'slot2')
            tx.oncomplete = () => {
              db.close()
              resolve()
            }
            tx.onabort = () => reject(tx.error)
          }
        }),
      { f: fixture, full },
    )
    await page.reload()
    await expect(button('resume-run')).toBeEnabled()
  }
  const read = () =>
    page.evaluate(
      () =>
        new Promise<Pick<ReturnType<typeof museum091>, 'profile' | 'old'>>((resolve, reject) => {
          const req = indexedDB.open('daesongAscent')
          req.onerror = () => reject(req.error)
          req.onsuccess = () => {
            const db = req.result
            const tx = db.transaction(['profile', 'activeRun'])
            const p = tx.objectStore('profile').get('current')
            const a = tx.objectStore('activeRun').get('current'),
              b = tx.objectStore('activeRun').get('slot2')
            tx.oncomplete = () => {
              db.close()
              resolve({ profile: p.result, old: [a.result, b.result] })
            }
            tx.onabort = () => reject(tx.error)
          }
        }),
    )
  await seed()
  await click('gallery')
  await expect(button('research-rp')).toHaveText('375 / 418 RP')
  await click('research-relics')
  await expect(button('research-relics')).toContainText('62/109')
  await expect(page.locator('[data-relic-art="R55"]')).toHaveCount(0)
  if (process.env.CAPTURE091) {
    await page.locator('.filters08').getByRole('button', { name: '공용' }).click()
    await page.screenshot({ path: '.local-tools/collection091-legacy.png' })
  }
  await click('research-close')
  await click('learning')
  await button('node-gp1').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.studied091 [data-relic-art]')).toHaveCount(3)
  await expect(page.locator('.studied091 [data-relic-art="R55"]')).toHaveCount(0)
  for (const id of ['gp3', 'gp4']) {
    await button('node-' + id).focus()
    await page.keyboard.press('Enter')
    await click('study-buy')
    await expect(button('node-' + id)).toHaveAttribute('aria-label', /학습 완료/)
  }
  await expect(button('study-lp')).toHaveText('45')
  await click('study-close')
  await page.reload()
  await click('slot-2')
  await click('resume-run')
  await expect(page.locator('.pin05[data-course]')).toHaveCount(3)
  const restored = await read()
  expect(restored.profile.study).toMatchObject({ rp: 375, lp: 17 + 28, claimed: ['gold'], cover: 'gold' })
  expect(restored.old).toEqual(fixture.old)
  await seed(true)
  await click('learning')
  await button('node-SC.relic').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.studied091 [data-relic-art]')).toHaveCount(4)
  await expect(page.locator('.studied091 [data-relic-art="R62"]')).toBeVisible()
  if (process.env.CAPTURE091) await page.screenshot({ path: '.local-tools/collection091-learn.png' })
  await click('study-close')
  await click('gallery')
  await expect(button('research-rp')).toHaveText('417 / 418 RP')
  await click('research-relics')
  await expect(button('research-relics')).toContainText('108/109')
  await expect(page.locator('[data-relic-art]')).toHaveCount(108)
  await expect(page.locator('[data-relic-art="R55"]')).toHaveAttribute('data-mint-art', 'R05')
  await expect(page.locator('[data-art-error]')).toHaveCount(0)
  if (process.env.CAPTURE091) {
    await page.locator('.filters08').getByRole('button', { name: '공용' }).click()
    await page.screenshot({ path: '.local-tools/collection091-current.png' })
  }
  await page.locator('.filters08').getByRole('button', { name: '시험' }).click()
  await expect(page.locator('[data-relic-art]')).toHaveCount(24)
  await page.locator('[data-relic-art]').evaluateAll(async (icons) => {
    await Promise.all(
      icons.map(async (el) => {
        const image = el instanceof HTMLImageElement ? el : new Image()
        if (image !== el) image.src = el.querySelector('image')!.href.baseVal
        await image.decode()
        if (!image.naturalWidth) throw Error('그림 누락')
      }),
    )
  })
  for (const width of [1366, 390]) {
    await page.setViewportSize(width === 1366 ? { width, height: 768 } : { width, height: 844 })
    expect(await page.locator('.entries08').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    expect(await page.locator('.shelfTitle08 strong').evaluate((el) => el.clientHeight < 32)).toBe(true)
    if (process.env.CAPTURE091)
      await page.screenshot({ path: '.local-tools/collection091-' + width + '.png' })
  }
  await page.locator('[data-relic-art="B15"]').click()
  await expect(page.locator('.relicDetail08')).toBeVisible()
  await expect(page.locator('.relicDetail08')).not.toContainText('B15')
  expect((await read()).old).toEqual([fixture.old[0], fixture.second])
  expect(errors).toEqual([])
})
