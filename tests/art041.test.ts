import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { it, expect } from 'vitest'
import { createRunBattle, applyCommand, runRuleset04 } from '../src/core'
import { storyboard } from '../src/presentation/timeline'
import { CardPicture, RelicPicture, frameUrl } from '../src/ui/Art041'
import cards from '../src/ui/v041/data/cards.ui.json'
import relics from '../src/ui/v041/data/relics.ui.json'
import frames from '../src/ui/v041/data/rarity.json'

it('새 판의 그림 54장과 유물 24종, 35장 기존 삽화 및 외곽 5종을 이름이 아닌 ID로 연결한다', () => {
  let png = 0,
    svg = 0
  for (const { id, art } of Object.values(cards)) {
    const output = renderToStaticMarkup(createElement(CardPicture, { id }))
    expect(output).not.toContain('data-glint')
    if (art) {
      expect(output).toContain('data-card-art="' + id + '"')
      png++
    } else {
      expect(output).toContain('<svg')
      svg++
    }
  }
  expect({ png, svg }).toEqual({ png: 54, svg: 35 })
  expect(Object.keys(relics)).toHaveLength(24)
  for (const id of Object.keys(relics)) {
    const ready = renderToStaticMarkup(createElement(RelicPicture, { id }))
    const used = renderToStaticMarkup(createElement(RelicPicture, { id, used: true }))
    expect(ready).toContain('data-relic-art="' + id + '"')
    expect(used).toContain('data-used="true"')
  }
  expect(new Set(Object.keys(frames).map(frameUrl)).size).toBe(5)
})

it('필통은 첫 타에만 한 번 반응하고 마주한 적에게 반짝임을 보낸다', () => {
  const s = createRunBattle({
    subject: 'TE',
    period: 1,
    hp: 80,
    seed: 3,
    ruleset: runRuleset04,
    encounter: 'BOOK',
    relics: ['R22'],
    deck: ['BA01', 'BA01', 'BA02', 'BA02', 'BA03'].map((id, index) => ({
      uid: 'c' + index,
      id,
      upgrade: 0 as const,
    })),
  })
  expect(storyboard(s, []).activations).toEqual([])
  const first = applyCommand(s, { kind: 'PLAY', uid: 'c0', target: 'e1', rev: s.rev })
  if (!first.ok) throw Error(first.error)
  const film = storyboard(s, first.events)
  expect(film.activations.filter((e) => e.icon)).toEqual([expect.objectContaining({ id: 'R22' })])
  expect(film.activations.filter((e) => e.target)).toEqual([
    { target: 'e1', icon: false, id: 'R22', at: film.cuts[0].impact },
  ])
  const next = applyCommand(first.state, { kind: 'PLAY', uid: 'c1', target: 'e1', rev: first.state.rev })
  if (!next.ok) throw Error(next.error)
  expect(storyboard(first.state, next.events).activations).toEqual([])
})
