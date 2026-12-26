// Test-only bridge. No expected value or case identifier reaches the engine.
import {
  applyCommand,
  cards,
  createBattle,
  enemies,
  labConfig,
  type CombatState,
  type Command,
  type EncounterId,
  type ErrorCode,
  type LabId,
  type Move,
  type Student,
} from '../src/core'

type Given = Partial<Student> & {
  lab?: LabId
  encounter?: EncounterId
  hand?: string[]
  draw?: string[]
  discard?: string[]
  moves?: (Move | null)[]
  enemyHp?: number[]
}

export function setup(given: Given): CombatState {
  if (given.lab) return createBattle(labConfig(given.lab, given.hp))
  const { encounter = 'BOOK', hand = [], draw = [], discard = [], moves, enemyHp, ...student } = given
  const s = createBattle({ deck: 'EN', encounter, seed: 20261226 })
  Object.assign(s.student, student)
  s.cards = {}
  s.calls = 0
  s.rngState = s.config.seed
  let serial = 0
  const physical = (id: string) => {
    if (!cards[id]) throw new Error('알 수 없는 원형 ' + id)
    const uid = 'c' + String(++serial).padStart(2, '0')
    s.cards[uid] = { id }
    return uid
  }
  s.hand = hand.map(physical)
  s.draw = draw.map(physical)
  s.discard = discard.map(physical)
  s.enemies.forEach((e, i) => {
    e.hp = enemyHp?.[i] ?? e.hp
    e.intent = e.hp ? (moves?.[i] ?? e.intent) : null
    if (e.intent) {
      const key =
        e.id === 'speaker'
          ? 'listen'
          : e.intent === 'weakRush'
            ? 'rush'
            : e.intent === 'fall'
              ? 'follow'
              : e.intent
      e.index = enemies[e.id].loop.indexOf(key)
      if (e.index < 0) throw new Error('잘못된 시작 예고 ' + key)
      e.fallen = e.intent === 'fall'
    }
  })
  return s
}

export function parse(s: CombatState, step: string): Command {
  if (step === 'END') return { kind: 'END_TURN', rev: s.rev }
  const [play, spend] = step.split('#')
  const [id, target] = play.split('@')
  const uid = s.hand.find((x) => s.cards[x].id === id) ?? 'missing'
  return {
    kind: 'PLAY',
    rev: s.rev,
    uid,
    ...(target !== undefined ? { target } : {}),
    ...(spend !== undefined ? { spend: Number(spend) } : {}),
  }
}

export function runCase(given: Given, steps: string[]) {
  let s = setup(given)
  let error: ErrorCode | null = null
  let rawSum = 0
  let dealt = 0
  let hits = 0
  let dodged = 0
  for (const step of steps) {
    const result = applyCommand(s, parse(s, step))
    if (!result.ok) {
      error = result.error
      break
    }
    s = result.state
    for (const event of result.events) {
      if (event.type === 'DAMAGE' && event.source === 'student') {
        rawSum += event.raw
        dealt += event.damage
        hits++
      }
      if (event.type === 'DODGED' && event.target === 'student') dodged++
    }
  }
  const id = (uid: string) => s.cards[uid].id
  return {
    error,
    ...s.student,
    turn: s.turn,
    phase: s.phase,
    rawSum,
    dealt,
    hits,
    dodged,
    hand: s.hand.map(id),
    draw: s.draw.map(id),
    discard: s.discard.map(id),
    enemyHp: s.enemies.map((e) => e.hp),
    enemyBlock: s.enemies.map((e) => e.block),
    next: s.enemies.map((e) => e.intent),
  }
}
