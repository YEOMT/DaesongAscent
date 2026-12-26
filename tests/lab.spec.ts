import { expect, test, type Page, type Locator } from '@playwright/test'
import type { BattleRecord } from '../src/persistence'

const by = (page: Page, id: string) => page.getByTestId(id)
const card = (page: Page, id: string) => page.locator(`.card[data-id="${id}"]`).first()
const idle = (page: Page) => expect(page.locator('[data-busy=true]')).toHaveCount(0)
const save = (page: Page): Promise<Omit<BattleRecord, 'events'>> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('daesongAscent.lab.v1')!))
async function start(page: Page, lab: 'WALL' | 'THRESHOLD' | 'PARTS', hp = 45) {
  await page.goto('/?lab=' + lab + (lab === 'THRESHOLD' ? '&hp=' + hp : ''))
  await by(page, lab).click()
  await expect(by(page, 'end')).toBeEnabled()
}
async function science(page: Page, seed = 1) {
  await page.goto('/?deck=SC&enemy=' + (seed === 1 ? 'BROADCAST' : 'BOOK') + '&seed=' + seed)
  await by(page, 'start').click()
  await expect(by(page, 'end')).toBeEnabled()
}
async function use(page: Page, id: string, target = 'student') {
  await card(page, id).click()
  await by(page, target).click()
  await idle(page)
}
async function end(page: Page) {
  await by(page, 'end').click()
  await idle(page)
}
async function center(item: Locator) {
  const box = await item.boundingBox()
  if (!box) throw new Error('카드 또는 대상이 보이지 않습니다.')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
async function drag(page: Page, from: Locator, to: Locator) {
  await from.hover()
  const at = await center(from)
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await page.mouse.move(at.x, at.y - 35, { steps: 3 })
  const dest = await center(to)
  await page.mouse.move(dest.x, dest.y, { steps: 7 })
  await page.mouse.up()
  await idle(page)
}
async function log(page: Page) {
  await by(page, 'log').click()
  return page.getByRole('dialog')
}

test('U04 지불한 체력과 열을 즉시 반영한 뒤 두 적에게 화산 9', async ({ page }) => {
  await science(page)
  await expect(card(page, 'SC01').locator('[data-effect="hp_cost"]')).toContainText('−5')
  await use(page, 'SC01', 'e1')
  expect((await save(page)).state.student).toMatchObject({ hp: 75, heat: 1 })
  await expect(card(page, 'SC02').locator('[data-effect="eruption"]')).toHaveText('9')
  await card(page, 'SC02').click()
  for (const id of ['e1', 'e2']) await expect(by(page, id).locator('[data-loss="9"]')).toBeVisible()
  await by(page, 'e2').click()
  await idle(page)
  const { state, commands } = await save(page)
  expect(state.student).toMatchObject({ hp: 75, heat: 0, energy: 1 })
  expect(state.enemies.map((e) => e.hp)).toEqual([8, 15])
  expect(commands[1]).not.toHaveProperty('target')
  await expect(await log(page)).toContainText('지불')
})

test('U05 표지 방어와 2타 예고 분리, 필통 교란을 첫 타에만 적용', async ({ page }) => {
  await science(page, 0)
  await end(page)
  await end(page)
  const enemy = by(page, 'e1')
  await expect(enemy.locator('.intent')).toContainText(/4\s*×\s*2/)
  await expect(enemy.locator('.block')).toContainText('10')
  await card(page, 'BA03').click()
  await expect(enemy.locator('[data-spent="4"]')).toBeVisible()
  expect((await save(page)).commands).toHaveLength(2)
  await enemy.click()
  await idle(page)
  await expect(enemy.locator('.intent')).toContainText(/0\s*\+\s*4/)
  expect((await save(page)).state.enemies[0]).toMatchObject({ hp: 32, block: 6 })
  await end(page)
  expect((await save(page)).state.student.hp).toBe(69)
})

for (const [target, hp] of [
  ['hold', 80],
  ['e1', 56],
  ['e2', 64],
] as const) {
  test(`E01 방어 34 · ${target} 선택 후 체력 ${hp}`, async ({ page }) => {
    await start(page, 'WALL')
    await use(page, 'TE03')
    await expect(card(page, 'EN02').locator('[data-effect="amplify"]')).toContainText('17')
    await use(page, 'EN02')
    expect((await save(page)).state.student.block).toBe(34)
    await expect(card(page, 'EN03').locator('[data-effect="release"]')).toContainText('34')
    if (target !== 'hold') await use(page, 'EN03', target)
    await end(page)
    const { state } = await save(page)
    expect(state.student.hp).toBe(hp)
    expect(state.enemies.map((e) => e.hp)).toEqual(
      target === 'e1' ? [8, 24] : target === 'e2' ? [42, 0] : [42, 24],
    )
    expect(state.enemies[0].intent).toBe(target === 'hold' ? 'fall' : 'follow')
    const history = await log(page)
    await expect(history).toContainText('수동태')
    await expect(history).toContainText('돌진')
    if (target !== 'e2') await expect(history).toContainText('복제')
  })
}

for (const hp of [45, 46]) {
  test(`E02 · I01 체력 ${hp}의 스파이크, 왼쪽 처치 뒤 오른쪽 단독 자동 지목`, async ({ page }) => {
    await start(page, 'THRESHOLD', hp)
    await use(page, 'SC01', 'e1')
    await use(page, 'PE02')
    const power = hp === 45 ? 60 : 30
    await expect(card(page, 'PE03').locator('[data-effect="blade"]')).toHaveText(String(power))
    await use(page, 'PE03', 'e1')
    const { state } = await save(page)
    expect(state.student.hp).toBe(hp - 5)
    expect(state.enemies.map((e) => e.hp)).toEqual([0, 24])
    const history = await log(page)
    await expect(history).toContainText('원피해 ' + power)
    await expect(history).toContainText('실제 17')
    await expect(history).toContainText('과잉 ' + (power - 17))
    await page.keyboard.press('Escape')
    await end(page)
    await card(page, 'BA01').dblclick()
    await idle(page)
    const result = await save(page)
    expect(result.commands.at(-1)).toMatchObject({ kind: 'PLAY', target: 'e2' })
    expect(result.state.enemies.map((e) => e.hp)).toEqual([0, 15])
  })
}

test('I01 두 적 앞에서 빠른 단일 공격은 대상 확정까지 대기', async ({ page }) => {
  await start(page, 'WALL')
  const before = await save(page)
  await card(page, 'BA01').dblclick()
  await expect(card(page, 'BA01')).toHaveAttribute('aria-pressed', 'true')
  expect(await save(page)).toEqual(before)
  await by(page, 'e2').click()
  await idle(page)
  const after = await save(page)
  expect(after.commands).toHaveLength(1)
  expect(after.state.enemies.map((e) => e.hp)).toEqual([42, 15])
})

for (const spend of [0, 1, 2]) {
  for (const chipFirst of [true, false]) {
    test(`I02 부품 ${spend}개 · ${chipFirst ? '수량 선택 뒤 드래그' : '대상 드롭 뒤 수량 선택'}`, async ({
      page,
    }) => {
      await start(page, 'PARTS')
      const thrower = card(page, 'TE02')
      const chip = by(page, 'spend-' + spend)
      await expect(thrower.locator('[data-effect="blade"]')).toHaveText('11~19')
      const before = await save(page)
      if (chipFirst) {
        await thrower.click()
        await chip.click()
        await expect(thrower.locator('[data-effect="blade"]')).toHaveText(String(11 + 4 * spend))
        expect(await save(page)).toEqual(before)
      }
      await drag(page, thrower, by(page, 'e1'))
      if (!chipFirst) {
        expect(await save(page)).toEqual(before)
        await chip.click()
        await idle(page)
      }
      const { commands, state } = await save(page)
      expect(commands).toHaveLength(1)
      expect(commands[0]).toMatchObject({ kind: 'PLAY', target: 'e1', spend })
      expect(state.enemies[0].hp).toBe([7, 3, 0][spend])
      expect(state.student.parts).toBe(2 - spend)
      if (spend === 2) {
        await expect(by(page, 'result')).toContainText('승리')
        const history = await log(page)
        await expect(history).toContainText('실제 18')
        await expect(history).toContainText('과잉 1')
      }
    })
  }
}

for (const spend of [0, 1]) {
  test(`I03 열 1 · 냉각 조준 취소 후 ${spend} 소비`, async ({ page }) => {
    await science(page)
    await use(page, 'SC01', 'e1')
    const hot = await save(page)
    const cool = card(page, 'SC03')
    await expect(cool.locator('[data-effect="guard"]')).toHaveText('6~11')
    await cool.click()
    await by(page, 'student').click()
    await expect(by(page, 'spend-1')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(by(page, 'spend-1')).toBeHidden()
    expect(await save(page)).toEqual(hot)
    await cool.click()
    await by(page, 'student').click()
    await by(page, 'spend-' + spend).click()
    await idle(page)
    const { state, commands } = await save(page)
    expect(commands).toHaveLength(2)
    expect(commands[1]).toMatchObject({ kind: 'PLAY', spend })
    expect(commands[1]).not.toHaveProperty('target')
    expect(state.student).toMatchObject({ block: spend ? 11 : 6, heat: 1 - spend })
  })
}
