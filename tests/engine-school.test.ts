import { expect, test } from 'vitest'
import {
  advancedStatus,
  createRunBattle,
  applyCommand,
  runRuleset03,
  playOptions,
  cardFace,
  validate,
  replayRunBattle,
  type RunBattleConfig,
  type CombatState,
  type PlayCommand,
  type Command,
} from '../src/core'

function battle(ids: string[], relics: string[], opts: Partial<RunBattleConfig> = {}) {
  return createRunBattle({
    period: 27,
    encounter: 'BOOK',
    hp: 80,
    subject: 'PE',
    enrolled: ['SC', 'PE'],
    ruleset: runRuleset03,
    seed: 9,
    relics,
    deck: ids.map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 })),
    ...opts,
  })
}
function act(s: CombatState, c: Command) {
  const old = structuredClone(s)
  const result = applyCommand(s, c)
  expect(s).toEqual(old)
  if (!result.ok) throw new Error(c.kind + ' ' + result.error)
  return result.state
}
function play(s: CombatState, i: number, options: Partial<PlayCommand> = {}) {
  const c = playOptions(s, 'u' + i).find((cmd) =>
    Object.entries(options).every(([k, v]) => cmd[k as keyof PlayCommand] === v),
  )
  if (!c) throw new Error('선택 누락 ' + JSON.stringify(options))
  return act(s, c)
}
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev })

test('급식판과 얼음주머니는 전투당 한 번만 발동하고 자동 방어는 증폭하지 않는다', () => {
  const s = battle(['SC04', 'BA02', 'SC04', 'SC05', 'BA02'], ['R01', 'R02'])
  const t = play(play(play(s, 0), 2), 1)
  expect(t.student).toMatchObject({ block: 11, amplifiable: 8 })
  const u = end(t)
  expect(u.student).toMatchObject({ block: 3, amplifiable: 0 })
  expect(u.advanced?.usedRelics).toEqual(['R02', 'R01'])
  expect(advancedStatus(u).filter((x) => x.includes('0/1'))).toHaveLength(2)
  expect(createRunBattle(s.runConfig!).advanced?.usedRelics).toEqual([])
  const a = battle(['TE_SC', 'SC04', 'SC05', 'BA01', 'BA02'], ['R02'])
  expect(play(play(a, 0), 1, { waive: true }).advanced?.usedRelics).toEqual([])
})
test('집게와 출석 도장은 실제 소비와 단일 과목의 연속에만 반응한다', () => {
  const s = battle(['SC04', 'PE02', 'SC03', 'BA02', 'BA01'], ['R03', 'R06'])
  const history: Command[] = []
  let t = s
  for (const i of [0, 1, 2]) {
    const c = playOptions(t, 'u' + i).at(-1)!
    history.push(c)
    t = act(t, c)
  }
  expect(t.hand.length).toBe(4)
  expect(t.advanced?.usedRelics).toEqual(['R06', 'R03'])
  expect(replayRunBattle(s.runConfig!, JSON.parse(JSON.stringify(history)))).toEqual(t)
  const gap = play(play(play(s, 0), 3), 1)
  expect(gap.advanced?.usedRelics).toEqual([])
  gap.student.heat = 3
  expect(end(gap).advanced?.usedRelics).toEqual([])
})
test('공구함은 원래 위력을 유지하고 트랙화는 마무리 카드에만 적용한다', () => {
  const s = battle(['TE02', 'PE07', 'PE08', 'PE04', 'BA02'], ['R04', 'R05'])
  Object.assign(s.student, { parts: 2, momentum: 2 })
  const t = play(s, 0, { spend: 2 })
  expect(t.student.parts).toBe(1)
  expect(t.enemies[0].hp).toBe(13)
  expect(play(s, 1).student).toMatchObject({ block: 13, amplifiable: 10 })
  expect(play(s, 2).advanced?.usedRelics).toEqual([])
  expect(play(s, 3).student).toMatchObject({ block: 3, amplifiable: 0 })
})
test('학교 혜택의 턴 경계와 합산. 첫 턴 공격이 없으면 회피는 첫 양수 타격까지 유지', () => {
  const s = battle(['BA01', 'BA01', 'BA01', 'BA02', 'BA02'], ['R01'], {
    encounter: 'RUSH',
    effects: { dodge: true, energy: 1, energy2: -1, block: 8 },
  })
  expect(s.student).toMatchObject({ energy: 6, block: 8, dodge: 1, amplifiable: 0 })
  s.student.heat = 3
  const t = end(s)
  expect(t.student).toMatchObject({ energy: 3, block: 0, dodge: 1 })
  const u = end(t)
  expect(u.student).toMatchObject({ energy: 5, hp: 80, dodge: 0 })
  expect(u.advanced?.usedRelics).toEqual([])
})
test('임시 오염은 예약을 침범하지 않고 복귀하며, 지속 오염 사용은 전투 안에서만 소멸', () => {
  const ids = ['BA01', 'BA01', 'BA02', 'BA03', 'BA02', 'MED', 'CRAMP', 'BLANK', 'BURNT']
  const s = battle(ids, [], { reservedUid: 'u4', effects: { energy: -1 } })
  expect(s.hand.slice(0, 2)).toEqual(['u4', 'u5'])
  expect(s.hand.length).toBe(5)
  const t = play(s, 5)
  expect(t.student.energy).toBe(3)
  expect(t.exhaust).toContain('u5')
  const u = end(t)
  expect(u.exhaust).toContain('u6')
  expect(u.runConfig?.deck).toHaveLength(9)
  const short = battle(['BA01', 'BA02', 'CRAMP', 'BLANK', 'BURNT'], [])
  for (const uid of ['u2', 'u3']) {
    expect(cardFace(short, uid).locked).toBe('CONDITION')
    expect(validate(short, playOptions(short, uid)[0])).toBe('CONDITION')
  }
  expect(play(short, 4).exhaust).toContain('u4')
  expect(end(short).exhaust).toEqual(['u2'])
})
