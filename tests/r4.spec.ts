import { test, expect } from '@playwright/test'

test('0.7.6 · R4와 새 교직원의 초상과 6자세를 동시에 그리고 서브 종료 시 공을 복구한다', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/tests/motion07.html?r4')
  const cast = page.locator('[data-cast072]')
  await expect(cast.locator('[data-sprite="girl"]')).toHaveCount(1)
  const keys = await cast.locator('clipPath').evaluateAll((els) => els.map((el) => el.id))
  // 4 original masked sheets × 8 instances, 3 extra PE masks, 10 prop clips.
  // The new principal and technology sheet must not receive old cutouts.
  expect(keys).toHaveLength(4 * 8 + 3 + 10)
  expect(new Set(keys).size).toBe(keys.length)
  for (const teacher of ['teacher', 'homeEc', 'pe', 'history', 'principal', 'technology']) {
    const portrait = cast.locator('[data-portrait="' + teacher + '"]')
    await expect(portrait.first()).toBeVisible()
    const instances = cast.locator('.frames [data-kind="' + teacher + '"]')
    await expect(instances).toHaveCount(6)
    // A pose can have the right crop and still be displaced into a different cell.
    const inside = await instances.evaluateAll((nodes) =>
      nodes.every((node) => {
        const cell = node.getBoundingClientRect()
        // The image spans the whole atlas, including pixels clipped outside the viewport.
        const crop = node.querySelector<SVGSVGElement>('[data-crop]')!
        const { x: left, y: top, width, height } = crop.viewBox.baseVal
        const { x, y } = new DOMPoint(left + width / 2, top + height / 2).matrixTransform(
          crop.getScreenCTM()!,
        )
        return x > cell.left && x < cell.right && y > cell.top && y < cell.bottom
      }),
    )
    expect(inside, teacher).toBe(true)
    for (const pose of ['idle', 'windup', 'attack', 'follow', 'guard', 'hurt']) {
      const actor = cast.locator('.frames [data-kind="' + teacher + '"][data-actor="' + pose + '"]')
      if (teacher === 'principal' || teacher === 'technology')
        await expect(actor.locator('[data-crop] image')).not.toHaveAttribute('clip-path', /.+/)
      else await expect(actor.locator('[data-crop] image')).toHaveAttribute('clip-path', /^url\(#/)
      await expect(actor.locator('[data-sprite]')).toHaveAttribute('data-frame', pose)
    }
  }
  await expect(cast.locator('[data-actor="flight"] [data-art]')).toHaveAttribute('clip-path', /^url\(#/)
  await expect(cast.locator('[data-actor="restored"] [data-art]')).not.toHaveAttribute('clip-path', /.+/)
  await expect(cast.locator('[data-actor="restored"] [data-sprite]')).toHaveAttribute('data-frame', 'idle')
  if (process.env.STORY_SCREEN) await cast.screenshot({ path: info.outputPath('teachers.png') })
})
