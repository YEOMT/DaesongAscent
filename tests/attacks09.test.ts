import { expect, it } from 'vitest'
import { applyCommand, createRunBattle, playOptions, runRuleset09, type CombatState } from '../src/core'
import { regular09, row09 } from '../src/content/cards09'
import { storyboard } from '../src/presentation/timeline'
import { attackIds076, isAttack076 } from '../src/presentation/v076/ids076'
import { hasProp09 } from '../src/presentation/v076/lesson09'
import { prepare076, recipes } from '../src/presentation/v076/stage'

function play(id: string) {
  const s = createRunBattle({
    ruleset: runRuleset09,
    period: 20,
    subject: 'KO',
    encounter: 'EXAM',
    seed: 17,
    hp: 80,
    openingEnergy: 5,
    deck: [id, 'BA01', 'BA02', 'BA03', 'BA01'].map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 })),
  })
  const c = playOptions(s, 'u0')[0]
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(r.error)
  return { initial: s, next: r.state, cuts: storyboard(s, r.events, r.state).cuts }
}
function draw(before: CombatState, cut: ReturnType<typeof storyboard>['cuts'][number]) {
  const at = cut.start + cut.impact
  const render = prepare076(cut, before, [{ at, hold: 0, strikes: cut.hits }], 80)
  const output: string[] = []
  const pt = { x: 0, y: 0 }
  render?.(
    at,
    false,
    false,
    false,
    1,
    pt,
    pt,
    () => pt,
    () => ({ x: 200, y: 20 }),
    () => pt,
    (_pos, _unit, attrs, svg) => {
      expect(svg).not.toMatch(/NaN|undefined|Infinity/)
      output.push(String(attrs['data-attack076']))
    },
  )
  return output
}
it('이전 원화 161개 및 Rev C 직접 공격과 보색 전환의 전용 소품', () => {
  expect(attackIds076).toHaveLength(161)
  for (const id of attackIds076) expect(typeof recipes[id], id).toBe('function')
  const ids = Object.keys(row09).filter((id) => regular09(id).kind === 'ATTACK')
  expect(ids).toHaveLength(42)
  for (const id of [...ids, 'BA01', 'BA02', 'BA03']) expect(isAttack076(id) || hasProp09(id), id).toBe(true)
})
it('신규 단일 공격은 실제 표적에만 도달하고 방어와 독 부여를 피해로 바꾸지 않는다', () => {
  const math = play('MA02')
  expect(draw(math.initial, math.cuts[0])).toEqual(['MA02'])
  const block = play('KO05')
  expect(draw(block.initial, block.cuts[0])).toEqual([])
  const poison = play('HI15')
  expect(poison.cuts[0].hits).toEqual([])
  expect(draw(poison.initial, poison.cuts[0])).toEqual(['HI15'])
})
it('KO16은 실물 선택 후 한 번만 명중한다', () => {
  const { next, cuts } = play('KO16')
  expect(cuts.some((c) => c.hits.length)).toBe(false)
  const r = applyCommand(next, { kind: 'DISCARD', rev: next.rev, uids: ['u1'] })
  if (!r.ok) throw Error(r.error)
  const resolved = storyboard(next, r.events, r.state).cuts
  expect(resolved).toHaveLength(1)
  expect(draw(next, resolved[0])).toEqual(['KO16'])
})
