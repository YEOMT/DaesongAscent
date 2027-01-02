import { install, type Save } from './device-checkpoint'
import { verifyPoses07 } from './motion07-render'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import drawings093 from '../src/data093/art093.json' with { type: 'json' }
import drawings092 from '../src/data092/art092.json' with { type: 'json' }
import { readdirSync, readFileSync } from 'node:fs'
import { copyFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import manifest from '../package.json' with { type: 'json' }
import type { artCheckpoint } from './art041-fixture'

type Snapshot = ReturnType<typeof artCheckpoint>

async function restore(page: Page, checkpoint: Snapshot) {
  await expect(page.getByTestId('gallery')).toBeEnabled()
  await page.evaluate(
    ({ profile, active, milestones }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('daesongAscent')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction(['activeRun', 'profile', 'receipts'], 'readwrite')
          tx.objectStore('activeRun').put(active, 'current')
          tx.objectStore('profile').put(profile, 'current')
          for (const { period, subject, points } of milestones) {
            tx.objectStore('receipts').add({ points }, [profile.profileId, active.runId, period, subject])
          }
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
    checkpoint,
  )
  await page.reload()
  await page.getByTestId('resume-run').click()
  await page.getByTestId('run-deck').click()
}

// Compare the actual packaged bytes with the source set before asking the
// browser to decode the shipped URLs. The catalogue itself remains lazy.
function packagedImages(htmlFile: string) {
  const root = 'src/ui/mintCassette/mint'
  const web = new Map<string, string>()
  for (const name of readdirSync('dist/assets').filter((f) => /\.(png|svg)$/.test(f))) {
    const bytes = readFileSync(join('dist/assets', name), 'base64')
    if (name.endsWith('.png') && web.has(bytes)) throw Error('웹 PNG 중복 ' + name)
    web.set(bytes, 'assets/' + name)
  }
  const html = readFileSync(htmlFile, 'utf8')
  const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1] ?? ''
  const embedded = new Map<string, number>()
  for (const [i, m] of Array.from(
    script.matchAll(/data:image\/(?:png|svg\+xml);base64,([A-Za-z0-9+/=]+)/g),
  ).entries()) {
    if (m[0].startsWith('data:image/png;') && embedded.has(m[1])) throw Error('내장 PNG 중복 ' + i)
    embedded.set(m[1], i)
  }
  const dimensions: Record<string, number[]> = {
    cards: [150, 100],
    relics: [100, 100],
    spots: [240, 140],
    frames: [200, 280],
    vfx: [128, 128],
  }
  const inventory: Record<string, number> = {
    cards: 386,
    relics: 98,
    relicSheets: 4,
    frames: 5,
    spots: 21,
    actors: 35,
    vfx: 24,
    rooms: 17,
  }
  const originals = Object.entries(inventory).flatMap(([dir, count]) => {
    const sourceFiles = readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' }).filter((f) =>
      /\.(png|svg)$/.test(f),
    )
    const files =
      dir === 'actors'
        ? sourceFiles.filter((file) => {
            const archived = [
              'staff.png',
              'principalR4.png',
              'technologyR4.png',
              'technology076.png',
              'math.png',
              'ethicsHome07.png',
              'socialHistory07.png',
              'social076.png',
              'gradeVice07.png',
            ].includes(file)
            if (archived) {
              const key = readFileSync(join(root, dir, file), 'base64')
              expect(web.has(key), file).toBe(false)
              expect(embedded.has(key), file).toBe(false)
            }
            return !archived
          })
        : sourceFiles
    if (dir === 'actors') expect(sourceFiles).toHaveLength(44)
    expect(files, dir).toHaveLength(count)
    return files.map((f) => {
      const name = join(dir, f)
      const bytes = readFileSync(join(root, name))
      const key = bytes.toString('base64')
      const path = web.get(key),
        index = embedded.get(key)
      if (!path || index === undefined) throw Error('출력 파일에서 원화 누락 ' + name)
      if (dir === 'relicSheets')
        expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual(
          f === 'Concepts.png' || f === 'Mint092.png' || f === 'Mint093.png' ? [1254, 1254] : [1448, 1086],
        )
      if (f === 'visitors071.png')
        expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1254, 1254])
      if (f === 'copier.png' || f === 'jump-rope.png')
        expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20), bytes[25]]).toEqual([2172, 724, 6])
      if (f === 'teachers06.png')
        expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1536, 1024])
      const size = dimensions[dir] ?? [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
      return { name, path, index, size }
    })
  })
  expect(originals).toHaveLength(590)
  // All 53 routes (including the four cells of the new sheet) must point
  // straight to an original with the same bytes in both distributables.
  expect(drawings093).toHaveLength(76)
  expect(drawings093.filter((r) => r.decision === '신규')).toHaveLength(9)
  for (const row of drawings093) {
    const bytes = readFileSync(row.path)
    expect(createHash('sha256').update(bytes).digest('hex'), row.id).toBe(row.sha256)
    if (row.gitBlob)
      expect(
        createHash('sha1')
          .update('blob ' + bytes.length + '\0')
          .update(bytes)
          .digest('hex'),
        row.id,
      ).toBe(row.gitBlob)
    const key = bytes.toString('base64')
    expect(web.has(key) && embedded.has(key), row.id).toBe(true)
  }
  for (const row of drawings092) {
    const bytes = readFileSync(row.path)
    const blob = createHash('sha1')
      .update('blob ' + bytes.length + '\0')
      .update(bytes)
      .digest('hex')
    expect(blob, row.id).toBe(row.gitBlob)
    const key = bytes.toString('base64')
    expect(web.has(key) && embedded.has(key), row.id).toBe(true)
  }
  const overlays = ['portrait', 'compact'].flatMap((ratio) =>
    ['common', 'advanced', 'rare', 'legend'].map((grade) => {
      const name = join('src/ui/v074/frames', ratio, grade + '.svg')
      const key = readFileSync(name, 'base64')
      const path = web.get(key),
        index = embedded.get(key)
      if (!path || index === undefined) throw Error('손패 장식 누락 ' + name)
      return { name, path, index, size: ratio === 'portrait' ? [180, 252] : [112, 112] }
    }),
  )
  expect(new Set(overlays.map((layer) => layer.path)).size).toBe(8)
  return [...originals, ...overlays]
}
async function decodeAll(page: Page, offline: boolean, registry: ReturnType<typeof packagedImages>) {
  const bad = await page.evaluate(
    async ({ offline, registry }) => {
      const source = offline ? (document.querySelector('script[type=module]')?.textContent ?? '') : ''
      const inline = source.match(/data:image\/(?:png|svg\+xml);base64,[A-Za-z0-9+/=]+/g) ?? []
      const failed: string[] = []
      const canvas = document.createElement('canvas')
      canvas.width = 64
      canvas.height = 64
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      for (let i = 0; i < registry.length; i += 6) {
        await Promise.all(
          registry.slice(i, i + 6).map(async ({ name, path, index, size }) => {
            const img = new Image()
            img.src = offline ? inline[index] : path
            try {
              await img.decode()
              if (img.naturalWidth !== size[0] || img.naturalHeight !== size[1]) throw Error('크기 오류')
              if (new URL(img.currentSrc).protocol !== (offline ? 'data:' : 'http:')) throw Error('경로 오류')
              ctx.clearRect(0, 0, 64, 64)
              ctx.drawImage(img, 0, 0, 64, 64)
              const rgba = ctx.getImageData(0, 0, 64, 64).data
              if (!rgba.some((v, j) => j % 4 === 3 && v > 96)) throw Error('빈 그림')
            } catch (err) {
              failed.push(name + ' ' + String(err))
            }
          }),
        )
      }
      return failed
    },
    { offline, registry },
  )
  expect(bad).toEqual([])
  await verifyPoses07(page, offline, registry)
}

// Exercise the live React elements too. An emergency fallback cannot match
// the asset selectors, and the frame must actually paint via its pseudo-element.
async function picture(img: Locator, offline: boolean, width: number, height: number) {
  await expect(img).toBeVisible()
  await img.scrollIntoViewIfNeeded()
  const info = await img.evaluate(async (node: HTMLImageElement | SVGImageElement) => {
    const image = node instanceof HTMLImageElement ? node : new Image()
    if (node instanceof SVGImageElement) image.src = node.href.baseVal
    await image.decode()
    return [new URL(image.currentSrc).protocol, image.naturalWidth, image.naturalHeight]
  })
  expect(info).toEqual([offline ? 'data:' : 'http:', width, height])
}
async function frame(surface: Locator, offline: boolean) {
  const layer = surface.locator('.frame').first()
  await expect(layer).toBeVisible()
  const info = await layer.evaluate(async (node) => {
    const bg = getComputedStyle(node, '::after').backgroundImage
    const url = bg.match(/^url\(["']?(.+?)["']?\)$/)?.[1]
    if (!url) throw Error('외곽 프레임 없음')
    const image = new Image()
    image.src = url
    await image.decode()
    return [new URL(image.src).protocol, image.naturalWidth, image.naturalHeight]
  })
  expect(info).toEqual([offline ? 'data:' : 'http:', 200, 280])
}

test('민트 카세트 · 웹·오프라인 원화 590개', { tag: '@smoke' }, async ({ page, context }, testInfo) => {
  test.setTimeout(120_000)
  const checkpoint: Snapshot = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        "import { artCheckpoint } from './tests/art041-fixture.ts'; process.stdout.write(JSON.stringify(artCheckpoint()))",
      ],
      { encoding: 'utf8' },
    ),
  )
  const milk: Save = JSON.parse(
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
  const file = 'DaesongAscent-v' + manifest.version + '.html'
  const isolated = testInfo.outputPath('isolated')
  await mkdir(isolated, { recursive: true })
  await copyFile(join('dist', file), join(isolated, file))
  expect(await readdir(isolated)).toEqual([file])
  const registry = packagedImages(join(isolated, file))
  expect(registry).toHaveLength(590 + 8)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  for (const offline of [false, true]) {
    if (offline) {
      await context.setOffline(true)
      page.on('request', (request) => {
        if (!request.isNavigationRequest() && !request.url().startsWith('data:')) errors.push(request.url())
      })
    }
    await page.goto(
      offline ? pathToFileURL(join(isolated, file)).href : 'http://127.0.0.1:12574/DaesongAscent/',
    )
    await picture(page.locator('img.mint-title-art'), offline, 1672, 941)
    await decodeAll(page, offline, registry)
    await page.getByTestId('new-run').click()
    await page.locator('.pin05[data-course]').first().click()
    await page.locator('[data-testid^=starter-]').first().click()
    await picture(page.locator('.room image.mint-plate').first(), offline, 2001, 786)
    await picture(
      page.locator('svg[data-actor="student"] [data-sprite="boy"] image').first(),
      offline,
      1536,
      1024,
    )
    await page.getByTestId('home').click()
    await restore(page, checkpoint)
    const card = page
      .locator('.bookshelf-list summary .card041')
      .filter({ has: page.locator('img[data-card-art="TE14"]') })
    const fusion = page.locator('[data-fusion-preview="TE_EN"] .card041[data-grade="융합"]')
    await picture(card.locator('img'), offline, 150, 100)
    await picture(fusion.locator('img[data-card-art="TE_EN"]'), offline, 150, 100)
    await picture(
      page.locator('.relic-bag img[data-relic-art="' + checkpoint.relic + '"]'),
      offline,
      100,
      100,
    )
    await frame(card, offline)
    await frame(fusion, offline)
    await expect(page.locator('.bookshelf-list summary [data-glint]')).toHaveCount(0)
    await expect(page.locator('[data-art-error]')).toHaveCount(0)
    await install(page, milk)
    await expect(page.locator('.event05 .caption072')).toHaveText(['빨대 꽂기', '서랍에 넣기'])
    await page.getByRole('button', { name: '빨대 꽂기' }).click()
    await expect(page.locator('.receipt05 [data-change071=hp]')).toHaveText('체력 +7')
    await expect(page.locator('.receipt05 [data-change071=block]')).toHaveText('다음 전투 첫 턴 · 방어 +3')
    expect(errors).toEqual([])
  }
})
