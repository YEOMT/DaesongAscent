import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { applyCommand, playOptions, preview, type CombatState, type Command } from '../src/core'
import {
  advanceRun,
  createRun,
  exportRun,
  replayRun,
  type Route,
  type RunAction,
  type RunState,
} from '../src/run'
import { choose } from './simulate'

const routes = ['NOISE', 'BROADCAST'] as const
const firstChoices = [null, 'EN03', 'EN07'] as const
type First = (typeof firstChoices)[number]
type Policy = 'greedy' | 'combo'

// This comparison is deliberately biased towards using the new reward.
// Check at most one setup card from the visible hand. Never use the identity
// of a future draw. A possible counter must completely block the first hit.
export function combo(s: CombatState, reward: First): Command {
  const uid = s.hand.find((id) => s.cards[id].id === reward) ?? ''
  if (!reward || !uid) return choose(s)
  let best: Command | undefined
  let score = 0
  function inspect(state: CombatState, first?: Command) {
    for (const enemy of state.enemies) {
      if (!enemy.hp) continue
      const next: Command = {
        kind: 'PLAY',
        rev: state.rev,
        uid,
        ...(reward === 'EN03' ? { target: enemy.instanceId } : {}),
      }
      const forecast = preview(state, next)
      if (!forecast.ok) continue
      const hit = forecast.incoming.find((e) => e.raw > e.disrupted)
      const gain =
        reward === 'EN03' ? forecast.dealt : hit && !hit.dodged && hit.blocked > 0 && hit.damage === 0 ? 1 : 0
      if (gain > score) {
        score = gain
        best = first ?? next
      }
    }
  }
  inspect(s)
  for (const action of playOptions(s)) {
    if (action.kind !== 'PLAY' || action.uid === uid) continue
    if (s.cards[action.uid].id !== 'BA02' && action.mode !== 'keep') continue
    const step = applyCommand(s, action)
    if (step.ok) inspect(step.state, action)
  }
  return best ?? choose(s)
}

// Later rewards are always declined. The elite bonus upgrades the first pen,
// common maintenance is deferred and upgrades EN06. No deck edits at counseling.
export function policyAction(s: RunState, route: Route, reward: First, policy: Policy): RunAction {
  switch (s.phase) {
    case 'ENROLL':
      return { kind: 'ENROLL', tutorial: false }
    case 'BATTLE':
      return { kind: 'COMBAT', command: policy === 'combo' ? combo(s.battle!, reward) : choose(s.battle!) }
    case 'REWARD':
      return { kind: 'REWARD', offerId: s.offer!.id, card: s.period === 1 ? reward : null }
    case 'ROUTE':
      return { kind: 'ROUTE', route }
    case 'BONUS':
      return { kind: 'UPGRADE', uid: s.deck.find((card) => card.id === 'BA01')!.uid }
    case 'EARLY':
      return { kind: 'DEFER' }
    case 'COUNSEL':
      return { kind: 'LEAVE' }
    case 'LUNCH':
      return { kind: 'HEAL' }
    case 'STUDY':
      return s.maintenance === 'used'
        ? { kind: 'EXAM' }
        : { kind: 'UPGRADE', uid: s.deck.find((c) => c.id === 'EN06')!.uid }
    default:
      throw new Error('예상하지 않은 등반 단계 ' + s.phase)
  }
}

function checkDeck(run: RunState, battle: CombatState) {
  const all = [...battle.draw, ...battle.hand, ...battle.discard, ...battle.exhaust, ...battle.resolving]
  const owned = new Set(all)
  if (
    owned.size !== all.length ||
    owned.size !== run.deck.length ||
    run.deck.some(
      (c) =>
        !owned.has(c.uid) || c.id !== battle.cards[c.uid]?.id || c.upgrade !== battle.cards[c.uid].upgrade,
    )
  ) {
    throw new Error('영구 덱과 전투 실물 불일치')
  }
  if (battle.turn > 100 || battle.played.length > 100) throw new Error('전투 제한 초과')
  if (
    battle.student.hp !== run.hp ||
    run.hp < 0 ||
    run.hp > 80 ||
    battle.student.energy < 0 ||
    battle.student.energy > 5
  )
    throw new Error('체력·정신력 범위 오류')
}

function sample() {
  return {
    damage: 0,
    paid: 0,
    keep: 0,
    convert: 0,
    releases: 0,
    fullBlock: 0,
    counterChances: 0,
    counters: 0,
    notes: 0,
    returns: 0,
    entryHp: 0,
    beforeWriting: false,
    writing: false,
    death: 0,
    turns: {} as Record<number, number>,
  }
}
type Sample = ReturnType<typeof sample>

export function simulateRun(seed: number, route: Route, reward: First, policy: Policy) {
  let s = createRun(seed, 'sim', 'run-0.2-a.1')
  const metrics = sample()
  while (s.phase !== 'RESULT') {
    if (s.rev > 2000) throw new Error('등반 단계 전환 제한 초과')
    const step = advanceRun(s, policyAction(s, route, reward, policy))
    if (!step.ok) throw new Error(s.period + '교시 ' + s.rev + '번 명령 거절 ' + step.error)
    const after = step.state
    if (step.combat) {
      const battle = step.combat
      checkDeck(after, battle)
      let firstPositive = true
      for (const e of step.events) {
        if (e.type === 'CARD_PLAYED') {
          if (e.mode === 'keep' || e.mode === 'convert') metrics[e.mode]++
          if (e.cardId === 'EN03') metrics.releases++
        }
        if (e.type === 'ENEMY_ACTED' && e.move === 'writing') metrics.writing = true
        if (e.type === 'RESOURCE_CHANGED' && e.resource === 'hp')
          metrics.paid += Number(e.before) - Number(e.after)
        if (e.type === 'DAMAGE') {
          if (e.cause === 'return') metrics.returns++
          if (e.cause === 'counter') metrics.counters++
          if (e.target === 'student') {
            metrics.damage += e.damage
            if (firstPositive && e.raw > e.disrupted) {
              firstPositive = false
              if (!e.dodged && e.blocked > 0 && e.damage === 0) {
                metrics.fullBlock++
                if (s.deck.some((c) => c.id === 'EN07')) metrics.counterChances++
              }
            }
          }
        }
        // A note is actionable only when the player actually reaches rewrite.
        if (
          e.type === 'TURN_CHANGED' &&
          battle.enemies[0].intent === 'return' &&
          (battle.enemies[0].note ?? 0) > 0
        )
          metrics.notes++
      }
      if (battle.phase !== 'PLAYER') metrics.turns[s.period] = battle.turn
    } else if (after.battle) {
      checkDeck(after, after.battle)
      if (after.period === 20) metrics.entryHp = after.hp
    }
    s = after
  }
  if (!s.result?.won) metrics.death = s.period
  else metrics.beforeWriting = !metrics.writing
  if (
    metrics.damage !== s.stats.damageTaken ||
    metrics.counters > metrics.counterChances ||
    metrics.returns > metrics.notes
  )
    throw new Error('누적 결과 검산 실패')
  if (!isDeepStrictEqual(replayRun(exportRun(s)), s)) throw new Error('등반 재현 불일치')
  return metrics
}

function median(numbers: number[]) {
  if (!numbers.length) return null
  numbers.sort((a, b) => a - b)
  const middle = Math.floor(numbers.length / 2)
  return (numbers[middle] + numbers[numbers.length - 1 - middle]) / 2
}

function report(samples: Sample[]) {
  const count = samples.length
  const entry = samples.map((s) => s.entryHp).filter(Boolean)
  const total = (selector: (s: Sample) => number) => samples.reduce((n, s) => n + selector(s), 0)
  const divide = (n: number, d: number) => (d ? Number((n / d).toFixed(4)) : null)
  const deaths: Record<number, number> = {}
  for (const s of samples) if (s.death) deaths[s.death] = (deaths[s.death] ?? 0) + 1
  const keep = total((s) => s.keep),
    convert = total((s) => s.convert)
  const counterChances = total((s) => s.counterChances),
    counters = total((s) => s.counters)
  const notes = total((s) => s.notes),
    returns = total((s) => s.returns)
  const beforeWriting = total((s) => Number(s.beforeWriting))
  return {
    count,
    wins: samples.filter((s) => !s.death).length,
    deaths,
    entries: entry.length,
    entryRate: divide(entry.length, count),
    entryMeanHp: divide(
      total((s) => s.entryHp),
      entry.length,
    ),
    entryMedianHp: median(entry),
    enemyDamage: total((s) => s.damage),
    meanDamage: divide(
      total((s) => s.damage),
      count,
    ),
    hpPaid: total((s) => s.paid),
    keep,
    convert,
    keepRate: divide(keep, keep + convert),
    convertRate: divide(convert, keep + convert),
    releases: total((s) => s.releases),
    fullBlocks: total((s) => s.fullBlock),
    counterChances,
    counters,
    counterRate: divide(counters, counterChances),
    notes,
    returns,
    returnRate: divide(returns, notes),
    beforeWriting,
    beforeWritingRate: divide(beforeWriting, entry.length),
    medianTurns: Object.fromEntries(
      [1, 4, 7, 20].map((p) => [p, median(samples.map((s) => s.turns[p]).filter(Boolean))]),
    ),
  }
}

export function compareRuns(seeds: number, secondary: number) {
  const failures: { seed: number; route: Route; reward: First; policy: Policy; reason: string }[] = []
  const rows = []
  for (const route of routes)
    for (const reward of firstChoices) {
      const play = (count: number, policy: Policy) => {
        const group: Sample[] = []
        for (let seed = 0; seed < count; seed++) {
          try {
            group.push(simulateRun(seed, route, reward, policy))
          } catch (error) {
            failures.push({
              seed,
              route,
              reward,
              policy,
              reason: error instanceof Error ? error.message : String(error),
            })
          }
        }
        return group
      }
      const baseline = play(seeds, 'greedy')
      rows.push({
        route,
        firstReward: reward ?? 'SKIP',
        greedy: report(baseline),
        ...(secondary
          ? { pairedGreedy: report(baseline.slice(0, secondary)), combo: report(play(secondary, 'combo')) }
          : {}),
      })
    }
  return { seeds, secondary, attempts: 6 * (seeds + secondary), errors: failures.length, rows, failures }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const seeds = args.includes('--seeds') ? Number(args[args.indexOf('--seeds') + 1]) : 1000
  const secondary = args.includes('--secondary')
    ? Number(args[args.indexOf('--secondary') + 1])
    : Math.min(seeds, 50)
  if (
    args.length % 2 ||
    args.some((v, i) => (i % 2 ? !/^\d+$/.test(v) : !['--seeds', '--secondary'].includes(v))) ||
    !(seeds > 0 && seeds <= 2 ** 32 && secondary >= 0 && secondary <= seeds)
  ) {
    console.error('사용법  npm run simulate:run -- --seeds 1000 --secondary 50')
    process.exitCode = 1
  } else {
    const { failures, ...result } = compareRuns(seeds, secondary)
    console.log(JSON.stringify(result, null, 2))
    if (failures.length) {
      mkdirSync('.cache', { recursive: true })
      writeFileSync('.cache/run-failures.json', JSON.stringify(failures, null, 2))
      console.error('실패 기록  .cache/run-failures.json')
      process.exitCode = 1
    }
  }
}
