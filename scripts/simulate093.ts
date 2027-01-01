// Compare the same candidate seeds. No runtime shortcuts, grants or rerolls.
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { exportRun, replayRun } from '../src/run/save'
import { start092, start093, advanceRun } from '../src/run/engine'
import { blankProfile } from '../src/run/profile'
import { is09, type Run09, type RunAction } from '../src/run/types'
import { nextNodes05 } from '../src/run/map05'
import { candidates08 } from '../src/run/map08'
import { partner05 } from '../src/run/pool05'
import { tier092 } from '../src/run/reward06'
import { snapshot092, steps092 } from '../src/run/unlock08'
import { blankStudy092 } from '../src/run/study08'
import { itemPrice } from '../src/run/school'
import { act, enroll, path, turn } from './policy09'
import { validate, playOptions, type Command, type CombatState } from '../src/core'
import { face09, price09 } from '../src/core/lesson09'
import starters from '../src/data093/starters093.json'
import { row093 } from '../src/content/cards093'
import { weights09 } from '../src/run/loot09'
import { plan } from '../src/core/intent'

const subjects = ['PE', 'HI', 'KO', 'EN', 'MA'] as const
type First = (typeof subjects)[number]
const starts = starters.map((x) => x.start)
const directory = process.env.OUT093 ?? '.local-tools/compared093'
const number = Number(process.env.SEEDS093 ?? 200)
function pool(first: First, full: boolean) {
  const p = { ...blankProfile('sim09'), study: blankStudy092() }
  if (full) p.study.owned = steps092.map((n) => n.id)
  else if (first === 'PE') p.study.owned.push('SO.common', 'PE')
  else if (first === 'HI') p.study.owned.push('SC.common', 'SC.advanced', 'HI')
  return p
}
function samples(first: First, full: boolean) {
  const avail = snapshot092(pool(first, full).study.owned).subjects
  const list: number[] = []
  for (let seed = 1; list.length < number; seed++)
    if (candidates08(seed, 1, avail).includes(first)) list.push(seed)
  return list
}
function pick(b: CombatState, build: boolean): Command {
  const l = b.lesson09!,
    p = l.pending
  if (p) {
    const ids = p.candidates.slice()
    if (build && ids.includes('attack')) ids.unshift(...ids.splice(ids.indexOf('attack'), 1))
    return { kind: 'DISCARD', rev: b.rev, uids: ids.slice(0, p.max) }
  }
  const moves = playOptions(b).filter((c) => !validate(b, c))
  const end = { kind: 'END_TURN', rev: b.rev } as const
  const incoming =
    build &&
    b.enemies.reduce((n, e) => n + (e.hp && e.intent ? plan(b, e).hits.reduce((x, y) => x + y, 0) : 0), 0)
  const guard = b.student.block
  function score(uid: string) {
    const card = face09(b, uid),
      id = card.id,
      paid = price09(b, uid).paid
    if (!build) return (card.kind === 'ATTACK' ? 50 : card.kind === 'BLOCK' ? 10 : 5) - paid
    const danger = Number(incoming) > guard,
      low = b.student.hp <= 30
    if (id === 'BA02') return danger ? (low ? 78 : 46) : 1
    if (id === 'BA03') return 67
    if (id === 'BA01') return l.turn.toss093 ? 60 : 40
    if (id.startsWith('PE')) {
      if (['PE11', 'PE05', 'PE13', 'PE15', 'PE07', 'PE03'].includes(id)) return 85
      if (id === 'PE12' && danger) return 90
      if (id === 'PE08') return 43
      if ((b.ruleset === 'run-0.9.3' && ['PE04', 'PE14', 'PE19', 'PE20', 'PE01'].includes(id)) || paid >= 2)
        return 72
      return 52
    }
    if (id.startsWith('HI')) {
      if (['HI01', 'HI02', 'HI03', 'HI07', 'HI09', 'HI15', 'HI18', 'HI16'].includes(id)) return 79
      return 62
    }
    if (id.startsWith('KO')) {
      if (['KO01', 'KO02', 'KO03', 'KO14', 'KO20'].includes(id)) return 84
      if (['KO04', 'KO19'].includes(id)) return l.turn.extra ? 73 : 44
      return 56
    }
    if (id.startsWith('EN')) {
      if (['EN01', 'EN10', 'EN11', 'EN04', 'EN05', 'EN07', 'EN12', 'EN09'].includes(id))
        return danger ? 90 : 48
      if (['EN03', 'EN06', 'EN18'].includes(id)) return !danger || guard >= 12 ? 73 : 24
      return 57
    }
    if (id === 'MA03' || id === 'MA12') return 92
    if (id === 'MA15' && l.expression.at(-1) === 0) return 89
    if (id === 'MA01' && l.expression.at(-1) === 1) return 85
    if (id === 'MA06') return b.festival!.saved || paid === 0 ? 86 : 47
    return card.kind === 'ATTACK' ? 54 : 41
  }
  const sorted = moves.map((c) => ({ c, n: score(c.uid) })).sort((a, b) => b.n - a.n)
  return sorted[0]?.c ?? end
}
const observed = new Map<string, number[]>()
function countOffer(full: boolean, source: 'normal' | 'elite' | 'shop', tiers: (string | null)[]) {
  const name = source + ' / ' + (full ? '전체' : '최소')
  const counts = observed.get(name) ?? [0, 0, 0, 0, 0]
  for (const t of tiers) counts[['일반', '고급', '희귀', '전설', null].indexOf(t)]++
  observed.set(name, counts)
}
function climb(
  seed: number,
  starter: string,
  modern: boolean,
  full: boolean,
  build: boolean,
  elite: boolean,
  inspect = false,
  tactical = false,
) {
  const first = starter.slice(0, 2) as First
  const fresh = pool(first, full)
  let s: Run09 = enroll(
    modern ? start093(seed, 'sim09', fresh) : start092(seed, 'sim09', fresh),
    first,
    starter,
  )
  const log: string[] = []
  const queue: Command[] = []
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
    hits: 0,
    hitTurns: 0,
    paid: 0,
    natural: 0,
    firstTurns: 0,
    battles: 0,
    repeat: 0,
    draws: 0,
    counters: 0,
    math: 0,
    longest: 0,
    stalled: 0,
    cards: [] as string[],
    relics: [] as string[],
  }
  let firstNatural = false
  const shops = new Set<string>()
  while (s.phase !== 'RESULT' && s.phase !== 'EXAM_GIFT' && s.floor <= 20) {
    if (s.enrolled.length !== 1 || s.deck.some((c) => c.subject && c.subject !== first))
      throw Error('other subject')
    if (s.rev > 1200 || (s.battle?.turn ?? 0) > (inspect ? 85 : 65)) {
      result.stalled++
      break
    }
    if (s.phase === 'BATTLE') {
      const b = s.battle!
      if (tactical && s.floor === 20 && queue.length === 0) queue.push(...turn(b, 'turn'))
      const c = queue.shift() ?? pick(b, build && b.turn <= 65)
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
      if (b.turn === 1 && !b.played.length && !a.pending) firstNatural = false
      if (c.kind === 'PLAY' && !t.pending?.plan092) result.paid += price09(b, c.uid).paid
      if (c.kind === 'DISCARD' && a.pending?.plan092?.play && !t.pending?.plan092)
        result.paid += price09(b, a.pending.plan092.play.uid).paid
      if (t.turn.settledAt && t.turn.settledAt !== a.turn.settledAt) result.math++
      result.draws += Math.max(0, (t.turn.extra || 0) - (a.turn.extra || 0))
      result.longest = Math.max(result.longest, after.played.length)
      for (const e of step.events) {
        if (e.type !== 'DAMAGE') continue
        if (e.direct && e.target !== 'student' && e.hpBefore && e.hpAfter === 0) {
          result.hits++
          result.hitTurns += b.turn
        }
        if (e.cause === 'counter') result.counters++
        if (e.decline093 === 'repeat') result.repeat++
        if (e.decline093 === 'natural' || (!modern && e.cause === 'poison')) {
          result.natural++
          if (!firstNatural) {
            firstNatural = true
            result.battles++
            result.firstTurns += b.turn
          }
        }
      }
      if (process.env.TRACE093) log.push(s.floor + '/' + b.turn + ' ' + JSON.stringify(c))
      s = step.state
    } else {
      let action: RunAction = path(s, elite ? 'elite' : 'easy')
      if (s.floor === 9 && s.phase === 'MAP' && action.kind === 'ENTER') {
        const nodes = nextNodes05(s)
        result.offered = Number(nodes.some((n) => n.kind === 'elite'))
        const nodeId = action.nodeId
        result.risk = Number(nodes.find((n) => n.id === nodeId)?.kind === 'elite')
      }
      if (tactical && s.room?.tiers && !shops.has(s.visitId)) {
        shops.add(s.visitId)
        countOffer(full, 'shop', s.room.tiers)
      }
      if (action.kind === 'REWARD') {
        if (tactical && s.offer?.tiers)
          countOffer(full, s.offer.key?.endsWith('-elite') ? 'elite' : 'normal', s.offer.tiers)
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
                Number(row093[id]?.track === row093[starter]?.track) * 2 +
                Number(
                  [
                    'KO01',
                    'KO04',
                    'KO02',
                    'PE05',
                    'PE14',
                    'PE11',
                    'HI01',
                    'HI02',
                    'HI04',
                    'HI18',
                    'EN06',
                    'EN09',
                    'EN10',
                    'MA01',
                    'MA03',
                    'MA06',
                  ].includes(id),
                ) *
                  2
              : Number(row093[id]?.kind === 'ATTACK') * 3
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
  result.cards = [...new Set(s.deck.map((c) => c.id))]
  result.relics = s.relics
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
  if (process.env.TRACE093)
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

    ...starts.map((starter) =>
      samples.find((r) => r.starter === starter && r.modern && !r.full && r.build && r.reached && !r.win),
    ),
  ]
  for (const r of selected) if (r) climb(r.seed, r.starter, r.modern, r.full, r.build, r.elite, true)
}
function report() {
  const records = measurements()
  const lines = [
    '# 첫 교과 자동 플레이',
    '',
    '[공통 시드](seeds.json)에서 각 과목이 실제 첫 후보에 든 200개를 고른다. 과목 안에서 세 시작 카드와 두 정책, 두 판본이 같은 시드를 쓴다. 최소 해금은 무료 과목과 해당 과목까지의 선행 구매만 포함한다. 전체 해금은 모든 학습을 포함한다. 짝은 첫 보상에서 직접 선택한다. 시드 목록의 0부터 센 순번이 짝수면 위험전, 홀수면 쉬운 경로를 우선한다.',
    '',
    '단순 정책은 값싼 공격부터 쓰고 교과 정책은 예고와 방어, 준비 카드, 시험에 필요한 연계 순서를 점수로 매긴다. 보상은 양쪽 판본 모두 같은 0.9.3 조정 슬롯 목록으로 비교한다. 빌드 정책에서 조정 목록 밖의 슬롯은 공통 분류로 둔다. 상점·사건과 지도 선택은 기존 자동 플레이 정책을 공유한다. 사람의 승률로 일반화할 수 없다.',
    '',
    '도달은 교사전 진입, 처치는 시험 선물 진입이다. 제출 전에 처치한 판은 채점 분모에 포함되지 않으며 한 전투에서 여러 번 제출할 수 있다. 공격 처치 턴은 일반전 포함 직접 타격으로 적의 체력을 0으로 만든 시점의 평균이다. 정신력은 실제 카드 지불을 누적한다. 자연 첫 턴은 자연 피해가 있었던 전투만 평균한다. 쇠퇴 재발동은 카드에 의한 피해 횟수로, 유물 추가 타격은 제외한다. 마지막 세 지표는 실제 추가 드로우, 반격 타격과 식 완성의 누계다.',
    '',
    '## 0.9.3 교과 정책 합계',
    '',
    '|시작 카드|도달/시작|처치/도달|처치/시작|구판 처치/시작|단순 정책 처치/시작|',
    '|---|---:|---:|---:|---:|---:|',
    ...starters.map(({ start, names }) => {
      const group = (newer: boolean, plan: boolean) =>
        records.filter((r) => r.starter === start && r.modern === newer && r.build === plan)
      const a = group(true, true),
        reached = sum(a, 'reached'),
        wins = sum(a, 'win')
      const rate = (x: number, n: number) => x + '/' + n + (n ? ' (' + ((100 * x) / n).toFixed(1) + '%)' : '')
      return (
        '|' +
        [
          start + ' ' + names.split(' → ')[0],
          rate(reached, a.length),
          rate(wins, reached),
          rate(wins, a.length),
          rate(sum(group(false, true), 'win'), a.length),
          rate(sum(group(true, false), 'win'), a.length),
        ].join('|') +
        '|'
      )
    }),
    '',
  ]
  for (const modern of [true, false]) {
    lines.push(
      '## ' + (modern ? '0.9.3' : '0.9.2'),
      '',
      '|학습|정책|첫 카드|위험전 선택/제시|20층 도달/시작|시험 성공/제출|승리/도달|승리/시작|공격 처치 평균 턴|판당 지불|자연 첫 턴|재발동/자연|추가 드로우/반격/식|중단|',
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
                n('hits') ? (n('hitTurns') / n('hits')).toFixed(2) : '–',
                (n('paid') / a.length).toFixed(2),
                n('battles') ? (n('firstTurns') / n('battles')).toFixed(2) : '–',
                n('repeat') + '/' + n('natural'),
                [n('draws'), n('counters'), n('math')].join('/'),
                n('stalled'),
              ].join('|') +
              '|',
          )
        }
    lines.push('')
  }
  const current = records.filter((r) => r.modern)
  lines.push(
    '## 후보와 덱 진단',
    '',
    '20층에 도달한 전체 해금 판의 최종 덱에 슬롯이 들어 있었는지에 따라 같은 과목에서 처치 비율을 비교한다. 이미 살아남은 판에 한정한 관찰이므로 획득 시점, 중복, 시작 카드와 동반 유물이 섞인다. 이 값만으로 카드의 단독 기여를 정할 수 없다.',
    '',
    '|슬롯|보유 덱 처치/도달|미보유 덱 처치/도달|',
    '|---|---:|---:|',
  )
  for (const c of Object.values(row093)) {
    const field = current.filter((r) => r.reached && r.full && r.starter.slice(0, 2) === c.id.slice(0, 2))
    const count = (present: boolean) => {
      const deck = field.filter((r) => r.cards.includes(c.id) === present)
      return deck.length ? sum(deck, 'win') + '/' + deck.length : '–'
    }
    lines.push('|' + [c.id + ' ' + c.name, count(true), count(false)].join('|') + '|')
  }
  lines.push(
    '',
    '중단 ' +
      sum(records, 'stalled') +
      '판 / ' +
      records.length +
      '판. 한 턴의 최대 사용 실물 기록은 ' +
      Math.max(...current.map((r) => r.longest)) +
      '장이다. 한 판 1,200명령 또는 한 전투 65턴 초과를 중단으로 기록한다.',
    '',
  )
  mkdirSync('docs/verification/v0.9.3', { recursive: true })
  writeFileSync('docs/verification/v0.9.3/balance.md', lines.join('\n'))
  writeFileSync(
    'docs/verification/v0.9.3/seeds.json',
    JSON.stringify(
      Object.fromEntries(subjects.map((f) => [f, { minimal: samples(f, false), all: samples(f, true) }])),
      null,
      2,
    ) + '\n',
  )
  console.log(records.length, 'runs', sum(records, 'stalled'), 'stalled')
}
// Rerun the same climbs, changing only the teacher fight. Compare a fixed
// sample of arrivals, never a hand-picked set of losses or victories.
function diagnose() {
  const records = measurements()
    .filter((r) => r.modern && r.build && r.reached)
    .sort((a, b) => a.seed - b.seed)
  const lines = [
    '# 교사전 정책 비교',
    '',
    '시작 카드별로 각 해금 조건에서 교사에게 도달한 시드를 작은 순서대로 최대 12개 선정했다. 같은 시드와 덱으로 19층까지 같은 선택을 반복하고 20층에서만 한 턴 최대 14개 선택을 비교했다. 탐색 중 추가 드로우 뒤의 카드는 다음 의사결정까지 보지 않는다. 아래는 소표본 진단이며 본 측정과 합산하지 않는다.',
    '',
    '|시작|도달 표본|기존 처치|한 턴 탐색 처치|패→승|승→패|',
    '|---|---:|---:|---:|---:|---:|',
  ]
  for (const start of starts) {
    const group = [false, true].flatMap((full) =>
      records.filter((r) => r.starter === start && r.full === full).slice(0, 12),
    )
    let gains = 0,
      losses = 0
    for (const r of group) {
      const alt = climb(r.seed, r.starter, true, r.full, true, r.elite, false, true)
      if (!alt.reached || alt.stalled || JSON.stringify(alt.cards) !== JSON.stringify(r.cards))
        throw Error('20층 비교 불일치 ' + r.starter + ' ' + r.seed)
      gains += Number(alt.win && !r.win)
      losses += Number(!alt.win && r.win)
    }
    const base = sum(group, 'win')
    lines.push('|' + [start, group.length, base, base + gains - losses, gains, losses].join('|') + '|')
    console.log(lines.at(-1))
  }
  lines.push(
    '',
    '## 보상 등급',
    '',
    '위의 교사전 비교에 사용한 등반에서 각 제안의 슬롯을 한 번씩 집계했다. 일반전에는 고정 짝을 포함하고 위험전에는 10층 체험 승급을 포함한다. 상점에서는 카드만 센다. 기본 가중치와 실제 제시 수는 단위가 다르며 해금, 실제 덱 자격, 미출현 보정과 대체를 거친 수치는 기본 확률의 추정치가 아니다.',
    '',
    '|조건|일반|고급|희귀|전설|교환권|',
    '|---|---:|---:|---:|---:|---:|',
  )
  for (const source of ['normal', 'elite', 'shop'] as const) {
    lines.push('|' + source + ' 기본 가중치 / 10,000|' + weights09(source, 0, 0, 0).join('|') + '|–|')
    for (const [k, v] of observed)
      if (k.startsWith(source)) lines.push('|' + k + ' 제시 수|' + v.join('|') + '|')
  }
  writeFileSync('docs/verification/v0.9.3/exam-policy.md', lines.join('\n') + '\n')
}
// Refresh only the cases using relics whose settlement order has changed.
function refresh() {
  let count = 0,
    changed = 0
  for (const file of readdirSync(directory).filter((f) => /^results-\d+\.json$/.test(f))) {
    const path = join(directory, file)
    const values: Result[] = JSON.parse(readFileSync(path, 'utf8'))
    for (const [i, r] of values.entries()) {
      if (!r.modern || !r.relics.some((id) => ['R56', 'R27', 'R07'].includes(id))) continue
      const fresh = climb(r.seed, r.starter, r.modern, r.full, r.build, r.elite)
      count++
      if (r.win !== fresh.win) changed++
      values[i] = fresh
    }
    writeFileSync(path, JSON.stringify(values))
  }
  console.log(count, 'verified', changed, 'changed results')
}
if (process.argv[2] === 'refresh') refresh()
else if (process.argv[2] === 'diagnose') diagnose()
else if (process.argv[2] === 'inspect') inspect()
else if (process.argv[2] === 'report') report()
else {
  mkdirSync(directory, { recursive: true })
  const worker = Number(process.argv[2] ?? 0),
    count = Number(process.argv[3] ?? 1)
  const chosen = Object.fromEntries(subjects.map((k) => [k, [samples(k, false), samples(k, true)]]))
  const file = join(directory, 'results-' + worker + '.json')
  const rows: Result[] = process.env.RESUME093 ? JSON.parse(readFileSync(file, 'utf8')) : []
  for (
    let i =
      Math.floor(worker / 2) +
      (count * rows.length) / (starts.length * (process.argv[2] === undefined ? 8 : 4));
    i < number;
    i += count
  ) {
    for (const starter of starts)
      for (const modern of process.argv[2] === undefined ? [false, true] : [worker % 2 === 1])
        for (const full of [false, true])
          for (const build of [false, true]) {
            const seed = chosen[starter.slice(0, 2) as First][Number(full)][i]
            rows.push(climb(seed, starter, modern, full, build, i % 2 === 0))
          }
    writeFileSync(file, JSON.stringify(rows))
    if ((i - Math.floor(worker / 2)) % (count * 5) === 0) console.log(i, rows.length)
  }
  console.log(worker, rows.length, 'done')
}
