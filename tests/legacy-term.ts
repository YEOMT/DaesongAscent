import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'

// These compatibility cases intentionally exercise the 0.3 starter pool.
// New regular runs live in IndexedDB and must not replace historical scenarios.
export async function legacyTerm(page: Page, seed: 3 | 20261226 = 20261226) {
  const raw = readFileSync('tests/fixtures/run-03/' + seed + '.json', 'utf8').trim()
  await page.evaluate((value) => localStorage.setItem('daesongAscent.run.v1', value), raw)
  await page.reload()
  await page.getByTestId('resume-run').click()
}
