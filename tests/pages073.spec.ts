import { seedDraws } from './seedDraws'
import { expect, test } from '@playwright/test'

test(
  '0.7.3 · 프로젝트 하위 경로에서 수강, 카드 수령, 드로우와 이어하기',
  { tag: '@smoke' },
  async ({ page }) => {
    const project = 'http://127.0.0.1:12574/DaesongAscent/'
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith(project)) errors.push(request.url())
    })
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.url())
    })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.addInitScript(() => {
      localStorage.setItem(
        'daesongAscent.prefs.v1',
        JSON.stringify({ speed: 1, masterMuted: true, reduced: false, shake: true }),
      )
      // Record the production animation calls, even when the device skips a paint.
      const animate = Element.prototype.animate
      Element.prototype.animate = function (frames, options) {
        const duration = typeof options === 'object' ? options.duration : options
        if (this.matches('.card041') && this.closest('[data-offer]') && duration === 180)
          performance.mark('offer073')
        if (this.matches('body > .card041[data-fx073]') && duration === 220) performance.mark('receive073')
        if (this.closest('.hand') && duration === 125) performance.mark('draw073')
        return animate.call(this, frames, options)
      }
    })
    const count = (name: string) =>
      page.evaluate((key) => performance.getEntriesByName(key, 'mark').length, name)
    const press = async (id: string) => page.getByTestId(id).click()
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto(project)
    const draws = await seedDraws(page, 1)
    await press('new-run')
    await expect(page.locator('.pin05[data-course]')).toHaveCount(3)
    expect(await draws()).toBe(1)
    await press('course-SC')
    await expect(page.locator('[data-offer]')).toHaveCount(3)
    await expect.poll(() => count('offer073')).toBe(3)
    await page.setViewportSize({ width: 360, height: 740 })
    await expect(page.getByTestId('starter-SC04')).toBeEnabled()
    await press('starter-SC04')
    const hand = page.locator('.hand .card')
    await expect(hand.first()).toBeVisible()
    await expect(page.locator('.hand .card[data-id="SC04"]')).toHaveCount(1)
    expect(await count('offer073')).toBe(3)
    await expect.poll(() => count('receive073')).toBe(1)
    await page.setViewportSize({ width: 844, height: 390 })
    const prior = await count('draw073')
    await press('end')
    await expect.poll(() => count('draw073')).toBeGreaterThan(prior)
    await expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
    const ids = () => hand.evaluateAll((cards) => cards.map((card) => card.getAttribute('data-id')))
    const after = await ids()
    expect(after.length).toBeGreaterThan(0)
    await page.reload()
    await press('resume-run')
    await expect(hand).toHaveCount(after.length)
    expect(await ids()).toEqual(after)
    expect(await count('offer073')).toBe(0)
    expect(await count('receive073')).toBe(0)
    expect(await count('draw073')).toBe(0)
    expect(errors).toEqual([])
  },
)
