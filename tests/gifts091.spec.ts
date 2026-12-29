import { expect, test, type Locator } from '@playwright/test'

for (const [name, width, height] of [
  ['pc', 1366, 768],
  ['touch', 390, 844],
] as const) {
  test.describe(name, () => {
    const touch = name === 'touch'
    test.use({ viewport: { width, height }, hasTouch: touch })
    test('시험 선물의 정보·지정·수령 및 전투의 예약 취소와 지급', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript(() =>
        localStorage.setItem(
          'daesongAscent.prefs.v1',
          JSON.stringify({ speed: 2, reduced: true, masterMuted: true, shake: false }),
        ),
      )
      const activate = (loc: Locator) => (touch ? loc.tap() : loc.click())
      const shot = async (label: string) => {
        if (process.env.CAPTURE091)
          await page.screenshot({ path: '.local-tools/gifts091-' + label + '-' + name + '.png' })
      }
      const press = (text: RegExp) => activate(page.getByRole('button', { name: text }))
      const close = () => press(/^닫기$/)
      const options = page.locator('.bind091>button')
      const entry = '/tests/gifts091.html'
      await page.goto(entry)
      await expect(page.locator('.gift-body091')).toHaveCount(3)
      await expect(page.locator('.gift-body091 .relic-picture')).toHaveCount(3)
      await expect(page.locator('.gift-body091 .tradeoff091')).toHaveCount(3)
      await expect(page.getByTestId('balance')).toHaveText('1,241원')
      await shot('offer')
      await activate(page.locator('[data-gift=B13] .read091'))
      await expect(page.locator('.info091 li')).toHaveCount(6)
      await close()
      await activate(page.locator('[data-gift=B08] .read091'))
      await expect(page.locator('.info091')).toContainText('13장 → 11장')
      await close()
      await activate(page.getByTestId('relic-B08'))
      await activate(options.first())
      await expect(page.getByRole('button', { name: '선택 확정' })).toBeDisabled()
      await close()
      await activate(page.getByTestId('relic-B08'))
      await expect(page.locator('.bind091 [aria-pressed=true]')).toHaveCount(0)
      await activate(options.first())
      await activate(options.nth(1))
      await expect(page.locator('.bind091 [aria-pressed=true]')).toHaveCount(2)
      await shot('pick')
      await press(/^선택 확정$/)
      await expect(page.getByTestId('run-deck')).toHaveAccessibleName('덱 11장')
      await expect(page.locator('.book05 header')).toContainText('21층')
      await press(/^유물$/)
      await expect(page.locator('.relics05 .relic-picture')).toHaveCount(1)
      await shot('after')
      const begin = async (id: string) => {
        await page.goto(entry + '?' + id)
        const use = page.locator('button[data-relic=' + id + ']')
        await expect(use).toBeEnabled()
        return use
      }
      const idle = async () => expect(page.locator('.battle')).toHaveAttribute('data-busy', 'false')
      const wallet = await begin('B12')
      await expect(page.locator('.exam09')).toContainText('미달 · 대비 방어 8')
      for (let i = 0; i < 2; i++) {
        await page.locator('.hand .card[data-id=BA02]').first().dblclick()
        await expect(page.locator('.hand .card[data-id=BA02]')).toHaveCount(4 - i)
        await idle()
      }
      const hp = async () =>
        Number((await page.locator('.player .vital').innerText()).match(/(\d+)\s*\//)?.[1])
      const earlier = await hp()
      await activate(wallet)
      await expect(wallet).toHaveAttribute('aria-pressed', 'true')
      await idle()
      await activate(wallet)
      await expect(wallet).toHaveAttribute('aria-pressed', 'false')
      await expect(wallet).toHaveAccessibleName(/잔액 60원/)
      await idle()
      await activate(wallet)
      await expect(wallet).toHaveAttribute('aria-pressed', 'true')
      await idle()
      await shot('guard')
      await activate(page.getByTestId('end'))
      await expect(page.locator('.turn')).toHaveText('5턴')
      await idle()
      expect(await hp()).toBe(earlier - 16)
      await expect(wallet).toHaveAccessibleName(/잔액 0원/)
      await shot('paid')
      const unique = await begin('B14')
      await activate(unique)
      await expect(options).toHaveCount(1)
      await shot('single')
      await activate(options.first())
      await expect(unique).toHaveAttribute('aria-pressed', 'true')
      await idle()
      await expect(page.locator('.hand [data-id=KO01] .cost08')).toHaveText('0')
      if (touch) await page.goBack()
      else await activate(unique)
      await expect(unique).toHaveAttribute('aria-pressed', 'false')
      await idle()
      await expect(page.locator('.hand [data-id=KO01] .cost08')).toHaveText('1')
      const discard = await begin('B16')
      await activate(discard)
      await activate(options.first())
      if (touch) await page.goBack()
      else await close()
      await expect(options).toHaveCount(0)
      await expect(page.locator('.hand .card')).toHaveCount(5)
      await expect(page.locator('.energy strong')).toHaveText('3')
      await activate(discard)
      await activate(options.first())
      await activate(options.nth(1))
      await shot('two')
      await press(/^선택 확정 · 2\/3/)
      await expect(page.locator('.hand .card')).toHaveCount(3)
      await idle()
      await expect(page.locator('.energy strong')).toHaveText('5')
      await expect(page.getByTestId('piles')).toHaveAccessibleName(/버림 2장/)
      expect(errors).toEqual([])
    })
  })
}
