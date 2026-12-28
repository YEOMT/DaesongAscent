/* global window, document, requestAnimationFrame, performance */
import process from 'node:process'
import console from 'node:console'
// Run against a checkout with the verify076 test page and the corresponding portable build.
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { statSync } from 'node:fs'
const root = resolve(process.argv[2] ?? '.'),
  file = resolve(process.argv[3])
const server = await createServer({
  root,
  server: { host: '127.0.0.1', port: 15776, strictPort: true, watch: null, hmr: false },
  // Keep other HTML entries, archived builds and evidence outside the benchmark.
  optimizeDeps: { entries: ['tests/verify076.html'] },
  cacheDir: resolve(root, '.cache/bench076-vite'),
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.on('pageerror', (err) => console.error(err))
  await page.goto('http://127.0.0.1:15776/tests/verify076.html')
  await page.waitForFunction(() => window.verify076)
  for (const [id, duo] of [
    ['HI12', false],
    ['SC_MU', true],
  ]) {
    const result = await page.evaluate(
      async ([id, duo]) => {
        const api = window.verify076
        const durations = []
        let peak = 0,
          left = 0,
          hits = 0
        const next = () => new Promise(requestAnimationFrame)
        for (let k = 0; k < 5; k++) {
          api.load({ id, duo, hero: 'girl', fixture: 'full' })
          await document.fonts.ready
          await next()
          await next()
          await api.play()
          const complete = api.end()
          let last = await next()
          while (document.querySelector('.battle[data-busy="true"]')) {
            const ms = await next()
            if (k) {
              durations.push(ms - last)
              peak = Math.max(peak, document.querySelectorAll('svg[data-effects] *').length)
            }
            last = ms
          }
          const report = await complete
          hits = report.hits.length
          left += document.querySelectorAll('svg[data-effects], [data-attack076]').length
        }
        durations.sort((a, b) => a - b)
        const at = (x) => +durations[Math.floor(x * durations.length)].toFixed(1)
        return { id, hits, frames: durations.length, median: at(0.5), p95: at(0.95), peak, left }
      },
      [id, duo],
    )
    console.log(JSON.stringify(result))
  }
  const local = await browser.newPage({ offline: true })
  await local.goto(pathToFileURL(file).href)
  await local.locator('[data-testid=new-run]').waitFor()
  console.log(
    'file',
    statSync(file).size,
    await local.evaluate(() => performance.getEntriesByType('paint').map((p) => [p.name, p.startTime])),
  )
} finally {
  await browser.close()
  await server.close()
}
