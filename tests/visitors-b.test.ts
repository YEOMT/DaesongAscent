import { describe, expect, test } from 'vitest'
import {
  amounts,
  applyCommand,
  createPracticeB,
  createRunBattle,
  intentHelp,
  intentInfo,
  plan,
  playOptions,
  projectPlay,
  replayRunBattle,
  runRulesetB,
  validate,
  type CombatState,
  type Command,
  type RunBattleConfig,
} from '../src/core'
import type { Subject } from '../src/run'
import {
  moveNames,
  visitorGroups,
  visitorSlots,
  visitors,
  type VisitorEncounter,
} from '../src/content/visitors'

const starters = { EN: 'EN08', SC: 'SC08', TE: 'TE03', PE: 'PE04' } as const
function config(
  encounter: VisitorEncounter,
  subject: Subject,
  ids = [starters[subject], 'BA03', 'BA01', 'BA02', 'BA02'],
): RunBattleConfig {
  const period = visitorGroups.classroom.some((id) => id === encounter)
    ? 1
    : visitorGroups.campus.some((id) => id === encounter)
      ? 4
      : 7
  return {
    encounter,
    subject,
    period,
    seed: 0,
    hp: 80,
    ruleset: runRulesetB,
    deck: ids.map((id, i) => ({ uid: 'r' + i, id, upgrade: 0 })),
  }
}
function play(s: CombatState, uid: string) {
  const c = playOptions(s, uid).find((c) => c.kind === 'PLAY' && !validate(s, c))
  if (!c) throw new Error('사용할 수 없는 카드 ' + uid)
  return c
}
function act(s: CombatState, c: Command) {
  const r = applyCommand(s, c)
  if (!r.ok) throw new Error(r.error)
  return r
}
function end(s: CombatState): Command {
  return { kind: 'END_TURN', rev: s.rev }
}

describe('B 수강 덱과 방과 후 편성의 호환성', () => {
  for (const subject of Object.keys(starters) as Subject[]) {
    test.each(Object.keys(visitorSlots) as VisitorEncounter[])(
      subject + ' · %s의 행동 예고, 실제 피해, 다음 행동과 재현',
      (encounter) => {
        const input = config(encounter, subject)
        let s = createRunBattle(input)
        const commands: Command[] = [play(s, 'r0')]
        s = act(s, commands[0]).state
        for (const move of visitors[visitorSlots[encounter][0]].loop) {
          const enemy = s.enemies[0]
          expect(enemy.intent).toBe(move)
          const p = plan(s, enemy)
          const h = intentHelp(s, enemy)
          expect(h.action).toBe(moveNames[move])
          expect(h.effect).not.toMatch(/한 번|두 번|세 번|undefined|NaN/)
          expect(intentInfo(s, enemy).label).toBe(h.title)
          const c = end(s)
          commands.push(c)
          const r = act(s, c)
          const strikes = r.events.filter((e) => e.type === 'DAMAGE').filter((e) => e.target === 'student')
          expect(strikes.map((e) => e.raw - e.disrupted)).toEqual(p.hits)
          s = r.state
          const next = plan(s, s.enemies[0])
          expect(p.candidates).toContainEqual({ move: next.move, hits: next.hits, block: next.block })
        }
        expect(replayRunBattle(input, commands)).toEqual(s)
      },
    )
  }
  test('교내 편성은 4·7교시만, 교외 편성은 7교시만 허용한다', () => {
    for (const encounter of visitorGroups.campus) {
      const input = config(encounter, 'TE')
      expect(createRunBattle({ ...input, period: 7 }).enemies[0].id).toBe(visitorSlots[encounter][0])
      expect(() => createRunBattle({ ...input, period: 1 })).toThrow('교시')
    }
    expect(() => createRunBattle({ ...config('TAXI', 'EN'), period: 4 })).toThrow('교시')
    expect(() => createRunBattle({ ...config('CLEAT', 'SC'), period: 7 })).toThrow('교시')
  })
  test('빈틈으로 증폭한 직접 타격이 양념 방어를 깬다', () => {
    let s = createRunBattle(config('POLLOCK', 'SC'))
    expect(s.enemies[0].block).toBe(12)
    s = act(s, play(s, 'r1')).state
    expect(s.enemies[0]).toMatchObject({ block: 8, openingTurns: 1 })
    expect(plan(s, s.enemies[0]).hits).toEqual([16])
    s = act(s, play(s, 'r2')).state
    expect(s.enemies[0]).toMatchObject({ block: 0, hp: 46 })
    expect(plan(s, s.enemies[0]).hits).toEqual([4])
  })
  test('책갈피 보너스는 표시된 실물에만 적용되고 예고에 새 카드가 드러나지 않는다', () => {
    const s = createRunBattle(config('COMIC', 'EN', Array<string>(6).fill('BA02')))
    const marked = s.enemies[0].marked!
    expect(s.hand).toContain(marked)
    const c = play(s, marked)
    const projected = projectPlay(s, c)
    expect(projected).toMatchObject({ ok: true, handCount: 5, playedCount: 1 })
    expect(JSON.stringify(projected)).not.toContain(s.draw[0])
    const actual = act(s, c).state
    expect(actual.hand).toContain(s.draw[0])
    expect(plan(actual, actual.enemies[0]).hits).toEqual([6])
  })
  test.each(['BROOM', 'HUSTLER'] as const)(
    '%s · 조준 중 카드 수만으로 사용 직후의 공격을 예고한다',
    (encounter) => {
      let s = createRunBattle(config(encounter, 'PE', Array<string>(5).fill('BA03')))
      for (let i = 0; i < 3; i++) {
        const c = play(s, s.hand[0])
        const projected = projectPlay(s, c)
        if (!projected.ok || !projected.enemies || !projected.student) throw new Error('예고 누락')
        const view = { ...s, student: projected.student, enemies: projected.enemies }
        const expected = intentHelp(view, view.enemies[0], projected)
        s = act(s, c).state
        expect(expected).toEqual(intentHelp(s, s.enemies[0]))
      }
      expect(plan(s, s.enemies[0]).hits).toEqual([encounter === 'BROOM' ? 10 : 4])
    },
  )
})

test('행동명과 효과를 분리하고 같은 타격은 횟수로 묶는다', () => {
  const s = createPracticeB()
  expect(intentHelp(s, s.enemies[0])).toMatchObject({ action: '강제 독해', effect: '7 피해', detail: '' })
  expect(amounts([6, 6, 6])).toBe('6×3')
  expect(amounts([1, 5, 5, 5, 5])).toBe('1+5×4')
  expect(amounts([0, 4])).toBe('0+4')
})
