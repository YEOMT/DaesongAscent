import { visitors as visitorCatalog } from '../src/content/visitors'
import type { BattleRecord } from '../src/persistence'
import { readFileSync } from 'node:fs'
import type { ActorID, Pose } from '../src/ui/mintCassette/integration/mint'
import { test, expect, type Locator, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
const evidence = process.env.EVIDENCE_DIR || 'docs/verification'
const out = evidence + '/v0.2-b/motion'
const record = process.env.MOTION_EVIDENCE === '1'

for (const speed of [1, 2])
  test('B06 · 체력의 경계에서 핵분열로 오른쪽 적을 공격한다 · ' + speed + '배', async ({ page }, info) => {
    await page.setViewportSize({ width: 1366, height: 768 })
    if (speed === 1)
      await page.addInitScript(() =>
        localStorage.setItem('daesongAscent.prefs.v1', JSON.stringify({ speed: 1 })),
      )
    await page.goto('/?classic')
    const press = (id: string) => page.getByTestId(id).click()
    await press('experiments')
    await press('THRESHOLD')
    await page.evaluate(() => document.fonts.ready)
    await page.clock.install({ time: new Date('2026-12-26T01:00:00Z') })
    await page.clock.pauseAt(new Date('2026-12-26T01:00:01Z'))
    await press('card-0')
    await press('e2')
    await page.clock.runFor(224 / speed)
    const effects = page.locator('svg[data-effects]')
    await expect(effects.locator('[data-effect="cost"][data-source="student"]')).toHaveText('−5')
    await expect(effects.locator('[data-icon="cost"]').first()).toBeVisible()
    await expect(
      effects.locator('[data-effect="damage"][data-target="e2"][data-source="student"][data-hit="1"]'),
    ).toHaveText('−24')
    await expect(effects.locator('[data-contact="e1"]')).toHaveCount(0)
    await expect(effects.locator('[data-contact="e2"]').first()).toBeVisible()
    if (record) await mkdir(out, { recursive: true })
    await page.screenshot({
      path: record ? out + (speed === 1 ? '/battle.png' : '/battle-2x.png') : info.outputPath('battle.png'),
    })
    await page.clock.runFor(500 / speed)
    await expect(page.getByTestId('e2')).toBeHidden()
    await expect(page.getByTestId('e1')).toBeVisible()
  })

const sprites = JSON.parse(readFileSync('src/ui/mintCassette/mint/actors.json', 'utf8'))
async function expectFrame(svg: Locator, id: ActorID, pose: Pose) {
  const sprite = svg.locator('[data-body] > [data-sprite]')
  const { src, dst } = sprites[id].frames[pose],
    size = sprites[id].size
  await expect(sprite).toHaveAttribute('data-sprite', id)
  await expect(sprite).toHaveAttribute('data-frame', pose)
  const crop = sprite.locator('[data-crop]')
  await expect(crop).toHaveAttribute('viewBox', src.join(' '))
  expect(
    await crop.evaluate((node) =>
      ['x', 'y', 'width', 'height'].map((attr) => Number(node.getAttribute(attr))),
    ),
  ).toEqual(dst)
  const image = crop.locator('image')
  await expect(image).toBeVisible()
  expect(
    await image.evaluate(async (node) => {
      const img = new Image()
      img.src = node.getAttribute('href')!
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    }),
  ).toEqual(size)
  await expect(svg.locator('[data-sprite][transform], [data-shadow][transform]')).toHaveCount(2)
}

test('민트 카세트 · 여학생의 여섯 자세와 도구 및 명중', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  await page.goto('/tests/motion.html?sheet=pencil&hero=girl')
  await expect(page.locator('main[data-ready]')).toBeVisible()
  const panel = (i: number) => page.locator('section').nth(i)
  const hero = (i: number) => panel(i).locator('[data-actor=student]')
  for (const [i, pose] of (['windup', 'attack', 'follow', 'guard', 'idle'] as const).entries())
    await expectFrame(hero(i + 1), 'girl', pose)
  await expect(panel(2).locator('[data-contact=e1]')).toHaveCount(1)
  await expect(panel(2).locator('[data-preset=ink]').first()).toBeVisible()
  await expect(hero(6).locator('[data-prop=case]')).toBeVisible()
  for (const i of [7, 8]) await expect(hero(i).locator('[data-prop=book]')).toBeVisible()
  await expectFrame(hero(9), 'girl', 'hurt')
  await expect(hero(10)).toHaveAttribute('data-pose', 'death')
  await page.locator('main').screenshot({ path: info.outputPath('pencil.png') })
})

const visitors = Object.keys(visitorCatalog)
for (const actor of [
  'student',
  'textbook',
  'scooter',
  'speaker',
  'teacher',
  'science',
  'technology',
  'pe',
  'music',
  'korean',
  ...visitors,
]) {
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
      await expectFrame(
        current,
        actor === 'student' ? 'boy' : (actor as ActorID),
        pose === 'attack'
          ? 'attack'
          : pose === 'death' && ['music', 'korean'].includes(actor)
            ? 'idle'
            : 'hurt',
      )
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
        .locator(`svg[data-actor="${node}"] :is([data-sprite],[data-shadow])`)
        .evaluateAll((els) => els.map((el) => el.getAttribute('transform')))
    expect(await parts(1)).not.toEqual(await parts(2))
    expect(await parts(2)).not.toEqual(await parts(3))
    expect(await parts(5)).not.toEqual(await parts(6))
    expect(await parts(9)).not.toEqual(await parts(11))
    const folder = visitors.includes(actor) ? evidence + '/visitors/motion' : out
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
  // The 0.7.3 heavy hit holds for 56 ms, then the attacker recovers.
  expect((await probe(2, 190 + 56)).parts).toEqual(impact.parts)
  expect((await probe(2, 255)).parts).not.toEqual(impact.parts)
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
  await expect(page.locator('.artwork img[data-card-art]')).toHaveCount(4)
  expect(
    await page.locator('.artwork img').evaluateAll(async (els: HTMLImageElement[]) => {
      await Promise.all(els.map((node) => node.decode()))
      return els.map((node) => node.naturalWidth)
    }),
  ).toEqual([150, 150, 150, 150])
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

test('M01 · 여덟 캐릭터 동작 1× 실시간 재생', async ({ browser, baseURL }, info) => {
  if (record) await mkdir(out, { recursive: true })
  const viewport = { width: 1280, height: 1024 }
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
  expect(await page.locator('main').evaluate((m) => m.scrollHeight)).toBeLessThanOrEqual(viewport.height)
  await page.evaluate(() => (window as unknown as { roll(): Promise<void> }).roll())
  await expect(page.locator('svg[data-effects]')).toHaveCount(0)
  await expect(
    page.locator(
      '[data-sprite][transform], [data-shadow][transform], [data-playing], [data-sprite]:not([data-frame=idle])',
    ),
  ).toHaveCount(0)
  await context.close()
  if (record) await page.video()!.saveAs(out + '/motion.webm')
  expect(errors).toEqual([])
})

for (const sheet of ['basics', 'vitals', 'links', 'exams', 'answers', 'stand', 'cards', 'glints']) {
  test('V04 · ' + sheet, async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({
      width: sheet === 'basics' || sheet === 'cards' || sheet === 'glints' ? 1366 : 1136,
      height: 1100,
    })
    await page.goto('/tests/motion.html?sheet=' + sheet)
    await expect(page.locator('main[data-ready]')).toBeVisible()
    if (record) await mkdir(out, { recursive: true })
    const save = (name: string) =>
      page
        .locator('main')
        .screenshot({ path: record ? out + '/' + name + '.png' : info.outputPath(name + '.png') })
    if (sheet === 'cards' || sheet === 'glints') {
      const cards = page.locator('.artwork img[data-card-art]')
      const subjects = page.locator('.artwork svg[data-subject-art]')
      await expect(cards).toHaveCount(35)
      await expect(subjects).toHaveCount(4)
      const unique = await cards.evaluateAll(async (els: HTMLImageElement[]) => {
        await Promise.all(els.map((node) => node.decode()))
        return new Set(
          els
            .filter((node) => node.naturalWidth === 150 && node.naturalHeight === 100 && node.clientWidth)
            .map((node) => node.currentSrc),
        ).size
      })
      expect(unique).toBe(35)
      expect(await subjects.evaluateAll((els) => new Set(els.map((el) => el.innerHTML)).size)).toBe(4)
      await expect(page.locator('.artwork img[data-card-art="SC08"]')).toHaveAttribute(
        'data-mint-art',
        'legacy-SC08',
      )
      await expect(page.locator('.artwork img[data-level="1"]')).toHaveCount(sheet === 'glints' ? 35 : 0)
      await expect(page.locator('[data-glint]')).toHaveCount(0)
    }
    if (sheet === 'basics') {
      const stages = page.locator('section')
      for (const [index, tool] of ['case', 'pen', 'book', 'bag'].entries()) {
        const student = stages.nth(index * 4 + 1).locator('[data-actor=student]')
        await expect(student).toHaveAttribute('data-tool', tool)
        if (tool === 'pen') {
          await expectFrame(student, 'boy', 'attack')
          await expect(student.locator('[data-prop]:not([display=none])')).toHaveCount(0)
          await expect(student.locator('[data-art][clip-path]')).toHaveCount(0)
        } else if (tool === 'bag' || tool === 'book') {
          await expectFrame(student, 'boy', 'guard')
          await expect(student.locator('[data-art][clip-path]')).toHaveCount(0)
          await expect(student.locator('[data-prop]:not([display=none])')).toHaveCount(
            tool === 'book' ? 1 : 0,
          )
          if (tool === 'book') await expect(student.locator('[data-prop=book]')).toBeVisible()
        } else {
          await expect(student.locator('[data-prop="' + tool + '"]')).toBeVisible()
          await expect(student.locator('[data-prop]:not([display=none])')).toHaveCount(1)
          await expect(student.locator('[data-art][clip-path]')).toHaveCount(1)
        }
      }
      await save('basics')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.reload()
      await expect(page.locator('main[data-ready]')).toBeVisible()
      await save('basics390')
    } else await save(sheet)
    if (sheet === 'exams') {
      await page.goto('/tests/motion.html?sheet=boards')
      await expect(page.locator('[data-bell]')).toHaveCount(2)
      await expect(page.locator('[data-landing]')).toHaveCount(3)
      await expect(page.locator('[data-landing="6"]')).toHaveCount(1)
      await save('boards')
      await page.goBack()
      await expect(page.locator('main[data-ready]')).toBeVisible()
    }
    if (sheet === 'exams')
      expect(await page.locator('footer').allTextContents()).toEqual(
        ['16', '32', '14', '22', '14', '25', '6', '18'].map((n) =>
          expect.stringContaining('/  ' + n + '  ·  3턴'),
        ),
      )
    if (sheet === 'stand') {
      const stand = (index: number) => page.locator('section').nth(index).locator('[data-kind=stand]')
      await expectFrame(stand(0), 'stand', 'attack')
      await expect(stand(1).locator('[data-sprite]')).toHaveAttribute('data-frame', 'idle')
      await expectFrame(stand(3), 'stand', 'hurt')
    }
    if (sheet === 'links') {
      await expect(page.locator('section').nth(1)).toHaveAttribute('data-hp', '80')
      await expect(page.locator('section').nth(3)).toHaveAttribute('data-hp', '69')
      await expect(
        page.locator('section').nth(5).locator('[data-cause=launcher][data-effect=damage]'),
      ).toHaveText('−18')
    }
    expect(errors).toEqual([])
  })
}

test('V01 · V02 · V03 · 판정과 한 번만 소비되는 접점', async ({ page }) => {
  await page.goto('/tests/motion.html?sheet=probe')
  await expect(page.locator('main[data-ready]')).toBeVisible()
  const rows = await page.evaluate(() => {
    type Probe = {
      contactProbe(): {
        results: {
          previous: { hp: number; block: number; count: number }
          hp: number
          block: number
          count: number
          firstCount: number
          pose: string
          expression: string
          shield: string
          flash: boolean
          shake: string
        }[]
        heard: { key: string; id: string; breakGuard: boolean }[]
        expected: unknown[]
        events: string[]
      }[]
    }
    return (window as unknown as Probe).contactProbe()
  })
  for (const r of rows) {
    expect(r.heard).toEqual(r.expected)
    expect(new Set(r.heard.map((c) => c.id)).size).toBe(r.heard.length)
    for (const tick of r.results) {
      expect(tick.previous.count).toBeLessThan(tick.firstCount)
      expect(tick.firstCount).toBe(tick.count)
    }
  }
  for (const [i, [block, before, hp, pose, sound]] of (
    [
      [1, 8, 80, 'brace', 'guard.full'],
      [0, 7, 80, 'brace', 'guard.full'],
      [0, 5, 78, 'hit', 'guard.partial'],
      [0, 0, 73, 'hit', 'hit.hp'],
      [8, 8, 80, 'dodge', 'evade'],
    ] as const
  ).entries()) {
    const r = rows[i]
    expect(r.results[0].previous).toMatchObject({ block: before, hp: 80 })
    expect(r.results[0]).toMatchObject({ block, hp, pose })
    if (i === 3) {
      // The 7-point book shot now sends one decaying camera impulse.
      const offset = parseFloat(r.results[0].shake)
      expect(offset).toBeLessThan(0)
      expect(offset).toBeGreaterThanOrEqual(-1.35)
    } else expect(r.results[0].shake).toBe('')
    expect(r.heard.at(-1)?.key).toBe(sound)
    if (i === 2) expect(r.heard.at(-1)?.breakGuard).toBe(true)
    if (i < 2)
      expect(r.results[0]).toMatchObject({ expression: 'brace', flash: false, shield: i ? 'spent' : 'full' })
    if (i === 3) expect(r.results[0].expression).toBe('hurtFace')
  }
  expect(rows[5].results.map((t) => [t.block, t.hp])).toEqual([
    [2, 80],
    [0, 76],
  ])
  expect(rows[6].results.map((t) => [t.block, t.hp])).toEqual([
    [6, 80],
    [0, 80],
  ])
  for (const i of [7, 9]) {
    expect(rows[i].events).toContain('LINK_CANCELLED')
    expect(rows[i].heard.some((c) => c.key === 'launch.speaker')).toBe(false)
  }
  expect(rows[8].heard.some((c) => c.key === 'launch.speaker')).toBe(true)
  expect(rows[9].heard.filter((c) => c.key === 'ko')).toHaveLength(1)
  for (const i of [10, 11]) expect(rows[i].heard.some((c) => c.key === 'launch.device')).toBe(true)
  expect(rows[12].heard.map((c) => c.key)).toEqual(['launch.case', 'hit.hp', 'status.opening'])
  expect(rows[13].heard.map((c) => c.key)).toEqual(['launch.pen', 'hit.hp'])
  expect(rows[14].heard.map((c) => c.key)).toEqual(['guard.gain'])
  expect(rows[15].heard.map((c) => c.key)).toEqual(['launch.book', 'guard.full'])
})

test('V05 · 정예 30회 연속 재생과 잔류 노드', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/tests/motion.html?sheet=perf')
  await expect(page.locator('main[data-ready]')).toBeVisible()
  const profile = await page.evaluate(() =>
    (
      window as unknown as {
        profile(): Promise<{ initial: number; final: number; residue: number; runs: number; frames: number }>
      }
    ).profile(),
  )
  expect(profile).toMatchObject({ initial: 0, final: 0, residue: 0, runs: 30 })
  expect(profile.frames).toBeGreaterThan(0)
  if (record) {
    await mkdir(out, { recursive: true })
    await writeFile(out + '/performance.json', JSON.stringify(profile, null, 2) + '\n')
  }
})

for (const [width, height, speed] of [
  [390, 844, 1],
  [844, 390, 1],
  [390, 844, 2],
  [844, 390, 2],
] as const) {
  test('V05 · 무음 ' + width + ' × ' + height + ' / ' + speed + '×', async ({ browser, baseURL }, info) => {
    test.skip(!record, '영상은 MOTION_EVIDENCE=1일 때 생성')
    await mkdir(out, { recursive: true })
    const viewport = { width, height }
    const context = await browser.newContext({
      baseURL,
      viewport,
      isMobile: true,
      hasTouch: true,
      recordVideo: { dir: info.outputPath('mobile'), size: viewport },
    })
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/tests/motion.html?sheet=phone')
    await expect(page.locator('main[data-ready]')).toBeVisible()
    await page.evaluate(
      (speed) => (window as unknown as { motionFilm(s: number): Promise<void> }).motionFilm(speed),
      speed,
    )
    await expect(page.locator('[data-effects]')).toHaveCount(0)
    await context.close()
    await page.video()!.saveAs(out + '/phone-' + width + '-' + speed + 'x.webm')
    expect(errors).toEqual([])
  })
}

const outC = evidence + '/v0.2-c/motion'
for (const actor of ['candy', 'piece', 'chalk', 'paper']) {
  test('C02 · ' + actor + ' · 발동, 접촉, 피격, 퇴장', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 1440, height: 800 })
    await page.goto('/tests/motion.html?sheet=' + actor)
    await expect(page.locator('main[data-ready]')).toBeVisible({ timeout: 6000 })
    const panels = page.locator('section')
    const id = actor === 'piece' ? 'e2' : 'e1'
    const sprite = (i: number) => panels.nth(i).locator(`[data-actor="${id}"]`)
    await expect(sprite(2)).toHaveAttribute('data-pose', 'attack')
    await expect(sprite(6)).toHaveAttribute('data-pose', 'hit')
    await expect(sprite(10)).toHaveAttribute('data-pose', 'death')
    for (const i of [2, 6, 10]) await expectFrame(sprite(i), actor as ActorID, i === 2 ? 'attack' : 'hurt')
    await expect(
      panels.nth(2).locator(`[data-material="${actor}"][data-contact="student"]`).first(),
    ).toBeVisible()
    if (actor === 'candy' || actor === 'paper') {
      for (const i of actor === 'paper' ? [1, 2] : [2]) {
        const gap = await panels.nth(i).evaluate(
          (stage, { shot, release }) => {
            function anchor(who: string, key: string) {
              const selector = `[data-actor="${who}"] [data-anchor="${key}"]`
              const node = stage.querySelector<SVGCircleElement>(selector)!
              return new DOMPoint(node.cx.baseVal.value, node.cy.baseVal.value).matrixTransform(
                node.getScreenCTM()!,
              )
            }
            const emit = anchor('e1', 'emit')
            const target = release ? emit : anchor('student', 'hurt')
            const nib = stage.querySelector<SVGGraphicsElement>('[data-flight="redLine"][data-travel="shot"]')
            const tip = shot ? new DOMPoint().matrixTransform(nib!.getScreenCTM()!) : emit
            return Math.hypot(tip.x - target.x, tip.y - target.y)
          },
          { shot: actor === 'paper', release: i === 1 },
        )
        expect(gap).toBeLessThan(0.1)
      }
    }
    if (actor === 'candy')
      for (const part of ['e2', 'e3'])
        await expect(panels.nth(10).locator(`[data-split="${part}"]`).first()).toBeVisible()
    if (actor === 'chalk') await expect(panels.nth(10).locator('[data-exit=dust]').first()).toBeVisible()
    if (record) {
      await mkdir(outC, { recursive: true })
      await page.screenshot({ path: outC + '/' + actor + '.png' })
    }
    expect(errors).toEqual([])
  })
}

const saved = (page: Page): Promise<BattleRecord> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('daesongAscent.lab.v1')!))
async function still(page: Page, name: string) {
  if (!record) return
  await mkdir(outC, { recursive: true })
  await page.screenshot({ path: outC + '/' + name + '.png' })
}
type Prefs = { speed: 0 | 1 | 2; reduced: boolean; masterMuted: boolean }
const soundOn: Prefs = { speed: 1, reduced: false, masterMuted: false }
type Cue = { cue: string; id: string; at: number; frame: number }
type Session = Window & { heard: Cue[]; finishFX: () => Promise<string> }
function setupFX({ prefs, recording }: { prefs: Prefs; recording: boolean }) {
  localStorage.setItem(
    'daesongAscent.prefs.v1',
    JSON.stringify({ ...prefs, shake: true, musicEnabled: false }),
  )
  const heard: Cue[] = []
  window.addEventListener('daesong-cue', (e) => heard.push((e as CustomEvent).detail))
  Object.assign(window, { heard })
  if (!recording) return
  // Record only this test tab's final bus. No microphone, desktop or music.
  const connect = AudioNode.prototype.connect
  let recorder: MediaRecorder | undefined
  const data: Blob[] = []
  AudioNode.prototype.connect = function (this: AudioNode, destination: AudioNode, ...args: number[]) {
    if (destination === this.context.destination && !recorder) {
      const bus = (this.context as AudioContext).createMediaStreamDestination()
      Reflect.apply(connect, this, [bus])
      recorder = new MediaRecorder(bus.stream, { mimeType: 'audio/webm;codecs=opus' })
      recorder.ondataavailable = (e) => data.push(e.data)
      recorder.start()
    }
    return Reflect.apply(connect, this, [destination, ...args])
  } as typeof connect
  Object.assign(window, {
    async finishFX() {
      const capture = recorder
      if (!capture) throw Error('전투 효과음 미연결')
      await new Promise<void>((done) => {
        capture.onstop = () => done()
        capture.stop()
      })
      const bytes = new Uint8Array(await new Blob(data).arrayBuffer())
      let result = ''
      for (let i = 0; i < bytes.length; i += 4096) result += String.fromCharCode(...bytes.slice(i, i + 4096))
      return btoa(result)
    },
  })
}
async function classroom(page: Page, enemy: 'M02' | 'M07' | 'GRADING', prefs: Prefs, recording = false) {
  await page.addInitScript(setupFX, { prefs, recording })
  await page.goto(enemy === 'M02' ? '/?deck=SC&enemy=M02&seed=1' : '/?deck=EN&enemy=' + enemy + '&seed=0')
  await page.getByTestId('start').click()
  await expect(page.getByTestId('end')).toBeEnabled()
  await page.evaluate(() => document.fonts.ready)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.text().includes('연출 중단')) errors.push(e.text())
  })
  if (!recording) {
    await page.clock.install({ time: new Date('2026-12-26T12:00:00Z') })
    await page.clock.pauseAt(new Date('2026-12-26T12:00:02Z'))
  }
  const wait = async (ms = 800) => {
    if (recording) await expect(page.locator('.battle')).toHaveAttribute('data-busy', 'false')
    else await page.clock.runFor(ms)
    expect(errors).toEqual([])
  }
  const play = async (id: string, target: string) => {
    await page
      .locator('.card[data-id="' + id + '"]')
      .first()
      .click()
    await page.getByTestId(target).click()
  }
  const end = () => page.getByTestId('end').click()
  const heard = () => page.evaluate(() => (window as unknown as Session).heard)
  return { wait, play, end, heard }
}

test('C02 · 초과 1부터 입장한 두 조각이 한 단계 쉬고 각각 접촉한다', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  const { wait, play, end, heard } = await classroom(page, 'M02', soundOn)
  await play('SC01', 'e1')
  await wait(432)
  for (const [id, hp] of [
    ['e2', '4'],
    ['e3', '5'],
  ]) {
    await expect(page.locator(`[data-split="${id}"][data-hp="${hp}"]`).first()).toBeVisible()
  }
  await still(page, 'split')
  await wait()
  await expect(page.locator('.battle [data-kind="piece"]')).toHaveCount(2)
  await expect(page.getByTestId('e1')).toHaveCount(0)
  const snapshot = (await saved(page)).state
  expect(snapshot.enemies.map((e) => [e.hp, e.intent])).toEqual([
    [4, null],
    [5, null],
  ])
  await still(page, 'waiting')
  await end()
  await wait()
  expect((await saved(page)).state.student.hp).toBe(snapshot.student.hp)
  await end()
  await wait(128)
  for (const id of ['e2', 'e3']) {
    const loss = page.locator(`[data-source="${id}"][data-target="student"][data-effect="damage"]`)
    await expect(loss).toHaveText('−3')
    await wait(240)
  }
  expect((await saved(page)).state.student.hp).toBe(snapshot.student.hp - 6)
  const cues = (await heard()).map((c) => c.cue)
  expect(cues.filter((x) => x === 'split.pop')).toHaveLength(1)
  expect(cues.filter((x) => x === 'launch.fizz')).toHaveLength(2)
})

test('C02 · 다른 사본을 두고 표시된 실물만 압수하고 반환한다', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  const { wait, end, heard } = await classroom(page, 'M07', soundOn)
  const uid = await page.locator('.card[data-red-line=true]').getAttribute('data-uid')
  expect(uid).toBeTruthy()
  for (const mode of ['claim', 'release']) {
    await end()
    await wait(96)
    await expect(page.locator(`[data-transfer="${uid}"][data-direction="${mode}"]`).first()).toBeVisible()
    await still(page, mode)
    await wait()
    expect((await saved(page)).state.confiscated).toEqual(mode === 'claim' ? [uid] : [])
    await expect(page.locator('[data-confiscated]')).toHaveCount(mode === 'claim' ? 1 : 0)
  }
  const clips = (await heard()).filter((c) => c.cue.startsWith('clip.'))
  expect(clips.map((c) => c.cue)).toEqual(['clip.close', 'clip.open'])
})

// Compare with the actual viewport scale. Reading getCTM does not rewrite the
// live transform list, and Chromium SVGMatrix has no isIdentity property.
function gradingPose(page: Page) {
  return page.locator('.battle .stage svg[data-actor]').evaluateAll((actors) =>
    actors.map((actor) => {
      const sprite = actor.querySelector<SVGGElement>('[data-sprite]')!
      const matrix = (node: SVGGElement) => {
        const { a, b, c, d, e, f } = node.getCTM()!
        return [a, b, c, d, e, f]
      }
      return {
        id: actor.dataset.actor,
        frame: sprite.dataset.frame,
        body: matrix(sprite),
        shadow: matrix(actor.querySelector<SVGGElement>('[data-shadow]')!),
        shake: actor.style.translate,
      }
    }),
  )
}

for (const prefs of [
  soundOn,
  { speed: 2, reduced: true, masterMuted: true },
  { speed: 0, reduced: false, masterMuted: true },
] as const) {
  test(
    'C02 · 채점 오류 셋째 사선 · ' +
      prefs.speed +
      '× ' +
      (prefs.reduced ? '모션 감소' : '') +
      (prefs.masterMuted ? ' 무음' : ''),
    prefs.reduced && prefs.speed === 2 ? { tag: '@smoke' } : {},
    async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      const { wait, end, heard, play } = await classroom(page, 'GRADING', prefs)
      await play('BA03', 'e2')
      await wait()
      await play('BA02', 'student')
      await wait()
      await expect(page.locator('[data-dust-slot]')).toHaveAttribute('data-alert', 'true')
      const rest = prefs.reduced ? await gradingPose(page) : undefined
      if (rest)
        expect(rest).toMatchObject([
          { id: 'student', frame: 'idle' },
          { id: 'e1', frame: 'idle' },
          { id: 'e2', frame: 'idle' },
        ])
      await play('BA01', 'e1')
      if (prefs.speed) {
        await wait(64)
        await expect(page.locator('[data-dust=cancel]').first()).toBeVisible()
        if (rest)
          expect(await gradingPose(page)).toEqual([
            { ...rest[0], frame: 'attack' },
            { ...rest[1], frame: 'hurt' },
            rest[2],
          ])
      }
      await wait()
      if (rest) expect(await gradingPose(page)).toEqual(rest)
      await expect(page.locator('.powder-meter')).toHaveAttribute('data-dust', 'cancelled')
      const s = (await saved(page)).state
      expect(s.enemies.map((e) => e.hp)).toEqual([20, 20])
      await still(page, 'grading-' + prefs.speed)
      await end()
      await wait()
      const record = await saved(page)
      expect(record.commands).toHaveLength(4)
      expect(record.state.hand).toHaveLength(5)
      expect(record.state.student.hp).toBe(80)
      await expect(page.locator('[data-effects]')).toHaveCount(0)
      const cues = await heard()
      if (prefs.masterMuted) expect(cues).toEqual([])
      else expect(cues.filter((c) => c.cue === 'guard.full')).toHaveLength(2)
    },
  )
}

for (const enemy of ['M02', 'M07', 'GRADING'] as const) {
  test('C02 · 전투실 실제 입력 녹화 · ' + enemy, async ({ browser, baseURL }, info) => {
    test.skip(!record, '검수 녹화는 MOTION_EVIDENCE=1에서만 생성')
    test.setTimeout(90000)
    await mkdir(outC, { recursive: true })
    const viewport = enemy === 'GRADING' ? { width: 390, height: 844 } : { width: 1024, height: 768 }
    const context = await browser.newContext({
      baseURL,
      viewport,
      locale: 'ko-KR',
      hasTouch: enemy === 'GRADING',
      isMobile: enemy === 'GRADING',
      recordVideo: { dir: info.outputPath('video'), size: viewport },
    })
    const page = await context.newPage()
    try {
      const { play, wait, end, heard } = await classroom(page, enemy, soundOn, true)
      const rest = async () => {
        await wait()
        await page.waitForTimeout(550)
      }
      await rest()
      if (enemy === 'M02') {
        await play('SC01', 'e1')
        await rest()
      }
      if (enemy === 'GRADING') {
        for (const [id, target] of [
          ['BA03', 'e2'],
          ['BA02', 'student'],
          ['BA01', 'e1'],
        ]) {
          await play(id, target)
          await rest()
        }
      }
      await end()
      await rest()
      if (enemy !== 'GRADING') {
        await end()
        await rest()
      }
      const cues = await heard()
      const { commands, state } = await saved(page)
      expect(commands).toHaveLength(enemy === 'M02' ? 3 : enemy === 'M07' ? 2 : 4)
      const keys = cues.map((c) => c.cue)
      if (enemy === 'M02') {
        expect(keys.filter((k) => k === 'split.pop')).toHaveLength(1)
        expect(keys.filter((k) => k === 'launch.fizz')).toHaveLength(2)
      } else if (enemy === 'M07') {
        expect(keys.filter((k) => k.startsWith('clip.'))).toEqual(['clip.close', 'clip.open'])
      } else expect(keys.filter((k) => k === 'guard.full')).toHaveLength(2)
      const fx = await page.evaluate(() => (window as unknown as Session).finishFX())
      const report = {
        config: state.config,
        commands,
        studentHP: state.student.hp,
        handCount: state.hand.length,
        enemies: state.enemies.map((e) => ({ id: e.instanceId, hp: e.hp })),
        cues,
      }
      await writeFile(outC + '/' + enemy + '.json', JSON.stringify(report, null, 2) + '\n')
      await writeFile(outC + '/' + enemy + '-sfx.webm', Buffer.from(fx, 'base64'))
    } finally {
      await context.close()
      await page.video()!.saveAs(outC + '/' + enemy + '.webm')
    }
  })
}
