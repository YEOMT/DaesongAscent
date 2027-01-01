import { expect, test } from '@playwright/test'
import { seedDraws } from './seedDraws'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import manifest from '../package.json' with { type: 'json' }
for (const device of ['web', 'offline'])
  test('Rev C 약분 · 선택 전후 저장과 이어하기 ' + device, async ({ page, context }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() =>
      localStorage.setItem(
        'daesongAscent.prefs.v1',
        JSON.stringify({ speed: 0, reduced: true, masterMuted: true, shake: false }),
      ),
    )
    await page.setViewportSize(
      device === 'offline' ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    )
    if (device === 'offline') await context.setOffline(true)
    await page.goto(
      device === 'offline'
        ? pathToFileURL(resolve('dist/DaesongAscent-v' + manifest.version + '.html')).href
        : 'http://127.0.0.1:12574/DaesongAscent/',
    )
    const click = (id: string) => page.getByTestId(id).click()
    await expect(page.getByTestId('new-run')).toBeEnabled()
    await seedDraws(page, 0)
    await click('new-run')
    await click('course-MA')
    await click('starter-MA03')
    const card = page.locator('.hand .card[data-id=MA03]').first()
    await expect(card).toContainText('약분')
    await expect(card.locator('.cost08')).toHaveText('1')
    await expect(page.locator('[data-busy=true]')).toHaveCount(0)
    if (process.env.CAPTURE09) await page.screenshot({ path: '.local-tools/hand-' + device + '.png' })
    await card.dblclick()
    const prompt = page.locator('.choice09')
    await expect(prompt).toContainText('약분')
    await page.reload()
    await click('resume-run')
    await expect(prompt).toContainText('약분')
    await prompt.locator('button').first().click()
    await expect(prompt).toHaveCount(0)
    // MA03 itself costs 1 in 0.9.4. The selected card still writes its printed 2.
    await expect(page.locator('.festival-strip')).toContainText('식 1')
    await expect(page.locator('.energy strong')).toHaveText('3')
    await expect(page.locator('.hand .card[data-id=MA03]')).toHaveCount(0)
    await click('end')
    await expect(page.locator('.turn')).toHaveText('2턴')
    await page.reload()
    await click('resume-run')
    await expect(page.locator('.turn')).toHaveText('2턴')
    expect(errors).toEqual([])
  })

test('Rev C · 오답 예고와 대응 손패를 거친 독립 타격', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() =>
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 2, reduced: true, masterMuted: true, shake: false }),
    ),
  )
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/tests/hud081.html?exam09')
  const exam = page.locator('.exam09')
  await expect(exam).toContainText('미달 20×3')
  const next = async (n: number) => {
    await page.getByTestId('end').click()
    await expect(page.locator('.turn')).toHaveText(n + '턴')
    await expect(page.locator('[data-busy=true]')).toHaveCount(0)
  }
  await next(2)
  await next(3)
  await expect(exam).toContainText('이번 턴 제출')
  await next(4)
  await expect(exam).toContainText('미달 · 대비 방어 8')
  await expect(page.locator('.hand .card[data-id=BA02]')).toHaveCount(5)
  if (process.env.CAPTURE09) await page.screenshot({ path: '.local-tools/exam-web.png' })
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(exam).toBeVisible()
  if (process.env.CAPTURE09) await page.screenshot({ path: '.local-tools/exam-offline-width.png' })
  const hp = async () => Number((await page.locator('.player .vital').innerText()).match(/(\d+)\s*\//)?.[1])
  const earlier = await hp()
  for (let i = 0; i < 2; i++) {
    await page.locator('.hand .card[data-id=BA02]').first().dblclick()
    await expect(page.locator('.hand .card[data-id=BA02]')).toHaveCount(4 - i)
    await expect(page.locator('[data-busy=true]')).toHaveCount(0)
  }
  await next(5)
  expect(await hp()).toBe(earlier - 36)
  expect(errors).toEqual([])
})
