import { expect, it } from 'vitest'
import actors from '../src/ui/mintCassette/mint/actors.json'
import { hasTeacherPoses, teacherPose072 } from '../src/presentation/poses072'
import { subjects } from '../src/data06/visual06.json'
import visual from '../src/data07/visual07.json'

it('교직원과 손님 열다섯 명이 여섯 자세를 쓰고, 공의 비행이 끝난 뒤에 손을 내린다', () => {
  expect(Object.keys(actors).filter(hasTeacherPoses).sort()).toEqual([
    'ethics',
    'gradeHead',
    'history',
    'homeEc',
    'hustler',
    'math',
    'music',
    'pe',
    'principal',
    'science',
    'senior',
    'social',
    'teacher',
    'technology',
    'vice',
  ])
  for (const id of [
    'teacher',
    'gradeHead',
    'senior',
    'hustler',
    'math',
    'music',
    'homeEc',
    'pe',
    'history',
    'principal',
    'technology',
    'ethics',
    'science',
    'social',
    'vice',
  ] as const) {
    expect(Object.keys(actors[id].frames).sort()).toEqual([
      'attack',
      'follow',
      'guard',
      'hurt',
      'idle',
      'windup',
    ])
    expect(actors[id].exit).toBe('retreat')
  }
  const h = visual.motions.homeEc
  for (const [release, impact, stop, timing] of [
    [55, 105, 240, undefined],
    [90, 190, 520, undefined],
    [h.windupEndMs, h.contactMs, h.recoverMs, h],
    [55, 105, 240, h],
    [125, 195, 385, subjects.MA],
    [104, 189, 393, visual.motions.social],
    [172, 293, 541, visual.motions.gradeHead],
    [146, 235, 479, visual.motions.history],
    [154, 254, 496, visual.motions.principal],
  ] as const) {
    const pose = (ms: number, reduced = false) => teacherPose072(ms, impact, stop + 395, reduced, timing)
    expect(pose(0)).toBe('idle')
    expect(pose(release - 1)).toBe('windup')
    expect(pose(release)).toBe('attack')
    expect(pose(impact)).toBe('attack')
    expect(pose(impact + 84)).toBe('attack')
    expect(pose(impact + 85)).toBe('follow')
    expect(pose(stop)).toBe('idle')
    expect(pose(impact, true)).toBe('attack')
    expect(pose(impact - 1, true)).toBe('idle')
    expect(pose(impact + 70, true)).toBe('idle')
  }
})

it('두루마리·마이크·스패너의 발사점과 피격점을 구분한다', () => {
  for (const [id, x, y, hurtX, hurtY] of [
    ['history', 8.636, 69.51, 128, 112],
    ['principal', 107.3, 61.9, 126.6, 116.4],
    ['technology', 39, 51, 130, 109],
  ] as const) {
    expect(actors[id].emit).toEqual([x, y])
    expect(actors[id].hurt).toEqual([hurtX, hurtY])
    for (const { src, dst } of Object.values(actors[id].frames)) {
      // Rework 7 uses the 619th row of a 640px cell as the ground plane.
      const baseline = id === 'technology' ? 619 - (src[1] % 640) : src[3] - 5
      expect(dst[1] + (baseline * dst[3]) / src[3]).toBeCloseTo(227, 1)
    }
  }
})
