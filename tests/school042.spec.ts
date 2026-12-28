import { expect, test, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import type { Profile } from '../src/run'

// Stop on a real reward and replay through the same settlement as the app.
function reward() {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        `
import {walk03} from './tests/term-path.ts'
import {start04,blankProfile,applyRun,exportRun} from './src/run/index.ts'
import {settlement} from './src/run/profile.ts'
let p = blankProfile('mint42'), s=start04(0,'school42',p)
for (const c of walk03(s, v=>v.phase==='REWARD').commands){
  const t=applyRun(s,c).state
  p=settlement(p,s,t).profile
  s=t
}
process.stdout.write(JSON.stringify({profile:p,active:{raw:exportRun(s),runId:s.runId,rev:s.rev}}))
`,
      ],
      { encoding: 'utf8' },
    ),
  ) as { profile: Profile; active: { raw: string; runId: string; rev: number } }
}

async function setup(page: Page) {
  await page.goto('/?classic')
  await expect(page.getByTestId('gallery')).toBeEnabled()
  await page.evaluate(
    ({ profile, active }) =>
      new Promise<void>((resolve, reject) => {
        localStorage.setItem(
          'daesongAscent.prefs.v1',
          JSON.stringify({ hero: 'girl', speed: 0, reduced: true, masterMuted: true, shake: false }),
        )
        const request = indexedDB.open('daesongAscent')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction(['activeRun', 'profile', 'receipts'], 'readwrite')
          tx.objectStore('activeRun').put(active, 'current')
          tx.objectStore('profile').put(profile, 'current')
          tx.objectStore('receipts').add({ points: 1 }, [profile.profileId, active.runId, 1, 'TE'])
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
    reward(),
  )
  await page.reload()
  await page.getByTestId('resume-run').click()
}

for (const [width, height] of [
  [1280, 720],
  [360, 800],
]) {
  test('민트 학교 · ' + width + 'px · 보상, 시간표, 매점과 학생별 기본기 검색', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height })
    const click = (id: string) => page.getByTestId(id).click()
    const look = async (name: string) => {
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('[data-art-error]')).toHaveCount(0)
      if (process.env.MINT_SCHOOL_LOOK === '1') {
        await page.screenshot({
          path: '.local-tools/42-' + name + (width === 360 ? '-small' : '') + '.png',
          animations: 'disabled',
          fullPage: name !== 'gallery',
        })
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    await setup(page)
    await expect(page.locator('.draft-title [data-portrait="technology"]')).toBeVisible()
    await look('reward')
    if (width === 360) {
      await page.setViewportSize({ width: 667, height: 375 })
      await expect(page.locator('[data-draft041="row"]')).toBeVisible()
      for (const b of await page.locator('.draft-pick,.inspect-starter,.pass-card').all())
        await expect(b).toBeInViewport({ ratio: 0.99 })
      if (process.env.MINT_SCHOOL_LOOK === '1')
        await page.screenshot({ path: '.local-tools/42-reward-landscape.png', animations: 'disabled' })
      await page.setViewportSize({ width, height })
    }
    await page.locator('.draft-pick').first().click()
    await expect(page.getByTestId('enter-shop')).toBeVisible()
    await expect(page.locator('.rail-stop[data-access="current"]')).toHaveCount(1)
    await page.locator('.rail-stop[data-kind="shop"][data-access="next"]').first().click()
    await expect(page.locator('.destinations [data-spot="shop"]')).toBeVisible()
    await look('map')
    if (width === 1280) {
      await page.setViewportSize({ width: 820, height: 960 })
      await expect(page.locator('.rail-stop[data-access="current"]')).toBeInViewport({ ratio: 1 })
      await expect(page.getByTestId('enter-shop')).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(820)
      if (process.env.MINT_SCHOOL_LOOK === '1')
        await page.screenshot({ path: '.local-tools/42-map-tablet.png', animations: 'disabled' })
      await page.setViewportSize({ width, height })
    }
    await click('enter-shop')
    await expect(page.getByTestId('buy-removal')).toBeVisible()
    await expect(page.locator('.school-scene [data-spot="shop"]')).toBeVisible()
    await look('school')
    await page.locator('.shop-grid [data-stock="ready"]').first().click()
    await expect(page.locator('.shop-grid [data-stock="sold"]')).toHaveCount(1)
    await click('home')
    await click('gallery')
    await expect(page.getByTestId('collection')).toBeVisible()
    await expect(page.getByTestId('entry-EN01').locator('[data-card-art]')).toBeVisible()
    const last = page.getByTestId('entry-EN20')
    await expect(last.locator('[data-card-art]')).toHaveCount(0)
    await look('gallery')
    await last.scrollIntoViewIfNeeded()
    await expect(last.locator('[data-card-art]')).toBeVisible()
    for (const query of ['펜 찌르기', '연필 내려긋기']) {
      await page.getByTestId('gallery-search').fill(query)
      await expect(page.getByTestId('entry-BA01')).toContainText('연필 내려긋기')
      await expect(page.getByTestId('entry-BA01').locator('[data-mint-art="BA01-girl"]')).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}
