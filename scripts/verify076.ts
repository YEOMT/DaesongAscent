import { chromium, webkit, type Page } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import type { Case076 } from '../tests/verify076-fixtures'
import { normal, early, branches, profiles, special, byId } from './verify076-cases'
import { gallery076 } from './verify076-gallery'

// Local-only Playwright evidence run. No injected commands or alternate
// renderer. The browser page clicks Battle controls for every command.
const flags = new Set(process.argv.slice(2))
const root = 'docs/verification/v0.7.6'
const captures = root + '/captures'
const browserName = flags.has('--webkit') ? 'webkit' : 'chromium'
const movie = flags.has('--video')
const compare = flags.has('--before') ? '075' : flags.has('--after') ? '076' : undefined
const comparisons = [
  'BA01',
  'SC12',
  'HO_TE',
  'MU01',
  'MU15',
  'SC02',
  'SC13',
  'PE09',
  'PE14',
  'MA03',
  'MA13',
  'AR04',
  'AR16',
  'SO02',
  'SO11',
  'SO_SC',
  'SO_AR',
  'PE08',
  'PE19',
  'PE20',
  'MA_PE',
]
const profilesOnly = browserName === 'webkit' || flags.has('--profiles')
const pilot = flags.has('--pilot')
const file = profilesOnly ? 'cases-' + browserName : 'cases'
const cache = '.cache/verify076/' + file + (pilot ? '-pilot' : '') + '.json'
const viewports = profilesOnly
  ? [
      [320, 568],
      [390, 844],
      [844, 390],
      [1024, 768],
      [1366, 768],
    ]
  : [[1366, 768]]
const cases = profilesOnly ? profiles : pilot ? branches : [...normal, ...early, ...branches]
const pageUrl = process.env.URL076 ?? 'http://127.0.0.1:14077'
const focus = new Set(process.env.ID076?.split(',') ?? [])
const recapture = flags.has('--recapture')
const only = focus.size > 0 || recapture
type Result = Awaited<ReturnType<Window['verify076']['end']>>
type Report = {
  index: number
  spec: Case076
  viewport: string
  detail?: Result
  picture?: string
  error?: string
}

function issue(spec: Case076, r: Result) {
  const { id, fixture } = spec
  const shapes = r.marks[id] ?? []
  const hits = r.hits.filter((e) => e.from === 'student')
  const illegal = fixture === 'empty' && ['EN03', 'EN18', 'HI05'].includes(id)
  if (!r.clean) return '종료 뒤 효과 잔류'
  if (illegal) return r.commands.length || r.activations.length || hits.length ? '입력 거절 실패' : undefined
  if (!r.commands.length) return '명령 미승인'
  if (id === 'HI15' && (hits.length || r.poison.some((p) => p <= 0))) return '독 전용 판정 오류'
  if (fixture === 'early' && (!hits.some((e) => e.kill) || hits.filter((e) => e.to === 'e1').length !== 1))
    return '사망 후 추가 타격 또는 미처치'
  if (fixture === 'block' && (!hits[0]?.block || hits[0].damage)) return '전량 방어 불일치'
  if (fixture === 'partial' && (!hits[0]?.block || !hits[0].damage)) return '부분 방어 불일치'
  if (fixture === 'full' && id !== 'HI15' && (!hits.length || hits.some((e) => e.kill)))
    return '정상 공격 결과 불일치'
  if (fixture === 'discard' && !hits.some((e) => e.id === 'TE14')) return '선택 버림 타격 누락'
  if (fixture === 'evade' && !r.hits.some((e) => e.dodge && e.damage === 0)) return '회피 판정 누락'
  if (fixture === 'disrupt' && !r.hits.some((e) => e.disrupt && e.raw > e.damage)) return '교란 판정 누락'
  if (fixture === 'turn') return r.activations.length || hits.length ? '일괄 버림의 오발동' : undefined
  if (
    id === 'EN_SC' &&
    ['refund', 'lost'].includes(fixture ?? '') &&
    r.extra.includes('REFUND=4') !== (fixture === 'refund')
  )
    return '체력 반환 조건 불일치'
  if (
    id === 'ET12' &&
    ['refund', 'break'].includes(fixture ?? '') &&
    !r.extra.includes(fixture === 'refund' ? 'PROMISE=2' : 'PROMISE=0')
  )
    return '약속 성립 조건 불일치'
  if (
    id === 'TE_MU' &&
    ['refund', 'lost'].includes(fixture ?? '') &&
    r.hits.filter((e) => e.cause === 'machine').length !== (fixture === 'refund' ? 2 : 0)
  )
    return '예약 발동 조건 불일치'
  if (id === 'TE_EN' && fixture === 'refund' && !r.extra.includes('guard=12')) return '다음 턴 반환 누락'
  if (pilot || spec.speed === 0 || fixture === 'skip') return
  if (!shapes.length) return '전용 SVG 도형 미검출'
  if (spec.reduced)
    return shapes.some((s) => s.phase !== 'contact') ? '감소 모션에서 이동 도형 검출' : undefined
  if (fixture === 'full' || fixture === 'early') {
    const expected = ['prepare', 'travel', 'contact']
    if (special.some((x) => x.id === id)) expected.push('finish')
    if (!expected.every((phase, i) => shapes[i]?.phase === phase)) return '단계 순서·표식 불일치'
  }
  if (spec.loss !== undefined) {
    const level = [1, 7, 15, 25].filter((min) => spec.loss! >= min).length
    if (hits[0]?.damage !== spec.loss || r.contacts[0]?.power !== level) return '피격 강도 경계 불일치'
  }
  const real = hits.filter((e) => e.cause !== 'burn' && e.cause !== 'poison' && e.cause !== 'resonance')
  const expected = real.map((h) => h.id + '/' + h.to).sort()
  const actual = r.contacts.map((h) => h.id + '/' + h.to).sort()
  if (id === 'HI15') {
    if (r.contacts.some((h) => h.power) || actual.length !== r.poison.length) return '독 표식 불일치'
  } else if (id === 'KO_EN' && fixture === 'empty') {
    if (r.contacts.some((h) => h.power || h.to !== 'student')) return '피해 0에 적 피격 발생'
  } else if (expected.join(',') !== actual.join(',')) return '타격별 대상 불일치 ' + expected + ' → ' + actual
  if (hits.some((x) => x.id === id && x.raw > 0) && !shapes.some((x) => x.phase === 'contact'))
    return '접촉 도형 미검출'
}
async function single(page: Page, spec: Case076, index: number, report: Report) {
  const capture =
    !pilot &&
    !profilesOnly &&
    index < normal.length &&
    spec.hero === 'girl' &&
    !spec.up &&
    special.some((x) => x.id === spec.id)
  const actual = await page.evaluate(async (spec) => {
    const battle = window.verify076
    battle.load(spec)
    await battle.play()
    if (spec.id === 'HO20') await battle.choose?.()
    return {
      hero: document.querySelector('.battle')?.getAttribute('data-mint-hero'),
      viewport: innerWidth + '×' + innerHeight,
    }
  }, spec)
  if (actual.hero !== (spec.hero ?? 'boy')) throw Error('학생 불일치')
  if (actual.viewport !== report.viewport) throw Error('해상도 불일치 ' + actual.viewport)
  if (capture) {
    const pos = await page.evaluate(() => {
      const v = window.verify076
      for (let i = 0; i < 28; i++) {
        const phases = v.frame(12)
        if (i >= 15 && phases.includes('travel')) return 'travel'
        if (phases.includes('contact')) return 'contact'
      }
      return ''
    })
    if (!pos) throw Error('촬영할 전개·접점이 없음')
    const rect = await page.locator('.stage').boundingBox()
    if (!rect) throw Error('무대 없음')
    const picture = 'captures/' + spec.id + '.jpg'
    await page.screenshot({ path: root + '/' + picture, type: 'jpeg', quality: 82, clip: rect })
    report.picture = picture
  }
  const result = await page.evaluate(() => window.verify076.end())
  report.detail = result
  const msg = issue(spec, result)
  if (msg) throw Error(msg + ' ' + result.activations.join('/'))
}
async function open(page: Page) {
  await page.goto(pageUrl + '/tests/verify076.html' + (movie ? '' : '?manual'), { timeout: 90000 })
  await page.waitForFunction(() => !!window.verify076, null, { polling: 100 })
}
async function verify() {
  await mkdir('.cache/verify076', { recursive: true })
  await mkdir(captures, { recursive: true })
  const previous: Report[] = only ? JSON.parse(await readFile(cache, 'utf8').catch(() => '[]')) : []
  if (recapture && previous.filter((x) => x?.picture).length !== 60)
    throw Error('전체 표를 만든 뒤 전설·융합 화면을 다시 촬영하세요.')
  const reports: Report[] = []
  const browser = await (browserName === 'webkit' ? webkit : chromium).launch()
  console.log(browserName, browser.version(), file)
  try {
    if (compare) {
      const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, locale: 'ko-KR' })
      await open(page)
      for (const id of comparisons) {
        const spec: Case076 = { id, hero: 'boy', duo: true, fixture: 'full' }
        await page.evaluate(async (spec) => {
          const v = window.verify076
          v.load(spec)
          await document.fonts.ready
          await v.play()
          for (let i = 0; i < 20; i++) v.frame(12)
        }, spec)
        const clip = await page.locator('.stage').boundingBox()
        if (!clip) throw Error('비교 무대 없음')
        await page.screenshot({
          path: captures + '/' + compare + '-' + id + '.jpg',
          type: 'jpeg',
          quality: 86,
          clip,
        })
        const result = await page.evaluate(() => window.verify076.end())
        if (!result.clean || !result.hits.length || (compare === '076' && !result.activations.length))
          throw Error('비교 재생 실패 ' + id)
      }
      await page.close()
      return
    }
    if (movie) {
      const viewport = { width: 1024, height: 640 }
      const context = await browser.newContext({ viewport, locale: 'ko-KR' })
      const page = await context.newPage()
      await open(page)
      const ids = ['BA01', 'PE09', 'KO14', 'SO_SC', 'HO_TE', 'BA01', 'HI15', 'SC12', 'AR_MU', 'HI12']
      await page.evaluate(async () => {
        window.verify076.load({ id: 'BA01', hero: 'boy', duo: true })
        await document.fonts.ready
        await Promise.all(Array.from(document.images, (img) => img.decode()))
      })
      await page.screencast.start({ path: root + '/video076.webm', size: viewport })
      for (const [i, id] of ids.entries()) {
        const spec: Case076 = { id, hero: i < 5 ? 'boy' : 'girl', duo: true, fixture: 'full' }
        const result = await page.evaluate(async (s) => {
          window.verify076.load(s)
          // A short still in the recording makes each new hand readable.
          await new Promise((resolve) => setTimeout(resolve, 300))
          await window.verify076.play()
          const result = await window.verify076.end()
          await new Promise((resolve) => setTimeout(resolve, 150))
          return result
        }, spec)
        if (!result.clean || !result.activations.length) throw Error('대표 녹화 실패 ' + id)
      }
      await page.screencast.stop()
      await context.close()
      return
    }
    const jobs = viewports.flatMap(([width, height], v) =>
      cases.map((spec, i) => ({ width, height, spec, index: v * cases.length + i })),
    )
    const start = Date.now()
    let done = 0
    async function worker() {
      const page = await browser.newPage({ locale: 'ko-KR' })
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'warning' && m.text().includes('전투 연출')) errors.push(m.text())
      })
      await open(page)
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { width, height, spec, index } = job
        const selected = recapture ? !!previous[index]?.picture : focus.has(spec.id)
        if (only && !selected) {
          if (previous[index]) {
            if (JSON.stringify(previous[index].spec) !== JSON.stringify(spec))
              throw Error('검증 조건이 달라 전체 표를 다시 생성해야 합니다.')
            reports[index] = previous[index]
          }
          continue
        }
        if (page.viewportSize()?.width !== width) await page.setViewportSize({ width, height })
        const viewport = width + '×' + height
        const report: Report = { index, spec, viewport }
        try {
          await single(page, spec, index, report)
          if (errors.length) throw Error(errors.join('; '))
        } catch (error) {
          report.error = String(error).split('\n')[0]
          console.log('FAIL', index, spec, report.error)
        }
        errors.length = 0
        reports[index] = report
        if (++done % 50 === 0) console.log(done, Math.round((Date.now() - start) / 1000) + 's')
      }
    }
    await Promise.all(
      Array.from({ length: Number(process.env.WORKERS076 ?? (profilesOnly ? 1 : 2)) }, worker),
    )
    await writeFile(cache, JSON.stringify(reports))
    const valid = reports.filter(Boolean)
    const failed = valid.filter((x) => x.error)
    console.log(
      valid.length + ' rows, ' + failed.length + ' failed',
      Math.round((Date.now() - start) / 1000) + 's',
    )
    if (failed.length) process.exitCode = 1
    if (!pilot && valid.length === viewports.length * cases.length) await publish(valid)
  } finally {
    await browser.close()
  }
}
async function publish(reports: Report[]) {
  const cells: (string | number)[][] = [
    [
      'id',
      'hero',
      'upgrade',
      'fixture',
      'browser',
      'viewport',
      '편성',
      '명령',
      '대상·피해',
      '타격 수',
      '전용 도형 단계·최초 확인 ms',
      '화면 접점·강도',
      '분기·소모 표식',
      '조건·추가 결과',
      '종료 정리',
      '캡처',
      '결과',
      '오류',
    ],
  ]
  for (const { spec, viewport, detail: d, picture, error } of reports) {
    const { id, hero = 'boy', up = 0, fixture = 'full', duo, ...options } = spec
    const hits = d?.hits.filter((e) => e.from === 'student') ?? []
    cells.push([
      id,
      hero,
      up,
      fixture +
        ' ' +
        Object.entries(options)
          .map(([k, v]) => k + '=' + v)
          .join(' '),
      browserName,
      viewport,
      duo ? 'GRADING' : 'MILK071',
      JSON.stringify(d?.commands ?? []),
      hits
        .map(
          (e) =>
            (e.cause ? e.cause + ' ' : e.id !== id ? e.id + ' ' : '') +
            e.to +
            '→' +
            e.damage +
            (e.block ? ' 방어' + e.block : '') +
            (e.kill ? ' 처치' : ''),
        )
        .join(' / '),
      hits.length,
      d
        ? Object.entries(d.marks)
            .flatMap(([key, marks]) => marks.map((m) => key + '-' + m.phase + '@' + m.ms))
            .join(' ') || '없음'
        : '',
      d?.contacts
        .map((e) => (e.auto ? '예약 ' : '') + e.id + ' ' + e.to + '×' + e.beat + ' 강도' + e.power)
        .join(' / ') || '없음',
      d?.conditions.join(' ') || '없음',
      d
        ? d.extra.join(' ') +
          ' · 뽑기 ' +
          d.draw +
          ' · 독 ' +
          d.poison.join('/') +
          ' · ' +
          d.phase +
          d.hits
            .filter((e) => e.to === 'student')
            .map(
              (e) =>
                ' · 학생 피해 ' +
                e.damage +
                ' 방어 ' +
                e.block +
                ' 교란 ' +
                e.disrupt +
                (e.dodge ? ' 회피' : ''),
            )
            .join('')
        : '',
      d?.clean ? '정리됨' : '확인 필요',
      picture ?? '',
      error ? 'FAIL' : 'PASS',
      error ?? '',
    ])
  }
  const csv = cells
    .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
    .join('\r\n')
  await writeFile(root + '/' + file + '.csv', '\ufeff' + csv + '\r\n')
  if (profilesOnly) return
  const examples = reports.filter((r) => r.picture)
  const lines = [
    '# 실제 전투 장면',
    '',
    '검수용 전투에서 실제 손패 버튼과 대상, 비용이나 버림을 선택했다. 학생·대상별 타격과 독 표식은 승인된 명령의 이벤트와 전투 화면에 나타난 SVG를 대조했다. 준비, 전개, 접촉, 마무리 중 내부 도형의 가로와 세로가 모두 있는 단계만 기록했다.',
    '',
    '[화면 모아보기](gallery.html) · [전체 판정표](cases.csv) · [Chromium 해상도별](cases-chromium.csv) · [WebKit 해상도별](cases-webkit.csv) · [대표 녹화](video076.webm)',
    '',
    '## 같은 공격의 전후 비교',
    '',
    '남학생과 적 둘이 마주 선 같은 교실에서 1배속으로 재생했다. 가로 1024, 세로 640 화면에서 시작 240ms의 전투 무대를 잘라 두었다. 큰 화면은 그림을 눌러 볼 수 있다.',
    '',
    '| 카드 | 0.7.5 | 0.7.6 |',
    '| --- | --- | --- |',
    ...comparisons.map(
      (id) =>
        '| ' +
        id +
        ' ' +
        byId.get(id)!.name +
        ' | ![변경 전 ' +
        id +
        '](captures/075-' +
        id +
        '.jpg) | ![변경 후 ' +
        id +
        '](captures/076-' +
        id +
        '.jpg) |',
    ),
    '',
    '## 전설과 융합',
    '',
    '여학생이 기본 카드를 사용하는 전개 또는 접촉 장면이다. 1366×768 화면에서 무대만 잘랐다.',
    '',
  ]
  for (const rarity of ['전설', '융합']) {
    lines.push('### ' + rarity, '', '| 카드 | 주 소재 |', '| --- | --- |')
    for (const r of examples) {
      const item = byId.get(r.spec.id)!
      if (item.rarity === rarity)
        lines.push('| [' + item.id + ' ' + item.name + '](' + r.picture + ') | ' + item.signature + ' |')
    }
    lines.push('')
  }
  lines.push(
    '## 검증표 읽기',
    '',
    '- 정규 등반 규칙판 run-0.7.1과 시드 11을 사용한다. 합성 덱과 전투 직전 자원은 테스트 페이지에만 있다. 실제 등반 저장이나 시드 추첨에는 연결하지 않는다.',
    '- full은 체력 180의 적 둘과 자원을 준비한 조건이다. 각 카드의 기본본과 강화본을 두 학생으로 나눈 560행이다. early는 첫 대상의 체력만 1로 낮췄다. 독만 거는 HI15를 제외하고, 처치 후 독을 옮기는 HI18만 두 번째 적을 남겼다.',
    '- empty는 자원 없는 시작, turn은 턴 종료, discard는 선택 버림, refund는 다음 턴까지 이어지는 성공, lost와 break는 무산 조건이다. block·partial·evade·disrupt는 방어·회피·교란 사례다.',
    '- 타격 수는 엔진이 학생을 출처로 기록한 피해 이벤트 수다. 화면 접점은 카드, 대상, 타격 순번과 피격 강도를 적었다. 화상 정산, 독, 공명은 직접 타격으로 다시 그리지 않는다. 독만 주거나 방어만 하는 경우는 상태 도형을 별도로 확인한다.',
    '- 분기·소모 표식은 화면의 카드 ID / 대상 / 조건 성립 표시 / 도형이 참조한 값 순서다. 추가 결과에는 실제 엔진의 상태 변화, 뽑기 수, 적 순서대로 남은 독을 적었다.',
    '- 표와 정지 화면은 Playwright의 테스트 페이지에서 프레임을 전진시켜 수집했다. low는 프레임 간격을 45ms로 늘려 저사양 경로를 확인한 경우다. 대표 녹화는 브라우저의 기본 프레임 시계로 재생했다.',
    '',
  )
  await writeFile(root + '/gallery.md', lines.join('\n'))
  await gallery076(root, comparisons)
}
const server = process.env.URL076
  ? undefined
  : await createServer({
      root: compare === '075' ? (process.env.BEFORE076 ?? '.local-tools/game075') : undefined,
      server: { port: 14077, host: '127.0.0.1', hmr: false, watch: null, strictPort: true },
      optimizeDeps: { entries: ['tests/verify076.html'] },
      cacheDir: process.cwd() + '/.cache/verify076-vite-' + (compare === '075' ? 'before' : 'after'),
      clearScreen: false,
    })
try {
  await server?.listen()
  await verify()
} finally {
  await server?.close()
}
