import stories from '../src/data071/event-scenes.json'
import graduation from '../src/data07/event-scenes.json'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import additions from '../src/data06/event-scenes.json'
import scenes from '../src/data05/event-scenes.json'
import { Event05 } from '../src/ui/v05/Event05'
import { start05, blankProfile, publicMap05 } from '../src/run'

it('64개 사건에서 선택 전 장면 외에는 중립적인 행동 이름과 그림만 제공한다', () => {
  const assets = new Set<string>()
  for (const scene of Object.values({ ...scenes, ...additions, ...graduation, ...stories })) {
    const markup = renderToStaticMarkup(createElement(Event05, { scene, choose: () => {} }))
    expect(
      markup
        .replace(/\r?\n/g, '')
        .replace(/<[^>]+>/g, '')
        .trim(),
    ).toBe(scene.title + scene.line + '지나가기')
    expect([...markup.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1])).toEqual([
      scene.options.A.label,
      scene.options.B.label,
      '지나가기',
    ])
    expect(markup).not.toMatch(/title=|aria-description|disabled|data-result|data-cost|확률|%/)
    const icons = Array.from(
      markup
        .slice(markup.indexOf('class="choices071"'))
        .matchAll(/<span class="ink071" aria-hidden="true">(<svg[\s\S]*?<\/svg>)<\/span>/g),
    )
    expect(icons.length).toBe(2)
    for (const icon of icons) assets.add(icon[1])
  }
  expect(assets.size).toBe(128)
})
it('지도 데이터에서 숨은 전투와 사건, 텍스트 안내를 제외한다', () => {
  const s = start05(42, 'map', blankProfile('viewer'))
  for (const node of publicMap05(s).flat())
    expect(Object.keys(node).sort()).toEqual(['access', 'floor', 'id', 'kind', 'next', 'x'])
})
