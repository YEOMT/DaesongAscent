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
