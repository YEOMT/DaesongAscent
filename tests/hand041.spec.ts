import { test, expect, type Page } from '@playwright/test'

async function open(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({
        speed: 0,
        reduced: true,
        shake: false,
        masterMuted: true,
        effectColors: !location.search.includes('mono'),
      }),
    )
  })
  await page.goto('/tests/hand041.html')
  await expect(page.locator('.hand .card041')).toHaveCount(9)
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() =>
    Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>('.hand img'), (img) => img.decode())),
  )
}
async function capture(page: Page, name: string) {
  if (process.env.HAND041_LOOK)
    await page.screenshot({ path: '.local-tools/04-' + name + '.png', animations: 'disabled' })
}
test('0.4.1 아홉 장 · 등급, 실물별 강화와 가공, 키보드와 드래그 취소', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await open(page)
  const card = (n: number) => page.getByTestId('card-' + n)
  await capture(page, 'nine')
  const relics = page.locator('.current-effects button[data-relic]')
  await expect(relics).toHaveCount(2)
  const header = (await page.locator('.battle .top').boundingBox())!
  for (const relic of await relics.all()) {
    await expect(relic).toBeInViewport({ ratio: 1 })
    const box = (await relic.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.y).toBeGreaterThanOrEqual(header.y)
    expect(box.y + box.height).toBeLessThanOrEqual(header.y + header.height)
    const room = (await page.locator('.room-label').boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(room.x + room.width)
    expect(box.x + box.width).toBeLessThanOrEqual((await page.locator('.battle-tools').boundingBox())!.x)
    await expect(relic).toBeVisible()
  }
  const marks = page.locator('.hand .card041')
  expect(
    await marks.evaluateAll((list) =>
      list.slice(0, 5).map((el) => [el.getAttribute('data-subject'), el.getAttribute('data-grade')]),
    ),
  ).toEqual([
    ['TE', '일반'],
    ['EN', '고급'],
    ['PE', '희귀'],
    ['SC', '전설'],
    ['TE', '융합'],
  ])
  await expect(card(4).locator('.card041')).toHaveAttribute('data-partner', 'EN')
  await expect(card(2)).toHaveAttribute('data-bookmark', 'true')
  await expect(card(5).locator('.cname')).toHaveText('펜 찌르기')
  await expect(card(5).locator('.effects')).toContainText('7 피해')
  await expect(card(6).locator('.cname')).toHaveText('펜 찌르기+')
  await expect(card(6).locator('.effects')).toContainText('16 피해')
  await expect(card(6).locator('.mod')).toContainText('가공 +6')
  await expect(card(7).locator('.cname')).toHaveText('듣기평가 음소거+')
  await expect(card(7)).toHaveAccessibleName(/임시 강화/)
  await expect(page.locator('.hand [data-glint]')).toHaveCount(0)
  await expect(page.locator('.battle')).toHaveAttribute('data-reduced', 'true')
  await card(0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(card(1)).toBeFocused()
  await expect(page.getByRole('tooltip')).toContainText('복도까지 들리게+')
  await page.keyboard.press('Escape')
  const rect = (await card(1).boundingBox())!
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y - 90, { steps: 5 })
  await expect(page.locator('.ghost .cname')).toHaveText('복도까지 들리게+')
  await expect(page.locator('.ghost .card041')).toHaveAttribute('data-grade', '고급')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(page.locator('.ghost')).toHaveCount(0)
  await expect(marks).toHaveCount(9)
  await card(7).click({ button: 'right' })
  const detail = page.getByRole('dialog')
  await expect(detail).toContainText('임시 강화')
  await expect(detail.locator('.compare041 .caption041')).toHaveText(['임시 강화', '강화 전'])
  await expect(detail.locator('.compare041 .cname')).toHaveText(['듣기평가 음소거+', '듣기평가 음소거'])
  await expect(detail.locator('[data-glint]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.goto('/tests/hand041.html?mono')
  await expect(page.locator('html')).toHaveAttribute('data-no-effect-colors', '')
  const color = (n: number) =>
    card(n)
      .locator('.effects [data-tone]')
      .first()
      .evaluate((e) => getComputedStyle(e).color)
  expect(await color(0)).toBe(await color(1))
})

test.describe('0.4.1 좁은 손패', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })
  test('길게 읽고 떼어도 카드를 내지 않으며, 마지막 강화 이름까지 읽을 수 있다', async ({
    page,
    context,
  }) => {
    await open(page)
    await capture(page, 'small')
    const first = page.getByTestId('card-0')
    const rect = (await first.boundingBox())!
    const client = await context.newCDPSession(page)
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }],
    })
    await expect(page.getByRole('tooltip')).toContainText('캔 던지기')
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.locator('.hand .card')).toHaveCount(9)
    await expect(first).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Escape')
    const name = page.getByTestId('card-7').locator('.cname')
    await page.getByTestId('hand-list').tap()
    await expect(page.getByTestId('hand-pick-7')).toContainText('듣기평가 음소거+')
    await page.getByTestId('hand-pick-7').tap()
    await expect(page.getByTestId('card-readout')).toContainText('듣기평가 음소거+')
    await page.getByTestId('card-7').focus()
    await expect(name).toBeInViewport({ ratio: 0.99 })
    await expect(name).toHaveText('듣기평가 음소거+')
    expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await page.setViewportSize({ width: 667, height: 375 })
    await first.evaluate((el) => el.scrollIntoView({ inline: 'start', block: 'nearest' }))
    await expect(first).toBeInViewport({ ratio: 0.95 })
    await capture(page, 'landscape')
  })
})

test('0.4.1 도감의 이전 이름 검색과 세로 화면 수강 제안', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/?classic')
  const click = async (id: string) => page.getByTestId(id).click()
  await click('gallery')
  const search = page.getByTestId('gallery-search')
  for (const [alias, id, name] of [
    ['찌그러진 캔', 'TE14', '캔 던지기'],
    ['금 간 급식판', 'R01', '급식판'],
  ]) {
    await search.fill(alias)
    await expect(page.locator('.shelf button')).toHaveCount(1)
    await expect(page.getByTestId('entry-' + id)).toContainText(name)
    await click('entry-' + id)
    await expect(page.getByRole('dialog').last()).toContainText('이전 이름 · ' + alias)
    await page.keyboard.press('Escape')
    await search.fill(name)
    await expect(page.getByTestId('entry-' + id)).toBeVisible()
  }
  await search.clear()
  await page.keyboard.press('Escape')
  for (const id of ['new-run', 'create-run', 'course-TE']) await click(id)
  await expect(page.locator('[data-offer] .card041')).toHaveCount(3)
  await expect(page.getByTestId('starter-TE05')).toContainText('글루건 떡칠')
  await page.evaluate(() => document.fonts.ready)
  await capture(page, 'portrait')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})
