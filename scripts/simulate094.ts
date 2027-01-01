// Each pair forks the same immutable run at the last map before floor ten.
import { mkdirSync, writeFileSync, readFileSync, existsSync, appendFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { start094, advanceRun } from '../src/run/engine'
import { is094, type Run09, type Subject07, type RunAction } from '../src/run/types'
import { blankStudy092 } from '../src/run/study08'
import { steps094, snapshot094 } from '../src/run/unlock08'
import { blankProfile } from '../src/run/profile'
import { exportRun, replayRun } from '../src/run/save'
import { candidates08 } from '../src/run/map08'
import { tier092 } from '../src/run/reward06'
import { canUpgrade } from '../src/run'
import { itemPrice } from '../src/run/school'
import { enroll, path, act } from './policy09'
import { turn094 } from './policy094'
import pairs from '../src/data094/pairs094.json'
import type { Command } from '../src/core'
const dir = process.env.OUT094 ?? '.local-tools/sim094'
const limit = Number(process.env.N094 ?? 100)
const lane = Number(process.argv[2] ?? 0),
  lanes = Number(process.argv[3] ?? 1)
const variant = process.env.POLICY094 ?? 'base'
const focus = Number(process.env.FOCUS094 ?? 0)
const width = Number(process.env.WIDTH094 ?? 14)
const prefix = variant + '-' + focus + '-' + width
const folder = join(dir, prefix)
mkdirSync(folder, { recursive: true })
function profile(k: Subject07) {
  const study = blankStudy092()
  const owned = new Set(study.owned)
  function unlock(id: string) {
    if (owned.has(id)) return
    const n = steps094.find((n) => n.id === id)!
    if (n.parent) unlock(n.parent)
    owned.add(id)
  }
  unlock(k)
  if (focus) unlock('m' + (3 + focus))
  if (variant === 'rare') unlock(k + '.rare')
  study.owned = [...owned]
  return { ...blankProfile('paired'), study }
}
function fresh() {
  return {
    entry: 0,
    elite: 0,
    after: 0,
    canceled: 0,
    reached: 0,
    win: 0,
    submitted: 0,
    passed: 0,
    survived: 0,
    stalled: 0,
    longest: 0,
    turns: 0,
    paid: 0,
    saved: 0,
    refund: 0,
    offers: Array<number>(12).fill(0),
    trial: 0,
  }
}
type Counts = ReturnType<typeof fresh>
function climb(
  s: Run09,
  m: Counts,
  starter: string,
  partner: string,
  branch: 'pre' | 'elite' | 'easy',
  trace: boolean,
) {
  const queue: Command[] = []
  const file = join(folder, starter + '-' + branch + '.jsonl')
  if (trace) writeFileSync(file, '')
  let pendingFail = false
  while (s.phase !== 'RESULT' && s.phase !== 'EXAM_GIFT' && s.floor <= 20) {
    if (s.phase === 'MAP' && branch === 'pre' && s.floor === 9) break
    if (s.rev > 1200 || (s.battle?.turn ?? 0) > 65) {
      m.stalled = 1
      break
    }
    if (s.phase === 'BATTLE') {
      const b = s.battle!
      if (!b.rev) {
        if (s.floor === 10) {
          if ((s.encounter === 'CAMPUS_TEAM') !== (branch === 'elite')) throw Error('10F route')
          m.entry = s.hp
        }
        if (s.floor === 20) m.reached = 1
      }
      if (!queue.length) queue.push(...turn094(b, width, variant === 'history', variant === 'trade'))
      const command = queue.shift()!
      const step = advanceRun(s, { kind: 'COMBAT', command })
      if (!step.ok || !is094(step.state))
        throw Error(
          JSON.stringify([
            s.seed,
            starter,
            s.floor,
            b.turn,
            command,
            b.lesson09?.pending,
            step.ok ? 'version' : step.error,
          ]),
        )
      const n = step.combat ?? step.state.battle!
      if (n.student.energy < 0 || n.student.energy > 7) throw Error('energy cap')
      m.longest = Math.max(m.longest, n.played.length, b.played.length)
      if (s.floor === 20) {
        if (pendingFail && (b.turn !== n.turn || n.phase === 'WON')) {
          m.survived++
          pendingFail = false
        }
        if (n.exam09?.pending && !b.exam09?.pending) {
          m.submitted++
          if (n.exam09.pending.ok) m.passed++
          else pendingFail = true
        }
      }
      for (const e of step.events) {
        if (
          e.type === 'DAMAGE' &&
          s.floor === 10 &&
          branch === 'elite' &&
          e.target === 'student' &&
          e.hpAfter === e.hpBefore &&
          b.enemies.some((o) => o.instanceId === e.source && o.intent === 'splash')
        )
          m.canceled++
        if (e.type === 'CARD_PLAYED' && e.payment094) {
          m.paid += e.payment094.paid
          m.saved += e.payment094.discount ?? 0
        }
        if (
          e.type === 'RESOURCE_CHANGED' &&
          e.resource === 'energy' &&
          typeof e.after === 'number' &&
          typeof e.before === 'number' &&
          e.after > e.before &&
          n.turn === b.turn
        )
          m.refund += e.after - e.before
      }
      if (trace)
        appendFileSync(
          file,
          JSON.stringify([
            s.seed,
            s.ruleset,
            starter,
            s.floor,
            b.turn,
            command,
            step.events.filter(
              (e) => e.type === 'CARD_PLAYED' || e.type === 'RESOURCE_CHANGED' || e.type === 'ADVANCED',
            ),
          ]) + '\n',
        )
      if (n.turn !== b.turn || n.phase !== 'PLAYER') {
        m.turns++
        queue.length = 0
      }
      if (s.floor === 10 && n.phase === 'WON') {
        m.after = n.student.hp
        m.elite = Number(branch === 'elite')
      }
      s = step.state
    } else {
      const action: RunAction = path(s, branch === 'elite' ? 'elite' : 'easy')
      const shop = s.room?.kind === 'shop' && s.room.step === 'choose' && s.room.sold.length === 0
      if (action.kind === 'REWARD' || shop) {
        const slots = shop ? s.room?.tiers : s.offer?.tiers
        const offset = shop ? 8 : s.floor === 10 && branch === 'elite' ? 4 : 0
        for (const t of slots ?? []) {
          const i = ['일반', '고급', '희귀', '전설'].indexOf(t ?? '')
          if (i >= 0) m.offers[offset + i]++
        }
      }
      if (action.kind === 'REWARD') {
        if (!s.offer!.cards.length) throw Error('empty reward')
        if (s.offer?.trial09) m.trial++
        if (s.floor === 1) {
          if (!s.offer!.cards.includes(partner))
            throw Error('missing partner ' + starter + ' ' + partner + ' ' + JSON.stringify(s.offer))
          action.card = partner
        } else if (variant === 'skip') action.card = null
        else if (variant === 'rare') {
          const found = s.offer!.cards.find(
            (id) => !id.startsWith('VOUCHER-') && ['희귀', '전설'].includes(tier092(s, id)),
          )
          if (found) action.card = found
        }
      }
      if (
        (action.kind === 'UPGRADE' || (action.kind === 'SCHOOL' && action.action === 'UPGRADE')) &&
        variant === 'upgrade'
      ) {
        const c = s.deck.find((c) => c.id === starter && canUpgrade(s, c.uid))
        if (c) action.uid = c.uid
      }
      if (
        action.kind === 'SCHOOL' &&
        action.action === 'BUY' &&
        s.room &&
        action.id &&
        s.won < itemPrice(s, s.room, action.id)
      )
        s = act(s, { kind: 'SCHOOL', visitId: s.visitId, action: 'LEAVE' })
      else s = act(s, action)
    }
  }
  m.win = Number(s.phase === 'EXAM_GIFT')
  return s
}
function simulate() {
  let index = 0
  for (const [i, { starter, pair }] of pairs.entries()) {
    const k = starter.slice(0, 2) as Subject07
    if (process.env.ONLY094 && !process.env.ONLY094.split(',').includes(k)) continue
    const p = profile(k),
      eligible = snapshot094(p.study.owned).subjects
    for (let seed = 1, n = 0; n < limit; seed++) {
      if (!candidates08(seed, 1, eligible).includes(k)) continue
      n++
      if ((i * limit + n - 1) % lanes !== lane) continue
      const out = join(folder, starter + '-' + seed + '.json')
      if (existsSync(out)) continue
      const trace = n === 1
      const m = fresh()
      const before = climb(enroll(start094(seed, 'paired', p), k, starter), m, starter, pair, 'pre', trace)
      const raw = exportRun(before)
      const rows = (['easy', 'elite'] as const).map((route) => {
        const counts = structuredClone(m)
        if (!counts.stalled) {
          const fork = trace ? replayRun(raw) : structuredClone(before)
          if (!is094(fork) || exportRun(fork) !== raw) throw Error('save mismatch')
          const end = climb(fork, counts, starter, pair, route, trace)
          if (trace && exportRun(replayRun(exportRun(end))) !== exportRun(end)) throw Error('replay mismatch')
        }
        return { starter, seed, route, ...counts }
      })
      writeFileSync(out, JSON.stringify(rows))
      index++
    }
    console.log(starter, index, Math.round(process.uptime()))
  }
}
type Row = Counts & { starter: string; seed: number; route: string }
function report() {
  const list: Row[] = readdirSync(folder)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(join(folder, f), 'utf8')))
  const sums = (rows: Row[], key: Exclude<keyof Counts, 'offers'>) => rows.reduce((a, r) => a + r[key], 0)
  const lines = [
    '# 첫 번째 벽 · ' + prefix,
    '',
    '교과 / 시작|경로|시작|10층 진입|진입 평균 HP|10층 승리|승리 평균 HP|물 튀기기 취소 유도|20층 진입|격파|제출|합격|실패 뒤 생존|중단',
    '---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:',
  ]
  for (const key of ['전체', ...new Set(pairs.map((c) => c.subject)), ...pairs.map((c) => c.starter)]) {
    for (const route of ['easy', 'elite']) {
      const rows = list.filter(
        (r) =>
          r.route === route &&
          (key === '전체' ||
            key === r.starter ||
            pairs.find((x) => x.starter === r.starter)?.subject === key),
      )
      if (!rows.length) continue
      const col = (k: Exclude<keyof Counts, 'offers'>) => sums(rows, k)
      const entry = rows.filter((r) => r.entry).length,
        won = rows.filter((r) => r.after).length
      lines.push(
        [
          key,
          route === 'easy' ? '일반' : '위험',
          rows.length,
          entry,
          (col('entry') / (entry || 1)).toFixed(1),
          won,
          (col('after') / (won || 1)).toFixed(1),
          col('canceled'),
          col('reached'),
          col('win'),
          col('submitted'),
          col('passed'),
          col('survived'),
          col('stalled'),
        ].join('|'),
      )
    }
  }
  lines.push(
    '',
    '쌍별 분기 이전 기록은 두 경로에 각각 포함했다. 승리와 진입은 판수, 제출·합격·실패 생존과 첫 타 무피해는 횟수다.',
    '',
    '실지불 ' +
      sums(list, 'paid') +
      ' · 실절약 ' +
      sums(list, 'saved') +
      ' · 턴 중 정신력 증가 ' +
      sums(list, 'refund') +
      ' · 한 턴 최장 사용 ' +
      Math.max(...list.map((r) => r.longest)) +
      '장 · 체험 ' +
      sums(list, 'trial') +
      '건',
    '',
    '실제 제안 수 (일반·고급·희귀·전설 순서, 교환권 제외)',
  )
  for (const [i, label] of ['일반전', '위험전', '상점'].entries())
    lines.push(
      '- ' +
        label +
        ' ' +
        [0, 1, 2, 3].map((j) => list.reduce((n, r) => n + r.offers[i * 4 + j], 0)).join(' / '),
    )
  const doc = 'docs/verification/v0.9.4'
  mkdirSync(doc, { recursive: true })
  writeFileSync(join(doc, prefix + '.md'), lines.join('\n') + '\n')
  writeFileSync(
    join(doc, prefix + '.json'),
    JSON.stringify(list.sort((a, b) => a.starter.localeCompare(b.starter) || a.seed - b.seed)) + '\n',
  )
  console.log(lines.slice(0, 30).join('\n'))
}
if (process.argv[2] === 'report') report()
else simulate()
