import {
  createRunBattle,
  playOptions,
  validate,
  type CombatState,
  type CombatEvent,
  type Command,
} from '../../src/core'
import {
  advanceRun,
  createRun,
  rulesB,
  rulesC,
  offer,
  routeChoices,
  lines,
  type RunState,
  type RunAction,
  type RegularEncounters,
  type Route,
  type Subject,
} from '../../src/run'
import { chooseSequence, chooseGreedy, search } from '../ascent/decide'

export const existing = ['NOISE', 'BROADCAST', 'CAMPUS', 'STREET'] as const
export const fours = ['RUSH', 'M02', 'M05', 'M07'] as const
export const sevens = ['NOISE', 'BROADCAST', 'GRADING'] as const
export const cases = [
  'B',
  'offer',
  'reserve',
  'both',
  'heat',
  'seven',
  'decline',
  'one',
  'selective',
  'greedy',
  'simple',
  'live',
] as const
export type Trial = {
  subject: Subject
  starter: string
  route: Route
  kind: (typeof cases)[number] | 'new' | 'tech32' | 'tech160'
  four?: RegularEncounters['four']
}

export function trials(subject: Subject, starter: string): Trial[] {
  const rows: Trial[] = []
  for (const route of existing) {
    for (const kind of cases) rows.push({ subject, starter, route, kind })
    if (subject === 'TE')
      for (const kind of ['tech32', 'tech160'] as const) rows.push({ subject, starter, route, kind })
  }
  for (const four of fours)
    for (const route of sevens) rows.push({ subject, starter, route, four, kind: 'new' })
  return rows
}

function preferred(t: Trial, s: RunState) {
  const [left, right] = lines[t.subject]
  const path = right.includes(t.starter) ? right : left
  const options = s.offer!.cards
  return path.find((id) => options.includes(id) && !s.deck.some((c) => c.id === id)) ?? null
}
function reward(t: Trial, s: RunState) {
  switch (t.kind) {
    case 'decline':
    case 'seven':
      return null
    case 'one':
      return s.period === 1 ? s.offer!.cards[0] : null
    case 'selective':
      return preferred(t, s)
    case 'live':
      return preferred(t, s) ?? s.offer!.cards[0]
    default:
      return s.offer!.cards[0]
  }
}

function schedule(t: Trial, s: RunState): RunAction {
  const school = t.route === 'CAMPUS' || t.route === 'STREET'
  switch (s.phase) {
    case 'ENROLL':
      return { kind: 'REGISTER', subject: t.subject, ...(school ? { course: 'afterSchool' as const } : {}) }
    case 'STARTER':
      return { kind: 'PICK_STARTER', id: t.starter, tutorial: false }
    case 'REWARD':
      return { kind: 'REWARD', offerId: s.offer!.id, card: reward(t, s) }
    case 'ROUTE':
      return {
        kind: 'ROUTE',
        route: t.kind === 'live' && t.route === 'BROADCAST' ? routeChoices(s)[1] : t.route,
      }
    case 'BONUS':
      return { kind: 'UPGRADE', uid: 'r001' }
    case 'EARLY':
      return { kind: 'DEFER' }
    case 'COUNSEL':
      return { kind: 'LEAVE' }
    case 'LUNCH':
      return { kind: 'HEAL' }
    case 'STUDY':
      return s.maintenance === 'used'
        ? { kind: 'EXAM' }
        : { kind: 'UPGRADE', uid: s.deck.find((c) => c.id === 'BA01' && !c.upgrade)!.uid }
    default:
      throw Error('검증 중 예상하지 않은 화면 ' + s.phase)
  }
}

// Only this executable can isolate a draft or hand rule and force an enemy.
// A normal C run (live) goes through the public command interface unchanged.
function intervene(t: Trial, s: RunState, a: RunAction) {
  if (t.kind === 'live') return
  if (a.kind === 'PICK_STARTER') {
    if (s.encounters)
      s.encounters = { four: t.four ?? 'RUSH', elite: t.route === 'GRADING' ? 'GRADING' : 'BROADCAST' }
    if (t.kind === 'seven') {
      s.deck = s.deck.filter((c) => c.uid !== 'r008')
      const config = { ...s.battle!.runConfig!, deck: s.deck }
      delete config.reservedUid
      s.battle = createRunBattle(config)
    }
  }
  if (s.offer && (t.kind === 'offer' || t.kind === 'both')) {
    s.offer = {
      ...s.offer,
      cards: offer({
        subject: t.subject,
        starter: t.starter,
        seed: s.seed,
        owned: s.deck.map((c) => c.id),
        period: s.period as 1 | 4 | 7,
        previous: s.rewards.at(-1)?.cards,
      }),
    }
  }
  if (a.kind === 'REWARD' && s.period === 4 && a.card && (t.kind === 'reserve' || t.kind === 'both')) {
    s.battle = createRunBattle({ ...s.battle!.runConfig!, reservedUid: s.deck.at(-1)!.uid })
  }
}

function invariant(s: RunState, b: CombatState) {
  const pile = [...b.hand, ...b.draw, ...b.discard, ...b.exhaust, ...b.resolving, ...(b.confiscated ?? [])]
  const owned = new Set(pile)
  if (
    pile.length !== s.deck.length ||
    owned.size !== pile.length ||
    b.resolving.length ||
    s.hp !== b.student.hp ||
    s.deck.some(
      (c) => !owned.has(c.uid) || b.cards[c.uid].id !== c.id || b.cards[c.uid].upgrade !== c.upgrade,
    )
  )
    throw Error('실물 불일치')
}

export type Counts = Record<string, number>
export const inc = (counts: Counts, id: string, n = 1) => (counts[id] = (counts[id] ?? 0) + n)
export function sample() {
  return {
    turns: {} as Counts,
    opening: {} as Counts,
    firstUse: {} as Counts,
    available: {} as Counts,
    offers: {} as Counts,
    acquired: {} as Counts,
    used: {} as Counts,
    unavailable: {} as Counts,
    resources: {} as Counts,
    totals: {} as Counts,
    enemies: {} as Counts,
    exam: 0,
  }
}
export type Metrics = ReturnType<typeof sample>

function hand(m: Metrics, b: CombatState, p: number, uid?: string) {
  const seen = new Set<string>()
  if (!b.rev) {
    inc(m.enemies, p + '.' + b.config.encounter)
    for (const u of b.hand) inc(m.opening, p + '.' + b.cards[u].id)
    if (p === 20) m.exam = b.student.hp
  }
  for (const u of b.hand) {
    const id = b.cards[u].id
    if (id.startsWith('BA') || seen.has(id)) continue
    seen.add(id)
    let reason = 'TARGET'
    for (const c of playOptions(b, u)) {
      const denied = validate(b, c)
      if (!denied) {
        reason = ''
        break
      }
      reason = denied
    }
    if (reason) inc(m.unavailable, id + '.' + reason)
    else {
      m.available[p + '.' + id] = 1
      if (p === 4 && uid === u) {
        m.totals.legal = 1
        if (b.turn <= 2) m.totals.earlyLegal = 1
      }
    }
  }
}

function tally(
  m: Metrics,
  p: number,
  b: CombatState,
  post: CombatState,
  events: readonly CombatEvent[],
  uid?: string,
) {
  for (const e of events) {
    if (e.type === 'RESOURCE_CHANGED') {
      const diff = Number(e.after) - Number(e.before)
      if (e.resource === 'hp') inc(m.totals, 'paid', -diff)
      if (['heat', 'parts', 'momentum'].includes(e.resource)) {
        const kind = diff > 0 ? 'gained' : e.cardId ? 'spent' : 'expired'
        inc(m.resources, e.resource + '.' + kind, Math.abs(diff))
      }
    }
    if (e.type === 'CARD_PLAYED') {
      const key = p + '.' + e.cardId
      if (!m.used[key]) inc(m.firstUse, key + '.' + b.turn)
      inc(m.used, key)
      if (p === 4 && uid === e.uid) {
        m.totals.used = 1
        if (b.turn <= 2) m.totals.earlyUsed = 1
      }
      if (e.mode) inc(m.resources, e.cardId + '.' + e.mode)
      if (e.cardId === 'SC04' && b.student.heat === 0) inc(m.resources, 'coldSC04')
    }
    if (e.type === 'DAMAGE' && e.target === 'student') {
      inc(m.totals, 'damage', e.damage)
      if (e.blocked && !e.damage && !e.dodged) inc(m.totals, 'fullBlocks')
    }
    if (e.type === 'DAMAGE' && e.cause) inc(m.resources, 'hit.' + e.cause)
    if (e.type === 'HELD' && e.active) inc(m.resources, 'held')
    if (e.type === 'TRIGGERED' && e.cause === 'chair') inc(m.resources, 'chair')
    if (e.type === 'DUST') inc(m.resources, 'dust.' + e.status)
    if (e.type === 'CARD_MOVED' && e.to === 'confiscated') inc(m.resources, 'confiscated')
  }
  if (p === 20) {
    const teacher = post.enemies[0]
    if (b.turn % 3 === 2 && post.turn > b.turn) {
      inc(m.totals, 'cycles')
      if (teacher.revision || teacher.beaker === 0 || teacher.durability === 0 || teacher.landing === 0)
        inc(m.totals, 'solved')
    }
    if (post.phase === 'WON' && post.turn < 2) inc(m.totals, 'beforeResponse')
    if (post.phase === 'WON' && post.turn < 6) inc(m.totals, 'beforeSix')
  }
  if (post.phase !== 'PLAYER') m.turns[p] = post.turn
}

function select(t: Trial, b: CombatState): Command[] {
  if (t.kind === 'simple')
    return [playOptions(b).find((c) => !validate(b, c)) ?? { kind: 'END_TURN', rev: b.rev }]
  if (t.kind === 'greedy') return [chooseGreedy(b)]
  if (t.kind === 'tech160') return search(b, false, 160).commands
  return chooseSequence(b, t.kind === 'seven').commands
}

export function play(t: Trial, seed: number, observe?: (state: RunState, action: RunAction) => void) {
  const original = ['B', 'offer', 'reserve', 'both'].includes(t.kind)
  let s = createRun(seed, 'course', original ? rulesB : rulesC)
  const m = sample()
  let queue: Command[] = []
  let first: string | undefined
  while (s.phase !== 'RESULT') {
    const b = s.battle,
      p = s.period
    if (s.rev > 1200 || (b && b.turn > 64)) throw Error('진행 한도 초과 ' + JSON.stringify({ t, seed, p }))
    let action: RunAction
    if (b) {
      hand(m, b, p, first)
      if (!queue.length) queue = [...select(t, b)]
      action = { kind: 'COMBAT', command: queue.shift()! }
    } else action = schedule(t, s)
    if (s.offer) for (const id of s.offer.cards) inc(m.offers, p + '.' + id)
    observe?.(s, action)
    const step = advanceRun(s, action)
    if (!step.ok) throw Error(JSON.stringify({ t, seed, p, action, reason: step.error }))
    const post = step.state
    intervene(t, post, action)
    if (action.kind === 'REWARD') {
      if (action.card) {
        inc(m.acquired, p + '.' + action.card)
        if (p === 1) first = post.deck.at(-1)!.uid
      } else inc(m.totals, 'declined' + p)
    }
    if (action.kind === 'HEAL') inc(m.totals, 'healed', post.hp - s.hp)
    if (step.combat && b) {
      invariant(post, step.combat)
      tally(m, p, b, step.combat, step.events, first)
      if (step.combat.phase !== 'PLAYER') queue = []
    } else if (post.battle) {
      invariant(post, post.battle)
      if (p === 1 && post.period === 4 && first && post.battle.hand.includes(first))
        inc(m.totals, 'reservedSeen')
    }
    s = post
  }
  if ((m.totals.damage ?? 0) !== s.stats.damageTaken) throw Error('누적 피해 불일치')
  return { s, m }
}
