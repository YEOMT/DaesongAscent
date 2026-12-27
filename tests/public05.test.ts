import { legacyReceipt072, Changes071 } from '../src/ui/v071/Note071'
import eventCopy from '../src/ui/v072/event-copy072.json'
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
  const all = { ...scenes, ...additions, ...graduation, ...stories }
  expect(Object.keys(eventCopy).sort()).toEqual(Object.keys(all).sort())
  for (const [id, scene] of Object.entries(all)) {
    const copy = eventCopy[id as keyof typeof eventCopy]
    expect([copy.options.A.icon, copy.options.B.icon]).toEqual([scene.options.A.icon, scene.options.B.icon])
    const markup = renderToStaticMarkup(createElement(Event05, { scene, choose: () => {} }))
    expect(
      markup
        .replace(/\r?\n/g, '')
        .replace(/<[^>]+>/g, '')
        .trim(),
    ).toBe(copy.title + copy.line + copy.options.A.label + copy.options.B.label + '지나가기')
    expect([...markup.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1])).toEqual([
      copy.options.A.label,
      copy.options.B.label,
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

it('저장한 변화만 표시하고 첫 턴과 첫 손패를 구분한다', () => {
  expect(legacyReceipt072('체력 +3 · 방어 +4 · 정신력 +2')).toBe(
    '체력 +3 · 다음 전투 첫 턴 · 방어 +4 · 정신력 +2',
  )
  expect(legacyReceipt072('다음 전투 · 첫 턴 방어 +8')).toBe('다음 전투 첫 턴 · 방어 +8')
  expect(legacyReceipt072('기록 · 시작 손패', '98층 첫 손패')).toBe('기록 · 98층 첫 손패')
  const html = renderToStaticMarkup(
    createElement(Changes071, { gain: { hp: 3, won: 0, block: 4, focus: 2, hand: 1 } }),
  )
  expect(html.replace(/<[^>]*>/g, '')).toBe(
    '체력 +3다음 전투 첫 턴 · 방어 +4정신력 +2다음 전투 · 첫 손패 +1장',
  )
})
