import { test, expect, type Page } from '@playwright/test'
import { legacyTerm } from './legacy-term'
import { execFileSync } from 'node:child_process'
import type { Run03 } from '../src/run'
function saved(path: 'second' | 'study' | 'first' | 'shop'): Run03 {
  const raw = execFileSync(
    process.execPath,
    [
      '--import',
      'tsx',
      '--input-type=module',
      '-e',
      `
 import { toFirstMap, toSecond, toStudy, take03 } from './tests/term-path.ts'
 import { exportRun, nextNodes } from './src/run/index.ts'
 const cases={second:toSecond,study:toStudy,first:()=>toFirstMap(7),shop:()=>{
 const s=toFirstMap(0)
 return take03(s,{kind:'ENTER',nodeId:nextNodes(s)[1].id})
 }}
 process.stdout.write(exportRun(cases[process.argv[1]]()))
 `,
      path,
    ],
    { encoding: 'utf8' },
  )
  return JSON.parse(raw)
}
const key = 'daesongAscent.run.v1'
const read = (page: Page): Promise<Run03> => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
const click = (page: Page, id: string) => page.getByTestId(id).click()
async function visit(page: Page, s?: Run03) {
  if (s) await page.evaluate(([key, raw]) => localStorage.setItem(key, raw), [key, JSON.stringify(s)])
  await page.reload()
  await click(page, 'resume-run')
}
async function look(page: Page, name: string) {
  if (process.env.TERM_LOOK) {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: '.local-tools/' + name + '.png', animations: 'disabled' })
  }
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('daesongAscent.tutorial.v1', 'done')
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 0, reduced: true, shake: false, masterMuted: true }),
    )
  })
  await page.goto('/')
})
test('0.3 전투 · 첫 등반에서 7 피해 예고와 완전 방어', { tag: '@smoke' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await legacyTerm(page, 3)
  for (const id of ['course-EN', 'enroll', 'starter-EN06', 'intent-e1']) await click(page, id)
  await expect(page.getByRole('tooltip').locator('[data-tone="hit"]').first()).toContainText('7 피해')
  await look(page, 'term-battle')
  await click(page, 'intent-e1')
  const guard = page.locator('.hand .card[data-id="BA02"]').first()
  // The exposed strip and raised face both show the current block amount.
  const edge = guard.locator('.edge-amount[data-tone="guard"]')
  await expect(edge).toBeVisible()
  await expect(edge).toHaveText('8')
  await guard.hover()
  const effect = guard.locator('.face .effects [data-tone="guard"]').first()
  await expect(effect).toBeVisible()
  await expect(effect).toHaveText('8')
  await guard.dblclick()
  await expect.poll(async () => (await read(page)).battle?.student.block).toBe(8)
  await click(page, 'end')
  await expect.poll(async () => (await read(page)).battle?.turn).toBe(2)
  expect((await read(page)).hp).toBe(80)
})
test('0.3 성장 · 두 번째 수강, 이어하기, 프로젝트, 시험에서 융합 사용', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  const second = saved('second')
  await visit(page, second)
  await expect(page.getByTestId('course-TE')).toHaveCount(0)
  await click(page, 'course-EN')
  await click(page, 'enroll')
  await expect(page.getByTestId('starter-EN06')).toBeVisible()
  await visit(page)
  await click(page, 'starter-EN06')
  await expect(page.locator('.hand [data-id="EN06"]')).toBeVisible()
  const next = await read(page)
  expect(next.period).toBe(21)
  expect(next.enrolled).toEqual(['TE', 'EN'])
  expect(next.hp).toBe(second.hp)
  expect(next.deck.length).toBe(second.deck.length + 1)
  await visit(page, saved('study'))
  await look(page, 'term-workshop')
  await click(page, 'craft')
  await click(page, 'pass')
  await click(page, 'enter-exam')
  await expect(page.getByTestId('end')).toBeVisible()
  await click(page, 'end')
  const house = page.locator('.hand [data-id=TE_EN]')
  await expect(house).toBeVisible()
  await house.dblclick()
  await expect(house).toHaveCount(0)
  const exam = await read(page)
  expect(exam.period).toBe(40)
  expect(exam.battle?.enemies[0].hp).toBeLessThan(132)
})
test('0.3 학교 · 지불과 재개, 매점 한 번 구매', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 840 })
  const first = saved('first')
  await visit(page, first)
  await expect(page.getByTestId('enter-unknown')).toBeVisible()
  await click(page, 'enter-unknown')
  await look(page, 'term-event')
  await click(page, 'event-A')
  await expect(page.getByTestId('school-leave')).toBeVisible()
  const after = await read(page)
  expect(after.hp).toBe(first.hp - 5)
  expect(after.won).toBe(first.won + 650)
  await visit(page)
  await expect(page.getByTestId('event-A')).toHaveCount(0)
  await click(page, 'school-leave')
  await expect(page.locator('.journey')).toBeVisible()
  expect((await read(page)).won).toBe(after.won)
  const shop = saved('shop')
  await visit(page, shop)
  const id = 'buy-' + shop.room!.stock[0]
  await click(page, id)
  await expect(page.getByTestId(id)).toBeDisabled()
  expect((await read(page)).won).toBe(100)
})
