// node --import tsx scripts/simulate091.ts [workerIndex=0] [workerCount=1]
// Run 'report' instead of an index after all workers finish.
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  advanceRun,
  canRemove,
  giftCount091,
  giftTargets091,
  is09,
  is091,
  mustTake091,
  partner05,
  start09,
  start091,
  subjects07,
  type Run09,
  type Run091,
  type Subject07,
  type RunAction,
} from '../src/run'
import { candidates08 } from '../src/run/map08'
import { starters08, snapshot08, steps091 } from '../src/run/unlock08'
import { victory05 } from '../src/run/advance05'
import { addCard } from '../src/run/term'
import { drawRelics05 } from '../src/run/pool05'
import { itemPrice } from '../src/run/school'
import { createGift091 } from '../src/run/gifts091'
import { giftOptions091, validUse091 } from '../src/core/gifts091'
import { face09, price09 } from '../src/core/lesson09'
import { type Command, type CombatState } from '../src/core'
import { act, turn, enroll, profile, path } from './policy09'

const directory = process.env.CHECKPOINT091 ?? '.local-tools/091runs'
const key = (name: string) => join(directory, (name.length <= 4 ? 'terms-' : '') + name + '.json')
function assist(b: CombatState, id: string): Command | undefined {
  const g = b.gifts091
  if (
    !g ||
    b.lesson09?.pending ||
    g.selected[id] ||
    g.used[id] ||
    !['B12', 'B14', 'B16', 'B18', 'B20', 'B21'].includes(id)
  )
    return
  if (id === 'B16' && b.student.energy > 0) return
  const uids = id === 'B12' ? [] : giftOptions091(b, id).slice(0, id === 'B20' ? 2 : 1)
  const c = { kind: 'RELIC_USE', rev: b.rev, id, uids } as const
  if (validUse091(b, c)) return c
}
function climb(a: Run09, until: number, route: 'easy' | 'elite', id = '') {
  let s = a,
    queue: Command[] = [],
    offers = 0,
    reject = 0,
    must = 0,
    taken = 0,
    duplicate = 0,
    removals = id === 'B08' ? 2 : 0,
    defense = 0
  let first = ['B08', 'B15'].includes(id) ? 0 : -1,
    firstRoom = first,
    battles = 0
  const cards: string[] = []
  while (
    s.floor < until &&
    s.phase !== 'RESULT' &&
    s.phase !== 'EXAM_GIFT' &&
    !(until === 10 && s.floor === 9 && s.phase === 'MAP')
  ) {
    if (s.rev > 1600)
      throw Error(
        JSON.stringify([
          id,
          s.floor,
          s.battle?.turn,
          s.phase,
          s.seed,
          s.battle?.student.hp,
          s.battle?.gifts091,
          s.battle?.enemies.map((e) => e.hp),
        ]),
      )
    if (s.phase === 'BATTLE') {
      const b = s.battle!
      if (b.rev === 0) battles++
      if (b.turn > 80) break
      if (!queue.length) {
        const choice = assist(b, id)
        queue = choice ? [choice] : turn(b, b.turn > 40 ? 'left' : 'turn')
      }
      const command = queue.shift()!
      const next = advanceRun(s, { kind: 'COMBAT', command })
      if (!next.ok || !is09(next.state))
        throw Error(
          JSON.stringify([id, s.floor, s.seed, command, next.ok ? 'rules' : next.error, b.lesson09?.pending]),
        )
      if (command.kind === 'PLAY' && face09(b, command.uid).kind === 'BLOCK')
        defense += price09(b, command.uid).paid
      if (first < 0 && ((next.combat ?? next.state.battle)?.gifts091?.counts[id] || b.gifts091?.counts[id])) {
        first = b.turn
        firstRoom = battles
      }
      s = next.state
      if (s.phase !== 'BATTLE' || s.battle?.turn !== b.turn) queue = []
    } else {
      let c: RunAction = path(s, route)
      if (c.kind === 'REWARD') {
        cards.push(s.offer!.cards.join('/'))
        if (mustTake091(s)) {
          must++
          if (!c.card) c.card = s.offer!.cards.find((k) => !k.startsWith('VOUCHER-'))!
        } else {
          offers++
          if (!c.card) reject++
        }
        const chosen = c.card
        if (chosen) {
          taken++
          if (s.deck.some((k) => k.id === chosen)) duplicate++
        }
      }
      if (s.room?.kind === 'shop' && c.kind === 'SCHOOL') {
        const r = s.room
        if (c.action === 'BUY' && itemPrice(s, r, c.id!) > s.won)
          c = { kind: 'SCHOOL', visitId: s.visitId, action: 'LEAVE' }
        if (
          s.floor >= 21 &&
          c.action === 'LEAVE' &&
          r.step === 'choose' &&
          !r.sold.includes('removal') &&
          s.won >= itemPrice(s, r, 'removal')
        ) {
          const u = s.deck.find((k) => k.type === 'basic' && canRemove(s, k.uid))
          if (u) {
            c = { kind: 'SCHOOL', visitId: s.visitId, action: 'BUY', id: 'removal', uid: u.uid }
            removals++
          }
        }
      }
      s = act(s, c)
    }
  }
  return {
    s,
    observed: {
      offers,
      reject,
      must,
      taken,
      duplicate,
      removals,
      defense,
      firstTurn: first,
      firstRoom,
      battles,
      floor: s.floor,
      hp: s.hp,
      cards,
    },
  }
}
function owner(first: Subject07, full: boolean) {
  const p = profile(first, full)
  if (full) p.study.owned = steps091.map((n) => n.id)
  return p
}
function testFirst(first: Subject07, full: boolean, starter: string, modern: boolean) {
  const p = modern ? owner(first, full) : profile(first, full)
  const available = snapshot08(profile(first, full).study.owned).subjects
  let seed = 1
  while (!candidates08(seed, 1, available).includes(first)) seed++
  const start = enroll((modern ? start091 : start09)(seed, 'sim09', p), first, starter)
  const prefix = climb(start, 10, 'easy')
  return (['easy', 'elite'] as const).map((route) => {
    const { s } = climb(prefix.s, 21, route)
    return {
      first,
      seed,
      full,
      starter,
      modern,
      route,
      floor: s.floor,
      won: s.phase !== 'RESULT' && s.floor >= 20,
    }
  })
}
function paired(first: Subject07, second: Subject07) {
  const p = owner(first, true)
  const available = snapshot08(profile(first, true).study.owned).subjects
  let seed = 1
  while (
    !candidates08(seed, 1, available).includes(first) ||
    !candidates08(seed, 2, available, [first]).includes(second)
  )
    seed++
  const a = enroll(start091(seed, 'paired09', p), first, starters08(first)[0])
  if (!is091(a)) throw Error('rules')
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
  for (const id of starters08(first).slice(1)) addCard(a, id, 'fixture')
  victory05(a)
  return a
}
// In forced trials vary ONLY the gift lottery key, then restore run identity
// before entering floor 21. No changes to card, combat, or map streams.
function selectGift(a: Run091, id: string) {
  const s = structuredClone(a)
  for (let i = 0; id.startsWith('B') && !s.relicOffer.includes(id); i++) {
    if (i > 500) throw Error('gift ' + id)
    s.runId = 'forced' + i
    s.gifts091 = [createGift091(s)]
    s.relicOffer = s.gifts091[0].ids.slice()
  }
  const uids: string[] = []
  while (uids.length < giftCount091(s, id)) uids.push(giftTargets091(s, id, uids)[0].uid)
  const next = act(s, {
    kind: 'RELIC',
    visitId: s.visitId,
    id: id.startsWith('B') ? id : null,
    giftKey: s.gifts091[0].key,
    uids,
  })
  next.runId = a.runId
  if (id === 'ordinary') {
    const legacy = drawRelics05({ ...a, ruleset: 'run-0.9.0', catalogVersion: '09.1' })[0]
    if (legacy) next.relics.push(legacy)
  }
  return next
}
function compare(a: Run091, forced?: Subject07, all = false) {
  const first = a.enrolled[0]
  const offered = a.relicOffer
  const pick =
    offered.find((id) => ['B01', 'B02', 'B05', 'B06', 'B09', 'B13', 'B17', 'B22'].includes(id)) ?? offered[0]
  const base = selectGift(a, 'none')
  const free = (id: string) =>
    [...base.candidates].sort((x, y) => {
      const score = (k: string) =>
        id === 'B13'
          ? +['PE', 'SO', 'TE'].includes(k)
          : id === 'B17' || id === 'B22'
            ? +['KO', 'EN', 'MU'].includes(k)
            : +['PE', 'SC', 'MA'].includes(k)
      return score(y) - score(x)
    })[0]
  const results = new Map<string, ReturnType<typeof climb>['observed']>()
  const options = ['none', 'ordinary', 'auto', ...(all ? a.gifts091[0].eligible : [])]
  return options.map((group) => {
    const id = group === 'auto' ? pick : group
    const second = forced ?? free(id)
    if (!results.has(id)) {
      const b = selectGift(a, id)
      if (JSON.stringify(b.graph) !== JSON.stringify(base.graph)) throw Error('graph changed')
      const start = enroll(b, second, starters08(second)[0])
      results.set(id, climb(start, 40, 'easy', id).observed)
    }
    const row = results.get(id)!
    const control = results.get('none')!
    const { cards, ...metrics } = row
    return {
      first,
      second,
      seed: a.seed,
      id,
      offered,
      forced: !!forced,
      group,
      changed: second !== (forced ?? free('none')),
      changes: cards.filter((v, i) => i < control.cards.length && control.cards[i] !== v).length,
      ...metrics,
    }
  })
}
type First = ReturnType<typeof testFirst>[number]
type Trial = ReturnType<typeof compare>[number]
function run() {
  const index = Number(process.argv[2] ?? 0),
    workers = Number(process.argv[3] ?? 1)
  mkdirSync(directory, { recursive: true })
  let task = 0
  for (const first of subjects07) {
    for (const starter of starters08(first))
      for (const modern of [true, false])
        for (const full of [false, true]) {
          const file = key([starter, modern, full].join('-'))
          if (task++ % workers !== index || existsSync(file)) continue
          writeFileSync(file, JSON.stringify(testFirst(first, full, starter, modern)))
        }
    const courses = subjects07.filter((k) => k !== first)
    for (const second of courses) {
      const file = key(first + second)
      if (task++ % workers !== index || existsSync(file)) continue
      const snapshot = paired(first, second)
      const rows = compare(snapshot, second, second === courses[0])
      writeFileSync(file, JSON.stringify(rows))
    }
    const file = key(first)
    if (!existsSync(file) && task % workers === index)
      writeFileSync(file, JSON.stringify(compare(paired(first, courses[0]), undefined, true)))
    console.log(index, first)
  }
}
function interval(n: number, total: number) {
  if (!total) return '—'
  const z = 1.96,
    p = n / total,
    d = 1 + (z * z) / total,
    c = (p + (z * z) / 2 / total) / d,
    w = (z * Math.sqrt((p * (1 - p)) / total + (z * z) / 4 / total ** 2)) / d
  return (
    n +
    '/' +
    total +
    ' (' +
    (100 * p).toFixed(1) +
    '%, ' +
    Math.max(0, 100 * (c - w)).toFixed(1) +
    '~' +
    (100 * (c + w)).toFixed(1) +
    ')'
  )
}
function report() {
  const first: First[] = [],
    trials: Trial[] = []
  for (const a of subjects07) {
    for (const starter of starters08(a))
      for (const modern of [true, false])
        for (const full of [false, true])
          first.push(...JSON.parse(readFileSync(key([starter, modern, full].join('-')), 'utf8')))
    for (const b of subjects07.filter((b) => b !== a))
      trials.push(...JSON.parse(readFileSync(key(a + b), 'utf8')))
    trials.push(...JSON.parse(readFileSync(key(a), 'utf8')))
  }
  const rows: string[] = []
  const print = (...x: string[]) => rows.push(...x)
  const success = (a: First[]) => interval(a.filter((r) => r.won).length, a.length)
  const metric = (a: Trial[]) => interval(a.filter((r) => r.floor >= 40).length, a.length)
  const group = (name: string, force: boolean) => trials.filter((t) => t.forced === force && t.group === name)
  const sum = (a: Trial[], fn: (r: Trial) => number) => a.reduce((n, t) => n + fn(t), 0)
  const mean = (a: Trial[], fn: (r: Trial) => number) => (a.length ? (sum(a, fn) / a.length).toFixed(1) : '—')
  const remaining = trials.filter((r) => r.floor < 40 && r.hp > 0)
  print(
    '# v0.9.1 Rev B 등반 비교',
    '',
    '실행 명령은 `node --import tsx scripts/simulate091.ts`, 집계는 `node --import tsx scripts/simulate091.ts report`다. 병렬 실행 시 첫 명령 뒤에 0부터 시작하는 작업 번호와 전체 작업 수를 붙인다. 체크포인트는 새 CHECKPOINT091 폴더에서 시작한다. 괄호 안은 관측률과 Wilson 95% 구간이다. 동일 지도와 조건의 비교를 위한 소표본 자동 플레이이므로 독립적인 실제 사용자 선택률을 뜻하지 않는다.',
    '',
    '## 1~20층 실전 명령',
    '',
    '시작 교과마다 수강 후보에 든 첫 정수 시드를 고정했다. 최소·전체 해금 × 시작 카드 세 장 × 10층 일반·위험의 144개 조건을 구판과 신판에 각각 적용했다. 판정은 첫 시험 승리까지다. 선물 선택은 승리 뒤에만 일어나며 이 비교는 일반 유물 변경을 포함한다.',
    '',
    '|첫 교과|Rev C 시험 승리|Rev B 시험 승리|',
    '|---|---|---|',
  )
  for (const a of [...subjects07, '전체']) {
    const cases = first.filter((r) => r.first === a || a === '전체')
    print(
      '|' +
        [a, success(cases.filter((r) => !r.modern)), success(cases.filter((r) => r.modern))].join('|') +
        '|',
    )
  }
  print(
    '',
    '## 20층 정산 대조',
    '',
    '구판 비교기와 같이 20층 승리 정산 직전의 통제 상태를 만들었다. 기본 덱에 첫 수강 카드와 동반 카드, 같은 과목의 다른 두 시작 카드를 더했다. 같은 시드에서 거절·구판 일반 유물 첫 후보·자율 선물을 나누고 각 첫 교과의 기준 스냅샷에서 자격이 있는 B 유물을 각각 강제 선택했다. 강제 분기는 선물 추첨용 식별자만 바꾼 뒤 원래 식별자로 되돌려 지도·카드 난수를 유지한다. 구판 대조는 획득 방식만 바꾸며 이후 전투는 모두 신판 엔진이다. B24는 20층 자격이 없어 별도 60·80층 통합 테스트로 검사한다.',
    '',
    '자율 정책은 B01·02·05·06·09·13·17·22 중 먼저 제시된 후보를 우선하고 없으면 첫 후보를 받는다. 자유 수강에서는 기본적으로 체육·과학·수학, B13은 체육·사회·기술, B17·22는 국어·영어·음악을 우선한다. 강제 수강 132쌍은 해당 두 과목이 차례로 실제 후보에 뜨는 첫 시드를 쓴다. 자유 수강은 첫 교과별 기준 저장 한 건씩이다. 전투는 Rev C와 같은 한 턴 탐색이며 유물 수동 선택은 최초 합법 대상을 쓴다. 40턴 초과 시 왼쪽부터 내며 80턴 초과 중단은 ' +
      remaining.length +
      '건이다.',
    '',
  )
  for (const force of [true, false]) {
    print(
      '### ' + (force ? '강제 수강 132쌍' : '자유 수강 12건'),
      '',
      '|21층 분기|40층 도달|교과 변경|자발 거절/가능|필수|중복/수령|제거|방어 지출 평균|카드 제안 차이|',
      '|---|---|---|---|---|---|---|---|---|',
    )
    for (const name of [
      'none',
      'ordinary',
      'auto',
      ...new Set(
        trials
          .filter((t) => t.group.startsWith('B'))
          .map((t) => t.group)
          .sort(),
      ),
    ]) {
      const a = group(name, force)
      print(
        '|' +
          [
            ({ none: '거절', ordinary: '구판 일반', auto: '자율' } as Record<string, string>)[name] ?? name,
            metric(a),
            sum(a, (r) => +r.changed),
            sum(a, (r) => r.reject) + '/' + sum(a, (r) => r.offers),
            sum(a, (r) => r.must),
            sum(a, (r) => r.duplicate) + '/' + sum(a, (r) => r.taken),
            sum(a, (r) => r.removals),
            mean(a, (r) => r.defense),
            sum(a, (r) => r.changes),
          ].join('|') +
          '|',
      )
    }
    print(
      '',
      '제거에는 B08 획득 시 제거를 포함한다. 방어 지출은 직접 방어 카드의 실지불 정신력이다. 제안 차이는 거절군과 같은 순번의 전투에서 합법 카드 목록 또는 순서가 달라진 횟수다.',
      '',
    )
  }
  print(
    '### 강제 수강 목록',
    '',
    '첫 교과가 행, 둘째 교과가 열이다. 칸은 자율 선물과 40층 도달 여부다. +는 도달, −는 미도달이다.',
    '',
    '|교과|' + subjects07.join('|') + '|',
    '|---|' + subjects07.map(() => '---').join('|') + '|',
  )
  for (const first of subjects07)
    print(
      '|' +
        first +
        '|' +
        subjects07
          .map((second) => {
            if (first === second) return '·'
            const r = group('auto', true).find((t) => t.first === first && t.second === second)!
            return r.id + (r.floor === 40 ? '+' : '−')
          })
          .join('|') +
        '|',
    )
  print(
    '',
    '### 선물 관측표',
    '',
    '제시와 선택은 강제 수강 132쌍의 자율 분기만 집계한다. 첫 이득은 각 과목 기준 스냅샷의 강제 유물 분기에서 센다. B08·15는 획득 즉시 0전 0턴이다. 3전 무발동률은 첫 세 전투를 마쳤거나 그 전에 발동한 표본에서 계산한다. 제시 100회 미만은 관찰 대상으로 두고 밸런스 수치를 바꾸지 않는다.',
    '',
    '|유물|자율 선택/제시|첫 이득 평균 전투·턴|3전 무발동|거절군 대비 40층 도달 차이|',
    '|---|---|---|---|---|',
  )
  for (let i = 1; i <= 24; i++) {
    const id = 'B' + String(i).padStart(2, '0')
    const shown = group('auto', true).filter((r) => r.offered.includes(id))
    const forced = group(id, true)
    const eligible = forced.filter((r) => r.battles >= 3 || r.firstRoom >= 0)
    const fired = forced.filter((r) => r.firstRoom >= 0)
    const delta = sum(
      forced,
      (r) =>
        Number(r.floor === 40) -
        Number(
          group('none', true).some((x) => x.first === r.first && x.second === r.second && x.floor === 40),
        ),
    )
    print(
      '|' +
        [
          id,
          interval(shown.filter((t) => t.id === id).length, shown.length),
          mean(fired, (r) => r.firstRoom) + '·' + mean(fired, (r) => r.firstTurn),
          interval(eligible.filter((r) => r.firstRoom < 0 || r.firstRoom > 3).length, eligible.length),
          forced.length ? ((delta * 100) / forced.length).toFixed(1) + '%p' : '—',
        ].join('|') +
        '|',
    )
  }
  if (remaining.length)
    print(
      '',
      '80턴 미해결 표본 ' +
        remaining.map((r) => [r.first, r.second, r.seed, r.id, r.floor].join('/')).join(', '),
    )
  const dir = 'docs/verification/v0.9.1'
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'balance.md'), rows.join('\n') + '\n')
}
if (process.argv[2] === 'report') report()
else run()
