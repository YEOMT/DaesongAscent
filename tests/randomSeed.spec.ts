import { expect, test, type Page } from '@playwright/test'
import type { RunState } from '../src/run'
import { seedDraws } from './seedDraws'

const id = (page: Page, name: string) => page.getByTestId(name)
const cancel = (page: Page) => page.getByRole('button', { name: '취소', exact: true }).click()
const lab = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('daesongAscent.lab.v1')!))
const active = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<RunState>((resolve, reject) => {
        const request = indexedDB.open('daesongAscent')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const q = db.transaction('activeRun').objectStore('activeRun').get('current')
          q.onsuccess = () => resolve(JSON.parse(q.result.raw))
          q.onerror = () => reject(q.error)
          db.close()
        }
      }),
  )

test(
  '새 등반 확정 때 한 번만 추첨하고 취소·복원·손님 연습은 정규 저장을 보존한다',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/?classic&seed=17')
    const click = (name: string) => id(page, name).click()
    const draws = await seedDraws(page, 0, 55)
    await click('new-run')
    await expect(
      page.locator('#seed, #run-seed, [data-testid="advanced-seed"], [aria-label="무작위 시드"]'),
    ).toHaveCount(0)
    await expect(page.getByRole('dialog')).not.toContainText('시드')
    const choices = page.locator('.run-choices > button')
    await expect(choices).toHaveCount(3)
    for (const button of await choices.all()) {
      await expect(button).toBeInViewport({ ratio: 1 })
      expect(
        await button.evaluate((node) => {
          const text = document.createRange()
          text.selectNodeContents(node)
          return text.getClientRects().length
        }),
      ).toBe(1)
    }
    await cancel(page)
    await click('new-run')
    expect(await draws()).toBe(0)
    await click('create-run')
    await click('course-TE')
    await expect(page.locator('[data-offer]')).toHaveCount(3)
    const initial = await active(page)
    expect(initial.seed).toBe(0)
    expect(await draws()).toBe(1)
    await click('home')
    await click('new-run')
    await cancel(page)
    await click('new-run')
    await click('guest-run')
    await expect(id(page, 'course-TE')).toBeVisible()
    expect(await draws()).toBe(2)
    expect(await active(page)).toEqual(initial)
    await page.reload()
    const next = await seedDraws(page, 0)
    await click('resume-run')
    await expect(page.locator('[data-offer]')).toHaveCount(3)
    expect(await active(page)).toEqual(initial)
    await click('home')
    await click('new-run')
    expect(await next()).toBe(0)
    await click('create-run')
    await expect(id(page, 'course-TE')).toBeVisible()
    const replacement = await active(page)
    expect(replacement.runId).not.toBe(initial.runId)
    expect(replacement.seed).toBe(1)
    expect(await next()).toBe(1)
  },
)

test('자유 전투는 확정할 때 새 시드를 뽑고 최댓값이 연속되면 0부터 이어진다', async ({ page }) => {
  const click = (name: string) => id(page, name).click()
  await page.goto('/?classic')
  const draws = await seedDraws(page, 0xffffffff, 0xffffffff)
  await click('open-lab')
  await expect(page.getByLabel(/시드/)).toHaveCount(0)
  await click('start')
  await expect(id(page, 'end')).toBeVisible()
  const initial = await lab(page)
  expect(initial.config.seed).toBe(0xffffffff)
  await click('home')
  await click('start')
  await cancel(page)
  expect(await lab(page)).toEqual(initial)
  await click('resume')
  await click('home')
  await click('start')
  expect(await draws()).toBe(1)
  await click('overwrite')
  await expect(id(page, 'end')).toBeVisible()
  expect((await lab(page)).config).toEqual({ ...initial.config, seed: 0 })
  expect(await draws()).toBe(2)
})

test('도전 링크에서 덱을 바꿔 자유 전투를 시작하면 링크의 시드를 쓰지 않는다', async ({ page }) => {
  await page.goto('/?deck=TE&enemy=RUSH&seed=0')
  const draws = await seedDraws(page, 42)
  await expect(id(page, 'start')).toHaveText('도전 시작')
  await page.locator('#deck').selectOption('EN')
  await expect(id(page, 'start')).toHaveText('전투 시작')
  await id(page, 'start').click()
  await expect(id(page, 'end')).toBeVisible()
  expect((await lab(page)).config).toMatchObject({ deck: 'EN', encounter: 'RUSH', seed: 42 })
  expect(await draws()).toBe(1)
})

test('저장된 도전에서 적만 바꾸면 덮어쓰기 확정 후에만 새로 추첨한다', async ({ page }) => {
  await page.goto('/?deck=TE&enemy=RUSH&seed=0')
  const draws = await seedDraws(page, 123)
  const click = (name: string) => id(page, name).click()
  await click('start')
  await expect(id(page, 'end')).toBeVisible()
  const original = await lab(page)
  expect(original.config).toEqual({ deck: 'TE', encounter: 'RUSH', seed: 0 })
  await click('home')
  await page.locator('#enemy').selectOption('BOOK')
  await expect(id(page, 'start')).toHaveText('전투 시작')
  await click('start')
  await cancel(page)
  expect(await lab(page)).toEqual(original)
  await click('start')
  expect(await draws()).toBe(0)
  await click('overwrite')
  await expect(id(page, 'end')).toBeVisible()
  expect((await lab(page)).config).toEqual({ deck: 'TE', encounter: 'BOOK', seed: 123 })
  expect(await draws()).toBe(1)
  await click('home')
  await click('exit-challenge')
  await expect(id(page, 'new-run')).toHaveText('수강신청')
  expect(new URL(page.url()).search).toBe('')
  expect(await draws()).toBe(1)
})

test('저장 권한 복구 후 재시도는 첫 추첨값 0을 유지한다', async ({ page }) => {
  await page.addInitScript(() => {
    const db = window.indexedDB
    Object.defineProperty(window, 'indexedDB', {
      configurable: true,
      get: () => (sessionStorage.getItem('allow-db') ? db : undefined),
    })
  })
  await page.goto('/?classic')
  const draws = await seedDraws(page, 0)
  const click = (name: string) => id(page, name).click()
  await click('new-run')
  await click('create-run')
  await expect(id(page, 'retry-save')).toBeVisible()
  expect(await draws()).toBe(1)
  await page.evaluate(() => sessionStorage.setItem('allow-db', '1'))
  await click('retry-save')
  await expect(id(page, 'retry-save')).toHaveCount(0)
  await click('create-run')
  await expect(id(page, 'course-TE')).toBeVisible()
  expect((await active(page)).seed).toBe(0)
  expect(await draws()).toBe(1)
})
