import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { actors076, type Actor076 } from '../src/ui/mintCassette/integration/anchors076'
import { sheet, swing, type Pose } from '../src/ui/mintCassette/integration/mint'
import { mintURL } from '../src/ui/mintCassette/integration/assets'
import { cast073 } from '../src/presentation/choreography073'

// Published PNG digests and the approximate attack points measured in the
// supplied art. The calibration is allowed to refine, not replace, the point.
const approved = {
  boy: 'a87af62f571914cf2de2f948e83e312d8a8303b87e891d365db5f8dde89efd07',
  science: '633756e1760610872e7263d1e2f78507bed63407d204eb344a5c2e7aa31b36a3',
  ethics: '2de3b2228ce88de5d074fcf2bb95bf063400dd2493f84546c1f9b58e3ccb5e34',
  social: '991f50bddfa844e4a59a4763ebcf39ceb509a6e1b50b39701d5a47bb518b1e2a',
  math: '826cdc06d5c570d0a3e84feb4f8620aa1957d8f18f8864500f936ae45320ed56',
  gradeHead: '7a423471f5f154abc9bfac0ccfb1f0b62ec2841abfa51cf08ff928d05f253744',
  senior: '198d959e49c85e6f763c60d2b2a727dbfe8ce7a40ee57a83022aabeb0ad7c61c',
  hustler: 'a7b49c624ad7c564743212b4b501ea0bb7a8e939b4262558ef580460a60041ca',
  technology: '26f409a10273514c0168483c5443453b1399939d172c15b1495d0e1cbf1b18be',
  vice: '5f4356d66ecdc4e37fd87d7932e7f33fd3febdafb0a120cd72e9d11fb6ed053b',
  principal: 'c99b95c2cc34c089ba8cae60f1c63392d87b8571b1a0180884ee3273f15cfcf2',
} as const
const emit = {
  boy: [229.82, 108.92],
  science: [62.47, 38.44],
  ethics: [31.85, 79.07],
  social: [68.334, 61.878],
  math: [30.737, 69.611],
  gradeHead: [24.904, 63.611],
  senior: [36.691, 109.925],
  hustler: [12.147, 131.112],
  technology: [35.33, 204.01],
  vice: [111.11, 68.59],
  principal: [108.46, 61.98],
}
const reworked: Partial<Record<Actor076, string>> = {
  social: 'actors/social.png',
  math: 'actors/math.png',
  gradeHead: 'actors/studentHead.png',
  senior: 'actors/senior.png',
  hustler: 'actors/hustler.png',
}
const poses: Pose[] = ['idle', 'windup', 'attack', 'follow', 'guard', 'hurt']

it('원본 열한 장을 그대로 싣고 각 512 셀 안에서 배율과 접지를 보존한다', () => {
  expect(Object.keys(actors076).sort()).toEqual(Object.keys(approved).sort())
  for (const key of Object.keys(approved) as Actor076[]) {
    const { path, size } = sheet(key)
    expect(path).toBe(reworked[key] ?? 'actors/' + key + '076.png')
    expect(mintURL(path)).toBeTruthy()
    expect(size).toEqual([1536, 1024])
    const png = readFileSync('src/ui/mintCassette/mint/' + path)
    expect(createHash('sha256').update(png).digest('hex')).toBe(approved[key])
    expect(Object.keys(actors076[key])).toEqual(poses)
    const idle = sheet(key)
    const scale = idle.dst[2] / idle.src[2]
    for (const [i, pose] of poses.entries()) {
      const {
        src: [x, y, w, h],
        dst: [left, top, width, height],
      } = sheet(key, pose)
      const col = (i % 3) * 512,
        row = Math.floor(i / 3) * 512
      expect(x >= col && y >= row && x + w <= col + 512 && y + h <= row + 512, key + '/' + pose).toBe(true)
      expect(width / w).toBeCloseTo(scale, 4)
      expect(height / h).toBeCloseTo(scale, 4)
      if (reworked[key]) {
        expect(left + width / 2).toBeCloseTo(128, 2)
        expect(top + ((row + 496 - y) * height) / h).toBeCloseTo(227, 2)
      } else {
        expect(left + (col + 256 - x) * scale).toBeCloseTo(128, 2)
        expect(Math.abs(top + height - 5 * scale - 227)).toBeLessThan(2)
      }
    }
    const [x, y] = actors076[key].attack.emit
    expect(Math.hypot(x - emit[key][0], y - emit[key][1])).toBeLessThanOrEqual(4)
  }
})

it('남학생은 접촉 시각을 늘리지 않고 준비·회수·방어를 별개로 시전한다', () => {
  const cast = (ms: number, reduced = false) => cast073('boy', 'shot', ms, 40, 105, 216, 0, reduced).pose
  expect([0, 32, 40, 105, 182, 216].map((ms) => cast(ms))).toEqual([
    'idle',
    'windup',
    'attack',
    'attack',
    'follow',
    'idle',
  ])
  expect([32, 105, 182, 216].map((ms) => swing('boy', ms, 105, 216, 0).pose)).toEqual([
    'windup',
    'attack',
    'follow',
    'idle',
  ])
  expect([32, 105, 182, 216].map((ms) => cast(ms, true))).toEqual(['idle', 'attack', 'idle', 'idle'])
  for (const reduced of [false, true])
    expect(cast073('boy', 'guard', 105, 40, 105, 216, 0, reduced).pose).toBe('guard')
})
