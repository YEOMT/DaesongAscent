import { seedDraws } from './seedDraws'
import { expect, test, type Locator, type Page } from '@playwright/test'
import type { BattleRecord } from '../src/persistence'

const issues = new WeakMap<Page, string[]>()
const button = (page: Page, id: string) => page.getByTestId(id)
const busy = (page: Page) => page.locator('[data-busy=true]')
const idle = (page: Page) => expect(busy(page)).toHaveCount(0)
const saved = (page: Page): Promise<Omit<BattleRecord, 'events'>> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('daesongAscent.lab.v1')!))

async function expectFreshBattle(page: Page, previous: BattleRecord['config']) {
  const fresh = await saved(page)
  expect(fresh.config).toEqual({ ...previous, seed: 81 })
  expect(fresh.commands).toHaveLength(0)
  expect(fresh.state).toMatchObject({ phase: 'PLAYER', turn: 1, rev: 0 })
  // A challenge for that exact seed must reproduce the entire fresh record.
  await page.goto('/?deck=' + previous.deck + '&enemy=' + previous.encounter + '&seed=81')
  await button(page, 'start').click()
  await button(page, 'overwrite').click()
  await expect(button(page, 'end')).toBeVisible()
  expect(await saved(page)).toEqual(fresh)
}

test.beforeEach(async ({ page, baseURL }) => {
  const problems: string[] = []
  issues.set(page, problems)
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || /전투 연출 .*중단|전투 연출 중단/.test(message.text())) {
      problems.push(message.text())
    }
  })
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (/^https?:$/.test(url.protocol) && url.origin !== new URL(baseURL!).origin) {
      problems.push('외부 요청 ' + url.href)
    }
  })
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(response.status() + ' ' + response.url())
  })
  await page.goto('/?classic')
})

test.afterEach(async ({ page }) => {
  expect(issues.get(page), 'B07 외부 요청·HTTP 실패·처리되지 않은 오류').toEqual([])
})

async function openLab(page: Page, id: 'WALL' | 'THRESHOLD' | 'PARTS', replace = false) {
  await button(page, 'experiments').click()
  await button(page, id).click()
  if (replace) await button(page, 'overwrite').click()
  await expect(button(page, 'end')).toBeVisible()
}

async function play(page: Page, i: number, target: 'student' | 'e1' | 'e2') {
  await button(page, 'card-' + i).click()
  await button(page, target).click()
  await idle(page)
}

async function center(locator: Locator) {
  const rect = await locator.boundingBox()
  if (!rect) throw new Error('버튼 위치를 찾을 수 없습니다.')
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

async function tabTo(page: Page, id: string) {
  const target = button(page, id)
  await expect(target).toBeVisible()
  for (let step = 0; step < 60; ++step) {
    if (await target.evaluate((element) => document.activeElement === element)) return
    await page.keyboard.press('Tab')
  }
  throw new Error('Tab으로 이동할 수 없는 버튼 ' + id)
}

test('B01 키보드만으로 새 전투, 취소, 공격, 턴 종료, 승리 후 재도전', async ({ page }) => {
  await seedDraws(page, 20261226, 81)
  await tabTo(page, 'start')
  await page.keyboard.press('Enter')
  await expect(button(page, 'card-0')).toBeVisible()
  const original = await saved(page)
  await page.keyboard.press('1')
  await expect(page.locator('.card[aria-pressed=true]')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.locator('.card[aria-pressed=true]')).toHaveCount(0)
  expect(await saved(page)).toEqual(original)
  // After each attack the remaining hand shifts one position left.
  for (const index of [1, 4, 2, 0, 1, 4]) {
    if (!index) await tabTo(page, 'end')
    else {
      await page.keyboard.press(String(index))
      await expect(button(page, 'e1')).toBeFocused()
    }
    await page.keyboard.press(index === 2 ? 'Space' : 'Enter')
    await idle(page)
  }
  await expect(button(page, 'result')).toContainText('승리')
  expect((await saved(page)).state).toMatchObject({ turn: 2, phase: 'WON', rev: 6, student: { hp: 77 } })
  await tabTo(page, 'retry')
  await page.keyboard.press('Enter')
  await expect(button(page, 'end')).toBeVisible()
  await expectFreshBattle(page, original.config)
})

test.describe('터치', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('B01 탭 선택·재탭·취소, 두 턴 승리와 다시 하기', async ({ page }) => {
    const tap = (id: string) => button(page, id).tap()
    await seedDraws(page, 20261226, 81)
    await tap('start')
    await expect(button(page, 'end')).toBeVisible()
    const original = await saved(page)
    await tap('card-0')
    await expect(page.locator('.card[aria-pressed=true]')).toHaveCount(1)
    await page.waitForTimeout(360)
    await tap('card-0')
    await expect(page.locator('.card[aria-pressed=true]')).toHaveCount(0)
    await tap('card-0')
    await page.keyboard.press('Escape')
    expect(await saved(page)).toEqual(original)
    for (const i of [0, 3, 1, -1, 0, 3]) {
      if (i === -1) await tap('end')
      else {
        await tap('card-' + i)
        await tap('e1')
      }
      await idle(page)
    }
    await expect(button(page, 'result')).toContainText('승리')
    await tap('retry')
    await expect(button(page, 'end')).toBeVisible()
    await expectFreshBattle(page, original.config)
  })

  test('B03 두 번 빠르게 탭해도 오른쪽 적 한 번만 공격', async ({ page }) => {
    await openLab(page, 'WALL')
    await button(page, 'card-3').tap()
    const { x, y } = await center(button(page, 'e2'))
    await page.touchscreen.tap(x, y)
    await page.touchscreen.tap(x, y)
    await idle(page)
    const { state, commands } = await saved(page)
    expect(commands).toHaveLength(1)
    expect(state.enemies.map((e) => e.hp)).toEqual([42, 15])
    expect(state.student.energy).toBe(3)
  })
})

test('B02 과학 덱의 전체 공격, 자기 방어와 열 0 사용', async ({ page }) => {
  await page.getByLabel('연습 덱').selectOption('SC')
  await page.getByLabel('적 편성').selectOption('BROADCAST')
  await seedDraws(page, 1)
  await button(page, 'start').click()
  await play(page, 0, 'e1')
  const after = await saved(page)
  expect(after.state.enemies.map((e) => e.hp)).toEqual([37, 19])
  expect(after.commands[0]).not.toHaveProperty('target')
  await button(page, 'card-3').click()
  await expect(page.locator('.chips')).toHaveCount(0)
  await button(page, 'student').click()
  await idle(page)
  const shield = await saved(page)
  expect(shield.commands[1]).toMatchObject({ kind: 'PLAY', spend: 0 })
  expect(shield.commands[1]).not.toHaveProperty('target')
  expect(shield.state.student).toMatchObject({ block: 6, heat: 0, energy: 2 })
})

test('B02 투석기의 0개·2개 미리보기, 취소와 0개 실제 사용', async ({ page }) => {
  await openLab(page, 'PARTS')
  const original = await saved(page)
  await button(page, 'card-0').click()
  await button(page, 'spend-0').click()
  await expect(button(page, 'card-0').locator('.effects')).toContainText('11')
  await page.keyboard.press('Escape')
  await button(page, 'card-0').click()
  await button(page, 'spend-2').click()
  await expect(button(page, 'card-0').locator('.effects')).toContainText('19')
  await expect(page.locator('[data-loss="18"]')).toHaveCount(1)
  expect(await saved(page)).toEqual(original)
  await page.keyboard.press('Escape')
  await button(page, 'card-0').click()
  await button(page, 'e1').click()
  await button(page, 'spend-0').click()
  await idle(page)
  const current = await saved(page)
  expect(current.commands[0]).toMatchObject({ kind: 'PLAY', target: 'e1', spend: 0 })
  expect(current.state.enemies[0].hp).toBe(7)
  expect(current.state.student.parts).toBe(2)
})

test('B02 / B03 바깥 드롭·가로 이동·pointercancel에는 소비가 없고 목표 드롭은 한 번만 적용', async ({
  page,
}) => {
  await openLab(page, 'WALL')
  const before = await saved(page)
  const card = button(page, 'card-3')
  const from = await center(card)
  const to = await center(button(page, 'e2'))
  const drag = async (mode: 'outside' | 'horizontal' | 'cancel' | 'target') => {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    if (mode === 'horizontal') await page.mouse.move(from.x - 70, from.y, { steps: 4 })
    else await page.mouse.move(from.x, from.y - 40, { steps: 3 })
    if (mode === 'cancel') {
      await card.dispatchEvent('pointercancel', { pointerId: 1, pointerType: 'mouse', bubbles: true })
    }
    if (mode === 'horizontal') await page.mouse.move(from.x - 80, from.y)
    else if (mode === 'outside') await page.mouse.move(-10, -10, { steps: 5 })
    else await page.mouse.move(to.x, to.y, { steps: 6 })
    await page.mouse.up()
    await idle(page)
  }
  for (const mode of ['outside', 'horizontal', 'cancel'] as const) {
    await drag(mode)
    expect(await saved(page), mode).toEqual(before)
    await page.keyboard.press('Escape')
  }
  await drag('target')
  const after = await saved(page)
  expect(after.commands).toHaveLength(1)
  expect(after.state.enemies.map((e) => e.hp)).toEqual([42, 15])
})

test('B02 5px 이동은 탭으로 선택하고, 자신에게 드롭한 방어 뒤 방향키로 오른쪽 적 확정', async ({ page }) => {
  await openLab(page, 'WALL')
  const shield = button(page, 'card-0')
  await shield.hover()
  await expect(page.locator('dialog,.forecast')).toHaveCount(0)
  const start = await center(shield)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x, start.y - 5)
  await page.mouse.up()
  await expect(shield).toHaveAttribute('aria-pressed', 'true')
  expect((await saved(page)).commands).toHaveLength(0)
  const self = await center(page.locator('.player [data-drop="student"]'))
  await page.mouse.down()
  await page.mouse.move(start.x, start.y - 35, { steps: 2 })
  await page.mouse.move(self.x, self.y, { steps: 6 })
  await page.mouse.up()
  await idle(page)
  const afterShield = await saved(page)
  expect(afterShield.state.student.block).toBe(17)
  expect(afterShield.commands).toHaveLength(1)
  await page.keyboard.press('3')
  await expect(button(page, 'e1')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(button(page, 'e2')).toBeFocused()
  await page.keyboard.press('Enter')
  await idle(page)
  const final = await saved(page)
  expect(final.commands).toHaveLength(2)
  expect(final.state.enemies.map((e) => e.hp)).toEqual([42, 15])
})

test('B03 세로에서 가로로 회전한 뒤 놓은 카드는 취소한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openLab(page, 'WALL')
  const before = await saved(page)
  const card = button(page, 'card-3')
  await card.scrollIntoViewIfNeeded()
  const from = await center(card)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x, from.y - 35, { steps: 3 })
  await expect(card).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(card).toHaveAttribute('aria-pressed', 'false')
  const to = await center(button(page, 'e1'))
  await page.mouse.move(to.x, to.y, { steps: 4 })
  await page.mouse.up()
  await idle(page)
  expect(await saved(page)).toEqual(before)
})

test('B03 턴 종료 연타·직후 적 클릭·모달 뒤 조작을 차단', async ({ page }) => {
  await openLab(page, 'WALL')
  await button(page, 'card-3').click()
  const enemy = await center(button(page, 'e1'))
  const end = await center(button(page, 'end'))
  await page.mouse.dblclick(end.x, end.y)
  await page.mouse.click(enemy.x, enemy.y)
  await idle(page)
  const after = await saved(page)
  expect(after.commands).toEqual([{ kind: 'END_TURN', rev: 0 }])
  expect(after.state).toMatchObject({ turn: 2, student: { hp: 56 } })
  await button(page, 'settings').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('1')
  await page.mouse.click(end.x, end.y)
  await page.keyboard.press('Escape')
  await idle(page)
  expect(await saved(page)).toEqual(after)
  await expect(page.locator('.card[aria-pressed=true]')).toHaveCount(0)
})

test('A14 / B07 1×·2×·즉시·감소 모션의 저장본과 전투 기록이 같다', async ({ page }) => {
  let expected: { snapshot: Omit<BattleRecord, 'events'>; log: string } | undefined
  for (const mode of ['1×', '2×', '즉시', '감소']) {
    await button(page, 'settings').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: mode === '감소' ? '1×' : mode, exact: true }).click()
    await dialog.getByRole('checkbox', { name: '모션 줄이기' }).setChecked(mode === '감소')
    await page.keyboard.press('Escape')
    await openLab(page, 'WALL', !!expected)
    await play(page, 0, 'student')
    await play(page, 0, 'student')
    await play(page, 0, 'e1')
    await button(page, 'end').click()
    await idle(page)
    await expect(button(page, 'end')).toBeEnabled()
    await button(page, 'log').click()
    const log = await page.getByRole('dialog').innerText()
    const snapshot = await saved(page)
    expect(snapshot.state.student.hp).toBe(56)
    expect(snapshot.state.enemies[0].hp).toBe(8)
    expect(log).toContain('34')
    if (!expected) expected = { snapshot, log }
    else expect({ snapshot, log }).toEqual(expected)
    await page.keyboard.press('Escape')
    await button(page, 'home').click()
  }
})

test('B07 숨김 직후 복귀해도 턴 종료가 한 번만 반영된다', async ({ page }) => {
  await openLab(page, 'WALL')
  await button(page, 'end').click()
  await expect(busy(page)).toBeVisible()
  // Playwright headless pages do not reliably become hidden on tab changes.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await idle(page)
  await expect(button(page, 'end')).toBeEnabled()
  expect((await saved(page)).state).toMatchObject({ rev: 1, turn: 2, student: { hp: 56 } })
  await button(page, 'end').click()
  await idle(page)
  expect((await saved(page)).state).toMatchObject({ rev: 2, turn: 3, student: { hp: 47 } })
})

test('A14 / B07 마지막 퇴장 건너뛰기와 즉시 재시도 후 이전 세션의 승리 재발화 방지', async ({ page }) => {
  await page.clock.install()
  await openLab(page, 'PARTS')
  const original = await saved(page)
  await button(page, 'card-0').click()
  await button(page, 'spend-2').click()
  // Keep the exit playing until the skip click, even on a busy browser worker.
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  await button(page, 'e1').click()
  await page.clock.runFor(32)
  await expect(busy(page)).toBeVisible()
  await expect(button(page, 'result')).toHaveCount(0)
  await button(page, 'skip').click()
  await expect(button(page, 'result')).toHaveCount(1)
  await expect(button(page, 'result')).toContainText('승리')
  await button(page, 'retry').click()
  // Advance well past the old animation's final callback in the new session.
  await page.clock.runFor(1000)
  await expect(button(page, 'result')).toHaveCount(0)
  await expect(button(page, 'end')).toBeEnabled()
  expect(await saved(page)).toEqual(original)
})

test('A14 진행 중인 적 단계에서 나간 뒤 새 실험에 이전 동작이 남지 않는다', async ({ page }) => {
  await page.clock.install()
  await openLab(page, 'WALL')
  await button(page, 'end').click()
  await expect(busy(page)).toBeVisible()
  await button(page, 'home').click()
  await openLab(page, 'PARTS', true)
  await page.clock.runFor(1000)
  await expect(button(page, 'card-0')).toContainText('급조한 투석기')
  await expect(button(page, 'end')).toBeEnabled()
  const next = await saved(page)
  expect(next.state).toMatchObject({
    rev: 0,
    turn: 1,
    student: { hp: 80, parts: 2 },
    config: { lab: 'PARTS' },
  })
  expect(next.commands).toHaveLength(0)
})
