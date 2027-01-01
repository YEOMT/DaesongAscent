import { execFileSync } from 'node:child_process'
import type { Profile, Run04 } from '../src/run'
import { test, expect, type Page } from '@playwright/test'

async function look(page: Page, name: string) {
  if (!process.env.TERM_LOOK) return
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: '.local-tools/04-' + name + '.png', animations: 'disabled' })
}
test('정규 기술 · 첫 짝꿍과 직접 버리기, 연구점 보존', { tag: '@smoke' }, async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('daesongAscent.tutorial.v1', 'done')
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 0, reduced: true, masterMuted: true, shake: false }),
    )
  })
  const click = (id: string) => page.getByTestId(id).click({ timeout: 5000 })
  const card = (id: string) => page.locator('.hand .card[data-id=' + id + ']').first()
  const idle = async () => expect(page.locator('[data-busy=true]')).toHaveCount(0)
  const pen = async () => {
    await card('BA01').dblclick({ timeout: 4000 })
    await idle()
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/?classic')
  await expect(page.locator('img.mint-title-art')).toBeInViewport()
  // New climbs use 07. Resume a real, unmodified four-subject enrollment.
  const snapshot = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        `
    import {start04,blankProfile,exportRun} from './src/run/index.ts'
    const profile=blankProfile('old-school')
    profile.xp={EN:0,SC:0,TE:0,PE:0}
    const s=start04(3,'old-run',profile)
    process.stdout.write(JSON.stringify({profile,active:{rev:0,runId:s.runId,raw:exportRun(s)}}))
  `,
      ],
      { encoding: 'utf8' },
    ),
  ) as { profile: Profile; active: { rev: number; raw: string; runId: string } }
  await expect(page.getByTestId('gallery')).toBeEnabled()
  await page.evaluate(
    ({ profile, active }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('daesongAscent')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction(['activeRun', 'profile'], 'readwrite')
          tx.objectStore('profile').put(profile, 'current')
          tx.objectStore('activeRun').put(active, 'current')
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
    snapshot,
  )
  await page.reload()
  for (const step of ['resume-run', 'course-TE', 'enroll']) await click(step)
  await expect(page.locator('[data-offer]')).toHaveCount(3)
  await look(page, 'course')
  await click('starter-TE11')
  await expect(card('TE11').locator('[data-kind=BLOCK]')).toBeVisible()
  const initialHand = await page.locator('.hand .card').count()
  await pen()
  await expect(page.locator('.hand .card')).toHaveCount(initialHand - 1)
  await pen()
  await card('TE11').click()
  await card('BA02').click()
  await idle()
  await click('end')
  await idle()
  await expect(page.locator('.turn')).toHaveText('2턴')
  await pen()
  await pen()
  await click('end')
  await idle()
  await expect(page.locator('.turn')).toHaveText('3턴')
  await pen()
  await pen()
  await expect(page.locator('[data-offer]').first()).toHaveAttribute('data-offer', 'TE14')
  await look(page, 'partner')
  await page.reload()
  await click('resume-run')
  await click('reward-TE14')
  await expect(page.locator('main[data-phase="MAP"]')).toBeVisible()
  await click('enter-battle')
  await expect(page.locator('.room-label')).toContainText('4교시')
  await expect(card('TE14')).toBeVisible()
  await expect(card('TE11')).toBeVisible()
  await expect(card('TE14').locator('.effects')).toContainText('7 피해')
  await look(page, 'direct')
  await page.setViewportSize({ width: 360, height: 800 })
  await card('TE11').click()
  await expect(card('TE14').locator('.effects')).toContainText('모두에게 5 피해')
  await page.keyboard.press('Escape')
  await expect(card('TE14').locator('.effects')).toContainText('7 피해')
  await card('TE14').scrollIntoViewIfNeeded()
  await look(page, 'mobile')
  await card('TE11').click()
  await expect(card('TE14').locator('.effects')).toContainText('모두에게 5 피해')
  await card('TE14').scrollIntoViewIfNeeded()
  await look(page, 'scrap')
  await card('TE14').click()
  await idle()
  await expect(page.locator('.player .block')).toContainText('7')
  await expect(page.locator('.hand .card')).toHaveCount(4)
  await expect(card('TE14')).toHaveCount(0)
  await look(page, 'discarded')
  await click('home')
  await click('gallery')
  await click('gallery-TE')
  const gallery = page.getByTestId('collection')
  await expect(gallery).toContainText('기술 연구점 1 / 18')
  await expect(gallery.locator('[data-locked=false]')).toHaveCount(14)
  await expect(page.getByTestId('entry-TE15')).toContainText('1점 더')
  await page.setViewportSize({ width: 820, height: 960 })
  await look(page, 'book')
  await click('entry-TE14')
  await expect(page.getByRole('dialog').last()).toContainText('10 피해')
  await look(page, 'comparison')
  await page.keyboard.press('Escape')
  await click('legends')
  // Keep the legacy 36 and the new 12 on the same shelf. Intern items have a separate tab.
  const rows = gallery.locator('[data-entry]')
  await expect(rows).toHaveCount(48)
  await expect(gallery.locator('[data-locked=false]')).toHaveCount(24)
  await expect(gallery.locator('[data-locked=true]')).toHaveCount(24)
  for (const start of [37, 40, 43, 46]) {
    await expect(page.getByTestId('entry-R' + start)).toHaveAttribute('data-locked', 'false')
    for (const n of [start + 1, start + 2])
      await expect(page.getByTestId('entry-R' + n)).toHaveAttribute('data-locked', 'true')
  }
  await look(page, 'relic')
  await click('intern-gallery')
  await expect(gallery.locator('[data-entry^="SP_"]')).toHaveCount(12)
  await click('fusion-gallery')
  await expect(rows).toHaveCount(66)
  await expect(page.getByTestId('entry-HI_EN')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('20교시 · 마지막 타격 후 연구점·기념품을 한 번만 저장하고 두 번째 수강으로 이동', async ({ page }) => {
  // Generate the turn before the gift by replaying ordinary, legal commands.
  const stored = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        `
import {walk03,take03} from './tests/term-path.ts'
import {start04,blankProfile,applyRun,exportRun} from './src/run/index.ts'
import {settlement} from './src/run/profile.ts'
let p=blankProfile(process.argv[1]),s=start04(3,'exam',p)
while(s.phase!=='EXAM_GIFT'){
 s=walk03(s,v=>['REWARD','EXAM_GIFT','RESULT'].includes(v.phase))
 if(s.phase==='RESULT')throw Error('시험 통과 실패')
 if(s.phase==='REWARD')s=take03(s,{kind:'REWARD',offerId:s.offer.id,card:s.period===1?s.offer.cards[0]:null})
}
const commands=s.commands
s=start04(3,'exam',p)
for(const c of commands.slice(0,-1)){
 const t=applyRun(s,c).state
 p=settlement(p,s,t).profile
 s=t
}
process.stdout.write(JSON.stringify({profile:p,active:{raw:exportRun(s),runId:s.runId,rev:s.rev}}))
 `,
        'exam-profile',
      ],
      { encoding: 'utf8' },
    ),
  ) as { profile: Profile; active: { raw: string; runId: string; rev: number } }
  await page.goto('/?classic')
  const click = (id: string) => page.getByTestId(id).click({ timeout: 6000 })
  await expect(page.getByTestId('gallery')).toBeEnabled()
  await page.evaluate(
    ({ profile, active }) =>
      new Promise<void>((resolve, reject) => {
        localStorage.setItem(
          'daesongAscent.prefs.v1',
          JSON.stringify({ speed: 0, reduced: true, masterMuted: true, shake: false }),
        )
        const opening = indexedDB.open('daesongAscent')
        opening.onsuccess = () => {
          const db = opening.result
          const tx = db.transaction(['activeRun', 'profile', 'receipts'], 'readwrite')
          tx.objectStore('activeRun').put(active, 'current')
          tx.objectStore('profile').put(profile, 'current')
          tx.objectStore('receipts').add({ points: 1 }, [profile.profileId, active.runId, 1, 'TE'])
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
        opening.onerror = () => reject(opening.error)
      }),
    stored,
  )
  const read = () =>
    page.evaluate(
      (stored) =>
        new Promise<{ run: Run04; profile: Profile; count: number; migration: unknown }>(
          (resolve, reject) => {
            const request = indexedDB.open('daesongAscent')
            request.onerror = () => reject(request.error)
            request.onsuccess = () => {
              const db = request.result,
                tx = db.transaction(['activeRun', 'profile', 'receipts'])
              const profile = tx.objectStore('profile').get('current'),
                active = tx.objectStore('activeRun').get('current'),
                count = tx.objectStore('receipts').count(),
                migration = tx.objectStore('receipts').get([stored.profile.profileId, 'migration', '0.9.2'])
              tx.oncomplete = () => {
                db.close()
                resolve({
                  run: JSON.parse(active.result.raw),
                  profile: profile.result,
                  count: count.result,
                  migration: migration.result,
                })
              }
              tx.onabort = () => reject(tx.error)
            }
          },
        ),
      stored,
    )
  await page.reload()
  await click('resume-run')
  await page.locator('.hand [data-uid=r001]').dblclick({ timeout: 6000 })
  const gifts = page.locator('[data-testid^="relic-R"]')
  await expect(gifts).toHaveCount(2)
  const before = await read()
  expect(before.run.phase).toBe('EXAM_GIFT')
  expect(before.run.unlockedCardIds).not.toContain('TE15')
  expect(before.profile.xp.TE).toBe(3)
  expect(before.profile.newlyAvailable).toEqual(['TE15', 'TE16'])
  expect(before.migration).toEqual({ origin: 'legacy', pe: true, ho: false, refund: 0, so19: false })
  expect(before.count).toBe(2 + 1)
  await page.reload()
  await click('resume-run')
  await expect(gifts).toHaveCount(2)
  await look(page, 'gift')
  const id = before.run.relicOffer[0]
  await click('relic-' + id)
  await expect(page.getByTestId('course-EN')).toBeVisible()
  const after = await read()
  expect(after.migration).toEqual(before.migration)
  expect(after.count).toBe(2 + 1)
  expect(after.run.phase).toBe('ENROLL')
  expect(after.run.relics.filter((v) => v === id)).toHaveLength(1)
  expect(after.run.won).toBe(before.run.won)
  await click('home')
  await click('gallery')
  await click('gallery-TE')
  await expect(page.getByTestId('entry-TE15')).toContainText('새로 열림')
  await click('entry-TE15')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('entry-TE15')).not.toContainText('새로 열림')
  expect((await read()).profile.newlyAvailable).toEqual(['TE15', 'TE16'])
  await page.keyboard.press('Escape')
  await click('new-run')
  await click('create-run')
  await expect(page.getByTestId('course-TE')).toBeVisible()
  expect((await read()).run.unlockedCardIds).toContain('TE15')
})
