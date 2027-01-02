import { haptics073 } from '../src/presentation/haptics073'
import { expect, test, vi } from 'vitest'
import { runRuleset08, applyCommand, effectiveCard } from '../src/core'
import { attackIds076 } from '../src/presentation/v076/ids076'
import { recipes } from '../src/presentation/v076/stage'
import { tempo08, impactClock08, camera08 } from '../src/presentation/tempo08'
import { tier08 } from '../src/presentation/impactFeedback'
import { storyboard } from '../src/presentation/timeline'
import { contacts073, pulse073 } from '../src/presentation/contact073'
import { cardView } from '../src/ui/catalog041'
import { prepare076, type Case076 } from './verify076-fixtures'
import copy from '../src/data08/card-copy.ko.json'

function trial(spec: Case076) {
  const { s, cmd } = prepare076({ ...spec, tempo08: true })
  if (!cmd) throw Error(spec.id)
  let before = s,
    result = applyCommand(before, cmd)
  if (!result.ok) throw Error(result.error)
  if (spec.id === 'HO20') {
    before = result.state
    const wait = before.festival!.pending!
    result = applyCommand(before, {
      kind: 'DISCARD',
      uids: wait.candidates.slice(0, wait.max),
      rev: before.rev,
    })
    if (!result.ok) throw Error(result.error)
  }
  const script = storyboard(before, result.events, result.state)
  const pace = tempo08(script.cuts, script.duration)
  const groups = script.cuts.flatMap((c) => contacts073(c, ''))
  return { ...script, groups, pace }
}
test.each(['boy', 'girl'] as const)('%s 준비·돌진·접촉·복귀에 배속을 한 번만 반영한다', (hero) => {
  const { pace, groups } = trial({ id: 'BA01', hero, fixture: 'empty' })
  expect(pace.duration).toBe(1060)
  expect(groups).toHaveLength(1)
  const at = groups[0].at
  for (const speed of [1, 2]) {
    expect(pace.frameAt(330)).toBeCloseTo(at * 0.35)
    expect(pace.frameAt(420)).toBe(at)
    expect(pace.frameAt(880)).toBeCloseTo(at + 135 * 0.7)
    for (const hz of [30, 60, 120]) {
      let hits = 0,
        frame = 0,
        hitAt = -1,
        last = -1,
        now = 0
      const clock = impactClock08()
      while (now * speed < pace.duration) {
        now = (++frame * 1000) / hz
        const raw = pace.frameAt(now * speed)
        const logical = raw < at ? raw : clock.sample(at, at + 135, raw, now, 22)
        if (last < at && logical >= at) {
          hits++
          hitAt = now
        }
        if (logical < last) throw Error('역재생')
        last = logical
      }
      expect(hits).toBe(1)
      expect(hitAt - 420 / speed).toBeGreaterThanOrEqual(0)
      expect(hitAt - 420 / speed).toBeLessThanOrEqual(1000 / hz)
      expect(now - 1060 / speed).toBeLessThanOrEqual(1000 / hz)
    }
  }
})
test('0 · 부분 방어 · 25 이상에서 실제 손실값으로 실시간 점멸과 진동을 정한다', () => {
  for (const [loss, stop, flash, pulse] of [
    [0, 0, 0, 0],
    [1, 14, 25, 0],
    [6, 14, 25, 0],
    [7, 22, 34, 9],
    [14, 22, 34, 9],
    [15, 48, 47, 22],
    [24, 48, 47, 22],
    [25, 84, 61, [45, 26, 27]],
  ] as const) {
    const {
      groups: [g],
      cues,
    } = trial({ id: 'SC12', loss })
    expect(g.realtime).toMatchObject({ stopMs: stop, flashMs: flash })
    expect(g.targets[0].response).toBe(!loss ? 'guard' : loss < 25 ? 'partial' : 'hurt')
    expect(
      cues.filter((c) => c.at === g.at && ['guard.full', 'guard.partial', 'hit.hp'].includes(c.key)),
    ).toHaveLength(1)
    for (const speed of [1, 2]) {
      const options = { haptics: true, reduced: false, speed, shake: true }
      expect(pulse073([g], 0, g.at, options)).toEqual(pulse)
      expect(pulse073([g], g.at, g.at + 1, options)).toBe(0)
      expect(pulse073([g], 0, g.at, { ...options, reduced: true })).toBe(0)
      const clock = impactClock08()
      expect(clock.sample(g.at, g.at + 200, g.at, 100, stop)).toBe(g.at)
      if (stop) expect(clock.sample(g.at, g.at + 200, g.at + 20, 100 + stop, stop)).toBe(g.at)
      expect(clock.sample(g.at, g.at + 200, g.at + 200, 500, stop)).toBe(g.at + 200)
    }
  }
  expect(trial({ id: 'SC12', fixture: 'early' }).groups[0].realtime).toEqual(tier08(1))
  expect(camera08(tier08(25), 0, 470, 1)).toMatchObject({ x: 7.15, zoom: 1.061 })
  expect(camera08(tier08(25), 265, 940, 1)).toMatchObject({ x: 0, zoom: 1 })
})
test('신판 161개 선언, 18개 전설과 42개 융합을 같은 타점으로 재생한다', () => {
  const counts = { legend: 0, fusion: 0 }
  for (const id of attackIds076) {
    const { groups, cuts, pace, duration } = trial({ id, duo: true })
    const cut = cuts.find((c) => c.id === id)!
    expect(cut.timing08, id).toBe(true)
    expect(typeof recipes[id], id).toBe('function')
    expect(pace.frameAt(pace.duration), id).toBeCloseTo(duration)
    if (id === 'HI15') expect(cut.hits).toHaveLength(0)
    if (id.includes('_')) counts.fusion++
    if (cardView({ id, ruleset: runRuleset08 }).row.rarity === '전설') counts.legend++
    let prev = 0
    for (const g of groups) {
      expect(g.at, id).toBeGreaterThan(prev)
      prev = g.at
    }
  }
  expect(attackIds076).toHaveLength(161)
  expect(counts).toMatchObject({ legend: 18, fusion: 42 })
})
test('309개 원형과 융합을 제외한 강화 243개는 엔진 비용과 고유 문장을 공유한다', () => {
  const ruleset = runRuleset08
  let upgraded = 0
  for (const [id, detail] of Object.entries(copy)) {
    const base = cardView({ id, ruleset })
    expect(base.cost).toEqual(effectiveCard(id, 0, undefined, ruleset).cost)
    expect(base.label, id).toContain(base.detail)
    expect(base.face, id).toEqual([base.detail])
    if (id !== 'SO19') expect(base.detail, id).toBe(detail)
    const plus = cardView({ id, ruleset, upgrade: 1 })
    if (id.includes('_')) {
      expect(plus.state, id).toBe('')
      continue
    }
    upgraded++
    expect(plus.state, id).toBe('강화')
    expect(plus.cost, id).toBe(effectiveCard(id, 1, undefined, ruleset).cost)
    expect(plus.detail, id).not.toMatch(/undefined|NaN/)
    if (id !== 'SO19') expect(plus.detail, id).not.toBe(base.detail)
    expect(plus.detail, id).toBe(cardView({ id, ruleset, temporaryUpgrade: true }).detail)
  }
  expect(Object.keys(copy)).toHaveLength(309)
  expect(upgraded).toBe(243)
  expect(cardView({ id: 'BA02', ruleset, upgrade: 1 }).detail).toBe('방어를 11 얻습니다.')
  expect(cardView({ id: 'MA01', ruleset, upgrade: 1 }).detail).toBe(
    '피해를 7 줍니다. 수열을 비우고 한 칸당 피해를 5 더 줍니다. 3칸 이상이면 방어를 4 얻습니다.',
  )
  expect(cardView({ id: 'SC05', ruleset, upgrade: 1 }).detail).toContain('7 더해 총 13')
})

test('광역의 가장 큰 타격 한 번만 카메라와 합성음을 사용한다', () => {
  const { s, cmd } = prepare076({ id: 'SC02', tempo08: true, duo: true })
  s.enemies[0].block = 20
  const result = applyCommand(s, cmd!)
  if (!result.ok) throw Error(result.error)
  const { cuts, cues } = storyboard(s, result.events, result.state)
  const [group] = contacts073(cuts[0], 'girl')
  expect(group.targets).toHaveLength(2)
  expect(group.targets[0].response).toBe('guard')
  expect(group.targets[1].response).toBe('hurt')
  expect(group.realtime!.minLoss).toBe(15)
  expect(
    cues
      .filter((c) => c.at === group.at && ['guard.full', 'hit.hp', 'guard.partial'].includes(c.key))
      .map((c) => c.timbre),
  ).toEqual(['heavy08'])
})
test('강타 진동은 한 요청으로 보내고 두 펄스가 끝날 때까지 소유권을 유지한다', () => {
  let now = 1000
  const vibrate = vi.fn(() => true)
  vi.stubGlobal('performance', { now: () => now })
  vi.stubGlobal('navigator', { vibrate, userActivation: { hasBeenActive: true } })
  vi.stubGlobal('document', { hasFocus: () => true, hidden: false })
  try {
    const a = haptics073(),
      b = haptics073()
    a.send([45, 26, 27])
    now += 90
    b.send(9)
    now += 9
    b.send(9)
    a.stop()
    b.stop()
    expect(vibrate.mock.calls).toEqual([[[45, 26, 27]], [9], [0]])
  } finally {
    vi.unstubAllGlobals()
  }
})
