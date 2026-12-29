// node --import tsx scripts/simulate09.ts [seeds=1] [first|pairs|both] [workers=1]
// The 100-seed matrix uses a shared prefix through floor 9. First-term
// runs use ordinary commands only. Pair comparisons explicitly use a
// controlled, equal-size 21F fixture, then resume the production reducer.
// Set CHECKPOINT09 to a directory to save independent subject/seed rows.
// Add a STOP file to pause. Remove it to resume; REPORT09=1 reads saved rows only.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { partner05, start09, subjects07, type Run09, type Subject07 } from '../src/run'
import { strictRarity } from '../src/run/reward06'
import { addCard } from '../src/run/term'
import { candidates08 } from '../src/run/map08'
import { starters08, snapshot08 } from '../src/run/unlock08'
import { victory05 } from '../src/run/advance05'
import { act, turn, enroll, profile, path } from './policy09'
import { type Command } from '../src/core'

type Policy = 'left' | 'turn'
type Route = 'easy' | 'elite' | 'same' | 'mixed'
const count = Number(process.argv[2] ?? 1),
  mode = process.argv[3] ?? 'both',
  workers = Number(process.argv[4] ?? 1)
if (
  !Number.isSafeInteger(count) ||
  count < 1 ||
  !Number.isSafeInteger(workers) ||
  workers < 1 ||
  !['first', 'pairs', 'both'].includes(mode)
)
  throw Error('invalid arguments')
function counters() {
  return {
    arrival: 0,
    checks: 0,
    totalDamage: 0,
    trace: '',
    miss: 0,
    survived: 0,

    offers: 0,
    rejected: 0,
    seen: false,
    taken: false,
  }
}
function climb(start: Run09, policy: Policy, route: Route, until: number, m = counters()) {
  let s = start,
    queue: Command[] = []
  while (s.floor < until && s.phase !== 'RESULT' && !(s.floor === 9 && s.phase === 'MAP' && until === 10)) {
    if (s.rev > 1600) throw Error('command cap ' + s.seed + ' ' + s.floor)
    if (s.phase === 'BATTLE') {
      const b = s.battle!
      if (!queue.length) queue = turn(b, policy)
      if (b.rev === 0 && s.floor === 20) m.arrival = s.hp
      const command = queue.shift()!
      const next = act(s, { kind: 'COMBAT', command })
      for (const e of next.events.slice(s.events.length))
        if (e.type === 'DAMAGE' && e.target !== 'student') m.totalDamage += e.damage
      if (next.phase !== 'BATTLE' || next.battle?.turn !== b.turn)
        m.trace += JSON.stringify([
          s.encounter,
          b.turn,
          b.hand,
          command,
          next.hp,
          next.battle?.enemies.map((e) => e.hp),
        ])
      const pending = next.battle?.exam09?.pending
      if (
        pending &&
        pending.graded === b.turn &&
        pending.due === b.turn + 1 &&
        next.battle?.turn === pending.due
      ) {
        m.checks++
        if (!pending.ok) m.miss++
      }
      if (
        b.exam09?.pending?.ok === false &&
        b.exam09.pending.due === b.turn &&
        next.phase !== 'RESULT' &&
        (next.battle?.turn !== b.turn || next.phase !== 'BATTLE')
      )
        m.survived++
      if (next.phase !== 'BATTLE' || next.battle?.turn !== b.turn) queue = []
      s = next
    } else {
      const c = path(s, route)
      if (c.kind === 'REWARD') {
        m.offers++
        if (!c.card) m.rejected++
        if (s.offer!.tiers?.includes('전설')) m.seen = true
        if (c.card && strictRarity(c.card) === '전설') m.taken = true
      }
      s = act(s, c)
    }
  }
  return { s, m }
}
function record(
  start: ReturnType<typeof climb>,
  policy: Policy,
  route: Route,
  first: Subject07,
  starter: string,
  full: boolean,
  second?: Subject07,
) {
  const {
    s,
    m: { trace, ...m },
  } = start
  const hash = createHash('sha256')
    .update(JSON.stringify([s.rewards, trace]))
    .digest('hex')
  return {
    first,
    second,
    starter,
    full,
    policy,
    route,
    seed: s.seed,
    floor: s.floor,
    won: s.floor === (second ? 41 : 21),
    hp: s.hp,
    damage: m.totalDamage,
    ...m,
    hash,
  }
}
type Record09 = ReturnType<typeof record>
function run(first: Subject07, slot: number) {
  const results: Record09[] = []
  if (mode !== 'pairs' && slot > 0)
    for (const full of [false, true]) {
      const p = profile(first, full),
        available = snapshot08(p.study.owned).subjects
      const key = first + '/' + full
      let seed = previous.get(key) ?? 0
      do {
        seed++
      } while (!candidates08(seed, 1, available).includes(first))
      previous.set(key, seed)
      {
        for (const starter of starters08(first)) {
          const start = enroll(start09(seed, 'sim09', p), first, starter)
          for (const policy of ['left', 'turn'] as const) {
            const prefix = climb(start, policy, 'easy', 10)
            for (const route of ['easy', 'elite'] as const) {
              const result = climb(prefix.s, policy, route, 21, { ...prefix.m })
              results.push(record(result, policy, route, first, starter, full))
            }
          }
        }
      }
    }
  if (mode !== 'first' && slot === 0)
    for (const second of subjects07.filter((k) => k !== first)) {
      const p = profile(first, true),
        available = snapshot08(p.study.owned).subjects
      let seed = 1
      while (
        !candidates08(seed, 1, available).includes(first) ||
        !candidates08(seed, 2, available, [first]).includes(second)
      )
        seed++
      const starter = starters08(first)[0]
      const a = enroll(start09(seed, 'paired09', p), first, starter)
      a.floor = a.period = a.local = 20
      a.currentNode = a.graph[19][0].id
      a.visitId = a.runId + '-' + a.currentNode
      a.encounter = 'EXAM'
      let node = a.graph[0].find((n) => n.subject === first)!
      a.path = [node.id]
      a.resolvedPath = [node.kind]
      for (const row of a.graph.slice(1)) {
        node = row.find((n) => node.next.includes(n.id))!
        a.path.push(node.id)
        if (node.floor < 20) a.resolvedPath.push(node.kind)
      }
      addCard(a, partner05(a), 'fixture')
      victory05(a)
      const base = act(a, { kind: 'RELIC', visitId: a.visitId, id: null })
      for (const route of ['same', 'mixed'] as const) {
        const s = structuredClone(base)
        const k = route === 'mixed' ? second : first
        for (const id of starters08(k).slice(1)) {
          // Both groups enroll the same second teacher. Prepare two physical
          // comparison cards before opening the initial battle.
          const uid = 'r' + String(s.nextUid++).padStart(3, '0')
          s.deck.push({ id, baseId: id, subject: k, type: 'subject', upgrade: 0, uid, source: 'fixture' })
        }
        const b = enroll(s, second, starters08(second)[0])
        results.push(record(climb(b, 'turn', route, 41), 'turn', route, first, starter, true, second))
      }
    }
  return results
}
function summary(results: Record09[]) {
  const runs = [...new Map(results.map((x) => [x.hash, x])).values()]
  const avg = (a: number[]) =>
    a.length ? Number((a.reduce((n, v) => n + v, 0) / a.length).toFixed(2)) : null
  const rate = (n: number, d: number) => (d ? Number(((n * 100) / d).toFixed(2)) : null)
  const split = (group: Record09[]) => {
    const sum = (f: (r: Record09) => number) => group.reduce((n, x) => n + f(x), 0)
    const tail = (metric: 'hp' | 'damage', sign: number) =>
      avg(
        group
          .map((x) => x[metric])
          .sort((a, b) => sign * (a - b))
          .slice(0, Math.ceil(group.length / 10)),
      )
    return {
      n: group.length,
      wins: sum((x) => +x.won),
      winPct: rate(
        sum((x) => +x.won),
        group.length,
      ),
      pre10: sum((x) => +(x.floor < 10)),
      arrival: avg(group.map((x) => x.arrival).filter(Boolean)),
      reachedPct: rate(group.filter((x) => x.arrival > 0).length, group.length),
      missPct: rate(
        sum((x) => x.miss),
        sum((x) => x.checks),
      ),
      survivedPct: rate(
        sum((x) => x.survived),
        sum((x) => x.miss),
      ),
      rejectPct: rate(
        sum((x) => x.rejected),
        sum((x) => x.offers),
      ),
      topDamage: tail('damage', -1),
      lowHp: tail('hp', 1),
    }
  }
  const group = (rows: Record09[], key: (r: Record09) => string) =>
    Object.fromEntries([...new Set(rows.map(key))].map((k) => [k, split(rows.filter((x) => key(x) === k))]))
  const matrix = runs.filter((r) => !r.second)
  const offered = matrix.filter((r) => r.seen)
  return {
    attempts: results.length,
    distinct: runs.length,
    overall: split(matrix),
    firstAttempts: results.filter((r) => !r.second).length,
    firstDistinct: matrix.length,
    seenPct: rate(offered.length, matrix.length),
    pickedPct: rate(offered.filter((r) => r.taken).length, offered.length),
    bySubject: group(matrix, (r) => r.first),
    minimal: group(
      matrix.filter((r) => !r.full),
      (r) => r.first + '/' + r.policy,
    ),
    withoutLegend: subjects07.map((first) => {
      const win = matrix.find((x) => x.first === first && !x.full && !x.seen && x.won && x.route === 'easy')
      return { first, seed: win?.seed, starter: win?.starter, policy: win?.policy }
    }),

    byCourse: group(matrix, (r) => [r.first, r.full ? 'full' : 'min', r.policy, r.route].join('/')),
    legend: group(matrix, (r) => (r.taken ? 'taken' : r.seen ? 'skipped' : 'none')),
    paired: group(
      results.filter((r) => r.second),
      (r) => r.route,
    ),
    pairs: group(
      results.filter((r) => r.second),
      (r) => [r.first, r.second, r.route].join('/'),
    ),
  }
}
const previous = new Map<string, number>()
const dir = process.env.CHECKPOINT09
const report = process.env.REPORT09 === '1'
function partitionRows(partition: number) {
  if (dir && !report) mkdirSync(dir, { recursive: true })
  const result: Record09[] = []
  const courses = subjects07.filter(
    (k, i) =>
      (report || i % workers === partition) &&
      (!process.env.COURSE09 || process.env.COURSE09.split(',').includes(k)),
  )
  for (let slot = mode === 'first' ? 1 : 0; slot <= (mode === 'pairs' ? 0 : count); slot++)
    for (const k of courses) {
      const file = dir && join(dir, k + '-' + slot + '.json')
      if (file && existsSync(file)) {
        const rows = JSON.parse(readFileSync(file, 'utf8')) as Record09[]
        if (rows.length !== (slot ? 24 : 22) || rows.some((x) => x.first !== k))
          throw Error('invalid checkpoint ' + file)
        if (slot) for (const r of rows) previous.set(k + '/' + r.full, r.seed)
        result.push(...rows)
      } else if (!report) {
        if (dir && existsSync(join(dir, 'STOP'))) return result
        const rows = run(k, slot)
        if (file) {
          writeFileSync(file + '.tmp', JSON.stringify(rows))
          renameSync(file + '.tmp', file)
        }
        result.push(...rows)
      }
    }
  return result
}
async function main() {
  const partition = Number(process.argv[5] ?? 0)
  if (process.send || workers === 1 || report) {
    const result = partitionRows(partition)
    if (process.send) process.send(result)
    else console.log(JSON.stringify(summary(result)))
  } else {
    const results = await Promise.all(
      Array.from(
        { length: workers },
        (_, i) =>
          new Promise<Record09[]>((resolve, reject) => {
            const child = fork(
              fileURLToPath(import.meta.url),
              [String(count), mode, String(workers), String(i)],
              { execArgv: import.meta.url.endsWith('.ts') ? ['--import', 'tsx'] : [] },
            )
            child.once('message', (rows) => resolve(rows as Record09[]))
            child.once('error', reject)
            child.once('exit', (code) => {
              if (code) reject(Error('worker ' + i + ' failed'))
            })
          }),
      ),
    )
    console.log(JSON.stringify(summary(results.flat())))
  }
}
await main()
