import { expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  runRuleset093,
  validate,
  type CombatState,
  type Subject07,
} from '../src/core'
import { pairSubjects07 } from '../src/content/catalog07'
import { fusion093 } from '../src/content/fusion093'

function room(id: string, cards: string[], link = false, duo = false, hp = 76) {
  const subjects = pairSubjects07[id]
  const deck = [...cards, ...subjects.map((x) => x + '01'), 'BA01', 'BA02', 'BA01', 'BA02', 'BA03']
  const enrolled = [
    ...new Set([
      ...subjects,
      ...cards.filter((x) => !x.startsWith('BA') && !x.includes('_')).map((x) => x.slice(0, 2) as Subject07),
    ]),
  ]
  const s = createRunBattle({
    ruleset: runRuleset093,
    seed: 31,
    hp,
    openingEnergy: 6,
    subject: enrolled.at(-1)!,
    enrolled,
    encounter: duo ? 'DAWN_RALLY' : 'EXAM',
    period: duo ? 90 : 40,
    link: link ? id : false,
    deck: deck.map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 })),
  })
  s.hand = Object.keys(s.cards).slice(0, 5)
  s.draw = Object.keys(s.cards).slice(5)
  return s
}
function step(s: CombatState, i = 0, target = 0, mode?: string) {
  const uid = 'u' + i
  const options = playOptions(s, uid)
  const command = options.find(
    (c) =>
      (!mode || c.mode === mode) &&
      (!c.target || c.target === s.enemies[target].instanceId) &&
      !validate(s, c),
  )
  if (!command) throw Error(s.cards[uid].id + ' ' + options.map((c) => validate(s, c)).join('/'))
  const r = applyCommand(s, command)
  if (!r.ok) throw Error(r.error)
  expect(applyCommand(JSON.parse(JSON.stringify(s)), command)).toEqual(r)
  return { s: r.state, hits: r.events.flatMap((e) => (e.type === 'DAMAGE' && e.direct ? [e.raw] : [])) }
}
const play = (s: CombatState, i = 0, target = 0) => step(s, i, target).s
function end(s: CombatState) {
  const r = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
  if (!r.ok) throw Error(r.error)
  return r.state
}
function choose(s: CombatState, i: number) {
  const r = applyCommand(s, { kind: 'DISCARD', rev: s.rev, uids: ['u' + i] })
  if (!r.ok) throw Error(r.error)
  return r.state
}
const boost = (s: CombatState) => s.lesson09!.bank['boost093/' + (s.turn + 1)] ?? 0
it('융합 66종을 빈 전장부터 실행한다. 이전 원고·연표·기세를 넣지 않는다', () => {
  expect(Object.keys(pairSubjects07)).toHaveLength(66)
  expect(Object.keys(fusion093)).toHaveLength(21)
  for (const id of Object.keys(pairSubjects07)) {
    const initial = room(id, [id])
    const s = play(initial)
    expect(s.played, id).toEqual(['u0'])
    expect(s.hand, id).not.toContain('u0')
    expect(s.student.energy, id).toBeGreaterThanOrEqual(0)
    expect(s.student.parts, id).toBeGreaterThanOrEqual(0)
    expect(JSON.parse(JSON.stringify(s)), id).toEqual(s)
    expect(initial.played, id).toEqual([])
  }
})
it('국어 선행만으로 KO_PE·HI_KO가 변하고 첫 타 가산은 카드를 낸 뒤 적립된다', () => {
  expect(step(room('KO_PE', ['KO_PE'])).hits).toEqual([8])
  const s = play(room('KO_PE', ['KO01', 'KO_PE', 'BA01'], true))
  expect(boost(s)).toBe(2)
  const hit = step(s, 1)
  expect(hit.hits).toEqual([18])
  expect(boost(hit.s)).toBe(0)
  const h = play(play(play(room('HI_KO', ['HI03', 'HI16', 'HI07', 'KO01', 'HI_KO'], true)), 1), 2)
  const ink = play(h, 3)
  expect(ink.enemies[0].poison).toBe(16)
  expect(step(ink, 4).hits).toEqual([20])
})
it('MA_PE와 HI_MA는 결산 직전 수열을 읽고 결산 자체는 수열을 잇지 않는다', () => {
  const s = play(play(room('MA_PE', ['HI07', 'KO01', 'MA_PE'], true)), 1)
  expect(s.festival!.length).toBe(2)
  expect(step(s, 2).hits).toEqual([15])
  const h = play(play(play(room('HI_MA', ['HI07', 'KO01', 'MA_PE', 'HI_MA'], true)), 1), 2)
  expect(h.festival!.length).toBe(0)
  expect(play(h, 3).advanced!.linkUsed).toBeFalsy()
})
it('미술 밑색과 방어 연계가 함께 다음 한 타에만 적용된다', () => {
  const red = play(play(room('AR_PE', ['BA01', 'AR_PE', 'PE_MU', 'BA01'], true)), 1)
  expect(boost(red)).toBe(6)
  expect(red.student.block).toBe(7)
  expect(step(red, 2).hits).toEqual([10, 4, 4])
  const blue = play(play(room('AR_PE', ['BA02', 'AR_PE'], true)), 1)
  expect(blue.student.dodge).toBe(1)
  expect(boost(blue)).toBe(0)
  const h = play(play(room('HI_AR', ['BA01', 'HI_AR'], true)), 1)
  expect(h.enemies[0].poison).toBe(3)
  expect(h.student.block).toBe(0)
})
it('HI_PE는 다른 적을 후속 공격할 때만 적립하고 PE_MU 셋째 박자는 다음 카드에 적용한다', () => {
  const s = play(room('HI_PE', ['HI03', 'HI_PE'], true, true))
  expect(boost(play(s, 1))).toBe(0)
  expect(boost(play(s, 1, 1))).toBe(2)
  const m = step(play(play(room('PE_MU', ['HI07', 'HI07', 'PE_MU'], true)), 1), 2)
  expect(m.hits).toEqual([4, 4, 4])
  expect(m.s.student.block).toBe(8)
  expect(boost(m.s)).toBe(2)
})
it('열과 쇠퇴, 셋째 박자와 쇠퇴가 추가 타격 및 연계로 이어진다', () => {
  const s = play(play(room('HI_SC', ['HI01', 'SC03', 'HI_SC'], true)), 1)
  const hit = step(s, 2)
  expect(hit.hits).toEqual([11])
  expect(hit.s.student.heat).toBe(2)
  expect(hit.s.enemies[0].poison).toBe(5)
  expect(hit.s.student.block).toBe(5)
  const mu = step(play(play(room('HI_MU', ['HI03', 'HI12', 'HI_MU'], true)), 1), 2)
  expect(mu.hits).toEqual([5, 5, 10])
  expect(mu.s.hand).toHaveLength(3)
})
it('HI_TE는 부품 한 개만 사용하고 이전에 쇠퇴가 있었을 때만 환급한다', () => {
  for (const poisoned of [false, true]) {
    const a = room('HI_TE', ['TE01', 'BA02', 'HI03', 'HI_TE'], true, true)
    let s = choose(play(a), 1)
    if (poisoned) s = play(s, 2)
    const hit = step(s, 3)
    expect(hit.hits).toEqual([6, 6])
    expect(hit.s.enemies.map((e) => e.poison)).toEqual([poisoned ? 7 : 2, 2])
    expect(hit.s.student.parts).toBe(s.student.parts - Number(!poisoned))
  }
})
it('단독전의 SO_PE와 HI_SO는 교역권을 쓰지 않고 복수 대상에는 한 장만 쓴다', () => {
  for (const duo of [false, true])
    for (const id of ['SO_PE', 'HI_SO']) {
      const s = play(choose(play(room(id, ['SO01', 'BA02', 'HI03', id], false, duo)), 1), 2)
      const hit = step(s, 3)
      expect(hit.hits).toEqual(duo ? [9, id === 'SO_PE' ? 7 : 5] : [9])
      expect(hit.s.dawn!.trade).toBe(Number(!duo))
      expect(boost(hit.s)).toBe(!duo && id === 'SO_PE' ? 4 : 0)
    }
})
it('완전 방어와 회피를 별도로 예약하고 한 턴 뒤 지급한다', () => {
  const h = play(play(room('HI_EN', ['HI03', 'HI_EN'], true)), 1)
  expect(h.student.block).toBe(14)
  expect(end(h).student.block).toBe(5)
  const e = step(room('EN_PE', ['EN_PE', 'PE_MU'], true), 0, 0, 'evade')
  expect(step(e.s, 1).hits).toEqual([10, 10, 10])
})

it('단일 체육 선행, 신뢰와 약속의 가산은 다음 턴 첫 타에만 유효하다', () => {
  const a = room('ET_PE', ['PE01', 'ET15', 'BA01', 'BA01', 'BA01', 'PE03', 'ET_PE'], true)
  const b = end(play(play(a), 1))
  expect(b.dawn!.trust).toBe(1)
  expect(b.lesson09!.bank['boost093/' + b.turn]).toBe(2)
  const result = step(play(b, 5), 6)
  expect(result.hits).toEqual([13, 8])
  expect(result.s.dawn!.trust).toBe(0)
  expect(end(b).lesson09!.bank['boost093/' + b.turn]).toBeUndefined()
})
it('신뢰가 없는 HI_ET는 단발, 약속 후에는 쇠퇴를 읽어 신뢰를 방어로 바꾼다', () => {
  const a = room('HI_ET', ['HI03', 'ET15', 'HI_ET', 'BA01', 'BA01', 'HI_ET'], true)
  const b = end(play(play(a), 1))
  expect(b.dawn!.trust).toBe(2)
  const hit = step(b, 5)
  expect(hit.hits).toEqual([8])
  expect(hit.s.dawn!.trust).toBe(1)
  expect(hit.s.student.block).toBe(4)
  expect(play(play(a), 2).student.block).toBe(0)
})
it('가공 표식만 TE_PE를 작동시키고 과학 체력 지불과 과열은 구별된다', () => {
  const a = room('TE_PE', ['TE05', 'BA01', 'TE_PE'], true)
  expect(play(a, 1).student.block).toBe(0)
  const marked = choose(play(a), 1)
  expect(play(marked, 1).student.block).toBe(4)
  const sc = play(room('SC_PE', ['SC01', 'SC_PE', 'SC_PE'], true, false, 41))
  expect(sc.student.block).toBe(5)
  const hit = step(sc, 1, 0, 'boost')
  expect(hit.hits).toEqual([13])
  expect(step(hit.s, 2).hits).toEqual([9])
  const heat = end(play(room('SC_PE', ['SC03'], true, false, 41)))
  expect(heat.advanced!.linkUsed).toBeFalsy()
})
it('도시락을 비우면 다음 공격에 합산하고 HI_HO는 타격 없이 도시락을 쓴다', () => {
  for (const id of ['HO_PE', 'HI_HO']) {
    const a = play(play(room(id, ['HO01', 'HO04', id], true)), 1)
    expect(a.dawn!.lunch).toBe(1)
    const r = step(a, 2)
    expect(r.s.dawn!.lunch).toBe(0)
    if (id === 'HO_PE') {
      expect(boost(r.s)).toBe(6)
      expect(r.s.student.block).toBe(5)
    } else {
      expect(r.s.enemies[0].poison).toBe(4)
      expect(r.s.advanced!.linkUsed).toBeFalsy()
      expect(r.hits).toEqual([])
    }
  }
})

const routes: Record<string, string[]> = {
  KO_PE: ['KO01'],
  EN_PE: ['BA02', 'AR_PE'],
  MA_PE: ['HI07', 'KO01'],
  SC_PE: ['SC01'],
  TE_PE: ['TE05', 'BA01'],
  AR_PE: ['BA01', 'BA02'],
  PE_MU: ['HI07', 'HI07', 'KO01'],
  HO_PE: ['HO01', 'HO11'],
  ET_PE: ['PE01', 'ET15'],
  SO_PE: ['KO01', 'PE01'],
  HI_PE: ['HI03', 'KO01'],
  HI_KO: ['HI03', 'KO01'],
  HI_MA: ['HI07', 'HI03'],
  HI_EN: ['HI03', 'BA02', 'BA02'],
  HI_SC: ['SC03', 'HI03'],
  HI_TE: ['HI03', 'TE16', 'TE_MU'],
  HI_AR: ['BA02', 'HI03'],
  HI_MU: ['HI03', 'BA02', 'KO01'],
  HI_HO: ['HI03', 'TE16', 'HO01', 'HO_TE'],
  HI_ET: ['HI15', 'ET15'],
  HI_SO: ['HI03', 'KO01'],
}
it.each(Object.keys(fusion093))('%s의 카드와 연계를 분리해 단독·동시·조건 미충족을 검증한다', (id) => {
  const only = play(room(id, [id]))
  expect(only.advanced!.linkUsed).toBeFalsy()
  const cold = play(room(id, [id], true))
  expect(cold.advanced!.link).toBe(id)
  expect(cold.advanced!.linkUsed).toBeFalsy()
  for (const included of [false, true]) {
    const route = routes[id]
    const deck = [...route, ...Array<string>(7 - route.length).fill('BA01'), ...(included ? [id] : [])]
    let s = room(id, deck, true, id === 'HI_PE', id === 'SC_PE' ? 41 : 76)
    expect(s.advanced!.link).toBe(id)
    for (let i = 0; i < route.length; i++) {
      s = play(s, i, id === 'HI_PE' && i === 1 ? 1 : 0)
      if (route[i] === 'TE05') s = choose(s, 1)
    }
    if (['HI_EN', 'EN_PE', 'ET_PE', 'HI_ET', 'HI_HO'].includes(id)) s = end(s)
    expect(s.advanced!.linkUsed).toBe(true)
    if (included) {
      if (s.turn === 1) s = end(s)
      expect(s.hand).toContain('u7')
      const after = play(s, 7)
      expect(after.played).toContain('u7')
      expect(after.advanced!.linkUsed).toBe(true)
    } else expect(Object.values(s.cards).some((c) => c.id === id)).toBe(false)
  }
})
