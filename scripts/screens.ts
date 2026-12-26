import { chromium, type Page } from '@playwright/test'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import { RUN_KEY, createRun, advanceRun, exportRun, type RunAction, type RunState } from '../src/run'
import { playOptions, validate } from '../src/core'

// Reach each checkpoint through accepted commands, using only cards in hand.
// Saving a checkpoint keeps the same test repeatable at different viewports.
const checkpoints: Record<string, string> = {}
let state: RunState = createRun(20261226, 'abcd0123abcd0123abcd0123abcd0123', 'run-0.2-a.1')
function act(action: RunAction) {
  const result = advanceRun(state, action)
  if (!result.ok) throw Error(result.error)
  state = result.state
}
function checkpoint(name: string) {
  checkpoints[name] = exportRun(state)
}
function fight() {
  for (let i = 0; i < 100 && state.phase === 'BATTLE'; i++) {
    const b = state.battle!
    const options = playOptions(b).filter((c) => !validate(b, c))
    for (const id of ['EN06', 'BA01', 'BA03', 'BA02']) {
      const command = options.find((c) => c.kind === 'PLAY' && b.cards[c.uid].id === id && c.mode !== 'keep')
      if (command) {
        act({ kind: 'COMBAT', command })
        break
      }
    }
    if (state.battle === b) act({ kind: 'COMBAT', command: { kind: 'END_TURN', rev: b.rev } })
  }
}
function decline() {
  act({ kind: 'REWARD', offerId: state.offer!.id, card: null })
}
act({ kind: 'ENROLL', tutorial: false })
checkpoint('english')
fight()
checkpoint('reward')
decline()
fight()
decline()
act({ kind: 'ROUTE', route: 'BROADCAST' })
checkpoint('duo')
fight()
decline()
act({ kind: 'UPGRADE', uid: 'r001' })
act({ kind: 'UPGRADE', uid: 'r008' })
act({ kind: 'LEAVE' })
act({ kind: 'HEAL' })
checkpoint('study')
act({ kind: 'EXAM' })
checkpoint('exam')
let battle = state.battle!
const guard = battle.hand.find((u) => battle.cards[u].id === 'BA02')
if (!guard) throw Error('첫 손 방어 없음')
act({ kind: 'COMBAT', command: { kind: 'PLAY', uid: guard, rev: battle.rev } })
act({ kind: 'COMBAT', command: { kind: 'END_TURN', rev: state.battle!.rev } })
checkpoint('note')
battle = state.battle!
if (battle.enemies[0].note !== 8 || !battle.hand.some((u) => battle.cards[u].id === 'BA01'))
  throw Error('기록 8 반환 불가')
const out = 'docs/verification/v0.2-a/screens'
await mkdir(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 12609, strictPort: true } })
const browser = await chromium.launch()
const base = 'http://127.0.0.1:12609/'
async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: out + '/' + name + '.png', fullPage: true })
  console.log(name)
}
async function click(page: Page, id: string) {
  const r = (await page.getByTestId(id).boundingBox())!
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
}
try {
  const practice = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  await practice.goto(base)
  await capture(practice, 'lobby')
  for (const id of ['new-run', 'create-run', 'course-EN', 'enroll', 'starter-EN06'])
    await practice.getByTestId(id).tap()
  const shield = practice.locator('[data-id=BA02]')
  await shield.waitFor()
  await practice.locator('.intro').first().waitFor({ state: 'detached' })
  await capture(practice, 'tutorial')
  await practice.close()
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width === 390 })
    page.on('pageerror', (e) => console.error(e))
    await page.goto(base + '?deck=SC&enemy=BOOK&seed=20261226')
    await page.getByTestId('start').click()
    await page.mouse.move(5, 95)
    await page.locator('.intro').first().waitFor({ state: 'detached' })
    await capture(page, width + '-idle')
    await page.getByTestId('card-1').click({ button: 'right' })
    await capture(page, width + '-detail')
    await page.keyboard.press('Escape')
    await page.getByTestId('card-1').click()
    await page.locator('[data-loss="5"]').waitFor()
    await capture(page, width + '-aim')
    const start = new Date('2026-12-26T00:00:00Z')
    await page.clock.install({ time: start })
    await page.clock.pauseAt(new Date(+start + 60000))
    await click(page, 'e1')
    await page.clock.runFor(165)
    await page
      .locator('[data-effects] [data-effect=damage]')
      .first()
      .waitFor({ state: 'attached', timeout: 5000 })
    await capture(page, width + '-impact')
    await page.clock.runFor(420)
    await click(page, 'end')
    await page.clock.runFor(550)
    await page.locator('[data-move=close]').waitFor()
    await capture(page, width + '-next')
    await page.close()
  }
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  await page.goto(base)
  for (const [name, raw] of Object.entries(checkpoints)) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [RUN_KEY, raw])
    await page.reload()
    await page.getByTestId('resume-run').click()
    await page.locator('.intro').first().waitFor({ state: 'detached' })
    if (name === 'english') {
      await page.locator('[data-id=EN06]').click()
      await page.getByTestId('e1').hover()
    }
    await capture(page, name)
    if (name === 'duo') {
      for (const [width, height] of [
        [1024, 768],
        [800, 1280],
        [360, 740],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height })
        await capture(page, 'duo-' + width)
      }
      await page.setViewportSize({ width: 1366, height: 768 })
    }
    if (name === 'note') {
      await page.locator('[data-id=BA01]').first().click()
      const start = new Date('2026-12-26T00:00:00Z')
      await page.clock.install({ time: start })
      await page.clock.pauseAt(new Date(+start + 60000))
      await click(page, 'e1')
      await page.locator('[data-effects]').waitFor({ state: 'attached' })
      await page.clock.runFor(383)
      await page.locator('[data-cause=return]').first().waitFor({ state: 'attached', timeout: 5000 })
      await capture(page, 'return')
    }
  }
} finally {
  await browser.close()
  await server.close()
}
