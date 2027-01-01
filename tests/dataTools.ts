import { expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import manifest from '../package.json' with { type: 'json' }
import type { Snapshot } from '../src/run/backup'

export const web = 'http://127.0.0.1:12574/DaesongAscent/'
export const portable = pathToFileURL(resolve('dist/DaesongAscent-v' + manifest.version + '.html')).href
let initial: Snapshot
export function sample() {
  initial ??= JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        "import {fixture} from './tests/managementFixture.ts'; process.stdout.write(JSON.stringify(fixture()))",
      ],
      { encoding: 'utf8' },
    ),
  )
  return structuredClone(initial)
}

export async function disk(page: Page, seed?: Snapshot) {
  return page.evaluate(
    (source) =>
      new Promise<Snapshot>((done, fail) => {
        const data: Snapshot | undefined = source ? JSON.parse(source) : undefined
        const open = indexedDB.open('daesongAscent', 1)
        open.onerror = () => fail(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction(['profile', 'activeRun', 'receipts'], data ? 'readwrite' : 'readonly')
          const profile = tx.objectStore('profile'),
            active = tx.objectStore('activeRun'),
            ledger = tx.objectStore('receipts')
          const names = { legacyRun: 'run', legacyBattle: 'lab', prefs: 'prefs', tutorial: 'tutorial' }
          const keys = Object.keys(names) as (keyof typeof names)[]
          const key = (k: keyof typeof names) => 'daesongAscent.' + names[k] + '.v1'
          if (data) {
            profile.put(data.profile, 'current')
            for (const n of [1, 2] as const) {
              const id = n === 1 ? 'current' : 'slot2'
              if (data.slots[n]) active.put(data.slots[n], id)
              else active.delete(id)
            }
            ledger.clear()
            for (const r of data.receipts) ledger.add(r.value, r.key)
            for (const k of keys) {
              const value = data.local[k]
              if (value === null) localStorage.removeItem(key(k))
              else localStorage.setItem(key(k), value)
            }
          }
          const p = profile.get('current'),
            generation = profile.get('deviceGeneration'),
            one = active.get('current'),
            two = active.get('slot2')
          const ids = ledger.getAllKeys(),
            vs = ledger.getAll()
          tx.oncomplete = () => {
            db.close()
            done({
              profile: p.result,
              generation: generation.result ?? '',
              slots: { 1: one.result ?? null, 2: two.result ?? null },
              receipts: ids.result.map((key, i) => ({ key, value: vs.result[i] })),
              local: Object.fromEntries(
                keys.map((k) => [k, localStorage.getItem(key(k))]),
              ) as Snapshot['local'],
            })
          }
          tx.onabort = () => fail(tx.error)
        }
      }),
    JSON.stringify(seed),
  )
}
export const btn = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name, exact: true })
export async function home(page: Page) {
  await expect(page.getByTestId('slot-1')).toBeEnabled()
}
export async function setup(page: Page, url = '/', data = sample()) {
  await page.goto(url)
  await home(page)
  await disk(page, data)
  await page.reload()
  if (data.profile?.schema === 1) await home(page)
}
export async function manage(page: Page) {
  await page.getByTestId('settings').click()
  await page.getByTestId('data-management').click()
  await expect(page.getByTestId('data-import')).toBeEnabled()
}
export async function download(page: Page, name = '저장 데이터 내보내기') {
  const [file] = await Promise.all([page.waitForEvent('download'), btn(page, name).click()])
  expect(file.suggestedFilename()).toMatch(/^DaesongAscent_Backup_\d{8}_\d{6}\.json$/)
  await expect(page.getByRole('status').filter({ hasText: '백업 다운로드를 요청했습니다.' })).toBeVisible()
  return readFile(await file.path())
}
export async function upload(page: Page, buffer: Buffer) {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    btn(page, '저장 데이터 불러오기').click(),
  ])
  await chooser.setFiles({ name: 'backup.json', mimeType: 'application/json', buffer })
  await expect(page.getByRole('dialog')).toHaveAccessibleName('이 백업으로 바꿀까요?')
}
export async function confirmed(page: Page, name: string) {
  await Promise.all([page.waitForEvent('load'), btn(page, name).click()])
  await home(page)
}
export async function reset(page: Page) {
  await btn(page, '전체 초기화').click()
  await expect(btn(page, '취소')).toBeFocused()
  await btn(page, '다음').click()
  await expect(btn(page, '취소')).toBeFocused()
  await confirmed(page, '모두 지우기')
}
export async function geometry(page: Page, name: string) {
  const dialog = page.getByRole('dialog')
  expect(
    await dialog.evaluate((e) => [
      e.scrollWidth - e.clientWidth,
      [...e.querySelectorAll('button')]
        .filter((b) => b.getBoundingClientRect().height < 44 || b.scrollWidth > b.clientWidth + 1)
        .map((b) => b.textContent),
    ]),
  ).toEqual([0, []])
  if (process.env.CAPTURE_DM) await page.screenshot({ path: '.local-tools/' + name + '.png' })
}
