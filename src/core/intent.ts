import { wallAction094 } from './wall094'
import { milkLabels071, eventRelics071 } from '../content/catalog071'
import { intent07 } from './exam07'
import { examHits09, examMove09 } from './exam09'
import { actorOrder06, attack06, scripted06 } from './exam06'
import { isVisitorMove, moveNames, shell, visitorRules } from '../content/visitors'
import { regularMoves } from '../content/regular'
import { visitorPlan, type IntentCounts } from './visitors'
import { base, disruption, enemyData, isCourseRuleset, runRuleset08 } from '../content'
import { standHP, standHit } from '../content/advanced'
import type { CombatState, Enemy, Move } from './types'

export const isRush = (move: Move | null) => move === 'rush' || move === 'weakRush'
export const pressure = (turn: number) => (turn >= 10 ? 10 : turn >= 7 ? 6 : 0)
export function loopOf(s: CombatState, e: Enemy) {
  return enemyData(e.id, s.ruleset, s.config.encounter).loop
}

export const labels: Record<Move, string> = {
  ...moveNames,
  wall094: '공격',
  ...milkLabels071,
  ...regularMoves,
  prepare: '준비',
  measure: '기록',
  submit: '제출',
  question: '출제',
  solo: '단독 출제',
  joint: '공동 채점',
  festival: '축제',
  dawn: '졸업',
  read: '강제 독해',
  close: '표지 덮기',
  flip: '페이지 넘기기',
  charge: '가속',
  rush: '돌진',
  weakRush: '약한 돌진',
  follow: '뒤꿈치 찍기',
  fall: '넘어짐',
  noise: '잡음 발사',
  echo: '돌진 복제',
  burst: '이중 울림',
  loud: '과출력 폭음',
  example: '예문',
  return: '고쳐쓰기',
  writing: '영작',
  preheat: '예열',
  switch: '종류 바꾸기',
  explosion: '폭발',
  assemble: '조립',
  weld: '용접',
  drop: '낙하',
  jump: '도움닫기',
  spike: '스파이크',
  land: '착지',
  dictation: '받아 적기',
  edit: '첨삭',
  recital: '공개 낭독',
  intro: '전주',
  lead: '예비 박',
  ensemble: '합주',
}
export function actionName(ruleset: string, move: Move) {
  return move === 'weakRush' && isCourseRuleset(ruleset) ? '흔들린 돌진' : labels[move]
}

const data = (s: CombatState, e: Enemy) => enemyData(e.id, s.ruleset, s.config.encounter)
const weak = (e: Enemy) => !!e.weak || (e.chargeLoss ?? 0) >= (e.threshold ?? Infinity)
// Students can see both automatic effects before committing to end turn.
// During resolution the corresponding damage has already been applied.
function cancelledBeforeAction(s: CombatState, e: Enemy) {
  if (s.phase === 'ENEMY' || !e.hp || e.id === 'stand') return
  const poison = e.poison ?? 0
  if (poison >= e.hp) return 'poison' as const
  const health = e.block + e.hp - poison,
    machine = s.advanced?.machine?.amount ?? 0
  if (machine >= health) return 'machine' as const
  if (machine + (e.burn?.amount ?? 0) >= health) return 'burn' as const
}
function linkedRush(s: CombatState, e: Enemy) {
  return s.enemies.find(
    (x) =>
      x.hp > 0 &&
      !cancelledBeforeAction(s, x) &&
      isRush(x.intent) &&
      (!e.linked || x.instanceId === e.linked),
  )
}
function rushPower(s: CombatState, e: Enemy) {
  const hit = data(s, e).moves[e.intent === 'weakRush' ? 'weakRush' : 'rush']
  return Math.max(0, (Array.isArray(hit) ? hit[0] : 0) - (e.disrupted ? disruption : 0))
}
function copy(s: CombatState, power: number) {
  return Math.min(isCourseRuleset(s.ruleset) ? 10 : Infinity, Math.floor(power / 2))
}
const pressured = (power: number, turn: number) => (power > 0 ? Math.min(32, power + pressure(turn)) : 0)
const writing = (note: number, success: boolean) => 24 + (success ? -note : note)
const explosion = (beaker: number) => 14 + beaker * 8
const drop = (durability: number) => 14 + durability

// Resolves public coefficients only. No RNG, hidden cards or player defences.
function current(s: CombatState, e: Enemy, move: Move | null, turn: number, counts?: IntentCounts) {
  const b = isCourseRuleset(s.ruleset)
  const value = move ? data(s, e).moves[move] : undefined
  let base = Array.isArray(value) ? value : []
  const visitor = isVisitorMove(move) ? visitorPlan(s, e, move, base, counts) : undefined
  if (visitor) base = visitor.base
  if (s.festival && !s.exam09) base = attack06(s, e, move, turn) ?? base
  let block = visitor?.block ?? (value && typeof value === 'object' && 'block' in value ? value.block : 0)
  let reason: 'defeated' | 'stopped' | 'landed' | 'fallen' | 'burn' | 'machine' | 'edited' | undefined
  if (s.exam09) {
    base = e.hp && move && e.instanceId === s.exam09.teacher ? examHits09(s.exam09, turn) : []
    block = 0
  } else if (s.dawn && e.hp && move) {
    const dawn = intent07(s, e, move, turn)
    if (dawn) {
      base = dawn.hits
      block = dawn.block
    }
  }
  if (move === 'wall094' && e.hp) {
    const a = wallAction094(s, e)!
    base = a.hits
    block = a.block ?? 0
  }
  const d = s.dawn
  const rebound =
    e.id === 'lastBell' &&
    turn % 3 === 0 &&
    d &&
    (d.cancel ||
      (!d.charged &&
        d.slots === 2 &&
        s.phase !== 'ENEMY' &&
        d.loss +
          (e.poison ?? 0) +
          Math.max(0, (s.advanced?.machine?.amount ?? 0) + (e.burn?.amount ?? 0) - e.block) >=
          35))
  if ((e.stunned || rebound) && turn === s.turn)
    return { base: [], hits: [], block: 0, cancelled: true, reason: 'stopped' as const, next: 0 }
  if (visitor?.cancelled) reason = 'fallen'
  if (move === 'edit') {
    if (e.edited) reason = 'edited'
    else block = e.application ? 12 : 8
  }
  const floor = s.runConfig?.period
  if (move === 'recital')
    base = [
      floor === 60
        ? e.edited
          ? 12
          : 26
        : floor === 40
          ? e.edited
            ? 10
            : 20
          : e.edited
            ? 8
            : s.ruleset === runRuleset08 && floor === 20
              ? 22
              : 16,
    ]
  if (move === 'lead' && e.application) base = [5, 5]
  if (move === 'ensemble')
    base = Array<number>(!e.thirdKind ? 3 : e.thirdKind === 'BLOCK' ? 2 : 4).fill(
      floor === 60 ? 6 : floor === 40 ? 5 : 4,
    )
  if (move === 'writing') base = [b ? writing(e.note ?? 0, !!e.revision) : base[0] + (e.note ?? 0)]
  if (move === 'explosion') base = [explosion(e.beaker ?? 0)]
  if (move === 'drop') base = [drop(e.durability ?? 0)]
  if (move === 'spike' && e.application) base = [9, 9]
  if (move === 'land') {
    if (!e.landing) reason = 'landed'
    base = e.landing ? [e.landing] : []
  }
  if (b && move === 'fall') reason = 'fallen'
  if (move === 'echo') {
    const rush = linkedRush(s, e)
    if (!rush) reason = 'defeated'
    else if (rush.fallen) reason = 'stopped'
    base = [rush ? copy(s, rushPower(s, rush)) : 0]
  }
  if (b && !s.exam09 && (s.config.encounter === 'EXAM' || s.config.encounter === 'MILK071') && base.length) {
    const first = base.findIndex((n) => n > 0)
    if (first >= 0) base = base.with(first, pressured(base[first], turn))
  }
  const killed = turn === s.turn ? cancelledBeforeAction(s, e) : undefined
  if (killed) return { base: [], hits: [], block: 0, cancelled: true, reason: killed, next: 0 }
  const hits = reason ? [] : base.map((n, i) => Math.max(0, n - (i === 0 && e.disrupted ? disruption : 0)))
  const reduction = s.dawn?.reductions[e.instanceId]
  if (reduction && turn === s.turn) {
    const i = hits.findIndex((x) => x > 0)
    if (i !== -1) hits[i] = Math.max(0, hits[i] - reduction)
  }
  return { base, hits, block, cancelled: !!reason, reason, next: visitor?.next ?? 0 }
}

export function nextMove(s: CombatState, e: Enemy): Move {
  if (s.exam09) return examMove09(s.turn + 1)
  const loop = loopOf(s, e)
  const key = loop[(e.index + 1) % loop.length]
  if (key === 'listen') return s.enemies.some((x) => x.hp > 0 && isRush(x.intent)) ? 'echo' : 'noise'
  if (key === 'rush' && (isCourseRuleset(s.ruleset) ? weak(e) : e.disrupted)) return 'weakRush'
  if (key === 'follow' && e.fallen) return 'fall'
  return key
}

export interface IntentCandidate {
  move: Move
  hits: number[]
  block: number
}
function candidates(s: CombatState, e: Enemy): IntentCandidate[] {
  if (e.sleeping && e.hp) return [{ move: 'fizz', hits: current(s, e, 'fizz', s.turn + 1).hits, block: 0 }]
  if (!e.intent || e.intent === 'wall094' || scripted06(s)) return []
  const b = isCourseRuleset(s.ruleset)
  const move = e.intent
  const next = nextMove(s, e)
  function option(move: Move, power?: number): IntentCandidate {
    if (power !== undefined) return { move, hits: power ? [power] : [], block: 0 }
    const { hits, block } = current(s, { ...e, disrupted: false }, move, s.turn + 1)
    return { move, hits, block }
  }
  function exam(move: Move, values: number[]) {
    return [...new Set(values.map((n) => pressured(n, s.turn + 1)))].map((n) => option(move, n))
  }
  // Visitors roll their per-turn counters after the enemy phase. Only the
  // taxi's fare carries over. Unknown draws/blocks are possible branches,
  // never inferred from the hidden piles.
  if (isVisitorMove(next)) {
    const student = { ...s.student, energy: base.energy, plays: 0 }
    const fresh = { ...e, disrupted: false, fallen: false, tally: 0 }
    function branch(overrides: Partial<Enemy> = {}, handCount?: number): IntentCandidate {
      const { hits, block } = current({ ...s, student }, { ...fresh, ...overrides }, next, s.turn + 1, {
        handCount,
        playedCount: 0,
      })
      return { move: next, hits, block }
    }
    switch (next) {
      case 'crust':
        return [branch({ block: shell }), branch({ block: 0 })]
      case 'slide':
        return [branch(), branch({ fallen: true })]
      case 'bookmark':
        return [branch({ marked: '?' }), branch({ marked: undefined })]
      case 'sweep':
        return Array.from({ length: 5 }, (_, count) => branch({}, count))
      default:
        return [branch()]
    }
  }
  if (move === 'charge' && next === 'rush') return [option('rush'), option('weakRush')]
  if (isRush(move)) return e.fallen ? [option('fall')] : [option('follow'), option('fall')]
  // The live rush is still visible while inspecting the current pair. The
  // scooter will already have advanced to follow/fall when the speaker acts.
  if (move === 'echo') return [option('noise')]
  if (move === 'noise' && s.config.encounter === 'BROADCAST') {
    const source = s.enemies.find((x) => x.hp > 0 && !cancelledBeforeAction(s, x) && x.intent === 'charge')
    if (source) {
      const value = data(s, source).moves[nextMove(s, source)]
      const power = Array.isArray(value) ? value[0] : 0
      const outcomes = [option('echo', copy(s, power))]
      if (nextMove(s, source) === 'rush') {
        const reduced = data(s, source).moves.weakRush
        if (Array.isArray(reduced)) outcomes.push(option('echo', copy(s, reduced[0])))
      }
      return outcomes
    }
    return [option('noise')]
  }
  if (move === 'return') {
    const r = e.note ?? 0
    if (!b) {
      const n = current(s, e, 'writing', s.turn + 1).base[0]
      return r ? [option('writing', n - r), option('writing', n)] : [option('writing', n)]
    }
    return exam(
      'writing',
      e.revision === undefined ? [writing(r, true), writing(r, false)] : [writing(r, e.revision)],
    )
  }
  if (move === 'switch')
    return exam(
      'explosion',
      e.lockedBeaker
        ? [explosion(e.beaker ?? 0)]
        : Array.from({ length: (e.beaker ?? 0) + 1 }, (_, i) => explosion(i)),
    )
  if (move === 'weld') {
    const stand = s.enemies.find((x) => x.id === 'stand')
    return exam(
      'drop',
      Array.from({ length: (stand?.hp ?? 0) + 1 }, (_, i) => drop(i)),
    )
  }
  if (move === 'spike') return exam('land', [0, 6, 18])
  return [option(next)]
}

// The engine asks only for the current action while resolving. Computing the
// next candidates is lazy to keep simulation searches inexpensive.
export function plan(s: CombatState, e: Enemy, counts?: IntentCounts) {
  const move = e.intent
  const action = current(s, e, move, s.turn, counts)
  const next =
    move === 'charge' && !action.cancelled ? current(s, e, nextMove(s, e), s.turn + 1).base[0] : action.next
  return {
    ...action,
    move,
    next,
    target: action.hits.length ? 'student' : e.instanceId,
    standDamage: standHit(s),
    standHP: standHP(s),
    progress:
      move === 'powder'
        ? Math.min(3, counts?.playedCount ?? s.played.length)
        : move === 'charge'
          ? e.chargeLoss
          : move === 'return'
            ? Math.min(e.application ? 1 : 2, s.student.plays ?? 0)
            : move === 'switch'
              ? 2 - (e.beaker ?? 0)
              : move === 'weld'
                ? standHP(s) - (s.enemies.find((x) => x.id === 'stand')?.hp ?? 0)
                : undefined,
    threshold:
      move === 'powder'
        ? 3
        : move === 'charge'
          ? e.threshold
          : move === 'return' || move === 'switch'
            ? move === 'return' && e.application
              ? 1
              : 2
            : move === 'weld'
              ? standHP(s)
              : undefined,
    linked: move === 'echo' ? (e.linked ?? linkedRush(s, e)?.instanceId) : undefined,
    get candidates() {
      if (s.festival) return []
      if (action.reason === 'poison' || action.reason === 'burn' || action.reason === 'machine') return []
      return candidates(s, e)
    },
  }
}

// Only public exam values. Do not resolve a turn, inspect piles or simulate HP.
export function examNumbers08(s: CombatState) {
  const next = (n: number) => pressured(n, s.turn + 1)
  const e = s.enemies[0]
  return {
    pass: next(8),
    fail: next(22),
    writingPass: next(writing(e?.note ?? 0, true)),
    writingFail: next(writing(e?.note ?? 0, false)),
    blast: next(explosion(e?.beaker ?? 0)),
    low: next(6),
    high: next(18),
  }
}

export function examHint08(s: CombatState): string {
  if (s.ruleset !== runRuleset08) return ''
  if (s.openingLoan && s.turn === 1)
    return (
      '수학 문항 · 이번 턴만 정신력 +' + s.openingLoan + ' 대여 · 실제 지불 ' + (s.festival?.paid ?? 0) + '/4'
    )
  if (s.runConfig?.period !== 20 || s.config.encounter !== 'EXAM') return ''
  const e = s.enemies[0]
  if (!e?.hp) return ''
  const numbers = examNumbers08(s)
  switch (e.intent) {
    case 'dictation':
      return '첫 카드의 역할을 기억합니다. 다음 턴 첫 카드는 다른 역할로 내세요.'
    case 'edit':
      return (
        (e.recordedKind
          ? '지난 첫 카드 ' +
            ({ ATTACK: '공격', BLOCK: '방어', SKILL: '기술' } as const)[e.recordedKind] +
            '와 다른 역할로 시작'
          : '지난 첫 카드 없음') +
        ' · 성공 낭독 ' +
        numbers.pass +
        ' · 실패 방어 8과 낭독 ' +
        numbers.fail
      )
    case 'return':
      return '두 번째 카드를 공격으로 · 성공 영작 ' + numbers.writingPass + ' · 실패 ' + numbers.writingFail
    case 'measure': {
      if (e.subject !== 'MA') return ''
      const n = s.festival!.paid
      return (
        '실제 지불 ' +
        n +
        '/4 · ' +
        (n > 4 ? n - 4 + ' 초과' : n === 4 ? '정확히 제출' : 4 - n + ' 더 지불') +
        ' · 다음 턴 성공 ' +
        numbers.pass +
        ' · 실패 ' +
        numbers.fail
      )
    }
    case 'switch':
      return '서로 다른 공격 두 종류로 비커 줄이기 · 남은 ' + (e.beaker ?? 0) + '칸 · 폭발 ' + numbers.blast
    case 'spike':
      return '이번 체력 손실 → 착지 피해 · 0 → 0 · 1~4 → ' + numbers.low + ' · 5 이상 → ' + numbers.high
    default:
      return ''
  }
}

// Public per-attacker reductions are independent of the student's remaining
// dodge and armour. The resolution consumes neither when showing this preview.
export function responsePower09(s: CombatState, e: Enemy, index: number, raw: number) {
  const t = s.lesson09?.turn
  if (!t) return raw
  const hit = t['half' + e.instanceId] ? Math.floor(raw / 2) : raw
  return Math.max(0, hit - (index === 1 ? (t['peace' + e.instanceId] ?? 0) : 0))
}

/** Only the action already visible on the current turn. No candidates, instructions
 * or hidden information leave this boundary. Defence contributes to emphasis,
 * never to the numbers displayed above the enemy. */
export function currentIntent(s: CombatState, e: Enemy) {
  const action = current(s, e, e.intent, s.turn)
  const { block, cancelled } = action
  const hits = s.lesson09 ? action.hits.map((n, i) => responsePower09(s, e, i + 1, n)) : action.hits
  let shield = s.student.block + (s.student.chair?.amount ?? 0),
    dodge = s.student.dodge + (s.played.length === 2 && s.advanced?.rest?.dodge ? 1 : 0)
  let hp = s.student.hp,
    reduction = s.advanced?.reduce ?? 0,
    watch =
      s.relics071 && s.runConfig?.relics?.includes('R54') && !s.relics071.used.includes('R54')
        ? eventRelics071.R54.value
        : 0
  let lethal = false
  for (const actor of actorOrder06(s)) {
    if (!actor.hp || !actor.intent) continue
    const before = hp
    for (let n of actor === e ? hits : current(s, actor, actor.intent, s.turn).hits) {
      if (!n) continue
      if (dodge) {
        dodge--
        continue
      }
      n = Math.max(0, n - reduction)
      reduction = 0
      const blocked = Math.min(n, shield)
      shield -= blocked
      const loss = n - blocked
      hp -= Math.max(0, loss - watch)
      if (loss > 0) watch = 0
    }
    if (actor === e) {
      lethal = before > 0 && hp <= 0
      break
    }
  }
  const combined =
    s.festival?.exam?.phase === 'joint' &&
    s.enemies.reduce(
      (sum, actor) =>
        sum + (!actor.hp ? 0 : current(s, actor, actor.intent, s.turn).hits.reduce((a, b) => a + b, 0)),
      0,
    ) >= 18
  return {
    hits,
    block,
    cancelled,
    heavy: !cancelled && hits.length > 0 && (combined || lethal || hits.reduce((a, b) => a + b, 0) >= 18),
  }
}
export function threatens(s: CombatState, e: Enemy) {
  return current(s, e, e.intent, s.turn).hits.some((n) => n > 0)
}

export function canDisrupt(s: CombatState, e: Enemy) {
  return (
    !isCourseRuleset(s.ruleset) &&
    !e.disrupted &&
    (e.intent === 'charge' || (current(s, e, e.intent, s.turn).hits[0] ?? 0) > 0)
  )
}
function formatHits(hits: number[], speech: boolean) {
  const groups: string[] = []
  for (let start = 0; start < hits.length; ) {
    let end = start + 1
    while (end < hits.length && hits[end] === hits[start]) end++
    const count = end - start
    const repeat = speech ? '씩 ' + count + '회' : '×' + count
    groups.push(String(hits[start]) + (count > 1 ? repeat : ''))
    start = end
  }
  return groups.join(speech ? ', 이어서 ' : '+')
}

export function amounts(hits: number[]) {
  return formatHits(hits, false)
}

export function spokenAmounts(hits: number[]) {
  return formatHits(hits, true)
}

function headline(s: CombatState, e: Enemy, { move, hits, block, cancelled, next }: ReturnType<typeof plan>) {
  if (s.festival) {
    const action = cancelled
      ? '취소'
      : hits.length > 1
        ? '연속 공격'
        : hits.length
          ? '공격'
          : block
            ? '방어'
            : '준비'
    const effect = hits.length ? amounts(hits) + ' 피해' : block ? String(block) : ''
    return { badge: action, action, effect, title: [action, effect].filter(Boolean).join(' · ') }
  }
  const action = move
    ? actionName(s.ruleset, move)
    : e.sleeping
      ? '분열'
      : e.id === 'stand'
        ? '지지대'
        : '전투 불능'
  let effect = hits.length ? amounts(hits) + ' 피해' : ''
  if (block) effect += (effect ? ' · ' : '') + '방어 ' + block
  if (cancelled || move === 'fall') effect = '취소'
  else if (move === 'charge') effect = '다음 돌진 ' + next + ' 피해'
  else if (move === 'meter') effect = labels.speed + ' ' + next + ' 피해'
  else if (move === 'echo') effect = '조건부 추가 ' + effect
  else if (move === 'return' && !isCourseRuleset(s.ruleset)) effect = '기록 ' + (e.note ?? 0)
  else if (!move && e.id === 'stand') effect = '내구 ' + e.hp
  else if (e.sleeping) effect = '이번 턴 대기'
  const badge =
    cancelled || move === 'fall'
      ? '취소'
      : hits.length
        ? block
          ? '공격·방어'
          : move === 'echo'
            ? '조건부 공격'
            : '공격'
        : block
          ? '방어'
          : e.id === 'stand'
            ? '표적'
            : e.sleeping
              ? '대기'
              : '준비'
  return { badge, action, effect, title: [action, effect].filter(Boolean).join(' · ') }
}
export function intentInfo(s: CombatState, e: Enemy) {
  const p = plan(s, e)
  const { action, effect, title, badge } = headline(s, e, p)
  return { action, effect, badge, label: title, hits: p.hits, block: p.block }
}

function describeIntent(s: CombatState, e: Enemy, p: ReturnType<typeof plan>, counts?: IntentCounts) {
  const { move, hits, reason, next: rush, candidates } = p
  const heading = headline(s, e, p)
  if (reason === 'burn' || reason === 'machine') {
    const text = reason === 'burn' ? '화상으로 행동 전에 쓰러진다.' : '자동 연필깎이로 행동 전에 쓰러진다.'
    return {
      ...heading,
      text,
      detail: '남은 방어를 먼저 깎는다.',
      next: '',
      conditional: false,
      danger: false,
    }
  }
  const b = isCourseRuleset(s.ruleset),
    note = e.note ?? 0
  if (isVisitorMove(move)) {
    const next = actionName(s.ruleset, candidates[0].move)
    const progress =
      move === 'cushion' || move === 'chalk'
        ? '이번 턴 ' + (counts?.playedCount ?? s.played.length) + '장 · '
        : ''
    return {
      ...heading,
      text: visitorRules[move],
      detail: progress + '다음 · ' + next,
      next,
      conditional: candidates.length > 1,
      danger: hits.reduce((total, n) => total + n, 0) >= 20 || rush >= 20,
    }
  }
  let next = candidates
    .map((x) =>
      x.block ? '방어 ' + x.block : x.hits.length ? amounts(x.hits) : x.move === 'charge' ? '가속' : '취소',
    )
    .join('/')
  let conditional = candidates.length > 1
  let text = ''
  let detail = ''
  const source = s.enemies.find((x) => x.id === 'scooter' && x.hp)
  const linked = s.enemies.some((x) => x.hp && x.intent === 'echo')
  function nextLine() {
    const first = candidates[0]
    return (
      '다음 · ' + actionName(s.ruleset, first.move) + ' (' + next + (first.hits.length ? ' 피해' : '') + ')'
    )
  }
  switch (move) {
    case 'sticky':
    case 'balloon':
      text = '쓰러지면 체력 5인 두 조각으로 분열한다.'
      detail = '마지막 한 타의 초과 피해를 왼쪽 조각부터 넘긴다. 조각은 다음 턴부터 공격한다.'
      break
    case 'fizz':
      text = nextLine()
      detail = '더는 분열하지 않는다.'
      break
    case 'toss':
    case 'grade':
      text = nextLine()
      break
    case 'redLine':
      text = e.marked ? '남기면 다음 턴 압수' : '이번에는 압수하지 않는다.'
      detail = '표시된 한 장을 쓰거나 버리면 해제한다. 보류해도 압수된다.'
      break
    case 'powder':
      text =
        e.dust === 'pending'
          ? '다음 턴 뽑기 −1 · 먼저 쓰러뜨리면 취소'
          : e.dust === 'cancelled'
            ? '뽑기 감소 취소'
            : s.enemies.some((x) => x.hp && x.intent === 'redLine' && x.marked)
              ? '빨간 줄 카드를 세 번째로 내면 뽑기 감소 취소'
              : '세 번째 카드 사용 시 다음 턴 뽑기 −1'
      detail = '가루 날리기를 시작하면 확정된다. 공격을 피하거나 반격해도 이미 생긴 먼지는 남는다.'
      break
    case 'read':
    case 'close':
    case 'flip':
    case 'loud':
    case 'burst':
      text = nextLine()
      break
    case 'drop':
    case 'explosion':
    case 'land':
    case 'writing':
      text = nextLine()
      if (move === 'drop') detail = '낙하 위력은 14 + 남은 내구 ' + (e.durability ?? 0) + '.'
      if (move === 'explosion') detail = '폭발 위력은 14 + 남은 칸 ' + (e.beaker ?? 0) + ' × 8.'
      if (move === 'land')
        detail = reason
          ? '스파이크에 체력을 잃지 않았다.'
          : '스파이크 손실 1~4는 약한 착지, 5 이상은 강한 착지.'
      if (move === 'writing') detail = '공격을 마치면 기록을 지운다.'
      if (move === 'drop') text = '지지대를 철거했다. ' + text
      if (move === 'explosion') text = '교사 비커는 내 열과 별개다. ' + text
      if (move === 'land') text = '직전 스파이크의 체력 손실로 정해졌다. ' + text
      if (move === 'writing')
        text =
          (b
            ? e.revision
              ? '기록 반환 성공 · −' + note + '. '
              : '기록 반환 실패 · +' + note + '. '
            : '남은 기록 +' + note + '. ') + text
      break
    case 'charge': {
      next = String(rush)
      const progress = e.chargeLoss ?? 0,
        threshold = e.threshold ?? 0
      text = b
        ? weak(e)
          ? '속도 저하 · 다음 돌진 ' + rush
          : `${progress}/${threshold} · ${threshold - progress} 더 깎으면 다음 돌진 ${rush} → ${candidates[1].hits[0]}`
        : e.disrupted
          ? '가속 약화 · 다음 돌진 ' + rush
          : '필통으로 가속을 약화하면 다음 돌진 ' + rush + ' → ' + candidates[1].hits[0]
      detail = b
        ? '이번 턴 킥보드가 잃은 체력만 센다. 적 단계의 자동 공격은 제외한다.'
        : '교란은 한 번만 적용한다.'
      break
    }
    case 'rush':
    case 'weakRush': {
      const echo = s.enemies.find((x) => x.hp && x.intent === 'echo')
      const clone = echo ? current(s, echo, echo.intent, s.turn).hits[0] : 0
      text = '전부 막거나 피하면 다음 뒤꿈치 찍기' + (clone ? '와 돌진 복제' : '') + ' 취소.'
      detail =
        '뒤꿈치 찍기 ' + candidates[0].hits[0] + ' 피해' + (clone ? ' · 돌진 복제 ' + clone + ' 피해' : '')
      break
    }
    case 'follow':
    case 'fall':
      text = (move === 'fall' ? '직전 돌진에 체력을 잃지 않았다. ' : '') + '다음은 가속.'
      detail = b ? '다음 가속부터 체력 손실을 새로 센다.' : '가속 중 필통을 쓰면 돌진이 약해진다.'
      break
    case 'noise':
      if (candidates[0].move === 'echo') {
        next = amounts(candidates[0].hits)
        text = '다음 · 돌진 복제 (조건부 ' + next + ' 피해)'
        detail = '돌진에 체력을 잃어야 복제한다.'
        conditional = true
      } else {
        text = nextLine()
        if (s.config.encounter === 'BROADCAST') detail = '돌진을 복제할 수 없으면 잡음을 발사한다.'
      }
      break
    case 'echo':
      text = reason
        ? (reason === 'defeated' ? '킥보드가 쓰러졌다.' : '돌진을 막거나 피했다.') + ' 이번에는 잡음도 없다.'
        : '돌진에 체력을 1이라도 잃으면 공격한다. 전부 막거나 피하면 취소.'
      text += ' ' + nextLine()
      conditional = !reason
      detail = b
        ? '돌진 위력의 절반을 내림해 최대 10. 실제 체력 손실과 별개다.'
        : '교란된 돌진 위력의 절반을 내린 뒤 스피커의 교란을 적용한다.'
      break
    case 'example':
      text =
        '방어로 막은 만큼' +
        (b ? ' 최대 8을' : '을') +
        ' 기록한다. 다음은 고쳐쓰기' +
        (b ? ' ' + next : '') +
        '.'
      if (!b) next = '기록'
      detail = '회피한 타격은 기록되지 않는다.'
      break
    case 'return':
      if (!b) {
        text = '첫 직접 공격으로 기록을 돌려준다. 다음 영작 ' + next + '.'
        detail = '영작은 14에 남은 기록을 더한다.'
        break
      }
      text =
        (e.revision === undefined
          ? (e.application ? '첫' : '두 번째') + ' 카드가 공격이면 기록 ' + note + ' 반환.'
          : e.revision
            ? '기록 ' + note + ' 반환 성공.'
            : '반환 실패.') +
        ' 다음 영작 ' +
        next +
        '.'
      detail =
        '기록을 돌려주면 24에서 기록을 빼고, 놓치면 더한다. 보류·반격·예약은 직접 낸 카드 수에 포함하지 않는다.'
      break
    case 'preheat':
      text = '교사 비커가 두 칸 찬다. ' + nextLine()
      detail = '교사의 비커는 학생의 열과 별개다.'
      break
    case 'switch':
      text =
        (e.application
          ? e.lockedBeaker
            ? '같은 공격을 두 번 내어 두 번째 칸이 잠겼다. '
            : '첫 두 공격의 이름이 달라야 두 칸 모두 식는다. '
          : '다른 이름의 공격마다 한 칸씩 식는다. ') + nextLine()
      detail = '강화와 복제는 같은 이름이다. 폭발 위력은 14 + 남은 칸 × 8.'
      break
    case 'assemble':
      text = '내구 ' + p.standHP + ' 지지대를 세운다. ' + nextLine()
      detail = '용접 때 지지대를 부수면 교사에게 ' + p.standDamage + ' 피해.'
      break
    case 'weld':
      next =
        candidates.length > 1 ? amounts(candidates[0].hits) + '~' + amounts(candidates.at(-1)!.hits) : next
      text = '지지대를 부수면 교사에게 ' + p.standDamage + ' 피해. ' + nextLine()
      detail = '이번 턴에만 지지대를 공격할 수 있다. 적 단계의 예약 공격 뒤 남은 내구를 14에 더한다.'
      break
    case 'jump':
      text = nextLine() + ' · 잃은 체력에 따라 착지가 강해진다.'
      detail = '스파이크를 막거나 피하면 착지가 취소된다.'
      break
    case 'spike':
      text =
        '전부 막거나 피하면 다음 착지 없음. 체력을 1~4 잃으면 ' +
        candidates[1].hits[0] +
        ', 5 이상이면 ' +
        candidates[2].hits[0] +
        '.'
      detail = '체력 지불이나 방어로 막은 양은 손실에서 뺀다.'
      break
    case null:
      text = e.sleeping
        ? '이번 턴에는 공격하지 않는다.'
        : e.id === 'stand'
          ? '이번 턴에만 공격 가능 · 파괴 시 교사에게 ' + p.standDamage + ' 피해. 빈틈은 생기지 않는다.'
          : ''
      break
  }
  if (b && !s.exam09 && s.config.encounter === 'EXAM' && move) {
    const added = pressure(s.turn)
    if (added && hits.length) {
      const increase = hits[0] - current(s, e, move, 1).hits[0]
      detail += increase
        ? ' 시간 압박으로 첫 타 +' + increase + '. 한 타당 최대 32.'
        : ' 한 타 상한 32에 도달했다.'
    }
    if (pressure(s.turn + 1) > added) detail += ' 다음 턴부터 첫 양수 타격 +' + pressure(s.turn + 1) + '.'
  }
  const danger =
    hits.some((n) => n >= 20) ||
    (move === 'charge' && rush >= 20) ||
    (move === 'echo' && !reason && source ? rushPower(s, source) + hits[0] >= 20 : false) ||
    (isRush(move) && linked && hits[0] + copy(s, hits[0]) >= 20)
  return { ...heading, text, detail: detail.trim(), next, conditional, danger }
}

// Compact overlay and expanded details share the same current plan. No
// localized sentence is parsed to recover a number, condition or move.
export function intentHelp(s: CombatState, e: Enemy, counts?: IntentCounts) {
  const p = plan(s, e, counts)
  if (s.festival) {
    const shown = headline(s, e, p)
    return {
      ...shown,
      text: shown.effect,
      detail: '',
      next: '',
      nextHelp: '',
      warning: '',
      conditional: false,
      danger: currentIntent(s, e).heavy,
    }
  }
  const help = describeIntent(s, e, p, counts)
  if (p.reason === 'burn' || p.reason === 'machine') return { ...help, nextHelp: '', warning: help.text }
  const candidates = p.candidates
  const first = candidates[0]
  let nextHelp = ''
  if (p.move === 'charge' && candidates.length > 1) {
    nextHelp =
      '다음 · ' +
      candidates.map((x) => actionName(s.ruleset, x.move) + ' (' + amounts(x.hits) + ' 피해)').join(' / ')
  } else if (first) {
    const title = actionName(s.ruleset, first.move)
    const values = [
      ...new Set(
        candidates.map((x) => {
          const attack = x.hits.length ? amounts(x.hits) + ' 피해' : ''
          return (
            [attack, x.block ? '방어 ' + x.block : ''].filter(Boolean).join(' · ') ||
            (x.move === 'fall' || x.move === 'land' || x.move === 'slide' ? '취소' : '')
          )
        }),
      ),
    ]
    let value = values.filter(Boolean).join(' / ')
    if (candidates.length > 3) value = values[0] + ' ~ ' + values.at(-1)
    if (first.move === 'echo' && value) value = '조건부 ' + value
    nextHelp = '다음 · ' + title + (value ? ' (' + value + ')' : '')
  }
  let warning = ''
  if (isVisitorMove(p.move)) warning = visitorRules[p.move]
  else
    switch (p.move) {
      case 'sticky':
      case 'balloon':
      case 'powder':
      case 'redLine':
      case 'charge':
        warning = help.text
        break
      case 'echo':
        warning = p.cancelled
          ? p.reason === 'defeated'
            ? '킥보드가 쓰러졌다.'
            : '돌진을 막거나 피했다.'
          : '돌진에 체력을 잃을 때만 복제'
        break
      case 'rush':
      case 'weakRush':
        warning = help.text
        break
      case 'example':
        warning = isCourseRuleset(s.ruleset) ? '방어로 막은 양을 최대 8까지 기록' : '방어로 막은 양을 기록'
        break
      case 'return':
        warning = !isCourseRuleset(s.ruleset)
          ? '첫 직접 공격으로 기록 반환'
          : e.revision === undefined
            ? (e.application ? '첫' : '두 번째') + ' 카드가 공격이면 기록 ' + (e.note ?? 0) + ' 반환'
            : e.revision
              ? '기록 반환 성공'
              : '기록 반환 실패'
        break
      case 'preheat':
        warning = '교사 비커 +2'
        break
      case 'switch':
        warning = e.application
          ? e.lockedBeaker
            ? '같은 공격 반복 · 두 번째 칸 잠김'
            : e.stamps?.length === 1
              ? '같은 공격을 또 내면 두 번째 칸 잠김'
              : '첫 두 공격의 이름이 달라야 두 칸 냉각'
          : '다른 이름의 공격마다 비커 −1'
        break
      case 'assemble':
        warning = '내구 ' + p.standHP + ' 지지대 설치'
        break
      case 'weld':
        warning = '지지대 파괴 시 교사에게 ' + p.standDamage + ' 피해'
        break
      case 'spike':
        warning = help.text
        break
      case null:
        warning = help.text
        break
    }
  return { ...help, nextHelp, warning }
}
