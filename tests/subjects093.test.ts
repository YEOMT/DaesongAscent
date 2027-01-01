import { describe, it, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  runRuleset093,
  playOptions,
  validate,
  type CombatState,
  type Command,
} from '../src/core'
import { price09 } from '../src/core/lesson09'
import { passed09, examHits09 } from '../src/core/exam09'
import { courseFace09 } from '../src/core/face09'
import exams from '../src/data093/exams093.json'

function room(
  ids: string[],
  up: 0 | 1 = 0,
  relics: string[] = [],
  subject: 'KO' | 'EN' | 'MA' | 'PE' | 'HI' = 'KO',
) {
  const deck = [...ids, ...Array<string>(14).fill('BA02')].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: (i < ids.length && !id.startsWith('BA') ? up : 0) as 0 | 1,
  }))
  const s = createRunBattle({
    ruleset: runRuleset093,
    period: 20,
    encounter: 'EXAM',
    seed: 31,
    hp: 80,
    openingEnergy: 3,
    subject,
    relics: relics.filter((r) => !r.startsWith('SP_')),
    majorRelic: relics.find((r) => r.startsWith('SP_')),
    deck,
    cash091: 120,
  })
  s.hand = deck.slice(0, ids.length).map((c) => c.uid)
  s.draw = deck.slice(ids.length).map((c) => c.uid)
  s.student.energy = 7
  return s
}
function step(s: CombatState, c: Command) {
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(JSON.stringify([s.turn, c, r.error]))
  expect(applyCommand(r.state, c).ok).toBe(false)
  return r
}
const cmd = (s: CombatState, i: number) => playOptions(s, 'u' + i)[0]
function play(s: CombatState, i: number) {
  const before = JSON.stringify(s),
    face = courseFace09(s, 'u' + i)
  expect(face.locked).toBeFalsy()
  const act = cmd(s, i)
  const r = step(s, act)
  expect(JSON.stringify(s)).toBe(before)
  expect(applyCommand(JSON.parse(before), act)).toEqual(r)
  return r.state
}
const end = (s: CombatState) => step(s, { kind: 'END_TURN', rev: s.rev }).state
const pick = (s: CombatState, ...ids: number[]) =>
  step(s, { kind: 'DISCARD', rev: s.rev, uids: ids.map((id) => 'u' + id) }).state
const raw = (s: CombatState, i: number) =>
  step(s, cmd(s, i)).events.flatMap((e) => (e.type === 'DAMAGE' && e.direct ? [e.raw] : []))
describe.each([0, 1] as const)('한 방과 쇠퇴 · 강화 %i', (up) => {
  it('대구법은 즉시 방어 뒤에만 적을 조준하고 양쪽 모두 한 장 뽑는다', () => {
    const s = room(['KO05', 'KO02', 'KO05'], up)
    expect(cmd(s, 0).target).toBeUndefined()
    const p = play(s, 0)
    expect([p.student.block, p.hand.length]).toEqual([3, 3])
    expect(cmd(p, 2).target).toBe(p.enemies[0].instanceId)
    const a = play(p, 2)
    expect(a.hand).toHaveLength(3)
    expect(a.enemies[0].hp).toBe(160 - 6 - 3 * up)
    expect(passed09(a.exam09!)).toBe(true)
  })
  it('고쳐 쓰기 선결제 취소, 버린 실물 한 번 회수, 지우개와 상호 배제', () => {
    const s = room(['KO03', 'KO06', 'BA01'], up)
    expect(validate(s, cmd(s, 1))).toBe('CONDITION')
    const d = pick(play(s, 0), 2)
    const pending = play(d, 1)
    const cancel = pick(pending)
    expect(cancel.hand).toEqual(d.hand)
    expect(cancel.student.energy).toBe(d.student.energy)
    expect(pending.lesson09!.pending?.candidates).toEqual(['u2'])
    const p = pick(pending, 2)
    expect(p.hand.filter((u) => u === 'u2')).toHaveLength(1)
    expect(p.cards.u2.discount).toBe(2 + up)
    expect(p.exhaust).toContain('u1')
    const r = pick(play(room(['KO03', 'KO06', 'BA01'], up, ['R26']), 0), 2)
    expect(r.hand).toContain('u2')
    expect(validate(r, cmd(r, 1))).toBe('CONDITION')
  })
  it('교내 백일장의 실물 다섯 장 상한, X 제외와 점층법의 독립 타격', () => {
    const s = room(['KO14', 'KO19', 'KO14', 'PE08'], up)
    s.hand.pop()
    s.draw.unshift('u3')
    expect(raw(s, 1)).toEqual([1, 2, 3])
    const a = play(s, 0)
    expect(a.lesson09!.turn.extra).toBe(3 + up)
    expect(price09(a, 'u3').paid).toBe(a.student.energy)
    expect(a.cards.u3.discount).toBeUndefined()
    expect(raw(a, 1)).toEqual(up ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6])
    expect(play(a, 1).exhaust).toContain('u1')
    const b = play(a, 2)
    expect(b.lesson09!.turn.written093).toBe(5)
    expect(Object.values(b.cards).filter((c) => c.discount === 1)).toHaveLength(5)
  })
  it('주어 찾기는 첫 타 직전, 직역은 즉시 실증가량, as ~ as는 방어 전 원타', () => {
    const s = room(['EN05', 'EN12', 'BA02', 'EN12', 'EN07'], up, [], 'EN')
    const r = play(s, 0)
    expect(end(r).student.hp).toBe(80 - 4 + 3 * up)
    const a = play(r, 1)
    expect(a.student.block).toBe(4 + 2 * up)
    const b = play(play(a, 2), 3)
    expect(b.student.block).toBe(20 + 4 * up)
    expect(play(b, 4).student.block).toBe(b.student.block + 12)
    const silent = structuredClone(s)
    silent.turn = 3
    expect(validate(silent, cmd(silent, 4))).toBe('CONDITION')
  })
  it('되묻기는 턴을 넘어 기다리고 실제 회피 한 번에만 소비한다', () => {
    const s = room(['EN11', 'EN11'], up, [], 'EN')
    const a = play(s, 0)
    expect(validate(a, cmd(a, 1))).toBe('CONDITION')
    const b = end(a)
    expect(b.lesson09!.bank.waiting093).toBe(10 + up * 4)
    b.student.dodge = 1
    const c = end(b)
    expect(c.enemies[0].hp).toBe(150 - 4 * up)
    expect(c.lesson09!.bank.waiting093).toBeUndefined()
    expect(c.exam09!.facts.counter).toBe(1)
  })
  it('검산의 자체 할인 한 번, 무료 처리와 구분', () => {
    const s = room(['MA03', 'MA06'], up, [], 'MA')
    const a = pick(play(s, 0), 1)
    expect(price09(a, 'u1').discount).toBe(1 + up)
    expect(raw(a, 1)).toEqual([6 + 4 * up + 7 * (1 + up)])
    expect(passed09(play(a, 1).exam09!)).toBe(true)
    const free = structuredClone(s)
    free.lesson09!.turn.ET14 = 1
    expect(raw(free, 1)).toEqual([6 + 4 * up])
    expect(passed09(play(free, 1).exam09!)).toBe(false)
  })
  it('교환법칙은 두 수만 바꾸고 필통과 약분의 지불 순서를 보존한다', () => {
    const s = room(['BA03', 'MA03', 'MA15', 'MA01', 'BA02'], up, [], 'MA')
    expect(validate(s, cmd(s, 2))).toBe('CONDITION')
    const a = pick(play(play(s, 0), 1), 4)
    const b = play(a, 2)
    expect(b.lesson09!.expression).toEqual([0, 1])
    expect(b.played).toEqual(['u0', 'u1', 'u2'])
    expect(b.exhaust).toContain('u2')
    expect(price09(b, 'u3').paid).toBe(price09(a, 'u3').paid - up)
    expect(raw(b, 3)[0]).toBeGreaterThanOrEqual(25)
  })
})
it.each(exams)('$code 문항과 예약, 실패 세 타, 구제', (paper) => {
  const s = room(['BA02'], 0, [], paper.code as 'PE')
  expect(examHits09(s.exam09!, 1)).toEqual(paper.t1)
  expect(examHits09(s.exam09!, 2)).toEqual(paper.t2)
  expect(examHits09(s.exam09!, 13)).toEqual(paper.t1.with(0, paper.t1[0] + 6))
  const submitted = end(end(end(s)))
  expect(examHits09(submitted.exam09!, 4)).toEqual([20, 20, 20])
  const r = step(submitted, { kind: 'END_TURN', rev: submitted.rev })
  expect(r.events.filter((e) => e.type === 'DAMAGE' && e.target === 'student')).toHaveLength(3)
})

it('리듬을 맞춘 국어 기본 조합과 지우개·교내 백일장의 한도', () => {
  const s = room(['KO02', 'KO05', 'KO04'])
  s.student.energy = 3
  const a = play(play(play(s, 0), 1), 2)
  expect([a.student.energy, a.student.block, a.lesson09!.turn.extra, a.enemies[0].hp]).toEqual([0, 4, 2, 146])
  const b = room(['KO14', 'KO19', 'PE08'], 0, ['R25', 'R59', 'R27', 'SP_KO'])
  const bonus = play(b, 0)
  expect(bonus.lesson09!.turn.extra).toBe(4)
  expect(bonus.cards.u2.discount).toBeUndefined()
  expect(raw(bonus, 1)).toEqual([9, 2, 3, 4, 5, 6])
  const c = end(bonus)
  expect(c.gifts091!.counts.R27).toBe(1)
})
it('백일장 재순환 시 같은 실물은 한 번만 할인한다', () => {
  const s = room(['KO14', 'KO14', 'BA01'])
  s.draw = ['u2']
  s.hand.pop()
  s.exhaust = Object.keys(s.cards).slice(3)
  const p = play(s, 0)
  expect(price09(p, 'u2').paid).toBe(1)
  const q = play(play(p, 2), 1)
  expect(q.hand).toContain('u2')
  expect(q.lesson09!.turn.written093).toBe(1)
  expect(price09(q, 'u2').paid).toBe(2)
})
it('주어 찾기 → 듣기 평가 첫 8 완전 방어 후 다음 8, 반격의 절반만 반환', () => {
  const s = room(['EN05', 'EN10'], 0, ['R60'], 'EN')
  s.turn = 2
  const a = end(play(play(s, 0), 1))
  expect([a.student.hp, a.enemies[0].hp]).toEqual([72, 152])
  expect(a.lesson09!.turn.R60).toBe(4)
  expect(a.exam09!.facts.counter).toBe(1)
  const evade = room(['EN11', 'EN04'], 0, ['R09'], 'EN')
  const b = end(play(play(evade, 0), 1))
  expect(b.student.hp).toBe(80)
  expect(b.enemies[0].hp).toBe(142)
})
it('지목 방어 보관 및 직역과 능동태의 반환분 분리', () => {
  const s = room(['EN05', 'EN05'], 0, ['R56'], 'EN')
  const p = end(play(play(s, 0), 1))
  expect(p.student.block).toBe(4)
  const a = room(['BA02', 'EN12', 'EN06'], 0, ['R07', 'SP_EN'], 'EN')
  const b = play(play(play(a, 0), 1), 2)
  expect(b.student.block).toBe(9)
  const c = end(b)
  expect(c.student.block).toBe(7)
})
it('검산은 실할인을 한 번만 기록하고 식 완성 유물은 그 뒤에 적용한다', () => {
  const s = room(['MA03', 'MA06', 'PE08', 'BA01'], 0, ['R31', 'R33', 'R61', 'SP_MA'], 'MA')
  s.student.energy = 3
  const p = play(pick(play(s, 0), 1), 1)
  expect(p.festival!.saved).toBe(1)
  expect(p.enemies[0].hp).toBe(147)
  expect(p.student.block).toBe(4)
  expect(p.student.energy).toBe(3)
  expect(price09(p, 'u3').paid).toBe(0)
  expect(play(p, 2).dawn!.math).toBe(true)
  expect(end(p).lesson09!.expression).toEqual([2])
})
it('복기한 비용을 바꾸어도 사용 실물과 지불 총액은 유지된다', () => {
  const p = play(room(['BA03', 'BA02', 'MA15'], 0, ['R32'], 'MA'), 0)
  const a = step(p, { ...cmd(p, 1), repeat091: true }).state
  const b = play(a, 2)
  expect(b.lesson09!.expression).toEqual([1, 1])
  expect(b.student.energy).toBe(4)
})
