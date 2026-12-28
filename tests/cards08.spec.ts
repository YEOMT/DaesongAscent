import { test, expect } from '@playwright/test'
import { print08, sizes08 } from './print08'
test('0.8.0 · 기본 309종과 강화 243종의 인쇄·할인된 손패를 같은 화면에서 실측', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/tests/cards08.html')
  await expect(page.locator('.proof08 article')).toHaveCount(552)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of sizes08) {
    await page.setViewportSize({ width, height })
    const report = await print08(page)
    expect(report.cards).toBe(1104)
    expect(report.minBody).toBeGreaterThanOrEqual(width > 760 ? 18 : 16)
    expect(report.minHand).toBeGreaterThanOrEqual(15)
    expect(report.lowestLeading).toBeGreaterThanOrEqual(1.45)
    expect(report.highestLeading).toBeLessThanOrEqual(1.55)
    expect(report.overflow).toBe(0)
    expect(report.failures, String(width)).toEqual([])
  }
})
