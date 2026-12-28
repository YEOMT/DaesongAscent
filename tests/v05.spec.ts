import { seedDraws } from './seedDraws'
import { expect, test } from '@playwright/test'

test('국어 첫 전투 · 원고와 방어, 저장된 보상, 세로 지도와 상담', { tag: '@smoke' }, async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() =>
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 0, reduced: true, masterMuted: true, shake: false }),
    ),
  )
  const click = (id: string) => page.getByTestId(id).click()
  const card = (id: string) => page.locator('.hand .card[data-id=' + id + ']').first()
  const idle = () => expect(page.locator('[data-busy=true]')).toHaveCount(0)
  const play = async (id: string) => {
    await card(id).dblclick()
    await idle()
  }
  const end = async (nextTurn: number) => {
    await click('end')
    await idle()
    await expect(page.locator('.turn')).toHaveText(nextTurn + '턴')
  }
  await page.goto('/?classic')
  await click('new-run')
  await expect(page.locator('#run-seed, #seed-range, [data-testid="advanced-seed"]')).toHaveCount(0)
  await expect(page.getByTestId('create-run')).toBeEnabled()
  await seedDraws(page, 3)
  await click('create-run')
  await expect(page.locator('.courses05 button')).toHaveCount(12)
  await click('course-KO')
  await expect(page.locator('[data-offer]')).toHaveCount(3)
  await expect(page.locator('[data-portrait=korean]')).toBeVisible()
  await click('starter-KO01')
  await expect(page.locator('.current-intent')).toContainText('7')
  await play('BA01')
  await expect(page.locator('[data-resource=manuscript]')).toContainText('7')
  await expect(card('KO01')).toContainText('8 피해')
  await play('KO01')
  await expect(page.locator('[data-resource=manuscript]')).toHaveCount(0)
  await play('BA02')
  await expect(page.locator('.player .block')).toContainText('8')
  await end(2)
  await expect(page.locator('.player')).toContainText('80/80')
  await play('BA01')
  await play('BA01')
  await end(3)
  await play('BA01')
  await expect(card('KO01')).toContainText('8 피해')
  await play('KO01')
  await expect(page.locator('[data-offer]')).toHaveCount(3)
  await expect(page.getByTestId('balance')).toContainText('700원')
  const offers = () =>
    page.locator('[data-offer]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-offer')))
  const before = await offers()
  await page.reload()
  await click('resume-run')
  await expect(page.locator('[data-offer]')).toHaveCount(3)
  expect(await offers()).toEqual(before)
  await click('reward-KO04')
  const route = page.getByRole('region', { name: '등반 지도' })
  await expect(route.locator('.level05')).toHaveCount(20)
  await expect(route.locator('.pin05:enabled')).toHaveCount(3)
  await expect(route.locator('button[aria-current=step]')).toBeInViewport()
  await expect(route.locator('[title],[aria-description]')).toHaveCount(0)
  expect(await route.ariaSnapshot()).not.toMatch(/선생님|%|이득|추천|위험/)
  await page.setViewportSize({ width: 360, height: 800 })
  const help = page.getByRole('button', { name: '2층, 상담', exact: true })
  await help.scrollIntoViewIfNeeded()
  const bounds = (await help.boundingBox())!
  expect(bounds.width).toBeGreaterThanOrEqual(44)
  await page.mouse.move(bounds.x + 20, bounds.y + 20)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 31, bounds.y + 20)
  await page.mouse.up()
  await expect(route).toBeVisible()
  await help.press('Enter')
  await expect(page.getByRole('heading', { name: '상담' })).toBeVisible()
  await click('leave')
  // The map appears after the asynchronous save commits. Reload only then.
  await expect(route.locator('[aria-current=step]')).toHaveAccessibleName('2층, 상담')
  await page.reload()
  await click('resume-run')
  await expect(route.locator('[aria-current=step]')).toHaveAccessibleName('2층, 상담')
  await expect(route.locator('[aria-current=step]')).toBeInViewport()
  expect(errors).toEqual([])
})
