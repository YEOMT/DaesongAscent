import { test, expect } from '@playwright/test'
import { copyFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import manifest from '../package.json' with { type: 'json' }
import { seedDraws } from './seedDraws'

test.use({ viewport: { width: 360, height: 800 }, hasTouch: true })
test('오프라인 단일 파일 · 과학 수강과 턴 경계 저장 복원', async ({ context, page }, info) => {
  const file = 'DaesongAscent-v' + manifest.version + '.html'
  const isolated = info.outputPath(file)
  await copyFile('dist/' + file, isolated)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await context.setOffline(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(pathToFileURL(isolated).href)
  const count = await seedDraws(page, 2)
  const tap = (id: string) => page.getByTestId(id).tap()
  await tap('new-run')
  await tap('course-SC')
  await tap('starter-SC04')
  const hand = page.locator('.hand .card')
  await expect(hand).toHaveCount(5)
  await expect(page.locator('.energy strong')).toHaveText('4')
  await expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
  expect(await count()).toBe(1)
  if (process.env.CAPTURE094) await page.screenshot({ path: 'docs/verification/v0.9.4/offline.png' })
  await tap('end')
  await expect(page.locator('.turn')).toHaveText('2턴')
  await expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
  const ids = () => hand.evaluateAll((els) => els.map((el) => el.getAttribute('data-id')))
  const state = await ids()
  expect(state.length).toBeGreaterThan(0)
  await page.reload()
  await tap('resume-run')
  await expect(page.locator('.turn')).toHaveText('2턴')
  await expect(page.locator('.energy strong')).toHaveText('4')
  expect(await ids()).toEqual(state)
  expect(errors).toEqual([])
})
