import { runRuleset08 } from '../content/course'
import config from '../data06/encounters06.json'
import { pairId07 } from '../content/catalog07'
import { scripted07 } from './exam07'
import {
  subjects07,
  type Subject07,
  type CombatState,
  type Enemy,
  type Exam06,
  type FestivalState,
  type Move,
  type CombatEvent,
} from './types'

export function startExam06(teachers: Subject07[], seed: number): Exam06 {
  const key = pairId07(teachers[0], teachers[1])
  let hash = 2166136261
  for (const c of 'exam06/' + seed + '/' + key) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619)
  const order = key.split('_') as Subject07[]
  if ((hash >>> 16) & 1) order.reverse()
  return { phase: 'first', order, crossed: [] }
}
export function initFestival06(s: CombatState) {
  const { period, enrolled, seed, effects } = s.runConfig!
  // Graduation prompts belong only to DawnState. The two festival
  // teachers leave after floor 80, even if their subjects remain enrolled.
  const teachers =
    (period ?? 0) > 80
      ? []
      : enrolled!
          .slice((period ?? 0) > 60 ? -2 : -1)
          .sort((a, b) => subjects07.indexOf(a) - subjects07.indexOf(b))
  s.festival = {
    teachers,
    length: 0,
    paid: 0,
    saved: 0,
    preserve: 0,
    discounts: [],
    tickets: [],
    practice: [],
    roles: [],
    gained: s.student.block,
    contacts: 0,
    lost: 0,
    ...(period === 80 ? { exam: startExam06(teachers, seed) } : {}),
    ...(effects?.exchange ? { exchange: true } : {}),
  }
}
// Freeze the target after opening effects, before the first student command.
export function setTarget094(s: CombatState) {
  const f = s.festival
  if (s.ruleset !== 'run-0.9.4' || !f?.exam) return
  if (question06(f.exam) === 'MA') f.mathTarget094 = Math.min(4, s.student.energy)
  else delete f.mathTarget094
}
export function question06(exam: Exam06) {
  if (exam.phase === 'first' || exam.phase === 'solo') return exam.order[0]
  if (exam.phase === 'second') return exam.order[1]
}
export function teacherMove06(exam: Exam06, teacher: Subject07): Move | null {
  if (exam.phase === 'joint' || exam.phase === 'grade') return exam.phase
  if (question06(exam) === teacher) return exam.phase === 'solo' ? 'solo' : 'question'
  return null
}
// Compact ordered evidence: afterGuard flips on a direct contact only when a
// real gain has already occurred. Roles never count a hit or automatic effect.
export function solve06(id: Subject07, f: FestivalState, energy: number, incoming: boolean[]) {
  energy = f.remaining ?? energy
  switch (id) {
    case 'HI':
      return f.roles.length >= 2 && f.roles[0] === f.roles.at(-1)
    case 'HO':
      return energy >= 1 && new Set(f.ids).size >= 2
    case 'ET':
      return f.roles.length === 1 || f.roles.length === 2
    case 'SO':
      return !!f.blocks?.some((x) => f.damages?.some((y) => x !== y))
    case 'MA':
      return f.paid === (f.mathTarget094 ?? 4) && f.mathTarget094 !== 0
    case 'AR':
      return f.roles.includes('BLOCK') && f.roles.includes('ATTACK')
    case 'KO':
      return f.roles.length >= 2 && f.roles[0] !== f.roles[1]
    case 'MU':
      return f.roles.length >= 3 || (f.roles.length === 1 && energy >= 2)
    case 'EN':
      return !!f.afterGuard
    case 'SC':
      return f.contacts >= 2 || !!f.healthPaid
    case 'TE':
      return f.gained >= 8
    case 'PE':
      return f.lost >= 15 || (incoming.length > 0 && incoming.every(Boolean))
  }
}
export function advanceExam06(exam: Exam06, solved: boolean, alive: Subject07[]): Exam06 {
  if (!alive.length) return { phase: 'done', crossed: [], order: [] }
  if (alive.length === 1)
    return exam.phase === 'solo'
      ? { phase: 'grade', crossed: [], order: [...alive], solved }
      : { phase: 'solo', crossed: [], order: [...alive] }
  if (exam.phase === 'joint') return { phase: 'first', crossed: [], order: [...exam.order].reverse() }
  const first = exam.phase === 'first'
  const crossed = solved ? [...exam.crossed, exam.order[first ? 1 : 0]] : exam.crossed
  return { ...exam, phase: first ? 'second' : 'joint', crossed }
}

export function actorOrder06(s: CombatState) {
  if (s.config.encounter === 'MIC94') return [...s.enemies].reverse()
  const exam = s.festival?.exam
  return exam?.phase === 'joint' ? exam.order.map((t) => s.enemies.find((e) => e.subject === t)!) : s.enemies
}
export function scripted06(s: CombatState) {
  const id = s.config.encounter
  return (
    scripted07(s) || !!s.festival?.exam || id === 'FEST_INTRO' || id === 'FEST_ECHO' || id === 'FEST_SWEEP'
  )
}

export function attack06(s: CombatState, e: Enemy, move: Move | null, turn: number): number[] | undefined {
  const f = s.festival!
  const id = s.config.encounter
  if (!e.hp || !move) return []
  if (f.exam) {
    const exam = f.exam,
      d = config.dual

    if (move === 'joint') return [exam.crossed.includes(e.subject!) ? d.jointAfterCross : d.jointBase]
    if (move === 'grade') return [exam.solved ? d.soloPass : d.soloFail]
    return [move === 'solo' ? d.soloAsk : d.asks[exam.phase === 'first' ? 0 : 1]]
  }
  if (id === 'EXAM' && (e.subject === 'MA' || e.subject === 'AR')) {
    const stage = config.single.floor.indexOf(s.runConfig!.period!)
    const data = config.single[e.subject]
    if (move === 'prepare') return [data.introHit[stage]]
    if (move === 'measure') return ['chalkHit' in data ? data.chalkHit[stage] : data.paintHit[stage]]
    if (move === 'submit')
      return [
        f.answered
          ? data.passHit[stage]
          : s.ruleset === runRuleset08 && stage === 0 && e.subject === 'MA'
            ? 22
            : data.failHit[stage],
      ]
  }
  if (id === 'FEST_INTRO') return [config.intro.turns[(turn - 1) % 3]]
  if (id !== 'FEST_ECHO' && id !== 'FEST_SWEEP') return
  const [echo, sweep] = config.elites
  if (f.soloSince) {
    const solo =
      id === 'FEST_ECHO' ? echo.solo[e.id as 'sign' | 'speaker']! : sweep.solo[e.id as 'broom' | 'tornBook']!
    return (turn - f.soloSince) % 2 ? solo.slice(1) : solo.slice(0, 1)
  }
  if (id === 'FEST_ECHO') {
    const part = (turn - 1) % 3
    const row = part === 0 ? echo.prep! : part === 1 ? echo.echo! : echo.rest!
    if (e.id === 'sign') return row[0] ? [row[0]] : []
    return row.slice(1, e.echo && s.enemies[0].hp ? 3 : 2)
  }
  if (e.id === 'broom') return turn % 2 ? [] : [sweep.broomHit!]
  return turn % 2 ? [sweep.bookFirst!] : Array<number>(1 + (e.sheets ?? 0)).fill(sweep.sheetHit!)
}

export function crossPractice06(
  s: CombatState,
  events: CombatEvent[],
  incoming: boolean[] = [],
  end = false,
) {
  if (s.config.encounter !== 'FEST_INTRO') return
  const f = s.festival!
  for (const id of f.teachers) {
    const other = f.teachers.find((t) => t !== id)!
    if (
      f.practice.includes(other) ||
      (!end && (['HO', 'HI', 'ET'].includes(id) || id === 'MA' || (id === 'MU' && f.roles.length < 3)))
    )
      continue
    if (!solve06(id, f, s.student.energy, incoming)) continue
    f.practice.push(other)
    events.push({
      type: 'ADVANCED',
      effect: 'CROSS',
      source: 'student',
      target: 'student',
      amount: subjects07.indexOf(other),
    })
  }
}
export function finishExam06(s: CombatState, events: CombatEvent[]) {
  const f = s.festival!
  const question = f.exam && question06(f.exam)
  const from = question ? s.enemies.find((e) => e.subject === question)?.instanceId : s.enemies[0].instanceId
  const incoming = events.flatMap((e) =>
    e.type === 'DAMAGE' && e.source === from && e.target === 'student' && e.raw > e.disrupted
      ? [e.damage === 0 && !e.reduced]
      : [],
  )
  crossPractice06(s, events, incoming, true)
  if (f.exam) {
    if (
      question === 'MA' &&
      f.mathTarget094 === 0 &&
      s.enemies.filter((e) => e.hp).length === f.exam.order.length
    )
      return
    const solved = !!question && solve06(question, f, s.student.energy, incoming)
    const next = advanceExam06(
      f.exam,
      solved,
      s.enemies.filter((e) => e.hp).map((e) => e.subject!),
    )
    for (const teacher of next.crossed)
      if (!f.exam.crossed.includes(teacher)) {
        const target = s.enemies.find((e) => e.subject === teacher)!
        events.push({
          type: 'ADVANCED',
          effect: 'CROSS',
          source: from!,
          target: target.instanceId,
          amount: subjects07.indexOf(teacher),
        })
      }
    if (next.phase === 'joint' && next.crossed.length === 2) {
      if (s.ruleset === 'run-0.9.4') s.advanced!.bonusDraw = (s.advanced!.bonusDraw ?? 0) + 1
      else s.advanced!.nextEnergy = (s.advanced!.nextEnergy ?? 0) + config.dual.bothEnergy
    }
    f.exam = next
  } else if (s.config.encounter === 'EXAM') {
    const e = s.enemies[0]
    if (e.intent === 'measure' && s.dawn && e.subject === 'HO')
      s.dawn.stock = 2 - Number((f.remaining ?? s.student.energy) >= 1) - Number(new Set(f.ids).size >= 2)
    if (e.intent === 'measure') f.answered = solve06(e.subject!, f, s.student.energy, [])
    if (e.intent === 'submit') delete f.answered
  }
}
export function resetFestival06(f: FestivalState) {
  f.color = f.nextColor
  if (!f.color) delete f.color
  delete f.nextColor
  delete f.end
  delete f.previous
  delete f.healthPaid
  delete f.afterGuard
  delete f.exchange
  f.length = f.saved = f.paid = f.preserve = f.gained = f.contacts = f.lost = 0
  f.tickets = []
  f.discounts = []
  if (f.ids) {
    f.ids = []
    f.blocks = []
    f.damages = []
    delete f.remaining
  }
  f.roles = []
}
