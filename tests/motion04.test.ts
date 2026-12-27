import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { it, expect } from 'vitest'
import cards from '../docs/brief/v0.4/data/cards.json'
import relics from '../docs/brief/v0.4/data/relics.json'
import {
  createRunBattle,
  applyCommand,
  runRuleset04,
  type CombatState,
  type Command,
  type Subject,
} from '../src/core'
import { storyboard } from '../src/presentation/timeline'
import { CardArt } from '../src/ui/CardArt'
import { RelicArt } from '../src/ui/SchoolArt'
import { Glyph } from '../src/ui/Glyph'

it('새 수업 그림은 각자 전용 윤곽이 있고 유물 발동과 카드 강화가 구별된다', () => {
  const drawings = new Set<string>()
  for (const { id } of cards.filter((c) => !c.legacy)) {
    const base = renderToStaticMarkup(createElement(CardArt, { id }))
    const plus = renderToStaticMarkup(createElement(CardArt, { id, upgrade: 1 }))
    expect(base).toContain('data-card-art="' + id + '"')
    expect(plus).toContain('data-level="1"')
    expect(plus).not.toContain('data-glint')
    expect(plus.replace('data-level="1"', 'data-level="0"')).toEqual(base)
    expect(base).not.toMatch(/<text|NaN|undefined/)
    drawings.add(base.match(/src="([^"]+)"/)![1])
  }
  expect(drawings.size).toBe(48)
  for (const { id } of relics.slice(6)) {
    const base = renderToStaticMarkup(createElement(RelicArt, { id }))
    expect(base).toContain('data-relic-art="' + id + '"')
    expect(renderToStaticMarkup(createElement(RelicArt, { id, used: true }))).toContain('data-used="true"')
    drawings.add(base.match(/src="([^"]+)"/)![1])
  }
  expect(drawings.size).toBe(66)
  for (const icon of ['attack', 'block', 'skill', 'choice', 'burn', 'heat', 'machine']) {
    expect(renderToStaticMarkup(createElement(Glyph, { icon }))).toContain('<path d=')
  }
})

function setup(subject: Subject, ids: string[], duo = false) {
  return createRunBattle({
    subject,
    period: duo ? 7 : 1,
    seed: 9,
    hp: 80,
    ruleset: runRuleset04,
    encounter: duo ? 'GRADING' : 'BOOK',
    deck: [...ids, 'BA01', 'BA02', 'BA02'].map((id, i) => ({ id, uid: 'c' + i, upgrade: 0 as const })),
  })
}
function play(s: CombatState, cmd: Command) {
  const result = applyCommand(s, cmd)
  if (!result.ok) throw Error(result.error)
  return { state: result.state, film: storyboard(s, result.events) }
}
it('화상은 직접 공격과 분리되어 발밑에서 한 번 발동하며 처치하면 적의 발사음이 없다', () => {
  const s = setup('SC', ['SC11', 'SC14'])
  s.enemies[0].hp = 18
  let state = play(s, { kind: 'PLAY', rev: s.rev, uid: 'c0', target: 'e1' }).state
  state = play(state, { kind: 'PLAY', rev: state.rev, uid: 'c1', target: 'e1' }).state
  const { film } = play(state, { kind: 'END_TURN', rev: state.rev })
  expect(film.cuts.map((c) => c.id)).toEqual(['burn'])
  expect(film.cues.filter((c) => c.key === 'status.burn')).toHaveLength(1)
  expect(film.cues.map((c) => c.key)).not.toContain('launch.book')
  expect(film.frames.at(-1)?.[1].enemies[0].hp).toBe(0)
})
it('직접 버린 캔이 두 적에게 각각 맞고 7 방어는 학생에게 한 번만 생긴다', () => {
  const s = setup('TE', ['TE11', 'TE14'], true)
  const { film } = play(s, { kind: 'PLAY', rev: s.rev, uid: 'c0', targetUid: 'c1' })
  expect(
    film.cuts.filter((c) => c.id === 'scrap').flatMap((c) => c.hits.map((h) => [h.target, h.damage])),
  ).toEqual([
    ['e1', 5],
    ['e2', 5],
  ])
  expect(film.cues.filter((c) => c.key === 'guard.gain')).toHaveLength(1)
  expect(film.frames.at(-1)?.[1].student.block).toBe(7)
})
it('무음 방송의 실제 회피 반격에는 방패 획득음이 없다', () => {
  const start = setup('EN', ['EN20', 'EN10'])
  const { state } = play(start, { kind: 'PLAY', uid: 'c0', rev: start.rev })
  const { film } = play(state, { kind: 'END_TURN', rev: state.rev })
  expect(film.cues.map((c) => c.key)).toContain('evade')
  expect(film.cues.filter((c) => c.key === 'launch.counter')).toHaveLength(1)
  expect(film.cues.map((c) => c.key)).not.toContain('guard.gain')
  expect(film.cuts.find((c) => c.id === 'counter')?.hits[0].damage).toBe(6)
})
