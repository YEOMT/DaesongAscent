import { attackPace } from '../src/presentation/attackPace'
import { afterEach, expect, it, vi } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  runRuleset071,
  type CombatState,
  type Command,
  type CombatEvent,
} from '../src/core'
import { storyboard } from '../src/presentation/timeline'
import { contacts073, flight073, style073, shake073, pulse073 } from '../src/presentation/contact073'
import { actors073, cards073, moves073 } from '../src/presentation/profiles073'
import { haptics073 } from '../src/presentation/haptics073'
import { render } from '../src/audio/foley'

const options = { speed: 1, shake: true, haptics: true, reduced: false }
function start(id = 'BA01', duo = false) {
  return createRunBattle({
    ruleset: runRuleset071,
    subject: id.startsWith('PE') ? 'PE' : id.startsWith('SC') ? 'SC' : 'TE',
    period: duo ? 7 : 1,
    encounter: duo ? 'GRADING' : 'BOOK',
    seed: 13,
    hp: 80,
    relics: ['R54'],
    deck: [id, 'BA01', 'BA02', 'BA01', 'BA02'].map((card, i) => ({
      id: card,
      uid: 'u' + i,
      upgrade: 0 as const,
    })),
  })
}
function run(s: CombatState, cmd: Command) {
  const result = applyCommand(s, cmd)
  if (!result.ok) throw Error(result.error)
  const before = structuredClone({ s, result })
  const film = storyboard(s, result.events, result.state)
  expect({ s, result }).toEqual(before)
  return film
}
function play(id: string, duo = false) {
  const s = start(id, duo)
  s.student.parts = 2
  s.student.momentum = 2
  const choices = playOptions(s, 'u0')
  const option = choices.find((c) => c.spend === 2 || c.mode === 'free') ?? choices[0]
  const film = run(s, option)
  const cut = film.cuts[0],
    snapshot = structuredClone(cut)
  const groups = contacts073(cut, 'girl')
  expect(cut).toEqual(snapshot)
  expect(contacts073(cut, 'boy')).toEqual(groups)
  return { film, cut, groups }
}
it('0.7.3 · 실제 카드 접촉은 두 학생에게 같은 시각이고 원인은 판정과 분리된다', () => {
  expect([cards073, actors073, moves073].map((x) => Object.keys(x).length)).toEqual([309, 38, 69])
  for (const [id, kind, pause] of [
    ['BA01', 'melee', 36],
    ['SC05', 'shot', 24],
    ['TE02', 'arc', 56],
    ['TE15', 'melee', 56],
  ] as const) {
    const { cut, groups, film } = play(id)
    const [g] = groups
    expect(g.style).toBe(kind)
    expect(g.hold).toBe(pause)
    expect(g.at).toBe(cut.start + cut.impact)
    const sounds = film.cues.filter((c) => c.key === 'hit.hp')
    expect(sounds.map((c) => c.at)).toEqual([g.at])
    if (id === 'TE02' || id === 'TE15') expect(cut.spentParts).toBe(2)
    if (id === 'TE02') expect(cut.hits[0].damage).toBe(19)
    if (id === 'TE15') {
      expect(cut.hits[0].damage).toBe(21)
      expect(sounds[0].timbre).toBe('heavy')
      expect(g.amp).toBe(4.5)
    }
    if (id === 'SC05') {
      expect(cut.hits[0].damage).toBe(6)
      expect(sounds[0].timbre).toBe('spark')
      expect(g.amp).toBe(0)
    }
  }
  const guard = play('BA02')
  expect(style073(guard.cut, 'boy')).toBe('guard')
  expect(guard.groups).toEqual([])
  expect(guard.film.cues.map((c) => [c.key, c.at])).toEqual([['guard.gain', guard.cut.guardAt]])
  const from = { x: 10, y: 90 },
    to = { x: 540, y: 90 }
  expect(flight073(from, to, 0.5, true).y).toBe(10)
  expect(flight073(from, to, 0.5, false).y).toBe(90)
  expect(flight073(from, to, 1, true)).toEqual(to)
})
it('0.7.3 · 연타와 광역은 여러 피격 대상에 카메라·진동·충격음을 중복하지 않는다', () => {
  const { cut, groups } = play('PE04')
  expect(cut.hits.map((h) => h.damage)).toEqual([8, 8])
  expect(groups.map((g) => g.hold)).toEqual([12, 36])
  expect(groups.map((g) => g.amp)).toEqual([0, 2.6])
  const g = groups[1]
  expect(shake073(g, g.at, { ...options, compact: true })).toBe(1.3)
  expect(shake073(g, g.at + 78, options)).toBe(0)
  expect(pulse073(groups, 0, g.at, options)).toBe(13)
  expect(pulse073(groups, 0, g.at, { ...options, speed: 2 })).toBe(7)
  expect(pulse073(groups, 0, g.at + 51, options)).toBe(0)
  expect(pulse073(groups, g.at, g.at + 1, options)).toBe(0)
  for (const prefs of [
    { ...options, speed: 0 },
    { ...options, reduced: true },
  ]) {
    expect(shake073(g, g.at, prefs)).toBe(0)
    expect(pulse073(groups, 0, g.at, prefs)).toBe(0)
  }
  const area = play('SC02', true)
  expect(area.groups[0].targets).toHaveLength(2)
  expect(area.film.cues.filter((c) => c.key === 'hit.hp').map((c) => c.scale)).toEqual([0.62])
})
it('0.7.3 · 전부 막기, 초침 흡수, 실피해와 중간 반격은 같은 시각에 각자 한 번만 처리한다', () => {
  const s = start()
  s.student.block = 8
  const actor = s.enemies[0]
  actor.id = 'music'
  actor.intent = 'ensemble'
  s.runConfig!.period = 60
  const result = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
  if (!result.ok) throw Error(result.error)
  const film = storyboard(s, result.events, result.state)
  const rows = contacts073(film.cuts[0], 'music')
  expect(rows.map((g) => g.targets[0].response)).toEqual(['guard', 'absorbed', 'hurt'])
  expect(rows.map((g) => g.targets[0].hitPauseMs)).toEqual([0, 0, 56])
  expect(film.cues.filter((c) => !c.key.startsWith('launch.')).map((c) => c.key)).toEqual([
    'guard.full',
    'clip.close',
    'hit.hp',
  ])
  expect(rows[1].amp + rows[1].vibration).toBe(0)
  const interrupted = structuredClone(result.events) as CombatEvent[]
  const i = interrupted.findIndex((e) => e.type === 'DAMAGE' && e.hit === 1)
  interrupted.splice(i + 1, 0, { type: 'TRIGGERED', cause: 'counter', source: 'student', target: 'e1' })
  const [first, , last] = storyboard(s, interrupted).cuts
  expect(first.lastPart).toBe(false)
  expect(last.lastPart).toBe(true)
  expect(contacts073(first, 'music')[0].vibration).toBe(0)
})
it('0.7.3 · 타격과 발사 재질은 유한한 단일 파형이다', () => {
  for (const tone of ['spark', 'heavy', 'shoot', 'swing'] as const) {
    const data = render(tone === 'spark' || tone === 'heavy' ? 'hit.hp' : 'launch.SC', 48000, tone)
    const peak = Math.max(...data.map(Math.abs))
    expect(peak).toBeGreaterThan(0.08)
    expect(peak).toBeLessThan(1)
  }
})
afterEach(() => {
  vi.unstubAllGlobals()
})
it('0.7.3 · 진동은 활성 입력과 포커스가 필요하며 이전 장면은 다음 진동을 끄지 않는다', () => {
  const vibrate = vi.fn(() => true)
  let live = false,
    now = 0
  vi.stubGlobal('performance', { now: () => now })
  vi.stubGlobal('document', { hasFocus: () => live, hidden: false })
  vi.stubGlobal('navigator', { vibrate, userActivation: { hasBeenActive: true } })
  const a = haptics073(),
    b = haptics073()
  a.send(12)
  live = true
  a.send(13)
  now = 10
  b.send(13)
  now = 83
  b.send(24)
  a.stop()
  b.stop()
  b.stop()
  expect(vibrate.mock.calls).toEqual([[13], [24], [0]])
  vi.stubGlobal('navigator', {})
  expect(() => a.send(24)).not.toThrow()
})

it('공격 속도를 바꾸어도 첫 명중과 연타, 광역, 방어의 원래 시계가 유지된다', () => {
  for (const [id, first] of [
    ['BA01', 250],
    ['SC05', 280],
    ['PE04', 250],
    ['SC02', 300],
    ['TE02', 320],
  ] as const) {
    const { film, cut, groups } = play(id, id === 'SC02')
    const before = structuredClone(film)
    const pace = attackPace(film.cuts, film.duration)
    expect(pace.frameAt(0)).toBe(0)
    expect(pace.frameAt(first - 1)).toBeLessThan(groups[0].at)
    expect(pace.frameAt(first)).toBe(groups[0].at)
    if (id === 'PE04') expect(pace.frameAt(first + 155)).toBe(groups[1].at)
    if (id === 'BA01') expect(pace.duration).toBe(500)
    expect(pace.frameAt(pace.duration)).toBe(film.duration)
    expect(pace.frameAt(pace.duration + 80)).toBe(film.duration)
    for (let t = 1; t < pace.duration; t += 7) expect(pace.frameAt(t)).toBeGreaterThan(pace.frameAt(t - 1))
    expect(cut.start).toBe(0)
    expect(film).toEqual(before)
  }
  const { film } = play('BA02')
  expect(attackPace(film.cuts, film.duration).duration).toBe(film.duration)
})
