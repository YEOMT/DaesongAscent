import { expect, test } from 'vitest'
import {
  applyCommand,
  cardFace,
  canHold,
  cards04,
  createRunBattle,
  effectiveCard,
  plan,
  playOptions,
  projectPlay,
  relics04,
  replayRunBattle,
  runRuleset03,
  runRuleset04,
  subjectCatalog,
  upgrades04,
  validate,
  type CombatState,
  type Command,
  type PlayCommand,
  type RunBattleConfig,
} from '../src/core'

function battle(ids: string[], opts: Partial<RunBattleConfig> = {}) {
  const input = ids.slice()
  while (input.length < 5) input.push('BA02')
  const s = createRunBattle({
    ruleset: runRuleset04,
    hp: 80,
    seed: 9,
    subject: 'TE',
    period: 4,
    encounter: 'BOOK',
    deck: input.map((id, i) => ({
      id: id.replace('+', ''),
      uid: 'u' + i,
      upgrade: id.endsWith('+') ? 1 : 0,
    })),
    enrolled: [opts.subject ?? 'TE'],
    ...opts,
  })
  if (input.length > 5 && !opts.reservedUid) {
    s.hand = Object.keys(s.cards).slice(0, 5)
    s.draw = Object.keys(s.cards).slice(5)
  }
  return s
}
function command(s: CombatState, i: number, options: Partial<PlayCommand> = {}) {
  const c = playOptions(s, 'u' + i).find((x) =>
    Object.entries(options).every(([k, v]) => x[k as keyof PlayCommand] === v),
  )
  if (!c) throw new Error('선택 없음 ' + i)
  return c
}
function act(s: CombatState, c: Command) {
  const before = structuredClone(s)
  const preview = c.kind === 'PLAY' ? projectPlay(s, c) : undefined
  const result = applyCommand(s, c)
  expect(s).toEqual(before)
  if (!result.ok) throw new Error(JSON.stringify(c) + ' ' + result.error)
  if (preview?.ok) {
    expect(preview.enemies).toEqual(result.state.enemies)
    expect(preview.student).toEqual(result.state.student)
  }
  const ids = result.events.map((e) => e.eventId)
  expect(ids).not.toContain(undefined)
  expect(new Set(ids).size).toBe(ids.length)
  return result
}
function play(s: CombatState, i: number, options: Partial<PlayCommand> = {}) {
  return act(s, command(s, i, options)).state
}
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev }).state

test('0.4 과목 카드 80종과 강화판을 기본기·융합·오염 및 구판과 구분한다', () => {
  expect(Object.keys(cards04)).toHaveLength(83)
  expect(Object.keys(relics04)).toHaveLength(24)
  expect(Object.keys(subjectCatalog)).toHaveLength(80)
  for (const row of Object.values(subjectCatalog).filter((x) => !x.legacy)) {
    const { id, baseOps, plusOps } = row
    expect(cards04[id].ops).toEqual(baseOps)
    expect(upgrades04[id].ops).toEqual(plusOps)
    expect(effectiveCard(id, 1, undefined, runRuleset04)).toEqual(upgrades04[id])
    const s = battle([id, id + '+', 'BA01'])
    for (const uid of ['u0', 'u1'])
      expect(cardFace(s, uid).summary + cardFace(s, uid).context, id).toBeTruthy()
  }
  expect(() => battle(['TE10'], { ruleset: runRuleset03 })).toThrow()
  expect(() => battle(['TE01'], { ruleset: runRuleset03, relics: ['R07'] })).toThrow()
  expect(() => battle(['TE10'], { relics: ['R07', 'R07'] })).toThrow()
  expect(play(battle(['SC04']), 0).student.heat).toBe(2)
})
test('첫 손에 짝꿍·기본기·일시 오염을 한 장씩 넣고 원래 약속을 재현한다', () => {
  const s = battle(['TE10', 'TE05', 'MED', 'CRAMP', 'TE14', 'TE15', 'TE16', 'BA01'], {
    reservedUid: 'u0',
    companionUid: 'u1',
  })
  expect(s.hand.slice(0, 4)).toEqual(['u0', 'u1', 'u2', 'u7'])
  expect(replayRunBattle(s.runConfig!, [])).toEqual(s)
  expect(battle(['TE02'], { period: 1, reservedUid: 'u0' }).student.parts).toBe(1)
})
test('분리수거 → 캔은 방어·뽑기 다음에 모든 적에게 5. 처리 중인 실물을 다시 뽑지 않는다', () => {
  const s = battle(['TE11', 'TE14', 'TE20', 'BA01', 'TE17', 'BA03'], { encounter: 'GRADING' })
  const c = command(s, 0, { targetUid: 'u1' })
  expect(validate(s, { ...c, spend: 0 })).toBe('CHOICE')
  expect(validate(s, { ...c, targetUid: 'u0' })).toBe('TARGET')
  const { state: t, events } = act(s, c)
  expect(t.hand).toHaveLength(4)
  expect(t.hand).toContain('u5')
  expect(t.discard).toEqual(['u1', 'u0'])
  expect(t.student.block).toBe(7)
  expect(t.enemies.map((e, i) => s.enemies[i].hp - e.hp)).toEqual([5, 5])
  expect(events.filter((e) => e.type === 'TRIGGERED' && e.cause === 'scrap').map((e) => e.target)).toEqual([
    'e1',
    'e2',
  ])
  expect(cardFace(t, 'u2').effects[0].value).toBe('10')
  expect(end(battle(['TE14'])).enemies[0].hp).toBe(32)
  const r = play(battle(['TE11', 'TE14'], { relics: ['R15'] }), 0, { targetUid: 'u1' })
  expect(r.hand).toHaveLength(3)
  expect(r.advanced?.usedRelics).toContain('R15')
  const u = play(battle(['TE07', 'TE17']), 0, { targetUid: 'u1' })
  expect(u.student).toMatchObject({ parts: 2, block: 5, amplifiable: 0 })
})
test('가공한 기본기를 직접 쓴 뒤에만 마감 검사와 가공 유물이 켜진다', () => {
  const s = battle(['TE05', 'BA01', 'TE10', 'TE13', 'TE19', 'BA02', 'BA03'], {
    effects: { energy: 1 },
    relics: ['R14'],
  })
  expect(play(s, 2).enemies[0].hp).toBe(26)
  const t = play(s, 0, { mode: 'process', targetUid: 'u1' })
  expect(cardFace(t, 'u1').effects[0].value).toBe('13')
  expect(playOptions(t, 'u3')).toEqual([])
  expect(playOptions(t, 'u4')).toEqual([])
  expect(cardFace(t, 'u2').active).toBe(false)
  const u = play(t, 1)
  expect(u.hand).toHaveLength(5)
  expect(u.enemies[0].hp).toBe(19)
  expect(cardFace(u, 'u2')).toMatchObject({ active: true, effects: [{ value: '13' }] })
  expect(play(u, 2).enemies[0].hp).toBe(6)
  expect(play(battle(['BA01+', 'TE10']), 0).advanced?.modified).toBeUndefined()
})
test('자동 연필깎이는 한 번 보류 가능하며 설치 즉시 작동. 방어 초기화 전 화상보다 먼저 타격한다', () => {
  const s = battle(['TE12', 'SC11', 'TE18', 'TE12'])
  expect(canHold(s, 'u0')).toBe(true)
  s.student.parts = 4
  const t = play(play(s, 0), 1)
  expect(t.exhaust).toContain('u0')
  expect(cardFace(t, 'u2').effects[0].value).toBe('6×2')
  expect(canHold(t, 'u3')).toBe(false)
  t.student.energy = 1
  expect(validate(t, command(t, 3))).toBe('ENERGY')
  t.student.energy = 2
  expect(validate(t, command(t, 3))).toBe('CONDITION')
  t.enemies[0].block = 5
  const { state: u, events } = act(t, { kind: 'END_TURN', rev: t.rev })
  expect(events.filter((e) => e.type === 'TRIGGERED').map((e) => e.cause)).toEqual(['machine', 'burn'])
  expect(u.enemies[0].hp).toBe(27)
  expect(u.advanced?.machine?.stages).toBe(2)
  expect(end(end(u)).advanced?.machine).toBeUndefined()
})
test('회피 판매는 회피 사건이 아니며 방어 소비 전체 공격은 실제 지출 한 번만 지불한다', () => {
  const s = battle(['EN04', 'EN11'], { relics: ['R09'] })
  const t = play(play(s, 0), 1)
  expect(t.student).toMatchObject({ block: 5, dodge: 0 })
  expect(t.enemies[0].hp).toBe(17)
  expect(end(t).advanced?.usedRelics).not.toContain('R09')
  const r = battle(['EN18'], { encounter: 'GRADING', relics: ['R07', 'R22'] })
  r.student.block = 12
  expect(projectPlay(r, command(r, 0))).toMatchObject({ blockSpent: 10 })
  const u = play(r, 0)
  expect(u.student.block).toBe(7)
  expect(u.enemies.map((e, i) => r.enemies[i].hp - e.hp)).toEqual([14, 10])
})
test('부분 방어도 가시 반격. 중복 준비는 한 번만, 가산은 첫 반격에만 적용한다', () => {
  const s = battle(['EN10', 'EN10', 'EN19'])
  const t = play(play(play(s, 0), 1), 2)
  t.student.block = 1
  expect(end(t).enemies[0].hp).toBe(21)
  const u = battle(['EN16', 'EN10'])
  expect(end(play(play(u, 0), 1)).enemies[0].hp).toBe(20)
  const r = battle(['EN20', 'EN19'], { relics: ['R09'] })
  expect(end(play(play(r, 0), 1)).enemies[0].hp).toBe(10)
})
test('리본과 부채질 15 뒤 체력 3은 화상 처치, 4는 한 점 남기고 공격한다', () => {
  for (const hp of [18, 19]) {
    const s = battle(['SC11', 'SC14'])
    s.enemies[0].hp = hp
    const t = play(play(s, 0), 1)
    expect(t.enemies[0]).toMatchObject({ hp: hp - 15, burn: { amount: 3, turns: 2 } })
    expect(!!plan(t, t.enemies[0]).cancelled).toBe(hp === 18)
    const u = end(t)
    if (hp === 18) {
      expect(u.phase).toBe('WON')
      expect(u.student.hp).toBe(80)
    } else {
      expect(u.enemies[0]).toMatchObject({ hp: 1, burn: { turns: 1 } })
      expect(u.student.hp).toBeLessThan(80)
    }
  }
})
test('약한 화상은 횟수만 갱신. 남은 화상 정산은 빈틈과 펌핑 배율을 다시 받지 않는다', () => {
  const s = battle(['SC11', 'SC13', 'SC20'], { relics: ['R12'] })
  s.enemies[0].hp = 60
  const t = play(play(s, 0), 1)
  expect(t.student.block).toBe(6)
  expect(t.enemies[0].burn).toMatchObject({ amount: 3, turns: 2 })
  t.student.energy = 2
  t.student.primed = true
  t.enemies[0].openingTurns = 1
  const u = play(t, 2)
  expect(u.enemies[0].hp).toBe(17)
  expect(u.enemies[0].burn).toBeUndefined()
})
test('안전 밸브는 SC18 체력·열만 면제. 소비 유물은 실제 자원 사용에 반응한다', () => {
  const s = battle(['TE_SC', 'SC18', 'SC09', 'BA01', 'BA02', 'BA03'], { hp: 2 })
  const t = play(s, 0)
  expect(validate(t, command(t, 1, { waive: false }))).toBe('HP_COST')
  const u = play(t, 1, { waive: true })
  expect(u.student).toMatchObject({ hp: 2, heat: 0 })
  expect(u.enemies[0].hp).toBe(25)
  expect(u.hand).toContain('u5')
  const r = battle(['SC12', 'TE15'], { relics: ['R03', 'R04', 'R10', 'R11', 'R13', 'R16', 'R19'] })
  expect(r.student).toMatchObject({ heat: 1, parts: 1, momentum: 1, block: 5 })
  expect(play(r, 0).enemies[0].hp).toBe(13)
  expect(play(r, 1).student.parts).toBe(1)
  r.student.parts = 2
  expect(projectPlay(r, command(r, 1))).toMatchObject({ partsSpent: 2, student: { parts: 1 } })
})
test('도움닫기·착지 순서에 따라 21 또는 13. 공격 → 사이드 스텝 → 받아치기로 1장과 12 피해', () => {
  const s = battle(['PE05', 'PE04'], { subject: 'PE' })
  expect(play(play(s, 0), 1).enemies[0].hp).toBe(11)
  expect(play(play(s, 1), 0).enemies[0].hp).toBe(19)
  const t = battle(['PE01', 'PE11', 'PE14', 'BA01', 'BA02', 'BA03'], { subject: 'PE' })
  const u = play(play(t, 0), 1)
  expect(u.hand).toContain('u5')
  expect(play(u, 2).enemies[0].hp).toBe(u.enemies[0].hp - 12)
})
test('작전 시간과 공격 유물, 교대·정신력 소진을 같은 카드에서 각각 한 번 처리', () => {
  const s = battle(['PE10', 'PE19'], { relics: ['R17', 'R18', 'R22', 'R23'] })
  s.student.energy = 4
  const t = play(s, 0)
  expect(cardFace(t, 'u1').effects[0].value).toBe('16+12')
  const u = play(t, 1)
  expect(u.student).toMatchObject({ energy: 2, forcedComeback: true, block: 13, attacks: 1 })
  expect(u.enemies[0].hp).toBe(4)
  expect(end(u).student.forcedComeback).toBe(false)
})
test('신규 과목 카드에도 원본 연계와 R06 적용. 사본은 연계의 원본 자격에서 제외', () => {
  const s = battle(['EN10', 'TE20', 'BA03', 'BA01', 'BA02', 'BA03'], {
    enrolled: ['EN', 'TE'],
    period: 27,
    relics: ['R06'],
  })
  expect(s.advanced?.link).toBe('TE_EN')
  const t = play(play(s, 0), 1)
  expect(t.advanced?.usedRelics).toEqual(['R06'])
  expect(t.hand).toContain('u5')
  const config = structuredClone(s.runConfig!)
  config.deck[0].copiedFrom = 'u999'
  expect(createRunBattle(config).advanced?.link).toBeUndefined()
})
test('주어 모드의 확정 종류와 보조 카드를 구별하고 직전 카드 하나만 본다', () => {
  const s = battle(['EN06', 'PE13', 'PE14', 'PE12', 'PE15'], { subject: 'PE' })
  const keep = play(s, 0, { mode: 'keep' })
  const convert = play(s, 0, { mode: 'convert' })
  expect(cardFace(keep, 'u2').effects[0].value).toBe('12')
  expect(cardFace(convert, 'u2').effects[0].value).toBe('6')
  expect(play(convert, 1).student.dodge).toBe(1)
  const prep = play(keep, 3)
  expect(cardFace(prep, 'u2').effects[0].value).toBe('6')
  expect(play(prep, 4).student.momentum).toBe(0)
})
test('추가 뽑기 예약은 전부 막아야 하며 둘째 턴 손패는 9장까지. 지불은 피격이 아니다', () => {
  const s = battle(['EN13', 'TE01', 'EN15', ...Array<string>(8).fill('BA02')], {
    enrolled: ['EN', 'TE'],
    period: 27,
    relics: ['R08', 'R24'],
  })
  const t = end(play(play(s, 0), 2))
  expect(t.hand).toHaveLength(9)
  expect(t.advanced?.usedRelics).toEqual(['R08', 'R24'])
  expect(t.student).toMatchObject({ block: 4, amplifiable: 0 })
  const r = battle(['SC18', 'BA01'], { relics: ['R20', 'R21'] })
  const u = play(play(r, 0), 1)
  expect(u.advanced?.usedRelics).toEqual(['R20'])
  expect(end(u).student.block).toBe(8)
})
