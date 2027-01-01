import { blankProfile, start094, relicEligible091 } from '../src/run'
import { createGift091 } from '../src/run/gifts091'
import { addCard } from '../src/run/term'
import { blankStudy092 } from '../src/run/study08'
import { steps094 } from '../src/run/unlock08'
import { describe, expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  validate,
  type CombatState,
  type Command,
  type RunBattleConfig,
} from '../src/core'
import { attachDiscount094, price094 } from '../src/core/economy094'
import { giftOptions091 } from '../src/core/gifts091'
import { price09 } from '../src/core/lesson09'

const basics = ['BA01', 'BA02', 'BA03', 'BA01', 'BA02']
function battle(ids: string[] = basics, relics: string[] = [], config: Partial<RunBattleConfig> = {}) {
  const deck = [...ids, ...Array<string>(Math.max(0, 5 - ids.length)).fill('BA02')].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: 0 as const,
  }))
  return createRunBattle({
    ruleset: 'run-0.9.4',
    period: 20,
    encounter: 'EXAM',
    seed: 39,
    subject: 'KO',
    hp: 80,
    relics,
    deck,
    ...config,
  })
}
function hand(ids: string[], relics: string[] = [], config: Partial<RunBattleConfig> = {}) {
  const s = battle(ids, relics, config)
  s.hand = s.runConfig!.deck.slice(0, 5).map((c) => c.uid)
  s.draw = s.runConfig!.deck.slice(5).map((c) => c.uid)
  s.enemies[0].hp = s.enemies[0].maxHp = 900
  return s
}
const reload = (s: CombatState): CombatState => JSON.parse(JSON.stringify(s))
function act(s: CombatState, c: Command) {
  const result = applyCommand(s, c)
  if (!result.ok) throw Error(JSON.stringify([s.turn, c, s.hand, s.student.energy, result.error]))
  expect(validate(result.state, c)).toBeTruthy()
  return result.state
}
function play(s: CombatState, i: number) {
  const options = playOptions(s, 'u' + i)
  const c = options.find((o) => !validate(s, o))
  if (!c)
    throw Error(JSON.stringify([s.turn, i, s.hand, s.student.energy, options.map((o) => validate(s, o))]))
  return act(s, c)
}
const choose = (s: CombatState, ...uids: string[]) => act(s, { kind: 'DISCARD', rev: s.rev, uids })
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev })
const gift = (s: CombatState, id: string, ...uids: string[]) =>
  act(s, { kind: 'RELIC_USE', id, uids, rev: s.rev })

describe('첫 번째 벽 · 턴별 실제 충전과 잔액', () => {
  it.each([
    [0, [], [4, 4, 4]],
    [1, [], [4, 5, 4]],
    [2, [], [5, 5, 4]],
    [3, [], [5, 5, 5]],
    [3, ['B01'], [6, 6, 6]],
    [0, ['B02'], [6, 4, 3]],
    [0, ['B03'], [4, 5, 5]],
    [0, ['B04'], [5, 3, 5]],
    [0, ['B25'], [2, 2, 2]],
    [0, ['B26'], [5, 5, 5]],
    [0, ['B27'], [5, 5, 5]],
    [1, ['R51', 'R78'], [4, 6, 5]],
  ] as [number, string[], number[]][])('집중 %i · %j', (focus094, relics, expected) => {
    const a = battle(basics, relics, { focus094 })
    const b = end(reload(a)),
      c = end(reload(b))
    expect([a, b, c].map((s) => s.student.energy)).toEqual(expected)
    if (relics.includes('R78')) expect(reload(c).gifts091!.counts.R78).toBe(1)
  })
  it('B26 입장 직후에만 5 지불 · E104와 학습 상한', () => {
    for (const hp of [19, 4]) {
      const s = battle(basics, ['B26'], { hp, focus094: 3, night094: true })
      expect(reload(s).student.hp).toBe(Math.max(1, hp - 5))
      expect(s.student.energy).toBe(7)
    }
  })
  it('B27 배분 −1과 B24 첫 손 고정, 이연은 2턴만', () => {
    const ids = [...basics, ...basics]
    const regular = battle(ids, ['B27'])
    expect([regular.hand.length, end(regular).hand.length]).toEqual([4, 4])
    const s = battle(ids, ['B27', 'B24'], { bindings091: { B24: ['u0', 'u1', 'u2'] } })
    const t = end(s)
    expect([s.hand, t.hand.length, end(t).hand.length]).toEqual([['u0', 'u1', 'u2'], 3, 4])
  })
  it('R80은 지출 후 잔액만 이월하고, 7 상한의 도시락은 실제 반환이 아니다', () => {
    const s = hand(basics, ['R80'], { focus094: 3 })
    s.dawn!.lunch = 1
    const t = end(reload(s))
    expect(t.student.energy).toBe(7)
    expect(t.gifts091!.counts.R80).toBe(1)
    expect(t.lesson09!.turn.home094).toBeFalsy()
    expect(t.dawn!.lunch).toBe(0)
  })
})

describe('첫 번째 벽 · 견적과 실제 결제', () => {
  it('같은 분류의 예약은 발급 순서대로, 실물 지정은 그보다 먼저 적용한다', () => {
    const s = hand(['BA02'])
    s.lesson09!.turn.R57 = 1
    s.lesson09!.turn.R44 = 1
    expect(price094(reload(s), 'u0').source094).toBe('R57')
    s.lesson09!.turn.mathOff094 = 1
    s.lesson09!.turn.home094 = 1
    expect(price094(reload(s), 'u0').source094).toBe('MA')
    attachDiscount094(s, 'u0', 1, 'SO05')
    expect(price094(reload(s), 'u0').source094).toBe('SO05')
  })
  it('일반 할인 최댓값 하나와 양수 하한, 미리보기 무변경, 식의 원가 유지', () => {
    const s = hand(['PE06', 'PE10', 'PE04', 'BA03', 'PE05'])
    for (const u of s.hand) {
      attachDiscount094(s, u, 2, 'MA03')
      attachDiscount094(s, u, 1, 'KO14')
    }
    s.lesson09!.turn.mathOff094 = 1
    const prior = reload(s)
    for (const u of s.hand) {
      const p = price094(s, u)
      expect(p.paid).toBe(Math.max(1, p.printed - 2))
      expect(p.discount).toBe(p.printed - p.paid)
    }
    expect(s).toEqual(prior)
    const t = play(s, 0)
    expect(t.student.energy).toBe(3)
    expect(t.festival!.saved).toBe(1)
    expect(t.lesson09!.expression).toEqual([2])
    expect(t.lesson09!.turn.mathOff094).toBeUndefined()
  })
  it('B13 반전은 절약이 아니다. X만 전액을 쓰고 예약을 남긴다', () => {
    const s = hand(['PE10', 'KO03', 'MA02', 'MA01', 'PE08'], ['B13'])
    expect(s.hand.map((u) => price09(s, u).paid)).toEqual([1, 3, 3, 2, 4])
    const t = play(s, 0)
    expect(t.festival!.saved).toBe(0)
    expect(t.lesson09!.expression).toEqual([3])
    t.lesson09!.turn.mathOff094 = 1
    const b = play(t, 4)
    expect(b.student.energy).toBe(0)
    expect(b.lesson09!.turn.mathOff094).toBe(1)
    expect(b.lesson09!.expression).toEqual([3, 3])
  })
  it('B14 지정은 다른 카드 사용으로 소진되지 않으며 전투 1회, 재개 후에도 유지', () => {
    const s = hand(['PE06', 'BA02', 'PE10'], ['B14'])
    const target = gift(s, 'B14', 'u0')
    expect(price09(target, 'u0').paid).toBe(0)
    const t = play(reload(play(target, 1)), 0)
    expect(t.student.energy).toBe(2)
    expect(t.festival!.saved).toBe(0)
    expect(giftOptions091(end(t), 'B14')).toEqual([])
  })
  it('B16은 실물 두 장당 +1, 이후 뽑기 금지와 전투당 두 번', () => {
    const s = hand(['BA01', 'BA02', 'KO01', 'BA03', 'BA02', 'BA01'], ['B16'])
    s.student.energy = 6
    expect(validate(s, { kind: 'RELIC_USE', id: 'B16', rev: s.rev, uids: ['u0'] })).toBe('CONDITION')
    const t = gift(s, 'B16', 'u0', 'u1')
    expect(t.student.energy).toBe(7)
    expect(play(reload(t), 2).hand).toHaveLength(2)
    const u = end(t)
    const z = end(gift(u, 'B16', ...u.hand.slice(0, 2)))
    expect(giftOptions091(z, 'B16')).toEqual([])
  })
  it('B18 대납은 체력 직접 소비, 절약, R79의 실결제로 처리되지 않는다', () => {
    const s = hand(['PE04'], ['B18', 'R79'])
    s.student.energy = 2
    const t = gift(s, 'B18', 'u0')
    expect(price09(t, 'u0')).toMatchObject({ paid: 2, blood: 10, discount: 0 })
    const b = play(t, 0)
    expect(b.student.energy).toBe(0)
    expect(b.student.hp).toBe(70)
    expect(b.gifts091!.counts.R79).toBeUndefined()
    expect(b.lesson09!.science092!.total).toBe(0)
  })
  it('R23과 R79의 환급 전에 X를 확정하고 R17은 결제 시점 잔액을 본다', () => {
    const s = hand(['PE08'], ['R23', 'R79', 'R17'])
    const t = play(s, 0)
    expect(t.student.energy).toBe(2)
    expect(t.student.block).toBe(7)
    expect(t.enemies[0].hp).toBe(848)
    expect(t.gifts091!.counts).toMatchObject({ R23: 1, R79: 1, R17: 1 })
  })
  it('R18이 지불 1을 돌려줬다면 R23은 보존한다', () => {
    const s = hand(['BA02', 'BA03', 'KO01', ...basics], ['R18', 'R23'])
    s.student.energy = 3
    const t = play(play(s, 0), 1)
    expect(t.gifts091!.counts.R18).toBe(1)
    expect(t.gifts091!.counts.R23).toBeUndefined()
    expect(t.student.energy).toBe(1)
    expect(play(t, 2).gifts091!.counts.R23).toBe(1)
  })
  it('R53은 직접 지불한 첫 스킬에만 한 번, R48은 21층부터 교과 교대에만 반응한다', () => {
    const skill = hand(['SO02', 'BA01', 'BA02', 'SO03', 'BA03'], ['R53'])
    const paid = play(skill, 0)
    expect(paid.student.energy).toBe(4)
    expect(paid.gifts091!.counts.R53).toBe(1)
    expect(play(paid, 3).student.energy).toBe(3)
    for (const period of [20, 40]) {
      const x = hand(
        ['KO01', 'PE05', 'KO02', 'BA02', 'BA03'],
        ['R48'],
        period === 20 ? {} : { period, subject: 'PE', enrolled: ['KO', 'PE'] },
      )
      const t = play(play(play(x, 0), 1), 2)
      expect(t.student.energy).toBe(period === 20 ? 1 : 2)
    }
  })
  it('R16은 토스와 X를 건너뛰며 첫 양수 절약에만 적용한다', () => {
    const s = hand(['PE05', 'PE08', 'PE06', 'PE10'], ['R16'])
    expect(price09(s, 'u0').paid).toBe(1)
    expect(price09(s, 'u1').paid).toBe(4)
    const t = play(play(s, 0), 2)
    expect(t.gifts091!.counts.R16).toBe(1)
    expect(price09(t, 'u3').paid).toBe(3)
  })
})

describe('양면 카세트의 수동 압축 순환', () => {
  function loop(n: number, relics: string[]) {
    const s = hand(['KO01', 'KO02', ...Array<string>(n - 2).fill('BA02')], relics)
    for (const u of ['u0', 'u1']) s.cards[u].upgrade = 1
    return s
  }
  it.each([5, 6])('%i장 · 세 번째와 101번째의 손·더미·정신력·표식 일치', (n) => {
    let s = loop(n, ['B25'])
    const state = (b: CombatState) => [
      b.hand.slice().sort(),
      b.discard,
      b.draw,
      b.student.energy,
      b.gifts091!.cassette094,
    ]
    let third: ReturnType<typeof state> = []
    for (let i = 0; i < 101; i++) {
      s = play(i % 13 === 0 ? reload(s) : s, i % 2)
      if (i === 2) third = state(s)
    }
    expect(s.gifts091!.counts.B25).toBe(50)
    expect(state(s)).toEqual(third)
    expect(third.slice(-2)).toEqual([1, 1])
    const next = end(s)
    expect(next.gifts091!.cassette094).toBe(1)
    expect(next.student.energy).toBe(2)
  })
  it('12장에서는 섞지 않으며 선물 없는 5장은 4번, 다른 즉시 환급이 있으면 카세트 제외', () => {
    const long = play(play(loop(12, ['B25']), 0), 1)
    expect(long.gifts091!.counts.B25).toBeUndefined()
    expect(long.student.energy).toBe(0)
    let short = loop(5, [])
    for (let i = 0; i < 4; i++) short = play(short, i % 2)
    expect(short.student.energy).toBe(0)
    const other = play(play(loop(5, ['B25', 'R23']), 0), 1)
    expect(other.student.energy).toBe(1)
    expect(other.gifts091!.counts.B25).toBeUndefined()
    expect(other.gifts091!.cassette094).toBe(1)
  })
})

describe('사회 094 · 교역·노선·투표', () => {
  it('SO01 → SO04 강화 재발동은 교역권을 소모하고 기본기 사용은 한 번만 센다', () => {
    const s = hand(['SO01', 'SO04', 'BA03', 'BA01', 'BA01', 'BA02'], [], { subject: 'SO' })
    s.cards.u1.upgrade = 1
    const opened = choose(play(s, 0), 'u3')
    expect(opened.dawn!.trade).toBe(1)
    expect(opened.hand).toContain('u5')
    const finish = play(choose(play(opened, 1), 'echo'), 2)
    expect(finish.dawn!.trade).toBe(0)
    expect(finish.enemies[0].hp).toBe(888)
    expect(finish.exam09!.facts.realBasics).toBe(1)
  })
  it('SO02는 연결만 해 둔 끝점을 미리 시험에 적립하지 않는다', () => {
    const s = hand(['SO02', 'BA01', 'BA03', 'KO01', 'BA02'], [], { subject: 'SO' })
    s.student.energy = 6
    const t = play(play(play(s, 0), 1), 2)
    expect(t.exam09!.facts.socialBasic).toBeUndefined()
    const paid = play(t, 4)
    expect(paid.exam09!.facts.socialBasic).toBe(1)
    expect(paid.student.block).toBe(12)
  })
  it('SO06 반대편 회수 · SO07 다른 교과 탐색을 추가 드로우와 구분한다', () => {
    const s = hand(['SO06', 'SO07', 'BA01', 'BA03', 'BA01', 'BA02', 'KO04', 'BA01'])
    s.cards.u0.upgrade = s.cards.u1.upgrade = 1
    const a = choose(choose(play(s, 0), 'u2'), 'u5')
    expect(price094(a, 'u5').paid).toBe(1)
    const b = choose(choose(play(a, 1), 'u3'), 'u6')
    expect(b.hand).toEqual(['u4', 'u5', 'u6', 'u7'])
    expect(b.lesson09!.turn.extra).toBe(1)
  })
  it('SO09 양끝 거리 · SO10 최고가 경매 한 장', () => {
    const a = hand(['SO09', 'BA01', 'KO01', 'KO04', 'BA03'])
    expect(play(play(a, 0), 1).enemies[0].hp).toBe(883)
    const b = hand(['SO10', 'PE04', 'BA03', 'BA02', 'BA01', 'KO04'])
    const pick = play(b, 0)
    expect(pick.lesson09!.pending!.candidates).toEqual(['u1'])
    const sold = choose(pick, 'u1')
    expect(sold.dawn!.trade).toBe(2)
    expect(sold.hand).toContain('u5')
  })
  it('SO13은 재배치 후 할인, SO14는 양끝 연결 후 처음 한 장을 뽑는다', () => {
    const a = hand(['SO13', 'BA02', 'PE04', 'BA03', 'KO01', 'KO02'])
    const align = choose(play(a, 0), 'left')
    expect(align.hand).toEqual(['u1', 'u3', 'u2', 'u4', 'u5'])
    expect(price094(align, 'u2')).toMatchObject({ paid: 2, discount: 2 })
    const b = hand(['SO14', 'KO01', 'BA01', 'BA03', 'PE04', 'BA01', 'BA02'])
    b.student.energy = 7
    const start = play(play(b, 0), 1)
    expect(start.hand).toEqual(['u2', 'u3', 'u4', 'u5', 'u6'])
    expect(price094(start, 'u4')).toMatchObject({ paid: 3, source094: 'SO14' })
  })
  it('SO15는 기본기 버림과 할인, SO16은 실물 검색 후 다음 사용을 강화한다', () => {
    const a = hand(['SO15', 'BA01', 'PE04', 'BA03', 'KO01', 'BA01'], [], {
      enrolled: ['SO', 'PE'],
      subject: 'PE',
      period: 40,
    })
    a.cards.u0.upgrade = 1
    const transferred = choose(choose(play(a, 0), 'u1'), 'u2')
    expect(price094(transferred, 'u2')).toMatchObject({ paid: 3, source094: 'SO15' })
    expect(transferred.hand).toContain('u5')
    const b = hand(['SO16', 'KO01', 'KO02', 'KO04', 'KO05', 'BA01', 'BA02'])
    b.student.energy = 7
    const used = play(play(play(b, 0), 5), 6)
    expect([used.enemies[0].hp, used.student.block]).toEqual([890, 11])
  })
  it('SO17은 두 실물만 강화하고 SO20 투표는 한 번만 재생한다', () => {
    const a = hand(['SO17', 'BA01', 'BA01', 'BA01', 'BA02'])
    a.student.energy = 7
    const pick = play(a, 0)
    expect(pick.lesson09!.pending!.max).toBe(2)
    const chosen = choose(pick, 'u1', 'u2')
    expect(price094(chosen, 'u3').paid).toBe(2)
    expect(play(play(chosen, 1), 2).enemies[0].hp).toBe(878)
    const b = hand(['SO20', 'BA01', 'BA03', 'BA02', 'KO01', 'BA01'])
    b.cards.u0.upgrade = 1
    b.student.energy = 7
    const first = play(choose(play(b, 0), 'u5'), 1)
    expect(first.enemies[0].hp).toBe(886)
    expect(play(first, 5).enemies[0].hp).toBe(879)
  })
  it('SO19의 첫 수동 버림은 다음 턴 2 할인으로 복구한다', () => {
    const a = hand(['SO19', 'SO10', 'PE04', 'KO01', 'BA03', 'KO02'])
    a.student.energy = 7
    const waiting = choose(play(play(a, 0), 1), 'u2')
    expect(waiting.lesson09!.society092!.waiting).toBe('u2')
    const t = end(reload(waiting))
    expect(t.hand).toContain('u2')
    expect(price094(t, 'u2')).toMatchObject({ paid: 2, source094: 'SO19' })
  })
  it('장날은 유효한 두 종류만 받으며 취소·재개에서 차감하지 않는다', () => {
    const s = hand(['BA03', 'BA02', 'BA03', 'BA01', 'KO04'])
    s.dawn!.trade = 3
    const select = act(s, { kind: 'TRADE092', rev: s.rev })
    expect(select.lesson09!.pending!.candidates).toEqual(['market', 'u1', 'u3'])
    const first = choose(choose(select, 'market'), 'u0')
    expect(first.lesson09!.pending!.candidates).toEqual(['u1', 'u3'])
    const cancel = choose(reload(first))
    expect(cancel.dawn!.trade).toBe(3)
    expect(price09(cancel, 'u1').paid).toBe(2)
    const paid = choose(reload(first), 'u1')
    expect(paid.dawn!.trade).toBe(0)
    expect(price09(paid, 'u0')).toMatchObject({ paid: 1, discount: 0 })
    expect(price09(paid, 'u1')).toMatchObject({ paid: 1, discount: 1 })
    const t = play(play(paid, 1), 0)
    expect([t.student.block, t.enemies[0].hp, t.festival!.saved]).toEqual([13, 891, 1])
    const one = hand(Array(5).fill('BA03'))
    one.dawn!.trade = 1
    expect(validate(one, { kind: 'TRADE092', rev: one.rev })).toBe('CONDITION')
  })
  it('SO02와 SO05는 실제 대상에게 한 번만 할인과 가산을 함께 준다', () => {
    const s = hand(['SO02', 'BA01', 'KO02', 'KO01', 'BA02'])
    const t = play(play(play(s, 0), 1), 4)
    expect([t.student.energy, t.student.block, t.enemies[0].hp]).toEqual([0, 12, 893])
    const r = hand(['SO05', 'KO02', 'BA02', 'KO01', 'BA02', 'BA01'])
    const ready = choose(choose(play(r, 0), 'u5'), 'left')
    expect(ready.hand[0]).toBe('u5')
    const v = play(ready, 5)
    expect([v.student.energy, v.enemies[0].hp]).toEqual([1, 888])
  })
  it('SO03 당선자 가산은 동일 진영의 큰 값 하나만 쓴다', () => {
    const s = hand(['SO03', 'SO03', 'BA01', 'BA02', 'BA03'])
    s.cards.u0.upgrade = 1
    const t = play(play(play(s, 0), 1), 2)
    expect([t.student.energy, t.enemies[0].hp]).toEqual([0, 881])
  })
  it('SO08은 설치 이후 같은 이름 두 번째에만 할인과 드로우를 더한다', () => {
    const s = hand(['SO08', 'BA02', 'BA02', 'BA02', 'BA01', 'KO02', 'KO01'])
    s.student.energy = 7
    const first = play(play(s, 0), 1)
    expect(price09(first, 'u2').paid).toBe(1)
    const second = play(first, 2)
    expect(second.hand).toContain('u5')
    expect(price09(second, 'u3').paid).toBe(2)
    expect(play(second, 3).hand).not.toContain('u6')
  })
  it('SO11은 무료가 아닌 회수·재생이고 SO18만 무료를 지정한다', () => {
    const s = hand(['SO11', 'BA02', 'BA03', 'KO01', 'KO02', 'BA01'])
    s.discard.push(s.draw.pop()!)
    const offer = choose(play(s, 0), 'u5')
    expect(price09(offer, 'u5').paid).toBe(1)
    expect(play(offer, 5).enemies[0].hp).toBe(886)
    const vote = hand(['SO03', 'SO18', 'BA01', 'BA02', 'BA03'])
    const pick = choose(play(play(vote, 0), 1), 'u3')
    expect(price09(pick, 'u3')).toMatchObject({ paid: 0, discount: 0, source094: 'SO18' })
    expect(play(pick, 3).student.energy).toBe(1)
  })
  it('SO12 과세 중첩은 일반 우선, 둘째 턴만 적용', () => {
    const s = hand(['SO12', 'SO12', 'BA01', 'BA02', 'BA03'])
    s.cards.u0.upgrade = 1
    const paid = play(play(s, 0), 1)
    expect(paid.student.energy).toBe(7)
    const t = end(paid)
    expect(price09(t, 'u2').paid).toBe(3)
    expect(price09(end(t), 'u2').paid).toBe(2)
  })
})

describe('유물 후보 · 해금과 현재 덱을 함께 확인', () => {
  function deck(ids: string[], floor = 60) {
    const s = start094(94, 'eligibility094', {
      ...blankProfile('test'),
      study: { ...blankStudy092(), owned: steps094.map((n) => n.id) },
    })
    s.deck = []
    s.floor = s.period = floor
    s.local = ((floor - 1) % 20) + 1
    s.stage = floor <= 20 ? 1 : floor <= 40 ? 2 : 3
    s.enrolled = ['KO', 'SO', 'PE']
    for (const id of ids) addCard(s, id, 'reward')
    return s
  }
  it('공용 신규 유물은 최저 층과 지불 가능한 실물을 검사한다', () => {
    for (const floor of [9, 10, 29, 30]) {
      const s = deck([...basics, 'KO01'], floor)
      expect(relicEligible091(s, 'R78')).toBe(floor >= 10)
      expect(relicEligible091(s, 'R80')).toBe(floor >= 30)
      expect(relicEligible091(s, 'R79')).toBe(false)
      expect(relicEligible091(deck([...basics, 'PE08'], floor), 'R79')).toBe(floor >= 10)
      expect(relicEligible091(deck([...basics, 'PE04'], floor), 'R79')).toBe(floor >= 10)
    }
  })
  it('R70은 비용 3 이상에 단일 출처의 2 할인, R16은 토스와 X를 제외한다', () => {
    const s = deck([...basics, 'PE04', 'SO02', 'SO05'])
    expect(relicEligible091(s, 'R70')).toBe(false)
    addCard(s, 'SO13', 'reward')
    expect(relicEligible091(s, 'R70')).toBe(true)
    expect(relicEligible091(s, 'R16')).toBe(true)
    expect(relicEligible091(deck([...basics, 'PE05', 'PE08']), 'R16')).toBe(false)
  })
  it('B25는 60층 두 비소멸 드로우 실물, B26과 B27은 20·40층, 정신력 선물은 상호 배타', () => {
    for (const floor of [20, 40, 60]) {
      const s = deck([...basics, 'KO01', 'KO01'], floor)
      s.enrolled = s.enrolled.slice(0, s.stage)
      const ids = createGift091(s).eligible
      expect(ids.includes('B25')).toBe(floor === 60)
      expect(ids.includes('B26')).toBe(floor !== 60)
      expect(ids.includes('B27')).toBe(floor !== 60)
      s.relics.push('B04')
      expect(createGift091(s).eligible.filter((id) => ['B25', 'B26', 'B27'].includes(id))).toEqual([])
    }
    expect(createGift091(deck([...basics, 'KO01', 'KO10'])).eligible).not.toContain('B25')
    expect(createGift091(deck([...basics, 'KO01', 'KO05'])).eligible).toContain('B25')
  })
})
