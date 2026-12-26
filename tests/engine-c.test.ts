import { describe, expect, test } from 'vitest'
import {
  actionName,
  amounts,
  applyCommand,
  canHold,
  cardDetails,
  cardFace,
  cardsB,
  choiceInfo,
  createBattle,
  createPracticeC,
  createReview,
  createRunBattle,
  effectiveCard,
  encounters,
  enemies,
  intentHelp,
  isCourseRuleset,
  isReviewDone,
  offerSummary,
  plan,
  playOptions,
  preview,
  projectPlay,
  regularNames,
  replay,
  replayRunBattle,
  ruleset,
  runRuleset,
  runRulesetB,
  runRulesetC,
  validate,
  type CombatState,
  type Command,
  type PlayCommand,
  type RegularEncounter,
  type RunBattleConfig,
  type RunCard,
} from '../src/core'
import { regularEnemies, regularMoves, regularSlots } from '../src/content/regular'
import { preparePaper } from '../src/core/regular'

type CourseEncounter = RegularEncounter | 'RUSH' | 'BOOK' | 'BROADCAST' | 'EXAM'
const periods = { M02: 4, M05: 4, M07: 4, GRADING: 7, RUSH: 4, BOOK: 1, BROADCAST: 7, EXAM: 20 } as const
function deck(ids: string[]): RunCard[] {
  return ids.map((id, i) => ({ uid: 'c' + i, id: id.slice(0, 4), upgrade: id.endsWith('+') ? 1 : 0 }))
}
function config(
  encounter: CourseEncounter,
  ids: string[],
  overrides: Partial<RunBattleConfig> = {},
): RunBattleConfig {
  const filled = [...ids, ...Array<string>(Math.max(0, 5 - ids.length)).fill('BA02')]
  return {
    ruleset: runRulesetC,
    subject: 'SC',
    period: periods[encounter],
    encounter,
    hp: 80,
    seed: 3,
    deck: deck(filled),
    ...overrides,
  }
}
function setup(encounter: CourseEncounter, ids: string[], overrides: Partial<RunBattleConfig> = {}) {
  return createRunBattle(config(encounter, ids, overrides))
}
function command(s: CombatState, uid: string, selection: Partial<PlayCommand> = {}) {
  const c = playOptions(s, uid).find((c) =>
    Object.entries(selection).every(([k, v]) => c[k as keyof PlayCommand] === v),
  )
  if (!c) throw new Error('Missing command ' + uid + ' ' + JSON.stringify(selection))
  return c
}
function act(s: CombatState, c: Command) {
  const before = structuredClone(s)
  const result = applyCommand(s, c)
  expect(s).toEqual(before)
  if (!result.ok) throw new Error(result.error + ' ' + JSON.stringify(c))
  const t = result.state
  const owned = [...t.hand, ...t.draw, ...t.discard, ...t.exhaust, ...t.resolving, ...(t.confiscated ?? [])]
  expect(owned.sort()).toEqual(Object.keys(t.cards).sort())
  expect(t.resolving).toEqual([])
  expect(JSON.parse(JSON.stringify(t))).toEqual(t)
  const hits = result.events.filter((e) => e.type === 'DAMAGE')
  return { s: t, hits, events: result.events }
}
function play(s: CombatState, uid: string, selection?: Partial<PlayCommand>) {
  return act(s, command(s, uid, selection))
}
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev })
function reject(s: CombatState, c: Command) {
  const before = structuredClone(s)
  const r = applyCommand(s, c)
  expect(r.ok).toBe(false)
  expect(r.state).toBe(s)
  expect(s).toEqual(before)
  expect(r.events).toEqual([])
}
function steps(s: CombatState, ...uids: string[]) {
  return uids.reduce((t, uid) => play(t, uid).s, s)
}

describe('M02 · 융합된 담라 캔디', () => {
  for (const [overkill, left, right] of [
    [0, 5, 5],
    [4, 1, 5],
    [5, 0, 5],
    [7, 0, 3],
    [10, 0, 0],
  ]) {
    test('초과 피해 ' + overkill + ' · 왼쪽부터 한 번만 이월', () => {
      const s = setup('M02', ['SC01', 'BA01', 'BA02', 'BA02', 'BA02'])
      s.enemies[0].hp = 14 - overkill
      const c = command(s, 'c0')
      const r = act(s, c)
      expect(r.hits).toHaveLength(1)
      expect(r.hits[0].overkill).toBe(overkill)
      expect(r.events.filter((e) => e.type === 'SPLIT')).toHaveLength(1)
      expect(r.s.enemies.map((e) => e.hp)).toEqual([left, right])
      expect(r.s.enemies.map((e) => e.instanceId)).toEqual(['e2', 'e3'])
      expect(r.s.enemies.every((e) => e.id === 'piece' && !e.intent)).toBe(true)
      const forecast = preview(s, c)
      expect(forecast).toMatchObject({ incoming: [], finalHp: 75 })
      if (overkill === 10) {
        expect(r.s.phase).toBe('WON')
        expect(r.events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
        return
      }
      expect(r.s.phase).toBe('PLAYER')
      reject(r.s, { ...c, uid: 'c1', rev: r.s.rev })
      const fresh = r.s.enemies.find((e) => e.hp)!
      expect(intentHelp(r.s, fresh)).toMatchObject({
        effect: '이번 턴 대기',
        nextHelp: '다음 · 톡 쏘기 (3 피해)',
      })
      const after = end(r.s)
      expect(after.events.some((e) => e.type === 'ENEMY_ACTED')).toBe(false)
      expect(after.hits).toEqual([])
      const shots = end(after.s)
      expect(shots.hits.map((e) => e.raw)).toEqual([left, right].filter(Boolean).map(() => 3))
    })
  }
  test('광역·연타·빈틈·예약은 본체에서 끊긴다. 다음 광역기로 두 조각 처치', () => {
    for (const id of ['SC02', 'PE04']) {
      const s = setup('M02', [id, 'SC02'])
      s.enemies[0].hp = 3
      s.enemies[0].openingTurns = 1
      const r = play(s, 'c0')
      expect(r.hits).toHaveLength(1)
      expect(r.hits[0]).toMatchObject({ target: 'e1', raw: id === 'SC02' ? 7 : 6 })
      expect(r.s.enemies.map((e) => e.hp)).toEqual(id === 'SC02' ? [1, 5] : [2, 5])
      const won = play(r.s, 'c1')
      expect(won.hits.map((e) => e.target)).toEqual(['e2', 'e3'])
      expect(won.s.phase).toBe('WON')
      expect(won.events.filter((e) => e.type === 'SPLIT')).toHaveLength(0)
      expect(won.events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
    }
    const s = setup('M02', ['EN08', 'BA01'])
    s.enemies[0].hp = 7
    const reserved = end(steps(s, 'c0', 'c1'))
    expect(reserved.hits).toEqual([])
    expect(reserved.s.enemies.map((e) => e.hp)).toEqual([5, 5])
  })
  test('반격과 적 단계 끝 예약으로도 분열한다. 출현 단계에는 공격하지 않는다', () => {
    for (const id of ['EN08', 'EN07']) {
      const s = setup('M02', [id])
      s.enemies[0].hp = id === 'EN08' ? 4 : 6
      s.student.block = 6
      const outcome = end(play(s, 'c0').s)
      expect(outcome.hits.map((e) => e.cause)).toEqual([undefined, id === 'EN08' ? 'reserve' : 'counter'])
      expect(outcome.s.enemies.map((e) => e.hp)).toEqual([1, 5])
      expect(outcome.s.enemies.map((e) => e.intent)).toEqual(['fizz', 'fizz'])
      const split = outcome.events.find((e) => e.type === 'SPLIT')!
      expect(split.pieces.map((e) => e.intent)).toEqual([null, null])
    }
  })
})

describe('M05 · 한 번만 예약하는 먼지', () => {
  for (const n of [2, 3, 4]) {
    test(n + '장 사용 · 뽑기 5/4/4. 다음 주기까지 이월 없음', () => {
      const s = setup('M05', Array<string>(5).fill('PE01'))
      const t = steps(s, ...s.hand.slice(0, n))
      expect(plan(t, t.enemies[0]).progress).toBe(Math.min(3, n))
      expect(t.enemies[0].dust).toBe(n === 2 ? undefined : 'pending')
      const r = end(t)
      expect(r.s.hand).toHaveLength(n === 2 ? 5 : 4)
      expect(r.events.filter((e) => e.type === 'DUST' && e.status === 'applied')).toHaveLength(
        n === 2 ? 0 : 1,
      )
      expect(r.s.enemies[0].dust).toBeUndefined()
      expect(plan(r.s, r.s.enemies[0]).hits).toEqual([9])
      expect(end(r.s).s.hand).toHaveLength(5)
    })
  }
  test('가루 날리기가 취소되면 다음 턴은 5장', () => {
    const cancelled = steps(setup('M05', Array<string>(5).fill('PE01')), 'c0', 'c1', 'c2')
    cancelled.enemies[0].intent = null
    const r = end(cancelled)
    expect(r.s.hand).toHaveLength(5)
    expect(r.events.filter((e) => e.type === 'DUST' && e.status === 'applied')).toHaveLength(0)
    expect(r.s.enemies[0].dust).toBeUndefined()
  })
  test('첫 타를 전부 막거나 회피하거나 반격으로 처치해도 이미 확정한 감소는 유지', () => {
    for (const dodge of [0, 1]) {
      const s = setup('M05', ['PE01', 'PE01', 'EN07'])
      s.student.dodge = dodge
      s.student.block = 6
      const t = end(steps(s, 'c0', 'c1', 'c2'))
      expect(t.s.hand).toHaveLength(4)
      expect(t.s.student.hp).toBe(80)
      expect(t.hits.length).toBe(dodge ? 1 : 2)
    }
    const s = setup('M05', ['PE01', 'PE01', 'EN07'])
    s.student.block = 6
    s.enemies[0].hp = 16
    const t = end(steps(s, 'c0', 'c1', 'c2'))
    expect(t.s.phase).toBe('WON')
    const first = t.events.findIndex((e) => e.type === 'DUST' && e.status === 'applied')
    expect(first).toBeGreaterThanOrEqual(0)
    expect(first).toBeLessThan(t.events.findIndex((e) => e.type === 'ACTOR_DEFEATED'))
    expect(t.events.some((e) => e.type === 'DUST' && e.status === 'cancelled')).toBe(false)
  })
  test('연타·보류·분해 대상은 추가로 세지 않고 보류와 추가 뽑기는 감소 제외', () => {
    const s = setup('M05', ['TE06', 'PE04', 'TE07', 'BA02', 'PE01', 'EN01', 'BA01'], { subject: 'TE' })
    s.hand = Object.keys(s.cards).slice(0, 5)
    s.draw = ['c5', 'c6']
    const t = act(s, { kind: 'HOLD', uid: 'c0', rev: 0 }).s
    expect(t.played.length).toBe(0)
    const a = play(t, 'c1')
    expect(a.hits).toHaveLength(2)
    const b = play(a.s, 'c2', { targetUid: 'c3' }).s
    expect(b.played.length).toBe(2)
    expect(b.enemies[0].dust).toBeUndefined()
    const c = play(b, 'c4')
    expect(c.events.filter((e) => e.type === 'DRAW')).toHaveLength(1)
    expect(c.s.enemies[0].dust).toBe('pending')
    const r = end(c.s)
    expect(r.s.hand).toHaveLength(5)
    expect(r.s.hand[0]).toBe('c0')
    expect(r.events.filter((e) => e.type === 'DRAW')).toHaveLength(4)
  })
})

describe('M07 · 실물 하나만 압수', () => {
  test('시작 손을 다 뽑은 뒤 왼쪽 첫 합법 실물. 없으면 공격만 한다', () => {
    const s = setup('M07', ['EN03', 'SC05', 'EN02', 'TE08', 'SC07'], { reservedUid: 'c0', hp: 2 })
    expect(s.enemies[0].marked).toBe('c1')
    expect(validate(s, command(s, 'c1', { mode: 'free' }))).toBeUndefined()
    const none = setup('M07', Array<string>(5).fill('EN03'))
    expect(none.enemies[0].marked).toBeUndefined()
    const after = end(none)
    expect(after.hits.map((x) => x.damage)).toEqual([6])
    expect(after.s.confiscated).toEqual([])
  })
  test('동명 카드 중 선택한 실물 하나만 압수. 다음 턴 내내 격리하고 종료 시 반환', () => {
    const s = setup('M07', Array<string>(9).fill('EN01'))
    const marked = s.hand[0]
    expect(s.enemies[0].marked).toBe(marked)
    const first = end(play(s, s.hand[1]).s)
    expect(first.s.confiscated).toEqual([marked])
    expect(first.s.hand).toHaveLength(5)
    expect(first.s.hand).not.toContain(marked)
    const drawn = play(first.s, first.s.hand[0])
    expect(drawn.events.some((e) => e.type === 'DRAW')).toBe(true)
    expect(drawn.s.confiscated).toEqual([marked])
    expect(drawn.s.hand).not.toContain(marked)
    const second = end(drawn.s)
    expect(second.events).toContainEqual(
      expect.objectContaining({ type: 'CARD_MOVED', uid: marked, from: 'confiscated', to: 'discard' }),
    )
    expect(second.s.confiscated).toEqual([])
  })
  test('사용·효과 버림·추가 드로우·선처치 이후 재지정 없음', () => {
    const s = setup('M07', ['BA02', 'TE07', 'EN01', 'EN01', 'EN01'], { reservedUid: 'c0' })
    const used = play(s, 'c0').s
    expect(used.enemies[0].marked).toBeUndefined()
    const discarded = play(s, 'c1', { targetUid: 'c0' }).s
    expect(discarded.enemies[0].marked).toBeUndefined()
    const extra = steps(discarded, 'c2', 'c3')
    expect(extra.hand).toContain('c0')
    expect(extra.enemies[0].marked).toBeUndefined()
    expect(end(extra).s.confiscated).toEqual([])
    const elite = setup('GRADING', ['BA02', 'BA01'], { reservedUid: 'c0' })
    elite.enemies[0].hp = 7
    const kill = play(elite, 'c1').s
    expect(kill.enemies[0].marked).toBeUndefined()
    expect(end(kill).s.confiscated).toEqual([])
  })
  test('표시한 장치를 보류해도 압수. 소멸한 장치는 반환하지 않는다', () => {
    const s = setup('M07', ['TE06', 'TE02', 'BA02', 'BA02', 'BA02', 'BA02'], {
      reservedUid: 'c0',
      subject: 'TE',
    })
    s.student.parts = 3
    preparePaper(s)
    expect(s.enemies[0].marked).toBe('c0')
    const used = play(s, 'c0').s
    expect(used.exhaust).toEqual(['c0'])
    expect(end(end(used).s).s.exhaust).toEqual(['c0'])
    if (!s.hand.includes('c1')) {
      s.draw = [s.hand[1]]
      s.hand[1] = 'c1'
    }
    const low = play(s, 'c1', { spend: 1 }).s
    expect(canHold(low, 'c0')).toBe(true)
    const held = act(low, { kind: 'HOLD', uid: 'c0', rev: low.rev }).s
    expect(held.enemies[0].marked).toBe('c0')
    const after = end(held).s
    expect(after.cards.c0.held).toBeUndefined()
    expect(after.confiscated).toEqual(['c0'])
    expect(after.hand).not.toContain('c0')
    const cancelled = structuredClone(held)
    cancelled.enemies[0].intent = null
    const returned = end(cancelled)
    expect(returned.s.confiscated).toEqual([])
    expect(returned.events).toContainEqual(
      expect.objectContaining({ type: 'CARD_MOVED', uid: 'c0', to: 'discard' }),
    )
  })
})

describe('채점 오류 · 표식과 세 번째 실물', () => {
  for (const position of [1, 2, 3, 4]) {
    test(position + '번째로 낸 표식 카드 · 양쪽 공격과 뽑기 감소를 따로 판정하고 저장 재현', () => {
      const input = config('GRADING', Array<string>(8).fill('PE01'))
      let s = createRunBattle(input)
      const [marked, ...rest] = s.hand
      expect(s.enemies[0].marked).toBe(marked)
      expect(s.enemies.map((e) => e.id)).toEqual(['paper', 'chalk'])
      const order = rest.slice(0, 3)
      order.splice(position - 1, 0, marked)
      const history: Command[] = []
      for (const uid of order) {
        const c = command(s, uid)
        const projection = projectPlay(s, c)
        if (!projection.ok || !projection.enemies || !projection.student) throw new Error('조준 예고 누락')
        const projected = intentHelp(
          { ...s, enemies: projection.enemies, student: projection.student },
          projection.enemies[1],
          projection,
        )
        const outcome = act(s, c)
        s = outcome.s
        history.push(c)
        expect(projected).toEqual(intentHelp(s, s.enemies[1]))
        expect(replayRunBattle(input, JSON.parse(JSON.stringify(history)))).toEqual(s)
        if (history.length === 3) {
          expect(s.enemies[1].dust).toBe(position === 3 ? 'cancelled' : 'pending')
          expect(outcome.events.filter((e) => e.type === 'DUST')).toHaveLength(1)
        }
      }
      const after = end(s)
      expect(after.hits.map((e) => [e.source, e.raw])).toEqual([
        ['e1', 6],
        ['e2', 6],
      ])
      expect(after.s.hand).toHaveLength(position === 3 ? 5 : 4)
      expect(after.s.confiscated).toEqual([])
      expect(after.s.enemies[1].dust).toBeUndefined()
      history.push({ kind: 'END_TURN', rev: s.rev })
      expect(replayRunBattle(input, history)).toEqual(after.s)
    })
  }
  test('셋째 사용으로 분필을 먼저 처치하면 감소 없이 압수만 남는다', () => {
    const s = setup('GRADING', Array<string>(9).fill('PE01'))
    s.enemies[1].hp = 9
    let t = s
    for (const uid of s.hand.slice(1, 4)) t = play(t, uid, { target: 'e2' }).s
    const r = end(t)
    expect(r.hits.map((e) => e.source)).toEqual(['e1'])
    expect(r.s.hand).toHaveLength(5)
    expect(r.s.confiscated).toEqual([s.hand[0]])
    expect(r.events.filter((e) => e.type === 'DUST' && e.status === 'applied')).toHaveLength(0)
  })
})

describe('C · 규칙판·편성·보상 실물·두 턴 복습', () => {
  test('가속에서 분기한 행동명·수치와 다음 턴의 실제 공격을 규칙판별로 대조', () => {
    const initial = [
      createBattle({ deck: 'EN', encounter: 'RUSH', seed: 3 }),
      ...[runRuleset, runRulesetB, runRulesetC].map((version) =>
        setup('RUSH', ['BA03', 'BA01'], { ruleset: version, subject: 'EN' }),
      ),
    ]
    for (const s of initial) {
      const course = isCourseRuleset(s.ruleset)
      const strong = course ? 20 : 16
      const weak = course ? 10 : 8
      const label = course ? '흔들린 돌진' : '약한 돌진'
      expect(intentHelp(s, s.enemies[0]).nextHelp).toBe(
        '다음 · 돌진 (' + strong + ' 피해) / ' + label + ' (' + weak + ' 피해)',
      )
      const normal = end(s).s
      expect(intentHelp(normal, normal.enemies[0])).toMatchObject({
        action: '돌진',
        effect: strong + ' 피해',
      })
      expect(end(normal).hits[0].raw).toBe(strong)
      const prepared = structuredClone(s)
      if (!course) prepared.enemies[0].disrupted = true
      const slow = course ? steps(prepared, 'c0', 'c1') : prepared
      expect(intentHelp(slow, slow.enemies[0]).nextHelp).toBe('다음 · ' + label + ' (' + weak + ' 피해)')
      const attack = end(slow).s
      expect(intentHelp(attack, attack.enemies[0])).toMatchObject({ action: label, effect: weak + ' 피해' })
      expect(end(attack).hits[0].raw).toBe(weak)
    }
  })
  test('전투실과 영어 등반은 기존 피해, B와 C는 공통 규칙으로 동작한다', () => {
    expect([ruleset, runRuleset, runRulesetB, runRulesetC].map(isCourseRuleset)).toEqual([
      false,
      false,
      true,
      true,
    ])
    for (const version of [runRulesetB, runRulesetC]) {
      const s = setup('RUSH', ['BA03', 'BA01'], { ruleset: version })
      const t = steps(s, 'c0', 'c1')
      expect(t.enemies[0]).toMatchObject({ hp: 36, chargeLoss: 14, openingTurns: 1 })
      expect(intentHelp(t, t.enemies[0])).toMatchObject({ action: '가속', effect: '다음 돌진 10 피해' })
      expect(actionName(version, 'weakRush')).toBe('흔들린 돌진')
      expect(end(t).hits).toEqual([])
    }
    expect(effectiveCard('BA01', 0, undefined, ruleset).ops).toEqual([['hit', 9]])
    expect(effectiveCard('BA01', 0, undefined, runRuleset).ops).toEqual([['hit', 9]])
    for (const id of Object.keys(cardsB))
      for (const level of [0, 1] as const) {
        const b = cardDetails(id, level, runRulesetB),
          c = cardDetails(id, level, runRulesetC)
        if (id !== 'SC04') expect(c).toEqual(b)
        expect(c.card.cost).toBe(b.card.cost)
        expect(c.card.name).toBe(b.card.name)
        expect(offerSummary(id, level)).not.toMatch(/undefined|NaN|^$/)
      }
  })
  for (const encounter of Object.keys(regularNames) as RegularEncounter[]) {
    test(encounter + ' · 등록·전투실·정규 편성과 구판 분리 및 두 행동의 예고 대조', () => {
      const lab = createBattle({ encounter, deck: 'SC', seed: 3 })
      expect(lab.ruleset).toBe(ruleset)
      expect(replay(lab.config, [{ kind: 'END_TURN', rev: 0 }])).toEqual(end(lab).s)
      expect(encounters[encounter]).toEqual(regularSlots[encounter])
      for (const version of [runRulesetB, runRuleset, undefined])
        expect(() => setup(encounter, [], { ruleset: version })).toThrow()
      expect(() => setup(encounter, [], { period: 1 })).toThrow()
      let s = setup(encounter, [])
      expect(s.enemies.map((e) => e.id)).toEqual(regularSlots[encounter])
      expect(lab.enemies.map((e) => e.hp)).toEqual(s.enemies.map((e) => e.hp))
      for (const i of [0, 1]) {
        const r = end(s)
        for (const [index, id] of regularSlots[encounter].entries()) {
          const enemy = s.enemies[index],
            info = regularEnemies[id],
            move = info.loop[i]
          const h = intentHelp(s, enemy)
          expect(h.badge).toBe('공격')
          expect(h.action).toBe(regularMoves[move])
          expect(h.effect).toBe(amounts(plan(s, enemy).hits) + ' 피해')
          expect(h.nextHelp).toContain(actionName(s.ruleset, info.loop[1 - i]))
          expect(enemy.hp).toBe(enemies[id].hp)
          expect(enemy.intent).toBe(move)
          expect(plan(s, enemy).hits).toEqual(
            r.hits.filter((e) => e.source === enemy.instanceId).map((e) => e.raw),
          )
        }
        s = r.s
      }
      expect(s.enemies.map((e) => e.index)).toEqual(s.enemies.map(() => 0))
    })
  }
  test('수강 실물의 첫 교시 보너스가 다음 실물 예약이나 복습에 붙지 않는다', () => {
    for (const [subject, id, key] of [
      ['SC', 'SC03', 'heat'],
      ['TE', 'TE02', 'parts'],
    ] as const) {
      const ids = [id, id, 'BA01', 'BA02', 'BA03', 'BA01', 'BA01', 'BA02', 'BA02']
      const first = setup('BOOK', ids, { subject, reservedUid: 'c0' })
      expect(first.student[key]).toBe(1)
      for (const encounter of ['M02', 'M05', 'M07', 'RUSH'] as const) {
        const second = setup(encounter, ids, { subject, reservedUid: 'c1' })
        expect(second.hand).toHaveLength(5)
        expect(second.hand[0]).toBe('c1')
        expect(second.hand.filter((k) => k === 'c1')).toHaveLength(1)
        expect(second.student[key]).toBe(0)
      }
      const review = createReview(subject, first.runConfig!.deck, 'c1', 'c0')
      expect(review.student[key]).toBe(0)
    }
  })
  test('복습은 실물 두 장과 기본기부터 선택하고 별도 셔플·강화·두 턴 한도를 유지한다', () => {
    const original = deck([
      'BA02',
      'BA02',
      'BA01',
      'BA01',
      'BA03',
      'BA01',
      'BA02',
      'SC03+',
      'SC03',
      'SC08',
      'SC04+',
    ])
    const before = structuredClone(original)
    const s = createReview('SC', original, 'c10', 'c7')
    expect(s.student).toMatchObject({ hp: 80, energy: 5, heat: 0, parts: 0, momentum: 0 })
    expect(s.hand).toEqual(['c10', 'c7', 'c0', 'c1', 'c2'])
    expect(s.cards.c10.upgrade).toBe(1)
    expect(s.enemies[0]).toMatchObject({ id: 'textbook', hp: 32 })
    expect(s.runConfig?.reservedUid).toBeUndefined()
    expect(createReview('SC', original, 'c10').hand).toEqual(['c10', 'c0', 'c1', 'c2', 'c3'])
    expect(() => createReview('SC', original, 'c10', 'c10')).toThrow()
    expect(() => createReview('SC', original, 'not-found')).toThrow()
    const after = end(play(s, 'c10').s).s
    expect(after.enemies[0].hp).toBe(19)
    expect(isReviewDone(after)).toBe(false)
    const final = end(after)
    expect(isReviewDone(final.s)).toBe(true)
    expect(final.events.some((e) => e.type === 'DRAW')).toBe(false)
    reject(final.s, { kind: 'END_TURN', rev: final.s.rev })
    expect(createReview('SC', original, 'c10', 'c7')).toEqual(s)
    expect(original).toEqual(before)
    const lethal = createReview('PE', deck(['PE02', 'BA01+', 'BA03', 'BA02', 'BA02']), 'c0', 'c1')
    expect(isReviewDone(steps(lethal, 'c2', 'c0', 'c1'))).toBe(true)
  })
  test('준비 동작·행동명·피해·방어·다음을 분리. 압박과 다단 표기', () => {
    const s = createPracticeC()
    expect(s.ruleset).toBe(runRulesetC)
    expect(intentHelp(s, s.enemies[0])).toMatchObject({
      badge: '공격',
      action: '강제 독해',
      effect: '7 피해',
      warning: '',
      nextHelp: '다음 · 표지 덮기 (방어 10)',
    })
    const t = end(s).s
    expect(intentHelp(t, t.enemies[0])).toMatchObject({
      badge: '방어',
      action: '표지 덮기',
      effect: '방어 10',
    })
    const exam = end(setup('EXAM', [], { subject: 'EN' })).s
    exam.turn = 8
    expect(intentHelp(exam, exam.enemies[0]).effect).toBe('11+5 피해')
    const broom = end(createBattle({ deck: 'EN', encounter: 'BROOM', seed: 3 })).s
    expect(intentHelp(broom, broom.enemies[0])).toMatchObject({
      badge: '공격·방어',
      effect: '8 피해 · 방어 5',
    })
    expect(amounts([6, 6, 6])).toBe('6×3')
  })
})

describe('C · 과학 지불 8가지와 비용 선택', () => {
  test('전투실의 자원 선택도 구판 카드 효과와 일치하며 제안에 신판의 효과가 섞이지 않는다', () => {
    for (const deck of ['TE', 'SC'] as const) {
      const s = createBattle({ deck, encounter: 'M05', seed: 3 })
      const id = deck === 'TE' ? 'TE02' : 'SC03'
      const uid = Object.keys(s.cards).find((uid) => s.cards[uid].id === id)!
      if (!s.hand.includes(uid)) {
        s.draw[s.draw.indexOf(uid)] = s.hand[0]
        s.hand[0] = uid
      }
      s.student.heat = 1
      s.student.parts = 2
      for (const option of playOptions(s, uid)) {
        const info = choiceInfo(s, uid, option.spend)
        const r = act(s, option)
        expect(info.legal).toBe(true)
        expect(info.damage).toBe(r.hits[0]?.raw ?? 0)
        expect(info.block).toBe(r.s.student.block)
        expect(plan(r.s, r.s.enemies[0]).progress).toBe(1)
      }
    }
    for (const id of ['BA03', 'SC01', 'SC04', 'TE03', 'PE03']) {
      const actual = offerSummary(id, 0, ruleset)
      expect(actual).toBe(effectiveCard(id, 0, undefined, ruleset).text)
      expect(actual).not.toMatch(/undefined|NaN|빈틈|역전|열 0이면/)
    }
    expect(offerSummary('BA03', 1, runRuleset)).toContain('가속')
    expect(offerSummary('BA03', 1, runRulesetB)).toContain('다음 턴까지 빈틈')
  })
  for (const [heat, expected04, expected05] of [
    [0, 27, 20],
    [1, 27, 28],
    [2, 27, 28],
    [3, 27, 28],
  ])
    for (const card of ['SC04', 'SC05']) {
      test('열 ' + heat + ' · ' + card + ' → 단열 용기', () => {
        const s = setup('RUSH', [card, 'SC08'])
        s.student.heat = heat
        const c = command(s, 'c0', card === 'SC05' ? { mode: 'paid' } : {})
        const projected = projectPlay(s, c)
        const gain = Math.min(3 - heat, card === 'SC04' && heat === 0 ? 2 : 1)
        expect(projected).toMatchObject({ ok: true, heatDelta: gain, student: { heat: heat + gain } })
        const first = act(s, c)
        expect(first.events.filter((e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'hp')).toHaveLength(
          1,
        )
        expect(
          first.events.filter((e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'heat'),
        ).toHaveLength(gain ? 1 : 0)
        const t = play(first.s, 'c1').s
        expect(t.student).toMatchObject({ hp: card === 'SC04' ? 77 : 78, energy: 2, heat: heat + gain })
        expect(t.enemies[0].hp).toBe(50 - (card === 'SC04' ? expected04 : expected05))
        expect(plan(t, t.enemies[0]).next).toBe(10)
        expect(end(t).s.student.energy).toBe(t.student.heat === 3 ? 4 : 5)
      })
    }
  test('SC04 체력 경계·강화·구판·사유서 한 건', () => {
    for (const level of [0, 1] as const) {
      const ids = ['SC06', 'SC04' + (level ? '+' : '')]
      const low = setup('RUSH', ids, { hp: 3 })
      reject(low, command(low, 'c1'))
      const s = setup('RUSH', ids, { hp: 4 })
      const t = play(s, 'c0').s
      expect(cardFace(t, 'c1').context).toContain('열 +2')
      expect(offerSummary('SC04', level)).toContain('열 0이면 +2')
      const spent = play(t, 'c1')
      expect(spent.s.student).toMatchObject({ hp: 1, heat: 2, nextBlock: 6 })
      expect(spent.hits[0].raw).toBe(level ? 13 : 10)
      expect(end(spent.s).s.student.block).toBe(6)
      const old = setup('RUSH', ids, { ruleset: runRulesetB })
      expect(play(old, 'c1').s.student.heat).toBe(1)
      expect(cardFace(old, 'c1').context).toContain('열 +1')
      expect(cardDetails('SC04', level, runRulesetB).card.text).not.toContain('열 +2')
    }
  })
  test('자원 선택의 비용·결과·합법성과 단일 조준의 실제 위력이 일치한다', () => {
    const s = setup('BROADCAST', ['SC03', 'SC05', 'TE02', 'TE03', 'TE02+'])
    Object.assign(s.student, { heat: 1, parts: 2 })
    expect([0, 1].map((n) => choiceInfo(s, 'c0', n).label)).toEqual(['열 0 · 방어 6', '열 1 · 방어 11'])
    expect([0, 1].map((n) => choiceInfo(s, 'c3', n).block)).toEqual([11, 17])
    expect(choiceInfo(s, 'c1', undefined, 'free').label).toBe('6 피해')
    expect(choiceInfo(s, 'c1', undefined, 'paid').label).toBe('체력 −2 · 11 피해 · 열 +1')
    expect([0, 1, 2].map((n) => choiceInfo(s, 'c2', n).damage)).toEqual([11, 15, 19])
    s.enemies[1].openingTurns = 1
    for (const uid of ['c2', 'c4'])
      for (const spend of [0, 1, 2])
        for (const target of ['e1', 'e2']) {
          const data = choiceInfo(s, uid, spend, undefined, target)
          expect(data.legal).toBe(true)
          expect(play(s, uid, { spend, target }).hits[0].raw).toBe(data.damage)
          expect(cardFace(s, uid, spend, target).effects[0].value).toBe(String(data.damage))
        }
    s.student.parts = 0
    expect(choiceInfo(s, 'c2', 1).legal).toBe(false)
    s.student.heat = 3
    expect(choiceInfo(s, 'c1', undefined, 'paid').label).toBe('체력 −2 · 11 피해')
    expect(cardFace(s, 'c1').context).not.toContain('+1')
    s.student.hp = 2
    expect(choiceInfo(s, 'c1', undefined, 'paid').legal).toBe(false)
    expect(choiceInfo(s, 'c1', undefined, 'free').legal).toBe(true)
  })
})
