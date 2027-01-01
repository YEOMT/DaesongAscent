import process from 'node:process'
import console from 'node:console'
// Run the paired engine simulation in shards. The alternate art cap lives
// only in a separate verification bundle. Nothing is patched on disk.
import { build } from 'esbuild'
import { readFile, mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import os from 'node:os'
const dir = '.cache/wall094'
await mkdir(dir, { recursive: true })
const config = { entryPoints: ['scripts/simulate094.ts'], bundle: true, platform: 'node', format: 'esm' }
const output = dir + '/engine.mjs'
await build({ ...config, outfile: output })
const art = dir + '/art6.mjs'
await build({
  ...config,
  outfile: art,
  plugins: [
    {
      name: 'art6',
      setup(b) {
        b.onLoad({ filter: /battle09\.ts$/ }, async ({ path }) => {
          const original = await readFile(path, 'utf8')
          const contents = original.replace(
            'this.echo(this.record, 0.5, 8, uid)',
            'this.echo(this.record, 0.5, 6, uid)',
          )
          if (contents === original) throw Error('Missing art cap site')
          return { contents, loader: 'ts' }
        })
      },
    },
  ],
})
const lanes = Number(process.env.LANES ?? 4)
const variants = [
  ['base', 0, 14],
  ['base', 0, 80],
  ['base', 1, 14],
  ['base', 2, 14],
  ['base', 3, 14],
  ['rare', 0, 14],
  ['skip', 0, 14],
  ['upgrade', 0, 14],
  ['history', 0, 80, 'HI'],
  ['trade', 0, 14, 'SO'],
  ['art6', 0, 14, 'AR'],
  ['art6', 0, 80, 'AR'],
]
for (const [variant, focus, width, only = ''] of variants) {
  const name = [variant, focus, width].join('-')
  if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue
  const env = { ...process.env, FOCUS094: focus, WIDTH094: width, POLICY094: variant, ONLY094: only }
  const module = variant === 'art6' ? art : output
  const run = (...args) =>
    new Promise((resolve, reject) => {
      const p = spawn(process.execPath, ['--max-old-space-size=480', module, ...args], {
        stdio: 'inherit',
        env,
        windowsHide: true,
      })
      try {
        os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL)
      } catch {
        /* child may have exited */
      }
      p.on('close', (code) => (code ? reject(Error(name + ' stopped ' + code)) : resolve()))
    })
  console.log('BEGIN', name, new Date().toISOString())
  await Promise.all(Array.from({ length: lanes }, (_, i) => run(i, lanes)))
  await run('report')
  console.log('DONE', name, new Date().toISOString())
}
