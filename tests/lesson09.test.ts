import { describe, it, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  runRuleset09,
  validate,
  type Command,
  type CombatState,
  type Subject07,
} from '../src/core'
import { price09 } from '../src/core/lesson09'
import { row09, regular09 } from '../src/content/cards09'
function battle(ids: string[], subject: Subject07 = 'KO') {
  while (ids.length < 5) ids.push('BA02')
  const s = createRunBattle({
    ruleset: runRuleset09,
    period: 20,
    subject,
    encounter: 'EXAM',
    seed: 12,
    hp: 80,
    openingEnergy: 5,
    deck: ids.map((id, i) => ({ id, upgrade: 0, uid: 'u' + i })),
  })
  s.student.energy = 7
  s.hand = ids.slice(0, 9).map((_, i) => 'u' + i)
  s.draw = Object.keys(s.cards).slice(9)
  return s
}
function act(s: CombatState, c: Command) {
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(JSON.stringify(c) + ' ' + r.error)
  return r.state
}
function play(s: CombatState, i: number) {
  const c = playOptions(s, 'u' + i).find((v) => !validate(s, v))
  if (!c) throw Error(s.cards['u' + i].id + ' ' + playOptions(s, 'u' + i).map((v) => validate(s, v)))
  return act(s, c)
}
function choose(s: CombatState, ...uids: string[]) {
  return act(s, { kind: 'DISCARD', rev: s.rev, uids })
}
function end(s: CombatState) {
  return act(s, { kind: 'END_TURN', rev: s.rev })
}
describe('교과 실물 연계', () => {
  it('펜 7, 교과서 8, 필통 4와 명중 후 빈틈', () => {
    const s = battle(['BA01', 'BA02', 'BA03'])
    const r = play(play(play(s, 0), 1), 2)
    expect(r.enemies[0].hp).toBe(149)
    expect(r.enemies[0].openingTurns).toBeGreaterThan(0)
    expect(r.student.block).toBe(8)
    expect(r.student.energy).toBe(2)
  })
  it('기본 비용과 할인식을 분리하고 대상 미확정 시 명령 중복을 막는다', () => {
    const s = battle(['MA03', 'BA01', 'MA04', 'MA01'])
    const a = play(s, 0)
    expect(validate(a, { kind: 'END_TURN', rev: a.rev })).toBe('CHOICE')
    const b = choose(a, 'u1')
    expect(price09(b, 'u1')).toEqual({ paid: 1, base: 2 })
    expect(play(b, 1).lesson09!.expression).toEqual([0, 2])
    expect(validate(b, { kind: 'DISCARD', rev: a.rev, uids: ['u1'] })).toBe('STALE')
    expect(s.student.energy).toBe(7)
  })
  it('수학 0,1→25 · 2,2→40', () => {
    const a = battle(['MA03', 'BA03', 'MA01', 'BA02'], 'MA')
    const b = play(choose(play(a, 0), 'u3'), 1)
    b.enemies[0].openingTurns = 0
    expect(play(b, 2).enemies[0].hp).toBe(131)
    const c = battle(['BA02', 'BA02', 'MA20'], 'MA')
    expect(play(play(play(c, 0), 1), 2).enemies[0].hp).toBe(120)
  })
  it('과학 빅뱅 체력 10 지불과 열 3 소모는 정확히 한 번', () => {
    const s = battle(['SC12'], 'SC')
    s.student.heat = 3
    s.student.hp = 10
    expect(validate(s, playOptions(s)[0])).toBe('HP_COST')
    s.student.hp = 11
    const b = play(s, 0)
    expect([b.student.hp, b.student.heat, b.enemies[0].hp]).toEqual([1, 0, 76])
  })
  it('팝 아트와 역전은 26 + 18 + 18, 공격 제한은 그대로', () => {
    const s = battle(['AR14', 'PE03', 'BA01'], 'PE')
    s.student.hp = 40
    const b = play(play(s, 0), 1)
    expect(b.enemies[0].hp).toBe(98)
    expect(validate(b, playOptions(b, 'u2')[0])).toBe('CONDITION')
  })
  it('가공한 펜을 셋째 박자에 12씩 두 번 더 재생한다', () => {
    const s = battle(['TE05', 'BA01', 'MU11'], 'MU')
    const b = play(play(choose(play(s, 0), 'u1'), 1), 2)
    expect(b.enemies[0].hp).toBe(124)
    expect(b.played).toHaveLength(3)
    expect(b.lesson09!.marks.u1).toBe('TE05')
  })
  it('다음 턴의 도시락과 보관 실물을 기본 배분과 분리한다', () => {
    const s = battle(['HO20', 'BA01', 'BA02', 'BA03', 'HO01'], 'HO')
    const a = play(choose(play(s, 0), 'u1', 'u2', 'u3'), 4)
    expect(a.dawn!.lunch).toBe(2)
    const b = end(a)
    expect(b.student.energy).toBe(7)
    expect(price09(b, 'u1').paid).toBe(0)
    expect(play(b, 1).enemies[0].hp).toBe(139)
  })
  it('기세와 열은 턴을 넘기고 공격 자체는 기세를 만들지 않는다', () => {
    const a = play(battle(['BA01', 'PE12', 'SC03'], 'PE'), 0)
    expect(a.student.momentum).toBe(0)
    const b = end(play(play(a, 1), 2))
    expect([b.student.heat, b.student.momentum]).toEqual([2, 1])
  })
  it('수필 발동 중 세 장 뽑아 두 장을 돌려보내고 할인한 뒤 매 타격을 직접 배정한다', () => {
    const s = battle(['KO13', ...Array<string>(9).fill('BA02')])
    s.lesson09!.bank.KO20 = 2
    s.draw = s.hand.splice(5).concat(s.draw)
    s.enemies.push({ ...s.enemies[0], instanceId: 'e2' })
    const initial = play(s, 0)
    expect(initial.lesson09?.pending?.kind).toBe('KO13')
    const selected = choose(initial, 'u1', 'u2')
    expect(selected.lesson09?.pending?.kind).toBe('KO13b')
    const aim = choose(selected, selected.lesson09!.pending!.candidates[0])
    const last = choose(choose(aim, 'e2'), 'e1')
    expect(last.lesson09?.pending?.kind).toBe('KO20')
    expect(validate(last, { kind: 'END_TURN', rev: last.rev })).toBe('CHOICE')
    const resolved = choose(last, 'e2')
    expect(resolved.lesson09?.pending).toBeUndefined()
    expect(resolved.enemies.map((e) => e.hp)).toEqual([156, 152])
    expect(resolved.student.block).toBe(6)
  })
  it('수필은 손 상한까지 실제로 뽑은 장수만 반응한다', () => {
    const s = battle(['KO20', ...Array<string>(11).fill('BA02')])
    const b = play(s, 0)
    expect(b.hand).toHaveLength(9)
    expect([b.enemies[0].hp, b.student.block, b.lesson09!.turn.extra]).toEqual([156, 2, 1])
  })
})
describe('240장 기본형과 강화형', () => {
  it.each(Object.keys(row09).flatMap((id) => ([0, 1] as const).map((upgrade) => ({ id, upgrade }))))(
    '$id 강화 $upgrade 실제 명령·후속 선택, 실물 보존 및 결정성',
    ({ id, upgrade }) => {
      const s = battle(
        [
          id,
          'BA01',
          'BA02',
          'BA03',
          'KO01',
          'KO01',
          'BA02',
          'MA14',
          'AR02',
          'SC01',
          'BA01',
          'BA02',
          'MA01',
          'BA02',
          'HI01',
          'PE02',
        ],
        id.slice(0, 2) as Subject07,
      )
      const l = s.lesson09!,
        p = s.student,
        e = s.enemies[0]
      p.block = 6
      p.amplifiable = 6
      p.parts = 5
      p.heat = 4
      p.momentum = 4
      p.hp = 70
      s.dawn!.lunch = 1
      s.dawn!.trade = 3
      s.dawn!.trust = 3
      l.lastBlock = 6
      l.expression = [2, 2]
      l.beat = id === 'MU15' ? 1 : 3
      l.records = [
        { id: 'KO01', attack: 4 },
        { id: 'BA01', attack: 7 },
      ]
      l.palette = ['AR01', 'AR03', 'AR09']
      l.turn.extra = 3
      l.turn.healed = 4
      l.devices = [{ uid: 'u6', power: 1, remaining: 1 }]
      l.thrown = ['u10']
      l.previous = ['u10']
      s.discard = ['u10', 'u11', 'u8', 'u13']
      s.hand.pop()
      s.draw = s.draw.filter((u) => !s.discard.includes(u))
      l.marks.u11 = 'TE05'
      s.played = id === 'AR07' ? ['u8'] : []
      if (id === 'KO17' || id === 'KO19') s.draw.push(...s.hand.splice(2))
      if (id === 'ET18') {
        s.turn = 2
        l.bank.kept = 1
      }
      if (id === 'AR17' || id === 'AR10' || id === 'AR07') l.paint = 'AR03'
      if (id === 'HO06') {
        l.stored.push({ uid: 'u9', kind: 'HO03', off: 1 })
        s.exhaust.push(s.draw.shift()!)
      }
      if (id === 'SC06') s.advanced!.payments.push({ amount: 2, id: 1, left: 0 })
      if (id === 'EN07') p.block = 0
      e.poison = 4
      e.timeline = [7, 9]
      e.block = 7
      if (['HI11', 'HI13', 'HI18', 'AR08', 'MU07'].includes(id))
        s.enemies.push({ ...e, instanceId: 'second' })
      const card = regular09(id, 1)
      expect(card.text).not.toContain('undefined')
      expect(card.cost).toBeGreaterThanOrEqual(0)
      expect(card.name).toBe(row09[id].name)
      s.cards.u0 = { ...s.cards.u0, upgrade }
      const before = JSON.stringify(s)
      let r = play(s, 0)
      expect(JSON.stringify(s)).toBe(before)
      expect(play(s, 0)).toEqual(r)
      let count = 0
      while (r.lesson09?.pending && count++ < 10) {
        const q = r.lesson09.pending
        r = choose(r, ...q.candidates.slice(0, q.max))
      }
      expect(r.lesson09?.pending).toBeUndefined()
      const all = [...r.draw, ...r.hand, ...r.discard, ...r.exhaust, ...r.resolving, ...(r.confiscated ?? [])]
      expect(all.sort()).toEqual(Object.keys(r.cards).sort())
      expect(r.hand.length).toBeLessThanOrEqual(9)
      expect(r.student.energy).toBeGreaterThanOrEqual(0)
    },
  )
})
