import { readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { expect, test, type Page } from '@playwright/test'
import type { BattleRecord } from '../src/persistence'

const key = 'daesongAscent.lab.v1'
const raw = (page: Page) => page.evaluate((k) => localStorage.getItem(k), key)
async function saved(page: Page): Promise<Omit<BattleRecord, 'events'>> {
  const json = await raw(page)
  if (json === null) throw new Error('저장본 없음')
  return JSON.parse(json)
}

async function resume(page: Page, rev: number) {
  // Wait for the storage lock, not for the animation. A reload during playback
  // must see the newly committed command and retain the exact original bytes.
  await expect.poll(async () => (await saved(page)).state.rev).toBe(rev)
  const snapshot = await raw(page)
  await page.reload()
  await page.getByTestId('resume').click()
  await expect(page.locator('[data-busy=true]')).toHaveCount(0)
  expect(await raw(page)).toBe(snapshot)
}

test('B04 / A09 턴 종료 직후와 두 번의 페이지 넘기기 도중 새로고침', async ({ page }) => {
  await page.goto('/?classic')
  await page.getByTestId('start').click()
  const end = page.getByTestId('end')
  await end.click()
  await resume(page, 1)
  const first = await saved(page)
  expect(first.state).toMatchObject({ rev: 1, turn: 2, student: { hp: 73 } })
  await end.click()
  await expect(page.locator('[data-busy=true]')).toHaveCount(0)
  const next = await saved(page)
  expect(next.state.enemies[0]).toMatchObject({ intent: 'flip', block: 10 })
  // A non-attacking close can finish before the rapid double-tap guard expires.
  await page.waitForTimeout(320)
  await end.click()
  await expect(page.locator('[data-busy=true]')).toBeVisible()
  await resume(page, 3)
  const after = await saved(page)
  expect(after.state).toMatchObject({ rev: 3, turn: 4, student: { hp: 65 } })
  expect(after.stats.damageTaken).toBe(15)
  expect(after.commands).toHaveLength(3)
  await expect(end).toBeEnabled()
  await page.getByTestId('log').click()
  await page.getByTestId('battle-meta').click()
  const downloading = page.waitForEvent('download')
  await page.getByTestId('export').click()
  const file = await (await downloading).path()
  const replay = JSON.parse(
    execFileSync(process.execPath, ['--import', 'tsx', 'scripts/replay.ts', file], { encoding: 'utf8' }),
  )
  expect(replay.state).toEqual(after.state)
  expect(replay.stats).toEqual(after.stats)
  expect(
    replay.events
      .filter((e: { type: string }) => e.type === 'DAMAGE')
      .map((e: { damage: number }) => e.damage),
  ).toEqual([7, 4, 4])
})

test('B04 체력 46 실험, 체력 지불 직후 재개, 패배 직후 재개와 같은 설정 재시도', async ({ page }) => {
  await page.goto('/?classic')
  await page.getByTestId('experiments').click()
  await page.getByTestId('hp46').click()
  await page.getByTestId('THRESHOLD').click()
  await expect(page.getByTestId('end')).toBeEnabled()
  const initial = await saved(page)
  expect(initial.state.student.hp).toBe(46)
  expect(initial.config).toMatchObject({ deck: 'LIMIT', encounter: 'BROADCAST', lab: 'THRESHOLD', hp: 46 })
  await page.getByTestId('card-0').click()
  await page.getByTestId('e1').click()
  await resume(page, 1)
  expect((await saved(page)).state).toMatchObject({ rev: 1, student: { hp: 41, heat: 1 } })
  for (let i = 0; i < 8; i++) {
    if (i) await page.waitForTimeout(320)
    await page.getByTestId('end').click()
    await expect.poll(async () => (await saved(page)).state.rev).toBe(i + 2)
    if ((await saved(page)).state.phase === 'LOST') break
    await expect(page.locator('[data-busy=true]')).toHaveCount(0)
  }
  const lost = await saved(page)
  expect(lost.state.phase).toBe('LOST')
  expect(lost.stats.damageTaken).toBe(41)
  await resume(page, lost.state.rev)
  await expect(page.getByTestId('result')).toContainText('패배')
  await page.getByTestId('retry').click()
  await expect(page.getByTestId('end')).toBeEnabled()
  expect(await saved(page)).toEqual(initial)
})

test('A10 손상 JSON, 미지원 규칙, 중복 실물은 원본 내보내기와 명시적 덮어쓰기를 제공한다', async ({
  page,
}) => {
  await page.goto('/?classic')
  await page.getByTestId('start').click()
  await expect(page.getByTestId('end')).toBeEnabled()
  const original = await saved(page)
  const otherRules = JSON.stringify({ ...original, ruleset: 'lab-future' })
  original.state.hand[1] = original.state.hand[0]
  for (const value of ['{', otherRules, JSON.stringify(original)]) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, value])
    await page.reload()
    await expect(page.getByTestId('storage-error')).toBeVisible()
    await expect(page.getByTestId('resume')).toHaveCount(0)
    const downloading = page.waitForEvent('download')
    await page.getByTestId('export').click()
    const download = await downloading
    expect(await readFile(await download.path(), 'utf8')).toBe(value)
    await page.getByTestId('start').click()
    await expect(page.getByTestId('overwrite')).toBeVisible()
    expect(await raw(page)).toBe(value)
    await page.getByTestId('overwrite').click()
    await expect(page.getByTestId('end')).toBeEnabled()
    expect((await saved(page)).state.rev).toBe(0)
    expect(await raw(page)).not.toBe(value)
  }
})

for (const blocked of [true, false]) {
  test(`B04 / A10 ${blocked ? '저장 접근 차단' : '저장 용량 부족'}에도 메모리에서 전투를 계속한다`, async ({
    page,
  }) => {
    await page.addInitScript((blocked) => {
      if (blocked) {
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new DOMException('차단', 'SecurityError')
          },
        })
      } else {
        Storage.prototype.setItem = () => {
          throw new DOMException('용량 부족', 'QuotaExceededError')
        }
      }
    }, blocked)
    await page.goto('/?classic')
    await page.getByTestId('start').click()
    await expect(page.getByTestId('storage-off')).toBeVisible()
    await page.getByTestId('end').click()
    await expect(page.locator('[data-busy=true]')).toHaveCount(0)
    await page.getByTestId('home').click()
    await page.getByTestId('resume').click()
    await expect(page.getByTestId('end')).toBeEnabled()
    await expect(page.locator('.turn')).toHaveText('2턴')
    await expect(page.getByTestId('storage-off')).toBeVisible()
    if (!blocked) expect(await raw(page)).toBeNull()
  })
}
