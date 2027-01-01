import { expect, test } from 'vitest'
import { effectiveCard } from '../src/content'
import { activeRelics094, gifts094 } from '../src/content/relics094'
import { start093, start094, advanceRun } from '../src/run/engine'
import { is094 } from '../src/run/types'
import { createGift091 } from '../src/run/gifts091'
import { reward071 } from '../src/run/loot071'
import { blankProfile } from '../src/run/profile'
import { progress08 } from '../src/run/progress08'
import { blankStudy092, capacity094, discover08, due08 } from '../src/run/study08'
import { exportRun, replayRun } from '../src/run/save'
import { snapshot094, steps094, starters094 } from '../src/run/unlock08'
import { addCard } from '../src/run/term'
import { summary094 } from '../src/ui/v09/copy094'
import { enroll } from '../scripts/policy09'
import rules from '../src/data094/rules094.json'
import cards from '../src/data094/cards094.json'
import relics from '../src/data094/relics094.json'

const p = { ...blankProfile('first'), study: blankStudy092() }
const all = steps094.map((n) => n.id)
test('309종의 학습 권리와 기본·강화 인쇄 비용, 66종 융합', () => {
  expect(snapshot094().cards.sort()).toEqual(
    cards
      .filter((c) => c.initial)
      .map((c) => c.id)
      .sort(),
  )
  const snapshot = snapshot094(all)
  expect(new Set(snapshot.cards).size).toBe(240)
  expect(new Set(snapshot.fusions).size).toBe(66)
  for (const id of snapshot.fusions) expect(effectiveCard(id, 0, undefined, rules.ruleset).cost, id).toBe(2)
  for (const c of [...rules.basicCards, ...cards]) {
    for (const up of [0, 1] as const) {
      const card = effectiveCard(c.id, up, undefined, rules.ruleset)
      const cost = up && 'upgradeCost' in c ? c.upgradeCost : c.cost
      expect(card.cost, c.id).toBe(cost === 'X' ? -1 : cost)
      if ('effect' in c) {
        expect(card.text).toBe(up ? c.upgradedEffect : c.effect)
        expect(summary094(c.id, !!up).join('')).not.toMatch(/[{}]|undefined|NaN/)
      }
    }
  }
})
test('공용 해금과 보스 수령의 도감 등록 경계', () => {
  expect(activeRelics094).toHaveLength(115)
  expect(gifts094).toHaveLength(27)
  expect(capacity094).toBe(424)
  const ids = relics.map((x) => x.id)
  expect(snapshot094().relics.filter((id) => ids.includes(id))).toEqual([])
  const full = { ...p.study, owned: all }
  const presented = discover08(full, ids)
  expect(presented.rp).toBe(3)
  const awarded = discover08(presented, ids, true)
  expect(awarded.rp).toBe(6)
  expect(discover08(awarded, ids, true)).toBe(awarded)
})
for (const seat of [1, 2] as const) {
  test('저장 ' + seat + ' · 구판 복귀와 새 판 첫 시험 1점, 다른 슬롯 독립', () => {
    for (const old of [start093(4, 'old', p, 'regular', seat), start094(4, 'new', p, 'regular', seat)]) {
      expect(exportRun(replayRun(exportRun(old)))).toBe(exportRun(old))
    }
    const s = start094(4, 'exam', p, 'regular', seat)
    expect(s.firstExamDue094).toBe(true)
    s.phase = 'MAP'
    s.local = s.period = s.floor = 19
    s.currentNode = s.graph[18][0].id
    s.path = s.graph.slice(0, 19).map((x) => x[0].id)
    s.roomComplete = true
    s.currentTeacher = s.candidates[0]
    s.enrolled = [s.currentTeacher]
    addCard(s, starters094(s.currentTeacher)[0], 'starter')
    const out = advanceRun(s, { kind: 'ENTER', nodeId: s.graph[19][0].id })
    if (!out.ok || !is094(out.state)) throw Error('시험 입장 거부')
    const battle = out.state
    expect(battle.battle?.student.energy).toBe(4)
    expect(due08([...battle.ledger, ...battle.ledger]).total).toBe(1)
    const profile = progress08(p, s, battle).profile
    expect(profile.study?.firstExam094).toEqual([seat])
    const later = start094(2, 'next', profile, 'regular', seat)
    expect(later.firstExamDue094).toBe(false)
    expect(exportRun(replayRun(exportRun(later)))).toBe(exportRun(later))
    expect(start094(2, 'other', profile, 'regular', seat === 1 ? 2 : 1).firstExamDue094).toBe(true)
    expect(start094(2, 'practice', p, 'practice', seat).firstExamDue094).toBe(false)
  })
  test('저장 ' + seat + ' · 정신력 선물 배제, 실물 두 장 및 60층 제한', () => {
    const s = start094(1, 'gift', p, 'regular', seat)
    s.enrolled = ['KO', 'EN', 'MA']
    s.currentTeacher = 'MA'
    s.stage = 3
    s.floor = s.period = 60
    addCard(s, 'KO01', 'a')
    expect(createGift091(s).eligible).not.toContain('B25')
    addCard(s, 'KO01', 'b')
    expect(createGift091(s).eligible).toContain('B25')
    for (const id of rules.energy.mutuallyExclusiveBossGifts) {
      s.relics = [id]
      expect(
        createGift091(s).eligible.filter((x) => rules.energy.mutuallyExclusiveBossGifts.includes(x)),
      ).toEqual([])
    }
    s.relics = []
    s.floor = s.period = 20
    s.stage = 1
    s.enrolled = ['KO']
    const list = createGift091(s).eligible
    expect(list).not.toContain('B25')
    expect(list).toEqual(expect.arrayContaining(['B26', 'B27']))
  })
}
test('위험전의 승격 추첨을 저장하고 재진입 시 재사용', () => {
  const s = start094(1, 'trial', p)
  const k = s.candidates[0]
  const run = enroll(s, k, starters094(k)[0])
  const first = reward071(run, false)
  run.rewards.push({ ...first, chosen: null })
  run.floor = run.period = 10
  run.visitId = 'elite10'
  run.offer = null
  const offer = reward071(run, true)
  expect(offer.trialRoll094).toBeGreaterThanOrEqual(0)
  expect(offer.trialRoll094).toBeLessThan(10000)
  const before = exportRun(run)
  expect(reward071(run, true)).toBe(offer)
  expect(exportRun(run)).toBe(before)
})
