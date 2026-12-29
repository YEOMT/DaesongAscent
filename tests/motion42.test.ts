import { it, expect } from 'vitest'
import { createBattle, type CombatEvent, type Mode } from '../src/core'
import { storyboard } from '../src/presentation/timeline'
import { drawPreset, presets, type Preset } from '../src/presentation/effects'
import { EXIT } from '../src/presentation/rig'
import { recoil, sheet, type ActorID, type Pose } from '../src/ui/mintCassette/integration/mint'
import actors from '../src/ui/mintCassette/mint/actors.json'
import fx from '../src/ui/mintCassette/integration/effects.json'

it('민트 카세트 · 모든 자세는 원본 범위 안이고 8가지 퇴장의 기본 프레임을 그린다', () => {
  const ids = Object.keys(actors) as ActorID[]
  expect(ids).toHaveLength(42)
  expect(new Set(ids.map((id) => actors[id].exit)).size).toBe(8)
  let frames = 0
  for (const id of ids) {
    for (const pose of Object.keys(actors[id].frames) as Pose[]) {
      const {
        src: [x, y, w, h],
        dst,
        size,
      } = sheet(id, pose)
      expect([x, y, ...dst]).toSatisfy((arr: number[]) => arr.every((n) => n >= 0 && Number.isFinite(n)))
      expect(x + w).toBeLessThanOrEqual(size[0])
      expect(y + h).toBeLessThanOrEqual(size[1])
      expect(Math.abs(w / h - dst[2] / dst[3])).toBeLessThan(0.001)
      frames++
    }
    for (const reduced of [true, false]) {
      expect(recoil(id, 0, true, reduced, EXIT).opacity).toBe(1)
      expect(recoil(id, 45 + EXIT, true, reduced, EXIT).opacity).toBe(0)
    }
  }
  expect(frames).toBe(177)
})

it('민트 카세트 · 32개 프리셋의 도형은 모든 시점에서 유한하며 재질별로 구별된다', () => {
  const names = Object.keys(fx.presets) as Preset[]
  expect(names).toHaveLength(32)
  expect(new Set(Object.values(fx.byArtKey).flat())).toEqual(new Set(names))
  const draw = (name: Preset, p: number) => {
    const entries: unknown[] = []
    drawPreset(
      (tag, attrs) => {
        const { 'data-preset': marker, ...shape } = attrs
        expect(marker).toBe(name)
        entries.push([tag, shape])
      },
      name,
      { x: 13, y: 40 } as DOMPoint,
      { x: 203, y: 100 } as DOMPoint,
      p,
      0.87,
      'EN',
      false,
      false,
    )
    expect(entries.length).toBeGreaterThan(0)
    const output = JSON.stringify(entries)
    expect(output).not.toMatch(/NaN|Infinity|undefined|null/)
    return output
  }
  for (const p of [0, 0.47, 1, 1.24]) for (const name of names) draw(name, p)
  expect(new Set(names.map((n) => draw(n, 0.73))).size).toBe(32)
})

const before = createBattle({ encounter: 'BOOK', deck: 'EN', seed: 7 })
function play(id: string, mode?: Mode, ...tail: CombatEvent[]) {
  return storyboard(before, [
    { type: 'CARD_PLAYED', uid: before.hand[0], cardId: id, mode, source: 'student', target: 'student' },
    ...tail,
  ]).cuts[0]
}
it('구판 단열 용기, 직접 버리기, 실제 반격과 용도 선택만 해당 연출을 만든다', () => {
  const current = (cut: ReturnType<typeof play>) => presets(cut, 'girl', false)
  expect(current(play('SC08'))).toEqual(['impact'])
  expect(presets(play('SC08'), 'boy', true)).toEqual(['steam'])
  expect(current(play('EN06', 'keep'))).toEqual(['shield'])
  expect(current(play('EN06', 'convert'))).toEqual(['release'])
  expect(current(play('EN_PE', 'evade'))).toEqual(['dash'])
  expect(current(play('EN_PE', 'attack'))).toEqual(['dash', 'read'])
  expect(current(play('TE_PE'))).toEqual(['brace'])
  expect(
    current(
      play('TE11', undefined, {
        type: 'ADVANCED',
        effect: 'SCRAP',
        source: 'student',
        target: 'student',
        uid: before.hand[1],
      }),
    ),
  ).toEqual(['scrap'])
  expect(current(play('TE20'))).not.toContain('scrap')
  expect(
    current(
      storyboard(before, [
        { type: 'TRIGGERED', source: 'student', target: 'e1', cause: 'counter', cardId: 'TE_PE' },
      ]).cuts[0],
    ),
  ).toEqual(['land'])
  const cancelled = storyboard(before, [
    { type: 'ENEMY_ACTED', source: 'e1', target: 'student', cancelled: true, move: 'read' },
  ])
  expect(cancelled.duration).toBeGreaterThan(0)
  expect(cancelled.cues).toEqual([])
})
