import { test, expect } from '@playwright/test'

test('학생 외형과 설정은 이어하기의 원본 카드와 판정 기록을 보존한다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  const click = (id: string) => page.getByTestId(id).click()
  const snapshot = () =>
    page.evaluate(
      () =>
        new Promise<string>((resolve, reject) => {
          const open = indexedDB.open('daesongAscent')
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const db = open.result
            const entry = db.transaction('activeRun').objectStore('activeRun').get('current')
            entry.onsuccess = () => resolve(entry.result?.raw)
            entry.onerror = () => reject(entry.error)
            db.close()
          }
        }),
    )
  const card = page.locator('.hand .card[data-id=BA01]').first()
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('daesongAscent.tutorial.v1', 'done')
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ hero: 'unknown', speed: 1, reduced: false, masterMuted: true, shake: false }),
    )
  })
  await page.reload()
  await click('new-run')
  await page.getByTestId('advanced-seed').click()
  await page.locator('#run-seed').fill('3')
  await click('create-run')
  await expect(page.getByTestId('hero-boy')).toHaveAttribute('aria-pressed', 'true')
  for (const id of ['hero-girl', 'course-TE', 'starter-TE11']) await click(id)
  await expect(page.locator('svg[data-actor=student] [data-sprite=girl]')).toBeVisible()
  await expect(card).toHaveAccessibleName(/연필 내려긋기/)
  await expect(card.locator('[data-card-art=BA01]')).toHaveAttribute('data-mint-art', 'BA01-girl')
  await expect(page.locator('.mint-room[data-mint-zone="0"] .mint-curtain')).toHaveCount(1)
  const saved = await snapshot()
  expect(saved).toBeTruthy()
  await page.reload()
  await click('resume-run')
  await expect(card).toContainText('연필 내려긋기')
  await page.evaluate(() => document.fonts.ready)
  if (process.env.UI_EVIDENCE === '1') await page.screenshot({ path: '.local-tools/42-girl.png' })
  await click('settings')
  await click('hero-boy')
  await page.getByLabel('모션 줄이기').check()
  await page.getByLabel('효과색 표시').uncheck()
  await page.keyboard.press('Escape')
  await expect(card).toHaveAccessibleName(/펜 찌르기/)
  await expect(card.locator('[data-card-art=BA01]')).toHaveAttribute('data-mint-art', 'BA01')
  await expect(page.locator('.mint-room')).toHaveAttribute('data-hushed', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-no-effect-colors', '')
  expect(await snapshot()).toBe(saved)
})
