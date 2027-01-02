import { expect, test, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { install, read, type Save } from './device-checkpoint'
import type { Run071 } from '../src/run'
const out = 'test-results/screens'
// Only regular, accepted commands. Stop at the two shops straddling the price
// of the upgraded card, and resume each visit through the actual save reader.
function rewardVisits072(): Record<string, Save> {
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
    const visits={},done={}
    let prior,profile=profile07()
    try {
      route07(42,s=>{
        if(prior)profile=settlement(profile,prior,s).profile
        prior=s
        const {rev,runId,floor,milestones}=s
        if(visits[floor]||!(floor===1&&s.phase==='REWARD'||[3,14].includes(floor)&&s.room?.kind==='shop'))return
        visits[floor]={profile,active:{raw:exportRun(s),rev,runId},milestones,id:'visit'+floor}
        if(floor===14)throw done
      },'intern',{runId:'shop072'})
    }catch(e){if(e!==done)throw e}
    process.stdout.write(JSON.stringify(visits))
  `,
      ],
      { encoding: 'utf8' },
    ),
  )
}

test.describe('0.7.2 보상 실물과 터치', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true })
  let visits: Record<string, Save>
  test.beforeAll(() => {
    visits = rewardVisits072()
  })
  test('H1 · 8px까지 상세, 이동·스크롤·취소 후 결제 없음', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.goto('/')
    await expect(page.getByTestId('gallery')).toBeEnabled({ timeout: 20000 })
    await install(page, visits[1])
    const offer = page.getByTestId('reward-MU04')
    const dialog = page.getByRole('dialog')
    const pointer = (type: string, dx = 0, id = 42) =>
      offer.dispatchEvent(type, {
        pointerId: id,
        pointerType: 'touch',
        isPrimary: true,
        clientX: 70 + dx,
        clientY: 210,
        button: 0,
        buttons: type === 'pointerup' ? 0 : 1,
      })
    const clickAfterRelease = () => offer.dispatchEvent('click', { detail: 1 })
    await expect(offer).toBeVisible()
    const original = await read<Run071>(page)
    for (const dx of [2, 8]) {
      await pointer('pointerdown')
      await pointer('pointermove', dx)
      await pointer('pointermove', 30, 44)
      await expect(dialog).toBeVisible()
      await pointer('pointerup', dx)
      await clickAfterRelease()
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: '닫기' }).tap()
      await expect(dialog).toHaveCount(0)
    }
    for (const reason of ['move', 'cancel', 'scroll']) {
      if (reason === 'scroll') await page.setViewportSize({ width: 360, height: 470 })
      await pointer('pointerdown')
      if (reason === 'move') await pointer('pointermove', 9)
      if (reason === 'cancel') await pointer('pointercancel')
      if (reason === 'scroll') {
        const scroller = page.locator('.content05')
        expect(
          await scroller.evaluate((el) => {
            el.scrollTop = el.scrollHeight
            return el.scrollTop
          }),
        ).toBeGreaterThan(0)
      }
      await page.waitForTimeout(625)
      await expect(dialog).toHaveCount(0)
      await pointer('pointerup')
      await clickAfterRelease()
      await expect(offer).toBeVisible()
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await offer.press('i')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(offer).toBeFocused()
    expect(await read<Run071>(page)).toEqual(original)
    await offer.tap()
    await expect(page.locator('.route05')).toBeVisible()
    const accepted = await read<Run071>(page)
    expect(accepted.run.rev).toBe(original.run.rev + 1)
    expect(accepted.run.deck.at(-1)?.id).toBe('MU04')
    expect(errors).toEqual([])
  })
  test('C1 · 두 번째 매점 카드는 강화 실물', async ({ page, browserName }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    const dialog = page.getByRole('dialog')
    await page.goto('/')
    await expect(page.getByTestId('gallery')).toBeEnabled()
    await install(page, visits[3])
    const locked = page.getByTestId('buy-MU11')
    await expect(locked).toBeDisabled()
    await expect(locked).toHaveAccessibleName(/후렴 한 번 더\+.*7 피해씩 2회.*900원.*200원 부족/)
    await page.getByRole('button', { name: '후렴 한 번 더+ 상세' }).tap()
    await expect(dialog).toHaveAccessibleName('후렴 한 번 더+')
    await expect(dialog).toContainText('7×2')
    await page.keyboard.press('Escape')
    expect((await read<Run071>(page)).run.won).toBe(700)
    await install(page, visits[14])
    const buy = page.getByTestId('buy-MU08')
    await expect(buy).toHaveAccessibleName(/보면대 뒤로\+.*9.*900원/)
    await buy.hover()
    await expect(page.getByRole('tooltip')).toContainText('9')
    await buy.press('i')
    await expect(dialog).toHaveAccessibleName('보면대 뒤로+')
    await expect(dialog).toContainText('9')
    await page.keyboard.press('Escape')
    await expect(buy).toBeFocused()
    await capture(page, browserName + '-072-shop')
    const before = await read<Run071>(page)
    await buy.tap()
    await expect(buy).toContainText('구매함')
    const { run } = await read<Run071>(page)
    expect(run.won).toBe(before.run.won - 900)
    expect(run.deck.at(-1)).toMatchObject({ id: 'MU08', upgrade: 1 })
    expect(run.rev).toBe(before.run.rev + 1)
    expect(errors).toEqual([])
  })
})
const capture = async (page: Page, name: string) => {
  if (process.env.UI_EVIDENCE !== '1') return
  await mkdir(out, { recursive: true })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: out + '/' + name + '.png', fullPage: true })
}

async function checkLayout(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  const problems = await page.evaluate(() => {
    const list: string[] = []
    if (document.documentElement.scrollWidth > innerWidth) list.push('가로 넘침')
    const rect = (el: Element) => el.getBoundingClientRect()
    const items = Array.from(
      document.querySelectorAll(
        '.vital,.foe .intent,.chips,[data-testid=end],.resources:not(:empty),.left-tools',
      ),
    ).filter((el) => rect(el).height)
    for (const [i, el] of items.entries()) {
      const r = rect(el)
      if (r.x < -0.5 || r.y < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
        list.push('경계 ' + el.textContent)
      for (const other of items.slice(i + 1)) {
        const o = rect(other)
        if (
          Math.min(r.right, o.right) - Math.max(r.left, o.left) > 1 &&
          Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 1
        )
          list.push('겹침 ' + el.textContent + ' / ' + other.textContent)
      }
    }
    if (document.querySelector('.battle') && document.documentElement.scrollHeight > innerHeight + 1)
      list.push('전투 페이지 스크롤')
    document.querySelectorAll('.intent svg').forEach((el) => {
      if (rect(el).width < 17 || rect(el).height < 17) list.push('의도 아이콘')
    })
    document.querySelectorAll('.face strong,.effects,.life').forEach((el) => {
      if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)
        list.push('잘림 ' + el.textContent)
    })
    document.querySelectorAll('button:not(:disabled),select,input').forEach((el) => {
      const r = rect(el)
      if (el.matches('[data-testid=hand-spread]') && matchMedia('(orientation: landscape)').matches) {
        if (r.width || r.height || !document.querySelector('[data-testid=hand-list]:enabled'))
          list.push('가로 손패 펼치기 위치')
        return
      }
      if (el.matches('.hand .card') && r.width < 43.9) {
        const menu = document.querySelector('[data-testid=hand-list]:enabled')
        if (r.width <= 0 || r.height < 43.9 || !menu || rect(menu).width < 43.9 || rect(menu).height < 43.9)
          list.push('손패 목록으로 선택 불가 ' + el.textContent)
      } else if (r.width < 43.9 || r.height < 43.9) list.push('작은 버튼 ' + el.textContent)
      // Rotation extends past the fixed input cell. Measure overflow inside the printed face.
      const face = el.querySelector('.fan-face') ?? el
      if (el.matches('.card') && face.scrollHeight > face.clientHeight + 2)
        list.push('카드 넘침 ' + el.textContent)
    })
    return list
  })
  expect(problems).toEqual([])
}

const sizes = [
  [1366, 768],
  [1024, 768],
  [800, 1280],
  [390, 844],
  [360, 740],
  [844, 390],
]
for (const [width, height] of sizes) {
  test.describe(width + '×' + height, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1366 })
    test('B05 · 두 대상, 확대 설명, 자원, 긴 이름과 아홉 장', async ({ page, browserName }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text())
      })
      const target = (id: string) => page.getByTestId(id)
      const tap = (id: string) => (width === 1366 ? target(id).click() : target(id).tap())
      const name = browserName + '-' + width
      await page.goto('/?classic')
      await checkLayout(page)
      if (width === 1366 || width === 390) await capture(page, name + '-lobby')
      await tap('experiments')
      await tap('WALL')
      await checkLayout(page)
      if (width === 1366) await capture(page, name + '-wall')
      await tap('card-3')
      await expect(target('card-3')).toHaveAttribute('aria-pressed', 'true')
      await expect(target('end')).toBeInViewport({ ratio: 0.98 })
      await checkLayout(page)
      await capture(page, name)
      await tap('e2')
      await expect(page.locator('[data-busy=true]')).toHaveCount(0)
      await expect(target('e2')).toContainText('15/24')
      await tap('home')
      await tap('experiments')
      await tap('PARTS')
      await tap('overwrite')
      await tap('card-0')
      await checkLayout(page)
      await tap('spend-2')
      await expect(target('card-0').locator('.effects')).toContainText('19')
      await checkLayout(page)
      if (width === 390) await capture(page, name + '-parts')
      await tap('e1')
      await expect(target('result')).toContainText('승리')
      if (width === 1366) await capture(page, name + '-win')
      await page.goto('/tests/hand.html')
      await expect(page.locator('.card')).toHaveCount(9)
      await tap('card-0')
      await expect(target('card-0')).toContainText('책상 다리 수평 맞추기')
      await checkLayout(page)
      await page.keyboard.press('Escape')
      await tap('card-1')
      await tap('spend-2')
      await checkLayout(page)
      await page.keyboard.press('Escape')
      await page.keyboard.press('9')
      await expect(target('card-8')).toHaveAttribute('aria-pressed', 'true')
      await target('card-8').scrollIntoViewIfNeeded()
      await expect(target('card-8')).toBeInViewport({ ratio: 0.9 })
      await checkLayout(page)
      for (const [turn, move, amount] of [
        [1, 'example', 8],
        [2, 'return', 8],
        [3, 'writing', 22],
      ] as const) {
        await page.goto('/tests/hand.html?exam=' + turn)
        await expect(page.locator('.intent[data-move=' + move + ']')).toHaveText(String(amount))
        await checkLayout(page)
      }
      expect(errors).toEqual([])
    })
  })
}
for (const path of ['/', '/DaesongAscent/']) {
  test('B08 · 정적 빌드 ' + path, async ({ page }) => {
    const bad: string[] = []
    page.on('response', (r) => {
      if (r.status() >= 400 || !r.url().startsWith('http://127.0.0.1:12574' + path)) bad.push(r.url())
    })
    page.on('pageerror', (e) => bad.push(e.message))
    await page.goto('http://127.0.0.1:12574' + path + '?deck=EN&enemy=BOOK&seed=1')
    await page.getByTestId('start').click()
    await page.getByTestId('end').click()
    await page.reload()
    await page.getByTestId('resume').click()
    await expect(page.locator('.turn')).toHaveText('2턴')
    await expect(page.locator('.card')).toHaveCount(5)
    await page.evaluate(() => document.fonts.ready)
    expect(bad).toEqual([])
  })
}

test('도전 링크는 기존 저장을 유지하고 동의한 뒤에만 시작한다', async ({ page }) => {
  const url = 'http://127.0.0.1:12574/DaesongAscent/'
  const target = (id: string) => page.getByTestId(id)
  const saved = () => page.evaluate(() => localStorage.getItem('daesongAscent.lab.v1'))
  await page.goto(url + '?deck=TE&enemy=RUSH&seed=0')
  await expect(page.locator('#deck')).toHaveValue('TE')
  await expect(page.locator('#enemy')).toHaveValue('RUSH')
  await expect(page.locator('#seed')).toHaveCount(0)
  await expect(target('start')).toHaveText('도전 시작')
  expect(await saved()).toBeNull()
  await target('start').click()
  await expect(target('end')).toBeVisible()
  const original = await saved()
  expect(original).toBeTruthy()
  expect(JSON.parse(original!).config.seed).toBe(0)
  await page.goto(url + '?lab=THRESHOLD&hp=46')
  await expect(target('THRESHOLD')).toContainText('도전')
  await expect(target('hp46')).toHaveAttribute('aria-pressed', 'true')
  await target('THRESHOLD').click()
  await page.getByRole('button', { name: '취소', exact: true }).click()
  expect(await saved()).toBe(original)
  await target('THRESHOLD').click()
  await target('overwrite').click()
  await target('log').click()
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  })
  await target('challenge-link').click()
  await expect(page.getByLabel('도전 링크', { exact: true })).toHaveValue(url + '?lab=THRESHOLD&hp=46')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (link: string) => {
          document.body.dataset.copied = link
        },
      },
    })
  })
  await target('challenge-link').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', url + '?lab=THRESHOLD&hp=46')
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('복사했어요')
})

test('C · 조준 중 기기 회전과 소비량 취소', async ({ page }) => {
  await page.goto('/tests/lesson.html?growth&scene=hand&course=TE&ids=TE02+BA01+BA02&parts=2')
  for (const [width, height] of [
    [360, 740],
    [667, 375],
    [768, 1024],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.getByTestId('card-0').click()
    await expect(page.locator('.chips button')).toHaveCount(3)
    for (let i = 0; i < 3; i++)
      await expect(page.getByTestId('spend-' + i)).toHaveAccessibleName(
        '부품 ' + i + ' · ' + (11 + i * 4) + ' 피해',
      )
    await checkLayout(page)
    await page.keyboard.press('Escape')
    await expect(page.locator('.chips')).toHaveCount(0)
    await expect(page.locator('[data-resource=parts]')).toContainText('2')
    await expect(page.locator('.foe .life')).toHaveText('32/32')
  }
})
