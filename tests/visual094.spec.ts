import { execFileSync } from 'node:child_process'
import { test, expect } from '@playwright/test'
import cards from '../src/data094/cards094.json' with { type: 'json' }
test('094 정규·강화 카드 480개와 여섯 유물의 원화', async ({ page }) => {
  await page.goto('/tests/visual094.html?art')
  await expect(page.locator('[data-preview]')).toHaveCount(480)
  const views = await page
    .locator('[data-preview]')
    .evaluateAll((els) =>
      els.map((e) => [
        e.querySelector('.name08')?.textContent,
        e.querySelector('.cost08')?.textContent,
        e.querySelector('[data-grade]')?.getAttribute('data-grade'),
        e.textContent,
      ]),
    )
  for (const [i, view] of views.entries()) {
    const row = cards[Math.floor(i / 2)]
    expect(view[0]).toContain(row.name)
    const cost = i % 2 ? row.upgradeCost : row.cost
    expect(view[1], row.id).toBe(String(cost))
    expect(view[2]).toBe(row.rarity)
    expect(view[3]).not.toMatch(/[{}]|undefined|NaN/)
  }
  const art = page.locator('[data-relic] img')
  await expect(art).toHaveCount(6)
  const sources = await art.evaluateAll(async (imgs) =>
    Promise.all(
      imgs.map(async (e) => {
        const img = e as HTMLImageElement
        await img.decode()
        return img.naturalWidth ? img.src : ''
      }),
    ),
  )
  expect(sources).not.toContain('')
  expect(new Set(sources).size).toBe(6)
})
for (const [width, height] of [
  [360, 800],
  [844, 390],
  [768, 1024],
  [1366, 768],
]) {
  test.describe('094 ' + width, () => {
    test.use({ viewport: { width, height }, hasTouch: width <= 844 })
    test('미술 시험 · 충전과 2턴 복귀', async ({ page }, info) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto('/tests/visual094.html')
      await expect(page.locator('.exam09')).toBeVisible()
      await expect(page.locator('.energy strong')).toHaveText('4')
      await expect(page.locator('.hand .card')).toHaveCount(5)
      const sizes = await page
        .locator('.hand .copy08')
        .evaluateAll((els) => els.map((x) => x.scrollHeight - x.clientHeight))
      expect(sizes).toEqual([0, 0, 0, 0, 0])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (process.env.CAPTURE094 && [360, 1366].includes(width))
        await page.screenshot({
          path: 'docs/verification/v0.9.4/' + info.project.name + '-' + width + '.png',
        })
      const end = page.getByTestId('end')
      if (width <= 844) await end.tap()
      else await end.click()
      await expect(page.locator('.turn')).toHaveText('2턴')
      await expect(page.locator('.energy strong')).toHaveText('4')
      expect(errors).toEqual([])
    })
  })
}

test('19층 저장 → 첫 시험 동시 진입 → 패배 정산과 재접속', async ({ page }) => {
  const fixture: ReturnType<typeof import('./attendance094').attendance094> = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        "import {attendance094} from './tests/attendance094.ts'; process.stdout.write(JSON.stringify(attendance094()))",
      ],
      { encoding: 'utf8' },
    ),
  )
  await page.goto('/tests/visual094.html')
  await expect(page.locator('.exam09')).toBeVisible()
  const result = await page.evaluate(async ({ profile, active }) => {
    const load = (file: string) => import(/* @vite-ignore */ '/src/run/' + file + '.ts')
    const { loadDevice, commitDevice }: typeof import('../src/run/device') = await load('device')
    const { advanceRun, start094 }: typeof import('../src/run/engine') = await load('engine')
    const { is094 }: typeof import('../src/run/types') = await load('types')
    const { due08 }: typeof import('../src/run/study08') = await load('study08')
    await loadDevice()
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('daesongAscent', 1)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction(['profile', 'activeRun'], 'readwrite')
        tx.onabort = () => reject(tx.error)
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.objectStore('profile').put(profile, 'current')
        tx.objectStore('activeRun').put(active, 'current')
      }
    })
    const old = await loadDevice()
    const before = old.slot.state
    if (!before || !is094(before) || before.floor !== 19) throw Error(old.slot.error ?? '19층 복원 오류')
    const enter = advanceRun(before, { kind: 'ENTER', nodeId: before.graph[19][0].id })
    if (!enter.ok || !is094(enter.state)) throw Error('진입 실패')
    const starts = await Promise.all([commitDevice(old, enter.state), commitDevice(old, enter.state)])
    const entered = await loadDevice()
    let current = entered
    for (let i = 0; i < 20; i++) {
      const s = current.slot.state
      if (!s || !is094(s)) throw Error('진입 기록 소실')
      if (s.phase === 'RESULT') break
      const end = advanceRun(s, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: s.battle!.rev } })
      if (!end.ok) throw Error('턴 종료 거부')
      const saved = await commitDevice(current, end.state)
      if (!saved) throw Error('판정 저장 실패')
      current = saved
    }
    const restored = await loadDevice()
    const result = restored.slot.state
    if (!result || !is094(result) || result.phase !== 'RESULT') throw Error('정산 누락')
    const ledger = result.ledger
    return {
      accepted: starts.filter(Boolean).length,
      entry: entered.profile.study?.lp,
      earned: restored.profile.study?.lp,
      expected: due08(ledger).total,
      without: due08(ledger.filter((e) => e.type !== 'once094:firstExam')).total,
      seats: restored.profile.study?.firstExam094,
      again: ([1, 2] as const).map(
        (seat) => start094(1, 'again', restored.profile, 'regular', seat).firstExamDue094,
      ),
    }
  }, fixture)
  expect(result.accepted).toBe(1)
  expect(result.entry).toBe(0)
  expect(result.earned).toBe(result.expected)
  expect(result.earned).toBe(result.without + 1)
  expect(result.seats).toEqual([1])
  expect(result.again).toEqual([false, true])
})
