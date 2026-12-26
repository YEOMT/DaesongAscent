import { describe, expect, test } from 'vitest'
import guide from '../docs/brief/v0.2-b/data/cards.json'
import feedback from '../docs/brief/v0.2-b/data/feedback-cases.json'
import intents from '../docs/brief/v0.2-b/data/intent-guide.json'
import {
  applyCommand,
  battleCard,
  canHold,
  cardDetails,
  cardFace,
  cardsB,
  choices,
  comeback,
  createBattle,
  createPracticeB,
  createRunBattle,
  effectiveCard,
  enemyData,
  intentHelp,
  plan,
  playOptions,
  projectPlay,
  replayRunBattle,
  runRulesetB,
  validate,
  type CombatEvent,
  type CombatState,
  type Command,
  type PlayCommand,
  type Subject,
} from '../src/core'

type Encounter = keyof typeof periods
type Damage = Extract<CombatEvent, { type: 'DAMAGE' }>
type Input = Partial<PlayCommand>
const periods = { BOOK: 1, RUSH: 4, BROADCAST: 7, NOISE: 7, EXAM: 20 } as const

// Synthetic hands are test-local. The playable run never accepts a caller's
// desired order, arbitrary HP/intent fixture, or an injected RNG result.
function battle(hand: string[] = [], encounter: Encounter = 'EXAM', subject: Subject = 'EN', hp = 80) {
  const ids = hand.concat(Array<string>(Math.max(0, 5 - hand.length)).fill('BA02'))
  const s = createRunBattle({
    ruleset: runRulesetB,
    subject,
    period: periods[encounter],
    encounter,
    seed: 813,
    hp,
    deck: ids.map((value, i) => ({
      id: value.slice(0, 4),
      uid: 'r' + i,
      upgrade: value.endsWith('+') ? 1 : 0,
    })),
  })
  s.hand = Object.keys(s.cards)
  return s
}
function act(s: CombatState, c: Command) {
  const before = structuredClone(s)
  const r = applyCommand(s, c)
  expect(s).toEqual(before)
  if (!r.ok) throw new Error(JSON.stringify(c) + ' rejected ' + r.error)
  const next = r.state
  const owners = [...next.draw, ...next.hand, ...next.exhaust, ...next.discard, ...next.resolving]
  expect(owners.sort()).toEqual(Object.keys(next.cards).sort())
  expect(next.resolving).toEqual([])
  expect(JSON.parse(JSON.stringify(next))).toEqual(next)
  const hits = r.events.filter((e): e is Damage => e.type === 'DAMAGE')
  return { s: next, hits, events: r.events }
}
function end(s: CombatState) {
  return act(s, { kind: 'END_TURN', rev: s.rev })
}
function command(s: CombatState, id: string, fields: Input = {}): PlayCommand {
  const uid = fields.uid ?? s.hand.find((k) => s.cards[k].id === id)
  if (!uid) throw new Error('Missing ' + id)
  const option = playOptions(s, uid).find((c) =>
    Object.entries(fields).every(([k, v]) => c[k as keyof PlayCommand] === v),
  )
  if (!option) throw new Error('Missing command ' + id + ' ' + JSON.stringify(fields))
  return option
}
function play(s: CombatState, id: string, fields?: Input) {
  return act(s, command(s, id, fields))
}
function reject(s: CombatState, c: Command) {
  const before = structuredClone(s)
  const result = applyCommand(s, c)
  expect(result.ok).toBe(false)
  expect(result.events).toEqual([])
  expect(result.state).toBe(s)
  expect(s).toEqual(before)
}
function next(s: CombatState) {
  return plan(s, s.enemies[0]).hits
}
function damage(s: CombatState, id: string) {
  return play(s, id).hits[0].raw
}
function second(subject: Subject, hand: string[] = [], block = 0) {
  const start = battle(hand, 'EXAM', subject)
  start.student.block = block
  return end(start).s
}

describe('B • 기술', () => {
  test('T01 · 강화와 가공은 별도. 버림과 재추첨 뒤 최초 사용에서만 가산', () => {
    for (const glue of ['TE05', 'TE05+']) {
      let s = battle([glue, 'BA01+', 'TE07', 'TE05', 'BA02'], 'EXAM', 'TE')
      s = play(s, 'TE05', { mode: 'process', targetUid: 'r1' }).s
      expect(s.cards.r1.processed).toBe(glue === 'TE05' ? 6 : 9)
      reject(s, { kind: 'PLAY', uid: 'r3', rev: s.rev, mode: 'process', targetUid: 'r1' })
      s = play(s, 'TE07', { targetUid: 'r1' }).s
      expect(s.discard).toContain('r1')
      s = end(s).s
      const pen = play(s, 'BA01')
      expect(pen.hits[0].raw).toBe(glue === 'TE05' ? 16 : 19)
      expect(pen.s.cards.r1).toEqual({ id: 'BA01', upgrade: 1 })
      expect(damage(end(pen.s).s, 'BA01')).toBe(10)
    }
  })
  test('T02 · 부품 상한 이후 소모. 분해와 아치 선택', () => {
    const s = battle(['TE05', 'BA03', 'TE07+', 'TE03'], 'EXAM', 'TE')
    s.student.parts = 4
    expect(play(s, 'TE05', { mode: 'store' }).s.student.parts).toBe(4)
    const t = play(s, 'TE05', { mode: 'process', targetUid: 'r1' }).s
    expect(t.student.parts).toBe(3)
    const smack = play(t, 'BA03')
    expect(smack.hits[0].raw).toBe(10)
    expect(smack.s.enemies[0].openingTurns).toBe(1)
    reject(s, { kind: 'PLAY', uid: 'r2', targetUid: 'r2', rev: 0 })
    reject(s, { kind: 'PLAY', uid: 'r2', rev: 0 })
    expect(play(s, 'TE07', { targetUid: 'r0' }).s.student.block).toBe(4)
    for (const spend of [0, 1]) {
      expect(play(s, 'TE03', { spend }).s.student).toMatchObject({ block: spend ? 17 : 11, parts: 4 - spend })
    }
  })
  test('T03 · 설치 수명 · 회피보다 앞선 차단 · 소멸 후 복귀', () => {
    const s = battle(['TE01', 'TE07', 'BA01', 'TE06', 'TE06'], 'RUSH', 'TE')
    const a = play(play(s, 'TE01').s, 'TE07', { targetUid: 'r2' }).s
    const b = play(a, 'TE06').s
    expect(b.exhaust).toEqual(['r3'])
    expect(b.student).toMatchObject({ energy: 1, parts: 0, chair: { amount: 12, stages: 2 } })
    b.student.parts = 3
    b.student.energy = 2
    reject(b, command(b, 'TE06'))
    const t = end(b).s
    expect(t.student.chair?.stages).toBe(1)
    t.student.dodge = 1
    const r = end(t)
    expect(r.hits[0]).toMatchObject({ dodged: true, damage: 0, blockBefore: 12, blockAfter: 12 })
    expect(r.s.student.chair).toBeUndefined()
    expect(createRunBattle(r.s.runConfig!).hand).toContain('r3')
  })
  test('T04 · 회피·부분은 넘어가고 완전 방어한 공격에 발사대 한 번 발동', () => {
    const s = end(battle(['TE08', 'EN07'], 'NOISE', 'TE')).s
    Object.assign(s.student, { parts: 3, dodge: 1, block: 6 })
    const prepared = play(play(s, 'TE08').s, 'EN07').s
    const r = end(prepared)
    expect(r.hits.map((e) => [e.cause, e.damage])).toEqual([
      [undefined, 0],
      [undefined, 0],
      ['launcher', 18],
    ])
    expect(r.s.student.launcher).toBeUndefined()
    expect(r.s.student.counter).toBeUndefined()
    const upgraded = battle(['TE08+'], 'BOOK', 'TE')
    Object.assign(upgraded.student, { parts: 3, block: 7 })
    expect(end(play(upgraded, 'TE08').s).hits[1]).toMatchObject({ cause: 'launcher', raw: 24 })
  })
  test('T05 · 보류 1회, 사용·분해, 손패 9장, 재현의 소유권 보존', () => {
    const base = battle(['TE06', 'TE07', 'TE01', 'TE05', 'TE08'], 'EXAM', 'TE')
    const s = createRunBattle(base.runConfig!)
    expect(canHold(s, 'r0')).toBe(true)
    const held: Command = { kind: 'HOLD', uid: 'r0', rev: 0 }
    const a = act(s, held).s
    expect(a.played).toEqual([])
    expect(a.student.plays).toBe(0)
    expect(a.cards.r0.held).toBe(true)
    reject(a, { ...held, rev: 1 })
    const sacrifice = play(a, 'TE07', { targetUid: 'r0' }).s
    expect(sacrifice.cards.r0).toEqual({ id: 'TE06', upgrade: 0, exhaust: true, holdUsed: true })
    const installed = play(play(play(a, 'TE01').s, 'TE07', { targetUid: 'r3' }).s, 'TE06').s
    expect(installed.cards.r0.held).toBeUndefined()
    const b = end(a).s
    expect(canHold(b, 'r0')).toBe(false)
    expect(b.cards.r0.held).toBeUndefined()
    expect(replayRunBattle(s.runConfig!, [held, { kind: 'END_TURN', rev: 1 }])).toEqual(b)
    let many = battle(Array<string>(11).fill('TE08'), 'NOISE', 'TE')
    many.draw = many.hand.splice(5)
    for (const uid of many.hand) many = act(many, { kind: 'HOLD', uid, rev: many.rev }).s
    many = end(many).s
    expect(many.hand).toHaveLength(9)
    expect(many.draw).toHaveLength(2)
    expect(many.hand.slice(0, 5)).toEqual(['r0', 'r1', 'r2', 'r3', 'r4'])
  })
})
describe('B • 체육', () => {
  test('P01 · 첫 공격 순서. 셔틀런은 한 번만 뽑고 방어는 순서에 영향 없음', () => {
    for (const first of ['PE05', 'PE01']) {
      const s = battle(['PE01', 'PE05', 'PE07', 'PE01'], 'EXAM', 'PE')
      const a = play(play(s, first).s, first === 'PE05' ? 'PE01' : 'PE05').s
      expect(a.enemies[0].hp).toBe(108)
      expect(play(a, 'PE07').s.student).toMatchObject({ momentum: 0, block: first === 'PE05' ? 13 : 10 })
      expect(play(a, 'PE01').events.some((e) => e.type === 'DRAW')).toBe(false)
      expect(play(play(s, 'BA02').s, 'PE05').s.student.momentum).toBe(2)
    }
    expect(play(battle(['BA01']), 'BA01').s.student.momentum).toBe(0)
  })
  test('P02 · 기세 0~3 × 펌핑. 공격 종료는 방어·보조와 유지 모드만 허용', () => {
    for (const momentum of [0, 1, 2, 3])
      for (const primed of [false, true]) {
        const s = battle(['PE04', 'PE08', 'PE02', 'BA02', 'EN06'], 'EXAM', 'PE')
        Object.assign(s.student, { momentum, primed })
        const mat = play(s, 'PE04')
        expect(mat.hits.reduce((n, e) => n + e.raw, 0)).toBe((8 + 4 * momentum) * (primed ? 2 : 1))
        expect(mat.s.student.momentum).toBe(0)
        expect(play(mat.s, 'PE08').hits[0].raw).toBe(4)
        const finish = play(s, 'PE08')
        expect(finish.hits[0].raw).toBe((4 + 7 * momentum) * (primed ? 2 : 1))
        expect(finish.s.student).toMatchObject({ momentum: 0, attackLocked: true })
        reject(finish.s, command(finish.s, 'PE04'))
        reject(finish.s, command(finish.s, 'EN06', { mode: 'convert' }))
        expect(cardFace(finish.s, 'r4').locked).toBeUndefined()
        expect(play(finish.s, 'EN06', { mode: 'keep' }).s.student.block).toBe(6)
        expect(play(play(finish.s, 'BA02').s, 'PE02').s.student.primed).toBe(true)
        expect(end(finish.s).s.student.attackLocked).toBe(false)
      }
  })
  test('P03 · 역전 임계와 1턴 만료. 자기 지불·방어는 피격과 별도', () => {
    for (const hp of [40, 41])
      for (const loss of [7, 8]) {
        const s = battle(['PE03', 'PE06', 'PE02'], 'EXAM', 'PE', hp)
        s.student.lastLoss = loss
        const active = hp === 40 || loss === 8
        expect(comeback(s.student)).toBe(active)
        expect(damage(s, 'PE03')).toBe(active ? 26 : 13)
        expect(play(s, 'PE06').s.student.block).toBe(active ? 8 : 0)
        expect(damage(play(s, 'PE02').s, 'PE03')).toBe(active ? 52 : 26)
      }
    const s = play(battle(['SC01', 'PE03'], 'BOOK', 'PE'), 'SC01').s
    const t = end(s).s
    expect(t.student.lastLoss).toBe(7)
    expect(damage(t, 'PE03')).toBe(13)
    t.student.lastLoss = 8
    expect(damage(t, 'PE03')).toBe(26)
    expect(damage(end(t).s, 'PE03')).toBe(13)
  })
})

describe('B • 가속과 연결', () => {
  test('L01 · 전투실 시드 813의 세 경로 고정', () => {
    const s = createBattle({ deck: 'EN', encounter: 'BROADCAST', seed: 813 })
    const t = end(play(play(s, 'BA01').s, 'BA02').s).s
    expect(t.hand.map((k) => t.cards[k].id)).toEqual(['BA02', 'BA01', 'EN04', 'BA02', 'BA01'])
    for (const [first, second, hp, hpLeft] of [
      ['BA01', 'BA01', 56, 15],
      ['BA02', 'BA02', 80, 33],
      ['BA01', 'EN04', 80, 24],
    ] as const) {
      const r = end(play(play(t, first).s, second).s).s
      expect([r.student.hp, r.enemies[0].hp]).toEqual([hp, hpLeft])
    }
  })
  test('F01 · 실제 수치 자료 7개와 선처치·추가 피해·원본 취소', () => {
    for (const [loss, block, dodge, rush, echo, follow] of feedback.elite) {
      const s = battle([], 'BROADCAST')
      s.enemies[0].chargeLoss = Number(loss)
      const t = end(s).s
      Object.assign(t.student, { block, dodge: Number(dodge) })
      const result = end(t)
      expect(result.hits[0].damage).toBe(rush)
      expect(result.hits[1]?.damage ?? 0).toBe(echo)
      expect(next(result.s)[0] ?? 0).toBe(follow)
      expect(result.s.enemies[1].intent).toBe('noise')
      expect(plan(result.s, result.s.enemies[1]).hits).toEqual([5])
    }
    const prepared = end(battle(['BA01', 'BA03', 'EN07'], 'BROADCAST')).s
    const t = play(prepared, 'BA03').s
    t.student.block = 16
    expect(end(t).hits.map((e) => e.damage)).toEqual([4, 10])
    for (const index of [0, 1]) {
      const s = structuredClone(prepared)
      s.enemies[index].hp = 7
      const k = play(s, 'BA01', { target: s.enemies[index].instanceId }).s
      if (index === 0) expect(intentHelp(k, k.enemies[1]).title).toContain('취소')
      expect(end(k).hits.map((e) => e.damage)).toEqual(index === 0 ? [] : [20])
    }
    prepared.student.block = 20
    prepared.enemies[0].hp = 10
    const r = end(play(prepared, 'EN07').s)
    expect(r.hits.map((e) => e.damage)).toEqual([0, 10])
    expect(r.events.filter((e) => e.type === 'LINK_CANCELLED')).toHaveLength(1)
    expect(r.s.enemies[1].intent).toBe('noise')
  })
  test('F02 · HP 24에 같은 다섯 장, 가공 대상에 따라 패배와 완전 방어', () => {
    const s = end(battle(['TE05', 'BA01', 'BA01', 'BA02', 'BA02'], 'BROADCAST', 'TE', 29)).s
    expect(s.student.hp).toBe(24)
    for (const [targetUid, id] of [
      ['r1', 'BA01'],
      ['r3', 'BA02'],
    ]) {
      const a = play(s, 'TE05', { mode: 'process', targetUid }).s
      const c = play(play(a, id, { uid: targetUid }).s, id).s
      expect(c.student).toMatchObject({ energy: 0, parts: 0 })
      const result = end(c)
      if (id === 'BA01') {
        expect(c.enemies[0].hp).toBe(32)
        expect(result.s.phase).toBe('LOST')
        expect(result.hits[1]).toMatchObject({ raw: 10, damage: 4, overkill: 6 })
      } else {
        expect(c.student.block).toBe(22)
        expect(result.s.student.hp).toBe(24)
        expect(result.s.enemies[0].intent).toBe('fall')
      }
    }
  })
  test('W01 · 필통 순서, 방어 흡수와 타격별 내림, 사망 시 만료', () => {
    for (const block of [0, 10]) {
      const s = battle(['BA03', 'BA01', 'BA01'], 'RUSH')
      s.enemies[0].block = block
      const a = play(s, 'BA03').s
      expect(cardFace(a, 'r1').effects[0].value).toBe('10')
      const b = play(a, 'BA01').s
      expect(b.enemies[0].chargeLoss).toBe(14 - block)
      expect(play(b, 'BA01').s.enemies[0].chargeLoss).toBe(24 - block)
      expect(play(play(play(s, 'BA01').s, 'BA01').s, 'BA03').s.enemies[0].chargeLoss).toBe(18 - block)
      expect(play(play(s, 'BA01').s, 'BA03').s.enemies[0].chargeLoss).toBe(11 - block)
    }
    const s = battle(['BA03', 'BA01', 'BA02'], 'BROADCAST')
    const a = play(s, 'BA03').s
    expect(cardFace(a, 'r1').effects[0].value).toBe('7')
    expect(cardFace(a, 'r1', undefined, 'e1').effects[0].value).toBe('10')
    expect(cardFace(a, 'r1', undefined, 'e2').effects[0].value).toBe('7')
    a.enemies[0].hp = 1
    expect(play(a, 'BA01').s.enemies[0].openingTurns).toBeUndefined()
  })
  test('W02 · 더 긴 빈틈 유지, 한 번씩 감소. 펌핑·역전·빈틈의 순서', () => {
    const s = battle(['BA03+', 'BA03', 'BA01'], 'BROADCAST')
    const a = play(play(s, 'BA03').s, 'BA03').s
    expect(a.enemies[0]).toMatchObject({ openingTurns: 2, chargeLoss: 10 })
    const b = end(a).s
    expect(b.enemies[0].openingTurns).toBe(1)
    expect(damage(b, 'BA01')).toBe(10)
    expect(end(b).s.enemies[0].openingTurns).toBeUndefined()
    const t = battle(['BA03', 'PE02', 'PE03'], 'EXAM', 'PE', 40)
    const boosted = play(play(t, 'BA03').s, 'PE02').s
    expect(cardFace(boosted, 'r2').effects[0].value).toBe('78')
    expect(damage(boosted, 'PE03')).toBe(78)
    expect(damage(play(play(t, 'PE02').s, 'BA03').s, 'PE03')).toBe(39)
  })
  test('W03 · 빈틈 적용 대상과 고정 피해. feedback-cases 타격별 결과', () => {
    const results: Record<string, number[]> = {}
    const s = battle(['BA01', 'PE04+', 'TE05'], 'EXAM', 'TE')
    s.enemies[0].openingTurns = 1
    results.pen = [damage(s, 'BA01')]
    results.upgrade_mat = play(s, 'PE04').hits.map((e) => e.raw)
    results.process_pen = [damage(play(s, 'TE05', { mode: 'process', targetUid: 'r0' }).s, 'BA01')]
    const v = battle(['SC02'], 'BROADCAST', 'SC')
    v.enemies[0].openingTurns = 1
    v.student.heat = 3
    const eruption = play(v, 'SC02')
    expect(eruption.hits.map((e) => e.raw)).toEqual([25, 17])
    results.eruption = [eruption.hits[0].raw]
    const teacher = second('EN', ['BA01', 'BA03'], 8)
    const r = play(play(teacher, 'BA03').s, 'BA01')
    expect(r.hits.map((e) => e.raw)).toEqual([10, 8])
    results.return = [r.hits[1].raw]
    const p = battle(['PE03'], 'EXAM', 'PE', 40)
    p.student.primed = true
    p.enemies[0].openingTurns = 2
    results.spike = [damage(p, 'PE03')]
    const counter = battle(['TE08'], 'BOOK', 'TE')
    counter.enemies[0].openingTurns = 2
    Object.assign(counter.student, { parts: 3, block: 7 })
    results.counter = [end(play(counter, 'TE08').s).hits[1].raw]
    const te = second('TE', ['BA01', 'BA03'])
    const stand = play(te, 'BA03', { target: 'e2' }).s
    expect(stand.enemies[1].openingTurns).toBeUndefined()
    results.stand = [play(stand, 'BA01', { target: 'e2' }).hits[0].raw]
    for (const [name, , , expected] of feedback.opening) expect(results[String(name)]).toEqual(expected)
    const en = battle(['EN03', 'EN06', 'EN08'], 'NOISE')
    en.student.block = 10
    en.enemies[0].openingTurns = 2
    expect(damage(en, 'EN03')).toBe(15)
    expect(play(en, 'EN06', { mode: 'convert' }).hits[0].raw).toBe(12)
    expect(end(play(en, 'EN08').s).hits[1].raw).toBe(8)
  })
  test('W04 · 일반·정예 문턱 직전/달성. 적 단계와 돌진 때 때려도 소급하지 않음', () => {
    for (const [encounter, threshold] of [
      ['RUSH', 14],
      ['BROADCAST', 18],
    ] as const) {
      const s = battle(['BA01', 'BA01', 'BA03', 'EN08+'], encounter)
      for (const near of [false, true]) {
        s.enemies[0].block = 18 - threshold + Number(near)
        const a = play(play(play(s, 'BA01').s, 'BA01').s, 'BA03').s
        expect(plan(a, a.enemies[0]).next).toBe(near ? 20 : 10)
        expect(a.enemies[0].chargeLoss).toBe(threshold - Number(near))
        const b = end(a).s
        expect(next(play(b, 'BA01').s)).toEqual([near ? 20 : 10])
        expect(end(end(b).s).s.enemies[0].chargeLoss).toBe(0)
      }
      s.enemies[0].block = 0
      s.student.block = 20
      const c = play(play(s, 'BA01').s, 'EN08').s
      expect(end(c).hits.find((e) => e.cause === 'reserve')?.damage).toBe(12)
      expect(next(end(c).s)).toEqual([20])
    }
  })
})

describe('B • 교사 네 주기와 공개 예고', () => {
  test('B01 · 고쳐쓰기 둘째 카드, 순번·기록·자동 타격 분리', () => {
    for (const [first, id, total, writing] of [
      ['BA02', 'BA01', 15, 16],
      ['BA01', 'BA02', 7, 32],
    ] as const) {
      const s = second('EN', ['BA01', 'BA02', 'TE08'], 8)
      const held = act(s, { kind: 'HOLD', uid: 'r2', rev: s.rev }).s
      expect(held.student.plays).toBe(0)
      const a = play(held, first).s
      expect(intentHelp(a, a.enemies[0]).next).toBe('16/32')
      const b = play(a, id).s
      expect(b.student.plays).toBe(2)
      expect(b.enemies[0]).toMatchObject({ hp: 116 - total, note: 8, revision: writing === 16 })
      expect(intentHelp(b, b.enemies[0]).next).toBe(String(writing))
      const c = end(b).s
      expect(c.student.hp).toBe(78)
      expect(next(c)).toEqual([writing])
      expect(end(c).s.enemies[0].note).toBe(0)
    }
    const partial = second('EN', ['BA01'], 3)
    expect(intentHelp(partial, partial.enemies[0]).next).toBe('21/27')
    const failure = end(play(partial, 'BA01').s).s
    expect(next(failure)).toEqual([27])
    expect(next(play(failure, 'BA01').s)).toEqual([27])
    const dodge = battle()
    Object.assign(dodge.student, { block: 8, dodge: 1 })
    expect(next(end(end(dodge).s).s)).toEqual([24])
  })
  test('B02 · 비커는 서로 다른 공격 원형만 세고 열·타수·강화와 독립', () => {
    const s = second('SC', ['BA01', 'BA01+', 'BA03', 'PE04'])
    s.student.heat = 2
    const duplicate = play(play(s, 'BA01').s, 'BA01').s
    expect(duplicate.enemies[0]).toMatchObject({ beaker: 1, stamps: ['BA01'] })
    const different = play(play(s, 'BA03').s, 'BA01').s
    expect(next(s)).toEqual([14])
    expect(next(end(s).s)).toEqual([30])
    expect(next(end(duplicate).s)).toEqual([22])
    expect(next(end(play(s, 'PE04').s).s)).toEqual([22])
    expect(next(end(different).s)).toEqual([14])
    const reset = end(end(different).s).s
    expect(reset.enemies[0]).toMatchObject({ beaker: 0, stamps: [] })
    expect(reset.student.heat).toBe(2)
  })
  test('B03 · 지지대 내구·철거·예약과 파괴 한 번, 본체 선처치', () => {
    const s = second('TE', ['BA01', 'BA03', 'TE05', 'SC02', 'EN08'])
    expect(s.enemies[1]).toMatchObject({ id: 'stand', hp: 11, instanceId: 'e2', intent: null })
    expect(next(end(s).s)).toEqual([25])
    const hit = play(s, 'BA01', { target: 'e2' }).s
    expect(next(end(hit).s)).toEqual([18])
    const destroyed = play(hit, 'BA03', { target: 'e2' })
    expect(destroyed.hits.map((e) => e.raw)).toEqual([4, 8])
    expect(destroyed.s.enemies).toHaveLength(1)
    expect(next(end(destroyed.s).s)).toEqual([14])
    const processed = play(s, 'TE05', { mode: 'process', targetUid: 'r0' }).s
    const broken = play(processed, 'BA01', { target: 'e2' })
    expect(broken.hits.map((e) => e.raw)).toEqual([13, 8])
    expect(next(end(broken.s).s)).toEqual([14])
    const reserve = play(hit, 'EN08', { target: 'e2' }).s
    reserve.student.block = 14
    expect(end(reserve).hits.map((e) => e.raw)).toEqual([10, 4, 8])
    expect(next(end(reserve).s)).toEqual([14])
    s.student.heat = 3
    s.enemies[0].openingTurns = 1
    expect(play(s, 'SC02').hits.map((e) => e.raw)).toEqual([25, 17, 8])
    s.enemies[0].hp = 7
    const won = play(s, 'BA01')
    expect(won.s.phase).toBe('WON')
    expect(won.s.enemies).toHaveLength(1)
    expect(play(s, 'SC02').hits).toHaveLength(1)
  })
  test('B04 · 착지 0/6/18과 직전 피격량. 회피 후 시간 가산도 없음', () => {
    for (const loss of [0, 1, 4, 5, 10]) {
      const s = second('PE', ['PE03'])
      s.student.block = 18 - loss
      const t = end(s).s
      expect(next(t)).toEqual(loss === 0 ? [] : [loss <= 4 ? 6 : 18])
      expect(t.student.lastLoss).toBe(loss)
      expect(damage(t, 'PE03')).toBe(loss >= 8 ? 26 : 13)
    }
    const dodge = second('PE')
    dodge.student.dodge = 1
    dodge.turn = 8
    const c = end(dodge).s
    expect(plan(c, c.enemies[0]).cancelled).toBe(true)
    expect(end(c).hits).toEqual([])
  })
  test('B05 · 6/7/9/10 턴의 종, 첫 타 가산과 32 상한. 6턴 처치에는 종이 없다', () => {
    let s = battle(['BA01'])
    for (let turn = 1; turn <= 10; turn++) {
      s.student.block = 99
      s.enemies[0].openingTurns = 2
      const p = plan(s, s.enemies[0])
      const r = end(s)
      expect(r.hits.map((e) => e.raw)).toEqual(p.hits)
      expect(p.hits).toEqual([[8], [5, 5], [32], [8], [5, 5], [32], [14], [11, 5], [32], [18]][turn - 1])
      expect(r.events.some((e) => e.type === 'BELL')).toBe(turn === 6 || turn === 9)
      if (turn === 6 || turn === 9) {
        expect(intentHelp(s, s.enemies[0]).next).toBe(turn === 6 ? '14' : '18')
        s.enemies[0].hp = 1
        expect(play(s, 'BA01').events.some((e) => e.type === 'BELL')).toBe(false)
      }
      s = r.s
    }
  })
  test('H09 · 26가지 행동의 이번 위력·다음 후보·요약·상세를 실제 실행과 대조', () => {
    const keys = new Set<string>()
    function verify(s: CombatState, slot: number, key: string) {
      const e = s.enemies[slot]
      const p = plan(s, e)
      const h = intentHelp(s, e)
      keys.add(key)
      expect(h.title.length).toBeGreaterThan(2)
      expect(h.text.length).toBeGreaterThan(2)
      expect(h.action.length).toBeGreaterThan(1)
      expect(h.title).toContain(h.action)
      expect(h.title).not.toMatch(/피해 한 번|피해 두 번/)
      if (s.config.encounter === 'BOOK' || s.config.encounter === 'NOISE') expect(h.detail).toBe('')
      else expect(h.detail.length).toBeGreaterThan(2)
      expect(h.detail).not.toBe(h.text)
      expect(h.next.length).toBeGreaterThan(0)
      expect(JSON.stringify(h)).not.toMatch(/undefined|NaN/)
      const r = end(s)
      expect(r.hits.filter((x) => x.source === e.instanceId).map((x) => x.raw - x.disrupted)).toEqual(p.hits)
      const next = r.s.enemies[slot]
      const np = plan(r.s, next)
      expect(p.candidates).toContainEqual({ move: next.intent, hits: np.hits, block: np.block })
      return r.s
    }
    for (const [encounter, keys] of [
      ['BOOK', ['book.read', 'book.close', 'book.flip']],
      ['NOISE', ['speaker.beat', 'speaker.double', 'speaker.blast']],
      ['RUSH', ['scooter.charge', 'scooter.rush', 'scooter.follow']],
    ] as const) {
      let s = battle([], encounter)
      for (const key of keys) s = verify(s, 0, key)
    }
    const rush = battle(['BA01', 'BA01'], 'RUSH')
    const weak = end(play(play(rush, 'BA01').s, 'BA01').s).s
    weak.student.block = 10
    const fall = verify(weak, 0, 'scooter.weakRush')
    verify(fall, 0, 'scooter.fall')
    const elite = battle(['BA01'], 'BROADCAST')
    const ready = verify(elite, 1, 'elite.noise')
    verify(ready, 1, 'elite.echo')
    ready.enemies[0].hp = 1
    verify(play(ready, 'BA01').s, 1, 'elite.cancel')
    for (const [subject, steps] of [
      ['EN', ['example', 'return', 'writing']],
      ['SC', ['preheat', 'change', 'blast']],
      ['TE', ['build', 'weld', 'drop']],
      ['PE', ['run', 'spike', 'land']],
    ] as const) {
      for (const turn of [1, 7, 10]) {
        let s = battle([], 'EXAM', subject)
        s.turn = turn
        for (const step of steps) s = verify(s, 0, subject + '.' + step)
      }
    }
    expect([...keys].sort()).toEqual(intents.rows.map((row) => row.key).sort())
  })
  test('V01 · feedback-cases 8가지 양수·0·회피·방어·다단 접촉', () => {
    for (const [block, hits, dodge, rows] of feedback.contacts as [
      number,
      number[],
      number,
      [number, number, string[]][],
    ][]) {
      const s = battle([], hits[0] === 6 ? 'NOISE' : 'BOOK')
      Object.assign(s.student, { block, dodge })
      if (!hits[0]) Object.assign(s.enemies[0], { intent: 'flip', index: 2, disrupted: true })
      if (hits[0] === 6) Object.assign(s.enemies[0], { intent: 'burst', index: 1 })
      const actual = end(s).hits.slice(0, hits.length)
      expect(actual.map((e) => e.raw - e.disrupted)).toEqual(hits)
      expect(actual.map((e) => [e.blocked, e.damage])).toEqual(
        rows.map(([blocked, damage]) => [blocked, damage]),
      )
      expect(actual.map((e) => e.dodged)).toEqual(rows.map((row) => row[2].includes('evade')))
    }
  })
  test('공개 예고에 숨은 카드·순서와 적 단계 계산을 노출하지 않는다', () => {
    const s = battle(['EN01', 'BA03', 'BA01', 'BA02', 'BA02', 'PE02'], 'RUSH')
    s.draw = s.hand.splice(5)
    const projection = projectPlay(s, command(s, 'EN01'))
    expect(JSON.stringify(projection)).not.toMatch(/r5|PE02|rngState|incoming|finalHp|discard/)
    expect(s.draw).toEqual(['r5'])
    expect(validate(s, command(s, 'EN01'))).toBeUndefined()
    expect(enemyData('scooter', s.ruleset, s.config.encounter).hp).toBe(50)
  })
  test('기록 직렬화·재현 · 4교사와 가공·보류·분해·장치·실물 소유권·로그', () => {
    for (const subject of ['EN', 'SC', 'TE', 'PE'] as const) {
      let s = createRunBattle(battle(['TE05', 'BA01', 'TE06', 'TE07', 'TE01'], 'EXAM', subject).runConfig!)
      const history: Command[] = []
      function commit(c: Command) {
        const { s: t, events } = act(s, c)
        const previous = replayRunBattle(s.runConfig!, history)
        expect(applyCommand(previous, c).events).toEqual(events)
        history.push(c)
        expect(replayRunBattle(s.runConfig!, JSON.parse(JSON.stringify(history)))).toEqual(t)
        s = t
      }
      commit({ kind: 'HOLD', uid: 'r2', rev: s.rev })
      commit(command(s, 'TE05', { mode: 'process', targetUid: 'r1' }))
      commit(command(s, 'TE07', { targetUid: 'r1' }))
      commit({ kind: 'END_TURN', rev: s.rev })
      commit(command(s, 'TE01'))
      commit(command(s, 'BA01'))
      commit(command(s, 'TE06'))
      commit({ kind: 'END_TURN', rev: s.rev })
      commit({ kind: 'END_TURN', rev: s.rev })
      expect(s.student.chair).toBeUndefined()
      expect(s.exhaust).toEqual(['r2'])
    }
  })
})

describe('B • 실제 명령과 카드 35종', () => {
  test('D01 · 연습 고정과 일반 등반 분리, 실물 예약과 실습 자원', () => {
    const s = createPracticeB()
    expect(s.hand.slice(0, 3).map((uid) => s.cards[uid].id)).toEqual(['BA03', 'BA01', 'BA02'])
    expect(s.enemies[0].hp).toBe(32)
    const after = end(play(play(play(s, 'BA03').s, 'BA01').s, 'BA02').s)
    expect(after.s.enemies[0].hp).toBe(18)
    expect(after.hits[0]).toMatchObject({ blocked: 7, damage: 0, blockAfter: 1 })
    for (const id of ['EN05', 'EN06', 'SC03', 'SC05', 'TE01', 'TE02', 'PE05', 'PE06']) {
      for (const encounter of ['BOOK', 'RUSH', 'EXAM'] as const) {
        const s = createRunBattle({
          ...battle(
            [id, 'BA01', 'BA02', 'BA03', 'BA01', 'BA01', 'BA02', 'BA02'],
            encounter,
            id.slice(0, 2) as Subject,
          ).runConfig!,
          reservedUid: 'r0',
        })
        expect(s.hand).toHaveLength(5)
        expect(s.hand.filter((uid) => uid === 'r0')).toHaveLength(1)
        expect(s.student.heat).toBe(id === 'SC03' && encounter === 'BOOK' ? 1 : 0)
        expect(s.student.parts).toBe(id === 'TE02' && encounter === 'BOOK' ? 1 : 0)
      }
    }
  })
  test('구판과 B 판정 분리, 잘못된 교시와 미지원 규칙판 거절', () => {
    const config = battle().runConfig!
    for (const invalid of [{ period: 1 as const }, { ruleset: 'unknown' }, { subject: undefined }]) {
      expect(() => createRunBattle({ ...config, ...invalid })).toThrow()
    }
    expect(effectiveCard('BA01').ops[0][1]).toBe(9)
    expect(effectiveCard('BA01', 0, undefined, runRulesetB).ops[0][1]).toBe(7)
    expect(Object.keys(cardsB)).toHaveLength(35)
  })
  for (const row of guide)
    for (const upgrade of [0, 1] as const) {
      test('D02 · ' + row.id + ' +' + upgrade + ' 실제 비용·표시·강화·명령·피해 일치', () => {
        const { id, name, cost, upgradeKo } = row
        const s = battle(
          [id + (upgrade ? '+' : ''), 'BA01', 'BA02', 'BA03', 'BA01', 'BA02'],
          'EXAM',
          id.startsWith('BA') ? 'EN' : (id.slice(0, 2) as Subject),
        )
        s.hand.pop()
        s.draw = ['r5']
        Object.assign(s.student, { parts: 3, heat: 2, block: 12, amplifiable: 12, momentum: 2, lastLoss: 8 })
        const commands = playOptions(s, 'r0')
        expect(commands.length).toBeGreaterThan(0)
        for (const c of commands) {
          const f = cardFace(s, 'r0', c.spend, c.target, c.mode)
          const d = cardDetails(id, upgrade, runRulesetB)
          expect(d.card).toMatchObject({ name, cost, id })
          expect(f.card).toEqual(d.card)
          expect(d.upgradeText).toBe(upgradeKo)
          expect(f.effects.length).toBeGreaterThan(0)
          expect(f.locked).toBeUndefined()
          for (const text of [f.card.text, f.summary, f.formula, d.formula, d.upgradeText]) {
            expect(text).toBeTruthy()
            expect(text).not.toMatch(/NaN|undefined/)
          }
          const outcome = act(s, c)
          expect(outcome.s.student.energy).toBe(5 - cost)
          if (battleCard(s, c.uid, c.mode).kind === 'ATTACK') {
            const direct = outcome.hits.filter((e) => e.direct)
            const face = f.effects.find((e) => ['blade', 'convert', 'release', 'eruption'].includes(e.icon))!
            const amount = direct[0].raw + (direct.length > 1 ? '×' + direct.length : '')
            expect(face.value.split('→').at(-1)).toBe(amount)
            if (id === 'PE04') expect(f.summary).toContain(amount + ' 피해')
          }
          if (!cost) expect(outcome.s.student.runDrawUsed).toBe(true)
        }
      })
    }
  test('분기 혼용, 유효하지 않은 지목, 명시하지 않은 0, 낡은 rev 거절', () => {
    const s = battle(['SC05', 'EN06', 'TE05', 'TE07', 'TE03'])
    const base = { kind: 'PLAY' as const, rev: 0 }
    for (const c of [
      { uid: 'r0', target: 'e1' },
      { uid: 'r1', mode: 'free' as const },
      { uid: 'r2', mode: 'store' as const, targetUid: 'r0' },
      { uid: 'r2', mode: 'process' as const, targetUid: 'r1' },
      { uid: 'r3', targetUid: 'r3' },
      { uid: 'r3', target: 'e1', targetUid: 'r1' },
      { uid: 'r4' },
      { uid: 'r4', spend: 1 },
      { uid: 'r4', rev: -1, spend: 0 },
    ])
      reject(s, { ...base, ...c })
    expect(choices(s, 'r4')).toEqual([0])
  })
})

describe('B • 영어', () => {
  test('E01 · 직접 방어만 한 번 증폭. 강화 보너스도 재사용 불가', () => {
    for (const upgraded of [false, true]) {
      let s = battle(['EN06', 'BA02', 'EN02' + (upgraded ? '+' : ''), 'EN02', 'EN03'])
      s = play(play(s, 'EN06', { mode: 'keep' }).s, 'BA02').s
      expect(s.student).toMatchObject({ block: 14, amplifiable: 14 })
      s = play(s, 'EN02').s
      const block = upgraded ? 31 : 28
      expect(s.student).toMatchObject({ block, amplifiable: 0 })
      reject(s, command(s, 'EN02'))
      const r = play(s, 'EN03')
      expect(r.hits[0].damage).toBe(block)
      expect(r.s.student).toMatchObject({ energy: 0, block: 0 })
    }
  })
  test('E02 · 첫 양수 타격에 대한 회피·부분·완전 방어, 0+4와 반격 처치', () => {
    for (const [dodge, block, counter] of [
      [1, 8, 0],
      [0, 3, 0],
      [0, 4, 10],
    ]) {
      const s = battle(['EN07'], 'BOOK')
      Object.assign(s.enemies[0], { index: 2, intent: 'flip' })
      Object.assign(s.student, { dodge, block })
      const r = end(play(s, 'EN07').s)
      expect(r.hits.find((e) => e.cause === 'counter')?.raw ?? 0).toBe(counter)
      expect(r.s.student.counter).toBeUndefined()
    }
    const s = battle(['EN07+'], 'BOOK')
    Object.assign(s.enemies[0], { index: 2, intent: 'flip', hp: 10 })
    s.student.block = 8
    const prepared = play(s, 'EN07').s
    expect(end(prepared).hits.map((e) => e.raw)).toEqual([4, 14])
    prepared.enemies[0].disrupted = true // synthetic 0+4
    expect(end(prepared).hits.map((e) => e.raw)).toEqual([4, 4, 14])
    expect(end(prepared).hits[0].disrupted).toBe(4)
  })
  test('E03 · 예약은 지목한 적이 살아 있을 때만 잔여 방어와 상한 중 작은 양 사용', () => {
    for (const up of [false, true])
      for (const left of [0, 3, 15]) {
        const s = play(battle(['EN08' + (up ? '+' : '')], 'BOOK'), 'EN08').s
        s.student.block = 7 + left
        expect(end(s).hits.find((e) => e.cause === 'reserve')?.damage ?? 0).toBe(Math.min(left, up ? 12 : 8))
      }
    const s = battle(['EN08', 'BA01'], 'BROADCAST')
    s.enemies[0].hp = 1
    const r = end(play(play(s, 'EN08').s, 'BA01').s)
    expect(r.hits.some((e) => e.cause === 'reserve')).toBe(false)
  })
})

describe('B • 과학', () => {
  test('S01 · 지불 직전 열, 열 상한, 체력 경계', () => {
    for (const heat of [0, 1, 3])
      for (const hp of [5, 6]) {
        const s = battle(['SC01'], 'EXAM', 'SC', hp)
        s.student.heat = heat
        if (hp === 5) {
          reject(s, command(s, 'SC01'))
          continue
        }
        const r = play(s, 'SC01')
        expect(r.hits[0].damage).toBe(heat ? 20 : 14)
        expect(r.s.student).toMatchObject({ hp: 1, heat: Math.min(3, heat + 1) })
      }
  })
  test('S02 · 사유서 1회·예약 방어·중탕과 과열. 시작 방어는 증폭 불가', () => {
    for (const up of [false, true])
      for (const chill of [false, true]) {
        let s = battle(['SC06' + (up ? '+' : ''), 'SC06', 'SC04', 'SC07+', 'EN02'], 'BOOK', 'SC')
        s.student.heat = 2
        s = play(s, 'SC06').s
        reject(s, command(s, 'SC06'))
        s = play(s, 'SC04').s
        reject(s, command(s, 'SC06'))
        if (chill) {
          s = play(s, 'SC07').s
          expect(s.student.block).toBe(3)
        }
        const r = end(s)
        expect(r.s.student).toMatchObject({
          block: up ? 9 : 6,
          amplifiable: 0,
          nextBlock: 0,
          report: 0,
          heat: chill ? 2 : 0,
          energy: chill ? 5 : 4,
        })
        reject(r.s, command(r.s, 'EN02'))
      }
  })
  test('S03 · 단추 유료와 무료, 2체력, 두 적 분출', () => {
    const low = battle(['SC05'], 'EXAM', 'SC', 2)
    reject(low, command(low, 'SC05', { mode: 'paid' }))
    expect(cardFace(low, 'r0').locked).toBeUndefined()
    expect(play(low, 'SC05', { mode: 'free' }).s.student).toMatchObject({ hp: 2, heat: 0 })
    const s = battle(['SC05', 'SC01', 'SC02'], 'BROADCAST', 'SC')
    const a = play(s, 'SC05', { mode: 'paid' }),
      b = play(a.s, 'SC01'),
      c = play(b.s, 'SC02')
    expect([...a.hits, ...b.hits, ...c.hits].map((x) => x.raw)).toEqual([11, 20, 13, 13])
    expect(c.s.student).toMatchObject({ hp: 73, energy: 0, heat: 0 })
    s.student.heat = 3
    const hot = play(s, 'SC02')
    expect(hot.hits.map((x) => x.damage)).toEqual([17, 17])
    expect(hot.s.student.heat).toBe(0)
  })
})
