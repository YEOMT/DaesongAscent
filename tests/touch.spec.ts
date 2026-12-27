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
      const b = await card.boundingBox()
      for (let i = 0; i < 2; i++) await page.touchscreen.tap(b!.x + 41, b!.y + 45)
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
  await expect(page.getByRole('dialog')).toContainText('순서는 비공개')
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
  await page.goto('/')
  for (const id of ['SC05', 'EN06', 'PE04', 'TE02']) {
    await page.setViewportSize({ width: 360, height: 740 })
    for (const key of ['new-run', 'create-run', 'course-' + id.slice(0, 2), 'enroll-after'])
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
