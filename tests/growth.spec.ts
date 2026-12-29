import { test, expect, type Page } from '@playwright/test'
import { legacyTerm } from './legacy-term'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import type { RunState } from '../src/run'
const RUN_KEY = 'daesongAscent.run.v1'

const evidence = 'docs/verification/v0.2-c/screens'
const sizes = [
  [1366, 768],
  [768, 1024],
  [360, 740],
  [667, 375],
] as const
const click = (p: Page, id: string) => p.getByTestId(id).click()
const idle = (p: Page) => expect(p.locator('[data-busy=true]')).toHaveCount(0)
const raw = (p: Page) => p.evaluate((k) => localStorage.getItem(k)!, RUN_KEY)

type Stage = 'registration' | 'first' | 'reward' | 'route' | 'elite' | 'counsel' | 'lunch' | 'study'
let samples: Record<Stage, RunState>
function scenes(): Record<Stage, RunState> {
  return (samples ??= JSON.parse(
    execFileSync(process.execPath, ['--import', 'tsx', 'scripts/screen-traces.ts'], { encoding: 'utf8' }),
  ))
}
async function visit(page: Page, s: RunState) {
  if (page.url() === 'about:blank') await page.goto('/?classic')
  const data = JSON.stringify({ ...s, events: undefined })
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [RUN_KEY, data])
  await page.reload()
  await click(page, 'resume-run')
  await expect(page.locator(s.phase === 'BATTLE' ? '.battle' : '[data-phase=' + s.phase + ']')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  expect(await raw(page)).toBe(data)
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('daesongAscent.tutorial.v1', 'done')
    localStorage.setItem(
      'daesongAscent.prefs.v1',
      JSON.stringify({ speed: 0, reduced: true, shake: false, masterMuted: true }),
    )
  })
})
test('C · 10·13·17교시의 두 턴 복습, 재시작과 강제 종료가 등반과 전투실에 영향을 주지 않는다', async ({
  page,
}) => {
  test.setTimeout(120000)
  const states = scenes()
  for (const s of [states.counsel, states.lunch, states.study]) {
    await visit(page, s)
    const before = await raw(page)
    await click(page, 'run-deck')
    await expect(page.getByRole('dialog')).not.toContainText(/r0\d{2}/)
    const rows = page.locator('.bookshelf-list > li')
    await expect(rows).toHaveCount(s.deck.length)
    expect(await rows.evaluateAll((items) => items.map((it) => it.dataset.instance))).toEqual(
      s.deck.map((c) => c.uid),
    )
    const same = s.deck.filter((c) => c.id === s.deck[0].id && c.upgrade === s.deck[0].upgrade)
    expect(same).toHaveLength(3)
    const labels = await Promise.all(
      same.map((c) => page.locator(`.bookshelf-list > li[data-instance="${c.uid}"] summary`).textContent()),
    )
    expect(new Set(labels).size).toBe(1)
    await click(page, 'review')
    await expect(page.getByTestId('first-card')).toHaveValue('r011')
    await expect(page.getByTestId('pair-card').locator('[value=r011]')).toBeDisabled()
    await page.getByTestId('pair-card').selectOption('r009')
    await click(page, 'start-review')
    await expect(page.locator('.hand .card')).toHaveCount(5)
    await expect(page.getByTestId('card-0')).toHaveAttribute('data-uid', 'r011')
    await expect(page.getByTestId('card-1')).toHaveAttribute('data-uid', 'r009')
    await expect(page.locator('.player .life')).toHaveText('80/80')
    await expect(page.locator('[data-resource=heat]')).toHaveCount(0)
    await click(page, 'end')
    await idle(page)
    if (s.period === 10) {
      await page.waitForTimeout(330)
      await click(page, 'end')
      await expect(page.getByTestId('review-result')).toBeVisible()
      await click(page, 'again')
      await expect(page.locator('.player .life')).toHaveText('80/80')
      await click(page, 'exit-review')
      await page.keyboard.press('Escape')
    } else if (s.period === 13) {
      await page.reload()
      await click(page, 'resume-run')
    } else await click(page, 'exit-review')
    expect(await raw(page)).toBe(before)
    await expect(page.locator('[data-phase=' + s.phase + ']')).toHaveCount(1)
    expect(await page.evaluate(() => localStorage.getItem('daesongAscent.lab.v1'))).toBeNull()
  }
})
test('C · 수강과 보상 화면, 회전과 재개 뒤 한 장만 지급하고 거절하면 덱 수를 유지한다', async ({ page }) => {
  const { registration, reward } = scenes()
  for (const s of [registration, reward]) {
    await visit(page, s)
    const before = await raw(page)
    await page.locator('.inspect-starter').nth(1).click()
    await expect(page.getByRole('dialog')).toContainText('강화')
    await page.setViewportSize({ width: 667, height: 375 })
    await page.keyboard.press('Escape')
    expect(await raw(page)).toBe(before)
    await page.reload()
    await click(page, 'resume-run')
    await expect(page.locator('.draft-pick')).toHaveCount(3)
    await page
      .locator('.draft-pick')
      .nth(1)
      .evaluate((el: HTMLElement) => {
        el.click()
        el.click()
      })
    await expect(page.locator('.hand .card')).toHaveCount(5)
    const after = JSON.parse(await raw(page)) as RunState
    expect(after.deck.length).toBe(s.deck.length + 1)
    expect(after.battle!.hand[0]).toBe(after.deck.at(-1)!.uid)
    expect(after.battle!.hand.filter((id) => id === after.deck.at(-1)!.uid)).toHaveLength(1)
  }
  await visit(page, reward)
  await click(page, 'decline')
  await expect(page.locator('.hand .card')).toHaveCount(5)
  const after = JSON.parse(await raw(page)) as RunState
  expect(after.deck).toEqual(reward.deck)
  expect(after.battle?.config.encounter).toBe('M05')
})
for (const [width, height] of sizes) {
  test(
    'C 화면 ' + width + '×' + height + ' · 수강, 보상, 단발·연타, 비용, 정예와 시험 대비',
    async ({ page, browserName }) => {
      test.setTimeout(150000)
      const states = scenes()
      const log: { scene: string; controls: number; issues: string[] }[] = []
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setViewportSize({ width, height })
      async function capture(scene: string) {
        await page.evaluate(() => document.fonts.ready)
        await page.evaluate(
          () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        )
        const result = await page.evaluate(() => {
          const issues: string[] = []
          const controls = Array.from(
            document.querySelectorAll<HTMLElement>('button:not([hidden]),select'),
          ).filter((el) => el.offsetHeight && getComputedStyle(el).visibility === 'visible')
          for (const el of controls) {
            const r = el.getBoundingClientRect()
            if (r.width < 43.9 || r.height < 43.9)
              issues.push('44px ' + el.className + ' ' + r.width + '×' + r.height)
            if (
              el.matches(
                '.inspect-starter,.draft-pick,.chips button,.pass-card,.intent,.status,.end,.path-choices button,[data-phase=STUDY] .route button',
              ) &&
              (r.x < -0.5 || r.y < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
            )
              issues.push('경계 ' + el.className + ' ' + r.right + ',' + r.bottom)
          }
          if (document.documentElement.scrollWidth > innerWidth) issues.push('가로 스크롤')
          if (document.querySelector('.battle') && document.documentElement.scrollHeight > innerHeight + 1)
            issues.push('전투 세로 스크롤')
          const tip = document.querySelector('.quick-help')?.getBoundingClientRect()
          if (tip)
            for (const el of document.querySelectorAll('.hand,.end,.vital,.intent')) {
              const b = el.getBoundingClientRect()
              if (
                Math.min(tip.right, b.right) - Math.max(tip.left, b.left) > 1 &&
                Math.min(tip.bottom, b.bottom) - Math.max(tip.top, b.top) > 1
              )
                issues.push('설명 겹침 ' + el.className)
            }
          const cards = Array.from(document.querySelectorAll('.draft-pick'), (el) =>
            el.getBoundingClientRect(),
          )
          if (
            cards.length &&
            (innerWidth > innerHeight
              ? cards[2].x <= cards[0].x
              : innerWidth < 500 && cards[2].y <= cards[0].y)
          )
            issues.push('카드 방향')
          return { controls: controls.length, issues }
        })
        log.push({ scene, ...result })
        if (process.env.GROWTH_EVIDENCE === '1') {
          await mkdir(evidence, { recursive: true })
          if (browserName === 'chromium')
            await page.screenshot({
              path: evidence + '/' + scene + '-' + width + '.png',
              animations: 'disabled',
            })
        }
      }
      await page.goto('/?classic')
      await legacyTerm(page)
      await click(page, 'course-SC')
      await capture('register')
      await click(page, 'enroll')
      await expect(page.getByTestId('starter-SC03')).toBeVisible()
      await capture('starter')
      await click(page, 'starter-SC03')
      await expect(page.locator('.hand .card')).toHaveCount(5)
      await expect(page.locator('.intent')).toHaveText('7')
      await click(page, 'intent-e1')
      await expect(page.locator('.next-intent')).toHaveCount(0)
      await capture('single')
      await click(page, 'intent-e1')
      await page.locator('.card[data-id=SC03]').click()
      await expect(page.getByTestId('spend-1')).toHaveAccessibleName('열 1 · 방어 11')
      await expect(page.getByTestId('spend-0')).toHaveAccessibleName('열 0 · 방어 6')
      await capture('cost')
      await visit(page, states.reward)
      await capture('reward')
      await visit(page, states.route)
      await capture('routes')
      await expect(page.getByTestId('GRADING')).toBeVisible()
      await click(page, 'GRADING')
      await expect(page.locator('[data-red-line=true]')).toHaveCount(1)
      await capture('elite')
      await click(page, 'intent-e2')
      await expect(page.getByRole('tooltip')).toContainText('세 번째')
      await capture('powder')
      await visit(page, states.study)
      await capture('exam')
      await page.goto('/?enemy=TORN_BOOK&deck=EN&seed=5')
      await page.locator('#enemy').selectOption('TORN_BOOK')
      await click(page, 'start')
      await click(page, 'intent-e1')
      await expect(page.locator('.intent-effect')).toHaveText('5×3 피해')
      await capture('multi')
      if (process.env.GROWTH_EVIDENCE === '1')
        await writeFile(
          evidence + '/' + browserName + '-' + width + '.json',
          JSON.stringify(log, null, 2) + '\n',
        )
      expect(errors).toEqual([])
      expect(log.filter((r) => r.issues.length)).toEqual([])
    },
  )
}
