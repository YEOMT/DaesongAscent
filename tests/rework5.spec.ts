import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { install, type Save } from './device-checkpoint'

const colors: Record<string, string> = {
  KO: '#f2cfdf',
  EN: '#bde2f7',
  MA: '#f8e9a8',
  TE: '#f7d99b',
  HI: '#cca78f',
  SO: '#a6dce3',
}
test('정규 등반과 구판 모두 여섯 교과와 융합 좌우에 확정색을 쓴다', async ({ page }) => {
  await page.setViewportSize({ width: 1260, height: 1440 })
  await page.goto('/tests/cards08.html?palette')
  const cards = page.locator('section[data-rules] .card041')
  await expect(cards).toHaveCount(24)
  const rows = await cards.evaluateAll((nodes) =>
    nodes.map((node) => {
      const a = node.querySelector('.art08')
      const panel = a ?? node.querySelector('.sheet041 .ill')!
      const style = getComputedStyle(panel)
      const first = node.getAttribute('data-subject')!
      const other = node.getAttribute('data-partner')
      return {
        first,
        other,
        left: style.backgroundColor,
        right: getComputedStyle(panel, '::after').backgroundColor,
        gradient: !a && other ? style.backgroundImage : null,
      }
    }),
  )
  const rgb = (k: string) =>
    'rgb(' +
    colors[k]
      .slice(1)
      .match(/../g)!
      .map((x) => parseInt(x, 16))
      .join(', ') +
    ')'
  expect(rows.filter((r) => r.other)).toHaveLength(12)
  for (const { first, other, left, right, gradient } of rows) {
    if (other && gradient) {
      expect(gradient).toContain(rgb(first) + ' 50%, ' + rgb(other) + ' 50%')
    } else {
      expect(left).toBe(rgb(first))
      if (other) expect(right).toBe(rgb(other))
    }
  }
})

// The regular run picks SO + MA in stage four. Restore it through the normal save reader.
test('80층 공동출제에서 교사 두 명의 원화와 상태창이 화면 안에 남는다', async ({ page }) => {
  const checkpoint: Save = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        `
   import {climb08,groups08} from './scripts/balance08.ts'
   import {blankProfile,exportRun} from './src/run/index.ts'
   import {blankStudy08} from './src/run/study08.ts'
   const profile={...blankProfile('simulation'),study:{...blankStudy08(),owned:groups08[2]}}
   let active
   climb08(26,2,'defend',s=>{
     if(s.floor===80 && s.phase==='BATTLE' && !active)active={raw:exportRun(s),runId:s.runId,rev:s.rev}
   })
   process.stdout.write(JSON.stringify({profile,active,milestones:[]}))
 `,
      ],
      { encoding: 'utf8' },
    ),
  )
  await page.goto('/')
  await page.getByTestId('gallery').waitFor()
  await install(page, checkpoint)
  await expect(page.getByTestId('e1')).toHaveAccessibleName(/수학 선생님/)
  await expect(page.getByTestId('e2')).toHaveAccessibleName(/사회 선생님/)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1280, 760],
    [768, 1024],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    for (const actor of ['math', 'social']) {
      const image = page.locator('.stage [data-sprite=' + actor + '] [data-crop]')
      await expect(image).toBeVisible()
      const asset = actor === 'math' ? /\/actors\/rework7\/math\.png(?:\?|$)/ : /\/actors\/social\.png(?:\?|$)/
      await expect(image.locator('image')).toHaveAttribute('href', asset)
    }
    const boxes = await page
      .locator('.stage [data-sprite="math"] [data-crop],.stage [data-sprite="social"] [data-crop]')
      // IntersectionObserver measures the hidden rest of the atlas in nested SVGs.
      // Transform the four visible viewBox corners through the actual stage, including its scale.
      .evaluateAll((nodes) =>
        nodes
          .map((node) => {
            const crop = node as SVGSVGElement
            const { x, y, width, height } = crop.viewBox.baseVal
            const matrix = crop.getScreenCTM()!
            const points = [x, x + width].flatMap((u) =>
              [y, y + height].map((v) => new DOMPoint(u, v).matrixTransform(matrix)),
            )
            return {
              left: Math.min(...points.map((p) => p.x)),
              right: Math.max(...points.map((p) => p.x)),
              top: Math.min(...points.map((p) => p.y)),
              bottom: Math.max(...points.map((p) => p.y)),
            }
          })
          .sort((a, b) => a.left - b.left),
      )
    for (const box of boxes) {
      expect(box.left).toBeGreaterThanOrEqual(0)
      expect(box.right).toBeLessThanOrEqual(width)
      expect(box.top).toBeGreaterThanOrEqual(0)
      expect(box.bottom).toBeLessThanOrEqual(height)
      expect(box.bottom - box.top).toBeGreaterThan(50)
    }
    expect(boxes[0].right).toBeLessThanOrEqual(boxes[1].left)
    for (const actor of ['e1', 'e2']) await expect(page.getByTestId('intent-' + actor)).toBeInViewport()
  }
})
