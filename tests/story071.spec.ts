import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import type { Run071 } from '../src/run'
import { install, read, type Save } from './device-checkpoint'

function milkSave() {
  const save: Save = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        "import {drawer} from './tests/story071.ts'; process.stdout.write(JSON.stringify(drawer()))",
      ],
      { encoding: 'utf8' },
    ),
  )
  return save
}

test(
  '서랍 속 우유 · 사건의 키보드 선택과 터치, 새로고침 후 지급 한 번',
  { tag: '@smoke' },
  async ({ page }, testInfo) => {
    const save = milkSave()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/?classic')
    await page.getByTestId('gallery').click()
    await page.getByTestId('story-gallery').click()
    await expect(page.getByLabel('미발견 유물')).toHaveCount(6)
    await expect(page.getByTestId('collection').locator('[data-relic-art]')).toHaveCount(0)
    await page.getByTestId('gallery-search').fill('움직이는 우유')
    await expect(page.getByTestId('collection')).toContainText('검색 결과 0개')
    await install(page, save)
    const scene = page.locator('.event05')
    const drawer = scene.getByRole('button', { name: '서랍에 넣기' })
    const drink = scene.getByRole('button', { name: '빨대 꽂기' })
    await expect(scene.locator('.line071')).toHaveText(
      '급식 당번이 내 책상에 흰 우유를 놓고 갔다. 곧 수업 종이 울린다.',
    )
    await expect(drink).toHaveText('빨대 꽂기')
    await expect(drawer).toHaveText('서랍에 넣기')
    await expect(scene.locator('.caption072')).toHaveCount(2)
    await expect(drink.locator('.caption072')).toBeVisible()
    await expect(drawer.locator('.caption072')).toBeVisible()
    await expect(scene.getByRole('button')).toHaveCount(3)
    expect(await scene.ariaSnapshot()).not.toMatch(/이름표|방어|R49|똑|체력|확률|%/)
    await drink.focus()
    await page.keyboard.press('Tab')
    await expect(drawer).toBeFocused()
    for (const [width, height] of [
      [1240, 760],
      [360, 680],
      [844, 390],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height })
      for (const button of [drink, drawer, scene.getByRole('button', { name: '지나가기' })]) {
        await expect(button).toBeInViewport({ ratio: 1 })
        const box = await button.boundingBox()
        expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44)
      }
      if (process.env.STORY_SCREEN)
        await page.screenshot({ path: testInfo.outputPath('milk-' + width + '.png') })
    }
    await page.setViewportSize({ width: 360, height: 680 })
    await drawer.focus()
    await page.keyboard.down('Enter')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    await expect(page.locator('.receipt05')).toContainText('서랍 안에서 똑, 똑.')
    await expect(page.getByTestId('leave')).toHaveAccessibleName('계속')
    await expect(page.getByTestId('leave')).toContainText('계속')
    await expect(page.locator('.receipt05 [data-change071=block]')).toHaveText('다음 전투 첫 턴 · 방어 +5')
    if (process.env.STORY_SCREEN) await page.screenshot({ path: testInfo.outputPath('drawer-receipt.png') })
    const first = await read<Run071>(page)
    expect(first.run.rev).toBe(save.active.rev + 1)
    expect(first.run.thread?.next).toBe('E82')
    expect(first.run.pendingEffects.block).toBe(5)
    await page.reload()
    await page.getByTestId('resume-run').click()
    await expect(page.locator('.receipt05')).toBeVisible()
    await expect(scene).toHaveCount(0)
    await page.getByTestId('leave').tap()
    await expect(page.locator('[data-phase=MAP]')).toBeVisible()
    expect((await read<Run071>(page)).run.eventHistory.filter((x) => x.id === 'E81')).toHaveLength(1)
    expect(errors).toEqual([])
  },
)
test('0.7.2 E3 · 사건 저장 오류 후 재시도로 실제 회복량을 한 번만 지급', async ({ page }) => {
  const save = milkSave()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.getByTestId('gallery')).toBeVisible()
  const drink = page.getByRole('button', { name: '빨대 꽂기' })
  // A failed commit leaves the previous checkpoint intact. Replaying the saved
  // choice once must not duplicate the grant, even after a second tap.
  await install(page, save)
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'activeRun') {
        IDBObjectStore.prototype.put = put
        throw new DOMException('quota', 'QuotaExceededError')
      }
      return put.apply(this, args)
    }
  })
  await drink.dblclick()
  await expect(page.getByTestId('retry-save')).toBeVisible()
  expect((await read<Run071>(page)).run.rev).toBe(save.active.rev)
  await page.getByTestId('retry-save').click()
  await expect(page.locator('.receipt05')).toContainText('체력 +7')
  const retried = (await read<Run071>(page)).run
  expect(retried.rev).toBe(save.active.rev + 1)
  expect(retried.eventHistory.filter((x) => x.id === 'E81')).toHaveLength(1)
  expect(errors).toEqual([])
})
test.use({ hasTouch: true })

test('08 · 사건 유물은 발견 기록이 있는 구판에서만 이관하고 검색으로 공개한다', async ({ page }) => {
  const openEvents = async () => {
    await page.getByTestId('gallery').click()
    await page.getByTestId('research-relics').click()
    await page.getByRole('button', { name: '사건', exact: true }).click()
  }
  const entries = page.getByTestId('research-list')
  await page.goto('/')
  await openEvents()
  await expect(entries.getByLabel('미발견')).toHaveCount(6)
  await expect(entries.locator('[data-relic-art]')).toHaveCount(0)
  expect(await entries.innerHTML()).not.toMatch(/R49|움직이는 우유/)
  await page.getByTestId('research-search').fill('움직이는 우유')
  await expect(entries.getByRole('button')).toHaveCount(0)

  // In 0.7.1 an event relic is added to gallerySeen by the acquisition transaction.
  const save = milkSave()
  save.profile.gallerySeen = ['R49']
  await install(page, save)
  await page.goto('/')
  await openEvents()
  await expect(entries.getByLabel('미발견')).toHaveCount(5)
  await page.getByTestId('research-search').fill('움직이는 우유')
  await expect(entries.getByRole('button')).toHaveCount(1)
  await expect(entries).toContainText('스스로 움직이는 우유')
})
