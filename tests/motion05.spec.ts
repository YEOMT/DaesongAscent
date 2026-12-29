import { test, expect, type Page } from '@playwright/test'

const keys = ['KO', 'MU', 'TAXI', 'HUSTLER'] as const
const enemies = ['korean', 'music', 'taxi', 'hustler'] as const

async function open(page: Page, fight: (typeof keys)[number], reduced = true) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  await page.addInitScript((reduced) => {
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ masterMuted: true, speed: 2, reduced, shake: false }),
    )
  }, reduced)
  await page.goto('/tests/motion05.html?fight=' + fight)
  await expect(page.locator('.hand .card041')).toHaveCount(5)
  await page.evaluate(() => document.fonts.ready)
  const actor = page.locator('[data-actor=e1]')
  await expect(actor).toHaveAttribute('data-kind', enemies[keys.indexOf(fight)])
  await expect(actor).not.toHaveAttribute('data-move')
  const icon = page.getByTestId('intent-e1')
  await expect(icon).toBeInViewport({ ratio: 0.95 })
  await expect(icon.locator('.then,.intent-action,.forecast')).toHaveCount(0)
  await expect(icon).not.toHaveAttribute('data-move')
  await expect(page.locator('[data-resource=beats]')).toHaveAttribute('data-beat', '0')
  await expect(page.locator('[data-resource=manuscript]')).toHaveCount(0)
  return icon
}
const card = (p: Page, id: string) => p.locator('.hand .card[data-id="' + id + '"]')
async function play(p: Page, id: string, where: string, number: number) {
  await card(p, id).click()
  await p.getByTestId(where).click()
  await expect(p.locator('[data-resource=beats]')).toHaveAttribute('data-beat', String(number))
  await expect(p.locator('.battle')).toHaveAttribute('data-busy', 'false')
}
async function capture(page: Page, name: string) {
  if (process.env.MOTION05_LOOK) await page.screenshot({ path: '.local-tools/05-' + name + '.png' })
}
for (const [i, fight] of keys.entries())
  test('05 · ' + fight + ' · 확정된 현재 의도와 손패 박자', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: i % 2 ? 360 : 1280, height: i % 2 ? 800 : 720 })
    const icon = await open(page, fight)
    const label = await icon.getAttribute('aria-label')
    const amount = ['7', '6×3', '12', '7×3'][i]
    await expect(icon).toHaveText(amount)
    expect(label).toContain(['7 피해', '6 피해씩 3회', '12 피해', '7 피해씩 3회'][i])
    // In the music fixture, ensemble is the active attack, not a future move.
    expect(label).not.toMatch(/다음|예상|체력/)
    if (fight === 'MU') expect(label).toBe('공격, 합주, 6 피해씩 3회')
    else expect(label).not.toContain('합주')
    if (i < 2)
      await expect(page.locator('[data-actor=e1] [data-crop] image')).toHaveAttribute(
        'href',
        fight === 'MU' ? /rework7\/music\.png/ : /teachers05\.png/,
      )
    if (i === 3) await expect(page.locator('[data-cushion] text')).toHaveText(['7', '7', '7'])
    await icon.hover()
    const tip = page.getByRole('tooltip')
    await expect(tip.locator('.intent-action')).toHaveText(label!.split(', ')[1])
    await expect(tip.locator('.intent-effect')).toHaveText(amount + ' 피해')
    await expect(tip).not.toContainText(/다음|예상|체력/)
    if (fight === 'MU') await expect(tip.locator('.intent-heading')).toHaveText(/^공격\s*합주$/)
    else await expect(tip).not.toContainText('합주')
    await capture(page, fight + '-start')
    await card(page, 'BA01').click()
    await page.getByTestId('e1').hover()
    await expect(icon).toHaveAttribute('aria-label', label!)
    await expect(page.locator('[data-resource=beats]')).toHaveAttribute('data-beat', '0')
    await page.keyboard.press('Escape')
    await play(page, 'BA01', 'e1', 1)
    const draft = page.locator('[data-resource=manuscript]')
    await expect(draft).toBeInViewport({ ratio: 0.96 })
    await expect(draft).toHaveAccessibleName(/원고 · 공격/)
    if (i === 0) await expect(page.locator('[data-resource=record]')).toBeVisible()
    if (i === 3) await expect(page.locator('[data-cushion] text')).toHaveText(['7', '7'])
    await play(page, 'MU02', 'student', 2)
    await expect(draft).toHaveAccessibleName(/원고 · 방어 7/)
    const beats = page.locator('[data-resource=beats]')
    await expect(beats).toHaveAccessibleName(/쉼표/)
    await expect(beats).toBeInViewport({ ratio: 1 })
    await capture(page, fight + '-two')
    await play(page, 'BA02', 'student', 3)
    await expect(beats).not.toHaveAccessibleName(/쉼표/)
    if (i === 1) {
      await expect(icon).toHaveText('6×2')
      await expect(icon).not.toHaveAttribute('data-heavy')
    }
    if (i === 2) {
      await expect(icon).toHaveText('16')
      await expect(page.locator('[data-fare] text')).toHaveText('16')
    }
    await page.getByTestId('end').click()
    await expect(beats).toHaveAttribute('data-beat', '0')
    await expect(draft).toHaveCount(0)
    await expect(page.locator('[data-actor=e1] [data-sprite]')).toHaveAttribute('data-frame', 'idle')
    expect(errors).toEqual([])
  })
test('05 · 음악의 대기 원화는 지휘봉과 스카프가 한 장이고 국어 교정펜은 모션 설정을 따른다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 667, height: 375 })
  await open(page, 'MU', false)
  const sprite = page.locator('[data-sprite=music]')
  const art = sprite.locator('[data-art]')
  await expect(sprite.locator('.teacher-baton,.scarf,[clip-path]')).toHaveCount(0)
  await expect(art.locator('[data-crop]')).toHaveAttribute('viewBox', '178 134 285 490')
  await expect(art.locator('image')).toHaveCount(1)
  await expect(art).toHaveCSS('clip-path', 'none')
  await expect(page.locator('[data-heavy] .now')).toBeVisible()
  await capture(page, 'baton')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(art).toHaveCSS('animation-name', 'none')
  await expect(sprite.locator('.teacher-baton,.scarf,[clip-path]')).toHaveCount(0)
  await open(page, 'KO', false)
  const pen = page.locator('[data-actor=e1] .teacher-pen')
  await expect(pen).toHaveCSS('animation-name', 'raised-pen')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(pen).toHaveCSS('animation-name', 'none')
})
