import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import manifest from '../package.json' with { type: 'json' }
const { version } = manifest

test('단일 HTML · 네트워크 없이 열고, 전투 후 새로고침해 이어하기', async ({ page, context }) => {
  await context.setOffline(true)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.isNavigationRequest() && !r.url().startsWith('data:')) errors.push(r.url())
  })
  await page.goto(pathToFileURL(resolve('dist/DaesongAscent-v' + version + '.html')).href)
  await page.getByTestId('start').click()
  await page.getByTestId('end').click()
  await page.reload()
  await page.getByTestId('resume').click()
  await expect(page.locator('.turn')).toHaveText('2턴')
  await page.evaluate(() => document.fonts.ready)
  expect(errors).toEqual([])
})

test('B 단일 HTML · 오프라인 수강, 선택한 첫 손과 설정 재실습', async ({ page, context }) => {
  await context.setOffline(true)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (r) => {
    if (!r.isNavigationRequest() && !r.url().startsWith('data:')) errors.push(r.url())
  })
  await page.goto(pathToFileURL(resolve('dist/DaesongAscent-v' + version + '.html')).href)
  const click = (id: string) => page.getByTestId(id).click()
  for (const id of ['new-run', 'create-run', 'course-TE', 'enroll', 'starter-TE02', 'skip-practice'])
    await click(id)
  await expect(page.locator('.card[data-id=TE02]')).toHaveCount(1)
  await expect(page.locator('[data-resource=parts]')).toContainText('1')
  await click('settings')
  await click('practice')
  await page.locator('.battle:visible .card[data-id=BA03]').dblclick()
  await expect(page.locator('.battle:visible [data-opening]')).toHaveCount(1)
  await click('skip-practice')
  await page.reload()
  await click('resume-run')
  await expect(page.locator('.card[data-id=TE02]')).toHaveCount(1)
  expect(errors).toEqual([])
})
