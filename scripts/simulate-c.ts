import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { subjects, replayRun, firstOffers, rulesC, type Subject } from '../src/run'
import { batch, countFor, type Batch, type Row } from './course-c/measure'
import { trials, type Trial } from './course-c/run'
import { cells, report } from './course-c/report'
import { paired } from './course-c/paired'

type Job = { trial: Trial; seeds: number }
const file = fileURLToPath(import.meta.url)
const matrix = (s: Subject) =>
  Object.keys(firstOffers)
    .filter((id) => id.startsWith(s))
    .flatMap((id) => trials(s, id))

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
        if (slot % 12 === 0)
          console.error(new Date().toISOString(), slot + 1, '/', jobs.length, message.row.trial.starter)
        next()
      })
      next()
    })
  }
  await Promise.all(Array.from({ length: limit }, child))
  return results
}

function integer(raw: string | undefined, max: number) {
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1 || n > max) throw Error('잘못된 수 ' + raw)
  return n
}
function read(folder: string, seeds: number, subjectsToLoad: Subject[]) {
  const data = JSON.parse(readFileSync(resolve(folder, 'results.json'), 'utf8')) as {
    seeds: number
    rows: Row[]
  }
  const expected = subjectsToLoad.flatMap(matrix)
  if (
    data.seeds !== seeds ||
    data.rows.length !== expected.length ||
    data.rows.some(
      ({ trial, n, wins, hpDistribution }, i) =>
        JSON.stringify(trial) !== JSON.stringify(expected[i]) ||
        n !== countFor(trial, seeds) ||
        Object.values(hpDistribution).reduce((a, b) => a + b, 0) !== n ||
        n - (hpDistribution[0] ?? 0) !== wins,
    )
  )
    throw Error('시드 또는 조건 누락 ' + folder)
  const proofs: Record<string, string> = {}
  for (const name of readdirSync(resolve(folder, 'proof'))) {
    if (!name.endsWith('.json')) continue
    const raw = readFileSync(resolve(folder, 'proof', name), 'utf8').trim()
    const s = replayRun(raw)
    if (
      !s.result?.won ||
      !s.subject ||
      s.ruleset !== rulesC ||
      !subjectsToLoad.some((k) => k === s.subject) ||
      s.seed >= seeds ||
      name !== s.starterId + '-' + (s.route === 'GRADING' ? 'BROADCAST' : s.route) + '.json'
    )
      throw Error('승리 재생 불일치 ' + name)
    proofs[name] = raw
  }
  if (data.rows.filter((r) => r.trial.kind === 'live' && r.wins > 0).length !== Object.keys(proofs).length)
    throw Error('승리 기록 수 불일치')
  return { rows: data.rows, proofs }
}

async function main() {
  const args = process.argv.slice(2)
  let seeds = 100,
    workers = Math.min(2, availableParallelism()),
    out = '',
    merge = '',
    subject = '',
    refresh = false
  while (args.length) {
    const key = args.shift()
    if (key === '--seeds') seeds = integer(args.shift(), 1000)
    else if (key === '--workers') workers = integer(args.shift(), 16)
    else if (key === '--subject' && args.length) subject = args.shift()!
    else if (key === '--out' && args.length) out = resolve(args.shift()!)
    else if (key === '--merge' && args.length) merge = resolve(args.shift()!)
    else if (key === '--report') refresh = true
    else throw Error('simulate:c --seeds 100 --workers 2 --out docs/verification/v0.2-c/simulation')
  }
  const selected = subjects.filter((s) => !subject || s === subject)
  if (!selected.length || (subject && merge) || (refresh && !out))
    throw Error('과목과 출력 경로를 확인하세요.')
  const rows: Row[] = [],
    proofs: Record<string, string> = {}
  if (merge || refresh) {
    const groups = merge
      ? selected.map((s) => read(resolve(merge, s), seeds, [s]))
      : [read(out, seeds, selected)]
    for (const group of groups) {
      rows.push(...group.rows)
      Object.assign(proofs, group.proofs)
    }
  } else {
    const jobs = selected.flatMap(matrix).map((trial) => ({ trial, seeds }))
    const blocks = workers === 1 ? jobs.map((j) => batch(j.trial, seeds)) : await parallel(jobs, workers)
    for (const { row, proof } of blocks) {
      rows.push(row)
      if (proof) proofs[row.trial.starter + '-' + row.trial.route + '.json'] = proof
    }
  }
  console.log(
    '시드',
    seeds,
    '조건',
    rows.length,
    '판수',
    rows.reduce((x, r) => x + r.n, 0),
    '승리 재생',
    Object.keys(proofs).length,
  )
  if (!out) return
  mkdirSync(resolve(out, 'proof'), { recursive: true })
  if (!refresh) {
    writeFileSync(resolve(out, 'results.json'), JSON.stringify({ seeds, rows }) + '\n')
    for (const [name, raw] of Object.entries(proofs)) writeFileSync(resolve(out, 'proof', name), raw + '\n')
  }
  writeFileSync(resolve(out, 'README.md'), report(rows, seeds, proofs))
  writeFileSync(resolve(out, 'cells.tsv'), cells(rows))
  if (!subject && seeds >= 20) writeFileSync(resolve(out, 'paired.md'), paired())
}

if (process.argv[2] === '--worker')
  process.on('message', ({ trial, seeds }: Job) => process.send!(batch(trial, seeds)))
else await main()
