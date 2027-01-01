import { expect, test, type Locator } from '@playwright/test'
import art from '../src/data093/art093.json' with { type: 'json' }
import cards from '../src/data093/cards093.json' with { type: 'json' }

test('093 원화 76개가 확정 경로와 좌표를 사용하며 구판 50개 슬롯을 유지한다', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/tests/visual093.html?art')
  await expect(page.locator('[data-drawing]')).toHaveCount(76)
  const shown = await page.locator('[data-drawing]').evaluateAll(async (sections) =>
    Promise.all(
      sections.map(async (node) => {
        const current = node.firstElementChild!
        const url = (item: Element) =>
          new URL(
            (item instanceof HTMLImageElement
              ? item.src
              : item.querySelector('image')?.getAttribute('href'))!,
            location.href,
          ).pathname
        const picture = new Image()
        picture.src = url(current)
        await picture.decode()
        return {
          id: (node as HTMLElement).dataset.drawing,
          path: url(current),
          old: node.children[1] ? url(node.children[1]) : '',
          crop: current.querySelector('svg')?.getAttribute('viewBox') ?? '',
          cards: [...node.querySelectorAll('.page08')].map((card) => ({
            text: card.getAttribute('aria-label'),
            name: card.querySelector('.name08')?.textContent,
            cost: card.querySelector('.cost08')?.textContent,
            grade: card.getAttribute('data-grade'),
          })),
        }
      }),
    ),
  )
  for (const [i, row] of art.entries()) {
    const item = shown[i]
    expect(item.id).toBe(row.id)
    expect(item.path).toBe('/' + row.path)
    expect(item.crop).toBe(row.viewBox)
    if (row.decision === '유지' && item.old) expect(item.old).toBe(item.path)
    if (row.decision !== '유지' && item.old) expect(item.old).not.toBe(item.path)
    const card = cards.find((x) => x.id === row.id)
    if (card) {
      expect(item.cards).toHaveLength(2)
      for (const [j, view] of item.cards.entries()) {
        expect(view.name).toContain(row.name)
        expect(view.cost).toBe(String(j ? card.upgradeCost : card.cost))
        expect(view.grade).toBe(card.rarity)
        expect(view.text).not.toContain(card.id)
      }
    }
  }
  expect(errors).toEqual([])
})

for (const [width, height] of [
  [360, 800],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
] as const) {
  test.describe(width + '×' + height, () => {
    const touch = width <= 768
    test.use({ viewport: { width, height }, hasTouch: touch })
    test('체육 준비와 타격·회수 취소·역사 자연 쇠퇴와 호외', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript(
        (hero) =>
          localStorage.setItem(
            'daesongAscent.prefs.v1',
            JSON.stringify({
              hero,
              speed: innerWidth === 1366 || innerWidth === 768 ? 1 : 2,
              reduced: false,
              masterMuted: true,
              shake: true,
            }),
          ),
        touch ? 'girl' : 'boy',
      )
      const screen = async (name: string) => {
        if (process.env.CAPTURE093)
          await page.screenshot({
            path: 'docs/verification/v0.9.3/' + test.info().project.name + '-' + width + '-' + name + '.png',
          })
      }
      const open = async (view: string) => {
        await page.goto('/tests/visual093.html?' + view)
        await expect(page.locator('.hand .card')).toHaveCount(5)
        await expect(page.locator('.exam09')).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        expect(
          await page
            .locator('.hand .copy08')
            .evaluateAll((list) => list.map((e) => e.scrollHeight - e.clientHeight)),
        ).toEqual([0, 0, 0, 0, 0])
      }
      const hit = (item: Locator) => (touch ? item.tap() : item.click())
      const card = (id: string) => page.locator('.hand [data-id=' + id + ']')
      const idle = () => expect(page.locator('main.battle')).toHaveAttribute('data-busy', 'false')
      const position = async (id: string) => {
        await card(id).evaluate((el) =>
          el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }),
        )
      }
      const self = async (id: string) => {
        await position(id)
        const item = card(id)
        if (touch) {
          await item.tap()
          await item.tap()
        } else {
          // Two separate actionability checks can exceed the 300 ms mouse gesture window.
          await item.dblclick()
        }
        await idle()
        if (id !== 'PE17') await expect(card(id)).toHaveCount(0)
      }
      const one = async (id: string) => {
        await position(id)
        await hit(card(id))
        await hit(page.getByTestId('e1'))
        await idle()
        expect(errors).toEqual([])
        await expect(card(id)).toHaveCount(0)
      }
      await open('sports')
      await expect(page.locator('.exam09')).toContainText('한 타 0/12')
      await card('PE04').focus()
      await page.keyboard.press('i')
      const enlarged = page.locator('.info041 .copy08')
      await expect(enlarged).toHaveCount(2)
      expect(
        await enlarged.evaluateAll((items) =>
          items.every(
            (el) => parseFloat(getComputedStyle(el).fontSize) >= 16 && el.scrollHeight <= el.clientHeight,
          ),
        ),
      ).toBe(true)
      await page.keyboard.press('Escape')
      await page.evaluate(() => {
        const seen = new Set<string>()
        new MutationObserver(() => {
          for (const el of document.querySelectorAll('[data-motif093]')) {
            const id = el.getAttribute('data-motif093')!
            if (!seen.has(id)) {
              seen.add(id)
              document.body.dataset.marks = [...seen].join(',')
            }
          }
        }).observe(document.querySelector('main.battle')!, { childList: true, subtree: true })
      })
      await screen('sports')
      await self('PE03')
      await self('PE05')
      await one('PE04')
      await expect(page.locator('.exam09')).toContainText('한 타 29/12')
      await expect(page.locator('body')).toHaveAttribute('data-marks', /PE03,PE05,PE04/)
      await open('recovery')
      await expect(card('PE08').locator('.cost08')).toHaveText('X')
      await one('PE09')
      await self('PE17')
      const target = page.locator('[data-choice="demo0"]')
      await expect(target).toBeVisible()
      if (touch) await hit(page.locator('.choice09 footer button').filter({ hasText: '취소' }))
      else await page.keyboard.press('Escape')
      await expect(page.locator('.choice09')).toHaveCount(0)
      await self('PE17')
      await hit(target)
      await idle()
      await expect(card('PE09').locator('.cost08')).toHaveText('0')
      await open('history')
      await one('HI03')
      await self('HI06')
      const decline = page.locator('[data-resource=decline]')
      await expect(decline).toHaveAccessibleName(/쇠퇴 5 · 호외/)
      await screen('history')
      await hit(page.getByTestId('end'))
      await expect(page.locator('.turn')).toHaveText('2턴')
      await idle()
      await expect(page.locator('.exam09')).toContainText('쇠퇴 1/2')
      await expect(decline).toContainText('쇠퇴 4')
      expect(errors).toEqual([])
    })
  })
}
