import { expect, test } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  runRuleset08,
  type Command,
  type CombatState,
} from '../src/core'
import { dawnAttributes, dawnRig, dawnSchedule } from '../src/presentation/rework7Dawn'
import { storyboard } from '../src/presentation/timeline'
import type { Pose } from '../src/ui/mintCassette/integration/mint'

function setup(encounter: 'DAWN_PHOTO' | 'DAWN_HALL' = 'DAWN_PHOTO') {
  return createRunBattle({
    ruleset: runRuleset08,
    seed: 3,
    hp: 80,
    period: encounter === 'DAWN_PHOTO' ? 86 : 93,
    encounter,
    enrolled: ['HI', 'HO', 'ET', 'SO', 'PE'],
    subject: 'PE',
    deck: Array.from({ length: 5 }, (_, i) => ({ id: 'PE20', uid: 'c' + i, upgrade: 1 })),
  })
}

function preview(before: CombatState, command: Command = { kind: 'END_TURN', rev: before.rev }) {
  const result = applyCommand(before, command)
  if (!result.ok) throw Error(result.error)
  const { frames, cuts } = storyboard(before, result.events, result.state)
  const flash = dawnSchedule(before, frames, cuts, result.state)
  const host = { dataset: {} } as SVGGElement
  const drawn: Pose[] = []
  const camera = dawnRig(host, 'gradCamera', before.config.encounter, (p) => drawn.push(p))
  function seek(ms: number) {
    const display = frames.findLast(([at]) => at <= ms)?.[1] ?? before
    camera!.sync(
      display,
      ms,
      cuts.find((c) => ms >= c.start && ms < c.end),
      false,
      flash,
    )
    return camera!.pose('hurt')
  }
  return { seek, cuts, drawn, flash, host, after: result.state, camera }
}

test('86층 · 방어를 뺀 연타 4+9와 5+9에서 파손 그림은 임계치를 넘는 타점부터만 보인다', () => {
  for (const block of [5, 4]) {
    const s = setup()
    s.enemies[0].block = block
    const { seek, flash, after, cuts, host } = preview(s, playOptions(s, 'c0')[0])
    const { impact, spacing } = cuts[0]
    expect(after.dawn!.loss).toBe(18 - block)
    expect(seek(impact)).toBe('idle')
    expect(seek(impact + spacing - 1)).toBe('idle')
    expect(seek(impact + spacing)).toBe(block === 4 ? 'hurt' : 'idle')
    expect(flash?.fracture).toBe(block === 4 ? impact + spacing : undefined)
    expect(seek(impact + spacing + 120)).toBe('idle')
    expect(host.dataset.lit).toBe(block === 4 ? 'broken' : undefined)
    const charged = preview(after).after
    expect(charged.enemies[0].block).toBe(10)
    const burst = preview(charged)
    expect(burst.cuts[0].hits.map((h) => h.raw)).toEqual(block === 4 ? [6] : [6, 6, 6])
    expect(dawnAttributes(burst.after, 'gradCamera')).toEqual({})
  }
})

test('86층 · 충전 중 세 칸, 충전 불발 시 짧은 파손과 다음 주기 복귀', () => {
  const before = setup()
  const normal = preview(before)
  const charge = normal.cuts[0]
  for (const step of [0, 1, 2, 3]) {
    normal.seek(charge.start + Math.ceil((charge.impact * step) / 3))
    expect(normal.host.dataset.lit).toBe(String(step))
  }
  before.enemies[0].stunned = true
  const failed = preview(before)
  failed.seek(0)
  expect(failed.drawn).toEqual(['hurt'])
  expect(failed.host.dataset.lit).toBe('broken')
  failed.seek(failed.cuts[0].end)
  expect(failed.drawn).toEqual(['hurt', 'idle'])
  expect(dawnAttributes(failed.after, 'gradCamera')).toEqual({ 'data-flash': 'broken' })
  const next = preview(preview(failed.after).after).after
  expect(dawnAttributes(next, 'gradCamera')).toEqual({ 'data-flash': 'charging' })
  failed.camera!.dispose()
  expect(failed.host.dataset.lit).toBeUndefined()
})

test('93층 · 현수막 상태와 개별 타격 시각은 독립적이고 도구가 몸통보다 멀리 뻗는다', () => {
  let state = setup('DAWN_HALL')
  for (const [broom, banner] of [
    [2, 0],
    [2, 1],
    [1, 1],
  ]) {
    expect(dawnAttributes(state, 'gradBanner')).toEqual({
      'data-cloth': state.turn === 3 ? 'closed' : 'open',
    })
    const { cuts, after } = preview(state)
    for (const [i, kind] of ['broom', 'gradBanner'].entries()) {
      const cut = cuts.find((c) => c.actingKind === kind)!
      const n = i === 0 ? broom : banner
      expect(cut.hits.length).toBe(n)
      const rig = dawnRig({} as SVGGElement, i === 0 ? 'broom' : 'gradBanner', 'DAWN_HALL', () => {})!
      const f = rig.attack(cut.impact, cut.impact, cut.end - cut.start, 0, false, n > 0, 0, 50)
      expect(f.pose).toBe(n ? 'attack' : 'idle')
      expect(Math.abs(f.x)).toBeLessThanOrEqual(26)
      expect(rig.pose('guard')).toBe('idle')
    }
    state = after
  }
})

test('짝이 퇴장하면 단독전으로 넘어가고 일반 및 축제에서는 정예 동작을 선택하지 않는다', () => {
  for (const encounter of ['DAWN_PHOTO', 'DAWN_HALL'] as const) {
    for (const victim of [0, 1]) {
      const s = setup(encounter)
      s.enemies[victim].hp = 1
      const killed = preview(s, playOptions(s, 'c0')[victim]).after
      const solo = preview(killed).after
      expect(solo.dawn!.soloSince).toBe(2)
      expect(dawnAttributes(solo, 'gradCamera')).toEqual({})
      if (encounter === 'DAWN_HALL')
        expect(dawnAttributes(solo, 'gradBanner')).toEqual({ 'data-cloth': 'closed' })
    }
  }
  for (const encounter of ['BROOM', 'TORN_BOOK', 'FEST_SWEEP', undefined])
    for (const actor of ['broom', 'tornBook'] as const)
      expect(dawnRig({} as SVGGElement, actor, encounter, () => {})).toBeUndefined()
})
