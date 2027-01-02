import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { applyCommand, createRunBattle, playOptions, runRuleset04, type CombatState } from '../src/core'
import { RelicRail, Resources } from '../src/ui/Indicators'

test('응원북은 방어 직후 준비되고 공격 후 사용 표시가 조건보다 우선한다', () => {
  const config = {
    subject: 'PE' as const,
    period: 1 as const,
    encounter: 'BOOK' as const,
    ruleset: runRuleset04,
    seed: 3,
    hp: 80,
    relics: ['R18', 'R22', 'R24'],
    deck: ['BA02', 'BA01', 'BA02', 'BA01', 'BA03'].map((id, i) => ({
      id,
      uid: 'u' + i,
      upgrade: 0 as const,
    })),
  }
  const state = createRunBattle(config)
  function render(s: CombatState) {
    const snapshot = structuredClone(s)
    expect(renderToStaticMarkup(createElement(Resources, { s }))).not.toContain('data-relic=')
    const html = renderToStaticMarkup(createElement(RelicRail, { s, expanded: true }))
    expect(s).toEqual(snapshot)
    return html
  }
  const play = (s: CombatState, uid: string) => {
    const result = applyCommand(s, playOptions(s, uid)[0])
    if (!result.ok) throw Error(result.error)
    return result.state
  }
  const first = render(state)
  expect(first).toContain('data-relic="R18" data-used="false" data-relic-state="unmet"')
  expect(first).toContain('먼저 방어 카드를 내세요.')
  expect(first).toContain('data-relic="R22" data-used="false" data-relic-state="ready"')
  expect(first).toContain('data-relic="R24" data-used="false" data-relic-state="unmet"')
  const guarded = play(state, 'u0')
  expect(render(guarded)).toContain('data-relic="R18" data-used="false" data-relic-state="ready"')
  const used = render(play(guarded, 'u1'))
  expect(used).toContain('data-relic="R18" data-used="true" data-relic-state="used"')
  expect(used).toContain('응원북 · 전투당 1회 · 사용함')
  expect(used).not.toContain('먼저 방어 카드를 내세요.')
  expect(render(createRunBattle(config))).toEqual(first)
})
