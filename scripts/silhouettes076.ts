// Set SHAPES076 when running tests/signatures076.test.ts to export paths.
import { chromium } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const shots: Record<string, string[]> = JSON.parse(await readFile(process.argv[2], 'utf8'))
const root = 'docs/verification/v0.7.6/shapes'
await mkdir(root, { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const images = await page.evaluate(async (samples) => {
    const panel = document.createElement('canvas')
    panel.width = 1712
    const c = panel.getContext('2d', { willReadFrequently: true })!
    const slices: string[] = []
    const signatures: Record<string, number[]> = {}
    const rows = Object.entries(samples)
    for (let start = 0; start < rows.length; start += 21) {
      const selected = rows.slice(start, start + 21)
      panel.height = selected.length * 87 + 37
      c.fillStyle = '#fffef9'
      c.fillRect(0, 0, panel.width, panel.height)
      c.font = 'bold 15px sans-serif'
      c.fillStyle = '#212e48'
      ;[
        'ID',
        '6%',
        '23%',
        '40%',
        '55%',
        '70%',
        '84%',
        '98%',
        '+0 ms',
        '+13 ms',
        '+31 ms',
        '+50 ms',
        '+104 ms',
      ].forEach((v, i) => c.fillText(v, i ? 112 + (i - 1) * 134 : 9, 24))
      const svg = selected
        .map(([, frames], j) =>
          frames
            .map(
              (body, i) =>
                '<svg x="' +
                (102 + i * 134) +
                '" y="' +
                (37 + j * 87) +
                '" width="134" height="87" viewBox="-77 -122 351 228">' +
                body +
                '</svg>',
            )
            .join(''),
        )
        .join('')
      const img = new Image()
      const url = URL.createObjectURL(
        new Blob(
          [
            '<svg xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round" width="1712" height="' +
              panel.height +
              '">' +
              svg +
              '</svg>',
          ],
          { type: 'image/svg+xml' },
        ),
      )
      img.src = url
      await img.decode()
      c.drawImage(img, 0, 0)
      URL.revokeObjectURL(url)
      for (const [j, [id]] of selected.entries()) {
        const y = 37 + j * 87
        const { data } = c.getImageData(102, y, 134 * 7, 87)
        // Discard all colour, the actor, labels and the strength of the hit.
        const points: number[] = []
        for (let i = 0; i < data.length; i += 4) if (data[i] < 145) points.push(i / 4)
        if (!points.length) throw Error('empty ' + id)
        signatures[id] = points
        c.fillStyle = '#212e48'
        c.fillText(id, 8, y + 48)
        c.fillStyle = '#9ddebd'
        c.fillRect(0, y, 1712, 1)
        for (const col of [7, 11]) c.fillRect(102 + 134 * col, y, 1, 87)
      }
      slices.push(panel.toDataURL().split(',')[1])
    }
    const pairs = []
    for (const [a, mask] of Object.entries(signatures)) {
      const set = new Set(mask)
      for (const [b, other] of Object.entries(signatures)) {
        if (a >= b || a === 'HI15' || b === 'HI15') continue
        let n = 0
        for (const i of other) if (set.has(i)) n++
        pairs.push({ a, b, overlap: n / (other.length + mask.length - n) })
      }
    }
    return { slices, similar: pairs.sort((a, b) => b.overlap - a.overlap).slice(0, 10), count: pairs.length }
  }, shots)
  for (const [i, b64] of images.slices.entries())
    await writeFile(root + '/' + (i + 1) + '.png', Buffer.from(b64, 'base64'))
  console.log(images.similar, images.count)
  const ids = Object.keys(shots)
  const body = images.slices
    .map(
      (_, i) =>
        '[' + ids[i * 21] + ' – ' + ids[Math.min(ids.length - 1, i * 21 + 20)] + '](' + (i + 1) + '.png)',
    )
    .join(' · ')
  const metrics = images.similar
    .map(({ a, b, overlap }) => '| ' + a + ' | ' + b + ' | ' + (overlap * 100).toFixed(1) + '% |')
    .join('\n')
  await writeFile(
    root + '/README.md',
    '# 동일 좌표의 공격 실루엣\n\n' +
      body +
      '\n\n실제 명령에서 읽은 카드별 첫 접점에 같은 출발점과 도착점, 피해 10, 정지 36ms를 적용했다. 학생 원화와 손 도구, 화면 흔들림, 공통 수치와 색상을 제외하고 준비·전개 7시점, 접점 4시점 및 회수 1시점을 그렸다. 왼쪽 ID는 행 구분용으로 비교에서 제외했다. 독 부여 전용 HI15는 별도의 상태 경로로 기록했다.\n\n## 직접 공격 앞 일곱 프레임의 유사도\n\n160종의 ' +
      images.count.toLocaleString('ko-KR') +
      '쌍을 축소한 이진 마스크로 비교했다. 겹치는 픽셀 수를 두 마스크가 차지한 전체 픽셀 수로 나눈 값이 높은 순서다. 이는 같은 도형을 찾는 보조 지표이며 소재를 알아보는 사람의 평가와 다를 수 있다.\n\n| A | B | 겹침 |\n| --- | --- | --- |\n' +
      metrics +
      '\n',
  )
} finally {
  await browser.close()
}
