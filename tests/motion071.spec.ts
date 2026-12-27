import { test, expect } from '@playwright/test'
test('김우유 · 빨대, 팩 접기, 이단 옆차기와 멈춘 초침', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() =>
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ masterMuted: true, speed: 1, reduced: false, shake: false }),
    ),
  )
  page.on('pageerror', (error) => {
    throw error
  })
  page.on('console', (m) => {
    if (m.text().includes('전투 연출 중단')) throw Error(m.text())
  })
  await page.goto('/tests/motion07.html?fight=MILK071')
  const next = async () => {
    await page.getByTestId('end').click()
    await expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
  }
  const foe = page.locator('[data-sprite=milk071]')
  await expect(foe).toBeVisible()
  const intent = page.getByTestId('intent-e1')
  await expect(intent).toHaveAccessibleName('공격, 빨대 찍기, 11 피해')
  const life = page.locator('.player .life strong')
  await next()
  await expect(life).toHaveText('76/80')
  await expect(page.locator('[data-relic=R54]')).toHaveAttribute('data-used', 'true')
  await expect(intent).toHaveAccessibleName('방어, 팩 접기, 방어 12')
  await next()
  await expect(intent).toHaveAccessibleName('공격, 이단 옆차기, 9 피해씩 2회')
  await expect(page.locator('.foe [data-block-icon]')).toContainText('12')
  if (process.env.DAWN_LOOK) await page.screenshot({ path: '.local-tools/071-milk.png' })
  await next()
  await expect(life).toHaveText('58/80')
  await expect(intent).toHaveAccessibleName('공격, 빨대 찍기, 11 피해')
  await expect(foe).toHaveAttribute('data-frame', 'idle')
  await expect(page.locator('[data-effects]')).toHaveCount(0)
})
