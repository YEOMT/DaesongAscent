import { test, expect } from '@playwright/test'
import type { Backup } from '../src/run/backup'
import {
  web,
  portable,
  btn,
  disk,
  setup,
  manage,
  geometry,
  download,
  upload,
  confirmed,
  reset,
  home,
} from './dataTools'
for (const [kind, url, width] of [
  ['web', web, 1366],
  ['portable', portable, 360],
] as const) {
  test.describe('DM ' + kind, () => {
    test.use({ viewport: { width, height: 800 }, hasTouch: width === 360, reducedMotion: 'reduce' })
    test('DM-01·02·11·12·21·28·31·37·38 두 슬롯 실제 왕복과 교차 복원', async ({ page, context }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await setup(page, url)
      await page.evaluate(async () => {
        localStorage.setItem('otherapp', 'kept')
        localStorage.setItem('daesongAscent.extra', 'sibling')
        sessionStorage.setItem('otherapp', 'open')
        await new Promise<void>((resolve, reject) => {
          const open = indexedDB.open('otherapp', 1)
          open.onupgradeneeded = () => open.result.createObjectStore('shared').put('safe', 'example')
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            open.result.close()
            resolve()
          }
        })
        if ('caches' in window && location.protocol !== 'file:') await caches.open('otherapp')
      })
      const old = await disk(page)
      await page.getByTestId('slot-2').click()
      await manage(page)
      await expect(page.getByTestId('data-slot-2')).toHaveAttribute('aria-current', 'true')
      await geometry(page, kind + '-menu')
      if (width === 360) {
        await page.setViewportSize({ width: 640, height: 360 })
        await geometry(page, 'dm-wide')
        await btn(page, '전체 초기화').tap()
        await btn(page, '취소').tap()
        await page.setViewportSize({ width: 360, height: 800 })
      }
      const data = await download(page)
      const backup: Backup = JSON.parse(data.toString())
      expect(backup.slots).toEqual(old.slots)
      expect(backup.profile).toEqual(old.profile)
      expect(backup.receipts).toEqual(old.receipts)
      expect(backup.local).toEqual({ ...old.local, legacyRun: null, prefs: JSON.parse(old.local.prefs!) })
      await reset(page)
      const blank = await disk(page)
      expect(blank.profile?.profileId).not.toBe(old.profile?.profileId)
      expect(blank.profile?.study).toMatchObject({
        owned: ['mind', 'KO', 'EN', 'MA', 'SO', 'SC'],
        lp: 0,
        rp: 0,
        firstExam094: [],
        discoveries: [],
        claimed: [],
      })
      expect(blank.slots).toEqual({ 1: null, 2: null })
      expect(blank.receipts).toEqual([])
      expect(Object.values(blank.local)).toEqual([null, null, null, null])
      expect(await page.evaluate(() => localStorage.getItem('otherapp'))).toBe('kept')
      if (url === web) expect(await page.evaluate(() => caches.has('otherapp'))).toBe(true)
      expect(
        await page.evaluate(() => [
          localStorage.getItem('daesongAscent.extra'),
          sessionStorage.getItem('otherapp'),
        ]),
      ).toEqual(['sibling', 'open'])
      expect(
        await page.evaluate(
          () =>
            new Promise<string>((resolve, reject) => {
              const open = indexedDB.open('otherapp', 1)
              open.onerror = () => reject(open.error)
              open.onsuccess = () => {
                const request = open.result.transaction('shared').objectStore('shared').get('example')
                request.onsuccess = () => resolve(request.result)
                open.result.close()
              }
            }),
        ),
      ).toBe('safe')
      await page.reload()
      await home(page)
      await expect(page.getByTestId('slot-1')).toHaveAttribute('aria-pressed', 'true')
      await page.getByTestId('settings').click()
      await expect(btn(page, '2×')).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('checkbox', { name: '모션 줄이기' })).toBeChecked()
      await page.getByTestId('data-management').click()
      await upload(page, data)
      await geometry(page, kind + '-compare')
      await confirmed(page, '불러오기')
      await page.reload()
      await home(page)
      const restored = await disk(page)
      expect(restored).toEqual({
        ...old,
        generation: expect.any(String),
        local: { ...old.local, legacyRun: null },
      })
      expect(restored.profile?.study?.owned).toContain('PE')
      await page.getByTestId('resume-run').click()
      await expect(page.locator('.hand .card')).toHaveCount(5)
      await manage(page)
      await expect(page.getByTestId('data-slot-1')).toHaveAttribute('aria-current', 'true')
      await page.keyboard.press('1')
      await page.keyboard.press('e')
      expect(await disk(page)).toEqual(restored)
      await btn(page, '닫기').click()
      await page.getByTestId('home').click()
      await page.getByTestId('slot-2').click()
      await page.getByTestId('resume-run').click()
      await expect(page.locator('[data-testid^="reward-"]').first()).toBeVisible()
      const target = await context.newPage()
      await target.goto(url === web ? portable : web)
      await home(target)
      await manage(target)
      await upload(target, data)
      await confirmed(target, '불러오기')
      expect(await disk(target)).toEqual({ ...restored, generation: expect.any(String) })
      expect(await disk(page)).toEqual(restored)
      expect(errors).toEqual([])
    })
  })
}
