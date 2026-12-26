import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { subjects, replayRun } from '../src/run'
import { batch, type Batch, type Summary } from './ascent/measure'
import type { Setup } from './ascent/run'
import { report } from './ascent/report'

type Job = { setup: Setup; seeds: number; common: boolean }
const file = fileURLToPath(import.meta.url)

async function parallel(jobs: Job[], limit: number): Promise<Batch[]> {
  const results: Batch[] = new Array(jobs.length)
  let cursor = 0
  function child() {
    return new Promise<void>((done, fail) => {
      const worker = fork(file, ['--worker'], {
        execArgv: ['--import', 'tsx'],
        stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      })
      let slot = 0
      function next() {
        if (cursor >= jobs.length) {
          worker.disconnect()
          return
        }
        slot = cursor++
        worker.send(jobs[slot])
      }
      worker.on('error', fail)
      worker.on('exit', (code) => (code === 0 ? done() : fail(new Error('검증 프로세스 종료 ' + code))))
      worker.on('message', (message: Batch) => {
        results[slot] = message
        const { route, starter, common } = message.summary
        console.error([new Date().toISOString(), starter, route, common ? 'common' : 'run'].join(' '))
        next()
      })
      next()
    })
  }
  await Promise.all(Array.from({ length: limit }, child))
  return results
}

function integer(raw: string | undefined, cap: number) {
  const n = Number(raw)
  if (!Number.isSafeInteger(n) || n < 1 || n > cap) throw new Error('범위 밖의 인수 ' + raw)
  return n
}

async function main() {
  const args = process.argv.slice(2)
  let seeds = 1000,
    workers = Math.min(4, availableParallelism()),
    out = '',
    refresh = false,
    shard = '',
    merge = ''
  while (args.length) {
    const k = args.shift()
    if (k === '--seeds') seeds = integer(args.shift(), 10000)
    else if (k === '--workers') workers = integer(args.shift(), 16)
    else if (k === '--out' && args.length) out = resolve(args.shift()!)
    else if (k === '--report') refresh = true
    else if (k === '--subject' && args.length) shard = args.shift()!
    else if (k === '--merge' && args.length) merge = resolve(args.shift()!)
    else throw new Error('simulate:b --seeds 1000 --workers 4 --out docs/verification/v0.2-b/simulation')
  }
  if (shard && (merge || !subjects.some((s) => s === shard)))
    throw Error('과목은 EN, SC, TE, PE 중 하나여야 합니다.')
  if (merge) {
    const rows: Summary[] = []
    const proofs: Record<string, string> = {}
    for (const subject of subjects) {
      const dir = resolve(merge, subject)
      const summary = JSON.parse(readFileSync(resolve(dir, 'results.json'), 'utf8')) as {
        rows: Summary[]
        seeds: number
      }
      if (rows.length && summary.seeds !== seeds) throw Error('시드 수 불일치')
      seeds = summary.seeds
      if (
        summary.rows.length !== 8 ||
        summary.rows.some((r) => r.subject !== subject || Object.values(r.rows).some((v) => v.n !== seeds)) ||
        new Set(summary.rows.map((s) => [s.path, s.route, s.common].join('/'))).size !== 8
      )
        throw Error('과목별 집계 누락 ' + subject)
      rows.push(...summary.rows)
      for (const name of readdirSync(resolve(dir, 'proof'))) {
        if (!name.endsWith('.json')) continue
        const text = readFileSync(resolve(dir, 'proof', name), 'utf8').trim()
        const state = replayRun(text)
        if (!state.result?.won || state.subject !== subject || Object.hasOwn(proofs, name))
          throw Error('승리 증거 불일치 ' + name)
        proofs[name] = text
      }
    }
    rows.sort((x, y) => Number(x.common) - Number(y.common))
    write(out, rows, seeds, proofs, '')
    return
  }
  if (refresh) {
    if (!out) throw Error('보고서 폴더를 지정하세요.')
    const data = JSON.parse(readFileSync(resolve(out, 'results.json'), 'utf8'))
    writeFileSync(resolve(out, 'README.md'), report(data.rows, data.seeds))
    return
  }
  const jobs: Job[] = []
  for (const common of [false, true])
    for (const subject of subjects)
      for (const path of [0, 1])
        for (const route of ['NOISE', 'BROADCAST'] as const)
          jobs.push({ setup: { subject, path, route }, seeds, common })
  const blocks =
    workers === 1
      ? jobs
          .filter((j) => !shard || j.setup.subject === shard)
          .map(({ setup, seeds, common }) => batch(setup, seeds, common))
      : await parallel(
          jobs.filter((j) => !shard || j.setup.subject === shard),
          workers,
        )
  const rows: Summary[] = blocks.map((b) => b.summary)
  const proof = Object.assign({}, ...blocks.map((b) => b.proof)) as Record<string, string>
  write(out, rows, seeds, proof, shard)
}

function write(out: string, rows: Summary[], seeds: number, proof: Record<string, string>, shard: string) {
  const totals = rows.flatMap((r) => Object.values(r.rows))
  const info = {
    seeds,
    attempts: totals.reduce((n, r) => n + r.n, 0),
    timeouts: totals.reduce((n, r) => n + r.timeout, 0),
    replays: Object.keys(proof).length,
  }
  if (out) {
    mkdirSync(resolve(out, 'proof'), { recursive: true })
    for (const [file, data] of Object.entries(proof)) writeFileSync(resolve(out, 'proof', file), data + '\n')
    writeFileSync(resolve(out, 'results.json'), JSON.stringify({ ...info, rows }, null, 1) + '\n')
    if (!shard) writeFileSync(resolve(out, 'README.md'), report(rows, seeds))
    console.log(JSON.stringify(info))
  } else console.log(JSON.stringify({ ...info, rows }, null, 1))
  if (info.timeouts || (seeds >= 1000 && info.replays < (shard ? (shard === 'EN' ? 6 : 4) : 18)))
    process.exitCode = 1
}

if (process.argv[2] === '--worker' && process.send) {
  process.on('message', ({ setup, seeds, common }: Job) => process.send!(batch(setup, seeds, common)))
} else await main()
