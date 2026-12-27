import { expect, test } from '@playwright/test'
import { visitorSlots, visitors, moveNames, type VisitorEncounter } from '../src/content/visitors'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('daesongAscent.tutorial.v1', 'skipped')
    localStorage.setItem('daesongAscent.prefs.v1', JSON.stringify({ speed: 0, reduced: false, shake: false }))
  })
})

test('열 가지 전투실 편성과 행동 예고를 직접 선택할 수 있다', { tag: '@smoke' }, async ({ page }) => {
  test.setTimeout(150_000)
  const errors: string[] = []
  let overwrite = false
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  for (const key of Object.keys(visitorSlots) as VisitorEncounter[]) {
    const [id] = visitorSlots[key]
    const { name, loop } = visitors[id]
    await page.locator('#enemy').selectOption(key)
    await expect(page.locator('[data-actor="preview-' + id + '"]')).toBeAttached()
    await page.getByTestId('start').click()
    if (overwrite) await page.getByTestId('overwrite').click()
    overwrite = true
    // Test the displayed plate independently of the game's room selector.
    const place = ['SENIOR', 'TAXI', 'HUSTLER'].includes(key)
      ? 'alley'
      : ['CLEAT', 'SIGN'].includes(key)
        ? 'field'
        : 'indoor'
    const room = page.locator('.battle .mint-room')
    await expect(room).toHaveAttribute('data-place', place)
    const plate = room.locator('image.mint-plate')
    await expect(plate).toBeInViewport()
    const image = await plate.evaluate(async (el: SVGImageElement) => {
      const img = new Image()
      img.src = el.href.baseVal
      await img.decode()
      return { path: new URL(img.src).pathname, size: [img.naturalWidth, img.naturalHeight] }
    })
    expect(image.path, key).toBe(`/src/ui/mintCassette/mint/rooms/${place}/01-morning.png`)
    expect(image.size, key).toEqual([2001, 786])
    await expect(page.getByTestId('e1')).toHaveAccessibleName(new RegExp(name))
    const icon = page.getByTestId('intent-e1')
    const tip = page.getByRole('tooltip')
    // The start button can overlap a hand card in WebKit. Begin the intent
    // check over a neutral part of the scene, with no card hovered.
    await page.mouse.move(1, 1)
    await expect(tip).toHaveCount(0)
    await icon.hover()
    await expect(tip.locator('.intent-action')).toHaveText(moveNames[loop[0]])
    if (id === 'tornBook') await expect(tip.locator('.intent-effect')).toHaveText('5×3 피해')
    await expect(tip.locator('.intent-type')).toBeVisible()
    await expect(tip.locator('.intent-effect')).toBeVisible()
    await expect(tip.locator('.next-intent')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(tip).toHaveCount(0)
    await page.getByTestId('end').click()
    await expect(icon).toHaveAccessibleName(new RegExp(moveNames[loop[1]]))
    await page.getByTestId('home').click()
  }
  expect(errors).toEqual([])
})

test('도둑맞은 만화책의 책갈피가 가리키는 실물 카드를 사용한다', async ({ page }) => {
  await page.goto('/?deck=EN&enemy=COMIC&seed=1')
  await page.getByTestId('start').click()
  const marked = page.locator('[data-bookmark=true]')
  await expect(marked).toHaveCount(1)
  await expect(marked).toHaveAttribute('data-id', 'BA01')
  await expect(page.getByTestId('intent-e1')).toHaveText('16')
  await page.getByTestId('e1').focus()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('tooltip')).toContainText('책갈피')
  await page.keyboard.press('Escape')
  await marked.dblclick()
  await expect(marked).toHaveCount(0)
  await expect(page.locator('.hand .card')).toHaveCount(5)
  await expect(page.getByTestId('intent-e1')).toHaveText('6')
})

test.describe('작은 화면', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } })
  test('방과 후 코스를 이어하고, 적에게 카드를 쓰지 않고 예고만 여닫는다', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('new-run').tap()
    await page.getByTestId('advanced-seed').click()
    await page.locator('#run-seed').fill('0')
    await page.getByTestId('create-run').tap()
    await page.getByTestId('enroll-after').tap()
    await page.getByTestId('course-EN').tap()
    await expect(page.locator('[data-testid^="starter-"]')).toHaveCount(3)
    await page.getByTestId('starter-EN05').tap()
    await expect(page.locator('.hand .card[data-id=EN05]')).toHaveCount(1)
    const icon = page.getByTestId('intent-e1')
    await expect(icon).toHaveAccessibleName(/벌청소용 빗자루/)
    await page.reload()
    await page.getByTestId('resume-run').tap()
    await expect(icon).toHaveAccessibleName(/벌청소용 빗자루/)
    for (const size of [
      { width: 360, height: 740 },
      { width: 667, height: 375 },
      { width: 720, height: 560 },
    ]) {
      await page.setViewportSize(size)
      await icon.tap()
      const tip = page.getByRole('tooltip')
      await expect(tip).toBeVisible()
      await expect(tip).toBeInViewport({ ratio: 1 })
      await expect(icon).toBeInViewport({ ratio: 1 })
      await icon.tap()
      await expect(tip).toHaveCount(0)
    }
    await expect(page.locator('.hand .card')).toHaveCount(5)
  })
})

test('C 전투실 · 신규 4편성, 빨간 줄을 남기면 한 턴 압수되고 다음 정리에 반환된다', async ({ page }) => {
  test.setTimeout(120000)
  for (const key of ['M02', 'M05', 'M07', 'GRADING']) {
    await page.goto('/?deck=EN&enemy=' + key + '&seed=5')
    await expect(page.locator('#enemy')).toHaveValue(key)
    await page.getByTestId('start').click()
    if (key !== 'M02') await page.getByTestId('overwrite').click()
    await expect(page.locator('.foe .intent')).toHaveCount(key === 'GRADING' ? 2 : 1)
    if (key === 'GRADING') {
      const id = await page.locator('[data-red-line=true]').getAttribute('data-uid')
      await page.getByTestId('end').click()
      const held = page.locator('[data-confiscated]')
      await expect(held).toHaveAttribute('data-confiscated', id!)
      await expect(page.locator('.card')).toHaveCount(5)
      await expect(page.locator('.hand [data-uid="' + id + '"]')).toHaveCount(0)
      await page.reload()
      await page.getByTestId('resume').click()
      await expect(held).toHaveAttribute('data-confiscated', id!)
      await page.getByTestId('end').click()
      await expect(held).toHaveCount(0)
    }
  }
})
