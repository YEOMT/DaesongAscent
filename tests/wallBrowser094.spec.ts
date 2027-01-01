import { test, expect, type Locator } from '@playwright/test'
for (const [width, height] of [
  [360, 800],
  [1366, 768],
]) {
  test.describe('첫 벽 ' + width, () => {
    const touch = width === 360
    test.use({ viewport: { width, height }, hasTouch: touch })
    test('체육복 대여와 10층의 두 전투 진입', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const hit = (l: Locator) => (touch ? l.tap() : l.click())
      for (const risk of [false, true]) {
        await page.goto('/tests/wallBrowser094.html')
        const choice = page.locator('[data-choice071=B]')
        await expect(choice).toContainText('체력 −3')
        await expect(page.locator('[data-choice071=A]')).toContainText('45%')
        await hit(choice)
        await expect(page.locator('.result071')).toContainText('방어 +8')
        await hit(page.getByTestId('leave'))
        const next = page.locator('.pin05[data-state=next]')
        await expect(next).toHaveCount(2)
        await expect(page.locator('.legend072')).toContainText('학습 +2')
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        await hit(page.locator('.pin05[data-state=next]' + (risk ? '[data-risk]' : ':not([data-risk])')))
        await expect(page.locator('.hand .card')).toHaveCount(5)
        await expect(page.getByTestId('intent-e1')).toContainText(risk ? '9' : '12')
        if (risk) {
          await expect(page.locator('[data-actor=e1]')).toHaveAttribute('data-kind', 'cleat')
          await expect(page.getByTestId('intent-e2')).toContainText('16')
        } else {
          await expect(page.locator('[data-foe094=SHOE94]')).toBeVisible()
          await hit(page.getByTestId('end'))
          await expect(page.locator('.turn')).toHaveText('2턴')
          await expect(page.getByTestId('intent-e1')).toContainText('6×2')
        }
        expect(errors).toEqual([])
      }
    })
  })
}
