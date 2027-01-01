import { expect, it } from 'vitest'
import { createRunBattle, runRuleset092 } from '../src/core'
import { price09 } from '../src/core/lesson09'
import { catalog092, regular092 } from '../src/content/cards092'
import { combos092, relics092 } from '../src/content/relics092'
import changes from '../src/data092/relics092.json'
import combos from '../src/data092/combos092.json'
import fixes from '../src/data092/exampleFixes092.json'
import builds from '../src/data091/bossBuilds.json'
import { start092 } from '../src/run/engine'
import { blankProfile } from '../src/run/profile'
import { blankStudy092 } from '../src/run/study08'
import { steps092 } from '../src/run/unlock08'
import { addCard } from '../src/run/term'
import { createGift091, giftCount091, giftTargets091, openGift091, settleGift091 } from '../src/run/gifts091'
import { internReady091, relicEligible091 } from '../src/run/eligibility091'
import { availability } from '../src/run/eligibility09'

const learner = {
  ...blankProfile('rewards'),
  study: { ...blankStudy092(), owned: steps092.map((n) => n.id) },
}
function course(...ids: string[]) {
  const s = start092(92, 'gifts', learner)
  s.floor = s.period = 60
  s.stage = 3
  s.local = 20
  s.enrolled = ['SC', 'SO', 'KO']
  s.won = 741
  for (const id of ids) addCard(s, id, 'reward')
  return s
}

it.each(builds)('$id · 두 개편 교과를 포함한 60층 선물의 자격·지정·저장·중복 수령', ({ id }) => {
  const s = course('SC01', 'SC04', 'SC10', 'SO01', 'SO03', 'SO13', 'SO19', 'KO02', 'KO03')
  expect(createGift091(s).eligible).toContain(id)
  for (let seed = 1; seed <= 200; seed++) {
    s.seed = seed
    if (createGift091(s).ids.includes(id)) break
  }
  const offer = openGift091(s)
  expect(offer.ids).toContain(id)
  const uids: string[] = []
  while (uids.length < giftCount091(s, id)) uids.push(giftTargets091(s, id, uids)[0].uid)
  const restored: typeof s = JSON.parse(JSON.stringify(s))
  expect(openGift091(restored)).toEqual(offer)
  const size = s.deck.length
  expect(settleGift091(restored, offer.key, id, ['invalid'])).toBe(false)
  expect(restored).toEqual(s)
  expect(settleGift091(restored, offer.key, id, uids)).toBe(true)
  expect(settleGift091(restored, offer.key, id, uids)).toBe(false)
  expect(restored.relics.filter((x) => x === id)).toHaveLength(1)
  expect(restored.deck).toHaveLength(size + (id === 'B15' ? 1 : id === 'B08' ? -2 : 0))
  expect(restored.won).toBe(id === 'B01' ? 371 : 741)
  if (id === 'B15') expect(restored.deck.at(-1)?.copiedFrom).toBe(uids[0])
  if (['B07', 'B22', 'B24'].includes(id)) expect(restored.bindings091[id]).toEqual(uids)
  if (id === 'B19') expect(restored.bindings091.B19).toContain('SO19')
})
it('B07·15·24 · 새 소멸, 기술 분류 및 SO19 전설 이동을 반영한다', () => {
  const s = course('SO03', 'SO13', 'SO19', 'SC01', 'SC12', 'KO01')
  const ids = (gift: string, selected: string[] = []) => giftTargets091(s, gift, selected).map((c) => c.id)
  expect(ids('B07')).toEqual(['SO13', 'SC01', 'KO01'])
  expect(ids('B15')).toContain('SC01')
  expect(ids('B15')).not.toContain('SO13')
  const chosen = [s.deck.find((c) => c.id === 'SO19')!.uid]
  expect(ids('B24', chosen)).toContain('SC01')
  expect(ids('B24', chosen)).not.toContain('SC12')
})

it('B13 · 현행 240장 기본·강화의 원가와 반전 비용을 분리한다', () => {
  expect(Object.keys(catalog092)).toHaveLength(240)
  for (const c of Object.values(catalog092)) {
    const s = createRunBattle({
      seed: 92,
      period: 20,
      encounter: 'EXAM',
      subject: 'SC',
      ruleset: runRuleset092,
      relics: ['B13'],
      hp: 80,
      openingEnergy: 3,
      deck: [c.id, 'BA01', 'BA02', 'BA03', 'BA01'].map((id, i) => ({ uid: 'u' + i, id, upgrade: 0 })),
    })
    for (const upgrade of [0, 1] as const) {
      s.cards.u0.upgrade = upgrade
      const face = regular092(c.id, upgrade)
      expect(price09(s, 'u0'), c.id).toMatchObject({
        base: face.cost,
        paid: Math.max(0, 3 - c.cost - (c.cost - face.cost)),
      })
    }
  }
})
it('과열·투표·교역·연결 13종 유물은 덱에 효과의 원인과 사용처가 있어야 제시한다', () => {
  const full = course('SC01', 'SC10', 'SC04', 'SO01', 'SO02', 'SO03', 'SO15', 'SO04')
  const blank = course()
  expect(changes).toHaveLength(13)
  for (const row of changes) {
    const allowed = (s: typeof full) =>
      row.id === 'SP_SO'
        ? internReady091(s, 'SO')
        : row.id === 'SP_SC'
          ? internReady091(s, 'SC')
          : relicEligible091(s, row.id)
    expect(allowed(full), row.id).toBe(true)
    expect(allowed(blank), row.id).toBe(false)
    expect(relics092[row.id]).toMatchObject(row)
  }
  expect(relicEligible091(course('SO02'), 'R77')).toBe(false)
  expect(relicEligible091(course('SO03'), 'R47')).toBe(false)
  expect(internReady091(course('SO10'), 'SO')).toBe(false)
  expect(internReady091(course('SC04'), 'SC')).toBe(false)
})
it('환승 카드 · 교역권을 지출한 환급은 비축하지 않고 비용을 별도로 할인한 영수증만 더한다', () => {
  const auction = course('SO10')
  auction.relics = ['R70']
  expect(internReady091(auction, 'SO')).toBe(false)
  auction.relics = ['R46']
  expect(internReady091(auction, 'SO')).toBe(true)
  auction.relics = []
  auction.deck.find((c) => c.id === 'SO10')!.upgrade = 1
  expect(internReady091(auction, 'SO')).toBe(true)
  const receipt = course('SO15')
  receipt.relics = ['R46', 'R70']
  expect(internReady091(receipt, 'SO')).toBe(false)
  receipt.relics = ['R70']
  addCard(receipt, 'SO10', 'reward')
  expect(internReady091(receipt, 'SO')).toBe(true)
  const market = course('SO01')
  market.deck = market.deck.filter((c) => c.type !== 'basic' || c.id === 'BA01')
  expect(internReady091(market, 'SO')).toBe(false)
})
it('사회 단독 수강에서도 지리·정치를 제시하고 실제 교역권 공급 및 버림을 구별한다', () => {
  const pool = (...ids: string[]) => {
    const s = course(...ids)
    s.stage = 1
    s.floor = s.period = 1
    s.enrolled = ['SO']
    return availability(s, s.deck).ready
  }
  const without = pool('SO02')
  for (const id of ['SO11', 'SO16', 'SO17']) expect(without(id), id).toBe(true)
  for (const id of ['SO04', 'SO18', 'SO19']) expect(without(id), id).toBe(false)
  for (const id of ['SO04', 'SO18', 'SO19']) expect(pool('SO01', 'SO03')(id), id).toBe(true)
})
it('변경된 조합과 예시는 같은 식별자의 구판 안내를 교체한다', () => {
  for (const row of combos) expect(combos092.filter((c) => c.pair === row.pair)).toEqual([row])
  for (const [id, description] of Object.entries(fixes)) expect(relics092[id].play).toBe(description)
})
