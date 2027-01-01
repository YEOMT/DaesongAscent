import { expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  playOptions,
  runRuleset09,
  runRuleset092,
  validate,
  type CombatState,
  type Subject07,
} from '../src/core'
import { pairSubjects07 } from '../src/content/catalog07'

function battle(
  enrolled: Subject07[],
  ids: string[],
  relics: string[] = [],
  ruleset: typeof runRuleset09 | typeof runRuleset092 = runRuleset09,
) {
  const s = createRunBattle({
    seed: 731,
    hp: 76,
    openingEnergy: 6,
    ruleset,
    subject: enrolled.at(-1)!,
    enrolled,
    encounter: 'BOOK',
    period: 26,
    relics,
    deck: ids.map((id, i) => ({ uid: 'u' + i, id, upgrade: 0 })),
  })
  s.hand = Object.keys(s.cards).slice(0, 5)
  s.draw = Object.keys(s.cards).slice(5)
  return s
}
function play(s: CombatState, i: number) {
  const candidates = playOptions(s, 'u' + i)
  const legal = candidates.find((c) => !validate(s, c))
  const id = s.cards['u' + i].id
  if (!legal) throw Error(id + ' ' + candidates.map((c) => validate(s, c)).join('/'))
  const r = applyCommand(s, legal)
  if (!r.ok) throw Error(id + ' ' + r.error)
  return r.state
}
const end = (s: CombatState) => applyCommand(s, { kind: 'END_TURN', rev: s.rev }).state

it.each([runRuleset09, runRuleset092] as const)(
  '열두 교과의 66개 융합 카드를 실제 신규 등반 전투에서 각각 한 번 낸다 · %s',
  (ruleset) => {
    expect(Object.keys(pairSubjects07)).toHaveLength(66)
    for (const [id, subjects] of Object.entries(pairSubjects07)) {
      const s = battle(subjects, [id, 'BA01', 'BA02', 'BA03', 'BA02', 'BA03'], [], ruleset)
      Object.assign(s.student, { heat: 2, block: 10, parts: 3, momentum: 2 })
      Object.assign(s.dawn!, { trade: 2, lunch: 2, trust: 3 })
      Object.assign(s.festival!, { length: 2, end: 1, color: 'ATTACK' })
      Object.assign(s.enemies[0], { poison: 4, timeline: [5, 4] })
      s.advanced!.manuscript = { kind: 'ATTACK', value: 6 }
      const after = play(s, 0)
      expect(after.played, id).toEqual(['u0'])
      expect(after.hand, id).not.toContain('u0')
      expect(after.student.energy, id).toBeGreaterThanOrEqual(0)
      expect(after.student.parts, id).toBeGreaterThanOrEqual(0)
      expect(after.student.momentum, id).toBeGreaterThanOrEqual(0)
      expect(JSON.parse(JSON.stringify(after)), id).toEqual(after)
      expect(s.played, id).toEqual([])
    }
  },
)

it('역사 유물은 독을 처음 걸 때 한 번, 두 칸 기록이 찰 때 한 번 발동한다', () => {
  const s = battle(['HI', 'KO'], ['HI01', 'HI03', 'KO01', 'BA01', 'BA02'], ['R37', 'R38'])
  const paid = play(play(s, 0), 1)
  expect(paid.enemies[0].poison).toBe(9)
  const after = end(paid)
  expect(after.student.block).toBe(6)
  expect(after.advanced?.usedRelics).toEqual(expect.arrayContaining(['R37', 'R38']))
})

it('첫 약속 이행과 위반 유물은 새 약속의 평가에만 반응한다', () => {
  const s = battle(['ET', 'KO'], ['ET03', 'BA01', 'BA02', 'KO01', 'BA03'], ['R43', 'R44'])
  const pledge = play(s, 0)
  expect(end(pledge).advanced?.usedRelics).toContain('R43')
  const broken = end(play(pledge, 1))
  expect(broken.advanced?.usedRelics).toContain('R44')
  expect(broken.advanced?.usedRelics).not.toContain('R43')
})

it('교과 교차만으로 교역권이 생기지 않으며 수강 교차 유물은 원래 조건에서만 발동한다', () => {
  const s = battle(['EN', 'SC'], ['EN09', 'SC03', 'EN09', 'BA01', 'BA02', 'BA03'], ['R06', 'R48'])
  const first = play(s, 0)
  const switched = play(first, 1)
  expect(switched.dawn!.trade).toBe(0)
  expect(switched.advanced?.usedRelics).toContain('R06')
  const again = play(switched, 2)
  expect(again.advanced?.usedRelics).toContain('R48')
  expect(again.dawn!.trade).toBe(0)
})
