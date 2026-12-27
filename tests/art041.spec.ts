import { expect, test, type Locator, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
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

// Require the supplied artwork to decode. The old SVG fallback cannot satisfy
// the PNG check, and a raw custom property cannot stand in for a drawn frame.
async function png(img: Locator, offline: boolean) {
  await expect(img).toBeVisible()
  const info = await img.evaluate(async (node: HTMLImageElement) => {
    await node.decode()
    return [new URL(node.currentSrc).protocol, node.naturalWidth, node.naturalHeight]
  })
  expect(info).toEqual([offline ? 'data:' : 'http:', 320, 320])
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
  expect(info).toEqual([offline ? 'data:' : 'http:', 300, 420])
}

test('0.4.1 · 웹과 빈 폴더의 오프라인 HTML에서 같은 덱의 과목·융합·유물·외곽 그림을 읽는다', async ({
  page,
  context,
}, testInfo) => {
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
  const file = 'DaesongAscent-v' + manifest.version + '.html'
  const isolated = testInfo.outputPath('isolated')
  await mkdir(isolated, { recursive: true })
  await copyFile(join('dist', file), join(isolated, file))
  expect(await readdir(isolated)).toEqual([file])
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
    await restore(page, checkpoint)
    const card = page
      .locator('.bookshelf-list summary .card041')
      .filter({ has: page.locator('img[data-card-art="TE14"]') })
    const fusion = page.locator('[data-fusion-preview="TE_EN"] .card041[data-grade="융합"]')
    await png(card.locator('img'), offline)
    await png(fusion.locator('img[data-card-art="TE_EN"]'), offline)
    await png(page.locator('.relic-bag img[data-relic-art="' + checkpoint.relic + '"]'), offline)
    await frame(card, offline)
    await frame(fusion, offline)
    await expect(page.locator('.bookshelf-list summary [data-glint]')).toHaveCount(0)
    expect(errors).toEqual([])
  }
})
