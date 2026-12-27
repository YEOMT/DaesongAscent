import { expect, it } from 'vitest'
import actors from '../src/ui/mintCassette/mint/actors.json'
import { hasTeacherPoses, teacherPose072 } from '../src/presentation/poses072'
import visual from '../src/data07/visual07.json'

it('세 선생님만 새 여섯 자세를 쓰고, 공의 비행이 끝난 뒤에 손을 내린다', () => {
  expect(Object.keys(actors).filter(hasTeacherPoses).sort()).toEqual(['homeEc', 'pe', 'teacher'])
  for (const id of ['teacher', 'homeEc', 'pe'] as const) {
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
