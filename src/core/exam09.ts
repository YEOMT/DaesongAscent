import { runRuleset09 } from '../content'
import papers from '../data093/exams093.json'
import papers094 from '../data094/teacher094.json'
import exams from '../data09/exams.json'
import type { CombatEvent, CombatState, Move, Subject07 } from './types'

type Fact09 =
  | 'draw'
  | 'absorbed'
  | 'counter'
  | 'mathBonus'
  | 'heatRaised'
  | 'overheated'
  | 'paidLife'
  | 'spentHeat'
  | 'poisonTurns'
  | 'maxSportsHit'
  | 'deviceProc'
  | 'craftedUsed'
  | 'paintApplied'
  | 'realBasics'
  | 'thirdBeatPlayed'
  | 'returnedEnergy'
  | 'storedUsed'
  | 'basicAfterHeal'
  | 'promiseTurns'
  | 'spentAfterKept'
  | 'trade'
  | 'socialBasic'
  | 'basicSinceTrade'

export function paper094(floor: number, teacher: Subject07) {
  const row = papers094.find((r) => r.floor === floor && r.teacher === teacher)
  if (!row) throw new RangeError('시험지가 없습니다.')
  return row
}

export interface Exam09 {
  floor094?: number
  cycleMask?: number
  twoKindsInTurn?: boolean
  revised093?: boolean
  science092?: boolean
  society092?: boolean
  code: Subject07
  teacher: string
  facts: Partial<Record<Fact09, number>>
  backupSpent: boolean
  threeBasics: boolean
  basicMask: number
  healed: boolean
  lastPromise?: number
  lastPoison?: number
  resolvedThrough: number
  pending?: {
    teacher: string
    graded: number
    due: number
    ok: boolean
    hits: number[]
    reserve: number
    granted: boolean
  }
  // Only used on presentation snapshots, never to drive resolution.
  shownHits?: number
}

export function initExam09(s: CombatState) {
  if (
    (s.ruleset !== runRuleset09 &&
      s.ruleset !== 'run-0.9.1' &&
      s.ruleset !== 'run-0.9.2' &&
      s.ruleset !== 'run-0.9.3' &&
      s.ruleset !== 'run-0.9.4') ||
    s.config.encounter !== 'EXAM' ||
    !s.runConfig ||
    (s.runConfig.period !== 20 && (s.ruleset !== 'run-0.9.4' || ![40, 60].includes(s.runConfig.period ?? 0)))
  )
    return
  const e = s.enemies[0]
  if (!e.subject || e.subject !== s.runConfig.subject || s.enemies.length !== 1)
    throw new RangeError('첫 수강과 시험 교사가 다릅니다.')
  const current = s.ruleset === 'run-0.9.4'
  s.exam09 = {
    ...(current ? { floor094: s.runConfig.period!, cycleMask: 0, twoKindsInTurn: false } : {}),
    ...((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && papers.some((p) => p.code === e.subject)
      ? { revised093: true }
      : {}),
    ...((s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
    e.subject === 'SO'
      ? { society092: true }
      : {}),
    ...((s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
    e.subject === 'SC'
      ? { science092: true }
      : {}),
    code: e.subject,
    teacher: e.instanceId,
    facts: {},
    backupSpent: false,
    threeBasics: false,
    basicMask: 0,
    healed: false,
    resolvedThrough: 0,
  }
  e.hp = e.maxHp = current ? paper094(s.runConfig.period!, e.subject).hp : 160
  if (current) delete e.application
  e.intent = examMove09(s.turn)
  delete e.note
  delete e.beaker
  delete e.stamps
}

export const examMove09 = (turn: number): Move =>
  turn % 4 === 0 ? 'grade' : turn % 4 === 3 ? 'submit' : 'question'

// Called only on actual changes. A preview runs on the resolution's private copy.
export function fact09(s: CombatState, key: Fact09, amount = 1) {
  const q = s.exam09
  if (!q || s.turn % 4 === 0 || amount <= 0) return
  if (key === 'promiseTurns') {
    if (q.lastPromise === s.turn) return
    q.lastPromise = s.turn
  }
  if (key === 'poisonTurns') {
    if (q.lastPoison === s.turn) return
    q.lastPoison = s.turn
  }
  if (key === 'spentAfterKept' && !q.facts.promiseTurns) return
  const before = q.facts[key] ?? 0
  q.facts[key] = key === 'maxSportsHit' || key === 'overheated' ? Math.max(before, amount) : before + amount
}

// Actions that do not emit a physical CARD_PLAYED (replays, copies, triggered
// effects) cannot stand in for a basic. A social discount applies before play.
export function collectExam09(s: CombatState, events: CombatEvent[], ending = false) {
  const q = s.exam09
  if (!q || s.turn % 4 === 0) return
  for (const event of events) {
    if (event.type === 'DRAW') fact09(s, 'draw')
    if (event.type === 'CARD_PLAYED' && /^BA0[123]$/.test(event.cardId)) {
      if (!s.runConfig?.deck.some((c) => c.uid === event.uid && c.id === event.cardId && !c.temporary))
        continue
      q.basicMask |= 1 << (Number(event.cardId.slice(-1)) - 1)
      if (q.floor094) {
        q.cycleMask = (q.cycleMask ?? 0) | q.basicMask
        q.twoKindsInTurn ||= (q.basicMask & (q.basicMask - 1)) !== 0
        q.threeBasics = q.cycleMask === 7 && q.twoKindsInTurn
      } else if (q.basicMask === 7) q.threeBasics = true
      fact09(s, 'realBasics')
      if (q.society092 && event.social092?.length) fact09(s, 'socialBasic')
      if (q.healed) fact09(s, 'basicAfterHeal')
      if (q.facts.trade) fact09(s, 'basicSinceTrade')
    }
    if (event.type === 'RESOURCE_CHANGED' && event.target === 'student') {
      const paid = Number(event.before) - Number(event.after)
      if (event.resource === 'hp' && paid < 0) q.healed = true
      if (!ending && event.resource === 'hp' && event.relicId !== 'B18') fact09(s, 'paidLife', paid)
      if (!ending && !q.science092 && event.resource === 'heat') fact09(s, 'spentHeat', paid)
    }
    if (ending && event.type === 'DAMAGE') {
      if (event.target === 'student' && event.source === q.teacher) fact09(s, 'absorbed', event.blocked)
      if (
        event.target === q.teacher &&
        event.cause === 'poison' &&
        ((s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') || event.decline093 === 'natural') &&
        event.damage > 0
      )
        fact09(s, 'poisonTurns')
    }
  }
}

export function passed09(q: Exam09) {
  const v = (k: Fact09) => q.facts[k] ?? 0
  switch (q.code) {
    case 'KO':
      return v('draw') >= 2
    case 'EN':
      return v('absorbed') >= 14 || v('counter') >= 1
    case 'MA':
      return v('mathBonus') >= 1
    case 'SC':
      if (q.science092) return (v('heatRaised') > 0 && v('spentHeat') > 0) || v('overheated') >= 3
      return v('paidLife') >= 4 || (v('paidLife') >= 2 && v('spentHeat') >= 1)
    case 'HI':
      return v('poisonTurns') >= 2
    case 'PE':
      return v('maxSportsHit') >= 12
    case 'TE':
      return v('deviceProc') >= 1 || v('craftedUsed') >= 1
    case 'AR':
      return v('paintApplied') >= 1 && v('realBasics') >= 2
    case 'MU':
      return v('thirdBeatPlayed') >= 2
    case 'HO':
      return v('returnedEnergy') >= 1 || v('storedUsed') >= 1 || v('basicAfterHeal') >= 1
    case 'ET':
      return v('promiseTurns') >= 2 || v('spentAfterKept') >= 1
    case 'SO':
      return q.society092 ? v('realBasics') >= 2 && v('socialBasic') >= 1 : v('basicSinceTrade') >= 2
  }
}

const gradeHits = (ok: boolean) => (ok ? [6] : [20, 20, 20])

// Score once, after lethal checks for poison, devices, promises and delayed hits.
export function finishExam09(s: CombatState, events: CombatEvent[]) {
  const q = s.exam09!
  if (!s.student.hp || !s.enemies[0].hp) return
  collectExam09(s, events, true)
  if (s.turn % 4 !== 3 || q.pending || s.turn <= q.resolvedThrough) return
  const answer = passed09(q)
  const alternate = !answer && s.turn >= 7 && !q.backupSpent && q.threeBasics
  q.backupSpent ||= alternate
  const ok = answer || alternate
  q.pending = {
    teacher: q.teacher,
    graded: s.turn,
    due: s.turn + 1,
    ok,
    hits: gradeHits(ok),
    reserve: ok ? 0 : 4 * Math.min(2, s.student.energy),
    granted: false,
  }
}

// Claim at hand-off, before the next student action. Both the saved bonus and
// the upcoming attack therefore survive a reload without granting a second time.
export function grantExam09(s: CombatState) {
  const p = s.exam09?.pending
  if (!p || p.graded !== s.turn || p.granted) return
  p.granted = true
  return p
}

export function beginExam09(s: CombatState) {
  const q = s.exam09
  if (!q) return
  q.basicMask = 0
  q.healed = false
  if (s.turn % 4 === 1) {
    q.facts = {}
    if (q.floor094) {
      q.cycleMask = 0
      q.twoKindsInTurn = false
    }
    q.threeBasics = false
    delete q.lastPoison
    delete q.lastPromise
  }
}

export function examHits09(q: Exam09, turn: number) {
  const phase = turn % 4
  if (phase === 3) return []
  if (phase === 0) {
    const p = q.pending
    if (!p || turn <= q.resolvedThrough || p.teacher !== q.teacher || p.due !== turn || p.graded !== turn - 1)
      return []
    const hits = gradeHits(p.ok)
    if (p.hits.length !== hits.length || hits.some((n, i) => n !== p.hits[i]))
      throw new RangeError('시험 예약 공격 오류')
    return hits
  }
  const paper = q.floor094
    ? paper094(q.floor094, q.code)
    : q.revised093
      ? papers.find((p) => p.code === q.code)!
      : exams[q.code]
  const hits = phase === 1 ? paper.t1 : paper.t2
  return hits.with(0, hits[0] + Math.min(6, Math.floor((turn - 1) / 4) * 2))
}

export function consumeExam09(s: CombatState) {
  const q = s.exam09
  if (!q?.pending || q.pending.due > s.turn) return
  q.resolvedThrough = Math.max(q.resolvedThrough, q.pending.due)
  delete q.pending
}
