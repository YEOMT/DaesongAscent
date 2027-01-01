import { expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  runRuleset093,
  validate,
  type CombatState,
} from '../src/core'
import { row093 } from '../src/content/cards093'

function table(ids: string[], relics: string[] = [], upgrade: 0 | 1 = 0, dual = false) {
  const s = createRunBattle({
    ruleset: runRuleset093,
    seed: 31,
    hp: 76,
    openingEnergy: 6,
    subject: 'HI',
    enrolled: ['HI'],
    encounter: dual ? 'BOOK' : 'EXAM',
    period: dual ? 7 : 20,
    relics: relics.filter((id) => !id.startsWith('SP_')),
    majorRelic: relics.find((id) => id.startsWith('SP_')),
    deck: [...ids, 'BA01', 'BA02', 'BA03', 'BA01', 'BA02', 'BA03', 'BA01'].map((id, i) => ({
      id,
      uid: 'u' + i,
      upgrade: i === 0 ? upgrade : 0,
    })),
  })
  s.hand = Object.keys(s.cards).slice(0, 5)
  s.draw = Object.keys(s.cards).slice(5)
  if (dual && s.enemies.length === 1) s.enemies.push({ ...s.enemies[0], instanceId: 'other' })
  for (const e of s.enemies) e.hp = e.maxHp = 160
  return s
}
function play(s: CombatState, i = 0, target = 0) {
  const uid = 'u' + i
  const options = playOptions(s, uid)
  const command = options.find(
    (c) => (!c.target || c.target === s.enemies[target].instanceId) && !validate(s, c),
  )
  if (!command) throw Error(s.cards[uid].id + ' ' + options.map((c) => validate(s, c)).join('/'))
  const r = applyCommand(s, command)
  if (!r.ok) throw Error(r.error)
  return r.state
}
function end(s: CombatState) {
  const r = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
  if (!r.ok) throw Error(r.error)
  return r
}
it.each([
  [1, 4, 3, 3],
  [2, 5, 0, 5],
  [3, 6, 0, 10],
])('역사 시작 조합 HI0%i와 HI0%i의 시험 자연 피해', (a, b, instant, loss) => {
  const paid = play(play(table(['HI0' + a, 'HI0' + b])), 1)
  expect(paid.enemies[0].hp).toBe(160 - instant)
  expect(paid.exam09!.facts.poisonTurns).toBeUndefined()
  const first = end(paid)
  expect(first.state.enemies[0].hp).toBe(160 - instant - loss)
  expect(first.state.exam09!.facts.poisonTurns).toBe(1)
  expect(end(first.state).state.exam09!.facts.poisonTurns).toBe(2)
  expect(end(JSON.parse(JSON.stringify(paid)))).toEqual(first)
})
it('역사 20장 양 단계가 실제 전투에서 동일한 명령으로 재현되고 물리 카드는 한 번만 소모된다', () => {
  const ids = Object.keys(row093).filter((x) => x.startsWith('HI'))
  expect(ids).toHaveLength(20)
  for (const id of ids)
    for (const up of [0, 1] as const) {
      const s = table([id], [], up, true)
      for (const e of s.enemies) e.poison = 6
      const after = play(s)
      expect(play(s)).toEqual(after)
      expect(after.played).toEqual(['u0'])
      expect(after.hand).not.toContain('u0')
      expect(s.enemies[0].poison).toBe(6)
      expect(JSON.parse(JSON.stringify(after))).toEqual(after)
    }
})
it('쇠퇴 0, 단일 대상, 이미 있는 예약을 거절한다', () => {
  for (const id of ['HI04', 'HI05', 'HI06', 'HI08', 'HI12', 'HI13', 'HI14', 'HI17', 'HI19', 'HI20']) {
    const s = table([id])
    expect(
      playOptions(s, 'u0').filter((c) => !validate(s, c)),
      id,
    ).toEqual([])
  }
  const reserved = play(play(table(['HI03', 'HI06', 'HI06', 'HI07'])), 1)
  expect(playOptions(reserved, 'u2').filter((c) => !validate(reserved, c))).toEqual([])
  expect(end(play(reserved, 3)).state.enemies[0].hp).toBe(146)
})
it('자연 증가를 합산하고 감소를 막아도 HI19의 절반 처리는 보존한다', () => {
  const s = table(['HI09', 'HI09', 'HI08', 'HI19'])
  s.enemies[0].poison = 5
  const after = play(play(play(play(s), 1), 2), 3)
  expect(after.enemies[0].poison).toBe(2)
  const first = end(after).state
  expect(first.enemies[0].poison).toBe(6)
  const second = end(first).state
  expect(second.enemies[0].poison).toBe(10)
})
it('재발동 유물은 실제 추가 피해에만 반응하며 반복 수치와 다음 자연 피해를 구분한다', () => {
  const s = table(['HI19'], ['SP_HI', 'R39', 'R67'])
  s.enemies[0].poison = 8
  s.enemies[0].block = 50
  const after = play(s)
  expect(after.enemies[0].hp).toBe(144)
  expect(after.enemies[0].block).toBe(50)
  expect(after.enemies[0].poison).toBe(6)
  expect(after.hand).toHaveLength(5)
  expect(end(after).state.enemies[0].hp).toBe(133)
})
it('청동 화살촉은 왼쪽 한 명, R38은 임계치 도달 시 한 번, HI13 동률은 왼쪽 원본이다', () => {
  const s = table(['HI15', 'HI13'], ['R37', 'R38'], 0, true)
  s.enemies[0].poison = 6
  s.enemies[1].poison = 7
  const first = play(s)
  expect(first.enemies.map((e) => e.poison)).toEqual([8, 8])
  const next = play(first, 1)
  expect(next.enemies.map((e) => e.poison)).toEqual([8, 16])
  expect(end(next).state.student.block).toBe(6)
})
