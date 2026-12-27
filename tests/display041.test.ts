import { expect, test } from 'vitest'
import {
  applyCommand,
  cardFace,
  cards04,
  cards05,
  cards07,
  relics07,
  eventRelics071,
  specialRelics07,
  runRuleset07,
  cards06,
  runRuleset06,
  relics06,
  relics05,
  runRuleset05,
  createBattle,
  createRunBattle,
  effectiveCard,
  labConfig,
  playOptions,
  projectPlay,
  relics04,
  runRuleset04,
  type CombatState,
  type PlayCommand,
  type RunBattleConfig,
} from '../src/core'
import { pairs, pairs05, pairs06, pairs07 } from '../src/content/advanced'
import { cardName, cardUI, relicName, relicUI, upgradeName } from '../src/ui/catalog041'
import { live041 } from '../src/ui/live041'
import { idle, type Aim } from '../src/ui/gesture'
import { intentCopy } from '../src/ui/IntentCopy'
import { strike, type Line } from '../src/ui/Effects'

function battle(ids: string[], options: Partial<RunBattleConfig> = {}) {
  const list = ids.slice()
  while (list.length < 5) list.push('BA02')
  return createRunBattle({
    ruleset: runRuleset04,
    subject: 'TE',
    hp: 80,
    seed: 3,
    encounter: 'BOOK',
    period: 4,
    deck: list.map((id, i) => ({ id: id.replace('+', ''), upgrade: id.endsWith('+') ? 1 : 0, uid: 'u' + i })),
    ...options,
  })
}
function command(s: CombatState, uid: string, options: Partial<PlayCommand> = {}) {
  const c = playOptions(s, uid).find((c) =>
    Object.entries(options).every(([k, v]) => c[k as keyof PlayCommand] === v),
  )
  if (!c) throw new Error('선택 누락 ' + uid)
  return c
}
function play(s: CombatState, uid: string, options?: Partial<PlayCommand>) {
  const r = applyCommand(s, command(s, uid, options))
  if (!r.ok) throw new Error(uid + ' ' + r.error)
  return r.state
}
function end(s: CombatState) {
  const r = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
  if (!r.ok) throw new Error(r.error)
  return r.state
}
function text(parts: Line) {
  return parts.map((p) => (typeof p === 'string' ? p : p.text)).join('')
}
function display(s: CombatState, uid = 'u0', aim: Aim = idle) {
  return live041(s, uid, aim).rows.map(text).join(' / ')
}

test('표시 표와 실제 등록부의 카드 89장·유물 24종, 비용과 역할이 일치한다', () => {
  const ids = [...Object.keys(cards04), ...Object.keys(pairs)]
  expect(ids).toHaveLength(89)
  expect(Object.keys(cardUI).sort()).toEqual([...Object.keys(cards07), ...Object.keys(pairs07)].sort())
  expect(Object.keys(relics04)).toHaveLength(24)
  expect(Object.keys(relics05)).toHaveLength(30)
  expect(Object.keys(relics06)).toHaveLength(36)
  expect(Object.keys(relics07)).toHaveLength(48)
  expect(Object.keys(specialRelics07)).toHaveLength(12)
  expect(Object.keys(relicUI)).toHaveLength(66)
  expect(Object.keys(relicUI).sort()).toEqual(
    [...Object.keys(relics07), ...Object.keys(specialRelics07), ...Object.keys(eventRelics071)].sort(),
  )
  const kinds = { ATTACK: '공격', BLOCK: '방어', SKILL: '보조', BY_MODE: '선택' }
  for (const id of ids) {
    const card = effectiveCard(id, 0, undefined, runRuleset04)
    const entry = cardUI[id]
    expect(entry, id).toMatchObject({ id, cost: card.cost, kind04: kinds[card.kind] })
    expect(cardName(id, runRuleset04)).toBe(entry.displayName)
    if (!pairs[id]) expect(cardName(id, runRuleset04, 1)).toBe(entry.displayName + '+')
  }
  for (const [id, row] of Object.entries(relicUI)) {
    expect(row.id).toBe(id)
    expect(relicName(id, runRuleset04)).toBe(row.displayName)
  }
})

test('기본·강화 실물의 손패 1~2줄은 엔진 현재치만 사용하고 상태·난수·조준을 보존한다', () => {
  for (const id of [...Object.keys(cards04), ...Object.keys(pairs)]) {
    const row = cardUI[id]
    for (const plus of pairs[id] ? [''] : ['', '+']) {
      const s = battle([id + plus, 'BA01', 'TE14', 'BA02', 'PE01'])
      Object.assign(s.student, { block: 8, amplifiable: 4, parts: 3, heat: 2, momentum: 2 })
      const snapshot = structuredClone(s)
      const aim = { uid: 'u0' }
      const view = live041(s, 'u0', aim)
      const label = display(s, 'u0', aim)
      expect(view.role, id).toBe(row.role)
      expect(view.reason, id).toBe('')
      expect(view.rows.length, id).toBeGreaterThanOrEqual(1)
      expect(view.rows.length, id).toBeLessThanOrEqual(2)
      expect(label, id).not.toMatch(/undefined|NaN|\[|\]|\||^$/)
      expect(s, id).toEqual(snapshot)
      expect(aim).toEqual({ uid: 'u0' })
    }
  }
})

test('국어·음악 40장과 새 융합 9장의 비용과 강화 표시', () => {
  const added = [...Object.keys(cards05), ...Object.keys(pairs05)].filter((id) => !cards04[id] && !pairs[id])
  expect(added).toHaveLength(49)
  for (const id of added) {
    const row = cardUI[id]
    const c = effectiveCard(id, 0, undefined, runRuleset05)
    expect(row.cost).toBe(c.cost)
    expect(cardName(id, runRuleset05)).toBe(c.name)
    if (!pairs05[id]) expect(row.plusFace).not.toEqual(row.face)
  }
})
test('수학·미술 40장과 융합 13장의 비용, 역할과 강화 표시가 실제 판정과 일치한다', () => {
  const ids = [...Object.keys(cards06), ...Object.keys(pairs06)].filter((id) => !cards05[id] && !pairs05[id])
  expect(ids).toHaveLength(53)
  for (const id of ids) {
    const c = effectiveCard(id, 0, undefined, runRuleset06)
    expect(cardUI[id], id).toMatchObject({
      cost: c.cost,
      displayName: c.name,
      kind04: { ATTACK: '공격', BLOCK: '방어', SKILL: '보조', BY_MODE: '선택' }[c.kind],
    })
    if (pairs06[id]) expect(cardUI[id].plusFace).toBeNull()
    else expect(cardUI[id].plusFace).not.toEqual(cardUI[id].face)
  }
})
test('UID별 펜 7·10 → 가공 13·16 → 재사용 7·10. 임시 강화와 가공은 다른 표시다', () => {
  const s = battle(['TE05', 'BA01', 'BA01+', 'BA01', 'BA01+'])
  expect(display(s, 'u1')).toBe('7 피해')
  expect(display(s, 'u2')).toBe('10 피해')
  expect(upgradeName('BA01', 1, true)).toBe('임시')
  expect(upgradeName('BA01', 1, false)).toBe('강화')
  for (const [uid, base, actual] of [
    ['u1', 7, 13],
    ['u2', 10, 16],
  ] as const) {
    expect(display(s, uid, { uid: 'u0', over: uid })).toContain('가공 후 ' + actual + ' 피해')
    const t = play(s, 'u0', { mode: 'process', targetUid: uid })
    expect(display(t, uid)).toBe(actual + ' 피해')
    expect(t.cards[uid].processed).toBe(6)
    const next = end(play(t, uid))
    expect(next.hand).toContain(uid)
    expect(display(next, uid)).toBe(base + ' 피해')
    expect(next.cards[uid].processed).toBeUndefined()
  }
})
test('필통 빈틈의 내림은 조준한 적에만 적용되고 적 방어를 빼기 전 위력을 표시한다', () => {
  const s = play(battle(['BA03', 'BA01'], { encounter: 'GRADING' }), 'u0', { target: 'e1' })
  s.enemies[0].block = 6
  const before = structuredClone(s)
  expect(display(s, 'u1', { uid: 'u1', over: 'e1' })).toBe('10 피해')
  expect(display(s, 'u1', { uid: 'u1', confirmed: 'e2' })).toBe('7 피해')
  expect(display(s, 'u1')).toBe('7 피해')
  expect(s).toEqual(before)
  expect(projectPlay(s, command(s, 'u1', { target: 'e1' }))).toMatchObject({
    hits: [{ raw: 10, blocked: 6, damage: 4 }],
  })
})
test('뚜껑 발사의 열 비용과 펌핑은 각각 한 번만 반영한다', () => {
  for (const [id, heat, before, after] of [
    ['SC12', 2, 20, 40],
    ['SC12+', 3, 28, 56],
  ] as const) {
    const s = battle([id, 'PE02'])
    s.student.heat = heat
    expect(display(s)).toBe(before + ' 피해 / 열 ' + heat + ' 사용')
    const t = play(s, 'u1')
    expect(display(t)).toBe(after + ' 피해 / 열 ' + heat + ' 사용')
    expect(t.student.heat).toBe(heat)
    expect(projectPlay(t, command(t, 'u0'))).toMatchObject({ hits: [{ raw: after }], heatSpent: heat })
  }
})
test('선택 전과 조준 중 분류, 같은 12 피해의 서로 다른 연계 조건을 그대로 보여 준다', () => {
  for (const [id, initial, role, mode, active] of [
    ['EN06', '공격·방어', '방어', 'keep', true],
    ['EN_PE', '공격·유틸', '유틸', 'evade', false],
  ] as const) {
    const s = battle([id, 'PE14'])
    expect(live041(s, 'u0', idle).role).toBe(initial)
    const self = { uid: 'u0', over: 'student' }
    const enemy = { uid: 'u0', over: 'e1' }
    expect(live041(s, 'u0', self)).toMatchObject({ role, target: '나', kind: active ? 'BLOCK' : 'SKILL' })
    expect(live041(s, 'u0', enemy)).toMatchObject({ role: '공격', target: '적 하나', kind: 'ATTACK' })
    expect(display(s, 'u0', self)).toContain(active ? '방어 6' : '공격 +6')
    expect(display(s, 'u0', enemy)).toBe(active ? '8 피해 · 방어 +1' : '7 피해')
    const t = play(s, 'u0', { mode })
    expect(display(t, 'u1')).toBe('12 피해')
    expect(live041(t, 'u1', idle).active).toBe(active)
    expect(cardFace(t, 'u1').active).toBe(active)
    expect(t.advanced?.lastKind).toBe(active ? 'BLOCK' : 'SKILL')
    expect(t.student.block).toBe(active ? 6 : 0)
    s.student.attackLocked = true
    expect(live041(s, 'u0', enemy).reason).toBe('이번 턴 공격 끝')
    expect(live041(s, 'u0', self).reason).toBe('')
  }
})
test('분리수거로 가리킬 때만 캔의 7 대신 모두에게 5, 합판은 대체 방어가 나온다', () => {
  const s = battle(['TE11', 'TE14', 'TE17', 'BA01', 'BA02', 'TE01'], {
    reservedUid: 'u0',
    companionUid: 'u1',
  })
  expect(display(s, 'u1')).toBe('7 피해')
  const before = structuredClone(s)
  const view = live041(s, 'u1', { uid: 'u0', over: 'u1' })
  expect(text(view.rows[0])).toBe('모두에게 5 피해')
  expect(view.target).toBe('적 전체')
  expect(display(s, 'u1', { uid: 'u0' })).not.toContain('7 피해')
  expect(display(s, 'u1')).toBe('7 피해')
  expect(s).toEqual(before)
  const t = play(s, 'u0', { targetUid: 'u1' })
  expect(t.student.block).toBe(7)
  expect(t.hand).toHaveLength(4)
  expect(t.hand).not.toContain('u1')
  expect(t.enemies[0].hp).toBe(s.enemies[0].hp - 5)
  expect(end(s).enemies[0].hp).toBe(s.enemies[0].hp)
  const alt = battle(['TE07', 'TE14+', 'TE17'])
  expect(display(alt, 'u1', { uid: 'u0' })).toContain('모두에게 7 피해')
  expect(display(alt, 'u2', { uid: 'u0' })).toContain('방어 5')
})
test('체력 지불·면제, 부품 선택, 소멸과 사용 불가 사유를 결과와 구별한다', () => {
  const s = battle(['SC05', 'TE_SC', 'TE02', 'TE12', 'SC18'])
  expect(display(s, 'u0', { uid: 'u0', mode: 'free' })).toBe('6 피해')
  expect(display(s, 'u0', { uid: 'u0', mode: 'paid' })).toBe('11 피해 / 체력 −2 · 열 +1')
  expect(live041(s, 'u0', { uid: 'u0', mode: 'paid' }).role).toBe('공격')
  const t = play(s, 'u1')
  expect(display(t, 'u0', { uid: 'u0', mode: 'paid', waive: true })).toBe('6 피해 / 체력 지불 면제')
  expect(display(t, 'u4', { uid: 'u4', waive: true })).toContain('체력 지불 면제')
  expect(live041(s, 'u3', idle).reason).toBe('부품 2개 부족')
  s.student.parts = 2
  expect(display(s, 'u3')).toContain('소멸')
  expect(display(s, 'u2', { uid: 'u2', spend: 2 })).toBe('19 피해 / 부품 2 사용')
  s.student.hp = 2
  expect(display(s)).toBe('6 피해')
  expect(live041(s, 'u4', idle).reason).toBe('체력 3 이상 필요')
})
test('단발·연타의 표시와 화상으로 행동 전에 죽는 적의 예고는 구분한다', () => {
  const s = battle(['SC11'])
  const single = intentCopy(s, s.enemies[0])
  expect(text(single.effects)).toBe('7 피해')
  expect(text(single.effects)).not.toContain(single.h.action)
  expect(strike([6, 6, 6]).text).toBe('6×3 피해')
  const multi = battle(['PE09'], { encounter: 'HUSTLER' })
  expect(text(intentCopy(multi, multi.enemies[0]).effects)).toBe('7×3 피해')
  multi.student.momentum = 2
  expect(display(multi)).toBe('3×3 피해')
  s.enemies[0].hp = 6
  const t = play(s, 'u0')
  const next = intentCopy(t, t.enemies[0])
  expect(next.cancelled).toBe(true)
  expect(text(next.effects)).toContain('취소')
  expect(text(next.warning)).toContain('화상')
})
test('필통 유물은 첫 타 한 번만 소진되고 새 전투에 충전된다', () => {
  const s = battle(['BA01', 'BA01'], { relics: ['R22'] })
  expect(display(s)).toBe('11 피해')
  expect(s.advanced?.usedRelics).toEqual([])
  const t = play(s, 'u0')
  expect(display(t, 'u1')).toBe('7 피해')
  expect(play(t, 'u1').advanced?.usedRelics).toEqual(['R22'])
  expect(createRunBattle(s.runConfig!).advanced?.usedRelics).toEqual([])
})
test('저장한 지불량의 융합 선택과 자동 피해는 주 공격과 한 숫자로 합치지 않는다', () => {
  const s = play(battle(['SC04', 'SC_PE', 'SC20', 'SC11']), 'u0')
  expect(display(s, 'u1', { uid: 'u1', mode: 'heal' })).toBe('9 피해 · 체력 +3')
  expect(display(s, 'u1', { uid: 'u1', mode: 'boost' })).toBe('12 피해')
  const t = play(s, 'u3')
  expect(display(t, 'u2')).toBe('10 피해 / 남은 화상 6 피해')
})
test('E02 구판 실험실은 체력 경계의 피해와 반환 키 세 개를 보존한다', () => {
  for (const hp of [45, 46]) {
    const s = createBattle(labConfig('THRESHOLD', hp))
    const t = play(play(s, s.hand[0], { target: 'e1' }), s.hand[1])
    const result = projectPlay(t, command(t, s.hand[2], { target: 'e1' }))
    expect(Object.keys(result).sort()).toEqual(['blockSpent', 'hits', 'ok'])
    expect(result).toMatchObject({ ok: true, hits: [{ raw: hp === 45 ? 60 : 30, damage: 17 }] })
  }
})

test('졸업일 새벽 80장과 융합 38장의 비용, 역할과 강화 표시가 실제 판정과 일치한다', () => {
  const ids = [...Object.keys(cards07), ...Object.keys(pairs07)].filter((id) => !cards06[id] && !pairs06[id])
  expect(ids).toHaveLength(118)
  for (const id of ids) {
    const c = effectiveCard(id, 0, undefined, runRuleset07)
    expect(cardUI[id], id).toMatchObject({
      cost: c.cost,
      displayName: c.name,
      kind04: { ATTACK: '공격', BLOCK: '방어', SKILL: '보조', BY_MODE: '선택' }[c.kind],
    })
    if (pairs07[id]) expect(cardUI[id].plusFace).toBeNull()
    else expect(cardUI[id].plusFace).not.toEqual(cardUI[id].face)
  }
})
