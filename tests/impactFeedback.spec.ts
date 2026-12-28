import { expect, test, type Page } from '@playwright/test'

type Probe = Window & { pulseLog: string[] }

async function battle(page: Page, hand: string, shake = true, haptics = true, reduced = false) {
  await page.setViewportSize({ width: 1152, height: 648 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(
    (prefs) => {
      const calls: string[] = []
      Object.assign(window, { pulseLog: calls })
      Object.defineProperty(navigator, 'vibrate', {
        configurable: true,
        value: (ms: number) => {
          if (ms) calls.push('buzz-' + ms)
          return true
        },
      })
      localStorage.setItem('daesongAscent.prefs.v1', JSON.stringify(prefs))
    },
    { shake, haptics, reduced, masterMuted: true, speed: 1, hero: 'girl' },
  )
  await page.goto('/tests/motion07.html?hand074=' + hand)
  await expect(page.locator('.hand .card[data-id=SC12]')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await page.clock.install({ time: new Date('2026-12-28T01:00:00Z') })
  await page.clock.pauseAt(new Date('2026-12-28T01:00:01Z'))
}

async function play(page: Page) {
  await page.locator('.hand .card[data-id=SC12]').click()
  await page.getByTestId('e1').click()
}
async function sample(page: Page, who = 'e1') {
  return page.evaluate((target) => {
    const actor = document.querySelector<SVGSVGElement>('[data-actor=' + target + ']')!
    const host = actor.querySelector<SVGGElement>('[data-sprite]')!
    const life = document.querySelector<HTMLElement>('.foe .life')!.getBoundingClientRect()
    const offset = host.transform.baseVal.numberOfItems ? host.transform.baseVal.getItem(0).matrix.e : 0
    return {
      x: offset,
      camera: actor.style.translate,
      room: document.querySelector<HTMLElement>('.field .room')!.style.translate,
      ink: actor.dataset.ink ?? '',
      filter: actor.querySelector<SVGElement>('[data-art]')!.style.filter,
      pulses: (window as unknown as Probe).pulseLog,
      hpX: life.x,
      hpY: life.y,
      impact: document.querySelector<SVGElement>('[data-card-impact]')?.dataset.power,
    }
  }, who)
}

for (const [name, tier, amount, buzz] of [
  ['guarded', '1', 4, 8],
  ['cold', '2', 10, 13],
  ['approved', '3', 20, 25],
  ['power', '4', 25, 38],
] as const)
  test('같은 뚜껑 발사 · 실피해 ' + amount, async ({ page }) => {
    await battle(page, name)
    await play(page)
    const at = tier === '4' ? 340 : 320
    await page.clock.runFor(at - 16)
    const before = await sample(page)
    expect(before.pulses).toEqual([])
    expect(before.ink).toBe('')
    await page.clock.runFor(38)
    const contact = await sample(page)
    expect(contact.impact).toBe(tier)
    expect(contact.filter).toContain('brightness')
    expect(contact.ink).toBe('hurt')
    expect(contact.camera).toBe(contact.room)
    expect(contact.hpX).toBe(before.hpX)
    expect(contact.hpY).toBe(before.hpY)
    expect(Boolean(contact.camera)).toBe(tier !== '1')
    expect(contact.pulses).toEqual(['buzz-' + buzz])
    await page.clock.runFor(92)
    const recoil = await sample(page)
    expect(recoil.x).toBeGreaterThan(0)
    expect(recoil.filter).toBe('')
    await expect(page.locator('[data-effect=damage]')).toHaveText('−' + amount)
    await page.clock.runFor(600)
    await expect(page.locator('.foe .life strong')).toHaveText(86 - amount + '/86')
    expect(await sample(page)).toMatchObject({
      x: 0,
      filter: '',
      camera: '',
      room: '',
      pulses: ['buzz-' + buzz],
    })
    await expect(page.locator('svg[data-effects]')).toHaveCount(0)
  })

test('적 공격을 맞은 학생은 왼쪽으로 밀리고 체력 바는 고정된다', async ({ page }) => {
  await battle(page, 'approved')
  await page.getByTestId('end').click()
  await page.clock.runFor(215)
  const flash = await sample(page, 'student')
  expect(flash.ink).toBe('hurt')
  expect(flash.pulses).toEqual(['buzz-13'])
  await page.clock.runFor(56)
  expect((await sample(page, 'student')).x).toBeLessThan(-9)
  await page.clock.runFor(700)
  await expect(page.locator('.player .life strong')).toHaveText('69/80')
  expect(await sample(page, 'student')).toMatchObject({ x: 0, filter: '', camera: '', room: '' })
})

for (const mode of ['blocked', 'reduced', 'disabled'])
  test('타격 반응 제외 조건 · ' + mode, async ({ page }) => {
    await battle(
      page,
      mode === 'blocked' ? 'blocked' : 'power',
      mode !== 'disabled',
      mode !== 'disabled',
      mode === 'reduced',
    )
    await play(page)
    await page.clock.runFor(360)
    const shot = await sample(page)
    expect(shot).toMatchObject({ pulses: [], room: '', camera: '' })
    expect(shot.filter !== '').toBe(mode === 'disabled')
    await page.clock.runFor(92)
    const second = await sample(page)
    if (mode === 'disabled') expect(second.x).toBeGreaterThan(20)
    else expect(second.x).toBe(0)
    await page.clock.runFor(650)
    await expect(page.locator('.foe .life strong')).toHaveText(mode === 'blocked' ? '86/86' : '61/86')
  })
