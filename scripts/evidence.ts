import { chromium, webkit, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { strict as assert } from 'node:assert'

const out = process.env.EVIDENCE_DIR || 'docs/verification/v0.2-b'
const root = 'http://127.0.0.1:12672'
const server = await createServer({
  server: { host: '127.0.0.1', port: 12672, strictPort: true, hmr: false, watch: null },
})
await server.listen()
const captures = out + '/screens'
const recordings = out + '/video'
await mkdir(captures, { recursive: true })
await mkdir(recordings, { recursive: true })
const inventory: unknown[] = []
const viewports = [
  [1366, 768],
  [1024, 768],
  [800, 1280],
  [390, 844],
  [360, 740],
  [844, 390],
]
async function go(p: Page, query: string) {
  await p.goto(root + '/tests/lesson.html?' + query)
  await p.waitForSelector('svg')
  await p.evaluate(() => document.fonts.ready)
}
async function shot(p: Page, name: string) {
  await p.screenshot({ path: captures + '/' + name + '.png', animations: 'disabled' })
}
async function audit(p: Page, name: string, tip = false) {
  const errors = await p.evaluate((tooltip) => {
    const bad: string[] = []
    const el = (selector: string) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
        (e) => e.offsetHeight && getComputedStyle(e).visibility !== 'hidden',
      )
    const shots = el('.intent,.vital,.status,.chips,.end,[role=tooltip]')
    for (const [i, node] of shots.entries()) {
      const r = node.getBoundingClientRect()
      if ((r.width < 43.9 || r.height < 43.9) && node.tagName === 'BUTTON')
        bad.push('입력 영역 ' + node.className)
      if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
        bad.push('경계 ' + node.className)
      for (const other of shots.slice(i + 1)) {
        const o = other.getBoundingClientRect()
        if (
          Math.min(r.right, o.right) - Math.max(r.left, o.left) > 1 &&
          Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 1
        )
          bad.push('겹침 ' + node.className + ' / ' + other.className)
      }
    }
    if (tooltip && !el('[role=tooltip]').length) bad.push('설명 누락')
    if (
      document.documentElement.scrollWidth > innerWidth ||
      document.documentElement.scrollHeight > innerHeight + 1
    )
      bad.push('문서 경계')
    for (const face of el('.face strong,.effects'))
      if (face.scrollWidth > face.clientWidth + 2 || face.scrollHeight > face.clientHeight + 2)
        bad.push(face.textContent || '카드 넘침')
    return bad
  }, tip)
  inventory.push({ name, errors })
  if (errors.length) console.error(name, errors)
}
async function interact(p: Page, id: string, target?: string) {
  const card = p.locator('.card[data-id=' + id + ']').first()
  if (target) {
    await card.click()
    await p.getByTestId(target).click()
  } else await card.dblclick()
  await p.waitForSelector('[data-busy=false]')
}
async function end(p: Page) {
  await p.getByTestId('end').click()
  await p.waitForSelector('[data-busy=false]')
}
async function screens() {
  for (const type of [chromium, webkit]) {
    const b = await type.launch()
    try {
      const p = await b.newPage({ locale: 'ko-KR' })
      // tsx retains names on callbacks serialized into the page by Playwright.
      await p.addInitScript('globalThis.__name = fn => fn')
      p.on('pageerror', (e) => inventory.push({ error: e.message }))
      await p.addInitScript(() =>
        localStorage.setItem(
          'daesongAscent.prefs.v1',
          JSON.stringify({ speed: 0, reduced: false, shake: false }),
        ),
      )
      for (const [width, height] of viewports) {
        const tag = type.name() + '-' + width
        await p.setViewportSize({ width, height })
        await go(p, 'scene=elite&course=TE&ids=TE06+TE05+TE07+TE02+BA03+BA01+BA02+TE08+TE04&parts=2')
        await audit(p, tag)
        if (type === chromium) await shot(p, 'elite-' + width)
        await p.locator('.intent').first().click()
        await audit(p, tag + '-intent', true)
        await p.keyboard.press('Escape')
        await p.locator('.card').first().hover()
        await p.waitForSelector('[role=tooltip]')
        await audit(p, tag + '-card', true)
        if (type === chromium && [390, 844].includes(width)) await shot(p, 'hand-' + width)
        await p.keyboard.press('Escape')
        await p.getByTestId('card-1').click()
        await audit(p, tag + '-process')
        await p.keyboard.press('Escape')
        for (const course of ['EN', 'SC', 'TE', 'PE']) {
          await go(p, 'scene=exam&course=' + course)
          await audit(p, tag + '-' + course)
        }
        console.log(tag)
      }
      if (type !== chromium) continue
      await p.setViewportSize({ width: 1366, height: 768 })
      await p.goto(root)
      await p.getByTestId('new-run').click()
      await p.getByTestId('create-run').click()
      await p.getByTestId('course-SC').click()
      await shot(p, 'enrollment')
      await p.getByTestId('enroll').click()
      // The lobby starts the current regular course, unlike the B fixtures below.
      const starter = 'SC04'
      await p.getByTestId('starter-' + starter).waitFor()
      await shot(p, 'starter')
      await p.getByTestId('starter-' + starter).click()
      await p.getByTestId('skip-practice').click()
      await p.locator('.hand .card[data-id=' + starter + ']').waitFor()
      await shot(p, 'first-hand')
      await go(p, 'scene=book')
      await p.locator('.intent').hover()
      await p.waitForSelector('[role=tooltip]')
      await shot(p, 'intent')
      await p.getByTestId('card-0').hover()
      await p.waitForSelector('[role=tooltip][data-origin=mouse] strong:text-is("필통 후려치기 · 공격")')
      await shot(p, 'card')
      await interact(p, 'BA03')
      await p.mouse.move(5, 70)
      await shot(p, 'opening')
      for (const k of ['EN', 'SC', 'TE', 'PE', 'elite']) {
        await go(p, k === 'elite' ? 'scene=elite&shield=12' : 'scene=exam&course=' + k)
        await shot(p, k + '-before')
        if (k === 'SC' || k === 'TE') {
          const target = k === 'TE' ? 'e2' : 'e1'
          await interact(p, 'BA01', target)
          await interact(p, 'BA03', target)
        } else {
          await interact(p, 'BA02')
          if (k === 'EN') await interact(p, 'BA01')
          if (k === 'PE') await interact(p, 'BA02')
        }
        await p.mouse.move(10, 80)
        await shot(p, k + '-response')
        await end(p)
        await shot(p, k + '-after')
      }
      await p.setViewportSize({ width: 1050, height: 806 })
      await go(p, 'scene=icons')
      await shot(p, 'icons')
    } finally {
      await b.close()
    }
  }
  await writeFile(out + '/viewports.json', JSON.stringify(inventory, null, 2))
  assert(
    inventory.every((row) => (row as { errors?: string[] }).errors?.length === 0),
    '화면 판독성 검사를 확인하세요',
  )
}

// Mirror only this page's final Web Audio bus. Never request microphone or desktop capture.
function mix() {
  localStorage.setItem('daesongAscent.prefs.v1', JSON.stringify({ speed: 1, reduced: false, shake: true }))
  const cues: unknown[] = []
  window.addEventListener('daesong-cue', (e) => cues.push((e as CustomEvent).detail))
  const original = AudioNode.prototype.connect
  let recorder: MediaRecorder | undefined,
    origin = 0
  const data: Blob[] = []
  AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode, ...args: number[]) {
    if (to === this.context.destination && !recorder) {
      const ctx = this.context as AudioContext
      const output = ctx.createMediaStreamDestination()
      Reflect.apply(original, this, [output])
      recorder = new MediaRecorder(output.stream, { mimeType: 'audio/webm;codecs=opus' })
      recorder.ondataavailable = (e) => data.push(e.data)
      origin = performance.now()
      recorder.start()
    }
    return Reflect.apply(original, this, [to, ...args])
  } as typeof original
  Object.assign(window, {
    async finishMix() {
      if (!recorder) throw Error('오디오 미활성')
      const track = recorder
      await new Promise<void>((done) => {
        track.onstop = () => done()
        track.stop()
      })
      const blob = new Blob(data)
      const bytes = new Uint8Array(await blob.arrayBuffer())
      let binary = ''
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.slice(i, i + 8192))
      return { origin, cues, audio: btoa(binary) }
    },
  })
}
async function videos() {
  const browser = await chromium.launch()
  try {
    const size = { width: 1024, height: 768 }
    for (const name of ['help', 'order', 'guard']) {
      const ctx = await browser.newContext({
        viewport: size,
        locale: 'ko-KR',
        recordVideo: { dir: '.cache/screen-captures', size },
      })
      await ctx.addInitScript(mix)
      const p = await ctx.newPage()
      const movie = p.video()!
      for (const i of name === 'help' ? [0] : [0, 1]) {
        await go(
          p,
          name === 'help' ? 'scene=book' : name === 'order' ? 'scene=rush' : 'scene=elite&shield=' + (12 - i),
        )
        await p.waitForTimeout(500)
        if (name === 'help') {
          await p.locator('.intent').first().hover()
          await p.waitForTimeout(1220)
          await p.getByTestId('card-0').hover()
          await p.waitForTimeout(1950)
          await p.getByTestId('card-0').dragTo(p.getByTestId('e1'), { steps: 15 })
          await p.waitForSelector('[data-busy=false]')
          await interact(p, 'BA01')
          await interact(p, 'BA02')
        } else if (name === 'order') {
          await interact(p, i ? 'BA01' : 'BA03')
          await interact(p, i ? 'BA03' : 'BA01')
          assert.equal(await p.locator('.gauge').textContent(), i ? '11/14' : '14/14')
        } else await interact(p, 'BA02')
        await p.waitForTimeout(680)
        await end(p)
        await p.waitForTimeout(960)
        const result = await p.evaluate(() =>
          (
            window as unknown as {
              finishMix: () => Promise<{ origin: number; cues: { cue: string }[]; audio: string }>
            }
          ).finishMix(),
        )
        const { audio, ...trace } = result
        console.log(
          name,
          i,
          trace.cues.map((x) => x.cue),
        )
        assert(trace.cues.length > 0)
        if (name === 'guard') assert(trace.cues.some((c) => c.cue === (i ? 'guard.partial' : 'guard.full')))
        await writeFile(recordings + '/' + name + i + '.webm', Buffer.from(audio, 'base64'))
        await writeFile(recordings + '/' + name + i + '.json', JSON.stringify(trace, null, 2))
      }
      await ctx.close()
      await movie.saveAs(recordings + '/' + name + '.webm')
    }
  } finally {
    await browser.close()
  }
}
try {
  if (!process.argv.includes('--screens')) await videos()
  if (!process.argv.includes('--videos')) await screens()
} finally {
  await server.close()
}
