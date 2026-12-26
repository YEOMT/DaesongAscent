import { base, decks, encounters, enemies, ruleset } from '../content'
import type { BattleConfig, CombatEvent, CombatState, Enemy, LabId, Pile } from './types'

const scenarios = {
  WALL: { deck: 'BRIDGE', encounter: 'BROADCAST', hand: ['TE03', 'EN02', 'EN03', 'BA01', 'BA02'] },
  THRESHOLD: { deck: 'LIMIT', encounter: 'BROADCAST', hand: ['SC01', 'PE02', 'PE03', 'BA01', 'BA02'] },
  PARTS: { deck: 'TE', encounter: 'BOOK', hand: ['TE02', 'TE01', 'TE04', 'BA01', 'BA02'] },
} as const

export function labConfig(lab: LabId, hp = 45): BattleConfig {
  if (!Object.hasOwn(scenarios, lab) || (lab === 'THRESHOLD' && hp !== 45 && hp !== 46)) {
    throw new RangeError('실험 설정이 올바르지 않습니다.')
  }
  const { deck, encounter } = scenarios[lab]
  return { deck, encounter, seed: 20261226, lab, ...(lab === 'THRESHOLD' ? { hp } : {}) }
}

function normalize({ deck, encounter, seed, lab, hp }: BattleConfig): BattleConfig {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('시드 범위 오류')
  if (!Object.hasOwn(decks, deck) || !Object.hasOwn(encounters, encounter))
    throw new RangeError('덱·편성 오류')
  if (lab !== undefined) {
    const expected = labConfig(lab, hp)
    if (
      deck !== expected.deck ||
      encounter !== expected.encounter ||
      seed !== expected.seed ||
      (lab !== 'THRESHOLD' && hp !== undefined)
    )
      throw new RangeError('고정 실험 설정 불일치')
    return expected
  }
  if (hp !== undefined) throw new RangeError('일반 전투의 시작 체력은 고정입니다.')
  return { deck, encounter, seed }
}

// The only consumer of combat randomness. Mutates only the new working state.
function shuffle(s: CombatState, pile: string[]) {
  for (let i = pile.length - 1; i > 0; --i) {
    s.rngState = (Math.imul(1664525, s.rngState) + 1013904223) >>> 0
    s.calls++
    const j = Math.floor((s.rngState / 4294967296) * (i + 1))
    const temp = pile[i]
    pile[i] = pile[j]
    pile[j] = temp
  }
}

const owner = { source: 'student', target: 'student' }
export function move(s: CombatState, events: CombatEvent[], from: Pile, to: Pile, index = 0) {
  const [uid] = s[from].splice(index, 1)
  s[to].push(uid)
  events.push({ type: 'CARD_MOVED', ...owner, from, to, uid, cardId: s.cards[uid].id })
  return uid
}

export function draw(s: CombatState, events: CombatEvent[], amount: number) {
  for (let i = 0; i < amount && s.hand.length < base.handLimit; i++) {
    if (!s.draw.length) {
      if (!s.discard.length) break
      shuffle(s, s.discard)
      events.push({ type: 'SHUFFLE', ...owner, count: s.discard.length })
      while (s.discard.length) move(s, events, 'discard', 'draw')
    }
    const uid = move(s, events, 'draw', 'hand')
    events.push({ type: 'DRAW', ...owner, uid, cardId: s.cards[uid].id })
  }
}

export function createBattle(input: BattleConfig): CombatState {
  const config = normalize(input)
  const { deck, encounter, seed, lab } = config
  const slots = encounters[encounter].map((id, i): Enemy => {
    const { hp } = enemies[id]
    return {
      id,
      instanceId: 'e' + (i + 1),
      hp: lab === 'PARTS' ? 18 : hp,
      maxHp: hp,
      block: 0,
      index: lab === 'WALL' && id === 'scooter' ? 1 : 0,
      disrupted: false,
      fallen: false,
      intent:
        id === 'textbook'
          ? 'read'
          : id === 'scooter'
            ? lab === 'WALL'
              ? 'rush'
              : 'charge'
            : lab === 'WALL'
              ? 'echo'
              : 'noise',
    }
  })
  const state: CombatState = {
    config,
    schemaVersion: 1,
    ruleset,
    rngState: seed,
    calls: 0,
    rev: 0,
    turn: 1,
    phase: 'PLAYER',
    enemies: slots,
    student: {
      hp: config.hp ?? base.hp,
      maxHp: base.maxHp,
      energy: base.energy,
      block: 0,
      amplifiable: 0,
      dodge: 0,
      parts: lab === 'PARTS' ? 2 : 0,
      heat: 0,
      momentum: 0,
      primed: false,
      runDrawUsed: false,
    },
    cards: {},
    hand: [],
    draw: [],
    discard: [],
    exhaust: [],
    resolving: [],
    played: [],
  }
  decks[deck].forEach((id, i) => {
    const uid = 'c' + String(i + 1).padStart(2, '0')
    state.cards[uid] = { id }
    state.draw.push(uid)
  })
  if (lab) {
    for (const id of scenarios[lab].hand) {
      const index = state.draw.findIndex((uid) => state.cards[uid].id === id)
      if (index < 0) throw new Error(`fixtures/combat.json [${id}] ${lab} 실험 카드 누락`)
      move(state, [], 'draw', 'hand', index)
    }
  }
  shuffle(state, state.draw)
  if (!lab) draw(state, [], base.draw)
  return state
}
