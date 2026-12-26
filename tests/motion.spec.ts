import { visitors as visitorCatalog } from '../src/content/visitors'
import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const out = 'docs/verification/v0.2-a/motion'
const record = process.env.MOTION_EVIDENCE === '1'

test('B06 · 체력의 경계에서 핵분열로 오른쪽 적을 공격한다', async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
  const press = (id: string) => page.getByTestId(id).click()
  await press('experiments')
  await press('THRESHOLD')
  await page.evaluate(() => document.fonts.ready)
  await page.clock.install({ time: new Date('2026-12-26T01:00:00Z') })
  await page.clock.pauseAt(new Date('2026-12-26T01:00:01Z'))
  await press('card-0')
  await press('e2')
  await page.clock.runFor(224)
  const effects = page.locator('svg[data-effects]')
  await expect(effects.locator('[data-effect="cost"][data-source="student"]')).toHaveText('−5')
  await expect(effects.locator('[data-icon="cost"]').first()).toBeVisible()
  await expect(
    effects.locator('[data-effect="damage"][data-target="e2"][data-source="student"][data-hit="1"]'),
  ).toHaveText('−24')
  await expect(effects.locator('[data-contact="e1"]')).toHaveCount(0)
  await expect(effects.locator('[data-contact="e2"]').first()).toBeVisible()
  if (record) await mkdir(out, { recursive: true })
  await page.screenshot({ path: record ? out + '/battle.png' : info.outputPath('battle.png') })
  await page.clock.runFor(500)
  await expect(page.getByTestId('e2')).toBeHidden()
  await expect(page.getByTestId('e1')).toBeVisible()
})

const visitors = Object.keys(visitorCatalog)
for (const actor of ['student', 'textbook', 'scooter', 'speaker', 'teacher', ...visitors]) {
  test('B06 · ' + actor + ' 공격, 피격, 퇴장', async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 1440, height: 800 })
    await page.goto('/tests/motion.html?sheet=' + actor)
    await expect(page.locator('main[data-ready]')).toBeVisible()
    const node = actor === 'student' ? 'student' : 'e1'
    const stages = page.locator('section')
    for (const [index, pose] of [
      [2, 'attack'],
      [6, 'hit'],
      [11, 'death'],
    ] as const) {
      const current = stages.nth(index).locator(`svg[data-actor="${node}"]`)
      await expect(current).toHaveAttribute('data-pose', pose)
      expect(await current.locator('[data-part][transform]').count()).toBeGreaterThanOrEqual(2)
    }
    const target = node === 'student' ? 'e1' : 'student'
    await expect(stages.nth(2).locator(`[data-contact="${target}"]`).first()).toBeVisible()
    if (visitors.includes(actor)) {
      const impact = stages.nth(2)
      await expect(impact.locator(`[data-material="${actor}"][data-contact="student"]`).first()).toBeVisible()
      for (const marker of ['emit', 'hurt', 'guard'])
        await expect(impact.locator(`[data-actor="e1"] [data-anchor="${marker}"]`)).toHaveCount(1)
      if (actor === 'taxi') {
        const distance = await impact.evaluate((stage) => {
          const at = (key: string) => {
            const node = stage.querySelector<SVGCircleElement>(key)!
            return new DOMPoint(node.cx.baseVal.value, node.cy.baseVal.value).matrixTransform(
              node.getScreenCTM()!,
            )
          }
          const a = at('[data-actor="e1"] [data-anchor="emit"]'),
            b = at('[data-actor="student"] [data-anchor="guard"]')
          return Math.hypot(b.x - a.x, b.y - a.y)
        })
        expect(distance).toBeLessThan(0.1)
      }
    }
    const parts = (index: number) =>
      stages
        .nth(index)
        .locator(`svg[data-actor="${node}"] [data-part]`)
        .evaluateAll((els) => els.map((el) => el.getAttribute('transform')))
    expect(await parts(1)).not.toEqual(await parts(2))
    expect(await parts(2)).not.toEqual(await parts(3))
    expect(await parts(5)).not.toEqual(await parts(6))
    expect(await parts(9)).not.toEqual(await parts(11))
    const folder = visitors.includes(actor) ? 'docs/verification/visitors/motion' : out
    if (record) await mkdir(folder, { recursive: true })
    const path = record ? folder + '/' + actor + '.png' : info.outputPath(actor + '.png')
    await page.locator('main').screenshot({ path })
    expect(errors).toEqual([])
  })
}
for (const sheet of ['materials', 'contacts']) {
  test('B06 · ' + sheet, async ({ page }, info) => {
    await page.setViewportSize({ width: 1152, height: 1200 })
    await page.goto('/tests/motion.html?sheet=' + sheet)
    await expect(page.locator('main[data-ready]')).toBeVisible()
    const panel = (action: string) => page.locator(`[data-action="${action}"]`).first()
    if (sheet === 'materials') {
      for (const id of ['EN03', 'TE02', 'SC01', 'PE03']) {
        const svg = panel(id).locator('svg[data-effects]')
        await expect(svg.locator(`[data-material="${id.slice(0, 2)}"]`).first()).toBeVisible()
      }
      await expect(panel('SC01').locator('[data-effect=cost]')).toHaveText('−5')
      await expect(panel('PE03').locator('[data-effect=damage]')).toHaveText('−32')
    } else {
      await expect(panel('block').locator('[data-effect=blocked]')).toHaveText('7')
      await expect(panel('block').locator('[data-icon=shield]').first()).toBeVisible()
      await expect(panel('block').locator('[data-effect=damage]')).toHaveCount(0)
      await expect(panel('evade').locator('[data-icon=dodge]').first()).toBeVisible()
      await expect(panel('evade').locator('[data-actor=student]')).toHaveAttribute('data-pose', 'dodge')
      await expect(panel('evade').locator('[data-contact]')).toHaveCount(0)
      await expect(panel('multi').locator('[data-effect=damage]')).toHaveText(['−4', '−4'])
      await expect(panel('multi').locator('[data-hit="2"]')).toHaveAttribute('data-target', 'e1')
      expect((await page.locator('svg[data-effects] text').allTextContents()).join('')).not.toMatch(/[가-힣]/)
      for (const id of ['e1', 'e2'])
        await expect(panel('all').locator(`[data-contact="${id}"]`).first()).toBeVisible()
    }
    if (record) await mkdir(out, { recursive: true })
    await page
      .locator('main')
      .screenshot({ path: record ? out + '/' + sheet + '.png' : info.outputPath(sheet + '.png') })
  })
}

test('B06 · 접점 시각, 강타 정지, 연타 순서와 화면 회전·반전', async ({ page }) => {
  await page.goto('/tests/motion.html?sheet=coordinates')
  await expect(page.locator('main[data-ready]')).toBeVisible()
  const probe = (index: number, time: number, mirror = false, reduced = false) =>
    page.evaluate(
      (args) =>
        (
          window as unknown as {
            checkPose: (...values: [number, number, boolean, boolean]) => {
              hp: number[]
              errors: (number | null)[]
              parts: string[]
              count: number
            }
          }
        ).checkPose(...args),
      [index, time, mirror, reduced] as const,
    )
  expect((await probe(0, 104)).errors).toEqual([null, null])
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    for (const mirror of [false, true]) {
      const frame = await probe(0, 105, mirror)
      expect(frame.errors).toHaveLength(2)
      for (const error of frame.errors) expect(error).toBeLessThan(0.1)
    }
  }
  expect((await probe(1, 194)).hp.at(-1)).toBe(28)
  expect((await probe(1, 195)).hp.at(-1)).toBe(24)
  expect((await probe(2, 189)).errors).toEqual([null])
  const impact = await probe(2, 190)
  expect(impact.hp.at(-1)).toBe(7)
  expect((await probe(2, 255)).parts).toEqual(impact.parts)
  expect((await probe(2, 255, false, true)).count).toBe(1)
  for (const [index, before, after] of [
    [3, 87, 79],
    [4, 96, 86],
    [5, 96, 93],
  ]) {
    expect((await probe(index, 344)).hp.at(-1)).toBe(before)
    expect((await probe(index, 345)).hp.at(-1)).toBe(after)
  }
})

test('M01 · 반격과 예약은 방패, 기록 반환은 교사의 노트에서 시작한다', async ({ page }, info) => {
  await page.setViewportSize({ width: 1136, height: 1240 })
  await page.goto('/tests/motion.html?sheet=reactions')
  await expect(page.locator('main[data-ready]')).toBeVisible()
  const scene = (i: number) => page.locator('section').nth(i)
  await expect(scene(0).locator('[data-effect=gained]')).toHaveText('+8')
  await expect(scene(1)).toHaveAttribute('data-note', '8')
  await expect(scene(1)).toHaveAttribute('data-hp', '80')
  await expect(scene(2).locator('[data-cause=counter][data-origin=shield]').first()).toBeVisible()
  await expect(scene(3).locator('[data-cause=reserve][data-effect=damage]')).toHaveText('−3')
  await expect(scene(4).locator('[data-cause=return][data-origin=note][data-effect=note]')).toHaveText('8')
  await expect(scene(5).locator('[data-cause=return][data-target=e1]')).toHaveText('−8')
  await expect(scene(6).locator('[data-effect=blocked]')).toHaveText('5')
  await expect(scene(6).locator('[data-effect=damage]')).toHaveText('−3')
  await expect(scene(7).locator('[data-effect=blocked][data-hit="2"]')).toHaveText('4')
  await expect(scene(7)).toHaveAttribute('data-enemy', '22')
  if (record) await mkdir(out, { recursive: true })
  await page
    .locator('main')
    .screenshot({ path: record ? out + '/reactions.png' : info.outputPath('reactions.png') })
  await page.goto('/tests/motion.html?sheet=english')
  await expect(page.locator('.artwork svg')).toHaveCount(4)
  await page
    .locator('main')
    .screenshot({ path: record ? out + '/english.png' : info.outputPath('english.png') })
})

test('M01 · 반격·예약·기록 반환을 모든 연출 속도로 재생해도 같은 상태를 한 번만 확정한다', async ({
  page,
}) => {
  await page.goto('/tests/motion.html?sheet=coordinates')
  await expect(page.locator('main[data-ready]')).toBeVisible()
  const outcomes = await page.evaluate(async () => {
    type Replay = {
      replayReaction(
        index: number,
        speed: 0 | 1 | 2,
        reduced: boolean,
        skip: boolean,
      ): Promise<{ expected: boolean; completions: number; layers: number }>
    }
    const { replayReaction } = window as unknown as Replay
    const results = []
    for (const speed of [0, 1, 2] as const) {
      const group = await Promise.all([3, 4, 5].map((index) => replayReaction(index, speed, false, false)))
      results.push(...group)
    }
    results.push(...(await Promise.all([3, 4, 5].map((index) => replayReaction(index, 1, true, false)))))
    results.push(...(await Promise.all([3, 4, 5].map((index) => replayReaction(index, 1, false, true)))))
    return results
  })
  for (const result of outcomes) expect(result).toEqual({ expected: true, completions: 1, layers: 0 })
})

test('M01 · 다섯 캐릭터 동작 1× 실시간 재생', async ({ browser, baseURL }, info) => {
  if (record) await mkdir(out, { recursive: true })
  const viewport = { width: 1280, height: 720 }
  const context = await browser.newContext({
    baseURL,
    viewport,
    ...(record ? { recordVideo: { dir: info.outputPath('recordings'), size: viewport } } : {}),
  })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'warning' || msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto('/tests/motion.html?sheet=film')
  await expect(page.locator('main[data-ready]')).toBeVisible()
  await page.evaluate(() => (window as unknown as { roll(): Promise<void> }).roll())
  await expect(page.locator('svg[data-effects]')).toHaveCount(0)
  await expect(page.locator('[data-part][transform]')).toHaveCount(0)
  await context.close()
  if (record) await page.video()!.saveAs(out + '/motion.webm')
  expect(errors).toEqual([])
})
