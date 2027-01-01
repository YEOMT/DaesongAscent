import { expect, test, type Page } from '@playwright/test'
import { seedDraws } from './seedDraws'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import manifest from '../package.json' with { type: 'json' }
import type { Profile, Run094 } from '../src/run'

const inspect = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ p: Profile; one: Run094; two: Run094 }>((done, fail) => {
        const request = indexedDB.open('daesongAscent')
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction(['activeRun', 'profile'])
          const one = tx.objectStore('activeRun').get('current'),
            two = tx.objectStore('activeRun').get('slot2'),
            p = tx.objectStore('profile').get('current')
          tx.oncomplete = () => {
            db.close()
            done({
              p: p.result,
              one: JSON.parse(one.result?.raw ?? 'null'),
              two: JSON.parse(two.result?.raw ?? 'null'),
            })
          }
          tx.onabort = () => fail(tx.error)
        }
        request.onerror = () => fail(request.error)
      }),
  )

test('08 · 지도 수강과 연구 도감, 표지 적용, 두 자리 이어하기', { tag: '@smoke' }, async ({ page }, info) => {
  const issues: string[] = []
  page.on('pageerror', (e) => issues.push(e.message))
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const button = (id: string) => page.getByTestId(id)
  const click = (id: string) => button(id).click()
  async function shot(name: string) {
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
      .toBeLessThanOrEqual(0)
    if (process.env.CAPTURE08)
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.querySelectorAll('svg image')].map((n) => {
            const img = new Image()
            img.src = n.getAttribute('href')!
            return img.decode()
          }),
        )
      })
    if (process.env.CAPTURE08)
      await page.screenshot({ path: 'docs/verification/v0.8.0/' + info.project.name + '-' + name + '.png' })
  }
  await page.goto('/')
  await expect(button('new-run')).toBeEnabled()
  const draws = await seedDraws(page, 0)
  await expect(button('open-lab')).toHaveCount(0)
  await shot('start')
  await click('learning')
  await expect(page.locator('[data-testid^=node-]')).toHaveCount(95)
  await button('node-MA.legendary').focus()
  await page.keyboard.press('Enter')
  await expect(button('study-remaining')).toContainText('37점')
  await shot('tree')
  await click('study-close')
  await click('new-run')
  await expect(page.locator('.pin05[data-course]')).toHaveCount(3)
  expect(await draws()).toBe(1)
  const grid = async () =>
    page.locator('.pin05[data-course]').evaluateAll((ns) => ns.map((n) => n.getAttribute('data-course')))
  expect(await grid()).toEqual(['MA', 'SC', 'KO'])
  for (const selector of ['.pin05[data-course]', '.pin05:not([data-course]):not([data-boss=true])']) {
    const node = page.locator(selector).first()
    await expect(node).toHaveCSS('width', '46px')
    await expect(node).toHaveCSS('height', '46px')
  }
  await expect(button('course-MA').locator('svg')).toHaveAttribute('width', '24')
  await shot('map')
  await click('course-MA')
  await expect(page.locator('[data-offer]')).toHaveCount(3)
  await shot('teacher')
  await click('back-course')
  await click('home')
  await click('gallery')
  await expect(button('research-rp')).toHaveText('3 / 5 RP')
  await click('research-close')
  await click('resume-run')
  expect(await grid()).toEqual(['MA', 'SC', 'KO'])
  await click('course-MA')
  await expect(page.locator('[data-offer]')).toHaveCount(3)
  const before = await inspect(page)
  expect(before.p.study?.rp).toBe(3)
  await page.reload()
  await click('resume-run')
  await expect(button('starter-MA03')).toBeVisible()
  expect((await inspect(page)).one).toEqual(before.one)
  await click('starter-MA03')
  await expect(page.locator('.hand .card[data-id=MA03]')).toHaveCount(1)
  await expect(page.locator('.exam-hint08')).toHaveCount(0)
  await expect(page.locator('main.battle')).not.toContainText('시험은 실제로 쓴 정신력')
  const { one, p } = await inspect(page)
  expect(p.study?.rp).toBe(6)
  expect(one.ruleset).toBe('run-0.9.4')
  expect(one.battle?.student.energy).toBe(4)
  await expect(page.getByRole('button', { name: /^학생, 체력 .*정신력 4$/ })).toBeVisible()
  expect(one.deck).toHaveLength(8)
  expect(one.path).toEqual([one.graph[0][0].id])
  await click('home')
  await click('gallery')
  await expect(button('research-rp')).toHaveText('6 / 15 RP')
  await click('research-claim')
  await expect(button('research-claim')).toHaveCount(0)
  expect((await inspect(page)).p.study).toMatchObject({ rp: 6, cover: 'apricot', claimed: ['apricot'] })
  await shot('collection')
  const search = button('research-search')
  await search.fill('수학')
  await search.selectText()
  expect(
    await search.evaluate((el: HTMLInputElement) => [
      el.selectionStart,
      el.selectionEnd,
      getComputedStyle(el).userSelect,
    ]),
  ).toEqual([0, 2, 'text'])
  // Collapse the intentionally selected query before testing a separate text drag.
  await search.press('End')
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('')
  const counter = button('research-rp')
  await expect(counter).toHaveCSS('user-select', 'none')
  await counter.scrollIntoViewIfNeeded()
  const box = (await counter.boundingBox())!
  await page.mouse.move(box.x + 1, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('')
  await click('research-close')
  await click('slot-2')
  await seedDraws(page, 2)
  await click('new-run')
  await click('course-SC')
  await click('starter-SC04')
  await expect(button('end')).toBeVisible()
  const saved = await inspect(page)
  expect(saved.one).toEqual(one)
  expect(saved.two.seed).toBe(2)
  await page.reload()
  await click('resume-run')
  await expect(page.locator('.hand .card[data-id=SC04]')).toHaveCount(1)
  await click('home')
  await click('slot-1')
  await click('new-run')
  await page.getByRole('button', { name: '취소' }).click()
  await click('resume-run')
  await expect(page.locator('.hand .card[data-id=MA03]')).toHaveCount(1)
  expect(await inspect(page)).toEqual(saved)
  expect(issues).toEqual([])
})

test('08 · 네트워크 없는 단일 HTML도 지도와 연구 기록을 복원한다', async ({ page, context }) => {
  await context.setOffline(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(pathToFileURL(resolve('dist/DaesongAscent-v' + manifest.version + '.html')).href)
  const press = (id: string) => page.getByTestId(id).click()
  await press('new-run')
  await page.locator('.pin05[data-course]').first().click()
  await expect(page.locator('[data-offer]')).toHaveCount(3)
  await page.locator('[data-testid^=starter-]').first().click()
  await expect(page.getByTestId('end')).toBeVisible()
  await press('end')
  await expect(page.locator('.turn')).toHaveText('2턴')
  await page.reload()
  await press('resume-run')
  await expect(page.locator('.turn')).toHaveText('2턴')
  await press('home')
  await press('gallery')
  await expect(page.getByTestId('research-rp')).toHaveText('6 / 15 RP')
})

test.describe('08 · 터치 수강', () => {
  test.use({ hasTouch: true })
  test('첫 교과 세 곳을 미리 보고 가로·세로 전환 후 선택한 한 장으로 시작한다', async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/')
    const pick = (id: string) => page.getByTestId(id)
    await expect(pick('new-run')).toBeEnabled()
    const draws = await seedDraws(page, 0)
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    async function capture(id: string) {
      if (!process.env.CAPTURE08) return
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.querySelectorAll('svg image')].map((n) => {
            const img = new Image()
            img.src = n.getAttribute('href')!
            return img.decode()
          }),
        )
      })
      await page.screenshot({ path: 'docs/verification/v0.8.0/' + info.project.name + '-' + id + '.png' })
    }
    await fits()
    await capture('mobile-start')
    await pick('new-run').tap()
    const pins = page.locator('.pin05[data-course]')
    await expect(pins).toHaveCount(3)
    for (const [w, h, i] of [
      [320, 568, 0],
      [390, 844, 1],
      [768, 1024, 2],
      [1024, 768, 1],
      [844, 390, 0],
    ]) {
      await page.setViewportSize({ width: w, height: h })
      await expect(pins.nth(i)).toBeInViewport()
      await fits()
      if (w === 390) await capture('mobile-map')
      await pins.nth(i).tap()
      await expect(page.locator('.admission08 .offer05')).toHaveCount(3)
      await fits()
      expect(
        await page.locator('.admission08').evaluate((n) => n.scrollWidth - n.clientWidth),
      ).toBeLessThanOrEqual(1)
      if (w === 390) await capture('mobile-teacher')
      await pick('back-course').tap()
    }
    await pick('course-KO').tap()
    const chosen = page.locator('.admission08 [data-offer]').last()
    const id = await chosen.getAttribute('data-offer')
    await chosen.locator('.sample-art').tap()
    await expect(page.locator('.hand .card[data-id="' + id + '"]')).toHaveCount(1)
    expect(await draws()).toBe(1)
    await fits()
    await capture('mobile-play')
  })
})
