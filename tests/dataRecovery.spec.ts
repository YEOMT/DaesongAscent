import { test, expect, type Page } from '@playwright/test'
import { web, btn, confirmed, disk, download, home, manage, reset, sample, setup, upload } from './dataTools'
import type { Backup } from '../src/run/backup'
import { execFileSync } from 'node:child_process'

async function giveUp(page: Page, seat: 1 | 2) {
  await page.getByTestId('slot-' + seat).click()
  await manage(page)
  await btn(page, '등반 포기').click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('저장 ' + seat + '의 등반을 포기할까요?')
  await confirmed(page, '등반 포기')
  await page.reload()
  await home(page)
  await expect(page.getByTestId('slot-' + seat)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('slot-' + seat)).toContainText('빈 자리')
  await expect(page.getByTestId('new-run')).toHaveText('수강신청')
}
for (const seat of [1, 2] as const) {
  test('DM-03·04·05·08 저장 ' + seat + '만 포기하고 다시 열기', async ({ page }) => {
    await setup(page)
    const old = await disk(page)
    await giveUp(page, seat)
    const after = await disk(page)
    expect(after.slots).toEqual({ ...old.slots, [seat]: null })
    expect(after.profile).toEqual(old.profile)
    expect(after.local).toEqual({ ...old.local, legacyRun: seat === 1 ? null : old.local.legacyRun })
    expect(after.receipts).toHaveLength(old.receipts.length + 1)
    expect(after.receipts).toEqual(
      expect.arrayContaining([
        ...old.receipts,
        { key: ['fixture', 'dm' + seat, 'learning'], value: { forfeited: true } },
      ]),
    )
    await manage(page)
    await expect(btn(page, '등반 포기')).toBeDisabled()
  })
}
test('DM-06 실제 구판 원문과 2번 자리의 포기 분리', async ({ page }) => {
  const seed = sample()
  seed.slots[1] = null
  await setup(page, '/', seed)
  await giveUp(page, 2)
  expect((await disk(page)).local.legacyRun).toBe(seed.local.legacyRun)
  const previous = await disk(page)
  await giveUp(page, 1)
  const after = await disk(page)
  expect(after.local.legacyRun).toBeNull()
  expect(after.receipts).toEqual(previous.receipts)
})
test('DM-07·24 실제 20층 진입 저장, 복원, 포기와 다음 등반 최초 시험 권리', async ({ page }) => {
  const { profile, active } = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        "import {attendance094} from './tests/attendance094.ts';process.stdout.write(JSON.stringify(attendance094()))",
      ],
      { encoding: 'utf8' },
    ),
  )
  const seed = sample()
  seed.profile = profile
  seed.slots = { 1: active, 2: null }
  seed.receipts = []
  await setup(page, web, seed)
  await page.getByTestId('resume-run').click()
  await page.locator('.pin05[data-state=next]').first().click()
  await expect(page.getByTestId('end')).toBeEnabled()
  const exam = await disk(page)
  expect(exam.profile?.study?.firstExam094).toEqual([1])
  await manage(page)
  const data = await download(page)
  await upload(page, data)
  await confirmed(page, '불러오기')
  expect((await disk(page)).slots).toEqual(exam.slots)
  await giveUp(page, 1)
  const after = await disk(page)
  expect(after.profile).toEqual(exam.profile)
  expect(after.receipts).toEqual(
    expect.arrayContaining([
      ...exam.receipts,
      { key: [profile.profileId, active.runId, 'learning'], value: { forfeited: true } },
    ]),
  )
  await page.getByTestId('new-run').click()
  await expect(page.locator('.pin05[data-course]')).toHaveCount(3)
  expect(JSON.parse((await disk(page)).slots[1]!.raw!).firstExamDue094).toBe(false)
})
test('DM-08·23 이미 정산한 결과 재복원 후 누적 없음', async ({ page }) => {
  await setup(page)
  const result = await page.evaluate(async () => {
    const enginePath = '/src/run/engine.ts',
      devicePath = '/src/run/device.ts'
    const { advanceRun } = (await import(enginePath)) as typeof import('../src/run/engine')
    const { loadDevice, commitDevice } = (await import(devicePath)) as typeof import('../src/run/device')
    let d = await loadDevice()
    for (let i = 0; i < 30 && d.slot.state?.phase === 'BATTLE'; i++) {
      const run = d.slot.state
      const next = advanceRun(run, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: run.battle!.rev } })
      if (!next.ok) throw Error(next.error)
      d = (await commitDevice(d, next.state))!
    }
    return d.slot.state!.phase
  })
  expect(result).toBe('RESULT')
  await page.reload()
  await home(page)
  const old = await disk(page)
  await manage(page)
  await expect(btn(page, '등반 포기')).toBeDisabled()
  const data = await download(page)
  for (let n = 0; n < 2; n++) {
    if (n) await manage(page)
    await upload(page, data)
    await confirmed(page, '불러오기')
    await expect(page.getByTestId('resume-run')).toContainText('결과 보기')
    await page.getByTestId('gallery').click()
    await page.getByTestId('research-close').click()
    await page.getByTestId('resume-run').click()
    await page.getByTestId('home').click()
    const current = await disk(page)
    expect(current.profile).toEqual(old.profile)
    expect(current.receipts).toEqual(old.receipts)
  }
})
test('DM-09·14·22·25·26·27 취소와 재선택 · 단계 이동과 연속 입력', async ({ page }) => {
  await setup(page)
  const before = await disk(page)
  await manage(page)
  await btn(page, '등반 포기').click()
  await page.keyboard.press('Escape')
  await expect(btn(page, '등반 포기')).toBeFocused()
  await btn(page, '전체 초기화').click()
  const data = await download(page, '내보내기')
  await expect(page.getByRole('dialog')).toHaveAccessibleName('전체 초기화할까요?')
  await btn(page, '취소').click()
  await btn(page, '전체 초기화').click()
  await btn(page, '다음').dblclick()
  await expect(btn(page, '취소')).toBeFocused()
  await expect(btn(page, '모두 지우기')).toBeDisabled()
  await btn(page, '모두 지우기').evaluate((button) =>
    button.dispatchEvent(new MouseEvent('click', { bubbles: true })),
  )
  await page.keyboard.press('Escape')
  await btn(page, '전체 초기화').click()
  await btn(page, '다음').focus()
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(btn(page, '취소')).toBeFocused()
  await page.goBack()
  await expect(btn(page, '전체 초기화')).toBeVisible()
  await btn(page, '전체 초기화').click()
  await btn(page, '다음').click()
  await btn(page, '닫기').click()
  expect(await disk(page)).toEqual(before)
  const b: Backup = JSON.parse(data.toString())
  b.slots[2] = null
  const bytes = Buffer.from(JSON.stringify(b))
  await page.getByTestId('backup-file').setInputFiles([])
  await upload(page, bytes)
  await expect(page.locator('.data-loss')).toContainText('저장 2')
  await btn(page, '취소').click()
  expect(await disk(page)).toEqual(before)
  await upload(page, bytes)
  await confirmed(page, '불러오기')
  const after = await disk(page)
  expect(after.slots).toEqual(b.slots)
  expect(after.profile).toEqual(before.profile)
})
test('DM-13·15·16·17·18·19 다운로드 차단 및 손상된 파일은 쓰기 전 거절', async ({ page }) => {
  await setup(page)
  const before = await disk(page)
  await manage(page)
  const data = await download(page)
  await page.evaluate(() => {
    URL.createObjectURL = () => {
      throw Error('blocked')
    }
  })
  await btn(page, '저장 데이터 내보내기').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('내보내지 못했습니다')
  await expect(page.getByText('백업 다운로드를 요청했습니다.')).toHaveCount(0)
  const b: Backup = JSON.parse(data.toString())
  b.slots[2]!.rev++
  for (const body of [
    Buffer.from([0x80]),
    Buffer.from(before.slots[1]!.raw!),
    Buffer.from(JSON.stringify(b)),
  ]) {
    await page
      .getByTestId('backup-file')
      .setInputFiles({ name: 'problem.json', mimeType: 'application/json', buffer: body })
    await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
    expect(await disk(page)).toEqual(before)
  }
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('저장 2')
})

test('DM-32 로컬 용량 초과와 IDB 쓰기 중단은 원문 복구', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await setup(page)
  const old = await disk(page)
  await manage(page)
  const data = JSON.parse((await download(page)).toString()) as Backup
  data.local.prefs = { speed: 0 }
  await upload(page, Buffer.from(JSON.stringify(data)))
  for (const source of ['local', 'idb']) {
    await page.evaluate((source) => {
      if (source === 'local') {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (k, v) {
          if (k === 'daesongAscent.prefs.v1') {
            Storage.prototype.setItem = set
            throw new DOMException('Full', 'QuotaExceededError')
          }
          return set.call(this, k, v)
        }
      } else {
        const put = IDBObjectStore.prototype.put
        IDBObjectStore.prototype.put = function (...args) {
          if (args[1] === 'deviceGeneration') {
            IDBObjectStore.prototype.put = put
            this.transaction.abort()
            return {} as IDBRequest<IDBValidKey>
          }
          return put.apply(this, args)
        }
      }
    }, source)
    await btn(page, '불러오기').click()
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(
      '저장하지 못했습니다. 기존 기록은 유지됩니다.',
    )
    expect(await disk(page)).toEqual(old)
  }
  await page.reload()
  await home(page)
  expect(await disk(page)).toEqual(old)
  expect(errors).toEqual([])
})
test('DM-33 중단 전후 세 지점에서 강제 종료, 재시작과 복구 재시도', async ({ page, context }) => {
  await setup(page)
  const old = await disk(page)
  let tab = page
  for (const count of [0, 2, 4]) {
    // Emulate renderer termination after the durable prepare and 0, 2, or 4
    // synchronous local writes. No JS catch/finally of the writer gets to run.
    await tab.evaluate(
      ({ before, count }) =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open('daesongAscent')
          open.onsuccess = () => {
            const tx = open.result.transaction('profile', 'readwrite')
            tx.objectStore('profile').add(
              {
                id: 'cut',
                before,
                after: { legacyRun: null, legacyBattle: null, prefs: null, tutorial: null },
              },
              'localUndo',
            )
            tx.oncomplete = () => {
              open.result.close()
              for (const name of ['run', 'lab', 'prefs', 'tutorial'].slice(0, count))
                localStorage.removeItem('daesongAscent.' + name + '.v1')
              resolve()
            }
            tx.onabort = () => reject(tx.error)
          }
        }),
      { before: old.local, count },
    )
    await tab.close()
    tab = await context.newPage()
    if (count === 2)
      await tab.addInitScript(() => {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (key === 'daesongAscent.run.v1') {
            Storage.prototype.setItem = set
            throw Error('rollback blocked')
          }
          return set.call(this, key, value)
        }
      })
    await tab.goto('/')
    if (count === 2) {
      await expect(tab.getByRole('alert')).toContainText('기록을 복구하는 중')
      await expect(tab.getByTestId('new-run')).toHaveCount(0)
      await tab.getByRole('button', { name: '다시 시도' }).click()
    }
    await home(tab)
    expect(await disk(tab)).toEqual(old)
  }
  await manage(tab)
  await reset(tab)
  const blank = await disk(tab)
  await tab.close()
  const reopened = await context.newPage()
  await reopened.goto('/')
  await home(reopened)
  expect(await disk(reopened)).toEqual(blank)
  expect(blank.slots).toEqual({ 1: null, 2: null })
})
test('DM-09·34 확인 후 다른 탭이 저장 2나 설정을 변경하면 중단', async ({ page, context }) => {
  await setup(page)
  const other = await context.newPage()
  await other.goto('/')
  await home(other)
  for (const field of ['slots', 'local', 'profile']) {
    await manage(page)
    await btn(page, '등반 포기').click()
    const changed = await disk(other)
    if (field === 'slots') changed.slots[2] = null
    if (field === 'local') changed.local.prefs = '{"speed":0}'
    if (field === 'profile') {
      changed.profile!.rev++
      changed.profile!.study!.lp++
    }
    await disk(other, changed)
    await btn(page, '등반 포기').click()
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('다른 창에서 기록이 바뀌었습니다.')
    expect(await disk(page)).toEqual(changed)
    await confirmed(page, '다시 읽기')
  }
})
test('DM-35 동일한 백업 복원 뒤 브로드캐스트 없는 옛 탭도 쓰기 불가', async ({ page, context }) => {
  const data = sample()
  data.local.legacyRun = null
  await setup(page, '/', data)
  const other = await context.newPage()
  await other.addInitScript(() => {
    Object.defineProperty(window, 'BroadcastChannel', { value: undefined })
  })
  await other.goto('/')
  await home(other)
  await manage(page)
  const file = await download(page)
  await upload(page, file)
  await confirmed(page, '불러오기')
  const restored = await disk(page)
  expect(restored.generation).not.toBe(data.generation)
  const writes = await other.evaluate(async () => {
    const path = '/src/run/storage.ts'
    const { guardedWrite } = (await import(path)) as typeof import('../src/run/storage')
    const result = await Promise.allSettled(
      ['prefs', 'tutorial', 'lab', 'run'].map((name) =>
        guardedWrite(() => localStorage.setItem('daesongAscent.' + name + '.v1', 'stale')),
      ),
    )
    return result.map((r) => r.status)
  })
  expect(writes).toEqual(['rejected', 'rejected', 'rejected', 'rejected'])
  await other.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(other.getByTestId('stale-run')).toBeVisible()
  expect(await disk(page)).toEqual(restored)
})
test('DM-08·13·36 원본 단일 파일 및 손상된 프로필의 교체와 초기화', async ({ page }) => {
  await setup(page)
  await manage(page)
  const backup = await download(page)
  const damaged = sample()
  damaged.slots[1]!.raw = '{invalid'
  await disk(page, damaged)
  await page.reload()
  await expect(page.getByTestId('run-error')).toBeVisible()
  await manage(page)
  await expect(btn(page, '등반 포기')).toBeDisabled()
  const [single] = await Promise.all([page.waitForEvent('download'), btn(page, '원본 파일 저장').click()])
  expect(single.suggestedFilename()).toBe('daesong-run.json')
  await btn(page, '저장 데이터 내보내기').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('내보내지 못했습니다')
  for (const action of ['import', 'reset']) {
    damaged.profile!.study!.lp = -1
    await disk(page, damaged)
    await page.reload()
    await expect(page.getByTestId('profile-error')).toBeVisible()
    await manage(page)
    await expect(btn(page, '저장 데이터 내보내기')).toBeDisabled()
    await expect(btn(page, '현재 원본 파일 저장')).toBeVisible()
    expect((await disk(page)).profile).toEqual(damaged.profile)
    if (action === 'import') {
      await upload(page, backup)
      await confirmed(page, '불러오기')
      expect((await disk(page)).profile).toEqual(sample().profile)
    } else {
      await reset(page)
      expect((await disk(page)).profile?.study?.lp).toBe(0)
    }
  }
})

test('DM-08 저장을 사용하지 않는 전투실의 포기 잠금', async ({ page }) => {
  await setup(page)
  const before = await disk(page)
  await page.goto('/?classic')
  await page.getByTestId('resume').click()
  await expect(page.getByTestId('end')).toBeVisible()
  await manage(page)
  await expect(btn(page, '등반 포기')).toBeDisabled()
  await btn(page, '닫기').click()
  await page.getByTestId('home').click()
  await page.getByTestId('new-run').click()
  await page.getByTestId('guest-run').click()
  await expect(page.getByTestId('course-TE')).toBeVisible()
  await manage(page)
  await expect(btn(page, '등반 포기')).toBeDisabled()
  expect((await disk(page)).slots).toEqual(before.slots)
})
test('DM-14 파일 검사 취소 뒤 지연된 결과가 새 선택을 바꾸지 않음', async ({ page }) => {
  await setup(page)
  const old = await disk(page)
  await manage(page)
  const buffer = await download(page)
  const release = await page.evaluateHandle(() => {
    const read = File.prototype.arrayBuffer
    let release!: () => void
    const waiting = new Promise<void>((r) => {
      release = r
    })
    File.prototype.arrayBuffer = async function () {
      File.prototype.arrayBuffer = read
      await waiting
      return read.call(this)
    }
    return release
  })
  await page
    .getByTestId('backup-file')
    .setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer })
  await expect(page.getByText('백업을 확인하고 있습니다.')).toBeVisible()
  await btn(page, '취소').click()
  const b: Backup = JSON.parse(buffer.toString())
  b.slots[2] = null
  await upload(page, Buffer.from(JSON.stringify(b)))
  await release.evaluate((fn) => fn())
  await release.dispose()
  await expect(page.locator('.data-loss')).toContainText('저장 2')
  await btn(page, '취소').click()
  expect(await disk(page)).toEqual(old)
})
test('DM-32·33 커밋 이후 재조회 실패 시 이전 데이터로 되돌리지 않음', async ({ page }) => {
  await setup(page)
  await manage(page)
  await btn(page, '전체 초기화').click()
  await btn(page, '다음').click()
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      if (args[1] === 'deviceGeneration') {
        // This is the last put in the replacement. Fail only the next
        // profile read, after that transaction is no longer active.
        IDBObjectStore.prototype.put = put
        const get = IDBObjectStore.prototype.get
        IDBObjectStore.prototype.get = function (key) {
          if (this.name === 'profile' && key === 'current') {
            IDBObjectStore.prototype.get = get
            throw Error('read after commit')
          }
          return get.call(this, key)
        }
      }
      return put.apply(this, args)
    }
  })
  await btn(page, '모두 지우기').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('저장한 기록을 다시 읽어 주세요')
  const after = await disk(page)
  expect(after.slots).toEqual({ 1: null, 2: null })
  await confirmed(page, '다시 읽기')
  expect(await disk(page)).toEqual(after)
})

test.describe('360px 연속 입력', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } })
  test('DM-02·27 연속 터치와 Space 반복이 전체 초기화를 확정하지 않는다', async ({ page }) => {
    await setup(page, web)
    const original = await disk(page)
    await manage(page)
    await btn(page, '전체 초기화').tap()
    const next = await btn(page, '다음').boundingBox()
    if (!next) throw Error('다음 위치')
    const tap = () => page.touchscreen.tap(next.x + next.width / 2, next.y + next.height / 2)
    await tap()
    await tap()
    if (await btn(page, '취소').isVisible()) await btn(page, '취소').tap()
    await expect(btn(page, '전체 초기화')).toBeVisible()
    await btn(page, '전체 초기화').tap()
    await btn(page, '다음').focus()
    await page.keyboard.down('Space')
    await page.keyboard.down('Space')
    await page.keyboard.up('Space')
    await expect(btn(page, '취소')).toBeFocused()
    await btn(page, '취소').tap()
    expect(await disk(page)).toEqual(original)
  })
})
