import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import type { Run071 } from '../src/run'
import { install, read, type Save } from './device-checkpoint'

test(
  '서랍 속 우유 · 사건의 키보드 선택과 터치, 새로고침 후 지급 한 번',
  { tag: '@smoke' },
  async ({ page }, testInfo) => {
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
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/')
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
    await expect(scene.locator('.line071')).toHaveText('흰 우유가 하나 남았다.')
    await expect(scene.getByRole('button')).toHaveCount(3)
    expect(await scene.ariaSnapshot()).not.toMatch(/이름표|방어|R49|똑|체력|확률|%/)
    await drink.focus()
    await page.keyboard.press('Tab')
    await expect(drawer).toBeFocused()
    for (const [width, height] of [
      [1240, 760],
      [360, 680],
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
    await drawer.press('Enter')
    await expect(page.locator('.receipt05')).toContainText('서랍 안에서 똑, 똑.')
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
test.use({ hasTouch: true })
