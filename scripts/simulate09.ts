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
import {
  advanceRun,
  is09,
  blankProfile,
  canUpgrade,
  nextNodes05,
  partner05,
  start09,
  subjects07,
  type Run09,
  type Subject07,
  type RunAction,
} from '../src/run'
import { addCard } from '../src/run/term'
import { candidates08 } from '../src/run/map08'
import { starters08, snapshot08 } from '../src/run/unlock08'
import { blankStudy08 } from '../src/run/study08'
import { victory05 } from '../src/run/advance05'
import { strictRarity } from '../src/run/reward06'
import { applyCommand, playOptions, validate, type Command, type CombatState } from '../src/core'
import { passed09 } from '../src/core/exam09'
import learning from '../src/data08/learning.json'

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
const hp = (s: CombatState) => s.enemies.reduce((sum, e) => sum + e.hp, 0)
const finish = (s: CombatState): Command => ({ kind: 'END_TURN', rev: s.rev })
function pending(s: CombatState): Command | undefined {
  const p = s.lesson09?.pending
  if (p) return { kind: 'DISCARD', rev: s.rev, uids: p.candidates.slice(0, p.max) }
}
function play(s: CombatState, c: Command) {
  const invalid = validate(s, c)
  if (invalid) throw Error(JSON.stringify([invalid, c, s.lesson09?.pending]))
  const step = applyCommand(s, c)
  if (!step.ok) throw Error(JSON.stringify([step.error, c, s.lesson09?.pending]))
  return step.state
}
// Bounded search, one turn only. Stop at the first draw so unknown cards
// are not used to choose a preceding action. Keep the best legal prefix.
function turn(start: CombatState, policy: Policy): Command[] {
  const choice = pending(start)
  if (choice) return [choice]
  if (policy === 'left') return [playOptions(start).find((c) => !validate(start, c)) ?? finish(start)]
  let best = -Infinity,
    path: Command[] = [],
    left = 14
  const q = [{ s: start, seq: [] as Command[] }]
  for (const { s, seq } of q) {
    const seen = new Set<string>()
    const moves = playOptions(s).filter((c) => {
      const card = s.cards[c.uid]
      const key = [card.id, card.upgrade, card.processed, c.target, c.spend].join('/')
      if (seen.has(key) || validate(s, c)) return false
      seen.add(key)
      return true
    })
    for (const c of [finish(s), ...moves]) {
      if (left-- === 0) return path
      if (seq.length && c.kind === 'END_TURN') continue // scored at the parent
      let n = play(s, c)
      const next = [...seq, c]
      // A chained discard and a discount can also queue three separate KO20 targets.
      // Resolve every mandatory selection before evaluating the end of this turn.
      for (let p = pending(n); p; p = pending(n)) {
        if (next.length > 32) throw Error('choice cycle ' + JSON.stringify(n.lesson09?.pending))
        n = play(n, p)
        next.push(p)
      }
      const done = n.turn !== start.turn || n.phase !== 'PLAYER'
      const result = done ? n : play(n, finish(n))
      const draws = !done && n.hand.some((uid) => !start.hand.includes(uid))
      const qn = n.exam09,
        met = qn && passed09(qn)
      const score =
        (result.phase === 'WON' ? 1000 : result.phase === 'LOST' ? -1000 : 0) +
        hp(start) -
        hp(result) +
        1.25 * (result.student.hp - start.student.hp) +
        (met ? 12 : 0) +
        (result.exam09?.pending?.ok ? 20 : 0) +
        (draws ? 3 + 2 * n.student.energy : 0) +
        (n.student.parts + n.student.momentum + n.student.heat) * 0.6 +
        next.length * 0.05
      if (score > best) {
        path = next
        best = score
      }
      if (!draws && !done && next.length < 9) q.push({ s: n, seq: next })
    }
  }
  return path
}
function profile(first: Subject07, full: boolean) {
  const owned = new Set(learning.autoUnlock)
  let id: string | null = first
  while (id && !owned.has(id)) {
    owned.add(id)
    id = learning.nodes.find((n) => n.id === id)!.parent
  }
  return {
    ...blankProfile('sim09'),
    study: { ...blankStudy08(), owned: full ? learning.nodes.map((n) => n.id) : [...owned] },
  }
}
function act(s: Run09, action: RunAction) {
  if (action.kind === 'COMBAT' && s.battle) {
    const invalid = validate(s.battle, action.command)
    if (invalid)
      throw Error(JSON.stringify([invalid, s.seed, s.floor, s.starterId, action, s.battle.lesson09?.pending]))
  }
  const step = advanceRun(s, action)
  if (!step.ok || !is09(step.state))
    throw Error(
      JSON.stringify([
        s.seed,
        s.floor,
        s.phase,
        s.enrolled,
        s.starterId,
        s.battle?.turn,
        action,
        step.ok ? 'ruleset' : step.error,
      ]),
    )
  return step.state
}
function enroll(s: Run09, k: Subject07, id: string) {
  s = act(s, { kind: 'CHOOSE_SUBJECT', subject: k })
  s = act(s, { kind: 'COMMIT_COURSE', id, tutorial: false })
  if (s.phase === 'RELIC') s = act(s, { kind: 'RELIC', visitId: s.visitId, id: s.relicOffer[0] })
  return s
}
const preference = [
  'KO01',
  'KO04',
  'MA01',
  'EN10',
  'EN06',
  'SC04',
  'SC08',
  'PE06',
  'PE19',
  'TE02',
  'AR03',
  'AR13',
  'MU03',
  'MU11',
  'HI03',
  'HI01',
  'HO02',
  'HO08',
  'ET06',
  'SO02',
  'SO06',
]
function award(s: Run09) {
  const offer = s.offer!
  const partner = partner05(s)
  if (s.local === 1 && offer.cards.includes(partner)) return partner
  const values: Record<string, number> = { 전설: 5, 희귀: 3, 고급: 1, 일반: 0 }
  const value = (id: string) =>
    values[strictRarity(id)] + (preference.includes(id) ? 3 : 0) + (s.deck.some((c) => c.id === id) ? 0 : 1)
  const id = offer.cards.filter((id) => !id.startsWith('VOUCHER-')).sort((a, b) => value(b) - value(a))[0]
  return id && value(id) >= Math.max(2, s.deck.length - 10) ? id : null
}
function path(s: Run09, route: Route): RunAction {
  const { phase, visitId } = s
  const school = { kind: 'SCHOOL', visitId } as const
  const improve = () =>
    s.deck
      .filter((c) => canUpgrade(s, c.uid))
      .sort((a, b) => Number(b.id === 'BA01') - Number(a.id === 'BA01'))[0]
  switch (phase) {
    case 'REWARD':
      return { kind: 'REWARD', offerId: s.offer!.id, card: award(s) }
    case 'RELIC':
    case 'EXAM_GIFT':
      return { kind: 'RELIC', visitId, id: s.relicOffer[0] }
    case 'VOUCHER':
    case 'MAINTENANCE': {
      const card = improve()
      return card ? { kind: 'UPGRADE', uid: card.uid, visitId } : { kind: 'PASS', visitId }
    }
    case 'SCHOOL': {
      const r = s.room!
      if (r.step === 'choose') {
        if ((r.kind === 'infirmary' || r.kind === 'lunch') && s.hp < 80) return { ...school, action: 'HEAL' }
        const card = improve()
        if (r.kind === 'infirmary' && card) return { ...school, action: 'UPGRADE', uid: card.uid }
        if (r.kind === 'shop' && s.won >= 600 && !r.sold.includes('bread') && s.hp < 80)
          return { ...school, action: 'BUY', id: 'bread' }
      }
      return { ...school, action: 'LEAVE' }
    }
    case 'MAP': {
      const rank: Record<string, number> = {
        elite: s.floor === 9 && route === 'elite' ? 100 : -20,
        infirmary: 12,
        lunch: 10,
        shop: 6,
        help: 3,
        unknown: 2,
      }
      const node = nextNodes05(s).sort((a, b) => (rank[b.kind] ?? 0) - (rank[a.kind] ?? 0))[0]
      if (s.floor === 9 && node.kind !== (route === 'elite' ? 'elite' : 'battle')) throw Error('10F route')
      return { kind: 'ENTER', nodeId: node.id }
    }
    default:
      throw Error(phase)
  }
}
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
