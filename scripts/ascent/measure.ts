import { replayRun, exportRun, drafts, type RunState } from '../../src/run'
import { run, type Game, type Stats, type Policy, type Setup } from './run'
import { isDeepStrictEqual } from 'node:util'

type Count = Record<string, number>
const plus = (obj: Count, k: string, n = 1) => (obj[k] = (obj[k] ?? 0) + n)
const add = (obj: Count, part: Count) => {
  for (const k in part) plus(obj, k, part[k])
}
const round = (n: number) => Math.round(n * 10000) / 10000
export const ratio = (n: number, d: number) => (d ? round(n / d) : null)
export const quantile = (values: number[], q: number) => {
  if (!values.length) return null
  const sorted = [...values].sort((x, y) => x - y)
  const rank = q * (sorted.length - 1),
    i = Math.floor(rank)
  return round(sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (rank - i))
}
export const median = (xs: number[]) => quantile(xs, 0.5)

export function policies(setup: Setup): [string, Policy][] {
  const options: [string, Policy][] = []
  for (const group of ['G0', 'G1', 'G1a', 'G1b'] as const) options.push([group, { group, strategy: 'fixed' }])
  for (const group of ['G2-7', 'G2-8'] as const) options.push([group, { group, strategy: 'sequence' }])
  for (const group of ['G3', 'G4', 'G5'] as const)
    for (const strategy of ['greedy', 'sequence'] as const)
      options.push([group + '-' + strategy, { group, strategy }])
  options.push(['pen8', { group: 'G1', strategy: 'fixed', balance: { pen: 8, opening: 1, elite: 18 } }])
  if (setup.route === 'BROADCAST')
    for (const opening of [1, 2] as const)
      for (const elite of [14, 18] as const)
        if (opening !== 1 || elite !== 18)
          options.push([
            'o' + opening + 'e' + elite,
            { group: 'G1a', strategy: 'fixed', balance: { pen: 7, opening, elite } },
          ])
  if (setup.subject === 'EN' && setup.path === 0)
    options.push([
      'convert6',
      { group: 'G4', strategy: 'sequence', balance: { pen: 7, opening: 1, elite: 18, convert: 6 } },
    ])
  return options
}

function example(seed: number, state: RunState, m: Stats) {
  const p = state.battle?.student
  return {
    seed,
    period: state.period,
    hp: state.hp,
    damage: m.damage,
    paid: m.paid,
    turns: m.turns,
    heat: p?.heat,
    parts: p?.parts,
    momentum: p?.momentum,
    block: p?.block,
    note: state.battle?.enemies[0]?.note ?? null,
  }
}
function counters() {
  return {
    counts: {} as Count,
    actions: {} as Count,
    starterTurn: {} as Count,
    effects: {} as Count,
    offered: {} as Count,
    adopted: {} as Count,
    used: {} as Count,
    death: {} as Count,
  }
}

type Samples = { win: boolean; hp: number; turn: number }[]
function compare(pairs: Samples, reference?: Samples) {
  if (!reference) return
  const shared = pairs.map((s, i) => (s.win && reference[i].win ? i : -1)).filter((i) => i >= 0)
  const examA = median(shared.map((i) => pairs[i].turn))
  const examB = median(shared.map((i) => reference[i].turn))
  const wins = pairs.reduce((n, x, i) => n + Number(x.win) - Number(reference[i].win), 0)
  const hp = pairs.reduce((n, x, i) => n + x.hp - reference[i].hp, 0)
  return {
    winDelta: ratio(wins, pairs.length),
    hpDelta: ratio(hp, pairs.length),
    common: shared.length,
    turnDelta: examA !== null && examB !== null ? examA - examB : null,
  }
}

function measure(
  game: Game,
  n: number,
  common: boolean,
  reference: Record<string, Samples>,
  proof: Record<string, string>,
) {
  const tally = counters()
  const turns: Record<string, number[]> = { 1: [], 4: [], 7: [], 20: [] }
  const outcomes: Samples = []
  let firstWin: ReturnType<typeof example> | undefined, firstLoss: ReturnType<typeof example> | undefined
  const risks: Record<string, unknown> = {}
  let timedOut = 0,
    wins = 0,
    entries = 0,
    hp = 0,
    remaining = 0,
    damage = 0,
    paid = 0,
    peak20 = 0,
    signature = 0,
    short = 0
  for (let seed = 0; seed < n; seed++) {
    const { state, m, risks: found, timedOut: timeout } = run(seed, game, common ? 80 : undefined)
    if (timeout) timedOut++
    const win = !!state.result?.won
    if (win) wins++
    const outcome = { win, hp: win ? state.hp : 0, turn: m.turns[20] ?? 0 }
    outcomes.push(outcome)
    if (m.entry) {
      entries++
      hp += m.entry
      if (m.signature) signature++
      if (win && m.turns[20] < 6) short++
    }
    remaining += outcome.hp
    if (!timeout && state.result && !state.result.won) plus(tally.death, String(state.period))
    damage += m.damage
    paid += m.paid
    if (m.peak >= 20) peak20++
    for (const p in m.turns) turns[p].push(m.turns[p])
    for (const period in m.first) plus(tally.starterTurn, period + '.' + m.first[period])
    add(tally.counts, m.counts)
    add(tally.effects, m.effects)
    add(tally.actions, m.actions)
    add(tally.offered, m.offered)
    add(tally.adopted, m.acquisition)
    for (const card of state.deck)
      if (typeof card.source === 'number' && card.source !== 10 && m.used[card.uid]) plus(tally.used, card.id)
    if (!common && game.group === 'G4' && game.strategy === 'sequence') {
      for (const risk of found) {
        const type = risk.decision.low < 20 ? 'alternative' : risk.decision.complete ? 'forced' : 'unresolved'
        if (!(type in risks)) risks[type] = { seed, ...risk }
      }
    }
    if (win && !firstWin) {
      firstWin = example(seed, state, m)
      if (
        !game.balance &&
        game.strategy === 'sequence' &&
        (game.group === 'G4' || (game.group === 'G3' && game.subject === 'EN' && game.path === 0))
      ) {
        const file = [game.group, game.subject, game.path, game.route].join('-') + '.json'
        const raw = exportRun(state)
        if (!isDeepStrictEqual(replayRun(raw), state)) throw new Error('승리 재현 불일치 ' + file)
        proof[file] = raw
      }
    }
    if (!win && !timeout && !common && !firstLoss) firstLoss = example(seed, state, m)
  }
  const byPeriod = Object.fromEntries(
    Object.entries(turns).map(([p, list]) => [
      p,
      { n: list.length, median: median(list), p90: quantile(list, 0.9) },
    ]),
  )
  const { group, strategy } = game
  const pairG3 = group === 'G4' && !common ? compare(outcomes, reference['G3-' + strategy]) : undefined
  const pairG2 = group === 'G4' && !common ? compare(outcomes, reference['G2-7']) : undefined
  if (group === 'G3') reference['G3-' + strategy] = outcomes
  if (group === 'G2-7') reference[group] = outcomes
  return {
    game,
    n,
    timeout: timedOut,
    wins,
    entries,
    entryMean: ratio(hp, entries),
    meanHp: ratio(remaining, n),
    survivorMean: ratio(remaining, wins),
    meanLoss: ratio(damage, n),
    paid,
    peak20,
    signature,
    short,
    turns: byPeriod,
    pairG3,
    pairG2,
    ...tally,
    firstWin,
    firstLoss,
    risks,
  }
}

export function batch(setup: Setup, n: number, common: boolean) {
  const reference: Record<string, Samples> = {}
  const proof: Record<string, string> = {}
  const rows: Record<string, ReturnType<typeof measure>> = {}
  const starter = drafts[setup.subject].paths[setup.path][0]
  for (const [name, policy] of policies(setup)) {
    if (common && name !== 'G4-sequence' && name !== 'G3-sequence') continue
    rows[name] = measure({ ...setup, ...policy }, n, common, reference, proof)
  }
  return { summary: { ...setup, starter, common, rows }, proof }
}
export type Batch = ReturnType<typeof batch>
export type Summary = Batch['summary']
