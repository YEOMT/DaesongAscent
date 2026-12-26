import { expect, it } from 'vitest'
import { createBattle, labConfig, replay, type Command } from '../src/core'
import { choose, simulate, simulateBattle } from '../scripts/simulate'

it('실피해 합계를 우선하며 동률일 때만 적의 공격으로 잃을 체력을 비교한다', () => {
  const wall = createBattle(labConfig('WALL'))
  const [scooter, speaker] = wall.enemies
  const pen = wall.hand[3]
  speaker.hp = 8
  expect(choose(wall)).toMatchObject({ kind: 'PLAY', uid: pen, target: scooter.instanceId })
  speaker.hp = 9
  expect(choose(wall)).toMatchObject({ kind: 'PLAY', uid: pen, target: speaker.instanceId })
})

it('동률이면 손패 왼쪽, 적 슬롯, 적은 소비 순이며 합법 수가 없을 때만 종료한다', () => {
  const wall = createBattle(labConfig('WALL'))
  const pens = Object.keys(wall.cards)
    .filter((uid) => wall.cards[uid].id === 'BA01')
    .reverse()
  wall.hand = pens
  wall.draw = Object.keys(wall.cards).filter((uid) => !pens.includes(uid))
  expect(choose(wall)).toEqual({ kind: 'PLAY', rev: 0, uid: pens[0], target: 'e1' })
  wall.student.energy = 0
  expect(choose(wall)).toEqual({ kind: 'END_TURN', rev: 0 })

  const parts = createBattle(labConfig('PARTS'))
  expect(choose(parts)).toMatchObject({ spend: 2 })
  parts.enemies[0].hp = 15
  expect(choose(parts)).toMatchObject({ spend: 1 })
  parts.enemies[0].hp = 11
  expect(choose(parts)).toMatchObject({ spend: 0 })
})

it('시드 0의 108개 설정이 모두 끝나고, 같은 설정은 명령열과 통계를 재현한다', () => {
  const first = simulate(1)
  expect(first).toEqual(simulate(1))
  expect(first.failures).toEqual([])
  expect(first.report).toMatchObject({ battles: 108, passed: 108, errors: 0, timeouts: 0 })
  expect(Object.values(first.report.turns).reduce((a, b) => a + b)).toBe(108)
  const config = { deck: 'TE', encounter: 'BROADCAST', seed: 0 } as const
  const commands: Command[] = []
  const other: Command[] = []
  const state = simulateBattle(config, commands)
  expect(simulateBattle(config, other)).toEqual(state)
  expect(other).toEqual(commands)
  expect(replay(config, commands)).toStrictEqual(state)
})
