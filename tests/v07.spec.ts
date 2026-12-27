import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import type { Run07 } from '../src/run'
import { install, read, type Save } from './device-checkpoint'

// Replayable device snapshots, from a single regular run with no floor jumps.
function checkpoints(): Record<string, Save> {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        '--input-type=module',
        '-e',
        `
 import {route07,profile07} from './tests/route07.ts'
 import {exportRun} from './src/run/index.ts'
 import {settlement} from './src/run/profile.ts'
 const saves={}
 let previous,profile=profile07()
 route07(42,s=>{
   if(previous){
     const {floor,phase,battle,runId,rev,milestones}=previous
     if ((phase==='BATTLE'&&s.phase!=='BATTLE'&&[80,99,100].includes(floor))||(phase==='PROJECT'&&floor===97)){
       const cmd=s.commands.at(-1)
       saves[floor]={profile,active:{raw:exportRun(previous),rev,runId},milestones,id:battle?battle.cards[cmd.command.uid].id:cmd.uid}
     }
     profile=settlement(profile,previous,s).profile
   }
   previous=s
 })
 process.stdout.write(JSON.stringify(saves))`,
      ],
      { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 },
    ),
  )
}

test(
  '심화·81층 첫 손과 마지막 자습, 두 시험 사이의 예약과 졸업장 복구',
  { tag: '@smoke' },
  async ({ page }) => {
    const saves = checkpoints()
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    const click = (id: string) => page.getByTestId(id).click()
    const resume = async () => {
      await page.reload()
      await click('resume-run')
    }
    const play = async (floor: number) => {
      const save = saves[floor]
      await install(page, save)
      await page
        .locator('.hand .card[data-id="' + save.id + '"]')
        .first()
        .dblclick()
    }
    await page.goto('/')
    await expect(page.getByTestId('gallery')).toBeEnabled()
    await play(80)
    await page.locator('[data-testid^=relic-]').first().click()
    await expect(page.locator('.major07 [data-course]')).toHaveCount(5)
    await click('major-AR')
    await click('method-contest')
    await click('confirm-major')
    await expect(page.locator('[data-testid^=prize-]').first()).toBeVisible()
    const offer = (await read<Run07>(page)).run.majorOffer!
    await resume()
    await click('prize-' + offer.cards[0].id)
    await expect(page.locator('[data-sprite=lateSheets]').first()).toBeVisible()
    const intro = await read<Run07>(page)
    expect(intro.run.battle!.hand).toContain(offer.newUid)
    expect(intro.run.bellSubjects).toEqual(['MU', 'AR'])
    expect(intro.profile.xp).toMatchObject({ MA: 18, AR: 18 })
    await install(page, saves[97])
    await page.getByRole('button', { name: '강화', exact: true }).click()
    await click('pick-' + saves[97].id)
    await expect(page.getByRole('heading', { name: '마지막 자습' })).toBeVisible()
    await resume()
    await page.getByRole('button', { name: '건너뛰기' }).click()
    await page.locator('.pin05:enabled').click()
    await expect(page.locator('[data-sprite=gradeHead]').first()).toBeVisible()
    await play(99)
    await expect(page.getByTestId('skip-bell')).toBeVisible()
    const uid = (await read<Run07>(page)).run.deck.find((c) => c.id === 'MA_AR')!.uid
    await click('pick-' + uid)
    await page.locator('.pin05:enabled').click()
    await expect(page.locator('[data-sprite=lastBell]').first()).toBeVisible()
    expect((await read<Run07>(page)).run.battle!.hand).toContain(uid)
    await play(100)
    const diploma = page.getByTestId('graduation')
    await expect(diploma).toContainText('미술 심화')
    const won = await read<Run07>(page)
    expect(won.profile).toMatchObject({ graduations: 1, graduated: ['AR'], xp: saves[100].profile.xp })
    expect(won.keys).toContainEqual([won.profile.profileId, won.run.runId, 100, 'graduated'])
    expect(won.run.lastPlayed?.id).toBe(saves[100].id)
    await expect(diploma.locator('.window07')).toBeVisible()
    await page.setViewportSize({ width: 360, height: 800 })
    await resume()
    await expect(diploma).toContainText('졸업 1회')
    await expect(diploma.locator('img')).toHaveJSProperty('complete', true)
    expect(await diploma.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await click('run-deck')
    await expect(page.locator('.list05 [data-card-art=MA_AR]').first()).toBeVisible()
    expect(await read<Run07>(page)).toEqual(won)
    expect(errors).toEqual([])
  },
)
