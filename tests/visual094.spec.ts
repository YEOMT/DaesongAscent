import { test, expect } from '@playwright/test'
import cards from '../src/data094/cards094.json' with { type: 'json' }
test('094 정규·강화 카드 480개와 여섯 유물의 원화', async ({ page }) => {
  await page.goto('/tests/visual094.html?art')
  await expect(page.locator('[data-preview]')).toHaveCount(480)
  const views = await page
    .locator('[data-preview]')
    .evaluateAll((els) =>
      els.map((e) => [
        e.querySelector('.name08')?.textContent,
        e.querySelector('.cost08')?.textContent,
        e.querySelector('[data-grade]')?.getAttribute('data-grade'),
        e.textContent,
      ]),
    )
  for (const [i, view] of views.entries()) {
    const row = cards[Math.floor(i / 2)]
    expect(view[0]).toContain(row.name)
    const cost = i % 2 ? row.upgradeCost : row.cost
    expect(view[1], row.id).toBe(String(cost))
    expect(view[2]).toBe(row.rarity)
    expect(view[3]).not.toMatch(/[{}]|undefined|NaN/)
  }
  const art = page.locator('[data-relic] img')
  await expect(art).toHaveCount(6)
  const sources = await art.evaluateAll(async (imgs) =>
    Promise.all(
      imgs.map(async (e) => {
        const img = e as HTMLImageElement
        await img.decode()
        return img.naturalWidth ? img.src : ''
      }),
    ),
  )
  expect(sources).not.toContain('')
  expect(new Set(sources).size).toBe(6)
})
for (const [width, height] of [
  [360, 800],
  [844, 390],
  [768, 1024],
  [1366, 768],
]) {
  test.describe('094 ' + width, () => {
    test.use({ viewport: { width, height }, hasTouch: width <= 844 })
    test('미술 시험 · 충전과 2턴 복귀', async ({ page }, info) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto('/tests/visual094.html')
      await expect(page.locator('.exam09')).toBeVisible()
      await expect(page.locator('.energy strong')).toHaveText('4')
      await expect(page.locator('.hand .card')).toHaveCount(5)
      const sizes = await page
        .locator('.hand .copy08')
        .evaluateAll((els) => els.map((x) => x.scrollHeight - x.clientHeight))
      expect(sizes).toEqual([0, 0, 0, 0, 0])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (process.env.CAPTURE094 && [360, 1366].includes(width))
        await page.screenshot({
          path: 'docs/verification/v0.9.4/' + info.project.name + '-' + width + '.png',
        })
      const end = page.getByTestId('end')
      if (width <= 844) await end.tap()
      else await end.click()
      await expect(page.locator('.turn')).toHaveText('2턴')
      await expect(page.locator('.energy strong')).toHaveText('4')
      expect(errors).toEqual([])
    })
  })
}
