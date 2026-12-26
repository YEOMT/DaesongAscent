import { expect, test, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const out = 'test-results/screens'
const capture = async (page: Page, name: string) => {
  if (process.env.UI_EVIDENCE !== '1') return
  await mkdir(out, { recursive: true })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: out + '/' + name + '.png', fullPage: true })
}

async function checkLayout(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  const problems = await page.evaluate(() => {
    const list: string[] = []
    if (document.documentElement.scrollWidth > innerWidth) list.push('가로 넘침')
    const rect = (el: Element) => el.getBoundingClientRect()
    const items = Array.from(
      document.querySelectorAll(
        '.vital,.foe .intent,.chips,[data-testid=end],.resources:not(:empty),.left-tools',
      ),
    ).filter((el) => rect(el).height)
    for (const [i, el] of items.entries()) {
      const r = rect(el)
      if (r.x < -0.5 || r.y < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
        list.push('경계 ' + el.textContent)
      for (const other of items.slice(i + 1)) {
        const o = rect(other)
        if (
          Math.min(r.right, o.right) - Math.max(r.left, o.left) > 1 &&
          Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 1
        )
          list.push('겹침 ' + el.textContent + ' / ' + other.textContent)
      }
    }
    if (document.querySelector('.battle') && document.documentElement.scrollHeight > innerHeight + 1)
      list.push('전투 페이지 스크롤')
    document.querySelectorAll('.intent svg').forEach((el) => {
      if (rect(el).width < 17 || rect(el).height < 17) list.push('의도 아이콘')
    })
    document.querySelectorAll('.face strong,.effects,.life').forEach((el) => {
      if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)
        list.push('잘림 ' + el.textContent)
    })
    document.querySelectorAll('button:not(:disabled),select,input').forEach((el) => {
      const r = rect(el)
      if (r.width < 43.9 || r.height < 43.9) list.push('작은 버튼 ' + el.textContent)
      if (el.matches('.card') && el.scrollHeight > el.clientHeight + 2)
        list.push('카드 넘침 ' + el.textContent)
    })
    return list
  })
  expect(problems).toEqual([])
}

const sizes = [
  [1366, 768],
  [1024, 768],
  [800, 1280],
  [390, 844],
  [360, 740],
  [844, 390],
]
for (const [width, height] of sizes) {
  test.describe(width + '×' + height, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1366 })
    test('B05 · 두 대상, 확대 설명, 자원, 긴 이름과 아홉 장', async ({ page, browserName }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text())
      })
      const target = (id: string) => page.getByTestId(id)
      const tap = (id: string) => (width === 1366 ? target(id).click() : target(id).tap())
      const name = browserName + '-' + width
      await page.goto('/')
      await checkLayout(page)
      if (width === 1366 || width === 390) await capture(page, name + '-lobby')
      await tap('experiments')
      await tap('WALL')
      await checkLayout(page)
      if (width === 1366) await capture(page, name + '-wall')
      await tap('card-3')
      await expect(target('card-3')).toHaveAttribute('aria-pressed', 'true')
      await expect(target('end')).toBeInViewport({ ratio: 0.98 })
      await checkLayout(page)
      await capture(page, name)
      await tap('e2')
      await expect(page.locator('[data-busy=true]')).toHaveCount(0)
      await expect(target('e2')).toContainText('15/24')
      await tap('home')
      await tap('experiments')
      await tap('PARTS')
      await tap('overwrite')
      await tap('card-0')
      await checkLayout(page)
      await tap('spend-2')
      await expect(target('card-0').locator('.effects')).toContainText('19')
      await checkLayout(page)
      if (width === 390) await capture(page, name + '-parts')
      await tap('e1')
      await expect(target('result')).toContainText('승리')
      if (width === 1366) await capture(page, name + '-win')
      await page.goto('/tests/hand.html')
      await expect(page.locator('.card')).toHaveCount(9)
      await tap('card-0')
      await expect(target('card-0')).toContainText('책상 다리 수평 맞추기')
      await checkLayout(page)
      await page.keyboard.press('Escape')
      await tap('card-1')
      await tap('spend-2')
      await checkLayout(page)
      await page.keyboard.press('Escape')
      await page.keyboard.press('9')
      await expect(target('card-8')).toHaveAttribute('aria-pressed', 'true')
      await target('card-8').scrollIntoViewIfNeeded()
      await expect(target('card-8')).toBeInViewport({ ratio: 0.9 })
      await checkLayout(page)
      for (const [turn, move, amount] of [
        [1, 'example', 8],
        [2, 'return', 8],
        [3, 'writing', 22],
      ] as const) {
        await page.goto('/tests/hand.html?exam=' + turn)
        await expect(page.locator('.intent[data-move=' + move + ']')).toHaveText(String(amount))
        await checkLayout(page)
      }
      expect(errors).toEqual([])
    })
  })
}
for (const path of ['/', '/DaesongAscent/']) {
  test('B08 · 정적 빌드 ' + path, async ({ page }) => {
    const bad: string[] = []
    page.on('response', (r) => {
      if (r.status() >= 400 || !r.url().startsWith('http://127.0.0.1:12574' + path)) bad.push(r.url())
    })
    page.on('pageerror', (e) => bad.push(e.message))
    await page.goto('http://127.0.0.1:12574' + path)
    await page.getByTestId('start').click()
    await page.getByTestId('end').click()
    await page.reload()
    await page.getByTestId('resume').click()
    await expect(page.locator('.turn')).toHaveText('2턴')
    await expect(page.locator('.card')).toHaveCount(5)
    await page.evaluate(() => document.fonts.ready)
    expect(bad).toEqual([])
  })
}

test('도전 링크는 기존 저장을 유지하고 동의한 뒤에만 시작한다', async ({ page }) => {
  const url = 'http://127.0.0.1:12574/DaesongAscent/'
  const target = (id: string) => page.getByTestId(id)
  const saved = () => page.evaluate(() => localStorage.getItem('daesongAscent.lab.v1'))
  await page.goto(url + '?deck=TE&enemy=RUSH&seed=0')
  await expect(page.locator('#deck')).toHaveValue('TE')
  await expect(page.locator('#enemy')).toHaveValue('RUSH')
  await expect(page.locator('#seed')).toHaveValue('0')
  expect(await saved()).toBeNull()
  await target('start').click()
  await expect(target('end')).toBeVisible()
  const original = await saved()
  expect(original).toBeTruthy()
  await page.goto(url + '?lab=THRESHOLD&hp=46')
  await expect(target('THRESHOLD')).toContainText('도전')
  await expect(target('hp46')).toHaveAttribute('aria-pressed', 'true')
  await target('THRESHOLD').click()
  await page.getByRole('button', { name: '취소', exact: true }).click()
  expect(await saved()).toBe(original)
  await target('THRESHOLD').click()
  await target('overwrite').click()
  await target('log').click()
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  })
  await target('challenge-link').click()
  await expect(page.getByLabel('도전 링크', { exact: true })).toHaveValue(url + '?lab=THRESHOLD&hp=46')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (link: string) => {
          document.body.dataset.copied = link
        },
      },
    })
  })
  await target('challenge-link').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', url + '?lab=THRESHOLD&hp=46')
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('복사했어요')
})

test('C · 조준 중 기기 회전과 소비량 취소', async ({ page }) => {
  await page.goto('/tests/lesson.html?growth&scene=hand&course=TE&ids=TE02+BA01+BA02&parts=2')
  for (const [width, height] of [
    [360, 740],
    [667, 375],
    [768, 1024],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.getByTestId('card-0').click()
    await expect(page.locator('.chips button')).toHaveCount(3)
    for (let i = 0; i < 3; i++)
      await expect(page.getByTestId('spend-' + i)).toHaveAccessibleName(
        '부품 ' + i + ' · ' + (11 + i * 4) + ' 피해',
      )
    await checkLayout(page)
    await page.keyboard.press('Escape')
    await expect(page.locator('.chips')).toHaveCount(0)
    await expect(page.locator('[data-resource=parts]')).toContainText('2')
    await expect(page.locator('.foe .life')).toHaveText('32/32')
  }
})
