// Produce an offline review copy. Restrict this transform to the single-entry Vite build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { version } from '../package.json'

const asset = (file: string, mime: string) =>
  'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
const badge = asset('dist/badge.svg', 'image/svg+xml')
const text = (file: string) => readFileSync(file, 'utf8')
const entries = readdirSync('dist/assets')
function entry(ext: string) {
  const matches = entries.filter((n) => n.endsWith(ext))
  if (matches.length !== 1) throw new Error('단일 번들이 필요합니다. ' + ext)
  return text(join('dist/assets', matches[0]))
}
// Vite's relative base emits new URL("id-HASH.png",import.meta.url).href
// for JS imports, and url(./id-HASH.svg) in CSS. Only inline emitted files.
// Keep the v041 JSON and import.meta.glob source keys as ordinary strings.
const images = new Map(
  entries
    .filter((file) => /\.(png|svg)$/.test(file))
    .map((file) => [
      file,
      asset(join('dist/assets', file), file.endsWith('.png') ? 'image/png' : 'image/svg+xml'),
    ]),
)
const embedded = new Set<string>()
function image(file: string) {
  const contents = images.get(file)
  if (!contents) throw new Error('빌드 이미지 누락 ' + file)
  embedded.add(file)
  return contents
}
const css = entry('.css')
  .replace(
    /url\(["']?(?:\.\/)?([\w.-]+\.(woff2?))["']?\)/g,
    (_, file, kind) => 'url(' + asset(join('dist/assets', file), 'font/' + kind) + ')',
  )
  .replace(
    /url\(["']?(?:\.\/)?(?:assets\/)?([\w.-]+\.(?:png|svg))["']?\)/g,
    (_, file: string) => 'url(' + image(file) + ')',
  )
const bundle = entry('.js')
// Raw event artwork has no emitted URL. Verify the actual keys included in both bundles.
for (const [dir, count] of [
  ['v05/events', 128],
  ['v071/scenes', 36],
] as const) {
  const icons = readdirSync('src/ui/' + dir).filter((name) => name.endsWith('.svg'))
  if (icons.length !== count) throw Error('사건 원화 수량 오류 ' + dir)
  for (const name of icons)
    if (!bundle.includes('/' + dir.split('/')[1] + '/' + name)) throw Error('사건 그림 누락 ' + name)
}
const code = bundle
  .replace(/\.\/audio\/bgm\/[\w-]+\.mp3/g, (file) => asset(join('dist', file), 'audio/mpeg'))
  .replaceAll('./badge.svg', badge)
  .replace(
    /(["'`])(?:\.\/)?(?:assets\/)?([\w.-]+\.(?:png|svg))\1/g,
    (original, quote: string, file: string) => (images.has(file) ? quote + image(file) + quote : original),
  )
  .replace(/<\/script/gi, '<\\/script')
const missing = [...images.keys()].filter((file) => !embedded.has(file))
if (missing.length) throw Error('인라인 이미지 누락 ' + missing.join(', '))
const licenses = readdirSync('dist/licenses')
  .map((n) => text(join('dist/licenses', n)))
  .join('\n\n')
const html = text('dist/index.html')
  .replaceAll('./badge.svg', badge)
  .replace(/<script type="module"[^>]+><\/script>/, () => '<script type="module">' + code + '</script>')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () => '<script type="text/plain" id="third-party-notices">' + licenses + '</script></body>',
  )
if (!html.includes(code) || !html.includes(css) || /url\(["']?[^)]+\.woff/.test(css))
  throw Error('인라인 자산 검사 실패')
const file = 'dist/DaesongAscent-v' + version + '.html'
writeFileSync(file, html)
console.log(file)
