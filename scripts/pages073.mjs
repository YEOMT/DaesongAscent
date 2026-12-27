// Read the web-only bundle before build:portable adds an offline review copy.
import assert from 'node:assert/strict'
import { copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve, relative, isAbsolute, sep } from 'node:path'
import process from 'node:process'
import { URL } from 'node:url'
import { log } from 'node:console'

const root = resolve('dist')
assert(process.argv[2], 'Pass an unused staging directory outside dist')
const target = resolve(process.argv[2])
const staging = relative(root, target)
assert(isAbsolute(staging) || staging === '..' || staging.startsWith('..' + sep), 'Stage outside dist')
assert(lstatSync(root).isDirectory(), 'dist must be a real directory')
const names = new Set()
let total = 0
function walk(folder = '') {
  for (const item of readdirSync(join(root, folder))) {
    const name = folder ? folder + '/' + item : item
    const st = lstatSync(join(root, name))
    if (st.isDirectory()) {
      assert(['assets', 'licenses'].includes(name), 'Unexpected directory in dist')
      walk(name)
      continue
    }
    assert(st.isFile() && st.nlink === 1 && st.size > 0, 'Invalid entry in dist')
    const entry = name === 'index.html' || name === 'badge.svg'
    const asset = /^assets\/[A-Za-z0-9_-]+[.](?:js|css|woff2?|png|svg)$/.test(name)
    const license = /^licenses\/(?:Pretendard-OFL|fonts|react|rolldown|vite)[.]txt$/.test(name)
    assert(entry || asset || license, 'Inspect unexpected public file in dist')
    if (/[.](?:css|js)$/.test(name)) {
      const source = readFileSync(join(root, name), 'utf8')
      assert(!/[/][/*][#@]\s*sourceMappingURL\s*=/.test(source), 'Unexpected source map')
    }
    names.add(name)
    total += st.size
  }
}
walk()
assert(total < 1_000_000_000)
for (const name of ['index.html', 'badge.svg', 'licenses/Pretendard-OFL.txt']) {
  assert(names.has(name), 'Missing ' + name)
}
const url = new URL('https://yeomt.github.io/DaesongAscent/')
const html = readFileSync(join(root, 'index.html'), 'utf8')
const loaded = new Set()
function sourceLink(ref, base) {
  const link = new URL(ref, base)
  const name = link.pathname.slice(url.pathname.length)
  assert(
    link.origin === url.origin && link.pathname.startsWith(url.pathname) && names.has(name),
    'Bad asset URL: ' + ref,
  )
  loaded.add(name)
}
for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
  sourceLink(match[1], url)
}
for (const suffix of ['.js', '.css']) {
  assert(
    [...loaded].some((file) => file.endsWith(suffix)),
    'Missing entry ' + suffix,
  )
}
// This game ships a single Vite entry. Follow its emitted asset references as
// well as the HTML so stray screenshots, unused scripts and missing art fail CI.
for (const file of loaded) {
  if (!/\.(?:js|css)$/.test(file)) continue
  const source = readFileSync(join(root, file), 'utf8')
  const refs = file.endsWith('.js')
    ? /new URL\(\s*["'`]([^"'`]+\.(?:png|svg|woff2?))["'`]\s*,\s*import\.meta\.url\s*\)/g
    : /url\(\s*["']?([^"')\s]+)["']?\s*\)/g
  for (const [, ref] of source.matchAll(refs)) {
    if (!ref.startsWith('#') && !ref.startsWith('data:')) sourceLink(ref, new URL(file, url))
  }
}
for (const name of names) {
  if (name.startsWith('assets/')) assert(loaded.has(name), 'Unreferenced public asset: ' + name)
}
// Create a fresh private runner directory. Copy only validated web files, never the checkout.
mkdirSync(target)
for (const name of names) {
  const to = join(target, name)
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(join(root, name), to)
}
log('Pages web files', names.size, 'bytes', total)
