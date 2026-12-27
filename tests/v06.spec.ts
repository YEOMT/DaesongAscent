import { execFileSync } from 'node:child_process'
import { expect, test, type Page } from '@playwright/test'
import type { Profile, Run06 } from '../src/run'

type Save = {
  profile: Profile
  active: { raw: string; rev: number; runId: string }
  milestones: Run06['milestones']
  id: string
}

// Keep only the final input before each award. Real commands produce the run,
// previous receipts and unlock queue without a product-side debug entry point.
function checkpoints(): Save[] {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        `
 import {route06,profile06} from './tests/route06.ts'
 import {exportRun} from './src/run/index.ts'
 import {settlement} from './src/run/profile.ts'
 const saves=[]
 let previous,profile=profile06()
 route06(42,s=>{
   if(previous){
     const update=settlement(profile,previous,s)
     if(update.milestones.length===2){
       const command=s.commands.at(-1).command
       const id=previous.battle.cards[command.uid].id
       saves.push({profile,active:{raw:exportRun(previous),rev:previous.rev,runId:s.runId},milestones:previous.milestones,id})
     }
     profile=update.profile
   }
   previous=s
 })
 process.stdout.write(JSON.stringify(saves))
 `,
      ],
      { encoding: 'utf8' },
    ),
  )
}
async function install(page: Page, save: Save, collision = false) {
  await page.evaluate(
    ({ save, collision }) =>
      new Promise<void>((resolve, reject) => {
        const { profile, active, milestones } = save
        localStorage.setItem(
          'daesongAscent.prefs.v1',
          JSON.stringify({ speed: 0, reduced: true, masterMuted: true, shake: false }),
        )
        const request = indexedDB.open('daesongAscent')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction(['profile', 'activeRun', 'receipts'], 'readwrite')
          tx.objectStore('activeRun').put(active, 'current')
          tx.objectStore('profile').put(profile, 'current')
          const receipts = tx.objectStore('receipts')
          receipts.clear()
          for (const { subject, period, points } of milestones)
            receipts.add({ points }, [profile.profileId, active.runId, period, subject])
          if (collision) receipts.add({ points: 1 }, [profile.profileId, active.runId, 61, 'AR'])
          tx.onabort = () => reject(tx.error)
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
        }
      }),
    { save, collision },
  )
  await page.reload()
  await page.getByTestId('resume-run').click()
}
async function read(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ profile: Profile; run: Run06; receipts: { points: number }[]; keys: IDBValidKey[] }>(
        (resolve, reject) => {
          const request = indexedDB.open('daesongAscent')
          request.onerror = () => reject(request.error)
          request.onsuccess = () => {
            const db = request.result
            const tx = db.transaction(['profile', 'receipts', 'activeRun'])
            const profile = tx.objectStore('profile').get('current')
            const active = tx.objectStore('activeRun').get('current')
            const keys = tx.objectStore('receipts').getAllKeys()
            const receipts = tx.objectStore('receipts').getAll()
            tx.onabort = () => reject(tx.error)
            tx.oncomplete = () => {
              db.close()
              resolve({
                profile: profile.result,
                run: JSON.parse(active.result.raw),
                receipts: receipts.result,
                keys: keys.result,
              })
            }
          }
        },
      ),
  )
}

test(
  '61·80층 승리와 양쪽 연구점은 한 번에 저장하고 영수증 충돌 시 모두 되돌린다',
  { tag: '@smoke' },
  async ({ page }) => {
    const [intro, exam] = checkpoints()
    const play = (save: Save) =>
      page
        .locator('.hand .card[data-id="' + save.id + '"]')
        .first()
        .dblclick()
    await page.goto('/')
    await expect(page.getByTestId('gallery')).toBeEnabled()
    await install(page, intro, true)
    const before = await read(page)
    await play(intro)
    await expect(page.getByTestId('retry-save')).toBeVisible()
    expect(await read(page)).toEqual(before)
    await install(page, intro)
    await play(intro)
    await expect(page.getByTestId('accept-61')).toHaveText('건너뛰기')
    const awarded = await read(page)
    expect(awarded.profile.xp).toMatchObject({ MA: 18, AR: 16 })
    expect(awarded.profile.rev).toBe(intro.profile.rev + 1)
    expect(awarded.keys).toHaveLength(8)
    expect(awarded.run.unlockedCardIds).not.toContain('MA20')
    expect(awarded.profile.newlyAvailable).toContain('MA20')
    const card = awarded.run.reward61!.cards[0]
    await page.getByTestId('reward-' + card.id).click()
    await expect(page.getByTestId('accept-61')).toHaveText('1장 받기')
    await page.reload()
    await page.getByTestId('resume-run').click()
    await expect(page.getByTestId('reward-' + card.id)).toHaveAttribute('aria-pressed', 'true')
    await page.getByTestId('accept-61').click()
    await expect(page.locator('.level05')).toHaveCount(20)
    const accepted = await read(page)
    expect(accepted.run.reservedUids).toEqual([card.uid])
    expect(accepted.run.deck).toHaveLength(awarded.run.deck.length + 1)
    expect(accepted.profile).toEqual(awarded.profile)
    await install(page, exam)
    await play(exam)
    await expect(page.getByRole('heading', { name: '80층 수료' })).toBeVisible()
    const result = await read(page)
    expect(result.profile.xp).toMatchObject({ MA: 18, AR: 18 })
    expect(result.profile.rev).toBe(exam.profile.rev + 1)
    expect(result.keys).toHaveLength(10)
    for (const [k, points] of [
      ['MA', 0],
      ['AR', 2],
    ] as const) {
      const index = result.keys.findIndex((row) => Array.isArray(row) && row[2] === 80 && row[3] === k)
      expect(result.receipts[index]).toEqual({ points })
    }
    await page.reload()
    await page.getByTestId('resume-run').click()
    await expect(page.getByTestId('research-result')).toContainText('미술 연구점 18 / 18')
    expect(await read(page)).toEqual(result)
  },
)
