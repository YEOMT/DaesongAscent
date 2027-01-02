import { expect, test } from '@playwright/test'
import atlas from '../src/ui/mintCassette/integration/mobile-actors.json' with { type: 'json' }

for (const fight of ['PRINT94', 'ROPE94'] as const) {
  test(fight + ' · 복도에서 여학생과 전용 원화 세 자세, 회전할 때 접지와 소품', async ({ page }, info) => {
    await page.addInitScript(() =>
      localStorage.setItem('daesongAscent.prefs.v1', JSON.stringify({ hero: 'girl', reduced: false })),
    )
    await page.goto('/tests/visual094.html?' + fight)
    const field = page.locator('.battle .field'),
      actor = field.locator('[data-actor=e1]')
    const sheet = atlas[fight]
    const asset = await actor.locator('[data-crop] image').evaluate(async (el: SVGImageElement) => {
      const image = new Image()
      image.src = el.href.baseVal
      await image.decode()
      return [new URL(image.src).pathname, image.naturalWidth, image.naturalHeight]
    })
    expect(asset).toEqual(['/src/ui/mintCassette/mint/' + sheet.sheet, ...sheet.size])
    await expect(actor.locator('.rope094,.script094,[data-foe094]')).toHaveCount(0)
    await expect(field.locator('[data-sprite=girl]')).toHaveCount(1)
    await expect(field.locator('.mint-room')).toHaveAttribute('data-mint-zone', '1')
    await expect(field.locator('[data-room-prop=locker]')).toHaveCount(3)
    for (const [width, height] of [
      [1366, 768],
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await field.evaluate(
        () =>
          new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      )
      for (const pose of ['idle', 'attack', 'hurt'] as const) {
        const result = await actor.evaluate(async (el: SVGSVGElement, pose) => {
          const rigPath = '/src/presentation/rig.ts'
          const { rig } = (await import(rigPath)) as typeof import('../src/presentation/rig')
          const actor = rig(el)
          actor.reset()
          if (pose === 'attack') actor.attack(200, 200, 470, 0, false, 'attack')
          if (pose === 'hurt') actor.hit(35, false, false, 0)
          const crop = el.querySelector<SVGSVGElement>('[data-crop]')!
          // A nested SVG's bounding box covers the entire sheet, even the
          // clipped pixels. Project all four corners of the active crop.
          const rect = crop.viewBox.baseVal,
            field = el.closest('.field')!.getBoundingClientRect()
          const corners = [rect.x, rect.x + rect.width].flatMap((x) =>
            [rect.y, rect.y + rect.height].map((y) =>
              new DOMPoint(x, y).matrixTransform(crop.getScreenCTM()!),
            ),
          )
          const center = el.querySelector<SVGEllipseElement>('[data-shadow] ellipse')!.getBoundingClientRect()
          const feet = center.y + center.height * 0.5
          const room = el.closest('.field')!.querySelector<SVGSVGElement>('.mint-room')!
          const floor = new DOMPoint(0, 701).matrixTransform(room.getScreenCTM()!).y
          return {
            pose: el.querySelector<SVGGElement>('[data-sprite]')!.dataset.frame,
            offset: Math.abs(floor - feet),
            src: crop.getAttribute('viewBox'),
            outside: corners
              .filter(({ x, y }) => x < field.left || x > field.right || y < field.top || y > field.bottom)
              .map(({ x, y }) => [x, y]),
            ground: (feet - field.y) / field.height,
          }
        }, pose)
        expect(result.pose).toBe(pose)
        expect(result.src).toBe(sheet.frames[pose].src.join(' '))
        expect(result.outside).toEqual([])
        expect(result.ground).toBeCloseTo(0.882, 2)
        expect(result.offset).toBeLessThan(1)
        if (process.env.MINT_ART_EVIDENCE)
          await field.screenshot({ path: info.outputPath(fight + '-' + pose + '-' + width + '.png') })
      }
    }
  })
}
