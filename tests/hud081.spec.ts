import { expect, test, type Page } from '@playwright/test'

const sizes = [
  [320, 568],
  [390, 844],
  [568, 320],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1366, 768],
]
const anchors = [
  '.field',
  '.stage',
  '.fighter.player',
  '.player .vital',
  '.foe .vital',
  '.energy',
  '[data-testid=piles]',
  '.hand.lane072',
  '.end',
  '.exam-hint08',
]

async function positions(page: Page) {
  return page.evaluate(async (selectors) => {
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
    const row = rect('.exam-row081'),
      strip = rect('.exam-hint08')
    if (row.left < strip.left - 1 || row.right > strip.right + 1 || row.height > strip.height + 1)
      throw Error('시험 표시 넘침 ' + innerWidth + ' ' + row.width + '/' + strip.width)
    for (const panel of document.querySelectorAll('.top > [data-mint-panel]')) {
      const r = panel.getBoundingClientRect()
      if (r.top < row.bottom && r.bottom > row.top && r.left < row.right && r.right > row.left)
        throw Error('메뉴와 시험 표시 겹침')
    }
    return selectors.flatMap((sel) => {
      const { x, y, width, height } = rect(sel)
      return [x, y, width, height]
    })
  }, anchors)
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 0, reduced: true, masterMuted: true, shake: false }),
    ),
  )
})
test('첫 시험 · 빈 칸, 조준, 취소, 방어와 손패 감소 중 같은 위치를 유지한다', async ({ page }) => {
  await page.goto('/tests/hud081.html')
  const meter = page.locator('.meter081')
  const card = page.getByTestId('card-0')
  await expect(card).toBeVisible()
  await expect(page.locator('.exam-hint08')).toHaveAttribute('data-idle', 'true')
  const original: number[][] = []
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    original.push(await positions(page))
  }
  const diffs: number[] = []
  async function checkLayout() {
    for (const [i, [width, height]] of sizes.entries()) {
      await page.setViewportSize({ width, height })
      const rects = await positions(page)
      const delta = rects.map((v, j) => Math.abs(v - original[i][j]))
      const max = Math.max(...delta)
      diffs.push(max)
      expect(max, width + 'px ' + anchors[Math.floor(delta.indexOf(max) / 4)]).toBeLessThanOrEqual(1)
    }
  }
  await page.getByTestId('end').click()
  await expect(meter).toHaveText('0/4')
  await checkLayout()
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await card.hover()
  await expect(meter.locator('[data-cell="aim"]')).toHaveCount(2)
  await page.mouse.move(1, 1)
  await expect(meter).toHaveText('0/4')
  await page.keyboard.press('1')
  await expect(meter).toHaveText('2/4')
  await page.keyboard.press('Escape')
  await expect(meter).toHaveText('0/4')
  await page.getByTestId('piles').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await positions(page)).toEqual(original.at(-1))
  await page.keyboard.press('Escape')
  for (const paid of [2, 4]) {
    await card.click()
    await expect(meter.locator('[data-cell="aim"]')).toHaveCount(2)
    await page.getByTestId('student').click()
    await expect(meter.locator('[data-cell="on"]')).toHaveCount(paid)
    await expect(meter.locator('[data-cell="aim"]')).toHaveCount(0)
    await expect(page.locator('.next081 b')).toHaveText(paid === 4 ? '8' : '22')
    await checkLayout()
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  }
  await expect(meter.locator('[data-result="pass"]')).toHaveCount(1)
  console.log('최대 변화량', Math.max(...diffs), 'CSS px')
})

test('국어 · 첫 장을 기록한 뒤 가로 화면의 교정 표시와 메뉴가 겹치지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto('/tests/hud081.html?ko')
  await expect(page.getByTestId('card-0')).toBeVisible()
  const start = await positions(page)
  await page.getByTestId('card-0').click()
  await page.getByTestId('student').click()
  await expect(page.locator('.exam-hint08 [role="status"]')).toContainText('방어')
  await page.getByTestId('end').click()
  await expect(page.locator('.exam-hint08 [role="status"]')).toContainText('지난 첫 장 방어')
  expect(await positions(page)).toEqual(start)
})
