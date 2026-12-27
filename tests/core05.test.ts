import { describe, expect, test } from 'vitest'
import {
  applyCommand,
  battleCard,
  choiceInfo,
  cardDetails,
  cardFace,
  createRunBattle,
  currentIntent,
  effectiveCard,
  face05,
  plan,
  playOptions,
  preview,
  replayRunBattle,
  runRuleset04,
  runRuleset05,
  subjects05,
  validate,
  type CombatState,
  type Command,
  type PlayCommand,
  type RunBattleConfig,
  type Subject,
} from '../src/core'
import { pairs05 } from '../src/content/advanced'
import cards from '../src/data05/cards05.json'
import fusions from '../src/data05/pairs05.json'

function battle(ids: string[], opts: Partial<RunBattleConfig> = {}) {
  const names = ids.slice()
  while (names.length < 5) names.push('BA02')
  const enrolled = opts.enrolled ?? (['KO', 'MU'] as Subject[])
  return createRunBattle({
    ruleset: runRuleset05,
    hp: 80,
    seed: 3,
    period: 60,
    encounter: 'EXAM',
    enrolled,
    subject: enrolled.at(-1),
    deck: names.map((id, i) => ({
      id: id.replace('+', ''),
      uid: 'u' + i,
      upgrade: id.endsWith('+') ? 1 : 0,
    })),
    ...opts,
  })
}
function play(s: CombatState, i: number, fields: Partial<PlayCommand> = {}) {
  const c = playOptions(s, 'u' + i).find((c) =>
    Object.entries(fields).every(([key, val]) => c[key as keyof PlayCommand] === val),
  )
  if (!c) throw Error('선택 없음 ' + i)
  return c
}
function act(s: CombatState, c: Command) {
  const prior = structuredClone(s)
  const step = applyCommand(s, c)
  if (!step.ok) throw Error(JSON.stringify(c) + ' ' + step.error)
  expect(s).toEqual(prior)
  expect(JSON.parse(JSON.stringify(step.state))).toEqual(step.state)
  return step
}
const use = (s: CombatState, i: number, fields?: Partial<PlayCommand>) => act(s, play(s, i, fields)).state
const end = (s: CombatState) => act(s, { kind: 'END_TURN', rev: s.rev }).state
function combo(s: CombatState, ...order: number[]) {
  return order.reduce((before, i) => use(before, i), s)
}
const intent = (s: CombatState) => currentIntent(s, s.enemies[0])
const manuscript = (s: CombatState) => s.advanced?.manuscript

test('신규 40종과 강화판, 융합 9종이 UI 설명·대상·실제 타격과 일치하고 구판에는 들어가지 않는다', () => {
  expect(cards).toHaveLength(40)
  expect(subjects05).toHaveLength(6)
  expect(Object.keys(pairs05)).toHaveLength(15)
  for (const { id } of [...cards, ...fusions]) {
    expect(() => effectiveCard(id, 0, undefined, runRuleset04)).toThrow()
    for (const level of id.includes('_') ? ([0] as const) : ([0, 1] as const)) {
      const s = battle([id + (level ? '+' : '')])
      if (id === 'KO17') s.advanced!.manuscript = { kind: 'BLOCK', value: 8 }
      const meta = cardDetails(id, level, runRuleset05)
      const face = cardFace(s, 'u0')
      expect(face.card.id).toBe(id)
      expect(meta.formula).toBeTruthy()
      expect(face.locked, id).toBeUndefined()
      const shown = face05(s, 'u0')
      const c = play(s, 0)
      const next = act(s, c)
      const raw = next.events.flatMap((e) => (e.type === 'DAMAGE' ? [e.raw] : []))
      expect(raw, id).toEqual([...shown.hits, ...shown.all])
      expect(next.state.student.block, id).toBe(shown.block)
      expect(next.state.played).toEqual(['u0'])
      expect(replayRunBattle(s.runConfig!, id === 'KO17' ? [] : [c])).toEqual(
        id === 'KO17' ? battle([id + (level ? '+' : '')]) : next.state,
      )
    }
  }
})

describe('부록 C 합주', () => {
  function fixture(hp = 26) {
    const s = battle(['BA01', 'BA02', 'KO01', 'EN13', 'MU01'], {
      hp: 18,
      enrolled: ['KO', 'EN', 'MU'],
      link: 'EN_MU',
    })
    s.enemies[0].intent = 'ensemble'
    s.enemies[0].index = 2
    s.enemies[0].hp = hp
    s.turn = 3
    return s
  }
  test('같은 카드 네 장을 다르게 내면 방어·적 타수·승패가 바뀐다', () => {
    const base = combo(fixture(), 0, 2)
    expect(base.enemies[0].hp).toBe(11)
    expect(intent(base)).toEqual({ hits: [6, 6, 6], block: 0, cancelled: false, heavy: true })
    const risky = combo(base, 4, 3)
    expect(risky.student.block).toBe(6)
    expect(risky.enemies[0].hp).toBe(1)
    expect(intent(risky).hits).toEqual([6, 6, 6, 6])
    expect(end(risky).phase).toBe('LOST')
    const safe = combo(base, 3, 4)
    expect(safe.student.block).toBe(12)
    expect(safe.enemies[0].hp).toBe(5)
    expect(intent(safe).hits).toEqual([6, 6])
    expect(end(safe).student.hp).toBe(18)
    expect(combo(fixture(25), 0, 2, 4).phase).toBe('WON')
  })
  test('실제 엔진으로 134개 순서 전수 비교', () => {
    const totals = [0, 0, 0, 0, 0, 0]
    let best = 0,
      protectedBest = 0
    function search(s: CombatState) {
      totals[s.played.length]++
      const damage = 26 - s.enemies[0].hp
      best = Math.max(best, damage)
      const result = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
      if (result.state.student.hp === 18) protectedBest = Math.max(protectedBest, damage)
      for (const c of playOptions(s)) {
        const r = applyCommand(s, c)
        if (r.ok) search(r.state)
      }
    }
    search(fixture())
    expect(totals).toEqual([1, 5, 20, 60, 48, 0])
    expect([best, protectedBest]).toEqual([25, 21])
  })
})

test('원고는 직접 고정 한 줄만 보며 적 방어·빈틈·펌핑·가공을 구분한다', () => {
  const s = battle(['BA01+', 'KO01', 'KO02', 'PE04', 'KO05'])
  s.cards.u0.processed = 6
  s.enemies[0].openingTurns = 1
  s.enemies[0].block = 7
  s.student.primed = true
  const written = use(s, 0)
  expect(manuscript(written)).toEqual({ kind: 'ATTACK', value: 16 })
  expect(face05(written, 'u1').hits).toEqual([16])
  expect(manuscript(use(written, 4))).toEqual(manuscript(written))
  expect(manuscript(use(written, 2))).toBeUndefined()
  expect(manuscript(use(written, 3))).toEqual(manuscript(written))
  const blocked = battle(['KO17'])
  expect(validate(blocked, play(blocked, 0))).toBe('CONDITION')
})
test('보관 직후에는 덮어쓰지 않고 다음 턴에만 보너스, 일기는 한 턴만 남는다', () => {
  const s = battle(['KO03', 'KO06', 'KO04', 'KO01', 'BA02'])
  const saved = use(s, 0)
  expect(saved.cards.u1.held).toBe(true)
  expect(face05(saved, 'u1').hits).toEqual([6])
  expect(manuscript(use(saved, 2))).toEqual({ kind: 'BLOCK', value: 5, saved: 'pending' })
  const spent = use(saved, 3)
  expect(manuscript(spent)).toBeUndefined()
  expect(spent.cards.u1.held).toBeUndefined()
  const next = end(saved)
  expect(next.hand[0]).toBe('u1')
  expect(next.hand).toHaveLength(5)
  expect(face05(next, 'u1').hits).toEqual([13])
  expect(manuscript(use(next, 1))).toBeUndefined()
  expect(manuscript(end(next))).toBeUndefined()
})
test('원고 공격 모드는 원고가 있을 때만 유효하고, 지운 뒤 역할만 판정한다', () => {
  const s = battle(['KO19', 'KO04'])
  expect(playOptions(s, 'u0')).toHaveLength(1)
  expect(use(s, 0).student.block).toBe(7)
  expect(validate(s, { ...play(s, 0), mode: 'convert', target: 'e1' })).toBe('CHOICE')
  const ready = use(s, 1)
  expect(use(ready, 0, { mode: 'keep' }).student.block).toBe(12)
  expect(use(ready, 0, { mode: 'convert' }).enemies[0].hp).toBe(126)
})
test('쉼표는 두 장에서만 발동해 다음 턴 정신력·뽑기와 방어를 지급한다', () => {
  const s = battle(['MU05', 'MU02', 'MU04', 'BA02', 'BA02', 'BA01'], {
    reservedUids: ['u0', 'u1', 'u2'],
    relics: ['R29'],
  })
  const paused = combo(s, 0, 1)
  expect(paused.advanced?.rest).toEqual({ draw: 1, energy: 1 })
  const next = end(paused)
  expect(next.student.energy).toBe(6)
  expect(next.hand).toHaveLength(6)
  expect(next.student.block).toBe(6)
  const continued = use(paused, 2)
  expect(continued.advanced?.rest).toBeUndefined()
  expect(end(continued).student.energy).toBe(5)
  expect(end(continued).hand).toHaveLength(5)
})
test('셋째 공격과 연타, 둘째 박자에서 회피, 다음 직접 공격 첫 타', () => {
  const s = battle(['MU06', 'MU03', 'MU11', 'MU13', 'MU15'], { relics: ['R28'] })
  const guard = use(s, 0)
  expect(face05(guard, 'u1').hits).toEqual([13])
  expect(end(use(guard, 3)).student.hp).toBe(80)
  const ready = use(guard, 1)
  expect(face05(ready, 'u2').hits).toEqual([10, 6, 6])
  const next = act(ready, play(ready, 2))
  expect(next.state.played).toHaveLength(3)
  expect(next.events.filter((e) => e.type === 'DAMAGE').map((e) => e.raw)).toEqual([10, 6, 6])
})
test('리코더는 대상에 먼저, 이후 생존한 적 전원에 한 번씩 타격한다', () => {
  const s = battle(['MU15', 'MU02', 'MU01'], { period: 14, encounter: 'BROADCAST' })
  const ready = combo(s, 0, 1)
  const result = act(ready, play(ready, 2, { target: 'e2' }))
  expect(result.events.flatMap((e) => (e.type === 'DAMAGE' ? [[e.target, e.raw]] : []))).toEqual([
    ['e2', 6],
    ['e1', 4],
    ['e2', 4],
  ])
  expect(result.state.student.attacks).toBe(2)
})
test('오역 정정과 전교 방송 사고는 추가 타격이 있을 때만 적 하나를 지목한다', () => {
  const s = battle(['KO04', 'KO_EN', 'MU14+', 'BA01'], { period: 14, encounter: 'BROADCAST' })
  expect(battleCard(s, 'u1')).toMatchObject({ kind: 'BLOCK', target: 'self' })
  expect(use(s, 1).student.block).toBe(8)
  expect(validate(s, { ...play(s, 1), target: 'e1' })).toBe('TARGET')
  expect(battleCard(s, 'u2').target).toBe('all')
  expect(battleCard(use(s, 3), 'u2').target).toBe('all')
  expect(validate(s, { ...play(s, 2), target: 'e2' })).toBe('TARGET')
  const next = use(s, 0)
  for (const uid of ['u1', 'u2']) {
    expect(battleCard(next, uid)).toMatchObject({ kind: 'ATTACK', target: 'one' })
    expect(validate(next, { kind: 'PLAY', rev: next.rev, uid })).toBe('TARGET')
    expect(playOptions(next, uid).map((c) => c.target)).toEqual(['e1', 'e2'])
  }
  const translated = use(next, 1, { target: 'e2' })
  expect(translated.student.block).toBe(8)
  expect(translated.enemies[1].hp).toBe(next.enemies[1].hp - 12)
  expect(manuscript(translated)).toBeUndefined()
  expect(battleCard(translated, 'u2').target).toBe('all')
  const broadcast = act(next, play(next, 2, { target: 'e2' }))
  expect(broadcast.events.flatMap((e) => (e.type === 'DAMAGE' ? [[e.target, e.raw]] : []))).toEqual([
    ['e1', 9],
    ['e2', 9],
    ['e2', 14],
  ])
})
test('앙코르의 손패 지정은 셋째에만 요구한다', () => {
  const s = battle(['MU15', 'MU02', 'MU20', 'KO04', 'KO06'])
  expect(play(s, 2).targetUid).toBeUndefined()
  const ready = combo(s, 0, 1)
  expect(validate(ready, { kind: 'PLAY', rev: ready.rev, uid: 'u2' })).toBe('TARGET')
  expect(
    playOptions(ready, 'u2')
      .map((c) => c.targetUid)
      .sort(),
  ).toEqual(['u3', 'u4'])
  const empty = combo(battle(['MU15', 'MU02', 'MU20', 'CRAMP', 'CRAMP']), 0, 1)
  expect(battleCard(empty, 'u2').target).toBe('self')
  expect(use(empty, 2).advanced?.nextEnergy).toBe(1)
  const next = end(use(ready, 2, { targetUid: 'u3' }))
  expect(next.hand[0]).toBe('u3')
  expect(next.exhaust).toContain('u2')
  expect(next.student.energy).toBe(6)
})
test('첫해와 다음 주기의 두 교사. 빈 첫 턴, 역할 변경, 익숙한 역할 반복, 응용 예고', () => {
  for (const [floor, success, fail, n] of [
    [20, 8, 16, 4],
    [40, 10, 20, 5],
    [60, 12, 26, 6],
  ] as const) {
    const start = battle(['BA02', 'BA01'], { enrolled: ['KO'], period: floor })
    expect(start.enemies[0].maxHp).toBe(floor === 20 ? 116 : floor === 40 ? 132 : 150)
    const noCards = end(start)
    expect(intent(use(noCards, 0)).cancelled).toBe(true)
    const edit = end(use(start, 1))
    expect(intent(use(edit, 0)).cancelled).toBe(true)
    expect(intent(use(edit, 1)).block).toBe(8)
    expect(intent(end(use(edit, 0))).hits).toEqual([success])
    expect(intent(end(edit)).hits).toEqual([fail])
    expect(end(end(edit)).enemies[0].recordedKind).toBeUndefined()
    const music = battle(['BA02', 'BA01'], { enrolled: ['MU'], period: floor })
    music.enemies[0].hp = music.enemies[0].maxHp / 2
    const lead = end(use(music, 1))
    expect(intent(lead).hits).toEqual([4, 4])
    const finish = end(lead)
    expect(intent(finish).hits).toEqual([n, n, n])
    expect(intent(end(end(finish))).hits).toEqual(floor === 20 ? [4, 4] : [5, 5])
  }
})
test('60층 네 교사 응용과 지지대에 주는 한 장당 기본기 추가 피해', () => {
  for (const id of ['EN', 'SC', 'PE', 'TE'] as const) {
    const first = battle(['BA01', 'KO01'], { enrolled: [id] })
    expect(first.enemies[0].application).toBe(true)
    const second = end(first)
    if (id === 'PE') expect(intent(second).hits).toEqual([9, 9])
    if (id === 'TE') {
      expect(second.enemies[1].hp).toBe(14)
      expect(cardFace(second, 'u0', undefined, 'e2').effects[0].value).toBe('10')
      expect(choiceInfo(second, 'u0', undefined, undefined, 'e2').damage).toBe(10)
      expect(use(second, 0, { target: 'e2' }).enemies[1].hp).toBe(4)
    }
  }
})
test('막차 할증과 빈쿠션은 카드 장수만 반영하고 미리보기는 원본을 바꾸지 않는다', () => {
  const ids = ['KO13', 'MU15', 'MU15', 'MU15', 'MU15']
  const taxi = end(battle(ids, { period: 46, encounter: 'TAXI' }))
  expect(intent(taxi).hits).toEqual([12])
  const ready = combo(taxi, 1, 2)
  preview(ready, play(ready, 3))
  expect(intent(ready).hits).toEqual([12])
  expect(intent(combo(ready, 3, 4, 0)).hits).toEqual([24])
  const table = battle(ids, { period: 54, encounter: 'HUSTLER' })
  expect(intent(use(table, 0)).hits).toEqual([7, 7])
  expect(plan(combo(table, 0, 1, 2), table.enemies[0]).hits).toEqual([7])
})
test('신규 연계 아홉 종류가 조건을 충족하면 한 번만 발동한다', () => {
  const cases: [string, string[], number[]][] = [
    ['KO_EN', ['EN09', 'KO05'], [0, 1]],
    ['KO_SC', ['SC01', 'BA01', 'KO01'], [0, 1, 2]],
    ['KO_TE', ['TE05', 'BA01', 'KO01'], [0, 1]],
    ['KO_PE', ['BA01', 'KO01', 'PE01'], [0, 1]],
    ['EN_MU', ['MU15', 'MU04', 'EN09'], [0, 1, 2]],
    ['SC_MU', ['SC01', 'MU04', 'MU01'], [0, 1, 2]],
    ['TE_MU', ['TE01', 'MU04', 'TE02'], [0, 1, 2]],
    ['PE_MU', ['MU15', 'PE01', 'MU01'], [0, 1, 2]],
    ['KO_MU', ['MU15', 'BA01', 'KO01'], [0, 1, 2]],
  ]
  for (const [link, ids, order] of cases) {
    const enrolled = pairs05[link].subjects as Subject[]
    let s = battle(ids, { enrolled, link })
    let count = 0
    for (const i of order) {
      const c = play(
        s,
        i,
        link === 'KO_TE' && i === 0
          ? { mode: 'process', targetUid: 'u1' }
          : link === 'TE_MU' && i === 2
            ? { spend: 1 }
            : {},
      )
      const result = act(s, c)
      count += result.events.filter((e) => e.type === 'ADVANCED' && e.effect === link).length
      s = result.state
    }
    expect(count, link).toBe(1)
    expect(s.advanced?.linkUsed).toBe(true)
  }
})
test('완전 방어마다 듣기평가 반격, 오르골은 다음 턴 같은 대상만 겨눈다', () => {
  const s = battle(['EN_MU', 'TE_MU', 'BA02'])
  s.enemies[0].intent = 'lead'
  s.enemies[0].index = 1
  s.student.parts = 1
  const ready = combo(s, 0, 1)
  const result = act(ready, { kind: 'END_TURN', rev: ready.rev })
  expect(result.events.flatMap((e) => (e.type === 'DAMAGE' && e.cause ? [e.cardId] : []))).toEqual([
    'EN_MU',
    'EN_MU',
    'TE_MU',
    'TE_MU',
  ])
  expect(result.state.played).toHaveLength(0)
})
test('유물은 발동 뒤 한 전투 동안 소모되고 직접 보관을 우선한다', () => {
  const s = battle(['BA01', 'KO02', 'MU02', 'KO03', 'KO04'], { relics: ['R25', 'R26', 'R27', 'R30'] })
  const next = combo(s, 0, 1, 2)
  expect(next.advanced?.usedRelics).toEqual(['R25', 'R26', 'R30'])
  expect(next.student.block).toBe(22)
  const auto = end(next)
  expect(auto.student.energy).toBe(6)
  expect(auto.advanced?.usedRelics).toContain('R27')
  expect(manuscript(auto)?.saved).toBe('stored')
  const manual = end(use(s, 3))
  expect(manual.advanced?.usedRelics).not.toContain('R27')
  expect(manuscript(manual)?.saved).toBe('stored')
})
