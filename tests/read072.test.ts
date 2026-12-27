import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { createRunBattle, runRuleset071 } from '../src/core'
import { currentLabel } from '../src/ui/IntentCopy'
import { EnemyStatus, Intent05 } from '../src/ui/Indicators'
import { previewAim } from '../src/ui/gesture'

function book() {
  return createRunBattle({
    ruleset: runRuleset071,
    period: 1,
    subject: 'HI',
    encounter: 'BOOK',
    seed: 5,
    hp: 80,
    deck: ['BA01', 'BA02', 'BA03', 'HI04', 'HI01'].map((id, i) => ({
      id,
      uid: 'u' + i,
      upgrade: 0 as const,
    })),
  })
}
test('U40 · 단발 기술과 효과, 플레이어의 방어와 적의 행동 취소를 구분한다', () => {
  const s = book(),
    e = s.enemies[0]
  s.student.block = 20
  const now = currentLabel(s, e)
  expect(now.label).toBe('공격, 읽기, 7 피해')
  expect(now.effect).toMatchObject([{ text: '7 피해' }])
  expect(now.label).not.toMatch(/×1|한 번|예상|다음/)
  const html = renderToStaticMarkup(createElement(Intent05, { s, e, id: 'e1', now }))
  expect(html).toContain('>7</span>')
  expect(html).not.toContain('>읽기<')
  e.poison = e.hp
  const cancelled = currentLabel(s, e)
  expect(cancelled.cancelled).toBe(true)
  expect(cancelled.label).not.toContain('피해')
  expect(cancelled.hits).toEqual([])
})
test('U41 U42 · 직접 공격의 남은 턴과 행동 전 피해의 남은 횟수를 구분한다', () => {
  const s = book(),
    e = s.enemies[0]
  e.burn = { amount: 3, turns: 2, uid: 'u1' }
  e.openingTurns = 1
  const html = renderToStaticMarkup(createElement(EnemyStatus, { s, e }))
  expect(html).toContain('직접 공격으로 받는 피해 +50% · 1턴 남음')
  expect(html).toContain('행동 전마다 3 피해 · 2회 남음')
  expect(html).not.toContain('3×2')
})
test('C2 · 실제 대상이 우선하고 더 이상 없는 적이나 카드에는 이전 수치를 붙이지 않는다', () => {
  const s = book(),
    uid = 'u3'
  const a = { uid, mode: 'free' as const, waive: true, spend: 2 }
  const target = s.enemies[0]
  expect(previewAim(s, a, target.instanceId)).toEqual({ ...a, over: target.instanceId })
  const confirmed = { ...a, confirmed: target.instanceId }
  expect(previewAim(s, confirmed, 'e2')).toEqual(confirmed)
  target.hp = 0
  expect(previewAim(s, confirmed)).toEqual({ uid: '' })
  expect(previewAim(s, a, target.instanceId).over).toBeUndefined()
  s.hand = []
  expect(previewAim(s, confirmed)).toEqual({ uid: '' })
})
