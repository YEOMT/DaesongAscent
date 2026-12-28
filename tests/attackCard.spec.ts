import { test, expect, type Page } from '@playwright/test'

async function open(page: Page, speed: 0 | 1 | 2 = 1, reduced = false, hero: 'girl' | 'boy' = 'boy') {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript((prefs) => localStorage.setItem('daesongAscent.prefs.v1', JSON.stringify(prefs)), {
    speed,
    reduced,
    hero,
    masterMuted: true,
    shake: false,
  })
  await page.goto('/tests/motion07.html?hand074=nine')
  await expect(page.locator('.hand .card')).toHaveCount(9)
  await page.evaluate(() => document.fonts.ready)
}
test('작은 손패도 긴 이름과 행동, 소모량이 잘리지 않고 비교 카드가 한 장씩 보인다', async ({ page }) => {
  await open(page)
  for (const [width, height] of [
    [844, 390],
    [320, 568],
    [768, 1024],
    [1024, 600],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    const card = page.locator('.card[data-id=AR06]')
    await card.focus()
    await expect(card).toBeInViewport({ ratio: 0.99 })
    const tooSmall = await page.locator('.hand .sheet041').evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const rect = node.getBoundingClientRect()
        let previous = node.querySelector('.ill')!.getBoundingClientRect().bottom
        return Array.from(node.querySelectorAll('.cname,.mainline,.minor'))
          .filter((el) => {
            const box = el.getBoundingClientRect()
            const overlap = box.top < previous - 1
            previous = box.bottom
            const min = el.matches('.minor') ? 12 : 13
            return (
              parseFloat(getComputedStyle(el).fontSize) < min ||
              overlap ||
              el.scrollWidth > el.clientWidth + 1 ||
              box.bottom > rect.bottom ||
              box.left < rect.left - 1 ||
              box.right > rect.right + 1
            )
          })
          .map((el) => el.textContent)
      }),
    )
    expect(tooSmall).toEqual([])
    if (process.env.LOOK075) {
      await page.keyboard.press('Escape')
      await page.screenshot({ path: '.local-tools/075-hand-' + width + '.png' })
    }
    if (width === 320) {
      await page.keyboard.press('i')
      const rules = page.locator('.info041 :is(.rule072,[data-live-card])')
      await expect(rules).toHaveCount(2)
      expect(
        await rules.evaluateAll((items) =>
          items.every(
            (item) =>
              parseFloat(getComputedStyle(item).fontSize) >= 16 && item.scrollWidth <= item.clientWidth + 1,
          ),
        ),
      ).toBe(true)
      if (process.env.LOOK075) await page.screenshot({ path: '.local-tools/075-compare.png' })
      const detail = page.locator('.compare041 .card041')
      await expect(detail).toHaveCount(2)
      const [a, b] = await detail.evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().toJSON()),
      )
      expect(a.width).toBeGreaterThanOrEqual(185)
      expect(b.top).toBeGreaterThan(a.bottom)
      await page.keyboard.press('Escape')
    }
  }
})
for (const speed of [1, 2] as const)
  test('뚜껑이 날아간 뒤 명중하고 잔상이 지워진다 · ' + speed + '배', async ({ page }) => {
    await open(page, speed)
    await page.clock.install({ time: new Date('2026-12-28T01:00:00Z') })
    await page.clock.pauseAt(new Date('2026-12-28T01:00:01Z'))
    await page.locator('.hand .card[data-id=SC12]').click()
    await page.getByTestId('e1').click()
    const stage = page.locator('svg[data-effects]')
    await page.clock.runFor(210 / speed)
    await expect(stage.locator('[data-card-trail=SC12]').first()).toBeVisible()
    await expect(stage.locator('[data-effect=damage]')).toHaveCount(0)
    await page.clock.runFor(160 / speed)
    await expect(stage.locator('[data-flight=SC12]')).toHaveCount(0)
    await expect(stage.locator('[data-card-impact=SC12][data-contact=e1]')).toHaveCount(1)
    await expect(stage.locator('[data-effect=damage]')).toHaveText('−20')
    if (speed === 1 && process.env.LOOK075) await page.screenshot({ path: '.local-tools/075-impact.png' })
    await page.clock.runFor(320 / speed)
    await expect(stage).toHaveCount(0)
    await expect(page.locator('[data-sprite=boy]')).toHaveAttribute('data-frame', 'idle')
  })
for (const [speed, reduced] of [
  [0, false],
  [1, true],
] as const)
  test('즉시 또는 동작 줄이기에서 궤적 없이 한 번만 적용 · ' + speed, async ({ page }) => {
    await open(page, speed, reduced)
    await page.evaluate(() => {
      const watch = new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.addedNodes) {
            if (node instanceof Element && node.matches('[data-card-impact],[data-card-trail],[data-flight]'))
              performance.mark('unexpected-motion')
          }
      })
      watch.observe(document.querySelector('.stage')!, { childList: true, subtree: true })
    })
    await page.locator('.hand .card[data-id=BA01]').click()
    await page.getByTestId('e1').click()
    await expect(page.locator('.foe .life strong')).toHaveText('79/86')
    await expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
    expect(await page.evaluate(() => performance.getEntriesByName('unexpected-motion').length)).toBe(0)
  })

for (const hero of ['boy', 'girl'] as const)
  test('정규 등반 기본 공격의 첫 접점과 복귀 · ' + hero, async ({ page }) => {
    await open(page, 1, false, hero)
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.clock.install({ time: new Date('2026-12-28T01:00:00Z') })
    await page.clock.pauseAt(new Date('2026-12-28T01:00:01Z'))
    const actor = page.locator('[data-sprite=' + hero + ']')
    const hp = page.locator('.foe .life strong')
    const hand = page.locator('.hand')
    const before = await hand.boundingBox()
    await page.locator('.hand .card[data-id=BA01]').click()
    await page.getByTestId('e1').click()
    // The exact 250/500 ms mapping is tested against the timeline. Allow one
    // animation frame on either side of contact in the live UI.
    await page.clock.runFor(235)
    await expect(hp).toHaveText('86/86')
    await expect(page.locator('[data-effect=damage]')).toHaveCount(0)
    await page.clock.runFor(42)
    await expect(actor).toHaveAttribute('data-frame', 'attack')
    await expect(hp).toHaveText('79/86')
    await expect(page.locator('[data-card-impact=BA01][data-contact=e1]')).toHaveCount(1)
    await expect(page.locator('[data-effect=damage]')).toHaveText('−7')
    expect(await hand.boundingBox()).toEqual(before)
    if (process.env.LOOK075) await page.screenshot({ path: '.local-tools/075-' + hero + '.png' })
    await page.clock.runFor(250)
    await expect(actor).toHaveAttribute('data-frame', 'idle')
    await expect(page.locator('svg[data-effects]')).toHaveCount(0)
    await expect(hp).toHaveText('79/86')
  })
