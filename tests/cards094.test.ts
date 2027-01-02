import { describe, expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  validate,
  type CombatState,
  type Command,
} from '../src/core'
import { overflow094, price09 } from '../src/core/lesson09'
import { courseFace09 } from '../src/core/face09'
import { cardDetails } from '../src/core/face'
import { authored, speech } from '../src/ui/Effects'
import { cardUI, cardView } from '../src/ui/catalog041'
import { live041 } from '../src/ui/live041'
import { resolveGesture } from '../src/ui/gesture'
import cases from '../src/data094/cases094.json'
import cards from '../src/data094/cards094.json'
import { projectPlay } from '../src/core/engine'

function room(ids: string[], up: 0 | 1 = 0, energy = 4) {
  const deck = [...ids, ...Array<string>(12).fill('BA02')].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: (i < ids.length && !id.startsWith('BA') ? up : 0) as 0 | 1,
  }))
  const s = createRunBattle({
    ruleset: 'run-0.9.4',
    period: 20,
    encounter: 'EXAM',
    subject: 'KO',
    hp: 80,
    seed: 39,
    deck,
  })
  s.hand = deck.slice(0, ids.length).map((c) => c.uid)
  s.draw = deck.slice(ids.length).map((c) => c.uid)
  s.enemies[0].hp = s.enemies[0].maxHp = 200
  expect(s.student.energy).toBe(4)
  s.student.energy = energy
  return s
}
const uid = (v: number | string) => (typeof v === 'number' ? 'u' + v : v)
function step(s: CombatState, c: Command) {
  const before = JSON.stringify(s)
  const res = applyCommand(s, c)
  if (!res.ok) throw Error(JSON.stringify([c, s.cards[s.hand[0]], s.student, res.error]))
  expect(JSON.stringify(s)).toBe(before)
  expect(applyCommand(JSON.parse(before), c)).toEqual(res)
  expect(validate(res.state, c)).toBeTruthy()
  return res.state
}
const play = (s: CombatState, i: number | string, spend?: number) => {
  const cmd = playOptions(s, uid(i)).find((o) => spend === undefined || o.spend === spend)
  if (!cmd) throw Error(JSON.stringify([s.hand, s.lesson09?.pending, i]))
  const forecast = projectPlay(s, cmd)
  const after = step(s, cmd)
  if (!forecast.ok) throw Error(forecast.error)
  expect(forecast.student).toEqual(after.student)
  expect(forecast.enemies).toEqual(after.enemies)
  return after
}
const choose = (s: CombatState, ...ids: (number | string)[]) =>
  step(s, { kind: 'DISCARD', rev: s.rev, uids: ids.map(uid) })
const end = (s: CombatState) => step(s, { kind: 'END_TURN', rev: s.rev })
const spent = (s: CombatState, i: number | string) => price09(s, uid(i)).paid
const lost = (s: CombatState) => 200 - s.enemies[0].hp

describe('0.9.4 손패와 도감', () => {
  const ruleset = 'run-0.9.4'
  const display = (s: CombatState, uid = 'u0') =>
    live041(s, uid, { uid })
      .rows.map((r) => speech(r))
      .join(' ')
  it('240종 기본과 강화 수치, 66종 융합, 기본기 3종의 보유 실물 및 선택 비용이 일치한다', () => {
    const pairs = Object.keys(cardUI).filter((id) => /^[A-Z]{2}_[A-Z]{2}$/.test(id))
    expect(pairs).toHaveLength(66)
    for (const row of cards) {
      expect(cardDetails(row.id, 0, ruleset).upgradeText, row.id).toBe(row.upgradedEffect)
      for (const upgrade of [0, 1] as const) {
        const view = cardView({ id: row.id, ruleset, upgrade })
        expect(view.cost, row.id).toBe(upgrade ? row.upgradeCost : row.cost)
        expect(view.label, row.id).not.toMatch(/undefined|NaN|[{}]/)
        expect(speech(authored(view.detail)), row.id).toBe(upgrade ? row.upgradedEffect : row.effect)
      }
    }
    for (const id of [...pairs, 'BA01', 'BA02', 'BA03', ...cards.map((x) => x.id)]) {
      const s = room([id])
      const before = JSON.stringify(s)
      const v = live041(s, 'u0', { uid: 'u0' })
      expect(v.cost, id).toBe(spent(s, 0))
      if (id.includes('_')) {
        expect(v.cost, id).toBe(2)
        expect(cardView({ id, ruleset }).cost, id).toBe(2)
      }
      const text = v.rows.map((r) => speech(r)).join(' ')
      expect(text, id).not.toMatch(/undefined|NaN|[{}]/)
      expect(text.length, id).toBeGreaterThan(0)
      expect(JSON.stringify(s), id).toBe(before)
    }
  })
  it('융합 카드의 최신 공개 효과와 명중 및 보관 수치가 같은 카드에서 나온다', () => {
    const en = room(['EN_SC'])
    en.student.heat = 5
    expect(display(en)).toContain('21')
    expect([lost(play(en, 0)), play(en, 0).student.heat]).toEqual([21, 5])
    expect(cardView({ id: 'EN_PE', ruleset }).label).toContain('14')
    expect(display(room(['SC_PE']))).toContain('13')
    const ho = room(['HO_SO'])
    ho.dawn!.trade = 2
    ho.dawn!.lunch = 2
    expect(display(ho)).toContain('정신력 1 보관')
    const t = play(ho, 0)
    expect([t.student.energy, t.dawn!.lunch, t.dawn!.trade]).toEqual([1, 3, 1])
    const e = play(room(['BA03', 'ET_MU']), 0)
    expect(display(e, 'u1')).toContain('방어 6')
    expect(display(e, 'u1')).not.toContain('정신력 +1')
  })
})

describe('첫 번째 벽 · 확정 손패', () => {
  it.each(cases)('$subject / $hand · 결제와 실제 명중', ({ hand, cost, guard, damage, left }) => {
    let s = room(hand)
    if (hand[0] === 'HO02') s.student.hp -= 15
    for (const [i, id] of hand.entries()) {
      expect(spent(s, i)).toBe(cost[i])
      s = play(s, i)
      if (id === 'MA04') s = choose(s, 1)
    }
    expect([lost(s), s.student.block, s.student.energy]).toEqual([damage, guard, left])
    if (hand[0] === 'MA04') {
      expect(s.lesson09!.expression).toEqual([0, 1, 2, 2])
      expect(s.festival!.saved).toBe(1)
    }
  })

  it('리시브 직후 무료와 토스 다음 할인은 실물 순서로만 판정한다', () => {
    let s = play(room(['PE03', 'PE05', 'BA03', 'PE04'], 0, 7), 0)
    expect(spent(s, 1)).toBe(0)
    s = play(s, 2)
    expect(spent(s, 1)).toBe(1)
    s = play(s, 1)
    expect(spent(s, 3)).toBe(3)
    expect(s.student.energy).toBe(4)
    expect(lost(play(s, 3))).toBe(55)
  })
  it('패스 첫 타는 리바운드 후 반복되지 않고 버저비터는 잔액을 모두 쓴다', () => {
    let s = choose(play(room(['PE13', 'PE10', 'PE17', 'PE08'], 0, 7), 0), 1)
    s = play(s, 1)
    expect(lost(s)).toBe(20)
    s = play(choose(play(s, 2), 1), 1)
    expect([lost(s), s.student.energy]).toEqual([37, 1])
    expect(lost(play(s, 3))).toBe(50)
  })
  it('수학의 부분 성공과 검산의 단일 절약, 강화 사본', () => {
    const s = play(play(room(['MA02', 'MA01', 'BA01']), 0), 1)
    expect(lost(s)).toBe(15)
    expect(spent(s, 2)).toBe(2)
    const a = play(choose(play(room(['MA03', 'MA06', 'BA02']), 0), 1), 1)
    expect([lost(a), a.festival!.saved, spent(a, 2)]).toEqual([13, 1, 1])
    expect(a.lesson09!.expression).toEqual([1, 2])
    const b = choose(play(room(['MA09', 'BA01'], 1), 0), 1)
    expect(b.hand).toHaveLength(2)
    const copies = b.hand
    const c = play(play(b, copies[0]), copies[1])
    expect(lost(c)).toBe(20)
    expect(copies.every((v) => c.exhaust.includes(v))).toBe(true)
  })
  it('강화 국어의 실제 드로우와 반복법의 할인 한계', () => {
    for (const up of [0, 1] as const) {
      const s = play(room(['KO01', 'KO04'], up), 0)
      expect(spent(s, 1)).toBe(1)
      expect(lost(play(s, 1))).toBe(up ? 19 : 13)
      const a = play(room(['KO14', 'KO10'], up), 0)
      expect(play(a, 1).lesson09!.turn.written093).toBe(3 + up)
    }
  })
  it('예약 열은 다음 턴 시작에 오르고 공격 뒤 남은 열만 자연 냉각한다', () => {
    const s = play(room(['SC11', 'SC02']), 0)
    expect(s.student.heat).toBe(0)
    s.draw.unshift(s.hand.pop()!)
    const t = end(s)
    expect(t.student.heat).toBe(2)
    const f = play(t, 1)
    expect(f.student.heat).toBe(1)
    const g = end(f)
    expect([g.lesson09!.science092!.last, g.student.heat]).toEqual([1, 0])
  })
  it('쇠퇴 호외·자연 감소 및 백년 전쟁으로 최초 쇠퇴 부여', () => {
    const h = end(play(play(room(['HI03', 'HI06']), 0), 1))
    expect([lost(h), h.enemies[0].poison]).toEqual([10, 4])
    const k = end(play(room(['HI08']), 0))
    expect([lost(k), k.enemies[0].poison]).toEqual([2, 2])
  })
  it('가정의 도시락 예치·반환, 해동, 만피와 12 상한', () => {
    const s = room(['HO01', 'HO04', 'BA03'])
    s.student.hp -= 15
    const t = play(play(play(s, 0, 1), 1), 2)
    expect([t.student.hp, t.student.energy, t.student.block, lost(t), end(t).student.energy]).toEqual([
      71, 0, 6, 8, 4,
    ])
    const u = play(room(['HO01']), 0, 2)
    expect([u.student.energy, u.dawn!.lunch, end(u).student.energy]).toEqual([1, 2, 6])
    const f = choose(play(room(['HO03', 'HO06', 'BA01']), 0), 2)
    const g = play(choose(play(f, 1), 2), 2)
    expect([lost(g), g.student.block, g.student.energy]).toEqual([11, 11, 1])
    const h = play(room(['HO02', 'BA01']), 0)
    expect(spent(h, 1)).toBe(2)
    const k = room(['HO02', 'HO02', 'BA01'], 1, 7)
    k.student.hp = 34
    expect(play(play(k, 0), 1).student.hp).toBe(46)
  })
  it('도덕의 약속과 가정 회복이 동시에 걸려도 둘 다 한 장에 소진한다', () => {
    const s = room(['ET02', 'BA01', 'HO02', 'BA01', 'BA02'])
    s.student.hp -= 15
    const b = play(play(s, 0), 1)
    b.draw.unshift(...b.hand.splice(0))
    const t = end(b)
    expect(t.dawn!.trust).toBe(2)
    const n = play(t, 2)
    expect(spent(n, 3)).toBe(1)
    const f = play(n, 3)
    expect(lost(f)).toBe(19)
    expect(spent(f, 4)).toBe(2)
  })
  it('도시락의 보충 칸·지연 원금·추가 지급과 상한을 따로 정산한다', () => {
    const s = play(play(room(['HO01', 'HO14'], 0, 5), 0, 1), 1)
    const t = end(s)
    expect([t.student.energy, t.dawn!.lunch, t.lesson09!.turn.home094]).toEqual([6, 0, 1])
    expect(end(t).student.energy).toBe(4)
    const free = room(['HO10'])
    free.dawn!.lunch = 1
    free.lesson09!.bank.refilled094 = 1
    const maturity = end(end(play(free, 0)))
    expect(maturity.student.energy).toBe(5)
    expect(maturity.lesson09!.turn.home094).toBeUndefined()
    const paid = play(play(room(['HO01', 'HO10']), 0, 1), 1)
    const later = end(paid)
    expect([later.student.energy, later.dawn!.lunch]).toEqual([4, 0])
    const due = end(later)
    expect([due.student.energy, due.lesson09!.turn.home094]).toEqual([5, 1])
    const full = play(room(['HO01']), 0, 2)
    full.advanced!.nextEnergy = 3
    const capped = end(full)
    expect(capped.student.energy).toBe(7)
    expect(capped.lesson09!.turn.home094).toBeUndefined()
  })
  it('기술 가공과 덧칠은 가산 뒤 배율, 턴 첫 재생은 8 상한', () => {
    const s = choose(play(room(['TE05', 'AR03', 'BA01'], 0, 7), 0), 2)
    const f = play(play(s, 1), 2)
    expect(lost(f)).toBe(36)
  })
  it('줄질은 피해 증가 없이 비용만 낮추고 국어 버리기는 할인 전 실물의 값을 읽는다', () => {
    const s = choose(play(room(['TE19', 'BA01', 'KO16']), 0), 1)
    expect([spent(s, 1), lost(play(s, 1)), s.cards.u1.processed || 0]).toEqual([1, 7, 0])
    const t = choose(play(s, 2), 1)
    expect([lost(t), t.hand.length]).toEqual([9, 2])
    const u = choose(play(room(['AR19', 'BA01', 'KO16'], 0, 7), 0), 1)
    expect(validate(u, playOptions(u, 'u2')[0])).toBe('CONDITION')
  })
  it('음악 셋째 박자와 첫 타, 원본 사망 시 재생 중단', () => {
    const s = play(play(room(['MU04', 'BA01', 'MU03']), 0), 1)
    expect(s.lesson09!.turn.actualBeat).toBe(3)
    expect(lost(play(s, 2))).toBe(14)
    const a = play(play(room(['MU08', 'MU01']), 0), 1)
    expect(a.lesson09!.turn.musicReduction).toBe(11)
  })
  it('조준 전 손패의 실수치와 명중, 방어 재생이 일치한다', () => {
    const s = play(room(['AR01', 'BA01']), 0)
    const before = JSON.stringify(s)
    const face = courseFace09(s, 'u1')
    expect(face.effects.find((e) => e.hits074)?.hits074).toEqual([13, 6])
    expect(face.card.cost).toBe(1)
    expect(JSON.stringify(s)).toBe(before)
    expect(lost(play(s, 1))).toBe(19)
    const t = play(room(['AR03', 'BA02']), 0)
    expect(courseFace09(t, 'u1').effects.find((e) => e.block074)?.block074).toBe(24)
    expect(play(t, 1).student.block).toBe(24)
  })
  it('미술 사본은 예약의 강화 단계만 가져오며 새 밑색을 소비하지 않는다', () => {
    const s = play(play(play(room(['AR06', 'AR01', 'BA01', 'AR16', 'BA01'], 1, 7), 0), 1), 2)
    const [copy] = Object.keys(s.lesson09!.copies)
    const t = play(s, 3)
    const f = courseFace09(t, copy)
    expect([f.card.cost, f.card.target]).toEqual([0, 'one'])
    const z = play(t, copy)
    expect([lost(z) - lost(t), z.lesson09!.paint]).toEqual([11, 'AR16'])
    expect(play(z, 4).student.block).toBe(14)
    const a = choose(play(room(['AR19', 'BA02'], 1), 0), 1)
    expect(play(play(a, a.hand[0]), a.hand[1]).student.block).toBe(22)
  })
  it('도시락은 터치 확정 뒤 수량 선택, 사회와 가정의 상한 경고는 순수 조회', () => {
    for (const id of ['HO01', 'HO19']) {
      const s = room([id])
      const a = resolveGesture(s, { uid: 'u0' }, 'student')
      expect(a.aim.confirmed).toBe('student')
      expect(a.command).toBeUndefined()
      const b = resolveGesture(s, { ...a.aim, spend: 2 }, 'student')
      expect(step(s, b.command!).dawn!.lunch).toBe(2)
      const only = room([id], 0, 2)
      const c = resolveGesture(only, { uid: 'u0' }, 'student')
      expect(step(only, c.command!).dawn!.lunch).toBe(1)
      s.advanced!.nextEnergy = 2
      const before = JSON.stringify(s)
      expect(overflow094(s, 'u0', 2)).toBe(1)
      expect(JSON.stringify(s)).toBe(before)
    }
    expect(overflow094(room(['SO12'], 0, 7), 'u0')).toBe(2)
  })
  it('빈손 보충은 사용 후 한 장까지만 허용하고 무료 기본기는 두 실물만 적용한다', () => {
    const a = room(['KO17', 'BA01', 'BA02'])
    expect(validate(a, playOptions(a, 'u0')[0])).toBe('CONDITION')
    const b = room(['ET14', 'KO01', 'BA01', 'BA02', 'BA01'], 0, 7)
    b.dawn!.trust = 3
    const c = play(b, 0)
    expect(spent(c, 1)).toBe(1)
    const d = play(c, 1)
    expect(spent(d, 2)).toBe(0)
    const e = play(d, 2)
    expect(lost(e) - lost(d)).toBe(14)
    expect(spent(e, 3)).toBe(0)
    const f = play(e, 3)
    expect([f.student.block, spent(f, 4)]).toEqual([16, 2])
  })
  it.each([0, 1] as const)('열 5를 모두 쓰는 실제 과학 연타와 체력 지불 · 강화 %i', (up) => {
    const s = room(['SC20'], up)
    s.student.heat = 5
    const a = play(s, 0)
    expect([lost(a), a.student.hp, a.student.heat, a.student.energy]).toEqual([up ? 110 : 95, 75, 0, 0])
  })
  it('안전 밸브는 실제 과학 체력 비용을 한 번만 면제하거나 지불 뒤 방어 9를 예약한다', () => {
    const s = play(room(['TE_SC', 'SC01'], 0, 7), 0)
    const target = s.enemies[0].instanceId
    expect(s.advanced!.valve).toBe(9)
    expect(s.student.block).toBe(10)
    const a = resolveGesture(s, { uid: 'u1' }, target)
    expect(a.aim.confirmed, JSON.stringify(playOptions(s, 'u1').map((c) => [c, validate(s, c)]))).toBe(target)
    const paid = step(s, resolveGesture(s, { ...a.aim, waive: false }, target).command!)
    const free = step(s, resolveGesture(s, { ...a.aim, waive: true }, target).command!)
    expect([paid.student.hp, paid.student.heat, paid.advanced!.nextGuard]).toEqual([76, 1, 9])
    expect([free.student.hp, free.student.heat, free.advanced!.nextGuard ?? 0]).toEqual([80, 1, 0])
    expect(free.advanced!.payments).toHaveLength(0)
    expect(free.advanced!.valve).toBeUndefined()
    expect(lost(free)).toBe(lost(paid))
    s.student.hp = 4
    const one = resolveGesture(s, { uid: 'u1' }, target)
    expect(one.command).toMatchObject({ waive: true })
  })
  it('안전 밸브의 광역 결제 선택은 적 지정 없이 한 번만 제출하며 헌혈 대납은 남긴다', () => {
    const s = play(room(['TE_SC', 'SC12'], 0, 7), 0)
    s.student.heat = 3
    const target = s.enemies[0].instanceId
    // An empty drop cancels. A valid drop or PC quick activation still asks for the payment.
    expect(resolveGesture(s, { uid: 'u1' }, 'floor')).toEqual({ aim: { uid: '' } })
    const ask = resolveGesture(s, { uid: 'u1' }, 'auto')
    expect(resolveGesture(s, { uid: 'u1' }, target)).toEqual(ask)
    expect(ask.aim.confirmed).toBe(target)
    const choice = resolveGesture(s, { ...ask.aim, waive: true }, target)
    expect(choice.command).not.toHaveProperty('target')
    const paid = step(s, choice.command!)
    expect([paid.student.hp, paid.student.heat, lost(paid)]).toEqual([80, 0, 84])
    const b = play(room(['TE_SC', 'SC01']), 0)
    b.student.hp = 6
    b.gifts091!.selected.B18 = ['u1']
    const possible = playOptions(b, 'u1').filter((c) => !validate(b, c))
    expect(possible).toHaveLength(1)
    expect(possible[0].waive).toBe(true)
    const next = step(b, possible[0])
    expect([next.student.hp, next.student.energy, next.advanced!.payments.length]).toEqual([1, 0, 0])
  })
  it.each([0, 1] as const)('정규 240장의 강화 %i 견적은 인쇄가·소멸과 일치한다', (up) => {
    for (const row of cards) {
      const s = room([row.id], up)
      const price = up ? row.upgradeCost : row.cost
      expect(spent(s, 0), row.id).toBe(price === 'X' ? 4 : price)
      expect(!!s.cards.u0.exhaust, row.id).toBe(row.exhaust)
    }
  })
})

function preconditions(id: string, up: 0 | 1) {
  const s = room([id, 'BA01', 'BA02', 'BA03', 'PE10', 'MA01', 'KO01', 'KO02'], up, 7)
  const l = s.lesson09!
  s.student.hp = 48
  s.student.parts = 5
  s.student.heat = 3
  s.student.block = 10
  s.student.amplifiable = 10
  s.dawn!.trust = 3
  s.dawn!.lunch = 1
  s.dawn!.trade = 1
  if (id === 'KO17') s.draw.push(...s.hand.splice(2))
  l.bank.kept = 0
  l.turn.extra = 2
  l.turn.healed = 1
  l.expression = [1, 1]
  l.records = [
    { id: 'BA01', attack: 7, target: 'e1' },
    { id: 'BA02', block: 8 },
  ]
  l.science092!.last = 3
  l.beat = id === 'MU15' ? 1 : 3
  l.society092!.vote = { attack: 2, block: 1, winner: 'attack', loser: 'block' }
  const enemy = s.enemies[0]
  enemy.poison = 3
  if (['HI13', 'AR08', 'MU07'].includes(id)) s.enemies.push({ ...enemy, instanceId: 'e2' })
  if (['AR10', 'AR17', 'AR04'].includes(id)) l.paint = 'AR01'
  if (id === 'AR12') l.palette = ['AR01', 'AR02', 'AR03']
  const tool = s.draw.pop()!,
    pen = s.draw.pop()!
  s.discard.push(tool, pen)
  s.cards[tool] = { ...s.cards[tool], id: id.startsWith('TE') ? 'TE03' : 'AR03' }
  s.cards[pen] = { ...s.cards[pen], id: 'BA01' }
  l.thrown = [pen]
  l.previous = [pen]
  if (id === 'PE17') {
    s.played.push(pen)
    l.turn['attack093/' + pen] = 1
  }
  if (id === 'AR07') s.played.push(tool)
  if (id === 'TE10') l.marks[pen] = 'TE05'
  if (id === 'HO06') {
    s.discard.pop()
    s.exhaust.push(pen)
    l.stored.push({ uid: pen, off: 1, kind: 'HO03' })
  }
  if (id.startsWith('TE')) l.devices.push({ uid: tool, remaining: 2, power: 5 })
  return s
}
describe('교과 카드 240종 · 실물 명령', () => {
  it.each([0, 1] as const)('강화 %i · 결제와 선택을 실제 명령으로 마치고 다시 재생한다', (up) => {
    const errors: string[] = []
    for (const card of cards) {
      try {
        let s = preconditions(card.id, up)
        const c = playOptions(s, 'u0').find((o) => !validate(s, o))
        if (!c) throw Error('사용 불가 ' + playOptions(s, 'u0').map((o) => validate(s, o)))
        const before = s.rev
        s = step(s, c)
        while (s.lesson09!.pending) {
          const p = s.lesson09!.pending
          if (s.rev > before + 8) throw Error('반복 선택')
          const picked = p.candidates.slice(0, p.min)
          s = choose(s, ...picked)
        }
        expect(s.hand).not.toContain('u0')
        expect(s.student.energy).toBeGreaterThanOrEqual(0)
        expect(s.student.energy).toBeLessThanOrEqual(7)
        const owned = [...s.draw, ...s.discard, ...s.exhaust, ...s.hand, ...s.resolving]
        expect(new Set(owned).size).toBe(owned.length)
        expect(owned.length).toBe(Object.keys(s.cards).length)
        expect(
          [s.student.hp, s.student.block, s.student.energy, ...s.enemies.map((v) => v.hp)].every(
            Number.isFinite,
          ),
        ).toBe(true)
      } catch (error) {
        errors.push(card.id + ' ' + String(error).slice(0, 200))
      }
    }
    expect(errors).toEqual([])
  })
})
