// Compare the same candidate seeds. No runtime shortcuts, grants or rerolls.
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { exportRun, replayRun } from '../src/run/save'
import { start091, start092, advanceRun } from '../src/run/engine'
import { blankProfile } from '../src/run/profile'
import { is09, type Run09, type RunAction } from '../src/run/types'
import { nextNodes05 } from '../src/run/map05'
import { candidates08 } from '../src/run/map08'
import { partner05 } from '../src/run/pool05'
import { tier092 } from '../src/run/reward06'
import { snapshot091, snapshot092, steps091, steps092 } from '../src/run/unlock08'
import { blankStudy092 } from '../src/run/study08'
import { itemPrice } from '../src/run/school'
import { act, enroll, path, profile } from './policy09'
import { validate, playOptions, type Command, type CombatState } from '../src/core'
import { face09, price09 } from '../src/core/lesson09'
import { row092 } from '../src/content/cards092'
import { plan } from '../src/core/intent'

type First = 'SC' | 'SO'
const starts = ['SC04', 'SC05', 'SC11', 'SO01', 'SO02', 'SO03']
const directory = process.env.OUT092 ?? '.local-tools/compared092'
const number = Number(process.env.SEEDS092 ?? 200)
function pools(first: First, full: boolean) {
  const old = profile(first, full)
  const fresh = { ...blankProfile('sim09'), study: blankStudy092() }
  if (full) {
    old.study.owned = steps091.map((n) => n.id)
    fresh.study.owned = steps092.map((n) => n.id)
  }
  return { old, fresh }
}
function samples(first: First, full: boolean) {
  const { old, fresh } = pools(first, full)
  const avail = [snapshot091(old.study.owned), snapshot092(fresh.study.owned)].map((a) => a.subjects)
  const paired: number[] = [],
    legacy: number[] = [],
    current: number[] = []
  for (let seed = 1; seed <= Math.max(2000, number * 80) && paired.length < number; seed++) {
    const [a, b] = avail.map((pool) => candidates08(seed, 1, pool).includes(first))
    if (a && b) paired.push(seed)
    else if (a) legacy.push(seed)
    else if (b) current.push(seed)
  }
  console.log(first, full, paired.length, legacy.length, current.length)
  if (paired.length < number && Math.min(legacy.length, current.length) + paired.length < number)
    throw Error(first)
  return { old: [...paired, ...legacy].slice(0, number), fresh: [...paired, ...current].slice(0, number) }
}
function pick(b: CombatState, build: boolean): Command {
  const l = b.lesson09!,
    p = l.pending
  if (p) {
    const ids = p.candidates.slice()
    if (build && ids.includes('attack')) ids.unshift(...ids.splice(ids.indexOf('attack'), 1))
    return { kind: 'DISCARD', rev: b.rev, uids: ids.slice(0, p.max) }
  }
  const chip = { kind: 'TRADE092', rev: b.rev } as const
  const moves = playOptions(b).filter((c) => !validate(b, c))
  const end = { kind: 'END_TURN', rev: b.rev } as const
  const incoming =
    build &&
    b.enemies.reduce((n, e) => n + (e.hp && e.intent ? plan(b, e).hits.reduce((x, y) => x + y, 0) : 0), 0)
  const guard = b.student.block
  const h = b.student.heat
  function score(uid: string) {
    const c = face09(b, uid)
    const paid = price09(b, uid).paid
    if (!build) return (c.kind === 'ATTACK' ? 50 : c.kind === 'BLOCK' ? 10 : 5) - paid
    const id = c.id
    const danger = incoming !== false && guard < incoming
    if (id === 'BA02')
      return danger ? (l.society092?.vote?.winner === 'block' || b.student.hp < 28 ? 64 : 38) : 1
    if (id === 'BA03') return paid ? 33 : 50
    if (id === 'BA01') return paid ? 36 : 51
    if (id.startsWith('SC')) {
      if (!l.science092) return (c.kind === 'ATTACK' ? 48 : 29) - paid
      if (id === 'SC10') return h >= 2 || b.student.hp < 25 ? 73 : 20
      if (id === 'SC02' || id === 'SC19') return 72
      if (id === 'SC09') return l.science092.last >= 3 ? 94 : 42 + h
      if (id === 'SC12' || id === 'SC20') return 90
      if (id === 'SC16' || id === 'SC17' || id === 'SC15' || id === 'SC18') return 80
      if (id === 'SC14') return h ? 54 : 25
      if (id === 'SC05') return h < 4 ? 78 : 28
      if (id === 'SC01') return 68
      if (h >= 3 && b.student.hp < 20) return 16
      return c.kind === 'ATTACK' ? 47 : 44
    }
    if (!l.society092) return 32
    if (id === 'SO02' || id === 'SO03' || id === 'SO09' || id === 'SO17') return 90
    if (id === 'SO04' || id === 'SO11') return 79
    if (id === 'SO01' || id === 'SO15') return 71
    return 58
  }
  if (
    build &&
    b.dawn?.trade &&
    (b.dawn.trade === 3 || !moves.length || !moves.some((c) => b.cards[c.uid].id === 'SO01')) &&
    !validate(b, chip) &&
    !moves.some((c) => ['SO04', 'SO15', 'SO09'].includes(b.cards[c.uid].id))
  )
    return chip
  const sorted = moves.map((c) => ({ c, n: score(c.uid) })).sort((a, b) => b.n - a.n)
  return sorted[0]?.c ?? end
}
function climb(
  seed: number,
  starter: string,
  modern: boolean,
  full: boolean,
  build: boolean,
  elite: boolean,
  inspect = false,
) {
  const first = starter.slice(0, 2) as First
  const { old, fresh } = pools(first, full)
  let s: Run09 = enroll(
    modern ? start092(seed, 'sim09', fresh) : start091(seed, 'sim09', old),
    first,
    starter,
  )
  const log: string[] = []
  const result = {
    seed,
    starter,
    modern,
    full,
    build,
    elite,
    offered: 0,
    risk: 0,
    reached: 0,
    pass: 0,
    submitted: 0,
    win: 0,
    hotDeath: 0,
    hot: 0,
    natural: 0,
    cooling: 0,
    basics: 0,
    attack: 0,
    block: 0,
    chip: 0,
    market: 0,
    barter: 0,
    stalled: 0,
  }
  while (s.phase !== 'RESULT' && s.phase !== 'EXAM_GIFT' && s.floor <= 20) {
    if (s.enrolled.length !== 1 || s.deck.some((c) => c.subject && c.subject !== first))
      throw Error('other subject')
    if (s.rev > 1200 || (s.battle?.turn ?? 0) > (inspect ? 85 : 65)) {
      result.stalled++
      break
    }
    if (s.phase === 'BATTLE') {
      const b = s.battle!
      const c = pick(b, build && b.turn <= 65)
      if (s.floor === 20) result.reached = 1
      const step = advanceRun(s, { kind: 'COMBAT', command: c })
      if (!step.ok || !is09(step.state))
        throw Error(
          JSON.stringify([
            seed,
            starter,
            modern,
            full,
            build,
            s.floor,
            b.turn,
            c,
            b.lesson09?.pending,
            step.ok ? 'run' : step.error,
          ]),
        )
      const after = step.combat ?? step.state.battle!
      const t = after.lesson09!
      const a = b.lesson09!
      if (s.floor === 20 && after.exam09?.pending && !b.exam09?.pending) {
        result.submitted++
        result.pass += Number(after.exam09.pending.ok)
      }
      // Winning clears unused trade without a TRADE event. Count only actual debits.
      let held = b.dawn?.trade ?? 0,
        spent = 0
      for (const event of step.events)
        if (event.type === 'ADVANCED' && event.effect === 'TRADE') {
          if (event.amount === undefined) throw Error('교역권 잔액 누락')
          spent += Math.max(0, held - event.amount)
          held = event.amount
        }
      if (spent > 0 && t.society092) {
        if (
          (a.pending?.plan092?.play?.uid && b.cards[a.pending.plan092.play.uid].id === 'SO04') ||
          (c.kind === 'PLAY' && b.cards[c.uid].id === 'SO04')
        )
          result.barter++
        else if (spent === 3) result.market++
        else result.chip++
      }
      for (const e of step.events)
        if (e.type === 'ADVANCED' && e.effect === 'VOTE_WIN') result[e.amount === 1 ? 'attack' : 'block']++
      if (t.science092 && a.science092) {
        if (t.science092.settled !== a.science092.settled) {
          result.hot += t.science092.last
          if (
            step.events.some((e) => e.type === 'RESOURCE_CHANGED' && e.source === 'overheat' && e.after === 0)
          )
            result.hotDeath = 1
          else if (b.student.heat > 0) result.natural++
        } else if (b.student.heat > after.student.heat) result.cooling += b.student.heat - after.student.heat
      }
      if (process.env.TRACE092) log.push(s.floor + '/' + b.turn + ' ' + JSON.stringify(c))
      s = step.state
    } else {
      let action: RunAction = path(s, elite ? 'elite' : 'easy')
      if (s.floor === 9 && s.phase === 'MAP' && action.kind === 'ENTER') {
        const nodes = nextNodes05(s)
        result.offered = Number(nodes.some((n) => n.kind === 'elite'))
        const nodeId = action.nodeId
        result.risk = Number(nodes.find((n) => n.id === nodeId)?.kind === 'elite')
      }
      if (action.kind === 'REWARD') {
        const ids = s.offer!.cards.filter((id) => !id.startsWith('VOUCHER-'))
        const partner = partner05(s)
        if (s.floor === 1) {
          if (!ids.includes(partner)) throw Error(JSON.stringify([starter, seed, modern, partner, ids]))
          action.card = partner
        } else {
          const grade: Record<string, number> = { 전설: 4, 희귀: 3, 고급: 2, 일반: 1 }
          const score = (id: string) =>
            build
              ? grade[tier092(s, id)] +
                Number(modern && row092[id]?.track === row092[starter].track) * 2 +
                Number(['SC04', 'SC09', 'SC10', 'SO02', 'SO03'].includes(id)) * 2
              : Number(id.startsWith('SC') && ['SC01', 'SC04', 'SC08', 'SC09', 'SC10'].includes(id)) * 4
          const best = ids.sort((a, b) => score(b) - score(a))[0]
          action.card = best && score(best) >= Math.max(2, s.deck.length - 9) ? best : null
        }
      }
      if (
        action.kind === 'SCHOOL' &&
        action.action === 'BUY' &&
        s.room &&
        action.id &&
        s.won < itemPrice(s, s.room, action.id)
      )
        action = { kind: 'SCHOOL', visitId: s.visitId, action: 'LEAVE' }
      s = act(s, action)
    }
  }
  result.win = Number(s.phase === 'EXAM_GIFT')
  result.basics = s.deck.filter((c) => c.type === 'basic').length
  if (inspect) {
    const saved = exportRun(s)
    if (exportRun(replayRun(saved)) !== saved) throw Error('저장 복원 불일치 ' + seed)
    console.log(
      seed,
      starter,
      s.floor,
      s.phase,
      s.rev,
      s.result,
      result.stalled,
      s.deck.map((c) => c.id).join(','),
    )
    writeFileSync(join(directory, starter + '-' + seed + '.replay'), saved)
  }
  if (process.env.TRACE092)
    writeFileSync(
      join(directory, starter + '-' + seed + '-' + [modern, full, build].map(Number).join('') + '.txt'),
      log.join('\n'),
    )
  return result
}
type Result = ReturnType<typeof climb>
const sum = (a: Result[], k: keyof Result) => a.reduce((n, r) => n + Number(r[k]), 0)
function measurements() {
  const records = readdirSync(directory)
    .filter((f) => /^results-\d+\.json$/.test(f))
    .flatMap((f) => JSON.parse(readFileSync(join(directory, f), 'utf8')) as Result[])
  return records
}
function inspect() {
  const samples = measurements()
  const selected = [
    ...samples.filter((r) => r.stalled),
    samples.find((r) => r.modern && r.hotDeath),
    ...starts.map((starter) =>
      samples.find((r) => r.starter === starter && r.modern && !r.full && r.build && r.reached && !r.win),
    ),
  ]
  for (const r of selected) if (r) climb(r.seed, r.starter, r.modern, r.full, r.build, r.elite, true)
}
function report() {
  const records = measurements()
  const lines = [
    '# 과학·사회 자동 플레이',
    '',
    '교과·학습 조건별로 두 판본 모두 첫 후보에 들어가는 시드를 우선하고 부족분은 각 판본에서 해당 교과가 등장하는 양의 정수 시드를 순서대로 골랐다. [사용한 시드](seeds.json)는 세 시작 카드가 공유한다. 짝은 실제 첫 보상에서만 받고, 0부터 센 시드 순번이 짝수면 10층 위험전을 선택한다. 구판 사회 최소 조건은 사회를 열기 위한 선행 학습을 포함한다. 전부 해금한 조건도 따로 비교했다.',
    '',
    '단순 정책은 저비용 공격부터 내고, 빌드 정책은 예고된 피해, 과열과 냉각 순서, 교과별 보상, 기본기 강화·교역권을 고려한다. 한 전투에서 65턴을 넘기면 중단으로 기록하고 성공 수에 넣지 않는다. 별도 원인 확인에서는 그 시점부터 공격 우선으로 전환한다. 선택 결과는 자동 정책의 경향이다. 실제 이용자의 승률이나 교사 난이도를 단독으로 추정할 수 없다.',
    '',
  ]
  for (const modern of [true, false]) {
    lines.push(
      '## ' + (modern ? '0.9.2' : '0.9.1 Rev B'),
      '',
      '|학습|정책|첫 카드|위험전 선택/제시|20층 도달/시작|시험 성공/제출|승리/도달|승리/시작|과열사|카드 냉각/전체|남은 기본기 평균|투표 공격/방어 승|칩/장날/물물 교환|중단|',
      '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    )
    for (const full of [false, true])
      for (const build of [false, true])
        for (const starter of starts) {
          const a = records.filter(
            (r) => r.starter === starter && r.modern === modern && r.full === full && r.build === build,
          )
          if (a.length !== number || new Set(a.map((r) => r.seed)).size !== number)
            throw Error('불완전한 시드 집합 ' + starter)
          const n = (k: keyof Result) => sum(a, k)
          const win = n('win')
          lines.push(
            '|' +
              [
                full ? '전체' : '최소',
                build ? '빌드' : '단순',
                starter,
                n('risk') + '/' + n('offered'),
                n('reached') + '/' + a.length,
                n('pass') + '/' + n('submitted'),
                win + '/' + n('reached'),
                win + '/' + a.length,
                n('hotDeath') + '/' + a.length,
                n('cooling') + '/' + (n('cooling') + n('natural')),
                (n('basics') / a.length).toFixed(1),
                n('attack') + '/' + n('block'),
                [n('chip'), n('market'), n('barter')].join('/'),
                n('stalled'),
              ].join('|') +
              '|',
          )
        }
    lines.push('')
  }
  lines.push(
    '냉각은 낮춘 열의 양을 합산한다. 기본기 잔존은 마지막 상태에서 센다. 구판에는 새 과열·칩·투표가 없다. 시험 제출 전에 처치하면 제출 분모에 들어가지 않는다.',
    '',
  )
  mkdirSync('docs/verification/v0.9.2', { recursive: true })
  writeFileSync('docs/verification/v0.9.2/balance.md', lines.join('\n'))
  writeFileSync(
    'docs/verification/v0.9.2/seeds.json',
    JSON.stringify(
      Object.fromEntries(
        (['SC', 'SO'] as const).map((f) => [f, { minimal: samples(f, false), all: samples(f, true) }]),
      ),
      null,
      2,
    ) + '\n',
  )
  console.log(records.length, 'runs', sum(records, 'stalled'), 'stalled')
}
if (process.argv[2] === 'inspect') inspect()
else if (process.argv[2] === 'report') report()
else {
  mkdirSync(directory, { recursive: true })
  const worker = Number(process.argv[2] ?? 0),
    count = Number(process.argv[3] ?? 1)
  const chosen = {
    SC: [samples('SC', false), samples('SC', true)],
    SO: [samples('SO', false), samples('SO', true)],
  }
  const file = join(directory, 'results-' + worker + '.json')
  const rows: Result[] = process.env.RESUME092 ? JSON.parse(readFileSync(file, 'utf8')) : []
  for (let i = worker + (count * rows.length) / 48; i < number; i += count) {
    for (const starter of starts)
      for (const modern of [true, false])
        for (const full of [false, true])
          for (const build of [false, true]) {
            const seed = chosen[starter.slice(0, 2) as First][Number(full)][modern ? 'fresh' : 'old'][i]
            rows.push(climb(seed, starter, modern, full, build, i % 2 === 0))
          }
    writeFileSync(join(directory, 'results-' + worker + '.json'), JSON.stringify(rows))
    if ((i - worker) % (count * 5) === 0) console.log(i, rows.length)
  }
  console.log(worker, rows.length, 'done')
}
