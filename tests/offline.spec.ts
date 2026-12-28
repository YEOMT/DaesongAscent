import { execFileSync } from 'node:child_process'
import { install } from './device-checkpoint'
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
  await page.goto(
    pathToFileURL(resolve('dist/DaesongAscent-v' + version + '.html')).href + '?deck=EN&enemy=BOOK&seed=1',
  )
  await page.getByTestId('start').click()
  await page.getByTestId('end').click()
  await page.reload()
  await page.getByTestId('resume').click()
  await expect(page.locator('.turn')).toHaveText('2턴')
  await page.evaluate(() => document.fonts.ready)
  expect(errors).toEqual([])
})

test('0.5 단일 HTML · 오프라인 수강, 선택한 첫 손과 설정 재실습', async ({ page, context }) => {
  await context.setOffline(true)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (r) => {
    if (!r.isNavigationRequest() && !r.url().startsWith('data:')) errors.push(r.url())
  })
  await page.goto(pathToFileURL(resolve('dist/DaesongAscent-v' + version + '.html')).href)
  const click = (id: string) => page.getByTestId(id).click()
  // Resume an actual legacy enrolment offline. Technology is learned later in new games.
  const original = execFileSync(
    process.execPath,
    [
      '--import',
      'tsx',
      '--input-type=module',
      '-e',
      `
  import {blankProfile,start05,exportRun} from './src/run/index.ts'
  const profile=blankProfile('portable'),state=start05(11,'old',profile)
  console.log(JSON.stringify({profile,active:{raw:exportRun(state),runId:state.runId,rev:0},milestones:[]}))
  `,
    ],
    { encoding: 'utf8' },
  )
  await expect(page.getByTestId('gallery')).toBeEnabled()
  await install(page, JSON.parse(original))
  for (const id of ['course-TE', 'starter-TE02']) await click(id)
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
