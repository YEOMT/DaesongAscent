import { seedDraws } from './seedDraws'
import legacy from './fixtures/run-a/enroll.json' with { type: 'json' }
import { expect, test, type Page } from '@playwright/test'
import type { RunState } from '../src/run'

const key = 'daesongAscent.run.v1'
const button = (page: Page, id: string) => page.getByTestId(id)
const read = (page: Page): Promise<Omit<RunState, 'events'>> =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
const idle = (page: Page) => expect(page.locator('[data-busy=true]')).toHaveCount(0)
async function regular(page: Page): Promise<RunState> {
  return page.evaluate(
    () =>
      new Promise<RunState>((resolve, reject) => {
        const request = indexedDB.open('daesongAscent', 1)
        request.onsuccess = () => {
          const db = request.result
          const active = db.transaction('activeRun').objectStore('activeRun').get('current')
          active.onsuccess = () => resolve(JSON.parse(active.result.raw))
          active.onerror = () => reject(active.error)
          db.close()
        }
        request.onerror = () => reject(request.error)
      }),
  )
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('daesongAscent.tutorial.v1', 'skipped')
    localStorage.setItem('daesongAscent.prefs.v1', JSON.stringify({ speed: 0, reduced: false, shake: false }))
  })
})

// The tab's storage write runs under an asynchronous Web Lock. Observe the
// accepted revision and the input gate before sending the next gesture.
async function changed(page: Page, rev: number) {
  await page.waitForFunction(
    ({ key, rev }) => {
      const raw = localStorage.getItem(key)
      return raw !== null && JSON.parse(raw).rev > rev
    },
    { key, rev },
    { timeout: 8000 },
  )
  await idle(page)
  const next = await read(page)
  expect(next.rev).toBe(rev + 1)
  return next
}

async function click(page: Page, id: string) {
  const before = await read(page)
  await button(page, id).click()
  return changed(page, before.rev)
}

async function open(page: Page) {
  await page.goto('/?classic')
  // A fixture recorded before choosing a representative.
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, JSON.stringify(legacy)])
  await page.reload()
  await button(page, 'resume-run').click()
  await expect(button(page, 'enroll')).toBeVisible()
  const initial = await click(page, 'enroll')
  expect(initial.phase).toBe('BATTLE')
  expect(initial.deck).toHaveLength(8)
  expect(initial.battle?.hand[0]).toBe('r008')
  expect(initial.battle?.hand).toHaveLength(5)
  expect(initial.battle?.student.hp).toBe(80)
  return initial
}

async function reload(page: Page) {
  const before = await read(page)
  await page.reload()
  await button(page, 'resume-run').click()
  await expect(button(page, 'resume-run')).toBeHidden()
  expect(await read(page)).toEqual(before)
}

// Only use visible hand cards. No future draws, RNG or engine mutations.
async function fight(page: Page) {
  let run = await read(page)
  expect(run.phase).toBe('BATTLE')
  while (run.phase === 'BATTLE' && run.rev < 180) {
    const b = run.battle!
    const options = [
      ['EN06', 1],
      ['BA01', 2],
      ['BA03', 1],
      ['BA02', 2],
    ] as const
    let card: string | undefined
    for (const [id, cost] of options) {
      if (cost <= b.student.energy) card = b.hand.find((uid) => b.cards[uid].id === id)
      if (card) break
    }
    if (card) {
      const target = b.cards[card].id === 'BA02' ? 'student' : b.enemies.find((e) => e.hp > 0)!.instanceId
      await page.locator(`[data-uid="${card}"]`).click()
      await button(page, target).click()
      run = await changed(page, run.rev)
      expect(run.commands.at(-1)).toMatchObject({ kind: 'COMBAT', command: { kind: 'PLAY', uid: card } })
    } else {
      await page.waitForTimeout(330)
      run = await click(page, 'end')
    }
  }
  expect(run.phase).not.toBe('BATTLE')
  return run
}

async function edit(page: Page, kind: string, uid: string) {
  const before = await read(page)
  await button(page, kind).click()
  await button(page, 'pick-' + uid).click()
  expect(await read(page)).toEqual(before)
  return click(page, 'confirm-edit')
}

async function toSeventh(page: Page, route: 'NOISE' | 'BROADCAST') {
  await open(page)
  const first = await fight(page)
  expect(first.offer?.cards).toEqual(['EN03', 'EN07', 'EN01'])
  await reload(page)
  expect((await click(page, 'decline')).period).toBe(4)
  await reload(page)
  const second = await fight(page)
  expect(new Set(second.offer?.cards).size).toBe(3)
  expect((await click(page, 'decline')).phase).toBe('ROUTE')
  expect((await click(page, route)).battle?.enemies).toHaveLength(route === 'NOISE' ? 1 : 2)
  const third = await fight(page)
  expect(third.offer?.period).toBe(7)
  return click(page, 'decline')
}

for (const route of ['NOISE', 'BROADCAST'] as const) {
  test(`R01 / R02 ${route} 보상 전부 거절, 7개 방문과 실제 영어 시험 승리`, async ({ page }) => {
    test.setTimeout(120000)
    const seventh = await toSeventh(page, route)
    if (route === 'BROADCAST') {
      expect(seventh).toMatchObject({ bonus: 'pending', phase: 'BONUS' })
      expect((await edit(page, 'UPGRADE', 'r001')).phase).toBe('EARLY')
      await reload(page)
      const early = await edit(page, 'UPGRADE', 'r008')
      expect(early).toMatchObject({ maintenance: 'used', bonus: 'used', phase: 'COUNSEL' })
      await reload(page)
    } else expect(seventh).toMatchObject({ bonus: 'none', phase: 'COUNSEL' })
    expect((await click(page, 'LEAVE')).period).toBe(13)
    if (route === 'NOISE') {
      const reserved = await edit(page, 'RESERVE', 'r008')
      expect(reserved.reservedUid).toBe('r008')
      expect((await edit(page, 'UPGRADE', 'r008')).reservedUid).toBe('r008')
    } else {
      const study = await click(page, 'HEAL')
      expect(study.period).toBe(17)
      expect(study.hp).toBe(Math.min(80, seventh.hp + 12))
      await expect(page.locator('[data-testid=UPGRADE]:enabled')).toHaveCount(0)
    }
    await reload(page)
    const exam = await click(page, 'EXAM')
    expect(exam.period).toBe(20)
    expect(exam.battle?.enemies[0]).toMatchObject({ id: 'teacher', hp: 96, note: 0 })
    expect(exam.battle?.cards.r008.upgrade).toBe(1)
    if (route === 'NOISE') expect(exam.battle?.hand[0]).toBe('r008')
    const final = await fight(page)
    expect(final.result).toEqual({ won: true })
    expect(final.deck).toHaveLength(8)
    expect(final.rewards.map((o) => [o.period, o.chosen])).toEqual([
      [1, null],
      [4, null],
      [7, null],
    ])
    expect(final.stats.battles).toBe(4)
    await expect(page.getByText('1구간 통과', { exact: true })).toBeVisible()
    await reload(page)
    await expect(button(page, 'retry-run')).toBeVisible()
  })
}

test('R03 정비 보류, 강화본 복사, 급식 예약 제거 후 별도 재예약', async ({ page }) => {
  test.setTimeout(90000)
  await toSeventh(page, 'BROADCAST')
  await edit(page, 'UPGRADE', 'r001')
  await click(page, 'DEFER')
  const lunch = await edit(page, 'COPY', 'r001')
  expect(lunch.deck.at(-1)).toEqual({ uid: 'r009', id: 'BA01', upgrade: 1 })
  await edit(page, 'RESERVE', 'r001')
  const state = await edit(page, 'REMOVE', 'r001')
  expect(state).toMatchObject({ reservedUid: null, phase: 'RESELECT', maintenance: 'used' })
  await reload(page)
  await edit(page, 'RESERVE', 'r009')
  const exam = await click(page, 'EXAM')
  expect(exam.battle?.hand.filter((uid) => uid === 'r009')).toHaveLength(1)
  expect(exam.battle?.cards.r001).toBeUndefined()
})

test('R04 승리와 제안 노출, 연타 수락 직후에도 보상 1장만 유지', async ({ page }) => {
  await open(page)
  const before = await fight(page)
  await reload(page)
  await button(page, 'reward-EN03').evaluate((node: HTMLElement) => {
    node.click()
    node.click()
  })
  const taken = await changed(page, before.rev)
  expect(taken.rewards).toHaveLength(1)
  expect(taken.deck.filter((c) => c.id === 'EN03')).toEqual([{ id: 'EN03', uid: 'r009', upgrade: 0 }])
  await reload(page)
  await expect(button(page, 'end')).toBeVisible()
})

test('R05 패인과 결과 복구, 새 시드·새 등반 ID로 재도전', async ({ page }) => {
  const initial = await open(page)
  let next = initial
  for (let i = 0; i < 20 && next.phase === 'BATTLE'; i++) {
    if (i) await page.waitForTimeout(340)
    next = await click(page, 'end')
  }
  expect(next.result).toEqual({ won: false, source: 'textbook', move: 'read' })
  await reload(page)
  await seedDraws(page, 3)
  await button(page, 'retry-run').click()
  await button(page, 'course-EN').click()
  expect((await regular(page)).runId).not.toBe(initial.runId)
  await expect.poll(async () => (await regular(page)).phase).toBe('STARTER')
  await button(page, 'starter-EN06').click()
  await expect(button(page, 'end')).toBeVisible()
  const fresh = await regular(page)
  expect(fresh.seed).toBe(3)
  expect(fresh.seed).not.toBe(initial.seed)
  expect(fresh.ruleset).toBe('run-0.7.1')
  expect(initial.ruleset).toBe('run-0.2-a.1')
  expect(fresh.battle?.student.hp).toBe(80)
  expect(fresh.stats).toEqual(initial.stats)
})

test('R05 다른 탭에서 앞선 명령을 감지하고 최근 등반으로 재개한다', async ({ page, context }) => {
  await open(page)
  const other = await context.newPage()
  await other.goto('/?classic')
  await button(other, 'resume-run').click()
  await expect(button(other, 'end')).toBeVisible()
  await page.bringToFront()
  const latest = await click(page, 'end')
  await other.bringToFront()
  if (!(await button(other, 'stale-run').isVisible()))
    await button(other, 'end').evaluate((el: HTMLElement) => el.click())
  await expect(button(other, 'stale-run')).toBeVisible()
  expect(await read(other)).toEqual(latest)
  await button(other, 'reload-run').click()
  await expect(button(other, 'stale-run')).toBeHidden()
  expect(await read(other)).toEqual(latest)
  await other.close()
})

test('R05 손상 저장은 새 등반을 확정하기 전까지 보존한다', async ({ page }) => {
  await page.goto('/?classic')
  await page.evaluate((k) => localStorage.setItem(k, '{'), key)
  await page.reload()
  await expect(button(page, 'run-error')).toBeVisible()
  await button(page, 'new-run').click()
  await expect(button(page, 'create-run')).toBeVisible()
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe('{')
  await button(page, 'create-run').click()
  await expect(button(page, 'course-EN')).toBeVisible()
  expect((await regular(page)).phase).toBe('ENROLL')
  await page.reload()
  await expect(button(page, 'run-error')).toHaveCount(0)
  await button(page, 'resume-run').click()
  await expect(button(page, 'course-EN')).toBeVisible()
})

test('R05 등반 저장 실패를 알리고 메모리에서 계속한다', async ({ page }) => {
  await page.addInitScript(() => {
    const write = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'activeRun') throw new DOMException('용량 부족', 'QuotaExceededError')
      return write.call(this, value, key)
    }
  })
  await page.goto('/?classic')
  await button(page, 'new-run').click()
  await button(page, 'create-run').click()
  await button(page, 'memory-run').click()
  await button(page, 'course-EN').click()
  await button(page, 'starter-EN06').click()
  await expect(button(page, 'storage-off')).toBeVisible()
  await button(page, 'end').click()
  await idle(page)
  await button(page, 'home').click()
  await button(page, 'resume-run').click()
  await expect(button(page, 'end')).toBeVisible()
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull()
})
