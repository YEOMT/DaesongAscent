import { describe, expect, test } from 'vitest'
import fixtures from '../docs/brief/fixtures/shuffle.json'
import data from '../docs/brief/fixtures/combat.json'
import { validateContent } from '../src/content'
import {
  applyCommand,
  choices,
  createBattle,
  decks,
  encounters,
  intentInfo,
  labConfig,
  playOptions,
  preview,
  replay,
  type CombatEvent,
  type CombatState,
  type Command,
  type DeckId,
  type EncounterId,
  type ErrorCode,
} from '../src/core'
import { draw } from '../src/core/setup'
import { parse, setup } from './adapter'

function deepFreeze<T>(object: T): T {
  if (object && typeof object === 'object') {
    Object.freeze(object)
    for (const item of Object.values(object)) deepFreeze(item)
  }
  return object
}

function run(s: CombatState, ...steps: string[]) {
  const events: CombatEvent[] = []
  for (const step of steps) {
    const result = applyCommand(s, parse(s, step))
    if (!result.ok) throw new Error(step + ' ' + result.error)
    expect(result.state.rev).toBe(s.rev + 1)
    s = result.state
    events.push(...result.events)
  }
  return { s, events }
}

function rejected(s: CombatState, c: Command, error: ErrorCode) {
  const before = structuredClone(s)
  const result = applyCommand(deepFreeze(s), c)
  expect(result).toEqual({ ok: false, state: before, error, events: [] })
  expect(result.state).toBe(s)
  expect(preview(s, c)).toEqual({ ok: false, error })
}

describe('A01 · 초기화와 셔플', () => {
  test('6덱 × 18편성은 서로 독립적이고 결정적이다', () => {
    let count = 0
    for (const deck of Object.keys(decks) as DeckId[]) {
      for (const encounter of Object.keys(encounters) as EncounterId[]) {
        const config = { deck, encounter, seed: 0 }
        const s = createBattle(config)
        expect(s).toEqual(createBattle(config))
        expect(s).toMatchObject({ rev: 0, turn: 1, phase: 'PLAYER', calls: 10 })
        expect(s.hand).toHaveLength(5)
        expect(new Set([...s.hand, ...s.draw]).size).toBe(11)
        expect(Object.values(s.cards).map((c) => c.id)).toEqual(decks[deck])
        expect(s.enemies.map((e) => e.id)).toEqual(encounters[encounter])
        expect(s.enemies.map((e) => e.hp)).toEqual(s.enemies.map((e) => e.maxHp))
        count++
      }
    }
    expect(Object.keys(data.encounters)).toHaveLength(4)
    expect(count).toBe(108)
  })
  test.each(fixtures)('시드 $seed', ({ seed, hand, draw, calls, rngState }) => {
    const s = createBattle({ deck: 'EN', encounter: 'BOOK', seed })
    expect(s).toMatchObject({ hand, draw, calls, rngState })
  })
  test('고정 실험은 선점한 5장의 첫 실물을 제외하고 섞는다', () => {
    for (const lab of ['WALL', 'PARTS', 'THRESHOLD'] as const) {
      const s = createBattle(labConfig(lab))
      expect(s.hand.slice(3)).toEqual(['c01', 'c04'])
      expect(s.draw).toHaveLength(6)
      expect(s.calls).toBe(5)
      expect(s.hand.map((uid) => s.cards[uid].id)).toEqual(
        {
          WALL: ['TE03', 'EN02', 'EN03', 'BA01', 'BA02'],
          PARTS: ['TE02', 'TE01', 'TE04', 'BA01', 'BA02'],
          THRESHOLD: ['SC01', 'PE02', 'PE03', 'BA01', 'BA02'],
        }[lab],
      )
    }
  })
  test('시드와 고정 설정의 경계를 확인한다', () => {
    for (const seed of [-1, 2 ** 32, NaN, 0.5]) {
      expect(() => createBattle({ deck: 'EN', encounter: 'BOOK', seed })).toThrow()
    }
    expect(() => createBattle({ ...labConfig('THRESHOLD'), hp: 44 })).toThrow()
    expect(() => createBattle({ ...labConfig('WALL'), seed: 9 })).toThrow()
    expect(() => createBattle({ deck: 'EN', encounter: 'BOOK', seed: 1, hp: 12 })).toThrow()
  })
})

describe('A02 · 거부 순서와 불변성', () => {
  test('사용한 실물 재전송, 같은 턴의 오래된 입력과 전투 종료 후 입력', () => {
    const start = setup({ hand: ['BA01', 'BA01'] })
    const old = parse(start, 'BA01@e1')
    const { s } = run(start, 'BA01@e1')
    rejected(s, old, 'STALE')
    rejected(s, { ...old, rev: s.rev }, 'NOT_IN_HAND')
    const next = run(s, 'END').s
    rejected(next, parse(s, 'END'), 'STALE')
    const won = run(setup({ lab: 'PARTS' }), 'TE02@e1#2').s
    rejected(won, old, 'PHASE')
    expect(() => replay(won.config, [parse(start, 'END'), old])).toThrow(/STALE/)
  })
  test('대상 → 선택량 → 정신력 → 체력 → 고유 조건', () => {
    const s = setup({ hand: ['TE02', 'EN03', 'SC01'], hp: 1, energy: 0 })
    rejected(s, parse(s, 'TE02@e2#2'), 'TARGET')
    rejected(s, parse(s, 'TE02@e1#2'), 'CHOICE')
    rejected(s, parse(s, 'EN03@e1'), 'ENERGY')
    rejected(s, parse(s, 'SC01@e1'), 'ENERGY')
    const b = setup({ hand: ['SC02', 'BA02'] })
    rejected(b, parse(b, 'SC02@e1'), 'TARGET')
    rejected(b, { kind: 'PLAY', rev: 0, uid: 'c02', target: undefined }, 'TARGET')
  })
})

describe('A03 · 더미 보존', () => {
  test('손패 9장이면 버림 더미에 손대지 않는다', () => {
    const s = setup({ hand: Array(9).fill('BA01'), discard: ['BA02', 'BA02'] })
    const before = structuredClone(s)
    const events: CombatEvent[] = []
    draw(s, events, 3)
    expect(s).toEqual(before)
    expect(events).toEqual([])
  })
  test('빈 더미, 한 장 재순환과 소멸 실물', () => {
    const s = setup({ hand: ['PE01'], discard: ['BA02'] })
    s.cards.c01.exhaust = true
    const one = run(s, 'PE01@e1')
    expect(one.s).toMatchObject({
      calls: 0,
      hand: ['c02'],
      exhaust: ['c01'],
      discard: [],
      resolving: [],
    })
    expect(one.events.filter((e) => e.type === 'SHUFFLE')).toHaveLength(1)
    const empty = run(setup({ hand: ['PE01'] }), 'PE01@e1')
    expect(empty.s.student.runDrawUsed).toBe(true)
    expect(empty.s.hand).toEqual([])
    expect(empty.events.some((e) => e.type === 'SHUFFLE')).toBe(false)
    expect(run(setup({}), 'END').s).toMatchObject({ turn: 2, hand: [], calls: 0 })
  })
  test('뽑기 마지막 한 장을 뽑는 즉시 셔플하지 않는다', () => {
    const s = setup({ hand: ['EN01'], draw: ['BA02'], discard: ['BA01', 'BA02'] })
    const after = run(s, 'EN01@e1').s
    expect(after).toMatchObject({ draw: [], discard: ['c03', 'c04', 'c01'], hand: ['c02'], calls: 0 })
    const next = run(after, 'END').s
    expect(next.calls).toBe(3)
    expect([...next.hand].sort()).toEqual(Object.keys(s.cards))
  })
})

test('A04 · 100회 미리보기 후에도 같은 실제 드로우와 체력·방어·피해 결과', () => {
  const s = deepFreeze(
    setup({
      hand: ['EN01'],
      discard: ['SC01', 'TE04', 'PE03'],
      moves: ['rush', 'echo'],
      encounter: 'BROADCAST',
      block: 15,
    }),
  )
  const command = parse(s, 'EN01@e2')
  const expected = applyCommand(s, command)
  const forecast = preview(s, command)
  if (!forecast.ok) throw new Error(forecast.error)
  for (let i = 0; i < 100; i++) expect(preview(s, command)).toEqual(forecast)
  expect(JSON.stringify(forecast)).not.toMatch(/c0\d|SC01|TE04|PE03|uid|seed|rngState|calls|discard/)
  expect(s.calls).toBe(0)
  const actual = applyCommand(s, command)
  expect(actual).toEqual(expected)
  expect(actual.state.calls).toBe(2)
  expect(forecast).toMatchObject({
    student: actual.state.student,
    enemies: actual.state.enemies,
    drawCount: 1,
    dealt: 6,
    cost: 1,
    hpCost: 0,
    loss: 9,
  })
  const end = preview(actual.state, parse(actual.state, 'END'))
  const final = run(actual.state, 'END').s
  expect(end).toMatchObject({
    incoming: forecast.incoming,
    student: final.student,
    finalHp: forecast.finalHp,
  })
  expect(forecast.finalHp).toBe(final.student.hp)
})

describe('A05 · 소비량은 생략과 0을 구별한다', () => {
  test.each(['TE02@e1', 'SC03'])('%s 허용 범위와 형식', (step) => {
    const s = setup({ hand: [step.slice(0, 4)], heat: 2, parts: 2 })
    const c = parse(s, step)
    if (c.kind !== 'PLAY') throw new Error()
    rejected(s, c, 'CHOICE')
    for (const spend of [-1, 1.5, '1', NaN, null, undefined, 3, Infinity, true]) {
      rejected(s, { ...c, spend: spend as number }, 'CHOICE')
    }
    expect(applyCommand(s, { ...c, spend: 0 }).ok).toBe(true)
    expect(choices(s, c.uid)).toEqual(step === 'SC03' ? [0, 1] : [0, 1, 2])
    const noResource = setup({ hand: [step.slice(0, 4)] })
    expect(choices(noResource, c.uid)).toEqual([0])
    rejected(noResource, { ...c, spend: 1 }, 'CHOICE')
  })
  test('소비 불가 카드와 순서 보장', () => {
    const s = setup({ hand: ['BA01', 'TE02'], encounter: 'BROADCAST', parts: 1 })
    rejected(s, parse(s, 'BA01@e1#0'), 'CHOICE')
    expect(playOptions(s)).toEqual(
      ['BA01@e1', 'BA01@e2', 'TE02@e1#0', 'TE02@e1#1', 'TE02@e2#0', 'TE02@e2#1'].map((step) =>
        parse(s, step),
      ),
    )
  })
})

describe('A06 · 사망은 한 번만 확정한다', () => {
  test('앞 적 제거 시 슬롯 보존, 예약된 복제만 취소', () => {
    const s = setup({
      hand: ['BA01', 'BA01'],
      encounter: 'BROADCAST',
      enemyHp: [9, 24],
      moves: ['rush', 'echo'],
    })
    const first = run(s, 'BA01@e1')
    expect(first.s.enemies[1].instanceId).toBe('e2')
    expect(first.events.filter((e) => e.type === 'ACTOR_DEFEATED').map((e) => e.target)).toEqual(['e1'])
    expect(intentInfo(first.s, first.s.enemies[1]).label).toContain('취소')
    rejected(first.s, parse(first.s, 'BA01@e1'), 'TARGET')
    const next = run(first.s, 'END')
    expect(next.s.student.hp).toBe(80)
    expect(next.s.enemies[1].intent).toBe('noise')
    expect(next.events).toContainEqual(expect.objectContaining({ type: 'ENEMY_ACTED', cancelled: true }))
  })
  test('광역 동시 처치와 연타 첫 타 처치', () => {
    const aoe = run(setup({ hand: ['SC02'], encounter: 'BROADCAST', enemyHp: [3, 4] }), 'SC02')
    const multi = run(setup({ hand: ['PE04'], enemyHp: [1] }), 'PE04@e1')
    for (const { s, events } of [aoe, multi]) {
      expect(events.filter((e) => e.type === 'ACTOR_DEFEATED').map((e) => e.target)).toEqual(
        s.enemies.map((e) => e.instanceId),
      )
      expect(events.filter((e) => e.type === 'DAMAGE')).toHaveLength(s.enemies.length)
      expect(events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
      expect(events.at(-1)).toMatchObject({ type: 'BATTLE_ENDED', phase: 'WON' })
      expect(s.discard).toEqual(['c01'])
      expect(s.resolving).toEqual([])
    }
  })
  test('처치 직후 후속 드로우와 적 단계의 나머지 행동 차단', () => {
    const win = run(setup({ hand: ['EN01'], draw: ['TE02'], enemyHp: [1] }), 'EN01@e1')
    const lose = run(setup({ hp: 1, encounter: 'BROADCAST', hand: ['BA02'], moves: ['rush', 'echo'] }), 'END')
    expect(win.s.draw).toEqual(['c02'])
    expect(lose.s).toMatchObject({ turn: 1, phase: 'LOST', hand: [], discard: ['c01'] })
    expect(lose.events.filter((e) => e.type === 'DAMAGE')).toHaveLength(1)
    expect(lose.events.filter((e) => e.type === 'ACTOR_DEFEATED')).toHaveLength(1)
    expect(lose.events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
    expect(lose.events.some((e) => e.source === 'e2' || e.type === 'DRAW')).toBe(false)
  })
})

test('A07 · 증폭 가능한 직접 방어만 두 번 나눠 증폭', () => {
  const s = setup({ energy: 9, hand: ['BA02', 'EN02', 'TE01', 'EN02', 'EN03'] })
  const first = run(s, 'BA02', 'EN02').s
  expect(first.student).toMatchObject({ block: 16, amplifiable: 0 })
  rejected(first, parse(first, 'EN02'), 'CONDITION')
  const second = run(first, 'TE01', 'EN02').s
  expect(second.student).toMatchObject({ block: 28, amplifiable: 0 })
  const released = run(second, 'EN03@e1').s
  expect(released.enemies[0].hp).toBe(4)
  expect(released.student).toMatchObject({ block: 0, amplifiable: 0 })
  expect(run(second, 'END').s.student).toMatchObject({ hp: 80, block: 0, amplifiable: 0 })
})

describe('A08 · 턴 경계와 상태 수명', () => {
  test('학생 자원, 열, 적 방어와 예고', () => {
    const start = setup({ hand: ['PE01', 'EN04', 'PE02'], heat: 3, parts: 2, moves: ['close'] })
    const s = run(start, 'PE01@e1', 'EN04', 'PE02').s
    expect(s.student).toMatchObject({ momentum: 1, primed: true, dodge: 1, runDrawUsed: true })
    const next = run(s, 'END').s
    expect(next.student).toMatchObject({
      momentum: 0,
      primed: false,
      dodge: 0,
      runDrawUsed: false,
      block: 0,
      parts: 2,
      energy: 4,
      heat: 0,
    })
    expect(next.played).toEqual([])
    expect(next.enemies[0]).toMatchObject({ intent: 'flip', block: 10 })
    expect(next.enemies[0]).not.toHaveProperty('energy')
    const last = run(next, 'END').s
    expect(last.student).toMatchObject({ energy: 5, hp: 72, parts: 2 })
    expect(last.enemies[0]).toMatchObject({ intent: 'read', block: 0 })
    expect(createBattle(start.config).student).toEqual({
      hp: 80,
      maxHp: 80,
      energy: 5,
      parts: 0,
      heat: 0,
      momentum: 0,
      primed: false,
      dodge: 0,
      runDrawUsed: false,
      block: 0,
      amplifiable: 0,
    })
  })
  test('방해 중첩 금지, 약한 돌진과 복제의 독립적 방해', () => {
    const start = setup({ encounter: 'BROADCAST', hand: ['BA03', 'BA03'] })
    const charged = run(start, 'BA03@e1', 'BA03@e1', 'END').s
    expect(charged.enemies.map((e) => e.intent)).toEqual(['weakRush', 'echo'])
    const disrupted = run(charged, 'BA03@e1', 'BA03@e2').s
    expect(disrupted.enemies.map((e) => intentInfo(disrupted, e).hits)).toEqual([[4], [0]])
    const final = run(disrupted, 'END').s
    expect(final.student.hp).toBe(72)
    expect(final.enemies.every((e) => !e.disrupted)).toBe(true)
  })
  test('방어·보조에 배율 보존, 두 타를 모두 강화한 뒤 소진', () => {
    const start = setup({ hand: ['PE02', 'TE01', 'PE04'], momentum: 2 })
    const { s, events } = run(start, 'PE02', 'TE01', 'PE04@e1')
    expect(s.student).toMatchObject({ primed: false, momentum: 0, block: 6 })
    expect(events.filter((e) => e.type === 'DAMAGE').map((e) => e.raw)).toEqual([16, 16])
  })
})

describe('A13 · 잘못된 콘텐츠를 로드 전에 거절', () => {
  test('카드, 연산자, 대상, 숫자, 문구, 적 정의는 원형 ID로 진단', () => {
    const cases: [string, (input: typeof data) => void][] = [
      [
        'XX01',
        (x) => {
          x.decks.EN[0] = 'XX01'
        },
      ],
      [
        'BA01',
        (x) => {
          x.cards[0].ops = [['unknown', 1]]
        },
      ],
      [
        'BA01',
        (x) => {
          x.cards[0].ops = [['hit', 1, 2]]
        },
      ],
      [
        'BA01',
        (x) => {
          x.cards[0].target = 'all'
        },
      ],
      [
        'BA01',
        (x) => {
          x.cards[0].cost = -1
        },
      ],
      [
        'BA01',
        (x) => {
          x.cards[0].ops[0][1] = 1.5
        },
      ],
      [
        'BA01',
        (x) => {
          x.cards[0].text = '피해 10.'
        },
      ],
      [
        'textbook',
        (x) => {
          x.enemies[0].moves.read = [-10]
        },
      ],
      [
        'speaker',
        (x) => {
          x.enemies[2].moves.echo = 'arbitrary(code)'
        },
      ],
    ]
    for (const [id, mutate] of cases) {
      const input = structuredClone(data)
      mutate(input)
      expect(() => validateContent(input)).toThrow('fixtures/combat.json [' + id + ']')
    }
  })
})
