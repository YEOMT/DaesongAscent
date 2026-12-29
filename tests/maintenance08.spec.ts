import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import type { Run08 } from '../src/run'
import { install, read, type Save } from './device-checkpoint'

let checkpoint: Save
let before: Run08
test.beforeAll(() => {
  // Reconstruct an actual save with the same game commands used by the balance run.
  checkpoint = JSON.parse(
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
  before = JSON.parse(checkpoint.active.raw)
  expect(before.deck.slice(0, 3).map((c) => c.id)).toEqual(['BA01', 'BA01', 'BA01'])
})

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByTestId('gallery')).toBeEnabled()
  await install(page, checkpoint)
})

test('08 · 19층 제거 확인과 취소, 20층 시험까지 한 번만 처리한다', async ({ page }) => {
  await page.getByRole('button', { name: '카드 제거' }).click()
  const cards = before.deck.slice(0, 3).map((c) => page.getByTestId('pick-' + c.uid))
  const names = await Promise.all(cards.map((c) => c.locator(':scope > span:last-child > b').textContent()))
  expect(new Set(names).size).toBe(1)
  expect(names[0]).not.toMatch(/r00\d|사본|\d+번/)
  const card = cards[1]
  const uid = before.deck[1].uid
  const confirm = page.getByTestId('confirm-edit')
  await card.click()
  await expect(confirm).toHaveText('예')
  await expect(page.getByText('제거하시겠습니까?')).toBeVisible()
  await expect(page.getByRole('dialog', { name: '제거하시겠습니까?' }).getByRole('button')).toHaveText([
    '예',
    '아니오',
  ])
  await expect(card).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.list05 [aria-pressed="true"]')).toHaveCount(1)
  await expect(card).toHaveCSS('outline-style', 'solid')
  expect(await card.evaluate((b) => getComputedStyle(b).backgroundColor)).not.toBe(
    await cards[0].evaluate((b) => getComputedStyle(b).backgroundColor),
  )
  await page.getByRole('button', { name: '아니오' }).click()
  await expect(confirm).toHaveCount(0)
  await card.click()
  await expect(confirm).toBeVisible()
  await page.goBack()
  await expect(confirm).toHaveCount(0)
  await card.click()
  await confirm.click()
  await expect(page.locator('.route05')).toBeVisible()
  const { run: updated } = await read<Run08>(page)
  expect(updated.rev).toBe(checkpoint.active.rev + 1)
  expect(updated.deck).toEqual(before.deck.filter((c) => c.uid !== uid))
  await page.reload()
  await page.getByTestId('resume-run').click()
  await page.locator('.pin05:enabled').first().click()
  await expect(page.getByTestId('end')).toBeVisible()
  await expect(page.locator('.battle')).toBeVisible()
  await page.getByTestId('end').click()
  await expect(page.locator('.turn')).toHaveText('2턴')
  await expect(page.locator('.meter081 b')).toHaveText('0/4')
  await expect(page.locator('.meter081 [data-cell="off"]')).toHaveCount(4)
  await expect(page.locator('.next081 b')).toHaveText('22')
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

// One maintenance action per visit. Replay the same legal save for the other two physical cards.
for (const action of ['강화', '보스전 첫 손패에 넣기']) {
  test(`08 · 같은 카드 중 하나만 ${action} 후 이어하기`, async ({ page }) => {
    const reserve = action !== '강화'
    const uid = before.deck[reserve ? 2 : 0].uid
    await page.getByRole('button', { name: action, exact: true }).click()
    await page.getByTestId('pick-' + uid).click()
    await expect(page.locator('.route05')).toBeVisible()
    await page.reload()
    await page.getByTestId('resume-run').click()
    await expect(page.locator('.route05')).toBeVisible()
    const { run } = await read<Run08>(page)
    expect(run.rev).toBe(before.rev + 1)
    expect(run.deck).toEqual(before.deck.map((c) => (!reserve && c.uid === uid ? { ...c, upgrade: 1 } : c)))
    expect(run.bossUid).toBe(reserve ? uid : before.bossUid)
    if (reserve) {
      await page.locator('.pin05:enabled').first().click()
      await expect(page.getByTestId('card-0')).toHaveAttribute('data-uid', uid)
      await expect(page.getByTestId('card-0')).toHaveAttribute('aria-keyshortcuts', '1')
    }
  })
}
