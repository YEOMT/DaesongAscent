import { describe, expect, test } from 'vitest'
import { cards, upgrades } from '../src/content'
import {
  applyCommand,
  cardDetails,
  cardFace,
  createBattle,
  createRunBattle,
  effectiveCard,
  plan,
  playOptions,
  preview,
  projectPlay,
  replayRunBattle,
  runRuleset,
  validate,
  type Command,
  type CombatState,
  type CombatEvent,
  type RunBattleConfig,
} from '../src/core'
import { setup } from './adapter'
import fixture from '../docs/brief/v0.2-a/fixtures/acceptance.json'

type Play = Extract<Command, { kind: 'PLAY' }>
function lesson(ids: string[], encounter: RunBattleConfig['encounter'] = 'BOOK', upgrade: 0 | 1 = 0) {
  const deck = Array.from({ length: Math.max(ids.length, 5) }, (_, i) => ({
    uid: 'r' + (i + 1),
    id: ids[i] ?? 'BA01',
    upgrade,
  }))
  return createRunBattle({ seed: 0, hp: 80, deck, encounter, reservedUid: 'r1' })
}
function action(s: CombatState, id: string, extra: Partial<Play> = {}): Play {
  const uid = s.hand.find((k) => s.cards[k].id === id)
  if (!uid) throw new Error('손에 없는 카드 ' + id)
  const target = cards[id].target === 'one' || extra.mode === 'convert' ? 'e1' : undefined
  return { kind: 'PLAY', rev: s.rev, uid, ...(target ? { target } : {}), ...extra }
}
function run(s: CombatState, ...steps: (string | Play)[]) {
  const events: CombatEvent[] = []
  const commands: Command[] = []
  for (const step of steps) {
    const command =
      typeof step !== 'string'
        ? step
        : step === 'END'
          ? { kind: 'END_TURN' as const, rev: s.rev }
          : action(s, step)
    const r = applyCommand(s, command)
    if (!r.ok) throw new Error(JSON.stringify(command) + ' ' + r.error)
    events.push(...r.events)
    commands.push(command)
    s = r.state
  }
  return { s, events, commands, hits: events.filter((e) => e.type === 'DAMAGE') }
}

describe('등반 전투의 시작과 명령 재현', () => {
  test('실물 한 장만 예약하고 같은 시드에서 나머지 순서와 강화 상태를 보존', () => {
    const deck = fixture.proposedRun.startDeck.map((id, i) => ({ id, uid: 'r' + i, upgrade: 0 as const }))
    const config = { deck, encounter: 'BOOK' as const, hp: 38, seed: 0xffffffff, reservedUid: 'r7' }
    const start = createRunBattle(config)
    expect(start.ruleset).toBe(runRuleset)
    expect(start.student).toMatchObject({ hp: 38, maxHp: 80, block: 0 })
    expect(start.hand[0]).toBe('r7')
    expect(start.calls).toBe(6)
    expect([...start.hand, ...start.draw].sort()).toEqual(deck.map((c) => c.uid))
    expect(start).toStrictEqual(createRunBattle(config))
    expect(start).toStrictEqual(JSON.parse(JSON.stringify(start)))
    const { commands, s } = run(start, action(start, 'EN06', { mode: 'convert' }), 'END')
    expect(replayRunBattle(config, JSON.parse(JSON.stringify(commands)))).toStrictEqual(s)
    expect(start.hand).toHaveLength(5)
    expect(start.student.hp).toBe(38)
  })
  test('미등록 과목, 중복 실물, 없는 예약, 체력·난수·강화 범위 거부', () => {
    const cfg = lesson(['EN01', 'EN02']).runConfig!
    for (const invalid of [
      { hp: 0 },
      { hp: 81 },
      { hp: 3.5 },
      { seed: -1 },
      { seed: 2 ** 32 },
      { encounter: 'BAD' },
      { reservedUid: 'removed' },
      { deck: cfg.deck.slice(0, 4) },
      { deck: [...cfg.deck, cfg.deck[0]] },
      { deck: [...cfg.deck, { id: 'TE01', uid: 'r6', upgrade: 0 }] },
      { deck: [...cfg.deck, { id: 'BA01', uid: 'r6', upgrade: 2 }] },
    ]) {
      expect(() => createRunBattle({ ...cfg, ...invalid } as RunBattleConfig)).toThrow()
    }
    expect(() => createBattle({ deck: 'EN', encounter: 'EXAM', seed: 0 })).toThrow()
  })
})

describe('U01–06 · 카드 표기와 공개된 즉시 효과', () => {
  test.each(fixture.cards)(
    '$id · 원형, 최대 두 효과와 계산식',
    ({ id, name, kind, cost, target, effectKey }) => {
      expect(cards[id]).toMatchObject({ id, name, kind, cost, target })
      const state = setup({ hand: [id], heat: 1, parts: 2, block: 5, amplifiable: 5 })
      const face = cardFace(state, 'c01', undefined, 'e1')
      expect(face.effects.length).toBeGreaterThan(0)
      expect(face.effects.length).toBeLessThanOrEqual(2)
      const icons: Record<string, string> = {
        guard_if_attack: 'guard',
        guard_or_convert: 'guard+convert',
        delayed_release: 'reserve',
        draw_once: 'draw',
        spike: 'blade',
        land: 'blade',
        launch: 'blade',
      }
      expect(face.effects.map((e) => e.icon).join('+')).toBe(
        effectKey
          .split('+')
          .map((k) => icons[k] ?? k)
          .join('+'),
      )
      expect(face.formula.length).toBeGreaterThan(0)
      expect(cardDetails(id).formula.length).toBeGreaterThan(0)
      expect(face.card.text.length).toBeGreaterThan(0)
      expect(face.card).toEqual(cards[id])
    },
  )
  test('현재 열과 소모량에 따라 사거리, 가열, 냉각과 투석기 수치가 갱신됨', () => {
    const s = setup({ hand: ['SC02', 'SC03', 'TE02', 'SC01'], parts: 2 })
    expect(cardFace(s, 'c01').formula).toBe('5 + 0 × 4 = 5')
    expect(cardFace(s, 'c02').effects[0].value).toBe('6')
    expect(cardFace(s, 'c03').effects[0].value).toBe('11~19')
    expect([0, 1, 2].map((n) => cardFace(s, 'c03', n).effects[0].value)).toEqual(['11', '15', '19'])
    const { s: hot } = run(s, 'SC01')
    expect(cardFace(hot, 'c01').effects[0].value).toBe('9')
    expect(cardFace(hot, 'c02').effects[0].value).toBe('6~11')
    expect(cardFace(hot, 'c02', 0).effects[0].value).toBe('6')
    expect(cardFace(hot, 'c02', 1).effects[0].value).toBe('11')
  })
  test('E02 · 체력 경계와 펌핑을 합산한 표시, 실제 타격과 초과 피해 분리', () => {
    for (const hp of [45, 46]) {
      const { s } = run(setup({ lab: 'THRESHOLD', hp }), 'SC01', 'PE02')
      const c = action(s, 'PE03')
      const face = cardFace(s, c.uid)
      expect(face.effects[0].value).toBe(hp === 45 ? '60' : '30')
      const shown = projectPlay(s, c)
      expect(shown).toMatchObject({
        ok: true,
        hits: [{ raw: hp === 45 ? 60 : 30, damage: 17, overkill: hp === 45 ? 43 : 13 }],
      })
      expect(Object.keys(shown).sort()).toEqual(['blockSpent', 'hits', 'ok'])
      expect(s.rev).toBe(2)
    }
  })
  test('기세와 연타, 상한, 사용한 무료 드로우, 체력 지불과 중첩 잠금', () => {
    const s = setup({
      hand: ['PE04', 'TE04', 'PE01', 'PE02', 'SC01'],
      parts: 4,
      momentum: 3,
      primed: true,
      hp: 5,
      runDrawUsed: true,
    })
    expect(cardFace(s, 'c01').effects[0].value).toBe('20×2')
    expect(cardFace(s, 'c02').effects[1].muted).toBe(true)
    expect(cardFace(s, 'c03').effects[1].muted).toBe(true)
    expect(cardFace(s, 'c04').locked).toBe('CONDITION')
    expect(cardFace(s, 'c05').locked).toBe('HP_COST')
  })
  test('U05 · 방어와 가시 의도는 분리, 조준은 실물·드로우·다음 턴을 공개하지 않는다', () => {
    const { s } = run(createBattle({ seed: 0, deck: 'SC', encounter: 'BOOK' }), 'END', 'END')
    const c = action(s, 'BA03')
    expect(s.enemies[0].block).toBe(10)
    expect(plan(s, s.enemies[0]).hits).toEqual([4, 4])
    const before = structuredClone(s)
    const shown = projectPlay(s, c)
    expect(shown).toMatchObject({ hits: [{ blocked: 4, damage: 0 }] })
    expect(JSON.stringify(shown)).not.toMatch(/hand|draw|uid|seed|calls|incoming|finalHp|rng|discard/)
    expect(s).toStrictEqual(before)
    const { s: after } = run(s, c)
    expect(plan(after, after.enemies[0]).hits).toEqual([0, 4])
    expect(run(after, 'END').s.student.hp).toBe(69)
  })
})

describe('E03 · 유효한 공격 예고와 모드', () => {
  test('EN05는 양수 공격과 살아 있는 복제 의도만 인정하며 승인 시점을 기억', () => {
    for (const [intent, disrupted, amount] of [
      ['noise', false, 4],
      ['noise', true, 0],
      ['echo', false, 4],
    ] as const) {
      const s = lesson(['EN05'], 'BROADCAST')
      const [left, right] = s.enemies
      right.intent = intent
      right.disrupted = disrupted
      if (intent === 'echo') left.intent = 'rush'
      right.hp = 3
      expect(cardFace(s, 'r1', undefined, 'e2').effects[1].muted ?? false).toBe(!amount)
      expect(run(s, action(s, 'EN05', { target: 'e2' })).s.student.block).toBe(amount)
      if (intent === 'echo') {
        left.hp = 0
        left.intent = null
        expect(cardFace(s, 'r1', undefined, 'e2').effects[1].muted).toBe(true)
      }
    }
    expect(run(lesson(['EN05'], 'RUSH'), 'EN05').s.student.block).toBe(0)
    const last = lesson(['EN05'])
    last.enemies[0].hp = 5
    expect(run(last, 'EN05').s.student.block).toBe(0)
  })
  test('EN06 두 모드는 서로 다른 합법 명령이며 실물·비용·사용 1회', () => {
    const s = lesson(['EN06', 'EN02'])
    const keep = action(s, 'EN06', { mode: 'keep' })
    const convert = action(s, 'EN06', { mode: 'convert' })
    expect(playOptions(s, 'r1')).toEqual([keep, convert])
    for (const c of [
      action(s, 'EN06'),
      { ...convert, target: undefined },
      { ...keep, target: 'e1' },
      { ...keep, spend: 0 },
      { ...keep, mode: 'invalid' as const } as unknown as Command,
      action(s, 'EN02', { mode: 'keep' }),
    ]) {
      const before = structuredClone(s)
      expect(applyCommand(s, c)).toMatchObject({ ok: false, state: before, events: [] })
      expect(s).toStrictEqual(before)
    }
    for (const c of [keep, convert]) {
      const { s: after, events } = run(s, c)
      const approved = c.mode === 'convert'
      expect(after.student).toMatchObject({
        energy: 4,
        block: approved ? 1 : 6,
        amplifiable: approved ? 1 : 6,
        momentum: approved ? 1 : 0,
      })
      expect(after.played).toEqual(['r1'])
      expect(events.filter((e) => e.type === 'CARD_PLAYED')).toHaveLength(1)
      expect(run(after, 'END').s.student.hp).toBe(approved ? 74 : 79)
      expect(preview(s, c)).toMatchObject({ ok: true, finalHp: approved ? 74 : 79, dealt: approved ? 8 : 0 })
      expect(projectPlay(s, c)).toMatchObject({ blockSpent: approved ? 5 : 0 })
    }
    expect(run(s, convert, 'EN02').s.student.block).toBe(2)
  })
})

describe('E04 · 빈칸 추론', () => {
  test.each([
    [8, 0, 10],
    [3, 0, 0],
    [8, 1, 0],
    [0, 0, 0],
  ])('방어 %i, 회피 %i이면 반격 %i', (block, dodge, amount) => {
    const s = lesson(['EN07', 'EN07'])
    Object.assign(s.student, { block, dodge })
    const first = run(s, 'EN07').s
    expect(validate(first, action(first, 'EN07'))).toBe('CONDITION')
    const result = run(first, 'END')
    expect(result.s.enemies[0].hp).toBe(32 - amount)
    expect(result.s.student.counter).toBeUndefined()
    expect(result.hits.filter((h) => h.cause === 'counter')).toHaveLength(amount ? 1 : 0)
  })
  test('교란된 0은 넘기고 4를 막으면 반격, 1타 회피는 기회 소모', () => {
    const s = lesson(['EN07', 'BA03', 'BA02'])
    Object.assign(s.enemies[0], { index: 2, intent: 'flip' })
    const { hits } = run(s, 'BA03', 'BA02', 'EN07', 'END')
    expect(hits.map((e) => [e.source, e.damage])).toEqual([
      ['student', 4],
      ['e1', 0],
      ['e1', 0],
      ['student', 10],
    ])
    s.student.dodge = 1
    expect(run(s, 'BA02', 'EN07', 'END').hits.filter((h) => h.cause)).toHaveLength(0)
  })
  test('첫 타 반격으로 적 사망 시 나머지 공격, 턴 갱신, 예약 발동이 모두 중단', () => {
    const s = lesson(['EN07', 'EN08'])
    Object.assign(s.enemies[0], { hp: 10, index: 2, intent: 'flip' })
    const { s: final, hits, events } = run(s, 'EN08', 'EN07', 'END')
    expect(final).toMatchObject({ phase: 'WON', turn: 1 })
    expect(hits).toHaveLength(2)
    expect(hits[1]).toMatchObject({ uid: 'r1', cardId: 'EN07', cause: 'counter', damage: 10 })
    expect(events.filter((e) => e.type === 'BATTLE_ENDED')).toHaveLength(1)
    expect(events.filter((e) => e.type === 'DRAW')).toHaveLength(0)
  })
  test('공격이 없는 턴에는 만료', () => {
    const { s } = run(lesson(['EN07'], 'RUSH'), 'EN07', 'END')
    expect(s.student.counter).toBeUndefined()
  })
})

describe('E05 · 시험 범위 밖 숙어', () => {
  test.each([0, 3, 15])('남은 방어 %i와 강화 상한, 중복 예약 금지', (remaining) => {
    for (const upgrade of [0, 1] as const) {
      const s = lesson(['EN08', 'EN08'], 'RUSH', upgrade)
      Object.assign(s.enemies[0], { index: 1, intent: 'rush' })
      s.student.block = 8 + remaining
      const first = run(s, 'EN08').s
      expect(validate(first, action(first, 'EN08'))).toBe('CONDITION')
      const { s: final, hits } = run(first, 'END')
      const expected = Math.min(remaining, upgrade ? 12 : 8)
      expect(final.enemies[0].hp).toBe(42 - expected)
      expect(final.student.reserve).toBeUndefined()
      expect(hits.filter((h) => h.cause === 'reserve').map((h) => h.damage)).toEqual(
        expected ? [expected] : [],
      )
    }
  })
  test('사망한 지목 대상에게 방어를 지불하지 않고 다른 적에게 옮기지 않는다', () => {
    const s = lesson(['EN08', 'BA01'], 'BROADCAST')
    s.enemies[0].hp = 9
    const result = run(s, 'EN08', 'BA01', 'END')
    expect(result.hits.some((h) => h.cause === 'reserve')).toBe(false)
    expect(result.s.enemies[1].hp).toBe(24)
    expect(result.s.student.reserve).toBeUndefined()
    expect(result.events.find((e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'block')).toMatchObject({
      before: 4,
      after: 0,
    })
  })
  test('이번 적 단계에 획득한 표지 방어가 예약 타격을 막는다', () => {
    const s = lesson(['EN08'])
    Object.assign(s.enemies[0], { index: 1, intent: 'close' })
    const result = run(s, 'EN08', 'END')
    expect(result.hits).toMatchObject([{ cardId: 'EN08', cause: 'reserve', blocked: 8, damage: 0 }])
    expect(result.s.enemies[0].block).toBe(2)
  })
})

describe('E06 · 11종의 +0과 +1이 손패, 상세, 비용과 판정에 함께 반영', () => {
  test.each(Object.entries(fixture.proposedRun.upgradeById))('%s', (id, { stat, from, to }) => {
    expect(Object.hasOwn(upgrades, id)).toBe(true)
    for (const upgrade of [0, 1] as const) {
      const s = lesson([id], 'BOOK', upgrade)
      Object.assign(s.student, { block: 10, amplifiable: 10 })
      const c = action(s, id, id === 'EN06' ? { mode: 'convert' } : {})
      const value = upgrade ? to : from
      const face = cardFace(s, 'r1')
      expect(face.card).toEqual(effectiveCard(id, upgrade))
      expect(face.card).toEqual(cardDetails(id, upgrade).card)
      expect(face.upgradeText).toContain(`${from} → ${to}`)
      const { s: after, events, hits } = run(s, c)
      expect(after.student.energy).toBe(5 - face.card.cost)
      expect(events.find((e) => e.type === 'CARD_PLAYED')).toMatchObject({ upgrade, cardId: id })
      const displayed = face.effects.map((e) => e.value).join(' ')
      switch (stat) {
        case 'cost':
          expect(face.card.cost).toBe(value)
          expect(after.student.block).toBe(20)
          break
        case 'counter':
          expect(after.student.counter?.amount).toBe(value)
          expect(displayed).toContain(String(value))
          break
        case 'cap':
          expect(after.student.reserve?.cap).toBe(value)
          expect(displayed).toContain(String(value))
          break
        case 'block':
          expect(after.student.block).toBe(10 + value)
          expect(displayed).toContain(String(value))
          break
        case 'bonus':
          expect(hits[0].raw).toBe(10 + value)
          expect(displayed).toContain(String(10 + value))
          break
        default:
          expect(hits[0].raw).toBe(value)
          expect(displayed).toContain(String(value))
      }
    }
  })
  test('강화된 방출에도 방어 필요, 증폭 재사용에는 새로운 직접 방어 필요', () => {
    const s = lesson(['EN02', 'EN02', 'EN03', 'BA02'], 'BOOK', 1)
    expect(validate(s, action(s, 'EN03'))).toBe('CONDITION')
    const first = run(s, 'BA02', 'EN02').s
    expect(first.student.block).toBe(22)
    expect(validate(first, action(first, 'EN02'))).toBe('CONDITION')
    expect(run(first, 'EN03').hits[0].raw).toBe(26)
  })
})

describe('B01–02 · 예문 → 고쳐쓰기 → 영작', () => {
  test.each(fixture.proposedRun.exam.cases)(
    '차단 $actualBlocked, 반환 $returned, 영작 $writing',
    ({ actualBlocked, returned, writing }) => {
      const s = lesson(['BA01'], 'EXAM')
      s.student.block = actualBlocked
      const second = run(s, 'END').s
      expect(second.student.hp).toBe(72 + actualBlocked)
      expect(second.enemies[0]).toMatchObject({ note: actualBlocked, intent: 'return' })
      const third = run(second, ...(returned ? ['BA01', 'END'] : ['END'])).s
      expect(plan(third, third.enemies[0]).hits).toEqual([writing])
      const next = run(third, 'END').s
      expect(next.enemies[0]).toMatchObject({ note: 0, intent: 'example' })
    },
  )
  test('예문은 방어량이 아닌 실제 차단량만, 교란과 회피 반영, 반격 직전에 확정', () => {
    const s = lesson(['EN04', 'BA03', 'EN07', 'BA02'], 'EXAM')
    expect(run(s, 'EN04', 'END').s.enemies[0].note).toBe(0)
    expect(run(s, 'BA03', 'BA02', 'END').s.enemies[0].note).toBe(4)
    s.student.block = 17
    const { s: after, events } = run(s, 'EN07', 'END')
    expect(after.enemies[0]).toMatchObject({ note: 8, hp: 86 })
    expect(events.findIndex((e) => e.type === 'NOTE_CHANGED')).toBeLessThan(
      events.findIndex((e) => e.type === 'TRIGGERED'),
    )
  })
  test('첫 공격으로 노트 8을 한 번만 반환, 원래 공격과 별도 타격', () => {
    const s = run(lesson(['BA02', 'BA01', 'BA01'], 'EXAM'), 'BA02', 'END').s
    const first = run(s, 'BA01')
    expect(first.hits.map((e) => e.raw)).toEqual([9, 8])
    expect(first.hits[1]).toMatchObject({ cause: 'return', cycle: 1 })
    expect(first.s.enemies[0]).toMatchObject({ hp: 79, note: 0 })
    expect(run(first.s, 'BA01').hits.map((e) => e.raw)).toEqual([9])
    s.enemies[0].hp = 12
    const finish = run(s, 'BA01')
    expect(finish.s.phase).toBe('WON')
    expect(finish.hits[1]).toMatchObject({ damage: 3, overkill: 5 })
    expect(finish.events.at(-1)).toMatchObject({ type: 'BATTLE_ENDED' })
  })
  test('유지·예약은 반환하지 않으며 전환·방출은 반환, 영작의 뒤늦은 공격은 미반환', () => {
    const s = run(lesson(['EN06', 'EN03', 'BA02', 'EN08', 'BA03'], 'EXAM'), 'BA02', 'END').s
    const keep = run(s, action(s, 'EN06', { mode: 'keep' })).s
    expect(keep.enemies[0].note).toBe(8)
    expect(run(keep, 'EN03').hits.map((h) => h.raw)).toEqual([6, 8])
    expect(run(s, action(s, 'EN06', { mode: 'convert' })).hits.map((h) => h.raw)).toEqual([8, 8])
    const third = run(s, 'EN08', 'END')
    expect(third.hits.map((h) => h.cause)).toEqual(['reserve'])
    expect(third.s.enemies[0].note).toBe(8)
    const after = run(third.s, 'BA03')
    expect(after.hits.map((h) => h.raw)).toEqual([4])
    expect(plan(after.s, after.s.enemies[0]).hits).toEqual([18])
    const disrupted = run(s, 'BA03', 'END').s
    expect(plan(disrupted, disrupted.enemies[0]).hits).toEqual([14])
  })
})
