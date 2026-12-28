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
  social: '328139e45f7307eac8b4b2576b07d4c760d9c6280f07f872ca88ba2e9465e6ec',
  technology: '26f409a10273514c0168483c5443453b1399939d172c15b1495d0e1cbf1b18be',
  vice: '5f4356d66ecdc4e37fd87d7932e7f33fd3febdafb0a120cd72e9d11fb6ed053b',
  principal: 'c99b95c2cc34c089ba8cae60f1c63392d87b8571b1a0180884ee3273f15cfcf2',
} as const
const emit = {
  boy: [229.82, 108.92],
  science: [62.47, 38.44],
  ethics: [31.85, 79.07],
  social: [51.24, 65.48],
  technology: [35.33, 204.01],
  vice: [111.11, 68.59],
  principal: [108.46, 61.98],
}
const poses: Pose[] = ['idle', 'windup', 'attack', 'follow', 'guard', 'hurt']

it('원본 일곱 장을 그대로 싣고 각 512 셀 안에서 배율과 접지를 보존한다', () => {
  expect(Object.keys(actors076).sort()).toEqual(Object.keys(approved).sort())
  for (const key of Object.keys(approved) as Actor076[]) {
    const { path, size } = sheet(key)
    expect(path).toBe('actors/' + key + '076.png')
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
      expect(left + (col + 256 - x) * scale).toBeCloseTo(128, 2)
      expect(Math.abs(top + height - 5 * scale - 227)).toBeLessThan(2)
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
