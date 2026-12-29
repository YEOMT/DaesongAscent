import { expect, test } from 'vitest'
import { render } from '../src/audio/foley'
import { style073, contacts073 } from '../src/presentation/contact073'
import { strokesD, responseD } from '../src/presentation/motionD'
import { approachD, contactD } from '../src/presentation/kineticD'
import { facultyD } from '../src/presentation/teacherD'
import { cards073, actors073 } from '../src/presentation/profiles073'
import { attackIds076 } from '../src/presentation/v076/ids076'
import { tier08 } from '../src/presentation/impactFeedback'

const teachers = [
  'korean',
  'teacher',
  'math',
  'science',
  'social',
  'art',
  'history',
  'homeEc',
  'ethics',
  'technology',
  'pe',
  'music',
]
const bosses = [...teachers, 'gradeHead', 'vice', 'principal', 'lastBell']
const fixture = (actingKind: string, damage = [25]) => ({
  id: 'grade',
  actingKind,
  start: 0,
  impact: 160,
  spacing: 80,
  firstHit: 1,
  heavy: true,
  timing08: true,
  shakeAt: 160,
  lastPart: true,
  action: { type: 'ENEMY_ACTED', source: 'e1' },
  hits: damage.map((hp, i) => ({
    target: 'student',
    hit: i + 1,
    damage: hp,
    blocked: 25 - hp,
    dodged: false,
    hpAfter: 100 - hp,
  })),
})
test('공격 161장의 주 분류와 근접 동작이 모두 지정된다', () => {
  const counts: Record<string, number> = {}
  for (const id of attackIds076) {
    const style = cards073[id]!
    counts[style] = (counts[style] ?? 0) + 1
    expect(Object.hasOwn(strokesD, id), id).toBe(style === 'melee')
    if (id === 'HI15') continue
    const mark = contactD(style, id, 0.21, 3, 0, true, false)
    expect(!!mark, id).toBe(id !== 'BA01')
    expect(mark).not.toMatch(/NaN|Infinity|undefined/)
    expect(contactD(style, id, 0.21, 0, 0, true, false)).toBe('')
  }
  expect(counts).toEqual({ melee: 28, shot: 68, arc: 19, wave: 22, area: 24 })
  expect(Object.keys(strokesD)).toHaveLength(28)
  expect(new Set(Object.values(strokesD)).size).toBe(12)
})
test('80층의 채점은 교과를 따르고 시험지는 근접을 유지한다', () => {
  for (const id of teachers) {
    const c = fixture(id)
    expect(style073(c, ''), id).toBe(actors073[id])
    expect(style073(c, id), id).toBe(actors073[id])
    expect(style073({ ...c, hits: [] }, id)).toBe('special')
    expect(contacts073({ ...c, action: { ...c.action, cancelled: true } }, id)).toEqual([])
  }
  expect(style073(fixture('paper'), '')).toBe('melee')
  expect(style073({ ...fixture('science'), timing08: false }, 'science')).toBe('melee')
})
test('보스 16종의 예고·명중 표식과 완전 방어 및 종료 시점', () => {
  const before = new Set<string>(),
    after = new Set<string>(),
    guard = new Set<string>()
  for (const id of bosses) {
    expect(facultyD(id)).toBe(true)
    const draw = (t: number, level = 4) => approachD(id, 'grade', 'shot', t, level, -380, 34, 0)
    before.add(draw(-0.48))
    after.add(draw(0.15))
    guard.add(draw(0.15, 0))
    for (const t of [-0.48, 0, 0.15, 0.64, 0.99]) {
      expect(draw(t), id).toBeTruthy()
      expect(draw(t)).not.toMatch(/NaN|Infinity|undefined/)
    }
    expect(draw(1)).toBe('')
    expect(draw(-1.1)).toBe('')
    expect(draw(0.15, 0)).not.toBe(draw(0.15))
  }
  expect([before.size, after.size, guard.size]).toEqual([16, 16, 1])
  expect(facultyD('paper')).toBe(false)
})
test('다단 중간타와 끝타의 정지·밀림·진동을 분리한다', () => {
  const taps = contacts073(fixture('music', [25, 25, 25]), 'music')
  expect(taps).toHaveLength(3)
  for (const r of taps.slice(0, -1)) {
    expect(r.realtime?.stopMs).toBeLessThanOrEqual(18)
    expect(r.realtime?.vibrationMs).toEqual([])
  }
  expect(taps[2].realtime).toEqual(tier08(25))
  expect(responseD('shot', false).slide).toBeLessThan(responseD('shot').slide)
  expect(responseD('arc').compression).toBeGreaterThan(responseD('wave').compression)
  expect(contacts073(fixture('math', [0]), 'math')[0].realtime).toEqual(tier08(0))
})
test('채점 효과음은 별도 파형이며 유한하고 무음이 아니다', () => {
  for (const rate of [44100, 48000]) {
    const stamp = render('hit.hp', rate, 'stampD')
    expect(stamp.every(Number.isFinite)).toBe(true)
    expect(stamp.some((v) => Math.abs(v) > 0.01)).toBe(true)
    expect(stamp.length).not.toBe(render('hit.hp', rate, 'pencil').length)
  }
})

test.each(['pe', 'lastBell'])('%s 투사체 출발 때 손의 예고만 걷고 표적을 유지한다', (actor) => {
  const tell = (beforeLaunch: number) =>
    approachD(
      actor,
      actor === 'pe' ? 'spike' : 'dawn',
      actor === 'pe' ? 'arc' : 'wave',
      -0.5,
      3,
      -310,
      8,
      0,
      beforeLaunch,
    )
  expect(tell(0)).toContain('-310')
  expect(tell(1)).toContain(tell(0))
  expect(tell(0)).not.toBe(tell(1))
})
