import { expect, test, type Page } from '@playwright/test'
import { disk, setup, portable, web } from './dataTools'

const sizes = [
  [320, 568],
  [360, 640],
  [375, 667],
  [360, 740],
  [390, 844],
  [412, 915],
  [430, 932],
  [540, 720],
  [768, 1024],
  [820, 1180],
  [1024, 1366],
  [568, 320],
  [640, 360],
  [667, 375],
  [720, 360],
  [740, 360],
  [800, 360],
  [844, 390],
  [852, 393],
  [896, 414],
  [915, 412],
  [932, 430],
  [1024, 768],
  [1366, 768],
  [1920, 1080],
]
const insets = [
  [390, 844, 0, 47, 34],
  [844, 390, 47, 0, 21],
  [932, 430, 59, 0, 21],
  [375, 620, 0, 0, 20],
  [667, 294],
  [360, 570],
  [320, 510],
  [393, 655],
  [412, 740, 0, 0, 24],
  [740, 311],
]
test.use({ hasTouch: true, reducedMotion: 'reduce' })
async function fit(page: Page, size: number[], count: number) {
  const [width, height, l = 0, t = 0, b = 0] = size
  await page.setViewportSize({ width, height })
  const problems = await page.locator('.battle').evaluate(
    async (board, { l, t, b, count }) => {
      board.style.setProperty('--safe-l', l + 'px')
      board.style.setProperty('--safe-r', l + 'px')
      board.style.setProperty('--safe-t', t + 'px')
      board.style.setProperty('--safe-b', b + 'px')
      await document.fonts.ready
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const issues: string[] = []
      const rect = (el: Element) => el.getBoundingClientRect()
      function check(el: Element, label: string) {
        const r = rect(el)
        if (
          !r.width ||
          !r.height ||
          r.left < l - 1 ||
          r.right > innerWidth - l + 1 ||
          r.top < t - 1 ||
          r.bottom > innerHeight - b + 1
        )
          issues.push(label + ' bounds')
        return r
      }
      const hand = board.querySelector('.hand')!
      const cards = [...hand.querySelectorAll('button.card')]
      if (cards.length !== count) issues.push('count ' + cards.length)
      if (
        document.documentElement.scrollWidth > innerWidth ||
        document.documentElement.scrollHeight > innerHeight ||
        hand.scrollWidth > hand.clientWidth + 1
      )
        issues.push('scroll')
      const end = check(board.querySelector('.end')!, 'end')
      const lane = rect(hand)
      for (const el of board.querySelectorAll(
        '.intent,.energy,.vital,.top [data-testid=speed],.top button[aria-label="설정"],.turn,.discard-view,[data-testid=piles]',
      )) {
        const r = check(el, el.className)
        if (el.matches('button') && (r.width < 43.9 || r.height < 43.9)) issues.push(el.className + ' size')
      }
      if (end.width < 43.9 || end.height < 43.9) issues.push('end size')
      for (const [i, el] of cards.entries()) {
        const r = check(el, 'tap' + i)
        const face = check(el.querySelector('.fan-face')!, 'face' + i)
        if (r.width < 19 && count <= 10) issues.push('small ' + i)
        if (
          face.left < lane.left - 1 ||
          face.right > lane.right + 1 ||
          face.top < lane.top - 1 ||
          face.bottom > lane.bottom + 1
        )
          issues.push('clipped ' + i)
        if (face.right > end.left && face.bottom > end.top && face.top < end.bottom)
          issues.push('end overlap ' + i)
        if (
          document
            .elementFromPoint(r.x + Math.min(5, r.width / 2), r.y + r.height * 0.42)
            ?.closest('button.card') !== el
        )
          issues.push('touch ' + i)
      }
      return issues
    },
    { l, t, b, count },
  )
  expect.soft(problems, size.join('×') + ' ' + count + '장').toEqual([])
}
for (const n of [5, 8, 10]) {
  test('정규 전투 손패 ' + n + '장 · 두 끝과 안전 영역', async ({ page }, info) => {
    await page.goto('/tests/mintBoard.html?hand=' + n)
    await expect(page.locator('.hand .card')).toHaveCount(n)
    for (const size of n === 10 ? [...sizes, ...insets] : sizes) {
      await fit(page, size, n)
      const [w, h] = size
      if (process.env.MINT_BOARD_EVIDENCE && size.length === 2 && [390, 844, 1366].includes(w))
        await page.screenshot({ path: info.outputPath(n + '-' + w + 'x' + h + '.png') })
    }
    for (const size of [
      [390, 844],
      [844, 390],
    ]) {
      await fit(page, size, n)
      for (const i of [0, n - 1]) {
        const card = page.getByTestId('card-' + i)
        await card.tap()
        await expect(card).toHaveAttribute('aria-pressed', 'true')
        await expect(page.getByTestId('card-readout')).toContainText(
          await card.locator('.name08').innerText(),
        )
        await expect(page.getByTestId('card-readout')).toBeInViewport({ ratio: 1 })
        await card.tap()
        await expect(card).toHaveAttribute('aria-pressed', 'false')
      }
    }
  })
}

test('다수의 적 · 목록 실물 선택과 회전 시 조준 취소, 유물 전체 목록', async ({ page }) => {
  await page.goto('/tests/mintBoard.html?hand=10&duo')
  await expect(page.locator('.foe')).toHaveCount(2)
  for (const size of [
    [320, 510],
    [568, 320],
    [844, 390],
    [390, 844],
  ])
    await fit(page, size, 10)
  await page.getByTestId('hand-list').tap()
  await expect(page.locator('.hand-list button')).toHaveCount(10)
  await page.getByTestId('hand-pick-9').tap()
  const last = page.getByTestId('card-9')
  await expect(last).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('card-0')).toHaveAttribute('aria-pressed', 'false')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(last).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.hand .card')).toHaveCount(10)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByTestId('relic-list').tap()
  await expect(page.locator('.relic-book [data-relic]')).toHaveCount(14)
  await expect(page.locator('.relic-book [data-relic=B12]')).toContainText('잔액')
  for (const marked of ['true', 'false']) {
    await page.locator('.relic-book [data-relic=B12]').tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('.battle')).toHaveAttribute('data-busy', 'false')
    await page.getByTestId('relic-list').tap()
    await expect(page.locator('.relic-book [data-relic=B12]')).toHaveAttribute('aria-pressed', marked)
  }
  await page.getByRole('button', { name: '닫기' }).tap()
  await last.tap()
  const hp = await page.locator('.slot0 .life strong').textContent()
  await page.getByTestId('e2').tap()
  await expect(page.locator('.hand .card')).toHaveCount(9)
  await expect(page.locator('.hand [data-uid=u9]')).toHaveCount(0)
  await expect(page.locator('.hand [data-uid=u0]')).toHaveCount(1)
  await expect(page.locator('.slot0 .life strong')).toHaveText(hp!)
})

for (const [name, url] of [
  ['web', web],
  ['portable', portable],
]) {
  test(name + ' 빌드 · 정규 등반 이어하기와 회전, 양 끝 선택 취소와 손패 목록', async ({ page }) => {
    await setup(page, url)
    const before = await disk(page)
    await page.getByTestId('resume-run').click()
    await expect(page.locator('.hand .card')).toHaveCount(5)
    for (const size of [...sizes, ...insets]) await fit(page, size, 5)
    await fit(page, [390, 844], 5)
    for (const i of [0, 4]) {
      const card = page.getByTestId('card-' + i)
      await card.tap()
      await expect(card).toHaveAttribute('aria-pressed', 'true')
      await card.tap()
      await expect(card).toHaveAttribute('aria-pressed', 'false')
    }
    await page.getByTestId('hand-spread').tap()
    await page.getByTestId('hand-pick-2').tap()
    await expect(page.getByTestId('card-2')).toHaveAttribute('aria-pressed', 'true')
    await fit(page, [844, 390], 5)
    await expect(page.locator('.hand [aria-pressed="true"]')).toHaveCount(0)
    expect(await disk(page)).toEqual(before)
  })
}
