import { expect, test } from 'vitest'
import {
  createRunBattle,
  applyCommand,
  runRuleset03,
  playOptions,
  cardFace,
  advancedChoices,
  projectPlay,
  replayRunBattle,
  plan,
  intentHelp,
  type RunBattleConfig,
  type CombatState,
  type PlayCommand,
  type Subject,
  type Command,
} from '../src/core'

function battle(ids: string[], enrolled: Subject[], hp = 80, opts: Partial<RunBattleConfig> = {}) {
  const s = createRunBattle({
    period: 27,
    encounter: 'BOOK',
    hp,
    subject: enrolled.at(-1)!,
    enrolled,
    ruleset: runRuleset03,
    seed: 9,
    deck: ids.map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 })),
    ...opts,
  })
  if (ids.length > 5) {
    s.hand = Object.keys(s.cards).slice(0, 5)
    s.draw = Object.keys(s.cards).slice(5)
  }
  return s
}
function act(s: CombatState, c: Command) {
  const before = structuredClone(s)
  const result = applyCommand(s, c)
  expect(s).toEqual(before)
  if (!result.ok) throw new Error(JSON.stringify(c) + ' ' + result.error)
  expect(JSON.parse(JSON.stringify(result.state))).toEqual(result.state)
  return result.state
}
function play(s: CombatState, i: number, options: Partial<PlayCommand> = {}) {
  const c = playOptions(s, 'u' + i).find((cmd) =>
    Object.entries(options).every(([k, v]) => cmd[k as keyof PlayCommand] === v),
  )
  if (!c) throw new Error('선택 누락 ' + JSON.stringify(options))
  return act(s, c)
}
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev })

test('패시브 하우스는 쓴 양만 환급하고, 완전 방어 시 추가 한 장을 뽑는다', () => {
  const s = battle(['TE_EN', 'TE01', 'EN04', 'BA01', 'BA02', 'BA03'], ['EN', 'TE'])
  expect(s.advanced?.link).toBe('TE_EN')
  Object.assign(s.student, { block: 17, amplifiable: 12 })
  expect(projectPlay(s, playOptions(s, 'u0')[0])).toMatchObject({ blockSpent: 12, student: { block: 9 } })
  const t = play(s, 0)
  expect(t.enemies[0].hp).toBe(20)
  expect(t.student).toMatchObject({ block: 9, amplifiable: 4 })
  const next = end(t)
  expect(next.student).toMatchObject({ block: 12, amplifiable: 0 })
  expect(next.hand.length).toBe(6)
  expect(next.advanced?.linkUsed).toBe(true)
  const deck = structuredClone(s.runConfig!.deck)
  deck[1].copiedFrom = 'u99'
  expect(createRunBattle({ ...s.runConfig!, deck }).advanced?.link).toBeUndefined()
  expect(createRunBattle({ ...s.runConfig!, link: false }).advanced?.link).toBeUndefined()
})
test('젖산 역치 · 실제 결제와 절반 경계, 회복과 공격을 한쪽에만 쓴다', () => {
  const s = battle(['SC01', 'PE01', 'SC_PE', 'BA02', 'SC_PE'], ['SC', 'PE'], 44)
  const t = play(s, 0)
  expect(t.student).toMatchObject({ hp: 39, block: 5, amplifiable: 0 })
  expect(advancedChoices(t, 'u2').map((x) => x.damage)).toEqual([9, 14])
  const heal = play(t, 2, { mode: 'heal' })
  expect(heal.student.hp).toBe(44)
  expect(heal.enemies[0].hp).toBe(9)
  expect(advancedChoices(heal, 'u4')).toEqual([])
  const attack = play(t, 2, { mode: 'boost' })
  expect(attack.student.hp).toBe(39)
  expect(attack.enemies[0].hp).toBe(4)
})
test('안전 밸브 · 지불 면제는 열·용액·사유서를 건드리지 않는다. 임시 강화는 한 번만 사용한다', () => {
  const s = battle(['TE_SC', 'SC05', 'SC06', 'TE01', 'SC04', 'BA02', 'BA01'], ['TE', 'SC'])
  const t = play(play(s, 2), 0)
  expect(advancedChoices(t, 'u1').map((x) => x.damage)).toEqual([6, 6, 11])
  const waived = play(t, 1, { mode: 'paid', waive: true })
  expect(waived.student).toMatchObject({ hp: 80, heat: 0, nextBlock: 0, report: 3 })
  expect(waived.advanced?.payments).toHaveLength(0)
  expect(waived.enemies[0].hp).toBe(26)
  expect(play(t, 1, { mode: 'free' }).advanced?.valve).toBe(9)
  const paid = play(t, 1, { mode: 'paid', waive: false })
  expect(paid.student).toMatchObject({ hp: 78, heat: 1, nextBlock: 5 })
  expect(paid.advanced?.nextGuard).toBe(9)
  const next = end(paid)
  expect(next.student).toMatchObject({ block: 14, amplifiable: 0 })
  expect(next.cards.u6.temporaryUpgrade).toBe(true)
  expect(play(next, 6).cards.u6.upgrade).toBe(0)
})
test('가정법 실험 · 이미 해결한 지불과 중간 교환을 재현하며 회피는 환급에서 제외', () => {
  const s = battle(['EN_SC', 'EN04', 'SC04', 'BA01', 'BA02'], ['SC', 'EN'], 40)
  const c = playOptions(s, 'u0')[0]
  const t = act(s, c)
  expect(t.advanced?.exchange).toBe(true)
  expect(t.advanced?.payments[0].left).toBe(0)
  expect(t.student).toMatchObject({ hp: 36, heat: 1 })
  expect(applyCommand(t, { kind: 'END_TURN', rev: t.rev }).ok).toBe(false)
  const exchange = { kind: 'EXCHANGE', rev: t.rev, uid: 'u3' } as const
  const u = act(t, exchange)
  expect(u.draw.at(-1)).toBe('u3')
  expect(u.hand).not.toContain('u3')
  expect(replayRunBattle(s.runConfig!, [c, exchange])).toEqual(u)
  expect(end(play(u, 4)).student.hp).toBe(40)
  const declined = act(t, { kind: 'EXCHANGE', rev: t.rev })
  expect(end(play(declined, 1)).student.hp).toBe(36)
})
test('탄성 바닥 · 가공 실물 방어 +4, 반격은 먼저 준비한 순서대로 적을 쓰러뜨릴 때까지', () => {
  const s = battle(['TE05', 'BA01', 'PE01', 'TE_PE', 'EN07'], ['TE', 'PE'])
  const t = play(play(s, 0, { mode: 'process', targetUid: 'u1' }), 1)
  expect(t.student).toMatchObject({ block: 4, amplifiable: 0 })
  const u = play(play(s, 3), 4)
  const r = applyCommand(u, { kind: 'END_TURN', rev: u.rev })
  expect(r.events.filter((x) => x.type === 'DAMAGE').map((e) => e.uid)).toEqual([undefined, 'u3', 'u4'])
  expect(r.state.enemies[0].hp).toBe(15)
})
test('페인트 모션 · 회피 뒤 남은 감소와 공격 가산을 따로 소모하고 연계는 각 타마다 적용', () => {
  const s = battle(['EN_PE', 'EN04', 'PE04', 'BA01', 'BA02'], ['PE', 'EN'])
  const feint = play(s, 0, { mode: 'evade' })
  feint.enemies[0].openingTurns = 1
  expect(cardFace(feint, 'u3').effects[0].value).toBe('19')
  expect(play(feint, 3).enemies[0].hp).toBe(13)
  expect(end(feint).student.hp).toBe(80)
  const next = end(play(feint, 1))
  expect(next.advanced?.directBonus).toBe(2)
  expect(cardFace(next, 'u2').effects[0].value).toBe('12×2')
  expect(play(next, 2).enemies[0].hp).toBe(8)
})
function exam(subject: Subject) {
  const s = battle(['PE01', 'PE01', 'BA01', 'SC01', 'BA02'], [subject], 80, { encounter: 'EXAM', period: 40 })
  s.enemies[0].hp = 69
  const t = play(s, 0)
  expect(t.enemies[0].applicationNext).toBe(true)
  const old = end(t)
  expect(old.enemies[0].application).toBeUndefined()
  if (subject === 'PE') expect(plan(old, old.enemies[0]).hits).toEqual([18])
  const start = end(end(old))
  expect(start.enemies[0].application).toBe(true)
  return end(start)
}
test('응용 영어·과학 · 첫 카드가 공격인지와 첫 두 공격의 원형을 판정', () => {
  const s = exam('EN')
  expect(plan(s, s.enemies[0]).threshold).toBe(1)
  expect(play(s, 0).enemies[0].revision).toBe(true)
  const t = exam('SC')
  const u = play(play(t, 0), 1)
  expect(u.enemies[0].lockedBeaker).toBe(true)
  expect(play(u, 2).enemies[0].beaker).toBe(1)
  expect(play(play(t, 0), 2).enemies[0].beaker).toBe(0)
})
test('응용 기술·체육 · 내구와 반사 피해, 첫 타 압박과 실제 손실 합계', () => {
  const s = exam('TE')
  expect(s.enemies[1].hp).toBe(14)
  const u = play(s, 3, { target: 'e2' })
  expect(u.enemies[0].hp).toBe(54)
  const t = exam('PE')
  t.turn = 8
  t.student.dodge = 1
  t.student.block = 5
  expect(intentHelp(t, t.enemies[0]).effect).toBe('15+9 피해')
  const v = end(t)
  expect(v.student.lastLoss).toBe(4)
  expect(v.enemies[0].landing).toBe(6)
  t.turn = 10
  expect(plan(t, t.enemies[0]).hits).toEqual([19, 9])
})
