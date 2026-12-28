import { test, expect, type Page } from '@playwright/test'
import { legacyTerm } from './legacy-term'
import { readFileSync } from 'node:fs'
import type { RunState } from '../src/run'
const run = 'daesongAscent.run.v1'
const prefs = 'daesongAscent.prefs.v1'
const idle = (p: Page) => expect(p.locator('[data-busy=true]')).toHaveCount(0)
const fixture = async (page: Page, q = '') => {
  await page.goto('/tests/lesson.html?' + q)
  await expect(page.locator('.card').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript((k) => {
    if (!localStorage.getItem(k))
      localStorage.setItem(k, JSON.stringify({ speed: 0, reduced: true, shake: false }))
  }, prefs)
})
test('H01 H02 H05 H06 H07 · hover 경계, 같은 대상, 클릭 분리, 키보드, 이탈', async ({ page }) => {
  await page.clock.install()
  await fixture(page)
  await page.clock.pauseAt(new Date(Date.now() + 30000))
  const intent = page.locator('.intent'),
    tip = page.getByRole('tooltip')
  const point = async (selector: string) => {
    const b = (await page.locator(selector).first().boundingBox())!
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  }
  await point('.intent svg')
  await page.clock.runFor(149)
  await expect(tip).toHaveCount(0)
  await point('.intent .now')
  await page.clock.runFor(1)
  await expect(tip.locator('.intent-action')).toHaveText('강제 독해')
  await expect(tip.locator('.intent-effect')).toHaveText('7 피해')
  await expect(tip).not.toContainText('표지 덮기')
  await expect(tip).not.toContainText(/한\s*번|방어가 남아도|다음 턴에는? 사라/)
  await page.keyboard.press('Escape')
  await point('[data-testid=card-1]')
  await page.clock.runFor(999)
  await expect(tip).toHaveCount(0)
  await point('[data-testid=card-0]')
  await page.clock.runFor(999)
  await expect(tip).toHaveCount(0)
  await page.clock.runFor(1)
  await expect(tip).toContainText('빈틈')
  await expect(page.locator('.card[aria-pressed=true]')).toHaveCount(0)
  await page.mouse.click(1, 1)
  await point('[data-testid=card-0]')
  await page.mouse.down()
  await page.mouse.up()
  await point('.intent')
  await page.mouse.down()
  await page.mouse.up()
  await expect(tip).toHaveAttribute('data-origin', 'pin')
  await expect(page.getByTestId('card-0')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(tip).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('card-0')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByTestId('card-0')).toBeFocused()
  // Cancelling aim returns focus to the card. Test both tab directions from the adjacent actors.
  await page.getByTestId('student').focus()
  await page.keyboard.press('Tab')
  await expect(intent).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByTestId('e1')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(intent).toBeFocused()
  await expect(tip).toHaveAttribute('data-origin', 'key')
  await page.keyboard.press('i')
  await expect(page.getByRole('dialog')).toContainText('강제 독해')
  await page.keyboard.press('Escape')
  await expect(intent).toBeFocused()
  await point('[data-testid=card-1]')
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.clock.runFor(1500)
  await expect(tip).toHaveCount(0)
  await expect(page.locator('.foe .life')).toHaveText('32/32')
})
test('W01 · 필통 다음 펜과 반대 순서로 가속과 돌진 비교', async ({ page }) => {
  for (const first of ['BA03', 'BA01']) {
    await fixture(page, 'scene=rush')
    const play = async (id: string) => {
      await page
        .locator('[data-id=' + id + ']')
        .first()
        .dblclick()
      await idle(page)
    }
    await play(first)
    const fast = first === 'BA03'
    if (fast) {
      await expect(page.locator('[data-opening]')).toHaveCount(1)
      await expect(page.locator('[data-id=BA01] .effects').first()).toContainText('10')
    }
    await play(fast ? 'BA01' : 'BA03')
    await expect(page.locator('.gauge')).toHaveText(fast ? '14/14' : '11/14')
    await page.getByTestId('end').click()
    await idle(page)
    await expect(page.locator('.now')).toHaveText(fast ? '10' : '20')
    await expect(page.locator('[data-opening]')).toHaveCount(0)
  }
})
test('U02 · 손패 대상 가공·분해, 보류와 추가 지불', async ({ page }) => {
  await fixture(page, 'scene=hand&course=TE&ids=TE05+BA01+TE07+TE06+BA02')
  await page.getByTestId('card-0').click()
  await expect(page.locator('.card[data-actionable=true]')).toHaveCount(2)
  await page.getByTestId('card-1').click()
  await idle(page)
  await expect(page.locator('[data-processed="6"] .effects')).toContainText('13')
  await page.locator('[data-id=TE06]').click()
  await page.getByTestId('hold').click()
  await idle(page)
  await expect(page.locator('[data-held=true]')).toHaveCount(1)
  await page.locator('[data-id=TE07]').click()
  await page.locator('[data-id=TE06]').click()
  await idle(page)
  await expect(page.locator('[data-id=TE06]')).toHaveCount(0)
  await expect(page.locator('[data-resource=parts]')).toContainText('2')
  await fixture(page, 'scene=hand&course=SC&ids=SC05+BA01+BA02&hp=2')
  await page.locator('[data-id=SC05]').dblclick()
  await idle(page)
  await expect(page.locator('.foe .life')).toHaveText('26/32')
  await fixture(page, 'scene=hand&course=SC&ids=SC05+BA01+BA02')
  await page.locator('[data-id=SC05]').dblclick()
  await expect(page.locator('.foe .life')).toHaveText('32/32')
  await page.getByTestId('paid').click()
  await idle(page)
  await expect(page.locator('.foe .life')).toHaveText('21/32')
  await expect(page.locator('.player .life')).toHaveText('78/80')
})
test('L02 L03 A03 · 이전 A 저장 재개, 연습 격리, 설정 보존', async ({ page }) => {
  await page.goto('/?classic')
  for (const stage of ['battle', 'reward', 'lunch', 'exam', 'result']) {
    const raw = readFileSync('tests/fixtures/run-a/' + stage + '.json', 'utf8')
    await page.evaluate(([key, text]) => localStorage.setItem(key, text), [run, raw])
    await page.reload()
    await page.getByTestId('resume-run').click()
    const phase = JSON.parse(raw).phase
    await expect(page.locator(phase === 'BATTLE' ? '.battle' : '[data-phase=' + phase + ']')).toBeVisible()
    expect(await page.evaluate((k) => localStorage.getItem(k), run)).toBe(raw)
  }
  await page.getByTestId('settings').click()
  await expect(page.getByRole('button', { name: '즉시' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('효과음', { exact: true }).uncheck()
  await page.getByLabel('전체 음소거').check()
  await page.getByTestId('practice').click()
  await expect(page.locator('.card').first()).toHaveAttribute('data-id', 'BA03')
  await page.reload()
  const stored = await page.evaluate(
    ([a, b]) => [JSON.parse(localStorage.getItem(a)!), JSON.parse(localStorage.getItem(b)!)],
    [prefs, run],
  )
  expect(stored[0]).toMatchObject({
    reduced: true,
    speed: 0,
    shake: false,
    masterMuted: true,
    sfxEnabled: false,
    musicEnabled: true,
    musicVolume: 0.35,
    sfxVolume: 0.7,
  })
  expect(stored[1].ruleset).toBe('run-0.2-a.1')
})
const openingChoices = {
  EN: ['EN05', 'EN06', 'EN08'],
  SC: ['SC03', 'SC05', 'SC08'],
  TE: ['TE01', 'TE02', 'TE03'],
  PE: ['PE05', 'PE06', 'PE04'],
}
for (const [subject, choices] of Object.entries(openingChoices)) {
  test('D01 · ' + subject + ' 수강 후 세 가지 제안과 첫 손을 새로고침해도 유지한다', async ({ page }) => {
    test.setTimeout(120000)
    await page.addInitScript(() => localStorage.setItem('daesongAscent.tutorial.v1', 'done'))
    const read = (): Promise<Omit<RunState, 'events'>> =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), run)
    const resume = async () => {
      const before = await read()
      await page.reload()
      await page.getByTestId('resume-run').click()
      await expect(page.getByTestId('resume-run')).toBeHidden()
      expect(await read()).toEqual(before)
    }
    const buttons = page.locator('[data-testid^="starter-"]')
    for (const id of choices) {
      await page.goto('/?classic')
      await legacyTerm(page)
      await page.getByTestId('course-' + subject).click()
      await expect(buttons).toHaveCount(0)
      await page.getByTestId('enroll').click()
      await expect(buttons).toHaveCount(3)
      const pending = await read()
      expect(pending).toMatchObject({ phase: 'STARTER', subject, starterChoices: choices, battle: null })
      expect(pending.deck).toHaveLength(7)
      expect(pending.deck.every((card) => card.id.startsWith('BA'))).toBe(true)
      await resume()
      await expect(buttons).toHaveCount(3)
      for (const key of choices) await expect(page.getByTestId('starter-' + key)).toBeVisible()
      await page.getByTestId('starter-' + id).click()
      const picked = page.locator('.hand .card[data-id=' + id + ']')
      await expect(picked).toHaveCount(1)
      const started = await read()
      expect(started).toMatchObject({ phase: 'BATTLE', subject, starterId: id })
      expect(started.deck).toHaveLength(8)
      expect(started.deck.filter((card) => !card.id.startsWith('BA'))).toEqual([
        { id, uid: 'r008', upgrade: 0, source: 'starter', type: 'subject', baseId: id, subject },
      ])
      expect(started.battle?.hand[0]).toBe('r008')
      await resume()
      await expect(picked).toHaveCount(1)
      if (id === 'SC03' || id === 'TE02')
        await expect(
          page.locator('[data-resource=' + (id === 'SC03' ? 'heat' : 'parts') + ']'),
        ).toContainText('1')
    }
  })
}
test.describe('H03 H04', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('터치 420, 999, 1000ms와 9/10px 경계, 합성 클릭', async ({ page, browserName, context }) => {
    test.skip(browserName !== 'chromium', 'Chromium remote input')
    await page.clock.install()
    await fixture(page)
    await page.clock.pauseAt(new Date(Date.now() + 30000))
    const client = await context.newCDPSession(page)
    const rect = (await page.getByTestId('card-0').boundingBox())!
    const x = rect.x + 35,
      y = rect.y + 36
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dy = 0) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - dy }],
      })
    for (const time of [420, 999, 1000]) {
      await touch('touchStart')
      await touch('touchMove', 9)
      await page.clock.runFor(time)
      await touch('touchEnd')
      await expect(page.getByRole('tooltip')).toHaveCount(time === 1000 ? 1 : 0)
      if (time < 1000) await page.keyboard.press('Escape')
    }
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await touch('touchStart')
    await touch('touchEnd')
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await touch('touchStart')
    await touch('touchMove', 10)
    await page.clock.runFor(1050)
    await expect(page.getByRole('tooltip')).toHaveCount(0)
    await touch('touchEnd')
    await expect(page.locator('.foe .life')).toHaveText('32/32')
  })
})

test('C · 시드 3의 과학 지불 두 분기와 열 상한', async ({ page }) => {
  for (const [id, hp, enemy] of [
    ['SC04', '77/80', '23/50'],
    ['SC05', '78/80', '30/50'],
  ]) {
    await fixture(page, 'growth&scene=rush&course=SC&ids=' + id + '+SC08+BA01+BA02+BA03&seed=3')
    await page.getByTestId('card-0').dblclick()
    if (id === 'SC05') {
      await expect(page.getByTestId('free')).toHaveAccessibleName('6 피해')
      await expect(page.getByTestId('paid')).toHaveAccessibleName('체력 −2 · 11 피해 · 열 +1')
      await page.getByTestId('paid').click()
    }
    await idle(page)
    await page.locator('.card[data-id=SC08]').dblclick()
    await idle(page)
    await expect(page.locator('.player .life')).toHaveText(hp)
    await expect(page.locator('.foe .life')).toHaveText(enemy)
    await expect(page.locator('.now')).toHaveText('다음10')
  }
  await fixture(page, 'growth&scene=hand&course=SC&ids=SC05+BA01+BA02&heat=3')
  await page.getByTestId('card-0').click()
  await expect(page.getByTestId('paid')).toHaveAccessibleName('체력 −2 · 11 피해')
  await page.keyboard.press('Escape')
  await expect(page.locator('.player .life')).toHaveText('80/80')
})
