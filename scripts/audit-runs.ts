import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { applyCommand, cardsB, plan, type CombatState, type Command } from '../src/core'
import { advanceRun, applyRun, createRun, replayRun, type RunState } from '../src/run'
import type { Summary } from './ascent/measure'
import { pressure, search } from './ascent/decide'
import { run, type Risk } from './ascent/run'

const out = resolve(process.argv[2] ?? 'docs/verification/v0.2-b/simulation')
const data = JSON.parse(readFileSync(resolve(out, 'results.json'), 'utf8')) as {
  seeds: number
  rows: Summary[]
}
const proof = resolve(out, 'proof')
const files = readdirSync(proof).filter((name) => name.endsWith('.json'))
let hits = 0,
  dangers = 0,
  warning = 0,
  openers = 0,
  complete = 0,
  unsafe = 0
const routes = new Set<string>()
const unmatched: string[] = []
const openingRisks = new Set<string>()
function inspect(s: RunState) {
  const commands = s.commands
  let state = createRun(s.seed, s.runId, 'run-0.2-b.1')
  let previous: CombatState | undefined
  let first = true
  for (const input of commands) {
    const b = state.battle
    const next = applyRun(state, input)
    if (!next.ok) throw Error(next.error)
    if (b && input.kind === 'COMBAT') {
      if (b.rev === 0) {
        previous = undefined
        first = true
      }
      if (previous?.turn !== b.turn) {
        if (first && pressure(b)) {
          first = false
          openers++
          const options = search(b, false, 96)
          if (options.complete) complete++
          if (options.complete && options.low >= pressure(b)) {
            unsafe++
            openingRisks.add(
              [
                s.starterId,
                s.route === 'NOISE' ? '일반' : '정예',
                '시드 ' + s.seed,
                state.period + '교시 ' + b.turn + '턴',
                '손실 ' + options.low,
                b.hand.map((u) => titleOf(b, u)).join(', '),
              ].join(' · '),
            )
          }
        }
        if (pressure(b) >= 20) {
          dangers++
          const anticipated = b.enemies.every((e) => {
            if (!e.hp || !plan(b, e).hits.length) return true
            const prior = previous?.enemies.find((x) => x.instanceId === e.instanceId)
            return (
              previous &&
              prior &&
              plan(previous, prior).candidates.some(
                (opt) => opt.move === e.intent && isDeepStrictEqual(opt.hits, plan(b, e).hits),
              )
            )
          })
          if (anticipated) warning++
          else unmatched.push([s.starterId, s.route, s.seed, state.period, b.turn].join(' / '))
        }
        previous = b
      }
      for (const e of next.events) {
        if (e.type !== 'DAMAGE' || e.target !== 'student') continue
        const actor = b.enemies.find((x) => x.instanceId === e.source)!
        if (!actor || plan(b, actor).hits[e.hit - 1] !== e.raw - e.disrupted)
          throw Error('타격 예고 불일치 ' + JSON.stringify({ input, e }))
        hits++
      }
    }
    state = next.state
  }
  if (!isDeepStrictEqual(s, state) || !s.result?.won || s.rewards.length !== 3 || s.stats.battles !== 4)
    throw Error('등반 재현 실패')
}
for (const name of files) {
  const s = replayRun(readFileSync(resolve(proof, name), 'utf8'))
  inspect(s)
  const group = name.startsWith('G4-') ? 'G4' : 'G3'
  if (
    (group === 'G4' && s.rewards.some((r) => r.chosen === null)) ||
    (group === 'G3' && s.rewards.some((r) => r.chosen !== null))
  )
    throw Error('수업 선택 불일치')
  routes.add([group, s.starterId, s.route].join('/'))
}
if (data.seeds >= 1000 && routes.size !== 18) throw Error('승리 조합 수가 맞지 않습니다.')
function titleOf(s: CombatState, uid: string) {
  const c = s.cards[uid]
  return cardsB[c.id].name + (c.upgrade ? ' +1' : '') + ' (' + uid + ')'
}
function show(s: CombatState, c: Command) {
  if (c.kind === 'TRADE092') return '교역권 사용'
  if (c.kind === 'END_TURN') return '종료'
  if (c.kind === 'DISCARD' && s.lesson09?.pending?.plan092)
    return c.uids.length ? c.uids.join(' · ') : '선택 취소'
  if (c.kind === 'DISCARD')
    return c.uids.length ? c.uids.map((uid) => titleOf(s, uid)).join(' · ') + ' 버리기' : '버리기 생략'
  if (c.kind === 'EXCHANGE') return c.uid ? titleOf(s, c.uid) + ' 교환' : '교환 거절'
  if (c.kind === 'PAINT') return '밑색 ' + { ATTACK: '빨강', BLOCK: '파랑', SKILL: '노랑' }[c.color]
  if (c.kind === 'RELIC_USE') return c.id + ' ' + c.uids.map((u) => titleOf(s, u)).join(' · ')
  const id = titleOf(s, c.uid)
  if (c.kind === 'CHOOSE') return id + ' 선택'
  if (c.kind === 'HOLD') return id + ' 보류'
  const modes = {
    keep: '유지',
    convert: '전환',
    store: '저장',
    process: '가공',
    free: '무료',
    paid: '지불',
    attack: '공격',
    evade: '감소',
    heal: '회복',
    boost: '피해 추가',
  }
  return [
    id,
    c.target,
    c.mode && modes[c.mode],
    c.targetUid && '→ ' + titleOf(s, c.targetUid),
    c.spend === undefined ? undefined : '소비 ' + c.spend,
  ]
    .filter((t) => t !== undefined)
    .join(' ')
}
function actual(start: CombatState, commands: Command[], loss: number) {
  let b = start
  const text: string[] = []
  for (const command of commands) {
    text.push(show(b, command))
    const step = applyCommand(b, command)
    if (!step.ok) throw Error(step.error)
    b = step.state
  }
  if (start.student.hp - b.student.hp !== loss) throw Error('손실 대조 불일치')
  return text.join(' → ')
}
const samples: string[] = []
for (const row of data.rows.filter((s) => !s.common)) {
  const control = row.rows['G4-sequence']
  for (const [kind, r] of Object.entries(control.risks)) {
    const { seed, period, turn, hp, hand, decision, previous } = r as Risk & { seed: number }
    let state = createRun(seed, 'proof', 'run-0.2-b.1')
    const { state: result } = run(seed, control.game)
    let prior: CombatState | undefined
    for (const input of result.commands) {
      if (state.period === period && state.battle?.turn === turn) break
      if (state.period === period && state.battle?.turn === turn - 1 && !prior) prior = state.battle
      const step = advanceRun(state, input)
      if (!step.ok) throw Error('명령열 재현 실패')
      state = step.state
    }
    const b = state.battle
    if (!b || b.student.hp !== hp || !isDeepStrictEqual(hand, b.hand)) throw Error('위험 손패 재현 실패')
    const title =
      kind === 'alternative' ? '손실 차이' : kind === 'forced' ? '확인된 강제 손실' : '추가 탐색 필요'
    const handNames = b.hand.map((uid) => titleOf(b, uid)).join(', ')
    const prev = prior ? previous.map((c) => show(prior!, c)).join(' → ') : '첫 턴'
    samples.push(
      [
        '### ' + row.starter + ' · ' + (row.route === 'NOISE' ? '일반' : '정예') + ' · ' + title,
        '시드 ' + seed + ' · ' + period + '교시 ' + turn + '턴 · 체력 ' + hp + ' · 손패 ' + handNames,
        '- 직전 턴 · ' + prev,
        '- 손실 ' + decision.low + ' · ' + actual(b, decision.safe, decision.low),
        '- 손실 ' + decision.high + ' · ' + actual(b, decision.risky, decision.high),
      ].join('\n\n'),
    )
  }
}
const report =
  [
    '# 승리 재현과 같은 손패의 손실 비교',
    '저장소 루트에서 `node --import tsx scripts/audit-runs.ts`로 다시 검사한다. [전체 집계](README.md)와 이 검사의 표본을 구분했다.',
    '## 승리 기록',
    '세 보상을 받은 8가지 풀이와 모두 거절한 영어 한 가지를 일반·정예 경로로 나눴다. 실제 승리 파일 ' +
      files.length +
      '개를 명령 단위로 다시 실행했다. 명령·전투·결과·보상·덱 불일치가 없었다.',
    '적이 학생에게 시도한 ' +
      hits +
      '타가 모두 턴 종료 직전 해당 공격자의 예고와 일치했다. 학생 턴 시작에 표시된 위력 합이 20 이상인 ' +
      dangers +
      '회 중 ' +
      warning +
      '회는 이전 학생 턴 시작에 같은 행동과 수치가 다음 후보에 있었다. 복제처럼 조건부인 경우도 포함했다.',
    unmatched.length
      ? '이전 후보의 수치가 일치하지 않은 경우를 대표, 경로, 시드, 교시, 턴으로 기록했다. ' +
        unmatched.join(' · ')
      : '확인한 강공은 모두 이전 턴 후보에서 찾을 수 있었다.',
    '처음으로 위력 1 이상인 적 공격이 예고된 손패 ' +
      openers +
      '건에서 최대 96가지 명령 분기를 검토했다. 추가 뽑기나 한도 초과 없이 다 볼 수 있었던 ' +
      complete +
      '건 중 표시된 위력보다 손실을 줄일 수 없는 경우는 ' +
      unsafe +
      '건이었다. 승리한 표본이므로 패배 사례를 대표하기 어렵다.',
    ...[...openingRisks].map((s) => '- ' + s),
    '## 같은 손패에서 다시 실행한 명령',
    '각 조건에서 보고한 첫 후보를 다시 실행해 ' +
      samples.length +
      '건의 두 명령열과 손실을 확인했다. 아래 수치는 첫 손패의 체력에서 명령열이 끝난 시점의 체력을 뺀 값으로, 카드 지불을 포함한다. 턴 종료나 처치 전까지만 비교했다. 추가 뽑기 결과가 드러나기 전에는 뽑은 실물을 선택에 사용하지 않았다. 높은 손실이 언제나 오판을 뜻하지는 않는다.',
    ...samples,
  ].join('\n\n') + '\n'
writeFileSync(resolve(out, 'proof-check.md'), report)
console.log(
  JSON.stringify({
    files: files.length,
    hits,
    dangers,
    warning,
    openers,
    complete,
    unsafe,
    unmatched,
    samples: samples.length,
  }),
)
