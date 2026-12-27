import { describe, it, expect } from 'vitest'
import { createRunBattle, runRuleset071, validate } from '../src/core'
import { handMotion, idle, paired, resolveGesture, toggleDiscard } from '../src/ui/gesture'
import { liftGeometry, tilt074 } from '../src/ui/v074/input074'
describe('I04 같은 실물의 두 up', () => {
  for (const [type, time, distance] of [
    ['touch', 320, 24],
    ['pen', 320, 24],
    ['mouse', 300, 12],
  ] as const) {
    it(type + ' 임계 시간과 거리, 새 실물·다른 rev를 구별한다', () => {
      const a = { type, at: 5, uid: 'x', x: 15, y: 15, rev: 3 }
      const b = { ...a, at: a.at + time, x: 15 + distance }
      expect(paired(a, b)).toBe(true)
      for (const delta of [
        { at: b.at + 0.1 },
        { y: 16 },
        { uid: 'y' },
        { rev: 4 },
        { type: type === 'mouse' ? 'touch' : 'mouse' },
      ])
        expect(paired(a, { ...b, ...delta })).toBe(false)
    })
  }
})

describe('0.7.4 손패 입력', () => {
  it('10px부터 한 번만 방향을 택하며 넘치는 터치만 가로로 이동한다', () => {
    expect(handMotion('touch', -9, 0, 150)).toBe('tap')
    expect(handMotion('touch', 6, 7.99, 150)).toBe('tap')
    expect(handMotion('touch', -8, 6, 2)).toBe('scroll')
    expect(handMotion('touch', 8, 6, 1)).toBe('play')
    expect(handMotion('touch', 8, -8, 150)).toBe('play')
    expect(handMotion('touch', 0, -10, 150)).toBe('play')
    for (const type of ['mouse', 'pen']) expect(handMotion(type, 10, 0, 150)).toBe('play')
  })

  it('여러 적·버림 후보·지불 선택을 임의 확정하지 않고 실제 UID 또는 선지정을 사용한다', () => {
    const s = createRunBattle({
      ruleset: runRuleset071,
      period: 4,
      encounter: 'GRADING',
      seed: 5,
      hp: 80,
      subject: 'TE',
      enrolled: ['SC', 'TE'],
      deck: ['BA01', 'TE11', 'TE14', 'TE14', 'SC05'].map((id, i) => ({
        id,
        uid: 'u' + i,
        upgrade: 0 as const,
      })),
    })
    const before = structuredClone(s)
    const attack = { uid: 'u0' }
    expect(s.enemies.length).toBeGreaterThan(1)
    expect(resolveGesture(s, attack, 'auto')).toEqual({ aim: attack })
    expect(resolveGesture(s, attack, 'floor', 'e2').command).toMatchObject({ target: 'e2' })
    expect(resolveGesture(s, attack, 'e1', 'e2').command).toMatchObject({ target: 'e1' })
    const recycle = { uid: 'u1' }
    expect(resolveGesture(s, recycle, 'auto')).toEqual({ aim: recycle })
    expect(resolveGesture(s, recycle, '')).toEqual({ aim: idle })
    const { command } = resolveGesture(s, recycle, 'u3')
    expect(command).toEqual({ kind: 'PLAY', uid: 'u1', targetUid: 'u3', rev: s.rev })
    expect(validate(s, command!)).toBeFalsy()
    expect(resolveGesture(s, { uid: 'u4' }, 'e1')).toEqual({ aim: { uid: 'u4', confirmed: 'e1' } })
    expect(s).toEqual(before)
  })

  it('여러 장 고르기는 상한에 닿아도 같은 실물만 되돌릴 수 있다', () => {
    const pair = toggleDiscard(['a'], 'b', 2)
    expect(toggleDiscard(pair, 'c', 2)).toEqual(['a', 'b'])
    expect(toggleDiscard(pair, 'a', 2)).toEqual(['b'])
    expect(pair).toEqual(['a', 'b'])
  })

  it('기울기와 들림을 제한하고 여백이 없는 칸은 확대하지 않는다', () => {
    expect([-90, -36, 0, 36, 90].map(tilt074)).toEqual([-4, -2, 0, 2, 4])
    const card = { left: 5, right: 145, top: 10, bottom: 206 }
    const lane = { left: 0, right: 760, top: 0, bottom: 216 }
    expect(liftGeometry(card, lane)).toEqual({ zoom: 1.025, rise: 5 })
    expect(liftGeometry({ ...card, left: 0 }, lane)).toEqual({ zoom: 1, rise: 5 })
    expect(liftGeometry({ ...card, top: 0 }, lane)).toEqual({ zoom: 1, rise: 0 })
  })
})
