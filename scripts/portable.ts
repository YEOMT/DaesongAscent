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
const css = entry('.css').replace(
  /url\(["']?(?:\.\/)?([\w.-]+\.(woff2?))["']?\)/g,
  (_, file, kind) => 'url(' + asset(join('dist/assets', file), 'font/' + kind) + ')',
)
const code = entry('.js')
  .replace(/\.\/audio\/bgm\/[\w-]+\.mp3/g, (file) => asset(join('dist', file), 'audio/mpeg'))
  .replaceAll('./badge.svg', badge)
  .replace(/<\/script/gi, '<\\/script')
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
