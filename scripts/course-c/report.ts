import { applyRun, createRun, firstOffers, replayRun, rulesB, rulesC, subjects } from '../../src/run'
import { fixedDeck, payment } from './checks'
import type { Row } from './measure'
import { cases, existing, fours, sevens, type Trial } from './run'

const labels: Record<Trial['kind'], string> = {
  B: 'B 원본',
  offer: '제안만',
  reserve: '예약만',
  both: '제안 + 예약',
  heat: 'SC04 포함 C',
  seven: '기본 7장',
  decline: '대표만',
  one: '첫 장만',
  selective: '선택 수령',
  greedy: '한 수 탐욕',
  simple: '첫 합법 수',
  live: '실제 추첨',
  new: '신규 편성',
  tech32: '기술 32',
  tech160: '기술 160',
}
const ratio = (n: number, d: number) => (d ? (n / d).toFixed(2) : '—')
const pct = (n: number, d: number) => (d ? ((100 * n) / d).toFixed(1) + '%' : '—')
const sum = (rows: Row[], f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0)
const sumValues = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
function combine(rows: Row[]) {
  const n = sum(rows, (r) => r.n),
    wins = sum(rows, (r) => r.wins),
    hp = sum(rows, (r) => r.hp)
  const turns = sum(rows, (r) => sumValues(r.sums.turns))
  const value = (k: string) => sum(rows, (r) => r.sums.totals[k] ?? 0)
  const exam = sum(rows, (r) => r.sums.enemies['20.EXAM'] ?? 0)
  const failures = [1, 4, 7, 20].map((p) => sum(rows, (r) => r.deaths[p] ?? 0)).join(' / ')
  const used = value('earlyUsed'),
    legal = value('legal')
  return {
    n,
    wins,
    hp,
    turns,
    value,
    exam,
    failures,
    used,
    legal,
    rate: pct(wins, n),
    avg: ratio(hp, n),
    alive: ratio(hp, wins),
    duration: ratio(turns, n),
    early: pct(used, legal),
  }
}

function distribution(rows: Row[], period: number) {
  let n = 0,
    total = 0
  const counts: number[] = []
  for (const row of rows)
    for (const [key, hits] of Object.entries(row.turns)) {
      const [p, turn] = key.split('.').map(Number)
      if (p !== period) continue
      n += hits
      total += turn * hits
      counts[turn] = (counts[turn] ?? 0) + hits
    }
  const quantile = (x: number) => {
    let left = Math.ceil(x * n)
    for (let i = 1; i < counts.length; i++) {
      left -= counts[i] ?? 0
      if (left <= 0) return i
    }
    return 0
  }
  const median = quantile(0.5),
    p90 = quantile(0.9)
  return {
    n,
    median,
    p90,
    mean: ratio(total, n),
    display: n ? [n, ratio(total, n), median, p90].join(' / ') : '—',
  }
}

export function cells(rows: Row[]) {
  const headings = [
    '과목',
    '출발',
    '조건',
    '4교시',
    '7교시',
    '전체',
    '승리',
    '패배',
    '생존자HP',
    '사망0포함HP',
    '전체턴평균',
    '사망1·4·7·20',
    '첫보상등장',
    '사용기회',
    '2턴이내사용',
    '초반미사용완주',
    '피해',
    '지불',
    '회복',
    '완전방어',
    '시험도달',
    '2턴전승리',
    '6턴전승리',
    '대응주기',
    '해결',
    '1교시 n·평균·중앙·p90',
    '4교시 n·평균·중앙·p90',
    '7교시 n·평균·중앙·p90',
    '시험 n·평균·중앙·p90',
    '첫승시드',
    '첫패시드',
  ]
  return (
    [
      headings,
      ...rows.map((r) => {
        const d = combine([r]),
          t = r.trial
        const fourth =
          t.four ??
          (t.route === 'CAMPUS' || t.route === 'STREET' ? '방과후' : t.kind === 'live' ? '추첨' : 'RUSH')
        const seventh = t.kind === 'live' && t.route === 'BROADCAST' ? '정예 추첨' : t.route
        return [
          t.subject,
          t.starter,
          t.kind,
          fourth,
          seventh,
          d.n,
          d.wins,
          d.n - d.wins,
          d.alive,
          d.avg,
          d.duration,
          d.failures,
          d.value('reservedSeen'),
          d.legal,
          d.used,
          d.value('unusedWin'),
          d.value('damage'),
          d.value('paid'),
          d.value('healed'),
          d.value('fullBlocks'),
          d.exam,
          d.value('beforeResponse'),
          d.value('beforeSix'),
          d.value('cycles'),
          d.value('solved'),
          ...[1, 4, 7, 20].map((p) => distribution([r], p).display),
          r.firstWin,
          r.firstLoss,
        ]
      }),
    ]
      .map((items) => items.join('\t'))
      .join('\n') + '\n'
  )
}

function actions(proof: string) {
  const run = replayRun(proof)
  let state = createRun(run.seed, run.runId, run.ruleset as typeof rulesC)
  const turns: Record<string, string[]> = {}
  for (const c of run.commands) {
    const before = state
    const step = applyRun(state, c)
    if (!step.ok) throw Error('명령 불일치')
    state = step.state
    if (!before.battle || c.kind !== 'COMBAT' || c.command.kind !== 'PLAY') continue
    const { uid, mode, spend } = c.command
    const id = before.battle.cards[uid].id
    const key = before.period + '교시 ' + before.battle.turn + '턴'
    const arg = mode ?? spend
    ;(turns[key] ??= []).push(id + (arg === undefined ? '' : '(' + arg + ')'))
  }
  const entries = Object.entries(turns)
  entries.sort(
    ([, a], [, b]) =>
      b.filter((x) => x.startsWith(run.subject!)).length - a.filter((x) => x.startsWith(run.subject!)).length,
  )
  const [title, order] = entries[0]
  return {
    seed: run.seed,
    order: title + ' ' + order.join(' → '),
    hp: run.hp,
    rewards: run.rewards.map((x) => x.chosen).join(' → '),
    route: run.route,
  }
}

export function report(rows: Row[], seeds: number, proofs: Record<string, string>) {
  const out: string[] = []
  const line = (...xs: (string | number | null)[]) => out.push('| ' + xs.join(' | ') + ' |')
  const text = (...xs: string[]) => out.push(...xs, '')
  const section = (head: string, cols: string[]) => {
    text('## ' + head)
    line(...cols)
    line(...cols.map(() => '---'))
  }
  const data = (kind: Trial['kind']) => rows.filter((r) => r.trial.kind === kind)
  const live = data('live')
  const starts = Object.keys(firstOffers).filter((id) => live.some((r) => r.trial.starter === id))
  const groups = subjects.filter((s) => live.some((r) => r.trial.subject === s))
  const total = sum(rows, (r) => r.n)
  text(
    '# 0.2-C 실전 시뮬레이션',
    '',
    '규칙판 ' +
      rulesB +
      ' 및 ' +
      rulesC +
      ' · 시드 0~' +
      (seeds - 1) +
      ' · ' +
      rows.length +
      '개 조건 · 총 ' +
      total.toLocaleString('en-US') +
      '판 · 재생 가능한 완주 기록 ' +
      Object.keys(proofs).length +
      '건.',
    '',
    '같은 시드로 조건을 짝지었다. 매번 새 판부터 실제 명령 처리기로 진행했고 각 명령 뒤 손패·뽑기·버림·소멸·처리·압수의 실물 보존과 체력을 검사했다. 가상 비교에서만 제안, 예약, 기본 7장 또는 상대를 고정한다. 실제 추첨은 개입 없이 진행한다. 여러 조건에서 같은 시드가 반복되므로 전체 판수는 독립 표본 수가 아니다.',
    '',
    '[조건별 분모와 승패·턴·체력·사망 지점](cells.tsv) · [기계 판독용 원자료](results.json) · [완주 명령](proof/)',
    ...(groups.length === 4 && seeds >= 20 ? ['', '[같은 시드의 손패·행동 비교](paired.md)'] : []),
  )
  section('열두 출발의 첫 제안과 실제 추첨 완주', [
    '출발',
    '제안 순서',
    '일반',
    '정예 추첨',
    '교내',
    '거리',
    '2턴 내 사용 / 합법 기회',
    '비율',
  ])
  for (const id of starts) {
    const pool = live.filter((r) => r.trial.starter === id)
    const d = combine(pool)
    line(
      id,
      firstOffers[id].join(' / '),
      ...existing.map((route) => {
        const x = combine(pool.filter((r) => r.trial.route === route))
        return x.wins + '/' + x.n
      }),
      d.used + '/' + d.legal,
      d.early,
    )
  }
  text(
    '',
    '앞의 네 칸은 경로별 승리 / 전체다. 정규 4교시 및 정예는 실제 시드로 정하고 방과 후 두 경로는 기존 추첨을 유지한다. 실제 추첨과 선택 수령 모두 대표 카드가 속한 줄에서 아직 없는 원형을 우선한다. 해당 후보가 없으면 전자는 맨 왼쪽, 후자는 거절을 고른다. 실전 모의 결과는 이용자 이해도나 실력의 추정치가 아니다.',
  )
  section('분리 대조', [
    '조건',
    '승리 / 전체',
    '완주율',
    '생존 HP',
    '사망 0 포함 HP',
    '총 턴 평균',
    '첫 보상 등장',
    '2턴 내 사용 / 기회',
    '비율',
    '사망 1 / 4 / 7 / 20',
  ])
  for (const k of [...cases, 'new', 'tech32', 'tech160'] as const) {
    const d = combine(data(k))
    if (!d.n) continue
    line(
      labels[k],
      d.wins + '/' + d.n,
      d.rate,
      d.alive,
      d.avg,
      d.duration,
      d.value('reservedSeen'),
      d.used + '/' + d.legal,
      d.early,
      d.failures,
    )
  }
  text(
    '',
    'B부터 SC04 포함 C까지는 각각 기존 경로 네 개로 비교했다. 1·4·7교시마다 맨 왼쪽을 수령한다. 예약만 바꿀 때는 기존 전투 생성기에 첫 실물 UID를 준다. SC04 비교에서는 C의 정규 적을 기존 편성으로 고정한다. 방과 후에는 정규 적을 끼워 넣지 않는다.',
    '',
    '기본 7장은 대표를 덱에서 제외하고 보상을 모두 넘긴다. 대표만은 8장 그대로, 첫 장만은 9장으로 진행한다. 첫 합법 수는 손패에서 가능한 첫 동작, 한 수 탐욕은 현재 공격의 피해와 동률 시 예상 손실을 우선한다. 나머지는 공개 상태와 남은 정신력으로 이번 턴의 최대 32가지 분기를 비교한다. 미공개 카드가 뽑히면 해당 분기를 중지하고 실제로 뽑은 뒤 다시 탐색한다. 기술 32/160은 동일 시드 0~' +
      (Math.min(seeds, 20) - 1) +
      '만 재검했다.',
    '',
    '정예 보너스는 첫 펜 강화, 정비는 미루기, 상담은 그대로 나가기, 점심은 회복, 자습은 미강화 펜 강화로 고정했다. HP는 종료 시점이고 턴에는 사망할 때까지 진행한 전투도 포함한다. 첫 보상은 4교시 첫 손 등장과 합법 수가 한 번이라도 있는 전투 중 2턴 내 사용을 따로 센다.',
  )

  section('과목별 재검 기준', [
    '과목',
    '선택 수령',
    '전부 거절',
    '격차 %p',
    '선택·거절 HP',
    '선택·거절 턴',
    '7장 완주율',
    '7장·전수령 HP',
    '7장·전수령 턴',
  ])
  for (const subject of groups) {
    const by = (k: Trial['kind']) => combine(data(k).filter((r) => r.trial.subject === subject))
    const selective = by('selective'),
      decline = by('decline'),
      seven = by('seven'),
      full = by('heat')
    line(
      subject,
      selective.rate,
      decline.rate,
      (100 * (selective.wins / selective.n - decline.wins / decline.n)).toFixed(2),
      selective.avg + ' / ' + decline.avg,
      selective.duration + ' / ' + decline.duration,
      seven.rate,
      seven.avg + ' / ' + full.avg,
      seven.duration + ' / ' + full.duration,
    )
  }
  out.push('')
  section('신규 편성 4 × 3 강제 비교', [
    '4교시',
    '7교시',
    '승리 / 전체',
    '초반 사용',
    '4교시',
    '7교시',
    '시험',
    '사망 1 / 4 / 7 / 20',
  ])
  for (const four of fours)
    for (const route of sevens) {
      const pool = data('new').filter((r) => r.trial.four === four && r.trial.route === route)
      const d = combine(pool)
      line(
        four,
        route,
        d.wins + '/' + d.n,
        d.early,
        ...[4, 7, 20].map((p) => distribution(pool, p).display),
        d.failures,
      )
    }
  text(
    '',
    '교시별 값은 도달 수 / 평균 턴 / 중앙값 / 90백분위다. 중앙값과 90백분위는 누적 빈도가 각각 50%, 90% 이상인 가장 작은 턴이다. 7교시의 NOISE는 일반, BROADCAST와 GRADING은 정예다. 강제 편성 결과는 추첨 확률로 가중하지 않았다.',
  )
  section('실제 추첨의 과목별 시험', [
    '과목',
    '승리 / 전체',
    '시험 도달',
    '시험 진입 HP',
    '2턴 전 승리',
    '3턴 전 종료',
    '6턴 전 승리',
    '해결 / 주기',
    '시험 n / 평균 / 중앙 / p90',
  ])
  for (const subject of groups) {
    const pool = live.filter((r) => r.trial.subject === subject)
    const d = combine(pool)
    line(
      subject,
      d.wins + '/' + d.n,
      d.exam,
      ratio(
        sum(pool, (r) => r.sums.exam),
        d.exam,
      ),
      d.value('beforeResponse'),
      sum(pool, (r) => (r.turns['20.1'] ?? 0) + (r.turns['20.2'] ?? 0)),
      d.value('beforeSix'),
      d.value('solved') + '/' + d.value('cycles'),
      distribution(pool, 20).display,
    )
  }
  text(
    '',
    '교사 대응은 매 3턴 주기에서 두 번째 턴을 마치고 세 번째 턴에 진입할 때 집계했다. 영어는 수정 성공, 과학은 비커 해제, 기술은 지지대 내구도 0, 체육은 착지 0을 완전 해결로 잡았다. 상대를 일찍 쓰러뜨리면 다음 주기의 분모에 들어가지 않는다. 시험 3턴에 도달하지 못한 모든 판을 별도로 세어 핵심 대응 기회 생략의 상한으로 사용했다.',
  )
  if (groups.includes('TE')) {
    section('기술의 동일 시드 재탐색', [
      '출발',
      '경로',
      '32 승리 / 전체',
      '160 승리 / 전체',
      '32 / 160 HP',
      '32 / 160 턴',
    ])
    for (const t of starts.filter((id) => id.startsWith('TE')))
      for (const route of existing) {
        const pool = rows.filter((r) => r.trial.starter === t && r.trial.route === route)
        const [a, b] = ['tech32', 'tech160'].map((k) => combine(pool.filter((r) => r.trial.kind === k)))
        line(
          t,
          route,
          a.wins + '/' + a.n,
          b.wins + '/' + b.n,
          a.avg + ' / ' + b.avg,
          a.duration + ' / ' + b.duration,
        )
      }
    out.push('')
  }
  section('동일 9장 덱의 SC03 → SC02, 4교시 거절', [
    '규칙',
    '세 장 겹침',
    '두 장 겹침',
    'SC03 등장',
    'SC02 등장',
    '둘 다',
    '둘 다 없음',
  ])
  for (const ruleset of [rulesB, rulesC] as const) {
    const x = fixedDeck(ruleset)
    line(ruleset, x.overlap[3], x.overlap[2], x.starter, x.reward, x.both, x.neither)
  }
  text(
    '',
    '별도 시드 0~999에서 4·7교시의 제안 원형이 몇 장 겹치는지 비교했다. 첫 손은 같은 시드와 9장 덱으로 4교시 킥보드에서만 비교했다. 두 장 이상 새 제안을 만들 수 없는 상태에서는 가능한 한도까지 바꾼다. SC03은 예약하지 않아 등장 빈도가 달라진다.',
  )
  section('고정 손의 지불 뒤 SC08', [
    '초기 열',
    '먼저 사용',
    'B / C 지불 직후 열',
    '사용자 HP',
    'B 적 HP',
    'C 적 HP',
    '남은 정신력',
  ])
  for (let start = 0; start < 4; start++)
    for (const card of ['SC04', 'SC05'] as const) {
      const b = payment(rulesB, start, card),
        c = payment(rulesC, start, card)
      line(
        start,
        card + (card === 'SC05' ? ' 유료' : ''),
        b.heat + ' / ' + c.heat,
        c.hp,
        b.enemy,
        c.enemy,
        c.energy,
      )
    }
  text(
    '',
    '시드 3, 킥보드의 가속 예고, HP 80 대 50, 손패 SC04·BA02·BA01·SC08·SC05로 고정했다. 열 0의 SC04만 체력 3 지불로 열 2에 닿는다. 열 1 이상에서는 유료 SC05가 체력을 1 덜 내고 적 HP도 1 더 깎는다. 이 수치만으로 다른 보상이나 적을 조정하지 않았다.',
  )
  section('저장으로 확인하는 실제 차례', ['대표', '시드', '세 번 수령', '예시 순서', 'HP', '재생 파일'])
  for (const id of starts) {
    const file = id + '-NOISE.json'
    if (!proofs[file]) continue
    const p = actions(proofs[file])
    line(id, p.seed, p.rewards, p.order, p.hp, '[' + file + '](proof/' + file + ')')
  }
  text(
    '',
    '각 기록은 자연 추첨으로 완주한 판이다. 과목 카드를 가장 많이 사용한 첫 턴을 예시로 뽑았다. 순서는 사용 카드만 나타내며 보류와 대상 UID는 재생 파일에 있다. 파일 이름의 BROADCAST는 정규 정예 선택을 뜻하고 실제 상대는 내부 route 필드로 확인한다.',
    '',
    '### 재실행',
    '',
    '```sh',
    'npm run simulate:c -- --seeds ' + seeds + ' --workers 2 --out docs/verification/v0.2-c/simulation',
    ...groups.flatMap((group) =>
      starts
        .filter((id) => id.startsWith(group))
        .slice(0, 2)
        .map((id) => 'npm run replay:run -- docs/verification/v0.2-c/simulation/proof/' + id + '-NOISE.json'),
    ),
    '```',
    '',
    '분산 실행은 과목별로 `--subject EN --out .cache/c/EN`처럼 네 폴더를 만든 뒤 `npm run simulate:c -- --seeds ' +
      seeds +
      ' --merge .cache/c --out docs/verification/v0.2-c/simulation`으로 합친다. 조건 순서·분모·체력 분포와 각 승리 기록의 전체 명령 재현을 확인한 후 보고서를 쓴다.',
    '',
    '### 원자료 열',
    '',
    'results.json의 rows는 조건별 집계다. trial은 선택 정책과 편성, n과 wins는 전체와 승리 수, hp와 hpDistribution은 체력 합계와 빈도, deaths와 turns는 교시별 사망 수와 턴 분포다. firstWin·firstLoss·unusedWin은 첫 승리·패배·초반 미사용 완주 시드다. 해당 사례가 없으면 -1이다. final은 종료 덱 카드 수를 합한 값이다.',
    '',
    'sums 안에서 opening과 firstUse는 교시·카드별 첫 손 장수와 첫 사용 턴, offers와 acquired는 제안과 수령 수, available은 합법 기회가 있었던 전투 수, used는 사용 횟수다. unavailable은 명령을 고르기 전 손에 있는 과목 카드 원형마다 합법 사용법이 없을 때 마지막 검증 사유를 센다. 같은 턴의 반복 관찰을 포함하므로 전투 수로 해석하지 않는다.',
    '',
    'resources는 열·부품·기세의 공급과 소비, 소실 및 장치·반격·먼지·압수 등 발생 횟수다. totals는 피해, 지불, 회복, 완전 방어 타격, 거절과 교사 대응 등을 따로 센다. 모음에서 빠진 키는 0이다. 실물이나 지표가 불일치하면 해당 조건을 제외하지 않고 실행 자체를 실패시킨다.',
  )
  return out.join('\n')
}
