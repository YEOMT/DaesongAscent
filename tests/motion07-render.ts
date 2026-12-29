import { expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type visualType from '../src/data07/visual07.json'
import type actorsType from '../src/ui/mintCassette/mint/actors.json'
import type eliteType from '../src/ui/mintCassette/integration/rework7-elites.json'
const visual: typeof visualType = JSON.parse(readFileSync('src/data07/visual07.json', 'utf-8'))
const actors: typeof actorsType = JSON.parse(readFileSync('src/ui/mintCassette/mint/actors.json', 'utf-8'))
const elite: typeof eliteType = JSON.parse(
  readFileSync('src/ui/mintCassette/integration/rework7-elites.json', 'utf8'),
)
const variants = { ...elite.DAWN_PHOTO, ...elite.DAWN_HALL }
const eliteFloor: Record<string, number> = { gradCamera: 227, tornBook: 204, gradBanner: 207, broom: 222 }
const visitors = ['milk071', 'cat071', 'clock071'] as const
const six = [
  'homeEc',
  'teacher',
  'pe',
  'history',
  'principal',
  'technology',
  'boy',
  'science',
  'social',
  'gradeHead',
  'senior',
  'hustler',
  'math',
  'music',
  'ethics',
  'vice',
] as const
const ink: Record<string, string> = {
  ...JSON.parse(readFileSync('src/presentation/inkR4.json', 'utf8')),
  history: JSON.parse(readFileSync('src/presentation/ink073.json', 'utf8')).history,
}
type Actor = keyof typeof visual.motions | (typeof visitors)[number]
export function entry07(id: Actor, pose: 'idle' | 'attack' | 'hurt' = 'idle') {
  return { ...actors[id].frames[pose], path: actors[id].sheet }
}

type Asset = { name: string; path: string; index: number }
export const cast07 = Object.keys(visual.motions) as (keyof typeof visual.motions)[]
export const castSheets = [
  ...new Set([
    ...[...cast07, ...visitors, ...six].map((id) => actors[id].sheet),
    ...Object.values(variants).map((v) => v.sheet),
  ]),
]
const poses = ['idle', 'attack', 'hurt'] as const

/** Sample the actual decoded pixels in each build, with the same uneven
 * crops/offsets as Actor. Never inject assets or flags into the running game. */
export async function verifyPoses07(page: Page, offline: boolean, registry: readonly Asset[]) {
  const original = [...cast07, ...visitors].filter((id) => !six.some((actor) => actor === id))
  const cuts = [
    ...original.flatMap((id) => poses.map((pose) => ({ id, pose, ...entry07(id, pose), mask: '' }))),
    ...Object.entries(variants).flatMap(([id, variant]) =>
      poses.map((pose) => ({
        id: 'elite/' + id,
        pose,
        ...variant.frames[pose],
        path: variant.sheet,
        mask: '',
      })),
    ),
    ...six.flatMap((id) =>
      Object.entries(actors[id].frames).map(([pose, frame]) => ({
        id,
        pose,
        ...frame,
        path: actors[id].sheet,
        mask: ink[id] ?? '',
      })),
    ),
  ]
  const frames = cuts.map(({ id, pose, src, dst, path, mask }) => {
    const file = registry.find((f) => f.name.replaceAll('\\', '/') === path)
    if (!file) throw Error('배우 원화 누락 ' + path)
    return { id, pose, src, dst, mask, ...file }
  })
  const samples = await page.evaluate(
    async ({ frames, offline }) => {
      const blobs = offline
        ? (document
            .querySelector('script[type=module]')
            ?.textContent?.match(
              /data:image\/png;base64,[A-Za-z0-9+/=]+|data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+/g,
            ) ?? [])
        : []
      const atlas = new Map<string, HTMLImageElement>()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 256
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      const result = []
      for (const { id, pose, src, dst, path, index, mask } of frames) {
        let img = atlas.get(path)
        if (!img) {
          img = new Image()
          img.src = offline ? blobs[index] : path
          await img.decode()
          atlas.set(path, img)
        }
        const [sx, sy, sw, sh] = src,
          [x, y, w, h] = dst
        ctx.clearRect(0, 0, 256, 256)
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(w / sw, h / sh)
        ctx.translate(-sx, -sy)
        if (mask) ctx.clip(new Path2D(mask), 'evenodd')
        ctx.drawImage(img, sx, sy, sw, sh, sx, sy, sw, sh)
        ctx.restore()
        const data = ctx.getImageData(0, 0, 256, 256).data
        let count = 0,
          low = 0,
          edge = false,
          checksum = 0
        for (let i = 3; i < data.length; i += 4)
          if (data[i] > 64) {
            count++
            low = i >>> 10
            const col = (i >> 2) & 255
            if (col === 0 || col === 255 || low === 0 || low === 255) edge = true
            checksum = (Math.imul(checksum, 31) + i + data[i - 3]) >>> 0
          }
        result.push({ id, pose, count, low, edge, checksum })
      }
      return result
    },
    { frames, offline },
  )
  // Check the regular cast separately from the four encounter-specific silhouettes.
  expect(samples).toHaveLength(7 * 3 + 16 * 6 + 4 * 3)
  for (const sample of samples) {
    const key = sample.id + '/' + sample.pose
    expect(sample.edge, key).toBe(false)
    expect(sample.count, key).toBeGreaterThan(1800)
    if (sample.id.startsWith('elite/'))
      expect(Math.abs(sample.low - eliteFloor[sample.id.slice(6)]), key).toBeLessThan(5)
    else if (sample.id in visual.motions || six.some((actor) => actor === sample.id))
      expect(
        Math.abs(
          sample.low -
            (six.some((actor) => actor === sample.id)
              ? 227
              : visual.motions[sample.id as keyof typeof visual.motions].anchorY),
        ),
        key,
      ).toBeLessThan(5)
  }
  expect(new Set(samples.map((f) => f.checksum)).size).toBe(129)
}
