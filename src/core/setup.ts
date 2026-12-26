import { isVisitorId, visitors, shell } from '../content/visitors'
import { prepareVisitors } from './visitors'
import { base, decks, encounters, enemies, ruleset, runRuleset, upgrades } from '../content'
import type { BattleConfig, CombatEvent, CombatState, Enemy, LabId, Pile, RunBattleConfig } from './types'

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

function blank(config: CombatState['config'], entryHp: number): CombatState {
  const { encounter, seed, lab } = config
  const roster = encounter === 'EXAM' ? ['teacher' as const] : encounters[encounter]
  const slots = roster.map((id, i): Enemy => {
    const { hp } = enemies[id]
    return {
      id,
      instanceId: 'e' + (i + 1),
      hp: lab === 'PARTS' ? 18 : hp,
      maxHp: hp,
      block: id === 'pollock' ? shell : 0,
      index: lab === 'WALL' && id === 'scooter' ? 1 : 0,
      disrupted: false,
      fallen: false,
      ...(id === 'teacher' ? { note: 0 } : {}),
      intent: isVisitorId(id)
        ? visitors[id].loop[0]
        : id === 'teacher'
          ? 'example'
          : id === 'textbook'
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
      hp: entryHp,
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
  return state
}

export function createBattle(input: CombatState['config']): CombatState & { config: BattleConfig } {
  if (input.encounter === 'EXAM') throw new RangeError('시험은 등반에서만 시작할 수 있습니다.')
  const config = normalize(input)
  const { deck, lab } = config
  const state = blank(config, config.hp ?? base.hp)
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
  prepareVisitors(state)
  return { ...state, config }
}

export function createRunBattle(input: RunBattleConfig): CombatState {
  const { seed, deck, hp, reservedUid, encounter } = input
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('전투 시드 범위 오류')
  if (typeof encounter !== 'string' || (encounter !== 'EXAM' && !Object.hasOwn(encounters, encounter)))
    throw new RangeError('등반 편성 오류')
  if (!Number.isInteger(hp) || hp < 1 || hp > base.maxHp) throw new RangeError('등반 진입 체력 오류')
  if (!Array.isArray(deck) || deck.length < base.draw) throw new RangeError('등반 덱 크기 오류')
  const s = blank({ deck: 'EN', encounter, seed }, hp)
  s.ruleset = runRuleset
  s.runConfig = { deck: [], encounter, hp, seed }
  for (const { uid, id, upgrade } of deck) {
    if (typeof uid !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(uid) || uid in s.cards)
      throw new RangeError('잘못되거나 중복된 실물 ID')
    if (typeof id !== 'string' || !Object.hasOwn(upgrades, id) || (upgrade !== 0 && upgrade !== 1))
      throw new RangeError('등반 카드 또는 강화 오류')
    s.runConfig.deck.push({ uid, id, upgrade })
    s.cards[uid] = { id, upgrade }
    s.draw.push(uid)
  }
  if (reservedUid !== undefined) {
    const index = s.draw.indexOf(reservedUid)
    if (index < 0) throw new RangeError('덱에 없는 예약 실물')
    s.runConfig.reservedUid = reservedUid
    move(s, [], 'draw', 'hand', index)
  }
  shuffle(s, s.draw)
  draw(s, [], base.draw - s.hand.length)
  prepareVisitors(s)
  return s
}
