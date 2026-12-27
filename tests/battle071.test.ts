import { describe, it, expect } from 'vitest'
import {
  advancedLabel,
  advancedStatus,
  applyCommand,
  createRunBattle,
  currentIntent,
  emptyRelics071,
  eventRelics071,
  isDawnRuleset,
  labels,
  plan,
  playOptions,
  preview,
  relicStep071,
  replayRunBattle,
  runRuleset07,
  runRuleset071,
  type Command,
  type CombatState,
  type RunBattleConfig,
} from '../src/core'

function setup(ids: string[] = [], overrides: Partial<RunBattleConfig> = {}) {
  const deck = ids.slice()
  while (deck.length < 5) deck.push('BA02')
  return createRunBattle({
    ruleset: runRuleset071,
    period: 88,
    encounter: 'MILK071',
    hp: 80,
    seed: 45123,
    subject: 'HO',
    enrolled: ['MA', 'KO', 'HI', 'ET', 'HO'],
    major: 'HI',
    majorRelic: 'SP_HI',
    deck: deck.map((id, i) => ({ uid: 'c' + i, id, upgrade: 0 })),
    ...overrides,
  })
}
const restore = (s: CombatState): CombatState => JSON.parse(JSON.stringify(s))
function commit(s: CombatState, c: Command) {
  const before = restore(s)
  const result = applyCommand(s, c)
  if (!result.ok) throw new Error(result.error)
  expect(s).toStrictEqual(before)
  expect(result.state).toStrictEqual(restore(result.state))
  expect(applyCommand(result.state, c).ok).toBe(false)
  return result
}
const finish = (s: CombatState) => commit(s, { kind: 'END_TURN', rev: s.rev })
const play = (s: CombatState, i: number) => commit(s, playOptions(s, 'c' + i)[0])
const intent = (s: CombatState) => currentIntent(s, s.enemies[0])

describe('서랍 속 우유 전투', () => {
  it('사건의 고정 보상과 출처를 포함해 같은 시드·명령에서 복구한다', () => {
    const s = setup([], { visitId: 'floor88', sourceEvent: 'E83', rewardIds: ['HI12', 'HO12'] })
    expect(s.runConfig).toMatchObject({
      visitId: 'floor88',
      sourceEvent: 'E83',
      rewardIds: ['HI12', 'HO12'],
      major: 'HI',
    })
    expect(s.enemies).toHaveLength(1)
    expect(s.enemies[0]).toMatchObject({ id: 'milk071', hp: 86, block: 0, intent: 'milkStraw' })
    expect(s.festival?.teachers).toEqual([])
    expect(plan(s, s.enemies[0]).candidates).toEqual([])
    expect(labels.milkStraw).toBe('빨대 찍기')
    expect(intent(s)).toMatchObject({ hits: [11], block: 0 })
    const second = finish(s).state
    expect(second.student.hp).toBe(69)
    expect(intent(second)).toMatchObject({ hits: [], block: 12 })
    const third = finish(second).state
    expect(third.enemies[0].block).toBe(12)
    expect(intent(third)).toMatchObject({ hits: [9, 9], block: 0 })
    const attack = finish(restore(third))
    expect(attack.events.filter((e) => e.type === 'DAMAGE').map((e) => [e.move, e.hit, e.hpAfter])).toEqual([
      ['milkKick', 1, 60],
      ['milkKick', 2, 51],
    ])
    expect(attack.state.enemies[0].block).toBe(0)
    expect(attack.state.enemies[0].intent).toBe('milkStraw')
    // Playback can be interrupted between contacts, but gameplay has already
    // committed the whole command. A stale end-turn cannot deal another hit.
    const resumed = restore(attack.state)
    const commands: Command[] = [0, 1, 2].map((rev) => ({ kind: 'END_TURN', rev }))
    expect(replayRunBattle(s.runConfig!, commands)).toStrictEqual(resumed)
    expect(applyCommand(resumed, commands[2])).toMatchObject({ ok: false, error: 'STALE', events: [] })
  })
  it('한 타씩 생존과 반격, 기절·약화·시간 압박을 적용한다', () => {
    const third = finish(finish(setup()).state).state
    const weakened = restore(third)
    weakened.enemies[0].disrupted = true
    expect(intent(weakened).hits).toEqual([5, 9])
    weakened.enemies[0].stunned = true
    expect(intent(weakened).cancelled).toBe(true)
    expect(finish(weakened).state.student.hp).toBe(69)
    const dying = restore(third)
    dying.student.hp = 9
    const lost = finish(dying)
    expect(lost.state.phase).toBe('LOST')
    expect(lost.events.filter((e) => e.type === 'DAMAGE')).toHaveLength(1)
    third.student.block = 9
    third.student.counter = { uid: 'c0', amount: 99 }
    third.advanced!.counters = ['counter']
    const won = finish(third)
    expect(won.state.phase).toBe('WON')
    expect(won.events.filter((e) => e.type === 'DAMAGE' && e.target === 'student')).toHaveLength(1)
    expect(won.events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
    expect(won.state.advanced?.usedRelics).not.toContain('R49')
    const late = setup()
    late.turn = 7
    expect(intent(late).hits).toEqual([17])
    expect(finish(late).state.student.hp).toBe(63)
  })
  it('0.7은 신규 전투·유물을 받지 않고 기존 판에 전투 기록을 추가하지 않는다', () => {
    expect(isDawnRuleset(runRuleset071)).toBe(true)
    expect(isDawnRuleset(runRuleset07)).toBe(true)
    expect(() => setup([], { ruleset: runRuleset07 })).toThrow()
    expect(() => setup([], { period: 97 })).toThrow()
    expect(() =>
      setup([], { ruleset: runRuleset07, encounter: 'HEAD_98', period: 98, relics: ['R49'] }),
    ).toThrow()
    const prior = setup([], { ruleset: runRuleset07, encounter: 'HEAD_98', period: 98 })
    expect(prior).not.toHaveProperty('relics071')
    const current = setup([], { encounter: 'HEAD_98', period: 98 })
    const a = finish(prior),
      b = finish(current)
    expect(a.events).toEqual(b.events)
    expect(a.state.student).toEqual(b.state.student)
    expect(a.state.enemies).toEqual(b.state.enemies)
  })
})

describe('사건 예약과 유물', () => {
  it('첫 손과 정신력, 방어는 시험에서도 한 번 합산하며 강제 예약 실물을 보존한다', () => {
    const deck = Array<string>(11).fill('BA02')
    const s = setup(deck, {
      period: 98,
      encounter: 'HEAD_98',
      effects: { hand: 4, block: 24, energy: 3 },
      reservedUid: 'c10',
      relics: ['R49', 'R51', 'R19'],
    })
    expect(s.hand).toHaveLength(9)
    expect(s.hand[0]).toBe('c10')
    expect(s.student).toMatchObject({ energy: 8, block: 37 })
    expect(s.relics071).toStrictEqual({ plays: 0, last: 1, used: ['R49'] })
    const t = finish(s).state
    expect(t.student).toMatchObject({ energy: 6, block: 0 })
    expect(t.hand).toHaveLength(5)
    const u = finish(t).state
    expect(u.student).toMatchObject({ energy: 5, block: 0 })
    expect(u.relics071?.used).toEqual(['R49', 'R51'])
    expect(createRunBattle(s.runConfig!)).toStrictEqual(s)
    expect(setup(deck, { effects: { hand: -4 }, reservedUid: 'c10' }).hand).toEqual(['c10'])
    expect(() => setup(deck, { effects: { hand: -4 }, reservedUids: ['c0', 'c1'] })).toThrow()
    expect(() => setup(deck, { effects: { hand: 5 } })).toThrow()
  })
  it('R50은 0비용 포함 세 번째 카드에만 발동하고 R52는 손이 가득 차도 소비한다', () => {
    const s = setup(
      [
        'HO10',
        'HI15',
        'HO07',
        'HO07',
        'BA01',
        'BA01',
        'BA01',
        'BA01',
        'BA01',
        'BA01',
        'BA01',
        'BA01',
        'BA01',
      ],
      { effects: { hand: 4 }, reservedUids: ['c0', 'c1', 'c2', 'c3'], relics: ['R50', 'R52'] },
    )
    const t = play(play(s, 0).state, 1).state
    const u = play(t, 2)
    expect(u.state.relics071).toMatchObject({ plays: 3, used: ['R50', 'R52'] })
    expect(u.state.student.block).toBe(14)
    expect(u.events.flatMap((e) => (e.type === 'ADVANCED' && e.relicId ? [e.effect] : []))).toEqual([
      'R50',
      'R52',
    ])
    expect(play(u.state, 3).state.student.block).toBe(19)
    const full = restore(s)
    full.dawn!.lunch = 1
    const one = play(full, 2)
    expect(one.state.hand).toHaveLength(9)
    expect(one.events.filter((e) => e.type === 'DRAW')).toHaveLength(1)
    expect(one.state.relics071?.used).toEqual(['R52'])
  })
  it('턴을 넘긴 뒤에도 전투 중 세 번째 직접 사용을 세고 자동 타격과 결제 대기는 제외한다', () => {
    const s = setup(['HI01', 'HI12', 'HO11'], { relics: ['R50', 'R53'] })
    const t = finish(play(play(s, 0).state, 1).state).state
    expect(t.relics071?.plays).toBe(2)
    const pending = play(t, 2).state
    expect(pending.relics071).toStrictEqual(t.relics071)
    const done = commit(restore(pending), { kind: 'CHOOSE', uid: 'c3', rev: pending.rev })
    expect(done.state.relics071).toMatchObject({ plays: 3, used: ['R50', 'R53'] })
    // Discarding a two-cost BA02 gives 6 through HO11 before the shirt adds 9.
    expect(done.events.flatMap((e) => (e.type === 'BLOCK_GAINED' ? [e.amount] : []))).toEqual([6, 9])
    expect(done.state.student).toMatchObject({ energy: 5, block: 15 })
    expect(done.state.festival?.paid).toBe(1)
  })
  it('R53은 무료 기술을 건너뛰고 할인 후 실제 지불한 SKILL의 충전만 돌려준다', () => {
    const s = setup(['HO10', 'HI08', 'HI08', 'BA02'], { relics: ['R53'] })
    s.cards.c1.discount = 1
    const t = play(play(s, 0).state, 1).state
    expect(t.relics071?.used).toEqual([])
    const u = play(t, 2).state
    expect(u.student.energy).toBe(5)
    expect(u.festival?.paid).toBe(1)
    expect(u.relics071?.used).toEqual(['R53'])
  })
  it('R54는 6×3 중 방어 8을 통과한 첫 4만 줄이고 셋째 타는 그대로 받는다', () => {
    const s = setup([], { period: 86, encounter: 'DAWN_PHOTO', relics: ['R54'] })
    s.student.block = 8
    const unlocked = finish(s).state
    expect(unlocked.relics071?.used).toEqual([])
    unlocked.student.block = 8
    unlocked.enemies[1].stunned = true
    const forecast = preview(unlocked, { kind: 'END_TURN', rev: unlocked.rev })
    expect(forecast).toMatchObject({ loss: 6, finalHp: 74 })
    const result = finish(restore(unlocked))
    const packets = result.events.filter((e) => e.type === 'DAMAGE')
    expect(packets.map((e) => [e.blocked, e.reduced ?? 0, e.damage])).toEqual([
      [6, 0, 0],
      [2, 4, 0],
      [0, 0, 6],
    ])
    expect(result.state.student.hp).toBe(74)
    expect(result.state.relics071?.used).toEqual(['R54'])
    expect(result.events.filter((e) => e.type === 'ADVANCED' && e.effect === 'R54')).toMatchObject([
      { amount: 4 },
    ])
  })
  it('R54는 직접 지불·회피·완전 방어를 건너뛰며 다른 보호가 먼저 적용된다', () => {
    const s = setup(['SC01'], { relics: ['R54'] })
    const t = play(s, 0).state
    expect(t.student.hp).toBeLessThan(s.student.hp)
    expect(t.relics071?.used).toEqual([])
    t.student.dodge = 1
    expect(finish(t).state.relics071?.used).toEqual([])
    const v = restore(s)
    v.student.block = 5
    v.advanced!.reduce = 2
    v.student.counter = { uid: 'c1', amount: 20 }
    v.advanced!.counters = ['counter']
    const hit = finish(v)
    expect(hit.events.find((e) => e.type === 'DAMAGE')).toMatchObject({
      raw: 11,
      disrupted: 2,
      blocked: 5,
      reduced: 4,
      damage: 0,
    })
    expect(hit.state.enemies[0].hp).toBe(86)
    expect(hit.state.relics071?.used).toEqual(['R54'])
  })
  it('연속 번호 중복은 상태를 그대로 돌려주고 유물·비용·독·반사 사건은 연쇄 발동하지 않는다', () => {
    const owned = Object.keys(eventRelics071)
    expect(owned).toEqual(['R49', 'R50', 'R51', 'R52', 'R53', 'R54'])
    const s = setup([], { relics: owned })
    expect(advancedStatus(s)).toHaveLength(7)
    expect(owned.map(advancedLabel)).toEqual(owned.map((id) => eventRelics071[id].displayName))
    let state = emptyRelics071()
    for (const source of ['poison', 'hpCost', 'relic', 'reflection', 'event']) {
      const event = { seq: state.last + 1, kind: 'hit' as const, hpDamage: 8, source }
      const r = relicStep071(state, owned, event)
      expect(r.hpDamage).toBe(8)
      expect(r.effects).toEqual([])
      const replay = relicStep071(r.state, owned, event)
      expect(replay).toEqual({ ignored: true, hpDamage: null, effects: [], state: r.state })
      state = JSON.parse(JSON.stringify(r.state))
    }
    const hit = relicStep071(state, owned, {
      kind: 'hit',
      seq: state.last + 1,
      source: 'enemyAttack',
      hpDamage: 10,
    })
    expect(hit.hpDamage).toBe(3)
    expect(hit.effects).toEqual([{ id: 'R54', op: 'reduce', value: 7 }])
    expect(
      relicStep071(hit.state, owned, {
        kind: 'hit',
        seq: hit.state.last + 1,
        source: 'enemyAttack',
        hpDamage: 10,
      }).hpDamage,
    ).toBe(10)
  })
})
