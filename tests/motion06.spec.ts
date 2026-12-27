import { test, expect, type Page } from '@playwright/test'
const card = (page: Page, id: string) => page.locator('.hand .card[data-id="' + id + '"]')
const ready = (page: Page) => expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
async function open(page: Page, id: string, reduced = true) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  await page.addInitScript((reduced) => {
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ masterMuted: true, speed: 2, reduced, shake: false }),
    )
  }, reduced)
  page.on('pageerror', (err) => {
    throw err
  })
  await page.goto('/tests/motion06.html?fight=' + id)
  await expect(page.locator('.hand .card041')).toHaveCount(5)
  await page.evaluate(() => document.fonts.ready)
  await ready(page)
}
async function use(page: Page, id: string, target: string) {
  await card(page, id).first().click()
  await page.getByTestId(target).click()
  await ready(page)
}
async function end(page: Page) {
  await page.getByTestId('end').click()
  await ready(page)
}
async function shot(page: Page, name: string) {
  if (process.env.MOTION06_LOOK) await page.screenshot({ path: '.local-tools/m06-' + name + '.png' })
}
for (const width of [360, 1280])
  test('공동 시험 · 취소선과 두 접촉 · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 720 })
    await open(page, 'dual', width === 360)
    await expect(page.locator('[data-actor=e1]')).toHaveAttribute('data-kind', 'math')
    await expect(page.locator('[data-actor=e2]')).toHaveAttribute('data-kind', 'art')
    await expect(page.locator('.current-intent .now')).toHaveCount(1)
    await expect(page.locator('.current-intent .now')).toHaveText('10')
    await expect(page.locator('.exam-sheet')).toHaveCount(2)
    for (let turn = 0; turn < 2; turn++) {
      await use(page, 'BA02', 'student')
      await page.getByTestId('e2').click()
      await expect(page.getByTestId('e2')).toHaveAttribute('aria-pressed', 'true')
      await card(page, 'BA01').dblclick()
      await expect(card(page, 'BA01')).toHaveCount(0)
      await ready(page)
      await expect(page.locator('[data-crossed=true]')).toHaveCount(turn)
      await expect(page.locator('.festival-strip [data-resource=series]')).toBeVisible()
      await expect(page.locator('.festival-strip [data-pigment=ATTACK]')).toBeVisible()
      await shot(page, width + '-turn' + turn)
      await end(page)
      await expect(page.locator('[data-crossed=true]')).toHaveCount(turn + 1)
    }
    await expect(page.locator('.current-intent .now')).toHaveText(['6', '6'])
    await expect(page.locator('.current-intent[data-heavy]')).toHaveCount(0)
    await expect(page.locator('.then,.intent-action,.forecast')).toHaveCount(0)
    await shot(page, width + '-joint')
  })
test('합산 강공, 정예와 연습 시험지', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await open(page, 'dual&turn=2')
  await expect(page.locator('.current-intent[data-heavy]')).toHaveCount(2)
  await expect(page.locator('.current-intent .now')).toHaveText(['12', '12'])
  await shot(page, 'heavy')
  await open(page, 'FEST_INTRO')
  await expect(page.locator('.practice-sheets .exam-sheet')).toHaveCount(2)
  await use(page, 'BA02', 'student')
  await use(page, 'BA01', 'e1')
  await expect(page.locator('[data-sheet06=MA]')).toHaveAttribute('data-crossed', 'true')
  await expect(page.locator('[data-sheet06=AR]')).toHaveAttribute('data-crossed', 'false')
  await shot(page, 'intro')
  await end(page)
  await expect(page.locator('[data-sheet06=AR]')).toHaveAttribute('data-crossed', 'true')
  await open(page, 'FEST_ECHO&turn=1')
  await expect(page.locator('.soundwire')).toBeVisible()
  await shot(page, 'echo')
  await open(page, 'FEST_SWEEP&turn=1')
  await expect(page.locator('[data-sheets]')).toBeVisible()
  await shot(page, 'sweep')
})

test('뽑은 뒤 선택은 정신력을 한 번만 소비한다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await open(page, 'FEST_INTRO&pick')
  const math = card(page, 'MA01')
  await expect(math.locator('.price041')).toHaveText('2')
  await use(page, 'MA09', 'student')
  await expect(page.getByTestId('end')).toBeDisabled()
  await expect(math).toHaveAttribute('data-choosing', 'true')
  await shot(page, 'choice')
  await math.click()
  await ready(page)
  await expect(math.locator('.price041')).toHaveText('1')
  await expect(math).toHaveAccessibleName(/정신력 1, .*기본 비용 2/)
  await expect(page.locator('.energy strong')).toHaveText('4')
  await use(page, 'AR07', 'student')
  await expect(page.locator('.choose-color button')).toHaveCount(3)
  await shot(page, 'paint')
  await page.locator('[data-paint=BLOCK]').click()
  await ready(page)
  await expect(page.locator('.energy strong')).toHaveText('3')
  await expect(page.locator('.festival-strip [data-pigment=BLOCK]')).toBeVisible()
  await use(page, 'MA01', 'e1')
  await expect(page.locator('.energy strong')).toHaveText('2')
  await expect(page.locator('.series')).toHaveAccessibleName(/직전 2 · 절약 1/)
  await shot(page, 'sale')
})
test('교환 후보와 예약 카드 분리', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await open(page, 'FEST_INTRO&pick&swap')
  await page.getByTestId('exchange-open').click()
  await expect(card(page, 'AR07')).toHaveAttribute('data-choosing', 'false')
  await expect(page.locator('.card[data-choosing=true]')).toHaveCount(2)
  await shot(page, 'swap')
  await page.locator('.card[data-choosing=true]').first().click()
  await ready(page)
  await expect(page.getByTestId('exchange-open')).toHaveCount(0)
  await expect(page.locator('.hand .card041')).toHaveCount(5)
})
test('사탕 분열 후 세 적의 독립적인 위치', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await open(page, 'FEST_3&split')
  for (let turn = 0; turn < 2; turn++) {
    for (let play = 0; play < 2; play++) await use(page, 'BA01', 'e2')
    if (!turn) await end(page)
  }
  await expect(page.locator('.fighter.foe')).toHaveCount(3)
  const ell = await page
    .locator('.vital')
    .evaluateAll((bars) =>
      bars.every(
        (bar) =>
          bar.querySelector('.actor-name')!.getBoundingClientRect().bottom <
          bar.querySelector('.life strong')!.getBoundingClientRect().top,
      ),
    )
  expect(ell).toBeTruthy()
  await shot(page, 'split')
  const boxes = await page
    .locator('.vital')
    .evaluateAll((bars) => bars.map((el) => el.getBoundingClientRect()))
  for (let i = 1; i < boxes.length; i++) expect(boxes[i].left).toBeGreaterThan(boxes[i - 1].right)
})

test('접촉 연출 여섯 종류와 수학·미술의 강의 자세', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.addInitScript(() => {
    const seen = new Set<string>()
    const watch = new MutationObserver((changes) => {
      for (const change of changes) {
        const node = change.target as Element
        const mark = node.getAttribute('data-vfx')
        if (mark) seen.add(mark)
        if (
          ['math', 'art'].includes(node.getAttribute('data-sprite') ?? '') &&
          node.getAttribute('data-frame') === 'attack'
        )
          seen.add(node.getAttribute('data-sprite')!)
      }
      document.body.dataset.seen = Array.from(seen).join(' ')
    })
    watch.observe(document, { attributes: true, subtree: true, attributeFilter: ['data-vfx', 'data-frame'] })
  })
  const seen = async (name: string) =>
    expect(page.locator('body')).toHaveAttribute('data-seen', new RegExp(name))
  await open(page, 'MA', false)
  await page.getByTestId('speed').click()
  await page.getByTestId('speed').click()
  await use(page, 'BA02', 'student')
  await end(page)
  await seen('math')
  await seen('seal06')
  await expect(page.locator('[data-ruler]')).toHaveAttribute('data-ruler', '0')
  await use(page, 'MA01', 'e1')
  await seen('chalk06')
  await expect(page.locator('[data-ruler]')).toHaveAttribute('data-ruler', '2')
  await open(page, 'AR', false)
  await end(page)
  await seen('art')
  await seen('paint06')
  await open(page, 'FEST_INTRO')
  await use(page, 'BA01', 'e1')
  await use(page, 'BA02', 'student')
  await seen('mark06')
  await open(page, 'FEST_ECHO')
  await end(page)
  await seen('echo06')
  await open(page, 'FEST_SWEEP&turn=1')
  await end(page)
  await seen('paper06')
  await expect(page.locator('[data-effects]')).toHaveCount(0)
})
