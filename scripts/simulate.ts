import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import {
  applyCommand,
  createBattle,
  decks,
  encounters,
  playOptions,
  preview,
  type BattleConfig,
  type CombatEvent,
  type CombatState,
  type Command,
  type DeckId,
  type EncounterId,
} from '../src/core'

// playOptions iterates hand, then enemy slots, then ascending spend. Keep the
// first candidate on exact ties. Never inspect future cards to rank a draw.
export function choose(state: CombatState): Command {
  let best: Command = { kind: 'END_TURN', rev: state.rev }
  let damage = -1
  let incoming = Infinity
  for (const candidate of playOptions(state)) {
    const p = preview(state, candidate)
    if (!p.ok) continue
    if (p.dealt > damage || (p.dealt === damage && p.loss < incoming)) {
      damage = p.dealt
      incoming = p.loss
      best = candidate
    }
  }
  return best
}

function bounded(value: number, max: number) {
  return Number.isInteger(value) && value >= 0 && value <= max
}

function checkState(state: CombatState, uids: string[]) {
  const s = state.student
  if (
    !bounded(s.energy, 5) ||
    !bounded(s.hp, s.maxHp) ||
    !bounded(s.parts, 4) ||
    !bounded(s.heat, 3) ||
    !bounded(s.momentum, 3) ||
    !bounded(s.amplifiable, s.block)
  ) {
    throw new Error('학생 수치 범위 초과')
  }
  for (const enemy of state.enemies) {
    if (!bounded(enemy.hp, enemy.maxHp) || (enemy.hp === 0 && enemy.intent !== null)) {
      throw new Error('적 체력 또는 사망한 적의 예고 오류')
    }
  }
  if (
    !['WON', 'LOST', 'PLAYER'].includes(state.phase) ||
    (state.phase === 'LOST') !== (s.hp === 0) ||
    (state.phase === 'WON') !== state.enemies.every((e) => e.hp === 0)
  ) {
    throw new Error('비정상 전투 단계')
  }
  const piles = [
    ...state.hand,
    ...state.draw,
    ...state.discard,
    ...state.exhaust,
    ...(state.confiscated ?? []),
  ].sort()
  if (
    state.resolving.length ||
    state.hand.length > 9 ||
    state.exhaust.length ||
    piles.length !== uids.length ||
    piles.some((uid, i) => uid !== uids[i] || !state.cards[uid])
  ) {
    throw new Error('실물 카드 보존 또는 소멸 더미 오류')
  }
}

function checkTargets(before: CombatState, events: readonly CombatEvent[]) {
  const dead = new Set(before.enemies.filter((e) => e.hp === 0).map((e) => e.instanceId))
  for (const e of events) {
    if (e.type === 'ACTOR_DEFEATED') {
      if (dead.has(e.target)) throw new Error('중복 사망')
      dead.add(e.target)
    }
    if ((e.type === 'DAMAGE' || e.type === 'ENEMY_ACTED') && (dead.has(e.source) || dead.has(e.target))) {
      throw new Error('사망한 인물의 행동 또는 사망 대상 타격')
    }
  }
}

class SimulationLimit extends Error {}

// A fresh second battle consumes only the chosen command stream, never
// forecasts. Each prefix must reproduce the full state and ordered events.
export function simulateBattle(config: BattleConfig, commands: Command[] = []) {
  let state: CombatState = createBattle(config)
  let mirror: CombatState = createBattle({ ...config })
  const uids = Object.keys(state.cards).sort()
  if (uids.length !== decks[state.config.deck].length || !isDeepStrictEqual(state, mirror)) {
    throw new Error('초기 상태 재현 실패')
  }
  checkState(state, uids)
  let actions = 0
  while (state.phase === 'PLAYER') {
    if (state.turn > 100) throw new SimulationLimit('100턴 초과')
    const command = choose(state)
    commands.push(command)
    if (command.kind === 'END_TURN') actions = 0
    else {
      if (++actions > 100) throw new SimulationLimit('한 턴에 100행동 초과')
      if (command.kind !== 'PLAY') throw new Error('전투실에 없는 명령')
      if (command.target && !state.enemies.some((e) => e.instanceId === command.target && e.hp > 0)) {
        throw new Error('유효하지 않은 대상 선택')
      }
    }
    const result = applyCommand(state, command)
    if (!result.ok) throw new Error(`명령 거부 (${result.error})`)
    const same = applyCommand(mirror, { ...command })
    if (!isDeepStrictEqual(result, same)) throw new Error('명령 재현 결과 불일치')
    checkState(result.state, uids)
    checkTargets(state, result.events)
    state = result.state
    mirror = same.state
  }
  return state
}

export function simulate(seeds: number) {
  const failures: { config: BattleConfig; commands: Command[]; reason: string }[] = []
  const turns: Record<number, number> = {}
  const report = { seeds, battles: 0, passed: 0, errors: 0, timeouts: 0, commands: 0, won: 0, lost: 0, turns }
  for (const deck of Object.keys(decks) as DeckId[]) {
    for (const encounter of Object.keys(encounters) as EncounterId[]) {
      for (let seed = 0; seed < seeds; seed++) {
        const config = { deck, encounter, seed }
        const commands: Command[] = []
        report.battles++
        try {
          const final = simulateBattle(config, commands)
          report.passed++
          report.commands += commands.length
          if (final.phase === 'WON') report.won++
          else report.lost++
          turns[final.turn] = (turns[final.turn] ?? 0) + 1
        } catch (error) {
          failures.push({ config, commands, reason: error instanceof Error ? error.message : String(error) })
          if (error instanceof SimulationLimit) report.timeouts++
          else report.errors++
        }
      }
    }
  }
  return { report, failures }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const seeds = args.length ? Number(args[1]) : 1000
  if (
    args.length &&
    (args.length !== 2 || args[0] !== '--seeds' || !/^\d+$/.test(args[1]) || seeds < 1 || seeds > 2 ** 32)
  ) {
    console.error('사용법  npm run simulate -- --seeds 1000')
    process.exitCode = 1
  } else {
    const { report, failures } = simulate(seeds)
    console.log(JSON.stringify(report, null, 2))
    if (failures.length) {
      mkdirSync('.cache', { recursive: true })
      writeFileSync('.cache/simulation-failures.json', JSON.stringify(failures, null, 2))
      console.error('실패 기록  .cache/simulation-failures.json')
      process.exitCode = 1
    }
  }
}
