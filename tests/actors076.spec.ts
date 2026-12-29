import { expect, test } from '@playwright/test'
import { type Actor076, anchor076 } from '../src/ui/mintCassette/integration/anchors076'
import { readFileSync } from 'node:fs'
import type { Pose } from '../src/ui/mintCassette/integration/mint'
import type actors from '../src/ui/mintCassette/mint/actors.json'

const atlas: typeof actors = JSON.parse(readFileSync('src/ui/mintCassette/mint/actors.json', 'utf8'))

test('전투 배우 12명 72자세의 잘림, 접지와 도구·몸통 접점을 실측한다', async ({ page }, info) => {
  await page.setViewportSize({ width: 1536, height: 2940 })
  await page.goto('/tests/actors076.html')
  const grid = page.locator('main[data-ready]')
  const cells = await grid.evaluate(async (root) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 640
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    const atlas = new Map<string, HTMLImageElement>()
    const samples = []
    for (const el of root.querySelectorAll<HTMLElement>('[data-shot]')) {
      const sprite = el.querySelector<SVGGElement>('[data-sprite]')!
      const crop = el.querySelector<SVGSVGElement>('[data-crop]')!
      const image = crop.querySelector('image')!
      const url = image.href.baseVal
      let img = atlas.get(url)
      if (!img) {
        img = new Image()
        img.src = url
        await img.decode()
        atlas.set(url, img)
      }
      const { x, y, width: w, height: h } = crop.viewBox.baseVal
      const size = img.naturalWidth / 3
      const left = Math.floor(x / size) * size,
        top = Math.floor(y / size) * size
      g.clearRect(0, 0, size, size)
      g.drawImage(img, left, top, size, size, 0, 0, size, size)
      const pixels = g.getImageData(0, 0, size, size).data
      let outsideAlpha = 0,
        ground = 0
      for (let i = 3; i < pixels.length; i += 4) {
        if (!pixels[i]) continue
        const u = left + ((i >> 2) % size),
          v = top + Math.floor((i >> 2) / size)
        if (u < x || u >= x + w || v < y || v >= y + h) outsideAlpha = Math.max(outsideAlpha, pixels[i])
        if (pixels[i] >= 128) ground = Math.max(ground, v + 1)
      }
      const { source, second, receiver, torso, floor, point } = el.dataset
      samples.push({
        shield: el.dataset.shield,
        grip: el.dataset.grip,
        source,
        second,
        receiver,
        torso,
        floor,
        point,
        actor: sprite.dataset.sprite as Actor076 | 'technology' | 'music' | 'math',
        size,
        frame: sprite.dataset.frame as Pose,
        requested: el.querySelector<SVGSVGElement>('[data-actor]')!.dataset.actor,
        masked: !!el.querySelector('[data-art][clip-path],image[clip-path]'),
        crop: [x, y, w, h],
        outsideAlpha,
        ground: crop.y.baseVal.value + ((ground - y) * crop.height.baseVal.value) / h,
      })
    }
    return samples
  })
  expect(cells).toHaveLength(72)
  expect(new Set(cells.map((s) => s.actor + '/' + s.frame)).size).toBe(72)
  for (const s of cells) {
    const k = s.actor + '/' + s.frame
    expect(s.frame, k).toBe(s.requested)
    expect(s.crop, k).toEqual(atlas[s.actor].frames[s.frame].src)
    expect(s.masked, k).toBe(false)
    // The original PNGs contain near-transparent noise (up to 3/255)
    // in the gutters outside the five-pixel padding.
    const rework = ['music', 'technology', 'math'].includes(s.actor)
    expect(s.size, k).toBe(rework ? 640 : 512)
    expect(s.outsideAlpha, k).toBeLessThanOrEqual(rework ? 0 : 3)
    expect(s.floor, k).toBe('128,227')
    const baseline = s.actor === 'music' ? 224.8 : 227
    expect(Math.abs(s.ground - baseline), k).toBeLessThanOrEqual(rework ? 1 : 2)
    const marks = anchor076(s.actor, s.frame)!
    expect(s.receiver, k).toBe(anchor076(s.actor, 'hurt')!.hurt.join(','))
    expect(s.torso, k).toBe(marks.hurt.join(','))
    expect(s.shield, k).toBe(marks.guard.join(','))
    expect(s.grip, k).toBe((marks.grip ?? marks.emit).join(','))
    const primary = s.actor === 'boy' && s.frame === 'guard' ? marks.guard : marks.emit
    expect(s.source, k).toBe(primary.join(','))
    expect(s.second, k).toBe((s.actor === 'social' && marks.second ? marks.second : primary).join(','))
    if ((s.actor === 'principal' || s.actor === 'vice') && s.frame === 'attack') {
      expect(s.point, k).toBe(marks.second!.join(','))
      expect(s.point, k).not.toBe(s.source)
    }
  }
  if (process.env.STORY_SCREEN) await grid.screenshot({ path: info.outputPath('actors72.png') })
})

test('0.7.6 · 남학생의 도구를 바꾼 뒤 펜 가림과 소품을 해제한다', async ({ page }, info) => {
  await page.setViewportSize({ width: 1080, height: 1960 })
  await page.goto('/tests/actors076.html?tools')
  const grid = page.locator('main[data-ready]')
  const cells = await grid.evaluate((root) =>
    Array.from(root.querySelectorAll<HTMLElement>('[data-shot]'), (cell) => {
      const { tool, actor } = cell.querySelector<SVGSVGElement>('[data-actor]')!.dataset
      return {
        move: cell.dataset.shot!,
        actor,
        tool,
        frame: cell.querySelector<SVGGElement>('[data-sprite]')!.dataset.frame,
        prop: Array.from(
          cell.querySelectorAll<SVGGElement>('[data-prop]:not([display=none])'),
          (n) => n.dataset.prop,
        ),
        mask: !!cell.querySelector('[data-art][clip-path]'),
        palm: !!cell.querySelector('[data-props][clip-path]'),
        repair: !!cell.querySelector('[data-under]:not([display=none])'),
      }
    }),
  )
  const tools: Record<string, string> = {
    BA01: 'pen',
    BA02: 'book',
    BA03: 'case',
    SC08: 'lunch',
    TE15: 'hammer',
    PE05: 'kick',
    PE15: 'kick',
    EN01: 'hand',
  }
  expect(cells).toHaveLength(32)
  for (const s of cells) {
    const key = s.move + '/' + s.actor
    if (s.actor === 'reset') {
      expect(s.frame, key).toBe('idle')
      expect(s.mask || s.palm || s.repair || s.tool !== undefined || s.prop.length > 0, key).toBe(false)
      continue
    }
    const tool = tools[s.move] === 'kick' && s.actor !== 'attack' ? 'hand' : tools[s.move]
    expect(s.tool, key).toBe(tool)
    expect(s.frame, key).toBe(tool === 'book' ? 'guard' : s.actor)
    expect(s.mask, key).toBe(tool !== 'pen' && tool !== 'book')
    expect(s.palm, key).toBe(['case', 'hammer', 'lunch'].includes(tool))
    expect(s.prop, key).toEqual(tool === 'pen' || tool === 'hand' ? [] : [tool])
  }
  if (process.env.STORY_SCREEN) await grid.screenshot({ path: info.outputPath('actors-tools.png') })
})
