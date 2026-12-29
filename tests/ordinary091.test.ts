import { describe, it, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  runRuleset091,
  playOptions,
  validate,
  type CombatState,
  type Subject07,
  type Command,
} from '../src/core'
import { pairSubjects07 } from '../src/content/catalog07'
import { price09 } from '../src/core/lesson09'
import { canRepeat091 } from '../src/core/ordinary091'

function room(ids: string[], relics: string[], subject: Subject07 = 'KO', hand = 5) {
  const majorRelic = relics.find((r) => r.startsWith('SP_'))
  const deck = ids
    .concat(Array<string>(Math.max(0, 5 - ids.length)).fill('BA02'))
    .map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 as const }))
  const s = createRunBattle({
    ruleset: runRuleset091,
    period: 20,
    encounter: 'EXAM',
    seed: 31,
    hp: 80,
    openingEnergy: 5,
    subject,
    relics: relics.filter((id) => id !== majorRelic),
    deck,
    ...(majorRelic ? { majorRelic } : {}),
  })
  s.hand = deck.slice(0, hand).map((c) => c.uid)
  s.draw = deck.slice(hand).map((c) => c.uid)
  s.student.energy = 7
  return s
}
function cmd(s: CombatState, c: Command) {
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(JSON.stringify([c, r.error, s.hand]))
  return r.state
}
function play(s: CombatState, i: number, target?: string) {
  const c = playOptions(s, 'u' + i).find((x) => (!target || x.target === target) && !validate(s, x))
  if (!c)
    throw Error(
      JSON.stringify([s.cards['u' + i], s.hand, playOptions(s, 'u' + i).map((x) => validate(s, x))]),
    )
  return cmd(s, c)
}
function pick(s: CombatState, ...uids: string[]) {
  return cmd(s, { kind: 'DISCARD', rev: s.rev, uids })
}
function end(s: CombatState) {
  return cmd(s, { kind: 'END_TURN', rev: s.rev })
}
const count = (s: CombatState, id: string) => s.gifts091!.counts[id] ?? 0
const reload = (s: CombatState): CombatState => JSON.parse(JSON.stringify(s))

describe('0.9.1 기본기와 추가 뽑기', () => {
  it('직접 고른 버림과 실제 뽑기만 센다. 회수한 기본기는 한 장만 남는다', () => {
    const s = room(
      ['KO03', 'BA01', 'BA01', 'BA02', 'BA02', 'KO01', 'KO02', 'BA03', 'BA03'],
      ['R15', 'R25', 'R26', 'R59', 'SP_KO'],
    )
    const waiting = play(s, 0)
    const a = pick(reload(waiting), 'u1')
    expect(a).toEqual(pick(waiting, 'u1'))
    expect(a.student.parts).toBe(1)
    expect(a.lesson09?.turn.extra).toBe(4)
    expect(a.lesson09?.thrown).not.toContain('u1')
    expect(a.discard).not.toContain('u1')
    expect(a.hand.filter((u) => u === 'u1')).toHaveLength(1)
    expect(price09(a, 'u1').paid).toBe(1)
    expect(price09(a, 'u2').paid).toBe(0)
    expect(play(a, 2).enemies[0].hp).toBe(145)
    for (const id of ['R15', 'R25', 'R26', 'R59', 'SP_KO']) expect(count(a, id)).toBe(1)
  })
  it('버린 더미의 기본기 소멸과 전투 자동 정리는 직접 버리기가 아니다', () => {
    const s = room(['TE11', 'BA01'], ['R15', 'R26'], 'TE')
    const b = pick(play(play(s, 1), 0), 'u1')
    expect(b.student.parts).toBe(2)
    expect(b.exhaust).toContain('u1')
    expect(count(end(b), 'R15')).toBe(0)
  })
  it('B16의 지불 직후 교환은 허용하고 추가 드로우는 차단한다', () => {
    const s = room(['BA01', 'BA02', 'BA03', 'KO04', 'KO01', 'KO02'], ['B16', 'R15', 'R26', 'R25'])
    s.student.energy = 3
    const a = cmd(s, { kind: 'RELIC_USE', rev: s.rev, id: 'B16', uids: ['u0', 'u1'] })
    expect(a.student).toMatchObject({ parts: 1, energy: 5 })
    expect(a.hand).toContain('u0')
    expect(a.discard).toContain('u1')
    expect(a.lesson09!.turn.extra).toBeUndefined()
    expect(a.draw).toEqual(['u5'])
    expect(a.played).toHaveLength(0)
  })
  it('R25의 추가 한 장은 R59와 반복법에는 들어가지만 뽑은 카드 자체의 공격을 강화하지 않는다', () => {
    const s = room(['KO01', 'KO01', 'KO04', 'BA01', 'BA02', 'BA02', 'BA02', 'BA02', 'BA02'], ['R25', 'R59'])
    const a = play(play(s, 0), 1)
    expect(a.enemies[0].hp).toBe(152)
    expect(a.lesson09!.turn.extra).toBe(3)
    const b = play(a, 2)
    expect(b.enemies[0].hp).toBe(134)
    expect(count(b, 'R25')).toBe(1)
  })
  it('R27은 오답노트 지정 실물은 건너뛰고 다음으로 비싼 카드를 보관한다', () => {
    const s = room(
      ['KO20', 'BA02', 'BA02', 'BA01', 'BA03', 'KO19', 'KO04', 'BA02', 'BA03', 'BA02', 'BA02'],
      ['B20', 'R27'],
    )
    const a = play(s, 0)
    const b = cmd(a, { kind: 'RELIC_USE', rev: a.rev, id: 'B20', uids: ['u5'] })
    const c = end(reload(b))
    expect(c.hand).toEqual(expect.arrayContaining(['u5', 'u6']))
    expect(count(c, 'R27')).toBe(1)
  })
  it('첫 기본기와 셋째 박자 음악 카드의 할인은 실물 한 장에만 적용한다', () => {
    const s = room(['BA02', 'MU08', 'MU01', 'BA01', 'BA02', 'BA02'], ['R55', 'R57'], 'MU')
    const a = play(s, 0)
    expect(price09(a, 'u2').paid).toBe(0)
    const b = play(play(a, 1), 2)
    expect(b.hand).toContain('u5')
    expect(price09(b, 'u3').paid).toBe(1)
    expect(price09(play(b, 3), 'u4').paid).toBe(2)
  })
  it('다섯 장과 0→2의 실제 결제 연속, 마지막 비용의 환급', () => {
    const s = room(['MA03', 'BA02', 'BA02', 'BA03', 'BA03', 'KO01'], ['R23', 'R74', 'R76'], 'MA')
    s.student.energy = 5
    const a = pick(play(s, 0), 'u1')
    const b = play(a, 2)
    expect(b.student.block).toBe(14)
    const c = play(play(play(b, 1), 3), 4)
    expect(c.student.energy).toBe(2)
    expect(c.hand).toContain('u5')
    expect(count(c, 'R76')).toBe(1)
  })
})
describe('실제 지불 · 교과 판정 시점', () => {
  it('같은 카드로 열을 환급받아도 열 1 지불, 전체 피해 3, 독 1과 드로우 1을 기록한다', () => {
    const s = room(['SC15', 'SC02', 'BA01', 'BA02', 'BA02', 'BA03'], ['R03', 'R11', 'R62'], 'SC')
    s.student.heat = 1
    const a = play(play(s, 0), 1)
    expect(a.student.heat).toBe(1)
    expect(a.enemies[0]).toMatchObject({ hp: 144, poison: 1 })
    expect(a.hand).toContain('u5')
    expect(a.enemies[0].timeline?.some(Boolean)).toBeFalsy()
    const b = end(a)
    expect(b.enemies[0].timeline).toEqual([0, 1])
  })
  it('상장 누적 체력은 자해만 합산하며 보건실 혈액을 제외한다', () => {
    const s = room(['SC01'], ['R12', 'R02', 'B18'], 'SC')
    s.student.energy = 1
    const a = cmd(s, { kind: 'RELIC_USE', rev: s.rev, id: 'B18', uids: ['u0'] })
    const b = play(a, 0)
    expect(b.student).toMatchObject({ hp: 64, heat: 3, block: 3 })
    expect(b.lesson09!.bank.paid091).toBe(6)
  })
  it('비상 샤워기는 실제 지불한 체력과 한 전투의 회복 한도 이내로 회복한다', () => {
    const s = room(['SC12'], ['SP_SC'], 'SC')
    s.student.heat = 3
    s.lesson09!.bank.healed = 10
    const a = play(s, 0)
    expect(a.student.hp).toBe(72)
    expect(a.lesson09?.bank.healed).toBe(12)
  })
  it('부품을 쓴 설치만 환급하고 첫 장치가 연장된 뒤 최종 종료에서만 연필깎이를 예약한다', () => {
    const s = room(['TE02', 'BA01', 'BA02', 'BA02', 'BA02'], ['R04', 'R63', 'SP_TE', 'R13'], 'TE')
    const a = play(s, 0)
    expect(a.student.parts).toBe(1)
    const b = end(end(a))
    expect(b.lesson09!.devices[0].remaining).toBe(1)
    expect(count(b, 'R63')).toBe(0)
    const c = end(b)
    expect(count(c, 'R63')).toBe(1)
    const before = c.enemies[0].hp
    expect(play(c, 1).enemies[0].hp).toBe(before - 13)
  })
  it('장치 교체로 첫 장치 전용 효과를 넘겨주지 않는다', () => {
    const s = room(['TE02', 'TE02'], ['R04', 'SP_TE'], 'TE')
    const a = end(end(play(play(s, 0), 1)))
    expect(a.lesson09!.devices).toHaveLength(0)
    expect(count(a, 'R04') + count(a, 'SP_TE')).toBe(0)
  })
  it('바로 앞의 비용만 식에 남기고 실제 지불량을 바꾸지 않는다', () => {
    const s = room(['BA03', 'BA02', 'MA02'], ['R32', 'R31', 'R61'], 'MA')
    expect(canRepeat091(s, 'u1')).toBe(false)
    const a = play(s, 0)
    expect(canRepeat091(a, 'u1')).toBe(true)
    const b = cmd(a, { kind: 'PLAY', uid: 'u1', rev: a.rev, repeat091: true })
    expect(a.student.energy - b.student.energy).toBe(2)
    expect(b.lesson09!.expression).toEqual([1, 1])
    const c = play(b, 2)
    expect(c.student.block).toBe(12)
    expect(count(c, 'R32')).toBe(1)
    const d = end(c)
    expect(d.lesson09!.expression).toEqual([1])
    expect(d.played).toEqual([])
  })
  it('수학 성공 때만 방어, 할인받은 공격 환급, 모눈종이는 다음 결제에만 적용한다', () => {
    const s = room(['KO02', 'MA02', 'BA01', 'BA02', 'BA02', 'KO01', 'BA01'], ['R31', 'R33', 'SP_MA'], 'MA')
    s.cards.u1.discount = 1
    const miss = play(s, 1)
    expect(count(miss, 'R31') + count(miss, 'R33')).toBe(0)
    const b = play(play(s, 0), 1)
    expect(b.enemies[0].hp).toBe(148)
    expect(b.student.energy).toBe(7)
    expect(b.hand).toContain('u6')
    expect(price09(b, 'u2')).toMatchObject({ base: 2, paid: 0 })
    expect(play(b, 2).lesson09!.expression).toEqual([1, 1, 2])
  })
  it('시간표나 영구 강화로 절약한 값은 영수증에 기록하지 않는다', () => {
    const s = room(['SC01', 'SC17', 'SC01'], ['R70', 'B13'], 'SC')
    const a = play(s, 0)
    expect(count(a, 'R70')).toBe(0)
    expect(a.dawn!.trade).toBe(0)
    const b = room(['SC17', 'SC01'], ['R70', 'R46'], 'SC')
    b.student.heat = 1
    const c = play(play(b, 0), 1)
    expect(c.dawn!.trade).toBe(1)
    expect(c.student.block).toBe(4)
  })
  it('칠한 밑색 한 겹을 둘째 턴으로 넘겨 실제 사용한 기본기 피해를 바꾼다', () => {
    const s = room(['AR01', ...Array<string>(7).fill('BA01')], ['R35', 'R36', 'R58', 'SP_AR'], 'AR')
    const a = play(s, 0)
    expect(price09(a, 'u1').paid).toBe(1)
    expect(count(a, 'R35')).toBe(0)
    const b = end(a)
    expect(b.lesson09?.paint).toBe('AR01')
    const c = play(b, Number(b.hand[0].slice(1)))
    expect(c.enemies[0].hp).toBe(148)
    expect(c.lesson09?.paint).toBe('AR01')
    expect(play(c, Number(c.hand[0].slice(1))).enemies[0].hp).toBe(136)
    expect(count(c, 'R35')).toBe(1)
  })
  it('마스킹 테이프가 따로 둔 색은 첫 턴 이월과 겹치지 않는다', () => {
    const s = room(['AR01', 'AR10', 'BA01'], ['R36'], 'AR')
    const a = end(pick(play(play(s, 0), 1), 'u2'))
    expect(play(a, 2).enemies[0].hp).toBe(148)
    expect(count(a, 'R36')).toBe(0)
  })
  it('기본기 유물 가산은 원본의 배율을 따르고 새 가산은 배율 뒤에 들어간다', () => {
    const s = room(['HO02', 'AR03', 'BA01'], ['R22', 'R68'], 'HO')
    s.student.hp = 30
    const a = play(play(play(s, 0), 1), 2)
    expect(a.enemies[0].hp).toBe(160 - (7 + 4) * 2 - 7)
  })
  it('표적이 둘이면 크레파스를 옆에 찍고, 한 명이면 같은 적에게 4만 더 준다', () => {
    const s = room(['AR03', 'BA01'], ['R64'], 'AR')
    const solo = play(play(s, 0), 1)
    expect(solo.enemies[0].hp).toBe(142)
    s.enemies.push({ ...s.enemies[0], instanceId: 'e2' })
    const duo = play(play(s, 0), 1, 'e1')
    expect(duo.enemies.map((e) => e.hp)).toEqual([146, 153])
  })
  it('R39는 기록 삭제 재발동에서만 뽑고, R67은 다음 자연 독의 추가분을 기록하지 않는다', () => {
    const s = room(['HI03', 'HI04', 'HI19', 'BA02', 'BA02', 'BA01'], ['R39', 'R67'], 'HI')
    s.enemies[0].poison = 4
    s.enemies[0].timeline = [0, 5]
    const a = play(s, 2)
    expect(a.hand).toHaveLength(4)
    expect(count(a, 'R39') + count(a, 'R67')).toBe(0)
    const b = play(s, 1)
    expect(b.hand).toContain('u5')
    const c = end(b)
    expect(c.enemies[0]).toMatchObject({ poison: 3, hp: 147, timeline: [0, 4] })
    expect(c.exam09?.facts.poisonTurns).toBe(1)
    expect(end(c).enemies[0].hp).toBe(144)
  })
  it('연표를 두 칸 지워도 최대 한 칸만 독으로 바꾼다', () => {
    const s = room(['HI14', 'HI19'], ['SP_HI'], 'HI')
    Object.assign(s.enemies[0], { poison: 4, timeline: [12, 5] })
    expect(play(s, 1).enemies[0].poison).toBe(1)
    expect(play(s, 0).enemies[0].poison).toBe(8)
  })
  it('도시락 두 칸은 수동 인출과 자동 반환에서 각각 한 번만 터진다', () => {
    const s = room(
      ['HO01', 'HO11', 'BA02', 'BA02', 'BA02', 'BA02', 'BA02'],
      ['R40', 'R41', 'R42', 'SP_HO'],
      'HO',
    )
    const a = play(s, 0)
    expect(a.student.block).toBe(5)
    const manual = end(play(a, 1))
    expect(manual.enemies[0].hp).toBe(153)
    expect(manual.dawn!.lunch).toBe(1)
    expect(count(manual, 'R41')).toBe(0)
    const automatic = end(a)
    expect(automatic.enemies[0].hp).toBe(153)
    expect(automatic.hand).toHaveLength(6)
    expect(automatic.dawn!.lunch).toBe(0)
    expect(end(automatic).dawn!.lunch).toBe(1)
  })
  it('방어 12를 지출한 뒤 즉시 5, 다음 턴에 나머지 7만 지급한다', () => {
    const s = room(['EN06'], ['R07', 'SP_EN'], 'EN')
    s.student.block = 12
    const a = play(s, 0)
    expect(a.student.block).toBe(5)
    expect(a.student.amplifiable).toBe(0)
    expect(end(a).student.block).toBe(7)
  })
  it('기세 3 지출시 인턴은 다음 턴 실제 한 장과 정신력 1을 더 준다', () => {
    const s = room(['PE07', 'BA02', 'BA02', 'BA02', 'BA02', 'BA02'], ['SP_PE'], 'PE')
    s.student.momentum = 3
    const a = end(play(s, 0))
    expect(a.hand).toHaveLength(6)
    expect(a.student.energy).toBe(6)
  })
})
describe('예약과 타격 순서', () => {
  it.each([1, 2, 3])('R29와 음악 인턴은 직접 낸 카드가 %i장이면 두 장인 경우에만 발동한다', (n) => {
    const s = room(['MU02', 'BA02', 'BA02', 'BA02', 'BA02'], ['R29', 'SP_MU'], 'MU')
    let a = play(s, 0)
    for (let i = 1; i < n; i++) a = play(a, i)
    const b = end(a)
    expect(b.student.block).toBe(n === 2 ? 6 : 0)
    expect(count(b, 'SP_MU')).toBe(n === 2 ? 1 : 0)
    if (n === 2) expect(b.lesson09!.beat).toBe(3)
  })
  it('수학식으로 바꾸지 않고 셋째 박자에만 연타 첫 타를 올린다', () => {
    const s = room(['MU08', 'KO04'], ['R28'], 'MU')
    expect(play(s, 1).enemies[0].hp).toBe(156)
    expect(play(play(s, 0), 1).enemies[0].hp).toBe(152)
  })
  it('독서대는 직접 얻은 남은 방어만 한 번 넘긴다', () => {
    const s = room(['BA02', 'BA02', 'BA02'], ['R56'], 'EN')
    const a = end(play(play(play(s, 0), 1), 2))
    expect(a.student).toMatchObject({ block: 6, amplifiable: 0 })
    expect(end(a).student.block).toBe(0)
  })
  it('반격은 실제 체력 손실 10의 절반을 다음 첫 공격에 한 번 붙인다', () => {
    const s = room(['EN04', 'EN11', 'BA01'], ['R60', 'R09'], 'EN')
    const a = end(play(play(s, 0), 1))
    expect(a.enemies[0].hp).toBe(142)
    expect(count(a, 'R60')).toBe(1)
    expect(play(a, 2).enemies[0].hp).toBe(130)
  })
  it('도덕과 체육의 첫 공격은 실제 비용 1에 26+24+10', () => {
    const s = room(['ET03', 'PE03'], ['R69', 'B23'], 'ET')
    s.student.hp = 40
    const a = end(play(s, 0))
    expect(price09(a, 'u1').paid).toBe(1)
    const b = play(a, 1)
    expect(b.enemies[0].hp).toBe(100)
  })
  it('목탁은 약속 위반 시 방어를 주지 않고 다음 기본기 한 장만 할인한다', () => {
    const s = room(['ET03', 'BA01', 'BA02'], ['R44'], 'ET')
    const a = end(play(play(s, 0), 1))
    expect(a.student.block).toBe(0)
    expect(price09(a, 'u2').paid).toBe(1)
    expect(price09(play(a, 2), 'u1').paid).toBe(2)
  })
  it('셔츠와 휴대폰은 같은 원본 26의 30%와 50%를 별도로 더한다', () => {
    const s = room(['PE03'], ['R66', 'B06', 'R71'], 'PE')
    s.student.hp = 40
    const a = play(s, 0)
    expect(a.enemies[0].hp).toBe(160 - (26 + 7 + 13))
    expect(end(a).student.energy).toBe(7)
  })
  it('서로 다른 단일 대상과 필통의 직접 처치를 구분한다', () => {
    const s = room(['BA01', 'BA01', 'BA03'], ['R72', 'R73'])
    s.enemies.push({ ...s.enemies[0], instanceId: 'e2' })
    const a = play(play(s, 0, 'e1'), 1, 'e2')
    expect(a.enemies.map((e) => e.hp)).toEqual([153, 146])
    a.enemies[0].hp = 4
    const b = play(a, 2, 'e1')
    expect(b.enemies[1].hp).toBe(134)
  })
})

describe('타격과 교과 전환의 경계', () => {
  it('광역 첫 타 보너스는 맨 왼쪽 대상 한 번이며 실제 체력 손실 기준으로 다트부 과녁을 검사한다', () => {
    const s = room(['SC02'], ['R22', 'R71', 'R28'], 'SC')
    s.lesson09!.beat = 3
    s.student.heat = 1
    s.enemies.push({ ...s.enemies[0], instanceId: 'e2' })
    s.enemies[0].block = 8
    const a = play(s, 0)
    expect(a.enemies.map((e) => e.hp)).toEqual([147, 147])
    expect(count(a, 'R71')).toBe(0)
    expect(count(a, 'R22')).toBe(1)
    expect(count(a, 'R28')).toBe(1)
  })
  it('멈춘 초침이 방어 뒤의 피해를 지워도 완전 방어로 기록하지 않는다', () => {
    const s = room(['BA02', 'BA02'], ['R54', 'R01', 'R21'], 'EN')
    const a = end(play(s, 0))
    expect(a.student.hp).toBe(80)
    expect(count(a, 'R01') + count(a, 'R21')).toBe(0)
    expect(count(a, 'R54')).toBe(1)
    const b = end(play(play(s, 0), 1))
    expect(b.student.block).toBe(3)
    expect(count(b, 'R01')).toBe(1)
    const c = end(s)
    expect(c.student.block).toBe(8)
    expect(count(c, 'R21')).toBe(1)
  })
  it('두 장을 낸 다음 박자가 원래 셋째면 이어폰 기회를 남긴다', () => {
    const s = room(['BA02', 'BA02'], ['R29', 'SP_MU'], 'MU')
    const a = end(play(play(s, 0), 1))
    expect(a.lesson09!.beat).toBe(3)
    expect(count(a, 'R29')).toBe(1)
    expect(count(a, 'SP_MU')).toBe(0)
  })
  it('자해로 체력 절반을 넘나들어도 찢어진 체육복은 첫 직접 공격에만 발동한다', () => {
    const s = room(['BA01', 'SC04'], ['R66'], 'SC')
    s.student.hp = 41
    expect(play(s, 1).enemies[0].hp).toBe(149)
    const chain = play(play(s, 0), 1)
    expect(chain.enemies[0].hp).toBe(144)
    expect(count(chain, 'R66')).toBe(0)
  })
  it('첫 턴 정신력 두 칸을 남기면 둘째 턴 첫 기본기만 한 번 재생한다', () => {
    const s = room(['BA01', 'BA02'], ['R75'], 'KO')
    const a = play(end(s), 0)
    expect(a.enemies[0].hp).toBe(146)
    expect(play(a, 1).student.block).toBe(8)
    expect(count(a, 'R75')).toBe(1)
  })
  it('교과→기본기→교과는 R06을 끊고 셋째 박자 재생은 직전 다른 과목에만 붙는다', () => {
    const s = room(['MU01', 'KO01', 'BA02', 'BA01', 'BA01', 'BA03', 'BA01', 'BA03'], ['R06', 'R65'], 'MU')
    s.runConfig!.period = 26
    s.runConfig!.enrolled = ['MU', 'KO']
    const a = play(play(play(s, 0), 1), 2)
    expect(a.student.block).toBe(8)
    expect(a.enemies[0].hp).toBe(152)
    expect(count(a, 'R65')).toBe(1)
    expect(count(a, 'R06')).toBe(1)
    const b = play(play(play(s, 0), 2), 1)
    expect(count(b, 'R06') + count(b, 'R65')).toBe(0)
  })
  it('과목 순서 대신 실물과 직접 지불을 쓰는 66개 융합의 비용 경계를 보존한다', () => {
    expect(Object.keys(pairSubjects07)).toHaveLength(66)
    for (const [id, enrolled] of Object.entries(pairSubjects07)) {
      const ids = [id, 'BA01', 'BA02', 'BA03', 'BA02', 'BA03']
      const s = createRunBattle({
        ruleset: runRuleset091,
        seed: 731,
        hp: 76,
        openingEnergy: 6,
        subject: enrolled.at(-1)!,
        enrolled,
        encounter: 'BOOK',
        period: 26,
        relics: ['R22', 'R23', 'R71', 'R76'],
        deck: ids.map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 })),
      })
      s.hand = Object.keys(s.cards).slice(0, 5)
      s.draw = Object.keys(s.cards).slice(5)
      Object.assign(s.student, { heat: 2, block: 10, parts: 3, momentum: 2 })
      Object.assign(s.dawn!, { trade: 2, lunch: 2, trust: 3 })
      Object.assign(s.festival!, { length: 2, end: 1, color: 'ATTACK' })
      Object.assign(s.enemies[0], { poison: 4, timeline: [5, 4] })
      s.advanced!.manuscript = { kind: 'ATTACK', value: 6 }
      const a = play(s, 0)
      expect(a.played, id).toEqual(['u0'])
      expect(a.student.energy, id).toBeGreaterThanOrEqual(0)
      expect(count(a, 'R22'), id).toBeLessThanOrEqual(1)
      expect(reload(a)).toEqual(a)
    }
  })
})
