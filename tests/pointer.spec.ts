import { expect, test } from '@playwright/test'
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('I04 I05 · 가로 스크롤, 접촉 중단과 실제 터치 드롭', { tag: '@smoke' }, async ({ page, context }) => {
  const session = await context.newCDPSession(page)
  const touch = async (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    points: number[][] = [],
  ) => {
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], i) => ({ x, y, id: i + 1 })),
    })
  }
  await page.goto('/?deck=SC&enemy=BOOK&seed=20261226')
  await page.getByTestId('start').tap()
  const read = () => page.evaluate(() => localStorage.getItem('daesongAscent.lab.v1'))
  const initial = await read()
  const field = page.getByTestId('e1')
  const hand = page.locator('.hand')
  await touch('touchStart', [[202, 660]])
  await touch('touchMove', [[128, 658]])
  await touch('touchMove', [[126, 340]])
  await touch('touchEnd')
  await expect.poll(() => hand.evaluate((el) => el.scrollLeft)).toBeGreaterThan(10)
  await expect(page.locator('.ghost,.card[aria-pressed=true]')).toHaveCount(0)
  expect(await read()).toBe(initial)
  await hand.evaluate((el) => {
    el.scrollLeft = 0
  })
  // Start each gesture inside the same physical volcano card, regardless of frame width.
  const volcano = page.getByTestId('card-1')
  await expect(volcano).toHaveAttribute('data-id', 'SC02')
  const [x, y] = await volcano.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return [r.x + r.width / 2, r.y + r.height / 2]
  })
  for (const cancel of [true, false]) {
    await touch('touchStart', [[x, y]])
    await touch('touchMove', [[x, y - 146]])
    await expect(page.locator('.ghost')).toHaveCount(1)
    if (cancel) await touch('touchCancel')
    else {
      await touch('touchStart', [
        [x, y - 146],
        [70, 666],
      ])
      await touch('touchEnd')
    }
    await expect(page.locator('.ghost,.card[aria-pressed=true]')).toHaveCount(0)
    expect(await read()).toBe(initial)
  }
  await touch('touchStart', [[x, y]])
  await touch('touchMove', [[x, y - 120]])
  await touch('touchMove', [[285, 340]])
  await touch('touchEnd')
  await expect(field.locator('.life')).toHaveText('27/32')
  expect(JSON.parse((await read())!).commands).toEqual([
    expect.objectContaining({ kind: 'PLAY', uid: 'c09' }),
  ])
  expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1)
})
test('I07 · 부품 선택과 확정을 키보드로만 조작', async ({ page }) => {
  await page.goto('/?lab=PARTS')
  await page.getByTestId('PARTS').click()
  await page.keyboard.press('1')
  await expect(page.getByTestId('spend-0')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('spend-1')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('e1')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.locator('[data-busy=true]')).toHaveCount(0)
  const value = await page.evaluate(() => JSON.parse(localStorage.getItem('daesongAscent.lab.v1')!))
  expect(value.state.enemies[0].hp).toBe(3)
  expect(value.commands).toEqual([{ kind: 'PLAY', uid: expect.any(String), target: 'e1', spend: 1, rev: 0 }])
})
