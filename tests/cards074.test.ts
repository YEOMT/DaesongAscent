import { test, expect } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  runRuleset071,
  cardFace,
  type CombatState,
} from '../src/core'
import { cardUI } from '../src/ui/catalog041'
import { idle, type Aim } from '../src/ui/gesture'
import { live041, project074 } from '../src/ui/live041'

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

function armed(s: CombatState, uid = 'c0') {
  return live041(s, uid, idle)
    .rows.flat()
    .flatMap((p) => (typeof p !== 'string' && p.armed074 ? [p.text] : []))
}

test('309종 실제 손패를 실물 단위로 읽으며 확정 값과 잠금 사유를 보존한다', () => {
  const s = battle('BA01')
  const ids = Object.keys(cardUI)
  expect(ids).toHaveLength(309)
  for (const id of ids) {
    for (const high of [false, true]) {
      s.cards.c0.id = id
      s.cards.c0.upgrade = high && cardUI[id].plusFace ? 1 : 0
      Object.assign(
        s.student,
        high
          ? { energy: 7, block: 8, heat: 2, momentum: 2, parts: 2 }
          : { energy: 0, block: 0, heat: 0, momentum: 0, parts: 0 },
      )
      s.dawn!.lunch = s.dawn!.trade = s.dawn!.trust = high ? 2 : 0
      s.festival!.length = high ? 3 : 0
      s.festival!.color = high ? 'BLOCK' : undefined
      s.advanced!.manuscript = high ? { kind: 'ATTACK', value: 7 } : undefined
      const before = JSON.stringify(s)
      const view = live041(s, 'c0', idle)
      const projection = project074(s, 'c0')
      const visible = rows(s) + ' ' + (view.badge ?? '')
      expect(visible, id).not.toMatch(/NaN|undefined|\[|\]|^\s*$/)
      expect(view.rows.length, id).toBeLessThanOrEqual(2)
      expect(view.cost, id).toBe(cardFace(s, 'c0').card.cost)
      expect(projection.playable, id).toBe(!view.reason)
      if (view.reason) {
        expect(visible.split(view.reason).length, id).toBe(2)
        expect(view.context, id).not.toContain(view.reason)
        expect(armed(s), id).toEqual([])
      }
      expect(JSON.stringify(s), id).toBe(before)
    }
  }
})

test('직전 기본비용과 파랑, 방어 전환을 동시에 갱신하되 추가분에만 강조한다', () => {
  const s = battle('BA02', 'MA02+', 'AR03', 'EN03+', 'MA_AR')
  s.cards.c0.discount = 1
  expect(live041(s, 'c1', idle).target).toBe('나')
  expect(rows(s, 'c1')).toContain('직전 기본 비용 2')
  expect(rows(s, 'c2')).toContain('파랑이면')
  expect(rows(s, 'c3')).toContain('방어 전부')
  const after = play(s)
  expect(after.festival?.paid).toBe(1)
  expect(live041(after, 'c1', idle).target).toBe('적 하나')
  expect(armed(after, 'c1')).toEqual(['6 피해'])
  expect(rows(after, 'c1')).toContain('방어 13')
  expect(armed(after, 'c2')).toEqual(['파랑 +8 포함'])
  expect(rows(after, 'c3')).toContain('12 피해')
  expect(project074(after, 'c4')).toMatchObject({ block: 8, damage: { hits: [10] } })
  after.festival!.previous = 1
  expect(project074(after, 'c4')).toMatchObject({ block: 8, damage: { hits: [16] } })
})

test('소모로 줄어든 타격과 성립한 드로우를 구분하고 열 부족 잠금도 원효과를 남긴다', () => {
  const s = battle('SC17', 'SC12', 'SC16', 'SC13', 'SC05')
  expect(rows(s)).toContain('열 있으면')
  expect(rows(s, 'c2')).toContain('1장 뽑기')
  expect(rows(s, 'c2')).toContain('소멸')
  expect(live041(s, 'c2', idle).badge).toContain('열 1 부족')
  s.student.heat = 2
  expect(armed(s)).toEqual(['1장 뽑기'])
  expect(armed(s, 'c1')).toEqual([])
  expect(rows(s, 'c1')).toContain('20 피해')
  expect(rows(s, 'c3')).toContain('전체 4 피해')
  const after = play(s)
  expect(rows(after, 'c1')).toContain('15 피해')
  expect(rows(after, 'c1')).toContain('열 1 전부 소모')
  after.student.energy = 0
  expect(live041(after, 'c2', idle).reason).toBe('')
  s.student.hp = 3
  s.student.heat = 0
  expect(rows(s, 'c4', { uid: 'c4', mode: 'paid' })).toMatch(/11 피해.*체력 −2.*열 \+1/)
  expect(rows(s, 'c4', { uid: 'c4', mode: 'free' })).toBe('6 피해')
})

test('버릴 후보의 선택 전과 취소 후, 할인 지시와 실제 할인은 서로 다른 화면이다', () => {
  const s = battle('TE11', 'TE14', 'BA01', 'MA09', 'TE14+')
  const aim = { uid: 'c0', over: 'c1' }
  expect(rows(s, 'c1', { uid: 'c0' })).toContain('7 피해')
  expect(rows(s, 'c1', aim)).toMatch(/^전체 5 피해/)
  expect(rows(s, 'c4', aim)).not.toMatch(/^전체/)
  expect(rows(s, 'c1')).toContain('7 피해')
  const next = play(s, 'c3')
  expect(rows(next, 'c2')).toContain('할인 후 비용 1')
  expect(project074(next, 'c2')).toMatchObject({ cost: 2, playable: true })
  const step = applyCommand(next, { kind: 'CHOOSE', uid: 'c2', rev: next.rev })
  if (!step.ok) throw Error(step.error)
  expect(live041(step.state, 'c2', idle).cost).toBe(1)
  expect(rows(step.state, 'c2')).toBe('7 피해')
})

test('교역권을 다 쓰는 SO19 손패에 지급되지 않는 방어를 쓰지 않는다', () => {
  for (const id of ['SO19', 'SO19+']) {
    const s = battle(id)
    s.dawn!.trade = 2
    expect(rows(s)).toContain('교역권 2 소모')
    expect(rows(s)).not.toContain('방어')
    expect(play(s).student.block).toBe(s.student.block)
  }
})

test('조준에 따라 달라지는 타격은 일반 손패 차이로 예측하지 않는다', () => {
  const s = battle('HI04', 'MA02', 'SO02', 'HI01', 'BA03+')
  s.enemies[0].timeline = [5, 4]
  expect(project074(s, 'c0').damage).toBeUndefined()
  expect(rows(s, 'c0', { uid: 'c0', over: 'e1' })).toContain('14 피해')
  expect(rows(s, 'c0', { uid: 'c0', over: 'e2' })).toContain('6 피해')
  expect(rows(s, 'c4')).toContain('빈틈 2')
  const next = play(play(s, 'c3'), 'c4')
  expect(rows(next, 'c2')).toContain('1장 뽑기')
})
