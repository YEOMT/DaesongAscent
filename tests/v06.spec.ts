import { install, read, type Save } from './device-checkpoint'
import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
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
 import {settlement,fullXp06} from './src/run/profile.ts'
 const saves=[]
 let previous,profile=profile06()
 route06(42,s=>{
   if(previous){
     const update=settlement(profile,previous,s)
     if(update.milestones.length===2){
       const command=s.commands.at(-1).command
       const id=previous.battle.cards[command.uid].id
       // v0.6 device profiles predate all four new subjects and graduation.
       const legacy={...profile,xp:fullXp06(profile.xp)}
       delete legacy.graduations
       delete legacy.graduated
       saves.push({profile:legacy,active:{raw:exportRun(previous),rev:previous.rev,runId:s.runId},milestones:previous.milestones,id})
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
    expect(awarded.profile.xp).toMatchObject({ MA: 18, AR: 16, HI: 0, HO: 0, ET: 0, SO: 0 })
    expect(awarded.profile).toMatchObject({ graduated: [], graduations: 0 })
    expect(before.profile.rev).toBe(intro.profile.rev + 1)
    expect(awarded.profile.rev).toBe(before.profile.rev + 1)
    expect(awarded.keys).toContainEqual([awarded.profile.profileId, 'migration', '0.9.2'])
    expect(awarded.keys).toHaveLength(8 + 1)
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
    const migrated = await read(page)
    expect(migrated.profile.rev).toBe(exam.profile.rev + 1)
    await play(exam)
    await expect(page.getByRole('heading', { name: '80층 수료' })).toBeVisible()
    const result = await read(page)
    expect(result.profile.xp).toMatchObject({ MA: 18, AR: 18 })
    expect(result.profile.rev).toBe(migrated.profile.rev + 1)
    expect(result.profile).toMatchObject({ graduated: [], graduations: 0 })
    expect(result.keys).toContainEqual([result.profile.profileId, 'migration', '0.9.2'])
    expect(result.keys).toHaveLength(10 + 1)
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
