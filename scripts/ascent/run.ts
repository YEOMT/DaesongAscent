import {
  createRunBattle,
  playOptions,
  validate,
  effectiveCard,
  type CombatState,
  type Command,
  type RunBattleConfig,
  type CombatEvent,
} from '../../src/core'
import {
  advanceRun,
  createRun,
  drafts,
  type RunAction,
  type Route,
  type RunState,
  type Subject,
} from '../../src/run'
import {
  fixed,
  pressure,
  chooseGreedy,
  chooseSequence,
  search,
  type Group,
  type Strategy,
  type Decision,
} from './decide'

export type Setup = { subject: Subject; path: number; route: Route }
export type Policy = { group: Group; strategy: Strategy; balance?: RunBattleConfig['balance'] }
export type Game = Setup & Policy
type Count = Record<string, number>
const bump = (obj: Count, key: string, value = 1) => (obj[key] = (obj[key] ?? 0) + value)
const edit = (state: RunState, id: string) => state.deck.find((c) => c.id === id && !c.upgrade)!.uid

export function schedule(s: RunState, game: Game): RunAction {
  const { group, path, subject, route } = game
  const cards = drafts[subject].paths[path]
  switch (s.phase) {
    case 'ENROLL':
      return {
        kind: 'REGISTER',
        subject,
        ...(route === 'CAMPUS' || route === 'STREET' ? { course: 'afterSchool' as const } : {}),
      }
    case 'STARTER':
      return { kind: 'PICK_STARTER', id: cards[0], tutorial: false }
    case 'REWARD':
      return {
        kind: 'REWARD',
        offerId: s.offer!.id,
        card: group === 'G4' || group === 'G5' ? cards[s.rewards.length + 1] : null,
      }
    case 'ROUTE':
      return { kind: 'ROUTE', route }
    case 'BONUS':
      return { kind: 'UPGRADE', uid: edit(s, 'BA01') }
    case 'EARLY':
      return group === 'G5' ? { kind: 'UPGRADE', uid: edit(s, 'BA03') } : { kind: 'DEFER' }
    case 'COUNSEL':
      return group !== 'G5'
        ? { kind: 'LEAVE' }
        : route === 'BROADCAST' || route === 'STREET'
          ? { kind: 'COPY', uid: 'r001' }
          : { kind: 'REMOVE', uid: 'r004' }
    case 'LUNCH':
      return group === 'G5' && s.hp > 68 ? { kind: 'RESERVE', uid: 'r007' } : { kind: 'HEAL' }
    case 'STUDY':
      return s.maintenance === 'used'
        ? { kind: 'EXAM' }
        : { kind: 'UPGRADE', uid: edit(s, group === 'G1b' || group === 'G5' ? 'BA03' : 'BA01') }
    default:
      throw new Error('예약되지 않은 단계 ' + s.phase)
  }
}

function physical(s: RunState, b: CombatState) {
  const ids = new Set(b.hand)
  for (const pile of [b.draw, b.discard, b.exhaust]) for (const id of pile) ids.add(id)
  if (
    ids.size !== s.deck.length ||
    ids.size !== b.hand.length + b.draw.length + b.discard.length + b.exhaust.length ||
    b.resolving.length ||
    s.deck.some(
      (c) => !ids.has(c.uid) || b.cards[c.uid].id !== c.id || b.cards[c.uid].upgrade !== c.upgrade,
    ) ||
    s.hp !== b.student.hp ||
    b.student.energy < 0 ||
    s.hp < 0 ||
    s.hp > 80 ||
    b.hand.length > 9
  )
    throw Error('실물·자원 불일치')
}

function stats() {
  return {
    turns: {} as Count,
    counts: {} as Count,
    effects: {} as Count,
    actions: {} as Count,
    acquisition: {} as Count,
    used: {} as Count,
    first: {} as Count,
    offered: {} as Count,
    entry: 0,
    paid: 0,
    damage: 0,
    peak: 0,
    signature: false,
  }
}
export type Stats = ReturnType<typeof stats>

function inspect(
  m: Stats,
  game: Game,
  period: number,
  b: CombatState,
  after: CombatState,
  events: readonly CombatEvent[],
) {
  const { student: p, turn } = b
  const exam = period === 20
  const fx = m.effects
  const starter = drafts[game.subject].paths[game.path][0]
  function trigger(name: string, n = 1) {
    bump(fx, name, n)
    if (exam) bump(fx, 'exam.' + name, n)
  }
  let taken = 0
  for (const e of events) {
    if (e.type === 'CARD_PLAYED') {
      const { cardId: id } = e
      bump(m.actions, id)
      m.used[e.uid] = 1
      if (id === starter && !m.first[period]) m.first[period] = turn
      if (id === 'EN06') {
        trigger('EN06.' + e.mode)
        if (pressure(b) > p.block + 1) trigger('exposed.' + e.mode)
      }
      if (id === 'EN03') trigger('released', p.block)
      if (id === 'SC02') {
        trigger('eruption')
        trigger('heat', p.heat)
      }
      if (id === 'SC07' || (id === 'SC03' && e.spend)) trigger('cool')
      if (id === 'SC08' && p.heat >= 2) trigger('insulated')
      if (id === 'SC06') trigger('request')
      if (id === 'TE06') trigger('install')
      if (id === 'TE05' && e.mode === 'process') trigger('process')
      if (b.cards[e.uid].processed) trigger('consumed')
      if (['PE04', 'PE07', 'PE08'].includes(id)) {
        trigger('land')
        trigger('momentum', p.momentum)
      }
      if ((id === 'PE03' || id === 'PE06') && (p.hp <= 40 || (p.lastLoss ?? 0) >= 8)) trigger('comeback')
      if (
        exam &&
        ((starter === 'EN06' && id === 'EN03') ||
          (starter === 'SC05' && id === 'SC02' && p.heat > 0) ||
          (starter === 'SC03' && (id === 'SC07' || (id === 'SC03' && e.spend))) ||
          (starter === 'TE02' && b.cards[e.uid].processed) ||
          (starter === 'PE05' && ['PE04', 'PE07'].includes(id) && p.momentum > 0) ||
          (starter === 'PE06' && (id === 'PE03' || id === 'PE06') && (p.hp <= 40 || (p.lastLoss ?? 0) >= 8)))
      )
        m.signature = true
    }
    if (e.type === 'RESOURCE_CHANGED' && e.resource === 'hp') m.paid += Number(e.before) - Number(e.after)
    if (e.type === 'TRIGGERED' && e.cause === 'chair') {
      trigger('chair')
      if (exam && starter === 'TE01') m.signature = true
    }
    if (e.type === 'DAMAGE') {
      if (e.target === 'student') taken += e.damage
      else if (e.cause) {
        trigger(e.cause)
        if (exam && e.cause === 'counter' && starter === 'EN05') m.signature = true
      }
    }
  }
  m.damage += taken
  m.peak = Math.max(m.peak, taken)
  if (taken >= 20) bump(m.counts, 'peak20')
  if (exam && turn % 3 === 2 && after.turn > turn) {
    bump(m.counts, 'cycles')
    const teacher = after.enemies[0]
    const solved =
      game.subject === 'EN'
        ? teacher.revision
        : game.subject === 'SC'
          ? teacher.beaker === 0
          : game.subject === 'TE'
            ? teacher.durability === 0
            : teacher.landing === 0
    if (solved) bump(m.counts, 'solved')
  }
}

// These controls are intentionally local to this executable. No save,
// enrollment or challenge-link input can introduce a trial balance or G2 deck.
function experiment(s: RunState, game: Game, commonHp?: number) {
  if (!s.battle || s.battle.rev !== 0) return
  if (game.group === 'G2-7' && s.period === 1) s.deck = s.deck.filter((c) => c.uid !== 'r008')
  if (game.balance || commonHp || (game.group === 'G2-7' && s.period === 1)) {
    const config = { ...s.battle.runConfig!, deck: s.deck, hp: commonHp ?? s.hp }
    if (game.balance) config.balance = game.balance
    if (game.group === 'G2-7') delete config.reservedUid
    s.hp = config.hp
    s.battle = createRunBattle(config)
  }
}

export type Risk = {
  period: number
  turn: number
  hp: number
  hand: string[]
  previous: Command[]
  decision: Decision
}
export function run(seed: number, game: Game, commonHp?: number, budget = 32) {
  let state = createRun(seed, 'proof', 'run-0.2-b.1')
  const m = stats()
  const risks: Risk[] = []
  const starter = drafts[game.subject].paths[game.path][0]
  let queue: Command[] = []
  let startHp = 0,
    threat = 0
  let beforeTurn: CombatState | undefined
  let previous: Command[] = []
  let turnCommands: Command[] = []
  let decision: Decision | undefined
  let timedOut = false
  while (state.phase !== 'RESULT') {
    const b = state.battle,
      period = state.period
    if (state.rev > 1200 || (b && b.turn > 64)) {
      timedOut = true
      break
    }
    if (commonHp && period === 20) break
    let action: RunAction
    if (b) {
      if (!beforeTurn || beforeTurn.turn !== b.turn) {
        previous = b.turn === 1 ? [] : turnCommands
        turnCommands = []
        beforeTurn = b
        startHp = b.student.hp
        threat = pressure(b)
        decision = undefined
        if (threat >= 20) bump(m.counts, 'danger')
        if (period <= 4) {
          const pencil = b.hand.find((u) => b.cards[u].id === 'BA03')
          if (pencil) {
            bump(m.counts, 'seenCase')
            if (
              playOptions(b).some(
                (c) =>
                  c.kind === 'PLAY' &&
                  c.uid !== pencil &&
                  !validate(b, c) &&
                  effectiveCard(b.cards[c.uid].id, b.cards[c.uid].upgrade, c.mode, b.ruleset).kind ===
                    'ATTACK' &&
                  effectiveCard(b.cards[c.uid].id, b.cards[c.uid].upgrade, c.mode, b.ruleset).cost + 1 <=
                    b.student.energy,
              )
            )
              bump(m.counts, 'canFollow')
          }
        }
        if (period === 20 && b.turn === 1) m.entry = startHp
      }
      if (!queue.length) {
        if (game.strategy === 'fixed') queue = [fixed(b, game.group)]
        else if (game.strategy === 'greedy') queue = [chooseGreedy(b)]
        else {
          const selection =
            budget === 32
              ? chooseSequence(b, game.group.startsWith('G2'))
              : search(b, game.group.startsWith('G2'), budget)
          if (!turnCommands.length) decision = selection
          queue = [...selection.commands]
        }
      }
      const command = queue.shift()!
      turnCommands.push(command)
      action = { kind: 'COMBAT', command }
    } else {
      action = schedule(state, game)
      if (action.kind === 'REWARD') {
        for (const id of state.offer!.cards) bump(m.offered, id)
        if (action.card) bump(m.acquisition, action.card)
      }
      if (game.group === 'G5' && ['UPGRADE', 'COPY', 'REMOVE', 'HEAL', 'RESERVE'].includes(action.kind))
        bump(m.counts, action.kind)
    }
    const step = advanceRun(state, action)
    if (!step.ok) throw new Error(JSON.stringify({ seed, game, period, action, reason: step.error }))
    state = step.state
    if (step.combat && b) {
      const post = step.combat
      physical(state, post)
      inspect(m, game, period, b, post, step.events)
      if (post.turn > b.turn || post.phase !== 'PLAYER') {
        const loss = startHp - post.student.hp
        if (threat >= 20) {
          bump(m.counts, 'dangerHp', startHp)
          bump(m.counts, 'dangerLoss', loss)
          if (previous.length) bump(m.counts, 'prepared')
        }
        if (decision && (decision.low >= 20 || decision.high - decision.low >= 20)) {
          const key = decision.low >= 20 ? (decision.complete ? 'forced' : 'unresolved') : 'alternative'
          bump(m.counts, key)
          if (!risks.some((r) => r.period === period))
            risks.push({ period, turn: b.turn, hp: startHp, hand: beforeTurn!.hand, previous, decision })
        }
        if (post.phase !== 'PLAYER') {
          m.turns[period] = b.turn
          beforeTurn = undefined
          queue = []
        }
      }
    } else if (state.battle) {
      experiment(state, game, commonHp)
      physical(state, state.battle)
    }
  }
  if (m.damage !== state.stats.damageTaken) throw new Error('누적 피해 불일치 ' + starter)
  return { state, m, timedOut, risks }
}
