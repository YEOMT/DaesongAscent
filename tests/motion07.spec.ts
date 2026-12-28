import { test, expect, type Page } from '@playwright/test'
import { verifyPoses07, cast07, castSheets, entry07 } from './motion07-render'

const ready = (page: Page) => expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
const card = (page: Page, id: string) => page.locator('.hand .card[data-id="' + id + '"]')
async function open(page: Page, fight: string) {
  await page.goto('/tests/motion07.html?fight=' + fight)
  await ready(page)
  await expect(page.locator('.hand .card')).toHaveCount(5)
  await page.evaluate(() => document.fonts.ready)
}
async function play(page: Page, id: string, actor: string) {
  await card(page, id).click()
  await page.getByTestId(actor).click()
  await ready(page)
}
async function end(page: Page) {
  await page.getByTestId('end').click()
  await ready(page)
}
async function capture(page: Page, what: string) {
  if (process.env.DAWN_LOOK)
    await page.screenshot({ path: '.local-tools/07-' + what + '.png', fullPage: true })
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({
        masterMuted: true,
        speed: 2,
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
        shake: false,
      }),
    ),
  )
  page.on('pageerror', (error) => {
    throw error
  })
  page.on('console', (msg) => {
    if (msg.text().includes('전투 연출 중단')) throw Error(msg.text())
  })
})
test('새벽 배우의 실제 33자세와 발 고정점', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1200 })
  await page.goto('/tests/motion07.html?sheet')
  await expect(page.locator('[data-sprite]')).toHaveCount(33)
  const images = await page.locator('[data-sprite]').evaluateAll((nodes) =>
    nodes.map((node) => ({
      id: node.getAttribute('data-sprite'),
      frame: node.getAttribute('data-frame'),
      src: node.querySelector('[data-crop]')!.getAttribute('viewBox'),
    })),
  )
  for (const id of cast07)
    for (const frame of ['idle', 'attack', 'hurt'] as const)
      expect(images).toContainEqual({ id, frame, src: entry07(id, frame).src.join(' ') })
  const registry = castSheets.map((name) => ({
    name,
    index: 0,
    path: '/src/ui/mintCassette/mint/' + name,
  }))
  await verifyPoses07(page, false, registry)
  await capture(page, 'cast')
})
test('81층과 98·99층 실제 의도, 중첩, 지시 취소', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'DAWN_PAPER')
  await expect(page.locator('.mint-plate')).toHaveAttribute('href', /05-dawn/)
  await expect(page.locator('[data-question07]')).toHaveAttribute('data-question07', 'MA')
  await expect(page.locator('[data-relic=SP_AR]')).toBeVisible()
  await capture(page, '81')
  await end(page)
  await expect(page.locator('[data-question07]')).toHaveAttribute('data-question07', 'AR')
  await open(page, 'HEAD_98')
  const first = page.getByTestId('intent-e1')
  await expect(page.getByTestId('e1')).toHaveAccessibleName(/^학생부장, 체력 155 중 155/)
  await expect(page.locator('[data-sprite="gradeHead"]')).toHaveCount(1)
  await expect(first).toHaveAccessibleName(/, 12 피해$/)
  await capture(page, '98')
  await end(page)
  await expect(first).toHaveAccessibleName(/, 방어 10$/)
  await end(page)
  await expect(first).toHaveAccessibleName(/, 22 피해$/)
  await end(page)
  await end(page)
  await end(page)
  await expect(first).toHaveAccessibleName(/, 26 피해$/)
  for (const [loss, label] of [
    [11, /, 12 피해, 이어서 6 피해$/],
    [12, /, 6 피해씩 2회$/],
  ] as const) {
    await open(page, 'ADMIN_99&broadcast=' + loss)
    await end(page)
    await expect(first).toHaveAccessibleName(label)
    await expect(page.locator('[data-order07=connected]')).toHaveCount(loss === 11 ? 1 : 0)
    await capture(page, '99-' + loss)
  }
})
for (const width of [360, 1280])
  test('마지막 종 · 34와 35의 경계, 공명과 반동 취소 ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 720 })
    await page.emulateMedia({ reducedMotion: width === 360 ? 'reduce' : 'no-preference' })
    for (const loss of [27, 28]) {
      await open(page, 'BELL_100&recoil=' + loss)
      await expect(page.locator('[data-bell-slots]')).toHaveAttribute('data-bell-slots', '2')
      await expect(page.locator('[data-bell-pose=idle] circle[data-on=true]')).toHaveCount(2)
      if (loss === 27) await capture(page, '100-' + width)
      await play(page, 'BA01', 'e1')
      const charged = loss === 28
      await expect(page.locator('[data-bell-slots]')).toHaveAttribute('data-bell-slots', charged ? '0' : '2')
      await expect(page.getByTestId('intent-e1')).toHaveAccessibleName(
        charged ? /^취소, 졸업$/ : /, 22 피해$/,
      )
      await expect(page.locator('.foe .life strong')).toContainText(charged ? '150' : '196')
      if (charged) await capture(page, '100-cancel-' + width)
      await end(page)
      await expect(page.locator('.player .life strong')).toContainText(charged ? '80/80' : '58/80')
      await expect(page.locator('[data-effects]')).toHaveCount(0)
    }
  })

test('졸업 정예의 사진 충전과 리본 수', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'DAWN_PHOTO')
  const first = page.getByTestId('intent-e1')
  await expect(page.locator('[data-resource=flash]')).toBeVisible()
  await end(page)
  await expect(first).toHaveAccessibleName(/, 6 피해씩 3회$/)
  await expect(page.getByTestId('intent-e2')).toHaveAccessibleName(/, 6 피해$/)
  await capture(page, '86')
  await open(page, 'DAWN_HALL')
  await expect(page.locator('.stage-ribbons g')).toHaveCount(2)
  await expect(first).toHaveAccessibleName(/, 7 피해씩 2회$/)
  await capture(page, '93')
  await end(page)
  await expect(first).toHaveAccessibleName(/, 8 피해씩 2회$/)
  await end(page)
  await expect(page.locator('.stage-ribbons')).toHaveCount(0)
})
test('신규 과목 네 교사의 준비와 기록', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [code, first, second] of [
    ['HI', '9 피해', '방어 12'],
    ['HO', '재료 준비', '12 피해'],
    ['ET', '11 피해', '매듭'],
    ['SO', '방어 12', '10 피해'],
  ]) {
    await open(page, code)
    await expect(page.getByTestId('intent-e1')).toHaveAccessibleName(new RegExp('(^|, )' + first + '(, |$)'))
    await capture(page, code)
    await end(page)
    await expect(page.getByTestId('intent-e1')).toHaveAccessibleName(new RegExp('(^|, )' + second + '(, |$)'))
  }
})
test('신규 과목 전투 상태와 턴 전환', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'DAWN_PAPER&cases')
  const mark = (id: string) => page.locator('[data-resource="' + id + '"]')
  await play(page, 'HI01', 'e1')
  await expect(mark('poison')).toBeVisible()
  await play(page, 'HO02', 'e1')
  await expect(mark('lunch')).toBeVisible()
  await play(page, 'ET01', 'student')
  await expect(mark('promise')).toBeVisible()
  await play(page, 'SO01', 'e1')
  await expect(mark('trade')).toBeVisible()
  await capture(page, 'subjects')
  await end(page)
  await expect(mark('timeline')).toBeVisible()
  await expect(mark('trust')).toBeVisible()
  await expect(mark('trade')).toHaveCount(0)
  await capture(page, 'history')
})
test.describe('터치', () => {
  test.use({ hasTouch: true })
  test('버리기 두 장 토글 후 손패와 방어 처리', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, 'DAWN_PAPER&discard')
    await card(page, 'HO19').tap()
    await page.getByTestId('student').tap()
    await ready(page)
    const picks = page.locator('.hand .card[data-choosing=true]')
    await expect(picks).toHaveCount(4)
    const energy = await page.locator('.energy strong').textContent()
    for (const idx of [0, 1, 0, 0]) await picks.nth(idx).tap()
    await expect(page.locator('[data-discard07=true]')).toHaveCount(2)
    await capture(page, 'discard')
    await page.getByTestId('discard-submit').tap()
    await ready(page)
    await expect(picks).toHaveCount(0)
    await expect(page.locator('.hand .card')).toHaveCount(4)
    await expect(page.locator('.energy strong')).toHaveText(energy!)
    await expect(page.locator('.player [data-block-icon]')).toContainText('10')
  })
})
