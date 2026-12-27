import { expect, it } from 'vitest'
import { createRunBattle, runRuleset07, applyCommand, type Command, type CombatState } from '../src/core'
import visual from '../src/data07/visual07.json'
import { attack07, hit07 } from '../src/presentation/dawn'
import { storyboard } from '../src/presentation/timeline'

function prepare(encounter: 'BELL_100' | 'DAWN_HALL' | 'ADMIN_99') {
  return createRunBattle({
    ruleset: runRuleset07,
    encounter,
    period: encounter === 'BELL_100' ? 100 : encounter === 'ADMIN_99' ? 99 : 93,
    subject: 'AR',
    major: 'AR',
    bellSubjects: ['MA', 'AR'],
    link: false,
    enrolled: ['MA', 'HO', 'ET', 'HI', 'AR'],
    seed: 11,
    hp: 80,
    deck: ['BA01', 'BA02', 'HO20', 'HO19', 'HI01'].map((id, i) => ({
      id,
      uid: 'u' + i,
      upgrade: 0 as const,
    })),
  })
}
function play(s: CombatState, c: Command) {
  const step = applyCommand(s, c)
  if (!step.ok) throw Error(step.error)
  const snapshot = structuredClone(step)
  const film = storyboard(s, step.events, step.state)
  expect(step).toEqual(snapshot)
  return { film, s: step.state }
}
it('새벽 배우 11명의 접촉, 복귀와 모션 감소 시 고정점', () => {
  for (const [id, m] of Object.entries(visual.motions)) {
    const at = (ms: number, reduced = false) => attack07(id, m, ms, m.contactMs, 0, reduced)
    expect(at(m.windupEndMs - 1).pose).toBe('idle')
    expect(at(m.windupEndMs).pose).toBe('attack')
    expect(at(m.contactMs)).toMatchObject({ pose: 'attack', sy: 0.96 })
    expect(at(m.recoverMs)).toMatchObject({ pose: 'idle', x: 0, y: 0 })
    expect(hit07(id, m, 45, false, false)).toMatchObject({ pose: 'hurt', x: 4, sy: 0.96 })
    for (const reduced of [true, false]) expect(hit07(id, m, 45 + m.exitMs, true, reduced).opacity).toBe(0)
    for (const frame of [at(m.contactMs, true), hit07(id, m, 120, true, true)])
      expect(frame).toMatchObject({ x: 0, y: 0, rotate: 0, sx: 1, sy: 1 })
  }
  const bell = visual.motions.lastBell
  expect(hit07('lastBell', bell, 495, true, false).y).toBeLessThan(-100)
  expect(hit07('lastBell', bell, 945, true, false)).toMatchObject({ opacity: 0, y: -255 })
})
it('세 번째 공명의 접촉은 한 번, 마지막 종 퇴장은 접촉 뒤 45 + 900ms', () => {
  const s = prepare('BELL_100')
  s.turn = 3
  Object.assign(s.dawn!, { slots: 2, loss: 28 })
  delete s.dawn!.question
  s.enemies[0].hp = 52
  const { film, s: after } = play(s, { kind: 'PLAY', uid: 'u0', target: 'e1', rev: s.rev })
  expect(after.phase).toBe('WON')
  expect(film.cuts.map((c) => c.id)).toEqual(['BA01', 'resonance'])
  const end = film.cuts[1]
  expect(end.hits.map((h) => h.damage)).toEqual([45])
  expect(end.end - end.start - end.impact).toBe(945)
  expect(film.cues.filter((c) => c.key === 'launch.speaker')).toHaveLength(1)
})
it('볶음밥은 버릴 카드 선택 뒤에만 전체 피해와 연출이 한 번 생긴다', () => {
  const s = prepare('DAWN_HALL')
  const { film, s: next } = play(s, { kind: 'PLAY', uid: 'u2', rev: s.rev })
  expect(film.cuts).toHaveLength(0)
  const served = play(next, { kind: 'DISCARD', uids: ['u0', 'u1'], rev: next.rev })
  expect(served.film.cuts.map((c) => c.id)).toEqual(['HO20'])
  expect(served.film.cuts[0].hits.map((h) => h.damage)).toEqual([16, 16])
  expect(served.film.frames.at(-1)?.[1].played).toEqual(['u2'])
  expect(served.s.student.energy).toBe(next.student.energy)
})
it('교장 방송 준비 중 체력 손실이 12를 넘은 접점에만 취소선이 생긴다', () => {
  const s = prepare('ADMIN_99')
  for (const loss of [4, 5]) {
    s.dawn!.loss = loss
    const { film } = play(s, { kind: 'PLAY', uid: 'u0', target: 'e2', rev: s.rev })
    expect(film.reactions.filter((r) => r.kind === 'cancel07')).toHaveLength(loss === 5 ? 1 : 0)
  }
})
