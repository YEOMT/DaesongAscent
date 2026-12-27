import { describe, test, expect } from 'vitest'
import {
  createRunBattle,
  applyCommand,
  validate,
  playOptions,
  replayRunBattle,
  face06,
  cardFace,
  cardDetails,
  choiceInfo,
  currentIntent,
  battleCard,
  cost06,
  exchangeOptions06,
  effectiveCard,
  subjects06,
  runRuleset06,
  runRuleset05,
  type Command,
  type CombatState,
  type PlayCommand,
  type RunBattleConfig,
  type Subject06,
} from '../src/core'
import { advanceExam06, startExam06, solve06 } from '../src/core/exam06'
import { pairs06 } from '../src/content/advanced'
import { fusionByPair, pairId06, roster06 } from '../src/content/catalog06'
import cards from '../src/data06/cards06.json'
import fusion from '../src/data06/pairs06.json'

function battle(ids: string[], overrides: Partial<RunBattleConfig> = {}) {
  const deck = ids.slice()
  while (deck.length < 5) deck.push('BA02')
  const enrolled = overrides.enrolled ?? ['MA', 'AR']
  return createRunBattle({
    ruleset: runRuleset06,
    seed: 3,
    hp: 80,
    period: 60,
    encounter: 'EXAM',
    enrolled,
    subject: enrolled.at(-1),
    deck: deck.map((id, i) => ({ id: id.replace('+', ''), upgrade: id.endsWith('+') ? 1 : 0, uid: 'c' + i })),
    ...overrides,
  })
}
const fixture = ['MA04', 'AR03', 'BA01', 'BA02', 'MA01']
const snapshot = (s: CombatState) => JSON.parse(JSON.stringify(s))
function resolve(s: CombatState, c: Command) {
  const before = snapshot(s)
  const result = applyCommand(s, c)
  if (!result.ok) throw Error(JSON.stringify(c) + ' · ' + result.error)
  expect(s).toEqual(before)
  expect(result.state).toEqual(snapshot(result.state))
  return result
}
function play(s: CombatState, i: number, options: Partial<PlayCommand> = {}) {
  const uid = 'c' + i
  const cmd = playOptions(s, uid).find((c) =>
    Object.entries(options).every(([k, v]) => c[k as keyof PlayCommand] === v),
  )
  if (!cmd) throw Error('명령 없음 ' + s.cards[uid].id)
  return cmd
}
const use = (s: CombatState, i: number, options?: Partial<PlayCommand>) =>
  resolve(s, play(s, i, options)).state
const combo = (s: CombatState, ...order: number[]) => order.reduce((b, i) => use(b, i), s)
const end = (s: CombatState) => resolve(s, { kind: 'END_TURN', rev: s.rev }).state
const hits = (s: CombatState) => s.enemies.map((e) => currentIntent(s, e).hits)
const next = (s: CombatState, c: Command) => resolve(s, c).state
const cross = (s: CombatState) => s.festival!.exam!.crossed
const phase = (s: CombatState) => s.festival!.exam!.phase

describe('축제 카드', () => {
  test('40종과 강화판·13개 융합의 실제 수치, 구판 차단, 원형 대응', () => {
    expect(Object.keys(pairs06)).toHaveLength(28)
    const expected = [
      5, 13, 6, 5, 13, 12, 8, 5, 2, 7, 13, 1, 6, 11, 8, 3, 8, 9, 20, 4, 8, 8, 8, 8, 13, 3, 4, 10, 9, 9, 9, 12,
      15, 13, 5, 5, 2, 14, 10, 16,
    ]
    for (const [index, { id }] of cards.entries()) {
      const original = effectiveCard(id, 0, undefined, runRuleset06).ops[0]
      const improved = effectiveCard(id, 1, undefined, runRuleset06).ops[0]
      expect(
        improved.filter((v, i) => original[i] !== v),
        id,
      ).toEqual([expected[index]])
    }
    expect(Object.keys(fusionByPair)).toHaveLength(28)
    expect(fusionByPair[pairId06('KO', 'MA')]).toBe('MA_KO')
    expect(fusionByPair[pairId06('AR', 'MA')]).toBe('MA_AR')
    for (const row of [...cards, ...fusion]) {
      const id = row.id
      expect(() => effectiveCard(id, 0, undefined, runRuleset05)).toThrow()
      for (const level of id.includes('_') ? ([0] as const) : ([0, 1] as const)) {
        const s = battle([id + (level ? '+' : '')])
        const face = face06(s, 'c0')
        const info = choiceInfo(s, 'c0')
        expect(cardDetails(id, level, runRuleset06).formula).toBeTruthy()
        expect(cardFace(s, 'c0').card.name).toBe(row.displayName)
        expect(info.legal, id).toBe(true)
        const c = play(s, 0)
        const { state, events } = resolve(s, c)
        expect(
          events.flatMap((e) => (e.type === 'DAMAGE' ? [e.raw] : [])),
          id,
        ).toEqual([...face.hits, ...face.all])
        expect(state.student.block, id).toBe(face.block)
        expect(state.festival?.paid).toBe(row.cost)
        expect(replayRunBattle(s.runConfig!, [c])).toEqual(state)
        expect(state.festival?.roles).toHaveLength(1)
        if (!state.festival!.pending)
          expect(state.exhaust.includes('c0'), id).toBe(
            ['MA04', 'MA09', 'MA12', 'MA20', 'AR06', 'AR14', 'AR15', 'AR17', 'AR20'].includes(id),
          )
      }
    }
  })

  test('고정 손패 152개 순서. 29 체력의 적, 방어 17과 체력 4, 방어 21의 경계', () => {
    const s = battle(fixture, { hp: 4, encounter: 'RUSH', period: 4 })
    s.enemies[0].hp = 30
    s.enemies[0].intent = 'rush'
    s.enemies[0].index = 1
    // The test compares the specified 21 hit to the real post-play armour.
    // The lab scooter normally hits for 20, so use the live grade on turn 7
    // (15 + pressure 6) for the separate end-turn check below.
    let count = 0
    function walk(b: CombatState) {
      count++
      for (const c of playOptions(b)) {
        const r = applyCommand(b, c)
        if (r.ok) walk(r.state)
      }
    }
    walk(s)
    expect(count).toBe(152)
    const grade = battle(fixture, { hp: 4, period: 80, encounter: 'EXAM' })
    grade.turn = 7
    grade.enemies[0].hp = 30
    grade.enemies[0].intent = 'grade'
    grade.enemies[1].hp = 0
    grade.enemies[1].intent = null
    grade.festival!.exam = { phase: 'grade', order: ['MA'], crossed: [], solved: false }
    expect(hits(grade)[0]).toEqual([21])
    for (const [order, damage, guard] of [
      [[0, 1, 2, 4], 29, 9],
      [[0, 1, 3, 4], 22, 17],
      [[0, 3, 1, 4], 14, 21],
    ] as const) {
      const ready = combo(grade, ...order)
      expect(ready.enemies[0].hp).toBe(30 - damage)
      expect(ready.student.block).toBe(guard)
      expect(end(ready).student.hp).toBe(guard === 21 ? 4 : 0)
    }
    grade.enemies[0].hp = 29
    expect(combo(grade, 0, 1, 2, 4).phase).toBe('WON')
  })

  test('수열은 기본 비용, 절약과 교사 판정은 확정 지불 시점만 본다', () => {
    const s = battle(['MA04', 'MA03', 'MA06', 'MA01', 'MA02'])
    const first = combo(s, 0, 1)
    expect(cost06(first, 'c2')).toEqual({ base: 2, paid: 1 })
    expect(battleCard(first, 'c2').cost).toBe(1)
    expect(face06(first, 'c2').block).toBe(13)
    expect(battleCard(first, 'c4').target).toBe('self')
    const ready = use(first, 2)
    expect(ready.festival).toMatchObject({ length: 3, end: 2, paid: 2, saved: 1, previous: 2 })
    expect(face06(ready, 'c3').hits).toEqual([19])
    const paid = use(ready, 3)
    expect(paid.festival).toMatchObject({ length: 0, previous: 2, paid: 4, saved: 1 })
    expect(paid.student.block).toBe(17)
    expect(battleCard(paid, 'c4').target).toBe('one')
    const refunded = combo(
      battle(['MA04', 'MA03', 'MA06', 'MA01', 'MA02'], { relics: ['R31', 'R33'] }),
      0,
      1,
      2,
      3,
    )
    expect(refunded.student.energy).toBe(2)
    expect(refunded.student.block).toBe(22)
    expect(refunded.festival?.paid).toBe(4)
  })

  test('중복 예약·초과 할인·수열 보전과 결산 예외', () => {
    const s = battle(['MA03', 'MA03', 'MA17', 'MA05', 'MA06'], { relics: ['R32'] })
    const ready = combo(s, 0, 1, 2)
    expect(ready.festival?.tickets).toEqual(['MA03', 'MA17'])
    expect(use(ready, 3).festival).toMatchObject({ paid: 3, saved: 2, tickets: [] })
    const b = battle(['MA04', 'MA03', 'MA07', 'MA06', 'MA01'], { relics: ['R32', 'R31'] })
    const saved = combo(b, 0, 1, 2)
    expect(saved.festival).toMatchObject({ length: 2, end: 1 })
    expect(saved.advanced?.usedRelics).toEqual(['R32'])
    expect(use(saved, 3).festival?.length).toBe(3)
    expect(use(saved, 3).advanced?.usedRelics).toContain('R31')
    expect(combo(b, 0, 1, 4).advanced?.usedRelics).not.toContain('R32')
    const deep = combo(battle(['MA12', 'MA17', 'MA19', 'MA19']), 0, 1)
    expect(cost06(deep, 'c2')).toEqual({ base: 3, paid: 0 })
    expect(use(deep, 2).festival).toMatchObject({ saved: 3, paid: 1, end: 3 })
  })

  test('뽑은 뒤의 지정은 지불·셔플·직접 사용을 반복하지 않고 복원한다', () => {
    for (const id of ['MA09', 'MA16', 'AR07']) {
      const s = battle([id, 'BA02', 'BA02', 'BA01', 'BA01', 'BA02', 'BA02'], { reservedUids: ['c0'] })
      const c = play(s, 0),
        a = next(s, c)
      expect(a.festival?.pending?.kind).toBe(id)
      expect(a.resolving).toEqual(['c0'])
      expect(a.festival?.paid).toBe(1)
      expect(a.hand).toHaveLength(id === 'MA16' ? 6 : 5)
      expect(validate(a, { ...c, rev: a.rev })).toBeTruthy()
      expect(validate(a, { kind: 'END_TURN', rev: a.rev })).toBeTruthy()
      const uid = a.hand.at(-1)!
      const choice: Command =
        id === 'AR07' ? { kind: 'PAINT', rev: a.rev, color: 'BLOCK' } : { kind: 'CHOOSE', rev: a.rev, uid }
      const b = resolve(a, choice)
      expect(b.events.some((e) => e.type === 'CARD_PLAYED' || e.type === 'DRAW')).toBe(false)
      expect(b.state.resolving).toHaveLength(0)
      expect(b.state.student.energy).toBe(4)
      expect(b.state.played).toEqual(['c0'])
      expect(replayRunBattle(s.runConfig!, [c, choice])).toEqual(b.state)
      if (id === 'MA09') expect(cost06(b.state, uid).paid).toBe(cost06(a, uid).base - 1)
      if (id === 'MA16') expect(b.state.discard).toContain(uid)
      if (id === 'AR07') expect(b.state.festival?.color).toBe('BLOCK')
    }
  })

  test('물감 보존과 실제 역할 분리. 밑색 등록은 한 번만, 빈 색은 그대로', () => {
    const s = battle(['BA02', 'AR06', 'BA01', 'AR03', 'AR07', 'AR07'], {
      reservedUids: ['c0', 'c1', 'c2', 'c3', 'c4'],
      relics: ['R34', 'R35'],
    })
    expect(use(s, 1).festival?.color).toBeUndefined()
    const preserved = combo(s, 0, 1)
    expect(preserved.festival).toMatchObject({ color: 'BLOCK', preserve: 1 })
    expect(use(preserved, 4).festival?.pending).toBeUndefined()
    const red = use(preserved, 2)
    expect(red.festival?.color).toBe('BLOCK')
    expect(red.festival?.roles.at(-1)).toBe('ATTACK')
    expect(face06(red, 'c3').block).toBe(13)
    const printed = use(red, 3)
    expect(printed.student.block).toBe(21)
    expect(printed.advanced?.usedRelics).toEqual(['R35'])
    const n = battle(['AR01', 'AR17', 'AR_TE', 'AR13', 'AR11'], { relics: ['R36'], effects: { energy: 1 } })
    n.student.parts = 1
    const kept = combo(n, 0, 1, 2)
    expect(kept.festival).toMatchObject({ color: 'ATTACK', preserve: 1 })
    const next = end(use(kept, 3))
    expect(next.festival).toMatchObject({ color: 'ATTACK', preserve: 0, roles: [] })
    expect(next.advanced?.usedRelics).not.toContain('R36')
    const carry = end(use(n, 0))
    expect(carry.festival?.color).toBe('ATTACK')
    expect(carry.advanced?.usedRelics).toEqual(['R36'])
  })

  test('황금비·수열 결산·원고·융합의 경계', () => {
    const s = battle(['MA09', 'AR03', 'MA_AR', 'MA_KO', 'BA02'])
    const discounted = next(use(s, 0), { kind: 'CHOOSE', rev: 1, uid: 'c1' })
    const one = use(discounted, 1)
    expect(one.festival).toMatchObject({ previous: 1, paid: 1, saved: 1 })
    expect(face06(one, 'c2')).toMatchObject({ hits: [16], block: 8 })
    const tail = combo(battle(['MA04', 'AR03', 'MA_MU']), 0, 1, 2)
    expect(tail.festival).toMatchObject({ length: 1, end: 1, previous: 2 })
    expect(tail.enemies[0].hp).toBe(131)
    expect(use(battle(['MA_MU']), 0).festival?.length).toBe(0)
    const ko = battle(['MA04', 'AR03', 'MA_KO', 'AR_KO'], { enrolled: ['MA', 'AR', 'KO'] })
    ko.advanced!.manuscript = { kind: 'ATTACK', value: 14, saved: 'pending' }
    const input = combo(ko, 0, 1)
    expect(face06(input, 'c2').hits).toEqual([19])
    expect(use(input, 2).advanced?.manuscript).toEqual(ko.advanced!.manuscript)
    const pre = battle(['MA_EN', 'MA_SC', 'MA_TE', 'MA_PE'])
    pre.festival!.length = 2
    pre.student.block = 7
    pre.student.heat = 3
    expect(face06(pre, 'c0')).toMatchObject({ hits: [8], block: 10 })
    expect(face06(pre, 'c1').hits).toEqual([5, 5, 5, 5])
    expect(use(pre, 1).student.heat).toBe(1)
    expect(use(pre, 2).student.parts).toBe(2)
    pre.festival!.length = 1
    pre.student.momentum = 1
    expect(face06(pre, 'c3').hits).toEqual([17])
    expect(use(pre, 3).student.momentum).toBe(0)
  })
})

describe('축제 교사', () => {
  test('수학·미술의 세 단독 시험은 둘째 턴만 채점한다', () => {
    for (const [period, hit, fail] of [
      [20, 8, 16],
      [40, 10, 20],
      [60, 12, 26],
    ] as const) {
      const i = period / 20 - 1
      for (const subject of ['MA', 'AR'] as const) {
        const s = battle(fixture, { period, enrolled: [subject] })
        expect(s.enemies[0].maxHp).toBe([116, 132, 150][i])
        expect(hits(s)).toEqual([[subject === 'MA' ? 6 + i : 7 + i]])
        const second = end(s)
        expect(hits(second)).toEqual([[subject === 'MA' ? 8 + i : 5 + 2 * i]])
        const ready = combo(second, 3, 4)
        expect(hits(ready)).toEqual(hits(second))
        expect(hits(end(ready))).toEqual([[hit]])
        expect(hits(end(second))).toEqual([[fail]])
        expect(hits(end(end(ready)))).toEqual(hits(s))
      }
    }
  })
  test('실습은 각 교사마다 한 번씩 반대 종이에 표시하고 보상을 만들지 않는다', () => {
    const s = battle(fixture, { period: 61, encounter: 'FEST_INTRO', reservedUids: ['c0', 'c1'] })
    expect(s.hand.slice(0, 2)).toEqual(['c0', 'c1'])
    expect(s.enemies[0].hp).toBe(58)
    const ready = combo(s, 0, 3, 4)
    expect(ready.festival?.practice).toEqual(['MA'])
    expect(hits(ready)).toEqual([[7]])
    const second = end(ready)
    expect(second.festival?.practice).toEqual(['MA', 'AR'])
    expect(second.student.energy).toBe(5)
    expect(hits(second)).toEqual([[9]])
    const third = end(combo(second, 3, 4))
    expect(third.festival?.practice).toEqual(['MA', 'AR'])
    expect(hits(third)).toEqual([[12]])
    expect(hits(end(third))).toEqual([[7]])
  })

  test('28조 × 선공 2 × 성공 조합 4의 공동 타격·정신력·다음 주기 순서', () => {
    let checked = 0
    for (const [i, a] of subjects06.entries())
      for (const b of subjects06.slice(i + 1)) {
        const seeds = new Map<Subject06, number>()
        for (let seed = 0; seeds.size < 2 && seed < 100; seed++) {
          const exam = startExam06([a, b], seed)
          expect(startExam06([b, a], seed)).toEqual(exam)
          const first = exam.order[0]
          if (first !== a && first !== b) throw Error('수강하지 않은 출제자')
          seeds.set(first, seed)
        }
        expect(seeds.size).toBe(2)
        for (const seed of seeds.values())
          for (const wonA of [false, true])
            for (const wonB of [false, true]) {
              let s = battle(fixture, { period: 80, seed, enrolled: [a, b] })
              const order = s.festival!.exam!.order
              expect(s.enemies.map((e) => e.hp)).toEqual([110, 110])
              for (const success of [wonA, wonB]) {
                expect(hits(s).flat()).toEqual([10])
                if (success)
                  Object.assign(s.festival!, {
                    roles: ['BLOCK', 'ATTACK', 'SKILL'],
                    paid: 4,
                    contacts: 2,
                    gained: 8,
                    lost: 15,
                    afterGuard: true,
                  })
                s = applyCommand(s, { kind: 'END_TURN', rev: s.rev }).state
              }
              expect(phase(s)).toBe('joint')
              expect(s.student.energy).toBe(5 + Number(wonA && wonB))
              expect(cross(s)).toHaveLength(Number(wonA) + Number(wonB))
              const ready = order.map((t) => s.enemies.find((e) => e.subject === t)!)
              expect(ready.map((e) => currentIntent(s, e).hits[0])).toEqual([wonB ? 6 : 12, wonA ? 6 : 12])
              expect(ready.every((e) => currentIntent(s, e).heavy)).toBe(!(wonA && wonB))
              s.student.block = 14
              const result = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
              expect(result.events.flatMap((e) => (e.type === 'DAMAGE' ? [e.source] : []))).toEqual(
                ready.map((e) => e.instanceId),
              )
              expect(result.state.student.hp).toBe(
                60 - Math.max(0, 24 - 6 * (Number(wonA) + Number(wonB)) - 14),
              )
              expect(result.state.festival!.exam).toEqual({
                phase: 'first',
                order: [...order].reverse(),
                crossed: [],
              })
              checked++
            }
      }
    expect(checked).toBe(224)
  })
  test('실제 직접 사건의 순서와 양수 접촉·지불·회피·반격을 구분한다', () => {
    const s = battle(['MA_EN', 'MA04', 'MA07', 'MA18', 'AR02'], { period: 80 })
    const initial = combo(s, 1, 2)
    expect(solve06('EN', initial.festival!, 3, [])).toBe(false)
    const live = use(initial, 0)
    expect(solve06('EN', live.festival!, 2, [])).toBe(true)
    expect(solve06('SC', live.festival!, 2, [])).toBe(true)
    expect(solve06('PE', initial.festival!, 3, [])).toBe(false)
    expect(solve06('PE', initial.festival!, 3, [true])).toBe(true)
    expect(solve06('PE', initial.festival!, 3, [true, false])).toBe(false)
    const question = live.festival!.exam!
    const next = advanceExam06(question, false, [question.order[1]])
    expect(next.phase).toBe('solo')
    expect(advanceExam06(next, true, next.order)).toMatchObject({ phase: 'grade', solved: true })
  })

  test('한쪽 퇴장 시 대기하던 쪽을 공격시키지 않고, 다음 턴부터 단독전으로 바꾼다', () => {
    for (const retreat of [0, 1]) {
      const s = battle(fixture, { period: 80 })
      const e = s.enemies.find((e) => e.subject === s.festival!.exam!.order[retreat])!
      e.hp = 1
      const after = use(s, 0, { target: e.instanceId })
      expect(hits(after).flat()).toEqual(retreat === 0 ? [] : [10])
      const solo = end(after)
      expect(phase(solo)).toBe('solo')
      expect(hits(solo).flat()).toEqual([10])
      expect(hits(end(solo)).flat()).toEqual([15])
      expect(hits(end(combo(solo, 3, 4))).flat()).toEqual([9])
    }
    const both = battle(['AR08'], { period: 80 })
    for (const e of both.enemies) e.hp = 7
    const r = resolve(both, play(both, 0))
    expect(r.state.phase).toBe('WON')
    expect(r.events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
    const guard = battle(['BA02', 'AR_EN'], { period: 80 })
    const exam = guard.festival!.exam!
    exam.phase = 'joint'
    for (const e of guard.enemies) e.intent = 'joint'
    const first = guard.enemies.find((e) => e.subject === exam.order[0])!
    first.hp = 9
    const after = end(combo(guard, 0, 1))
    expect(phase(after)).toBe('solo')
    expect(after.student.hp).toBe(75)
    expect(after.enemies.find((e) => e.subject === first.subject)!.hp).toBe(0)
  })
})

describe('축제 편성·사건', () => {
  test('일반 7편성의 전용 체력·첫 타격 및 분열 뒤 아군 유지', () => {
    for (const [id, entry] of Object.entries(roster06)) {
      if (!entry.from) continue
      const s = battle(fixture, { period: entry.from, encounter: id as RunBattleConfig['encounter'] })
      expect(s.enemies.map((e) => e.hp)).toEqual(entry.hp)
      expect(
        hits(s)
          .flat()
          .reduce((n, x) => n + x, 0),
      ).toBeLessThanOrEqual(22)
      expect(end(s).turn).toBe(2)
    }
    const s = battle(fixture, { period: 66, encounter: 'FEST_3' })
    s.enemies[1].hp = 3
    const split = use(s, 0, { target: 'e2' })
    expect(split.enemies.map((e) => e.id)).toEqual(['pollock', 'piece', 'piece'])
    expect(new Set(split.enemies.map((e) => e.instanceId)).size).toBe(3)
  })
  test('팻말과 스피커의 두 번째 타격은 연결을 끊으면 즉시 사라진다', () => {
    const s = battle(fixture, { period: 66, encounter: 'FEST_ECHO' })
    expect(hits(s)).toEqual([[6], [4]])
    const second = end(s)
    expect(hits(second)).toEqual([[9], [5, 5]])
    expect(hits(end(second))).toEqual([[], [7]])
    second.enemies[0].hp = 1
    const solo = use(second, 0)
    expect(hits(solo)).toEqual([[], [5]])
    expect(hits(end(solo))).toEqual([[], [7]])
    expect(hits(end(end(solo)))).toEqual([[], [4, 4]])
  })
  test('빗자루가 모은 종이는 자동 피해나 방어로 막힌 접촉에는 남고 실제 직접 피해로 흩어진다', () => {
    const s = battle(fixture, { period: 74, encounter: 'FEST_SWEEP' })
    const second = end(s)
    expect(hits(second)).toEqual([[6], [5, 5]])
    expect(second.enemies[1]).toMatchObject({ sheets: 1, block: 8 })
    const blocked = use(second, 2, { target: 'e2' })
    expect(blocked.enemies[1]).toMatchObject({ sheets: 1, block: 1 })
    expect(hits(use(blocked, 0, { target: 'e2' }))).toEqual([[6], [5]])
    second.enemies[1].stunned = true
    const fourth = end(end(second))
    expect(hits(fourth)).toEqual([[6], [5, 5, 5]])
  })
  test('E24 예약 카드 보호와 첫 손 1회 교환, E37 7→4→5', () => {
    const s = battle([...fixture, 'BA03', 'MA09'], {
      period: 64,
      encounter: 'FEST_1',
      effects: { enemyBlock: 8, exchange: true, energy: 2, energy2: -1 },
      reservedUids: ['c0', 'c1'],
    })
    expect(s.student.energy).toBe(7)
    expect(s.enemies[0].block).toBe(8)
    expect(exchangeOptions06(s)).toEqual(s.hand.slice(2))
    expect(validate(s, { kind: 'EXCHANGE', rev: s.rev, uid: 'c0' })).toBe('TARGET')
    const uid = s.hand[2],
      after = next(s, { kind: 'EXCHANGE', rev: s.rev, uid })
    expect(after.hand).toContain(s.draw[0])
    expect(after.draw.at(-1)).toBe(uid)
    expect(exchangeOptions06(after)).toEqual([])
    expect(exchangeOptions06(use(s, 0))).toEqual([])
    expect(end(after).student.energy).toBe(4)
    expect(end(end(after)).student.energy).toBe(5)
  })
})

test('연계 13종은 카드 ID와 별개로 자원이 변할 때만 한 번 발동한다', () => {
  const cases: [string, string[], number[], (s: CombatState) => void][] = [
    [
      'MA_KO',
      ['MA04', 'KO04', 'KO01'],
      [2],
      (s) => {
        s.festival!.length = 2
        s.festival!.end = 1
        s.advanced!.manuscript = { kind: 'BLOCK', value: 4 }
      },
    ],
    ['MA_EN', ['MA04', 'MA07', 'EN01'], [0, 1], () => {}],
    [
      'MA_SC',
      ['MA04', 'MA07', 'MA_SC', 'SC01'],
      [0, 1, 2],
      (s) => {
        s.student.heat = 1
      },
    ],
    ['MA_TE', ['MA04', 'MA07', 'MA_TE', 'TE04'], [0, 1, 2], () => {}],
    ['MA_PE', ['MA04', 'MA03', 'PE01'], [0, 1], () => {}],
    ['MA_MU', ['MA04', 'MU01', 'BA01'], [0, 1, 2], () => {}],
    ['AR_KO', ['KO04', 'AR_KO', 'AR01'], [0, 1], () => {}],
    ['AR_EN', ['BA02', 'AR03', 'EN01'], [0, 1], () => {}],
    [
      'AR_SC',
      ['AR01', 'AR_SC', 'SC01'],
      [0, 1],
      (s) => {
        s.student.heat = 1
      },
    ],
    [
      'AR_TE',
      ['AR11', 'AR_TE', 'TE04'],
      [0, 1],
      (s) => {
        s.student.parts = 1
      },
    ],
    ['AR_PE', ['AR01', 'BA02', 'PE01'], [0, 1], () => {}],
    ['AR_MU', ['MU15', 'MU15', 'AR03'], [0, 1, 2], () => {}],
    ['MA_AR', ['MA04', 'AR03'], [0, 1], () => {}],
  ]
  for (const [link, ids, order, setup] of cases) {
    const enrolled = pairs06[link].subjects as Subject06[]
    let s = battle([...ids, 'BA01', 'BA01', 'BA01', 'BA01'], {
      enrolled,
      link,
      reservedUids: ids.map((_, i) => 'c' + i),
    })
    expect(s.advanced?.link).toBe(link)
    setup(s)
    let count = 0
    for (const i of order) {
      const { state, events } = resolve(s, play(s, i))
      count += events.filter((e) => e.type === 'ADVANCED' && e.effect === link).length
      s = state
    }
    expect(count, link).toBe(1)
    expect(s.advanced?.linkUsed, link).toBe(true)
  }
  const cap = battle(['MA04', 'MA07', 'MA_TE', 'TE04'], { enrolled: ['MA', 'TE'], link: 'MA_TE' })
  cap.student.parts = 4
  expect(combo(cap, 0, 1, 2).advanced?.linkUsed).toBeUndefined()
  const full = battle(['AR01', 'AR_PE', 'PE01'], { enrolled: ['AR', 'PE'], link: 'AR_PE' })
  full.student.momentum = 2
  expect(combo(full, 0, 1).advanced?.linkUsed).toBeUndefined()
})

test('MA20은 뽑기 뒤 기본 비용과 손패 순서로 고르며 할인은 실물에서 사라진다', () => {
  const ids = ['MA20', 'MA14', 'MA05', 'BA01', 'MA04', 'MA19', 'MA02', 'AR09']
  const s = battle(ids, { reservedUids: ['c0', 'c1', 'c2', 'c3', 'c4'] })
  const after = use(s, 0)
  expect(after.hand.filter((uid) => after.cards[uid].discount).sort()).toEqual(['c1', 'c5'])
  expect(after.student.energy).toBe(3)
  expect(after.festival?.saved).toBe(0)
  const played = use(after, 1)
  expect(played.cards.c1.discount).toBeUndefined()
  expect(played.festival?.saved).toBe(1)
  expect(end(played).cards.c5.discount).toBeUndefined()
})
test('AR05는 노랑이면 처음 지목한 적을 제외하고 공격하며 AR_EN은 회피를 건너뛴다', () => {
  const s = battle(['AR11', 'AR05', 'BA02', 'AR_EN', 'AR_EN'], { period: 66, encounter: 'FEST_ECHO' })
  const yellow = use(s, 0)
  const r = resolve(yellow, play(yellow, 1, { target: 'e2' }))
  expect(r.events.flatMap((e) => (e.type === 'DAMAGE' ? [[e.target, e.raw]] : []))).toEqual([
    ['e2', 10],
    ['e1', 6],
  ])
  s.student.energy = 6
  s.student.dodge = 1
  const ready = combo(s, 2, 3, 4)
  const result = resolve(ready, { kind: 'END_TURN', rev: ready.rev })
  expect(
    result.events.flatMap((e) => (e.type === 'DAMAGE' && e.cause === 'counter' ? [[e.target, e.raw]] : [])),
  ).toEqual([['e2', 9]])
})
