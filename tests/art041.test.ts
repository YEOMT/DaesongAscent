import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { it, expect } from 'vitest'
import { createRunBattle, applyCommand, runRuleset04 } from '../src/core'
import { storyboard } from '../src/presentation/timeline'
import { CardPicture, RelicPicture, frameUrl } from '../src/ui/Art041'
import { CardArt } from '../src/ui/CardArt'
import { Card041 } from '../src/ui/Card041'
import { getDisplayHero, setDisplayHero, cardName } from '../src/ui/catalog041'
import { mintURL } from '../src/ui/mintCassette/integration/assets'
import actors from '../src/ui/mintCassette/mint/actors.json'
import { Glyph, symbolText } from '../src/ui/Glyph'
import { Icon } from '../src/ui/common'
import { MintIcon } from '../src/ui/mintCassette/MintIcon'
import paths from '../src/ui/mintCassette/integration/icons.json'
import cards from '../src/ui/v041/data/cards.ui.json'
import relics from '../src/ui/v041/data/relics.ui.json'
import frames from '../src/ui/v041/data/rarity.json'

it('현재 89장과 오염·학생·구판 변형을 모두 민트 SVG의 실제 키로 연결한다', () => {
  const urls = new Set<string>()
  const check = (id: string, art: string, output: string) => {
    const url = mintURL('cards/' + art + '.svg')
    expect(output).toContain('data-card-art="' + id + '"')
    expect(output).toContain('data-mint-art="' + art + '"')
    expect(output).toContain('src="' + url + '"')
    expect(output).not.toMatch(/data-glint|data-art-error|NaN|undefined/)
    urls.add(url)
  }
  expect(Object.keys(cards)).toHaveLength(89)
  for (const id of [...Object.keys(cards), 'BLANK', 'MED', 'CRAMP', 'BURNT']) {
    check(id, id, renderToStaticMarkup(createElement(CardPicture, { id })))
  }
  check('SC08', 'legacy-SC08', renderToStaticMarkup(createElement(CardArt, { id: 'SC08' })))
  check('SC08', 'SC08', renderToStaticMarkup(createElement(CardArt, { id: 'SC08', ruleset: runRuleset04 })))
  const original = getDisplayHero()
  try {
    setDisplayHero('girl')
    const alias = '연필 내려긋기'
    check('BA01', 'BA01-girl', renderToStaticMarkup(createElement(CardArt, { id: 'BA01' })))
    const upgraded = renderToStaticMarkup(createElement(Card041, { id: 'BA01', upgrade: 1 }))
    check('BA01', 'BA01-girl', upgraded)
    expect(upgraded).toContain(alias + '<i>+</i>')
    expect(cardName('BA01', runRuleset04, true)).toBe(alias + '+')
    expect(cardName('BA01')).toBe(alias)
    expect(cards.BA01.displayName).toBe('펜 찌르기')
    setDisplayHero('boy')
    expect(cardName('BA01', runRuleset04, true)).toBe('펜 찌르기+')
  } finally {
    setDisplayHero(original)
  }
  expect(urls.size).toBe(95)
})

it('유물 24종의 원화는 발동 뒤에도 같고 다섯 외곽은 별도 경로다', () => {
  expect(Object.keys(relics)).toHaveLength(24)
  for (const id of Object.keys(relics)) {
    const ready = renderToStaticMarkup(createElement(RelicPicture, { id }))
    const used = renderToStaticMarkup(createElement(RelicPicture, { id, used: true }))
    expect(ready).toContain('data-relic-art="' + id + '"')
    expect(ready).toContain('src="' + mintURL('relics/' + id + '.svg') + '"')
    expect(ready).toContain('data-used="false"')
    expect(used).toEqual(ready.replace('data-used="false"', 'data-used="true"'))
  }
  expect(new Set(Object.keys(frames).map(frameUrl))).toEqual(
    new Set(['common', 'advanced', 'rare', 'legend', 'dual'].map((id) => mintURL('frames/' + id + '.svg'))),
  )
})

it('기본 아틀라스 29장과 인물 42명의 177개 자세 좌표는 원화 범위를 벗어나지 않는다', () => {
  expect(Object.keys(actors)).toHaveLength(42)
  expect(new Set(Object.values(actors).map((a) => mintURL(a.sheet))).size).toBe(29)
  let poses = 0
  for (const actor of Object.values(actors)) {
    for (const { src, dst } of Object.values(actor.frames)) {
      const [x, y, w, h] = src
      expect(
        x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= actor.size[0] && y + h <= actor.size[1],
        actor.label,
      ).toBe(true)
      expect(dst.every(Number.isFinite) && dst[2] > 0 && dst[3] > 0).toBe(true)
      poses++
    }
  }
  expect(poses).toBe(177)
  expect(Object.values(actors).filter((a) => Object.keys(a.frames).length === 6)).toHaveLength(17)
})
it('글리프와 기본 아이콘은 접근성 이름과 현재색 경로를 보존한다', () => {
  expect(Object.keys(paths)).toHaveLength(245)
  const additions = (Object.keys(paths) as (keyof typeof paths)[]).filter((key) => key.endsWith('06'))
  expect(additions).toHaveLength(12)
  const dawn = (Object.keys(paths) as (keyof typeof paths)[]).filter((key) => key.endsWith('07'))
  expect(dawn).toHaveLength(22)
  for (const name of [...additions, ...dawn]) {
    const svg = renderToStaticMarkup(createElement(MintIcon, { name }))
    expect(svg).toContain('d="' + paths[name] + '"')
    expect(svg).toContain('stroke="currentColor"')
  }
  for (const [key, path] of Object.entries(paths)) {
    if (!key.startsWith('Glyph.')) continue
    const icon = key.slice(6)
    const svg = renderToStaticMarkup(createElement(Glyph, { icon, empty: true }))
    expect(symbolText(icon)).not.toBe(icon)
    expect(svg).toContain('d="' + path + '"')
    expect(svg).toContain('data-empty="true"')
    expect(svg).toContain('stroke="currentColor"')
  }
  expect(renderToStaticMarkup(createElement(Icon, { name: 'shield' }))).toContain(paths['Icon.shield'])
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
