import { describe, it, expect } from 'vitest'
import { paired } from '../src/ui/gesture'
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
