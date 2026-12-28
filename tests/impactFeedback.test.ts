import { expect, it } from 'vitest'
import { createRunBattle, applyCommand, playOptions, runRuleset071 } from '../src/core'
import { attackPace } from '../src/presentation/attackPace'
import { storyboard } from '../src/presentation/timeline'
import { camera073, contacts073, pulse073 } from '../src/presentation/contact073'
import { hitFlash, impactOf, knockback } from '../src/presentation/impactFeedback'
import { atRest } from '../src/ui/mintCassette/integration/mint'

const options = { speed: 1, reduced: false, shake: true, haptics: true }
const hit = (damage: number, target = 'e1', hit = 1) => ({
  damage,
  target,
  hit,
  hpAfter: 80 - damage,
  blocked: 0,
  dodged: false,
})
function action(hits: ReturnType<typeof hit>[]) {
  return {
    action: { type: 'CARD_PLAYED', source: 'student' },
    id: 'SC12',
    start: 0,
    impact: 105,
    spacing: 90,
    firstHit: 1,
    heavy: false,
    shakeAt: -Infinity,
    lastPart: true,
    hits,
  }
}
it('실제 피해량의 경계와 네 단계의 피격 강도', () => {
  const loss = [0, 1, 6, 7, 14, 15, 24, 25, 99]
  expect(loss.map((n) => impactOf(n)?.level ?? 0)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4])
  const groups = [4, 10, 20, 25].map((n) => contacts073(action([hit(n)]), 'girl')[0])
  expect(groups.map((g) => g.targets[0].inkMs)).toEqual([30, 43, 56, 64])
  expect(groups.map((g) => g.hold)).toEqual([24, 36, 56, 64])
  expect(groups.map((g) => pulse073([g], 0, g.at, options))).toEqual([8, 13, 25, 38])
  for (const key of ['push', 'size', 'pop', 'light'] as const) {
    const values = groups.map((g) => g.targets[0].impact![key])
    expect(values.slice(1).every((v, i) => v > values[i])).toBe(true)
  }
  expect(groups.map((g) => g.amp)).toEqual([0, 1.83, 4.5, 7.5])
})
it('완전 방어·회피·피해 흡수·지속 피해는 조용하고 과잉 피해는 증폭되지 않는다', () => {
  const c = action([hit(0)])
  for (const blocked of [{ blocked: 20 }, { dodged: true }, { reduced: 5 }]) {
    const [g] = contacts073({ ...c, heavy: true, hits: [{ ...hit(0), ...blocked }] }, 'boy')
    expect(g.amp + g.vibration).toBe(0)
    expect(g.targets[0].impact).toBeUndefined()
  }
  const [status] = contacts073(
    { ...action([hit(40)]), action: { source: 'student', type: 'TRIGGERED', cause: 'burn' } },
    'girl',
  )
  expect(status.hold + status.amp + status.vibration + status.targets[0].inkMs).toBe(0)
  const [last] = contacts073({ ...action([{ ...hit(2), hpAfter: 0 }]), heavy: true }, 'boy')
  expect(last.amp).toBe(0)
  expect(last.targets[0].hitPauseMs).toBe(0)
  expect(last.targets[0].impact?.level).toBe(1)
})
it('광역은 개별 넉백을 유지하고 연타의 마지막 한 번만 화면과 기기가 반응한다', () => {
  const groups = contacts073(action([hit(20), hit(4, 'e1', 2), hit(25, 'e2', 2), hit(10, 'e3', 2)]), 'boy')
  const [first, last] = groups
  expect(first.amp + first.vibration).toBe(0)
  expect(last.targets.map((t) => t.impact?.push)).toEqual([8, 50, 19])
  expect(last.targets.map((t) => t.hitPauseMs)).toEqual([24, 64, 36])
  expect(pulse073(groups, 0, last.at, options)).toBe(38)
  expect(pulse073(groups, last.at, last.at + 1, options)).toBe(0)
  expect(pulse073(groups, 0, last.at, { ...options, haptics: false })).toBe(0)
  expect(pulse073(groups, 0, last.at, { ...options, speed: 2 })).toBe(19)
})
it('좌우 충격 방향, 짧은 화면, 모션 감소와 카메라 복원', () => {
  const [a] = contacts073(action([hit(25)]), 'boy')
  const [b] = contacts073(
    { ...action([hit(25, 'student')]), action: { type: 'ENEMY_ACTED', source: 'e1' } },
    'textbook',
  )
  expect(camera073(a, a.at, options).x).toBe(7.5)
  expect(camera073(b, b.at, options).x).toBe(-7.5)
  expect(camera073(a, a.at, { ...options, compact: true }).x).toBe(3.75)
  for (const prefs of [{ shake: false }, { reduced: true }, { speed: 0 }])
    expect(camera073(a, a.at, { ...options, ...prefs })).toEqual({ x: 0, y: 0 })
  for (let t = -1; t <= a.duration; t++) {
    const { x, y } = camera073(a, a.at + t, options)
    expect(Math.abs(x)).toBeLessThan(8)
    expect(Math.abs(y)).toBeLessThan(6)
    if (t < 0 || t === a.duration) expect([x, y]).toEqual([0, 0])
  }
})
it('피격자는 정지한 뒤 양쪽 바깥으로 밀렸다가 원래 발 위치로 돌아온다', () => {
  for (const n of [4, 7, 20, 25])
    for (const player of [true, false]) {
      const impact = impactOf(n)!
      const sample = (t: number) => {
        const f = atRest()
        knockback(f, impact, player, 'melee', t, impact.stop, 135, false, true)
        return f
      }
      expect(sample(impact.stop)).toEqual(atRest())
      expect(sample(impact.stop + (135 - impact.stop) * 0.25).x).toBeCloseTo((player ? -1 : 1) * impact.push)
      expect(sample(135)).toEqual(atRest())
      expect(hitFlash(impact, 0, true)).not.toMatch(/NaN|Infinity/)
    }
})

it('접근과 복귀를 늘려도 짧은 섬광과 연타 중간의 12ms 정지는 늘어나지 않는다', () => {
  for (const [id, first, count] of [
    ['BA01', 250, 1],
    ['SC05', 280, 1],
    ['PE04', 250, 2],
  ] as const) {
    const s = createRunBattle({
      ruleset: runRuleset071,
      subject: id === 'PE04' ? 'PE' : 'SC',
      period: 1,
      encounter: 'BOOK',
      seed: 13,
      hp: 80,
      relics: id === 'PE04' ? ['R05'] : [],
      deck: [id, 'BA01', 'BA02', 'BA01', 'BA02'].map((card, i) => ({
        id: card,
        uid: 'u' + i,
        upgrade: 0 as const,
      })),
    })
    s.student.momentum = 2
    const options = playOptions(s, 'u0')
    const result = applyCommand(s, options.find((c) => c.mode === 'free') ?? options[0])
    if (!result.ok) throw Error(result.error)
    const film = storyboard(s, result.events, result.state)
    const pace = attackPace(film.cuts, film.duration)
    const groups = contacts073(film.cuts[0], 'girl')
    expect(groups).toHaveLength(count)
    for (const [i, group] of groups.entries()) {
      const at = first + i * 155
      const { inkMs, hitPauseMs } = group.targets[0]
      expect([hitPauseMs, inkMs]).toEqual(group.final ? (id === 'SC05' ? [24, 30] : [36, 43]) : [12, 20])
      for (const offset of [0, hitPauseMs, inkMs]) expect(pace.frameAt(at + offset)).toBe(group.at + offset)
    }
    expect(pace.duration).toBe(first + (count - 1) * 155 + 250)
    if (id === 'PE04') {
      expect(film.frames.map(([at, step]) => [at, step.enemies[0].hp, step.student.block])).toEqual([
        [0, 32, 0],
        [groups[0].at, 24, 0],
        [groups[1].at, 16, 3],
      ])
      expect(film.cues.filter((c) => c.key === 'guard.gain').map((c) => c.at)).toEqual([groups[1].at])
    }
  }
})

it('리코더의 첫 명중과 후속 광역은 지정한 적의 순서와 무관하게 두 접점을 쓴다', () => {
  for (const target of ['e1', 'e2']) {
    const s = createRunBattle({
      ruleset: runRuleset071,
      subject: 'MU',
      period: 14,
      encounter: 'BROADCAST',
      seed: 13,
      hp: 80,
      deck: ['MU01', 'BA01', 'BA02', 'BA01', 'BA02'].map((id, i) => ({
        id,
        uid: 'u' + i,
        upgrade: 0 as const,
      })),
    })
    s.dawn!.music = true
    const result = applyCommand(s, { kind: 'PLAY', uid: 'u0', rev: s.rev, target })
    if (!result.ok) throw Error(result.error)
    const film = storyboard(s, result.events, result.state)
    const groups = contacts073(film.cuts[0], 'girl')
    expect(groups.map((g) => g.targets.map((t) => t.target))).toEqual([[target], ['e1', 'e2']])
    expect(film.cues.filter((c) => c.key === 'hit.hp').map((c) => c.at)).toEqual(groups.map((g) => g.at))
    const first = film.frames.find(([t]) => t === groups[0].at)![1]
    expect(first.enemies.map((e) => e.hp)).toEqual(
      s.enemies.map((e) => e.hp - (e.instanceId === target ? 6 : 0)),
    )
    const last = film.frames.find(([t]) => t === groups[1].at)![1]
    expect(last.enemies.map((e) => e.hp)).toEqual(result.state.enemies.map((e) => e.hp))
    expect(groups[0].vibration).toBe(0)
    expect(groups[1].vibration).toBe(8)
  }
})
