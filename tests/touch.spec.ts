import legacy from './fixtures/run-a/enroll.json' with { type: 'json' }
import { test, expect, type Page } from '@playwright/test'
import type { BattleRecord } from '../src/persistence'
import type { RunState } from '../src/run'
const lab = 'daesongAscent.lab.v1',
  run = 'daesongAscent.run.v1',
  flag = 'daesongAscent.tutorial.v1'
const saved = (page: Page): Promise<BattleRecord> =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), lab)
const now = (page: Page): Promise<RunState> => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), run)
const tap = (p: Page, id: string) => p.getByTestId(id).tap()
const idle = (p: Page) => expect(p.locator('[data-busy=true]')).toHaveCount(0)
async function setup(page: Page) {
  await page.goto('/?deck=SC&enemy=BOOK&seed=20261226')
  await page.evaluate(() =>
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 0, reduced: false, shake: false }),
    ),
  )
  await page.reload()
  await tap(page, 'start')
  await expect(page.getByTestId('end')).toBeEnabled()
}
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
test('U01 U02 I06 · 네 입력의 화산 명령과 중복 차단', { tag: '@smoke' }, async ({ page }) => {
  await setup(page)
  const original = await saved(page)
  expect(original.state.hand.map((u) => original.state.cards[u].id)).toEqual([
    'BA01',
    'SC02',
    'BA03',
    'BA02',
    'BA01',
  ])
  let first
  for (const method of ['touch', 'mouse', 'keys', 'drag']) {
    if (first) {
      await page.evaluate((k) => localStorage.removeItem(k), lab)
      await page.reload()
      await tap(page, 'start')
    }
    const card = page.getByTestId('card-1')
    await expect(page.locator('.intent [data-glyph=blade]')).toBeVisible()
    await expect(page.locator('.intent')).toHaveText('7')
    await expect(page.locator('.danger,.forecast,.decision,.hit-preview,.rule,.category,kbd')).toHaveCount(0)
    await expect(card.locator('.effects')).toHaveText('5')
    if (method === 'touch') {
      await card.tap()
      await card.tap()
      await expect(card).toHaveAttribute('aria-pressed', 'false')
      expect(await saved(page)).toEqual(original)
      await card.tap()
      await tap(page, 'e1')
    } else if (method === 'mouse') await card.dblclick()
    else if (method === 'drag') await card.dragTo(page.getByTestId('e1'))
    else {
      await page.keyboard.press('2')
      await expect(page.locator('[data-loss="5"]')).toHaveCount(1)
      expect(await saved(page)).toEqual(original)
      await page.keyboard.press('Enter')
    }
    await idle(page)
    await card.dispatchEvent('click', { detail: 2 })
    await card.dispatchEvent('dblclick', { detail: 2 })
    await expect.poll(async () => (await saved(page)).commands.length).toBe(1)
    const data = await saved(page)
    first ??= data.commands
    expect(data.commands).toEqual(first)
    expect(data.state.student).toMatchObject({ energy: 3, hp: 80 })
    expect(data.state.enemies[0].hp).toBe(27)
    await page.getByTestId('end').dblclick()
    await idle(page)
    expect((await saved(page)).state).toMatchObject({ turn: 2, student: { hp: 73 } })
    await expect(page.locator('.intent [data-glyph=outline]')).toBeVisible()
  }
})
test('U06 I05 · 상세와 중단은 결제하지 않고 포커스를 복원', async ({ page }) => {
  await setup(page)
  const original = await saved(page)
  const card = page.getByTestId('card-1')
  for (const method of ['hold', 'keys', 'right']) {
    if (method === 'hold') {
      await card.click({ delay: 500 })
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.keyboard.press('i')
    } else if (method === 'keys') {
      await page.keyboard.press('2')
      await page.keyboard.press('i')
    } else await card.click({ button: 'right' })
    await expect(page.getByRole('dialog')).toContainText('5 + 0 × 4 = 5')
    await page.keyboard.press('Escape')
    await expect(card).toBeFocused()
  }
  await tap(page, 'piles')
  const piles = page.getByRole('dialog', { name: '카드 더미' })
  await expect(piles).toContainText('이름순 · 뽑는 순서와 달라요')
  const summaries = piles.locator('li summary')
  await expect(summaries).toHaveCount(original.state.draw.length)
  const names = (await summaries.allTextContents()).map((s) => s.split(' · ')[0].trim())
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'ko')))
  await page.keyboard.press('Escape')
  for (const reason of ['blur', 'visibilitychange', 'lostpointercapture', 'multi', 'end', 'settings']) {
    await card.hover()
    await page.mouse.down()
    await page.mouse.move(170, 450, { steps: 3 })
    if (reason === 'multi')
      await card.dispatchEvent('pointerdown', { pointerId: 9, isPrimary: false, pointerType: 'touch' })
    else if (reason === 'end') {
      const r = (await page.getByTestId('end').boundingBox())!
      await page.mouse.move(r.x + 16, r.y + 22)
    } else if (reason === 'settings') {
      await page.getByTestId('settings').evaluate((b) => (b as HTMLElement).click())
      await page.keyboard.press('Escape')
    } else if (reason === 'lostpointercapture') await card.dispatchEvent(reason, { pointerId: 1 })
    else
      await page.evaluate(
        (name) => (name === 'blur' ? window : document).dispatchEvent(new Event(name)),
        reason,
      )
    await page.mouse.up()
    await expect(page.locator('.ghost,.card[aria-pressed=true]')).toHaveCount(0)
    expect(await saved(page)).toEqual(original)
  }
})
test('손패 다섯 장 · 세로와 가로를 오갈 때 폭 변경이 반복되지 않는다', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 800, height: 1280 })
  await page.goto('/tests/lesson.html?scene=exam&course=PE')
  const lane = page.locator('.hand.lane072')
  await expect(lane.locator('.card')).toHaveCount(5)
  for (const [width, height] of [
    [390, 844],
    [360, 740],
    [844, 390],
    [800, 1280],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        }),
    )
    await expect(page.getByTestId('end')).toBeInViewport()
    await expect(lane.locator('.card').first()).toBeInViewport()
  }
  expect(errors).toEqual([])
})

async function enrollLegacy(page: Page) {
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [run, JSON.stringify(legacy)])
  await page.reload()
  await tap(page, 'resume-run')
  await tap(page, 'enroll')
  await expect(page.locator('[data-testid^="starter-"]')).toHaveCount(0)
}
test('T01 T02 실습 재개·완료, 전투실 격리와 설정 재실습', async ({ page }) => {
  await setup(page)
  const before = await saved(page)
  await tap(page, 'home')
  await enrollLegacy(page)
  await expect(page.locator('[data-lesson=BA02]')).toBeVisible()
  await page.keyboard.press('4')
  await expect(page.getByTestId('student')).toBeFocused()
  await page.keyboard.press('Enter')
  await idle(page)
  await expect(page.locator('.player .block')).toHaveText('8')
  await page.reload()
  await tap(page, 'resume-run')
  await expect(page.locator('[data-lesson=BA02]')).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.locator('.card[aria-pressed=true]')).toHaveCount(0)
  for (const key of ['4', '1']) {
    await page.keyboard.press(key)
    await expect(page.getByTestId(key === '4' ? 'student' : 'e1')).toBeFocused()
    await page.keyboard.press('Enter')
    await idle(page)
  }
  await expect(page.locator('.foe .life')).toHaveText('23/32')
  await tap(page, 'end')
  await expect(page.locator('[data-lesson=done] .intent')).toHaveText('10')
  await expect(page.locator('.player .life')).toHaveText('80/80')
  await expect(page.locator('.card[data-id=EN06]')).toHaveCount(1)
  const actual = await now(page)
  expect(await page.evaluate((k) => localStorage.getItem(k), flag)).toBe('done')
  await tap(page, 'settings')
  await tap(page, 'practice')
  await expect(page.locator('.battle:visible .card').first()).toHaveAttribute('data-id', 'BA03')
  await tap(page, 'skip-practice')
  expect(await now(page)).toEqual(actual)
  await tap(page, 'home')
  await enrollLegacy(page)
  await expect(page.locator('.card[data-id=EN06]')).toHaveCount(1)
  expect((await now(page)).battle).toEqual(actual.battle)
  expect(await saved(page)).toEqual(before)
})
test('T01 · 중간 생략과 EN06 키보드 두 분기', async ({ page }) => {
  await setup(page)
  await tap(page, 'home')
  await enrollLegacy(page)
  await expect(page.locator('[data-lesson=BA02]')).toBeVisible()
  await page.keyboard.press('4')
  await expect(page.getByTestId('student')).toBeFocused()
  await page.keyboard.press('Enter')
  await tap(page, 'skip-practice')
  await expect(page.locator('.card[data-id=EN06]')).toHaveCount(1)
  const actual = await now(page)
  for (const mode of ['keep', 'convert']) {
    if (mode === 'convert') {
      await tap(page, 'home')
      await enrollLegacy(page)
      await expect(page.locator('.card[data-id=EN06]')).toHaveCount(1)
      expect((await now(page)).battle).toEqual(actual.battle)
    }
    const b = actual.battle!
    await page.keyboard.press(String(1 + b.hand.findIndex((u) => b.cards[u].id === 'EN06')))
    await expect(page.getByTestId('student')).toBeFocused()
    if (mode === 'convert') await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
    await idle(page)
    await tap(page, 'end')
    await idle(page)
    expect((await now(page)).hp).toBe(mode === 'keep' ? 79 : 74)
  }
  expect(await page.evaluate((k) => localStorage.getItem(k), flag)).toBe('skipped')
})

test('C · 방과 후 네 과목의 상세 보기와 회전은 수강 카드를 지급하지 않는다', async ({ page }) => {
  test.setTimeout(150000)
  await page.addInitScript((k) => localStorage.setItem(k, 'done'), flag)
  await page.goto('/?classic')
  for (const id of ['SC05', 'EN06', 'PE04', 'TE02']) {
    await page.setViewportSize({ width: 360, height: 740 })
    for (const key of ['new-run', 'create-run', 'enroll-after', 'course-' + id.slice(0, 2)])
      await tap(page, key)
    if (id !== 'SC05') await tap(page, 'confirm-after')
    const selected = page.getByTestId('starter-' + id)
    await expect(selected).toBeVisible()
    const s = await now(page)
    expect(s.deck).toHaveLength(7)
    await page.locator('[data-offer=' + id + '] .inspect-starter').tap()
    await page.setViewportSize({ width: 667, height: 375 })
    await page.getByRole('dialog').getByRole('button', { name: '닫기', exact: true }).tap()
    expect(await now(page)).toEqual(s)
    await selected.tap()
    await expect(page.locator('.hand [data-id=' + id + ']')).toHaveCount(1)
    const state = await now(page)
    expect(state.deck).toHaveLength(8)
    expect(state.course).toBe('afterSchool')
    await tap(page, 'home')
  }
})

async function openHand072(page: Page, count: number) {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.addInitScript(() =>
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ masterMuted: true, speed: 0, reduced: true, shake: false }),
    ),
  )
  await page.goto('/tests/motion07.html?fight=MILK071&hand072=' + count)
  await expect(page.locator('.hand .card')).toHaveCount(count)
  await expect(page.getByTestId('intent-e1')).toBeVisible()
}
test('0.7.2 H2 손패 실제 너비 · 5장과 6장, 상세 뒤 원래 포커스', async ({ page }) => {
  for (const [width, height, count, min] of [
    [844, 390, 5, 110],
    [1366, 768, 6, 142],
  ]) {
    await page.setViewportSize({ width, height })
    await openHand072(page, count)
    const lane = page.locator('.hand')
    await expect(page.locator('.hand-track072')).toHaveCount(0)
    const layout = await lane.evaluate((el) => ({
      overflow: el.scrollWidth - el.clientWidth,
      widths: Array.from(el.querySelectorAll('.card'), (c) => c.getBoundingClientRect().width),
    }))
    expect(layout.overflow).toBeLessThanOrEqual(1)
    expect(Math.min(...layout.widths)).toBeGreaterThanOrEqual(min)
    await expect(page.getByTestId('card-' + (count - 1))).toBeInViewport({ ratio: 0.99 })
    const intent = page.getByTestId('intent-e1')
    await intent.focus()
    const tip = page.getByRole('tooltip')
    await expect(tip.locator('.intent-action')).toHaveText('빨대 찍기')
    await expect(tip.locator('.intent-effect')).toHaveText('11 피해')
    expect(await intent.getAttribute('aria-describedby')).toBe(await tip.getAttribute('id'))
    await page.keyboard.press('Escape')
    await expect(tip).toHaveCount(0)
    const hi = page.locator('.hand [data-id=HI04]')
    await hi.focus()
    if (process.env.LOOK072) await page.screenshot({ path: '.local-tools/072-hand-' + width + '.png' })
    await page.keyboard.press('i')
    await expect(page.getByRole('dialog')).toContainText('+')
    await page.keyboard.press('Escape')
    await expect(hi).toBeFocused()
    await expect(page.locator('.hand .card')).toHaveCount(count)
  }
})

// Playwright exposes taps but not multi-point drags on WebKit. Keep native
// pointer capture and movement, overriding only the source of this press.
async function startTouchDrag(page: Page, index: number) {
  const card = page.getByTestId('card-' + index)
  const b = (await card.boundingBox())!
  await card.evaluate((el) =>
    el.addEventListener(
      'pointerdown',
      (event) => Object.defineProperty(event, 'pointerType', { value: 'touch' }),
      { once: true },
    ),
  )
  const x = Math.round(b.x + b.width / 2),
    y = Math.round(b.y + b.height / 2)
  await page.mouse.move(x, y)
  await page.mouse.down()
  return { x, y }
}

test('0.7.2 H2 손패 · 가로 탐색, 읽기와 취소, 드래그와 빠른 두 탭', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openHand072(page, 6)
  const first = page.getByTestId('card-0'),
    last = page.getByTestId('card-5')
  const lane = page.locator('.hand')
  await expect(page.locator('.hand-track072')).toHaveCount(0)
  await expect(last).toBeInViewport({ ratio: 0.99 })
  await expect(first).toBeInViewport({ ratio: 0.99 })
  if (process.env.LOOK072) await page.screenshot({ path: '.local-tools/072-hand-360.png' })
  const a = await startTouchDrag(page, 1)
  await page.mouse.move(a.x - 12, a.y - 3)
  const far = (await last.boundingBox())!
  await page.mouse.move(far.x + far.width / 2, a.y)
  await page.mouse.up()
  expect(await lane.evaluate((el) => el.scrollLeft)).toBe(0)
  await expect(last).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.ghost')).toHaveCount(0)
  await expect(lane.locator('.card')).toHaveCount(6)
  await page.keyboard.press('Escape')
  await page.getByTestId('hand-list').tap()
  await page.getByTestId('hand-pick-5').tap()
  await expect(last).toHaveAttribute('aria-pressed', 'true')
  await expect(last).toBeInViewport({ ratio: 0.99 })
  await expect(page.getByTestId('end')).toBeInViewport({ ratio: 0.98 })
  if (process.env.LOOK072) await page.screenshot({ path: '.local-tools/072-hand-end.png' })
  await first.focus()
  await page.keyboard.press('Escape')
  await expect(first).toBeInViewport({ ratio: 0.99 })
  const b = await startTouchDrag(page, 0)
  await page.mouse.move(b.x + 2, b.y + 1)
  const tip = page.getByRole('tooltip')
  await expect(tip).toHaveAttribute('data-origin', 'pin')
  await page.mouse.up()
  await page.keyboard.press('Escape')
  await expect(tip).toHaveCount(0)
  await expect(lane.locator('.card')).toHaveCount(6)
  await first.tap()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await page.getByTestId('intent-e1').tap()
  await expect(tip.locator('.intent-effect')).toHaveText('11 피해')
  await expect(lane.locator('.card')).toHaveCount(6)
  await page.keyboard.press('Escape')
  await expect(first).toHaveAttribute('aria-pressed', 'false')
  await expect(first).toBeFocused()
  await first.dragTo(page.getByTestId('e1'))
  await expect(lane.locator('.card')).toHaveCount(5)
  await idle(page)
  const guard = lane.locator('[data-id=BA02]')
  const box = (await guard.boundingBox())!
  const tapGuard = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  await tapGuard()
  await tapGuard()
  await expect(guard).toHaveAttribute('aria-pressed', 'false')
  await expect(lane.locator('.card')).toHaveCount(5)
  await tapGuard()
  await page.getByTestId('student').tap()
  await expect(lane.locator('.card')).toHaveCount(4)
  await expect(page.locator('.player [data-block-icon]')).toBeVisible()
  expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0])
})

test('0.7.4 손패 · 9/10px, 드롭 취소와 가로 탐색 중 버림 조준 유지', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openHand072(page, 6)
  const first = page.getByTestId('card-0')
  const bounds = await first.boundingBox()
  const a = await startTouchDrag(page, 0)
  await page.mouse.move(a.x, a.y - 9)
  await expect(page.locator('.ghost')).toHaveCount(0)
  expect(await first.boundingBox()).toEqual(bounds)
  await page.mouse.move(a.x, a.y - 10)
  const ghost = page.locator('.ghost')
  await expect(ghost).toHaveAttribute('aria-hidden', 'true')
  await expect(ghost).toHaveCSS('pointer-events', 'none')
  expect(await first.boundingBox()).toEqual(bounds)
  await page.mouse.move(a.x + 20, a.y + 6)
  await page.mouse.up()
  await expect(page.locator('.ghost,.hand [aria-pressed="true"]')).toHaveCount(0)

  const source = page.locator('.hand [data-id="TE11"]')
  const target = page.locator('.hand [data-id="TE14"]')
  const result = target.locator('.result041 :is(.mainline,.minor)')
  const original = ['7 피해', '골라 버리면 전체 5 피해']
  await expect(result).toHaveText(original)
  await source.tap()
  await first.focus()
  await expect(target).toBeInViewport({ ratio: 0.99 })
  const b = await startTouchDrag(page, 1)
  await page.mouse.move(b.x - 10, b.y)
  await page.mouse.move(1, b.y - 120)
  await page.mouse.up()
  expect(await page.locator('.hand').evaluate((el) => el.scrollLeft)).toBe(0)
  await expect(source).toHaveAttribute('aria-pressed', 'true')
  await expect(ghost).toHaveCount(0)
  await target.focus()
  await expect(result).toHaveText(['전체 5 피해', '골라 버릴 때'])
  await page.keyboard.press('Escape')
  await expect(source).toBeFocused()
  await expect(source).toHaveAttribute('aria-pressed', 'false')
  await expect(result).toHaveText(original)
  await expect(page.locator('.hand button.card')).toHaveCount(6)
  await expect(page.getByTestId('end')).toBeInViewport({ ratio: 0.98 })
  expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0])
})
