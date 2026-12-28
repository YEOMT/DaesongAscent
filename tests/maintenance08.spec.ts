import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { install, type Save } from './device-checkpoint'

test('08 · 19층 제거 확인과 취소, 20층 시험까지 한 번만 처리한다', async ({ page }) => {
  // Reconstruct an actual save with the same game commands used by the balance run.
  const checkpoint: Save = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        `
    import {climb08,groups08} from './scripts/balance08.ts'
    import {blankProfile,exportRun} from './src/run/index.ts'
    import {blankStudy08} from './src/run/study08.ts'
    const profile={...blankProfile('simulation'),study:{...blankStudy08(),owned:groups08[0]}}
    let active
    climb08(2,0,'defend',s=>{
      if (s.floor===19&&s.phase==='MAINTENANCE'&&!active) active={raw:exportRun(s),runId:s.runId,rev:s.rev}
    })
    process.stdout.write(JSON.stringify({profile,active,milestones:[]}))
  `,
      ],
      { encoding: 'utf8' },
    ),
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByTestId('gallery')).toBeEnabled()
  await install(page, checkpoint)
  await page.getByRole('button', { name: '카드 제거' }).click()
  const card = page.locator('.list05 [data-testid^="pick-"]').first()
  const uid = (await card.getAttribute('data-testid'))!.slice(5)
  const confirm = page.getByTestId('confirm-edit')
  await card.click()
  await expect(confirm).toHaveText('예')
  await expect(page.getByText('제거하시겠습니까?')).toBeVisible()
  await expect(card).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '아니오' }).click()
  await expect(confirm).toHaveCount(0)
  await card.click()
  await expect(confirm).toBeVisible()
  await page.goBack()
  await expect(confirm).toHaveCount(0)
  await card.click()
  await confirm.click()
  await expect(page.locator('.route05')).toBeVisible()
  const updated = await page.evaluate(
    () =>
      new Promise<{ rev: number; deck: { uid: string }[] }>((resolve, reject) => {
        const req = indexedDB.open('daesongAscent')
        req.onsuccess = () => {
          const db = req.result
          const get = db.transaction('activeRun').objectStore('activeRun').get('current')
          get.onsuccess = () => {
            resolve(JSON.parse(get.result.raw))
            db.close()
          }
          get.onerror = () => reject(get.error)
        }
        req.onerror = () => reject(req.error)
      }),
  )
  expect(updated.rev).toBe(checkpoint.active.rev + 1)
  expect(updated.deck.some((c) => c.uid === uid)).toBe(false)
  await page.locator('.pin05:enabled').first().click()
  await expect(page.getByTestId('end')).toBeVisible()
  await expect(page.locator('.battle')).toBeVisible()
  await page.getByTestId('end').click()
  await expect(page.locator('.turn')).toHaveText('2턴')
  await expect(page.locator('.exam-hint08')).toContainText('실제 지불 0/4')
  await expect(page.locator('.exam-hint08')).toContainText('다음 턴 성공 8 · 실패 22')
  if (process.env.CAPTURE08)
    await page.evaluate(async () => {
      await document.fonts.ready
      const urls = new Set(
        [...document.querySelectorAll('.battle image')].map((n) => n.getAttribute('href')).filter(Boolean),
      )
      await Promise.all(
        [...urls].map((url) => {
          const image = new Image()
          image.src = url!
          return image.decode()
        }),
      )
    })
  if (process.env.CAPTURE08) await page.screenshot({ path: 'docs/verification/v0.8.0/exam20.png' })
})
