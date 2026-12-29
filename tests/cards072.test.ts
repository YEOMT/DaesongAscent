import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { test, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  effectiveCard,
  playOptions,
  projectPlay,
  runRuleset071,
  type CombatState,
} from '../src/core'
import { cardView, Card041, CardSummary, handView } from '../src/ui/Card041'
import { CardInfo } from '../src/ui/CardInfo'
import { cardUI, getDisplayHero, setDisplayHero, relicUI } from '../src/ui/catalog041'
import { authored, speech } from '../src/ui/Effects'
import { idle, type Aim } from '../src/ui/gesture'
import { live041 } from '../src/ui/live041'
import palette from '../docs/brief/v0.3/data/palette.json'

function battle(...ids: string[]) {
  while (ids.length < 5) ids.push('BA02')
  return createRunBattle({
    ruleset: runRuleset071,
    period: 4,
    encounter: 'GRADING',
    seed: 5,
    hp: 80,
    subject: 'HO',
    enrolled: ['HI', 'ET', 'MA', 'TE', 'HO'],
    deck: ids.map((id, i) => ({ uid: 'c' + i, id: id.replace('+', ''), upgrade: id.endsWith('+') ? 1 : 0 })),
  })
}
function rows(s: CombatState, uid = 'c0', aim: Aim = idle) {
  return live041(s, uid, aim)
    .rows.map((line) => line.map((p) => (typeof p === 'string' ? p : p.text)).join(''))
    .join(' / ')
}
function play(s: CombatState, uid = 'c0') {
  const step = applyCommand(s, playOptions(s, uid)[0])
  if (!step.ok) throw Error(step.error)
  return step.state
}
const plain = (text: string) => speech(authored(text))
function info(s: CombatState, uid: string, aim: Aim) {
  return renderToStaticMarkup(createElement(CardInfo, { id: s.cards[uid].id, uid, s, aim }))
    .split('data-live-card=')[1]
    .split('</p>')[0]
    .replace(/<[^>]+>/g, '')
}

test('강화 실물과 주인공 별칭을 앞면·접근성·요약·상세에 함께 적용하고 도감에서만 이야기를 보여 준다', () => {
  const before = getDisplayHero()
  try {
    setDisplayHero('girl')
    const props = {
      id: 'BA01',
      ruleset: runRuleset071,
      uid: 'reward-copy',
      upgrade: true,
      processed: 6,
      temporaryUpgrade: true,
      copiedFrom: 'c3',
    }
    const view = cardView(props)
    expect(view.name).toBe('연필 내려긋기+')
    expect(view.label).toBe(cardView({ ...props, copiedFrom: undefined, uid: 'c3' }).label)
    expect(view.label).toContain('16 피해')
    for (const component of [Card041, CardInfo, CardSummary]) {
      const html = renderToStaticMarkup(createElement(component, props))
      expect(html).toContain('data-instance="reward-copy"')
      expect(html).toContain('연필 내려긋기+')
      expect(html).toContain('16 피해')
      expect(html).not.toContain(cardUI.BA01.lore)
    }
    const gallery = renderToStaticMarkup(createElement(CardInfo, { ...props, lore: true }))
    expect(gallery).toContain(cardUI.BA01.lore)
    expect(gallery).toContain('복사본 · 융합 원본에서 제외')
    expect(gallery).not.toContain('강화 시')
  } finally {
    setDisplayHero(before)
  }
})
test('모든 카드의 기본·강화 요약에서 실물 비용과 역할, 효과어 및 낭독에 원본 마크업이 새지 않는다', () => {
  for (const [id, row] of Object.entries(cardUI))
    for (const upgrade of row.plusFace ? ([0, 1] as const) : ([0] as const)) {
      const card = effectiveCard(id, upgrade, undefined, runRuleset071)
      const view = cardView({ id, upgrade, ruleset: runRuleset071 })
      expect(view.cost, id).toBe(card.cost)
      expect(view.role, id).toBe(row.role)
      expect(view.name.endsWith('+'), id).toBe(!!upgrade)
      expect(view.label + ' ' + plain(view.detail), id).not.toMatch(/\[|\]|\||undefined|NaN|강화 시|강화하면/)
    }
  for (const id of ['HI04', 'HO03', 'ET01', 'SO02', 'SC02', 'MA02']) {
    expect(cardView({ id, upgrade: 1 }).detail, id).not.toEqual(cardView({ id }).detail)
  }
})
test('기본기·영어·과학·기술·체육의 타격과 소모량은 기존 판정에 일치한다', () => {
  const s = battle('BA03', 'EN03', 'SC02', 'TE14', 'PE04')
  const before = structuredClone(s)
  expect(rows(s)).toBe('4 피해 / 빈틈 1 · 후속타 +50%')
  expect(projectPlay(s, playOptions(s, 'c0')[0])).toMatchObject({ hits: [{ raw: 4 }] })
  expect(rows(s, 'c2')).toBe('전체 5 피해 / 열 1당 +4 · 전부 소모')
  expect(s).toStrictEqual(before)
  Object.assign(s.student, { block: 8, heat: 2, momentum: 2 })
  expect(rows(s, 'c1')).toBe('8 피해 / 방어 8 소모')
  expect(rows(s, 'c2')).toBe('전체 13 피해 / 열 2 소모')
  expect(rows(s, 'c3')).toBe('7 피해 / 골라 버리면 전체 5 피해')
  expect(rows(s, 'c4')).toBe('8×2 피해 / 기세 2 소모')
  expect(projectPlay(s, playOptions(s, 'c2')[0])).toMatchObject({
    heatSpent: 2,
    hits: [{ raw: 13 }, { raw: 13 }],
  })
  expect(projectPlay(s, playOptions(s, 'c4')[0])).toMatchObject({
    momentumSpent: 2,
    hits: [{ raw: 8 }, { raw: 8 }],
  })
})
test('국어·음악·수학·미술은 보정 박자·기본 비용·밑색과 결산 전 수열을 읽는다', () => {
  const s = battle('KO01', 'MU01', 'MA01', 'MA02', 'AR03')
  s.advanced!.manuscript = { kind: 'ATTACK', value: 7 }
  s.dawn!.music = true
  s.festival!.length = 3
  s.festival!.color = 'BLOCK'
  expect(rows(s)).toBe('8 피해 / 원고 지우기')
  expect(rows(s, 'c1')).toBe('한 적 6 피해 / 이어서 전체 4 피해')
  expect(rows(s, 'c2')).toBe('19 피해 · 방어 4 / 수열 3칸 결산')
  expect(rows(s, 'c4')).toBe('방어 13 / 파랑 +8 포함')
  const discount = battle('BA02', 'MA02')
  discount.cards.c0.discount = 1
  expect(handView(discount, 'c0', idle)).toMatchObject({ base: 2, cost: 1 })
  const next = play(discount)
  expect(next.festival).toMatchObject({ previous: 2, paid: 1 })
  expect(rows(next, 'c1')).toBe('방어 10 / 6 피해')
})
test('역사·가정·도덕·사회는 조준한 적의 연표, 도시락, 이번 턴 첫 약속과 직전 과목에만 반응한다', () => {
  const s = battle('HI04', 'HO03', 'ET01', 'SO02', 'ET01')
  s.enemies[0].timeline = [5, 4]
  s.enemies[1].timeline = [0, 2]
  s.dawn!.lunch = 1
  const before = structuredClone(s)
  for (const [target, damage] of [
    ['e1', 14],
    ['e2', 8],
  ] as const) {
    const aim = { uid: 'c0', confirmed: target }
    expect(rows(s, 'c0', aim)).toBe(damage + ' 피해 / 연표 +' + (damage - 6) + ' 포함')
    expect(info(s, 'c0', aim)).toContain(damage + ' 피해')
    expect(projectPlay(s, playOptions(s, 'c0').find((c) => c.target === target)!)).toMatchObject({
      hits: [{ raw: damage }],
    })
  }
  expect(rows(s)).toBe('6 피해 / 연표로 최대 +8')
  expect(rows(s, 'c1')).toBe('5 피해 · 방어 4 / 1장 뽑고 1장 버리기')
  expect(live041(s, 'c1', idle).badge).toBe('도시락 1 소모')
  expect(rows(s, 'c2')).toBe('방어 6 · 이후 1장까지 / 지키면 신뢰 1 · 다음 턴 +1장')
  expect(rows(play(s, 'c2'), 'c4')).toBe('방어 6')
  expect(rows(s, 'c3')).toBe('6 피해 / 직전이 타 과목이면 1장 뽑기')
  expect(rows(play(s), 'c3')).toBe('6 피해 · 1장 뽑기')
  expect(s).toStrictEqual(before)
})
test('조준 상세의 수량·면제·분기와 평시 손패를 혼동하지 않는다', () => {
  const s = battle('TE02', 'SC05', 'TE_SC', 'EN06')
  s.student.parts = 2
  expect(info(s, 'c0', { uid: 'c0', over: 'e1', spend: 2 })).toContain('부품 2 사용')
  expect(info(s, 'c3', { uid: 'c3', over: 'student' })).toContain('방어 6')
  expect(info(s, 'c3', { uid: 'c3', over: 'e1' })).toContain('8 피해')
  const t = play(s, 'c2')
  expect(info(t, 'c1', { uid: 'c1', mode: 'paid', waive: true })).toContain('체력 지불 면제')
  expect(info(t, 'c1', { uid: 'c1', mode: 'paid', waive: false })).toContain('체력 −2')
})
test('선택 버리기 경로에서만 캔·합판 대체 효과를 제시하고 남기기·할인·교환에는 표시하지 않는다', () => {
  for (const id of ['HO03', 'HO06', 'HO11', 'HO19', 'HO20', 'SO07', 'MA16']) {
    const pending = play(battle(id, 'TE14+', 'TE17'))
    expect(pending.festival?.pending?.kind, id).toBe(id)
    expect(rows(pending, 'c1'), id).toBe('전체 7 피해 / 골라 버릴 때')
    expect(rows(pending, 'c2'), id).toBe('방어 5 / 골라 버릴 때')
  }
  const s = battle('TE11', 'TE14', 'TE17', 'MU20', 'MA09')
  const prior = rows(s, 'c1')
  expect(rows(s, 'c1', { uid: 'c0' })).toBe(prior)
  expect(info(s, 'c1', { uid: 'c0', over: 'c1' })).toContain('전체 5 피해')
  expect(rows(s, 'c1')).toBe(prior)
  s.dawn!.music = true
  expect(rows(s, 'c1', { uid: 'c3' })).toBe('이 카드 남기기')
  expect(rows(play(s, 'c4'), 'c1')).toContain('할인 후 비용')
  const social = battle('SO08', 'MA02', 'TE14')
  social.dawn!.trade = 1
  expect(rows(play(social), 'c1')).toBe('할인 후 비용 1')
  const paint = play(battle('AR07', 'TE14'))
  expect(rows(paint, 'c1')).not.toContain('골라 버릴 때')
  s.advanced!.exchange = true
  expect(rows(s, 'c1')).toBe('눌러서 교환')
})
test('유물 10종의 발동 단위와 시점, 방어 뒤 피해 감소 조건을 공용 문구에 유지한다', () => {
  const labels = {
    R01: '완전히 막으면 다음 턴 방어 3',
    R25: '처음 지우면 1장 뽑기',
    R31: '처음 수열 3칸',
    R47: '다음 턴 2장 더 뽑기',
    R49: '첫 턴 방어 8',
    R50: '전투 시작 후 세 번째',
    R51: '두 번째 턴 정신력 +1',
    R52: '첫 방어 카드',
    R53: '정신력을 쓴 첫 유틸 카드로 정신력 1 회복',
    R54: '방어 뒤에도 피해가 남는 첫 적 공격을 최대 7 줄인다',
  }
  for (const [id, condition] of Object.entries(labels))
    expect(plain(relicUI[id].effectText), id).toContain(condition)
})
test('공용 효과색 아홉 종의 밝은 면과 어두운 면 대비는 4.5 이상이다', () => {
  function luminance(hex: string) {
    return hex
      .slice(1)
      .match(/../g)!
      .reduce((sum, pair, i) => {
        const c = parseInt(pair, 16) / 255
        return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      }, 0)
  }
  for (const [tone, colors] of Object.entries(palette.tokens))
    for (const surface of ['light', 'dark'] as const) {
      const a = luminance(colors[surface]),
        b = luminance(palette[surface].paper)
      expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), tone + ' ' + surface).toBeGreaterThanOrEqual(
        4.5,
      )
    }
})
