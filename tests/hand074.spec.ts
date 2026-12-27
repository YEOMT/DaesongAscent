import { test, expect, type Page } from '@playwright/test'

const card = (page: Page, id: string) => page.locator('.hand .card[data-id="' + id + '"]')
const open = async (page: Page, scene: string) => {
  await page.goto('/tests/motion07.html?hand074=' + scene)
  await expect(page.locator('.hand .card').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}
const idle = (page: Page) => expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
const marks = (page: Page) =>
  page.evaluate(() =>
    performance
      .getEntriesByType('mark')
      .map((m) => m.name)
      .filter((n) => n.startsWith('hand/')),
  )
async function capture(page: Page, name: string) {
  if (process.env.HAND074) {
    await page.mouse.move(4, 4)
    await page.evaluate(() =>
      Promise.all(
        Array.from(document.querySelectorAll('.hand img'), (e) => (e as HTMLImageElement).decode()),
      ),
    )
    await page.screenshot({ path: '.local-tools/074-' + name + '.png' })
  }
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    if (!localStorage.getItem('daesongAscent.prefs.v1'))
      localStorage.setItem(
        'daesongAscent.prefs.v1',
        JSON.stringify({ speed: 1, masterMuted: true, reduced: false, shake: false }),
      )
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const ms = typeof options === 'object' ? options.duration : options
      const uid = this.closest<HTMLElement>('.hand [data-uid]')?.dataset.uid
      if (uid && this.matches('.ill,[data-value074],.price041,.slide074,.card041'))
        performance.mark('hand/' + uid + '/' + ms)
      if (this.matches('body > [data-leave074]'))
        performance.mark('hand/' + this.getAttribute('data-leave074') + '/' + ms)
      return animate.call(this, frames, options)
    }
  })
})

test('0.7.4 · 승인 손패와 가로형, 6장과 9장, 작은 화면과 융합', async ({ page }) => {
  await open(page, 'approved')
  const lane = page.locator('.hand')
  await expect(lane.locator('.cname')).toHaveText([
    '펜 찌르기',
    '교과서 방어+',
    '냉각 코일',
    '불꽃 실험',
    '뚜껑 발사',
  ])
  await expect(lane.locator('.mainline')).toHaveText([
    '7 피해',
    '방어 11',
    '방어 7',
    '전체 4 피해',
    '20 피해',
  ])
  await expect(lane.locator('.grade')).toHaveText(['일반', '일반', '고급', '희귀', '전설'])
  await expect(lane.locator('.role:visible,.sub041:visible,[data-dense]')).toHaveCount(0)
  for (const [width, height] of [
    [1366, 768],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(page.getByTestId('end')).toBeInViewport({ ratio: 0.99 })
    await expect(card(page, 'SC12')).toBeInViewport({ ratio: 0.99 })
    const boxes = await lane.locator('.frame').evaluateAll((frames) =>
      frames.map((frame) => {
        const r = frame.getBoundingClientRect()
        const art = frame.querySelector('.ill')!.getBoundingClientRect()
        return [
          r.height / r.width,
          art.height / r.height,
          frame.querySelector('.grade')!.getBoundingClientRect().width,
        ]
      }),
    )
    expect(boxes).toHaveLength(5)
    for (const [ratio, art, grade] of boxes) {
      expect(ratio).toBeCloseTo(width === 844 ? 1 : 1.4, 2)
      expect(art).toBeCloseTo(width === 844 ? 55 / 112 : 131 / 252, 2)
      expect(grade > 0).toBe(width !== 844)
    }
    await capture(page, width === 844 ? 'compact' : 'approved')
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await open(page, 'six')
  await expect(page.getByTestId('card-5')).toBeInViewport({ ratio: 0.99 })
  await open(page, 'nine')
  await expect(lane.locator('.card')).toHaveCount(9)
  await expect(lane.locator('[data-mint074=dual] .grade svg')).toBeVisible()
  for (const [width, height] of [
    [1366, 768],
    [844, 390],
    [360, 740],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    await page.getByTestId('card-0').focus()
    await expect(page.getByTestId('card-0')).toBeInViewport({ ratio: 0.99 })
    await page.getByTestId('card-8').focus()
    await expect(page.getByTestId('card-8')).toBeInViewport({ ratio: 0.99 })
    await expect(page.getByTestId('end')).toBeInViewport({ ratio: 0.98 })
    const long = card(page, 'AR06')
    await long.focus()
    await expect(long).toBeInViewport({ ratio: 0.99 })
    await expect(long.locator('.cname')).toHaveText('한 장 더 찍어도 돼요?+')
    expect(
      await lane.locator('.sheet041').evaluateAll((sheets) =>
        sheets.every((s) => {
          const rect = (q: string) => s.querySelector(q)!.getBoundingClientRect()
          return (
            rect('.ill').bottom <= rect('.cname').top + 1 &&
            rect('.cname').bottom <= rect('.mainline').top + 1 &&
            rect('.mainline').right <= s.getBoundingClientRect().right &&
            rect('.result041').bottom <= s.getBoundingClientRect().bottom + 1
          )
        }),
      ),
    ).toBe(true)
    if (width === 320) {
      await page.keyboard.press('i')
      await expect(page.getByRole('dialog')).toContainText('한 장 더 찍어도 돼요?+')
      await page.keyboard.press('Escape')
      await expect(long).toBeFocused()
      await expect(card(page, 'EN03').locator('[data-locked074] .price041')).toHaveText('1')
    }
  }
})

test('0.7.4 · 교과서 방어 후 합동 조건, 덧칠과 본문 해석만 한 번씩 반응', async ({ page }) => {
  await open(page, 'chain')
  const english = card(page, 'EN03')
  await expect(english.locator('.mainline')).toHaveText('방어 전부 → 피해')
  await expect(english).toHaveAccessibleName(/방어 1 이상 필요/)
  await capture(page, 'before')
  await english.focus()
  await expect(page.getByRole('tooltip')).toContainText('전부 써서')
  await page.keyboard.press('Escape')
  await card(page, 'BA02').dblclick()
  await expect(english.locator('.mainline')).toHaveText('8 피해')
  await idle(page)
  await expect(english.locator('.minor')).toHaveText('방어 8 소모')
  await expect(card(page, 'MA02').locator('.mainline')).toHaveText('방어 10')
  await expect(card(page, 'MA02').locator('.minor')).toHaveText('6 피해')
  await expect(card(page, 'AR03').locator('.mainline')).toHaveText('방어 13')
  const played = await marks(page)
  for (const ms of [140, 180])
    expect(played.filter((n) => n.endsWith('/' + ms)).sort()).toEqual(
      ['u1', 'u2', 'u3'].map((id) => 'hand/' + id + '/' + ms),
    )
  expect(played).toContain('hand/discard/75')
  expect(played).toContain('hand/discard/130')
  expect(played).toContain('hand/u4/135')
  await expect(page.locator('body > [data-leave074]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await capture(page, 'after')
})

test('0.7.4 · 냉각 코일로 열 소모, 뚜껑 발사의 감소와 새 실물 드로우', async ({ page }) => {
  await open(page, 'approved')
  const cap = card(page, 'SC12')
  await expect(cap.locator('.mainline')).toHaveText('20 피해')
  await card(page, 'SC17').dblclick()
  await expect(cap.locator('.mainline')).toHaveText('15 피해')
  await idle(page)
  await expect(cap.locator('.minor')).toContainText('열 1 전부 소모')
  const played = await marks(page)
  expect(played.filter((m) => m.endsWith('/125'))).toHaveLength(1)
  expect(played.filter((m) => /\/(140|180)$/.test(m))).toEqual([])
})

test('0.7.4 · 골라 버리는 캔 미리보기, 취소 후 확정', async ({ page }) => {
  await open(page, 'discard')
  const scrap = card(page, 'TE11'),
    can = card(page, 'TE14')
  await scrap.click()
  await can.hover()
  await expect(can.locator('.mainline')).toHaveText('전체 5 피해')
  await page.keyboard.press('Escape')
  await expect(can.locator('.mainline')).toHaveText('7 피해')
  expect(await marks(page)).toEqual([])
  await scrap.click()
  await can.click()
  await expect(can).toHaveCount(0)
  await idle(page)
  await expect(scrap).toHaveCount(0)
  await expect(page.locator('.hand .card')).toHaveCount(4)
  const played = await marks(page)
  expect(played.filter((m) => m === 'hand/discard/75')).toHaveLength(1)
  expect(played.filter((m) => m === 'hand/discard/130')).toHaveLength(2)
})

test('0.7.4 · 두 배속 소멸, 모션 감소와 여자 학생의 손패', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 2, masterMuted: true, reduced: false, shake: false, hero: 'girl' }),
    )
  })
  await page.setViewportSize({ width: 844, height: 390 })
  await open(page, 'nine')
  await expect(card(page, 'BA01').locator('.cname')).toHaveText('연필 내려긋기')
  await capture(page, 'girl')
  const burn = card(page, 'SC16')
  await burn.focus()
  await page.keyboard.press('Escape')
  await burn.dblclick()
  await expect(burn).toHaveCount(0)
  await idle(page)
  expect((await marks(page)).filter((m) => m.includes('/exhaust/'))).toEqual([
    'hand/exhaust/37.5',
    'hand/exhaust/75',
  ])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'chain')
  await card(page, 'BA02').dblclick()
  await expect(card(page, 'AR03').locator('.mainline')).toHaveText('방어 13')
  await idle(page)
  expect(await marks(page)).toEqual([])
})
