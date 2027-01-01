import { expect, test, type Locator } from '@playwright/test'
import art from '../src/data092/art092.json' with { type: 'json' }
import cards from '../src/data092/cards092.json' with { type: 'json' }

test('092 원화 53개가 확정 경로와 좌표를 사용하며 구판 40개 슬롯을 유지한다', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/tests/visual092.html?art')
  await expect(page.locator('[data-drawing]')).toHaveCount(53)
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
    test('열·단열·피격과 확대, 교역권·두 실물 연결, 투표와 취소', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript(
        (hero) =>
          localStorage.setItem(
            'daesongAscent.prefs.v1',
            JSON.stringify({ hero, speed: 2, reduced: false, masterMuted: true, shake: false }),
          ),
        touch ? 'girl' : 'boy',
      )
      const screen = async (name: string) => {
        if (process.env.CAPTURE092)
          await page.screenshot({ path: '.local-tools/v092-' + width + '-' + name + '.png' })
      }
      const open = async (view: string) => {
        await page.goto('/tests/visual092.html?' + view)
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
      await open('science')
      await expect(page.locator('.heat092')).toHaveAccessibleName(/열 4.5 · 과열로 체력 −2 · 단열 1회/)
      await expect(page.locator('.cells092 i[data-filled]')).toHaveCount(4)
      expect(await page.locator('.course-meters').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
      await expect(page.locator('.exam09')).toContainText('발열')
      await screen('science')
      await card('SC09').focus()
      await page.keyboard.press('i')
      await expect(page.locator('.info041')).toContainText('과열')
      const enlarged = page.locator('.info041 .copy08')
      await expect(enlarged).toHaveCount(2)
      expect(
        await enlarged.evaluateAll((items) =>
          items.every(
            (el) => parseFloat(getComputedStyle(el).fontSize) >= 16 && el.scrollHeight <= el.clientHeight,
          ),
        ),
      ).toBe(true)
      await screen('detail')
      await page.keyboard.press('Escape')
      await expect(page.locator('.info041')).toHaveCount(0)
      await hit(page.getByTestId('end'))
      await expect(page.locator('.turn')).toHaveText('2턴')
      await idle()
      await expect(page.locator('.fighter.player [data-hp-heart]')).toContainText('68/80')
      await expect(page.locator('.heat092')).toHaveAccessibleName(/열 3.5 · 과열로 체력 −3/)
      await open('society')
      const chip = page.locator('[data-resource="trade"]')
      const exam = (await page.locator('.exam09').boundingBox())!
      const hand = (await page.locator('.hand .card').first().boundingBox())!
      expect((await chip.boundingBox())!.y).toBeGreaterThanOrEqual(exam.y + exam.height)
      await hit(chip)
      await expect(page.locator('[data-choice="market"]')).toBeVisible()
      await screen('market')
      await page.keyboard.press('Escape')
      await expect(page.locator('.choice09')).toHaveCount(0)
      await expect(chip).toHaveAccessibleName(/교역권 3장/)
      await idle()
      await expect(chip).toBeFocused()
      await hit(card('SO02'))
      await hit(card('SO02'))
      await idle()
      await expect(page.locator('.routes092>i')).toBeVisible()
      await screen('route')
      await hit(card('SO03'))
      await hit(card('SO03'))
      await expect(page.locator('[data-choice=block]')).toBeVisible()
      await hit(page.locator('[data-choice=block]'))
      await expect(page.locator('[data-choice=block]')).toBeVisible()
      await hit(page.locator('[data-choice=block]'))
      await idle()
      await expect(page.locator('.vote092')).toHaveAccessibleName(/공격 2표, 방어 2표 · 방어 승리/)
      const vote = (await page.locator('.vote092').boundingBox())!
      expect(vote.y).toBeGreaterThanOrEqual(exam.y + exam.height)
      expect(vote.y + vote.height).toBeLessThanOrEqual(hand.y)
      expect((await page.locator('.hand .card').first().boundingBox())!.y).toBe(hand.y)
      await screen('ballot')
      expect(errors).toEqual([])
    })
  })
}
