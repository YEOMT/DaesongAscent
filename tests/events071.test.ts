import { it, expect } from 'vitest'
import {
  start071,
  canReselect071,
  start07,
  blankProfile,
  applyRun,
  commandFor,
  advanceRun,
  addCard,
  is071,
  is07,
  makePage,
  nextNodes05,
  publicEvent05,
  samePractice,
  replayRun,
  exportRun,
  allowQuestionFight,
  type Run071,
  type RunAction,
  type EventId071,
  type Room05,
  type SchoolAction,
} from '../src/run'
import { search } from '../scripts/ascent/decide'
import { roll05 } from '../src/run/map05'
import { strictRarity } from '../src/run/reward06'
import { candidates05 } from '../src/run/events05'
import { candidates071, choose071, arrive071, expire071, prospective071 } from '../src/run/events071'
import { unknownWeights05, openSchool05 } from '../src/run/school05'
import { victory05 } from '../src/run/advance05'
import outcomes from '../src/data071/event-outcomes.json'
import rules from '../src/data071/event-rules.json'
import scenes from '../src/data071/event-scenes.json'

function step(s: Run071, action: RunAction) {
  const next = advanceRun(s, action)
  if (!next.ok || !is071(next.state))
    throw Error(
      [s.floor, s.phase, s.room?.eventId, JSON.stringify(action), next.ok ? 'rules' : next.error].join(' '),
    )
  return next.state
}
const school = (
  s: Run071,
  action: SchoolAction['action'],
  fields: Pick<SchoolAction, 'uid' | 'id'> = {},
): SchoolAction => ({ kind: 'SCHOOL', visitId: s.visitId, action, ...fields })
function visit(stage: Run071['stage'] = 2, seed = 2, local = 2) {
  const s = start071(seed, 'story-071', blankProfile('p'))
  s.stage = stage
  s.graph = makePage(seed, stage)
  s.local = local
  const node = s.graph[local - 1].find((n) => n.kind === 'unknown')!
  s.period = s.floor = node.floor
  s.currentNode = node.id
  s.visitId = s.runId + '-' + node.id
  s.path = [...Array(s.floor - 1).fill('x'), node.id]
  s.resolvedPath = Array(local - 1).fill('help')
  s.phase = 'SCHOOL'
  s.resolvedUnknown = 'event'
  s.hp = 60
  s.enrolled = (['MU', 'EN', 'PE', 'MA', 'AR'] as const).slice(0, stage === 4 ? 5 : stage)
  s.currentTeacher = s.subject = s.enrolled.at(-1)
  s.teachers = stage >= 4 ? ['MA', 'AR'] : [s.currentTeacher!]
  if (stage === 5) {
    s.major = 'AR'
    s.bellSubjects = ['MU', 'AR']
  }
  for (const subject of s.enrolled) addCard(s, subject + '01', 'starter')
  s.lastWinTurn = 2
  return s
}
function thread(s: Run071, id: EventId071, flags: string[] = []) {
  const rule = rules.stories[id]
  if ('chain' in rule && rule.kind === 'follow') {
    s.started = true
    s.thread = { chain: rule.chain, stage: s.stage - 1, next: id, flags }
  }
}
function enter(s: Run071, id: EventId071, canFight = false) {
  const r: Room05 = {
    kind: 'event',
    step: 'choose',
    visitId: s.visitId,
    stock: [],
    sold: [],
    targets: [],
    offers: {},
    receipts: [],
    services: [],
  }
  arrive071(s, r, id, canFight)
  s.room = r
  return s
}
it('0.7.0과 0.7.1은 규칙·판본과 연습 모드, 저장 재구성을 분리한다', () => {
  const p = blankProfile('p')
  const old = start07(42, 'same', p),
    current = start071(42, 'same', p)
  expect(is07(current) && is07(old) && !is071(old)).toBe(true)
  expect(current.graph).toEqual(old.graph)
  expect(old).not.toHaveProperty('thread')
  expect(current).toMatchObject({
    catalogVersion: '07.2',
    thread: null,
    hidden: false,
    started: false,
    previousElite: [],
    rareDrought: 0,
    legendaryMiss: 0,
  })
  for (const s of [old, current]) {
    expect(samePractice(s, 'practice').ruleset).toBe(s.ruleset)
    const chosen = advanceRun(s, { kind: 'CHOOSE_SUBJECT', subject: 'MU' })
    if (!chosen.ok) throw Error(chosen.error)
    const started = advanceRun(chosen.state, { kind: 'COMMIT_COURSE', id: 'MU01', tutorial: false })
    if (!started.ok) throw Error(started.error)
    expect(started.state.battle?.ruleset).toBe(s.ruleset)
    expect(replayRun(exportRun(started.state))).toEqual(started.state)
  }
  expect(() => replayRun(exportRun({ ...old, ruleset: current.ruleset }))).toThrow()
})
it('양쪽 모든 유효 분기를 검사하며 금액, 체력, 해금, 강제 손패, 정신력, 방어 상한을 지킨다', () => {
  const s = visit()
  const pool = () => candidates071(s, false).plain
  expect(pool()).toEqual(expect.arrayContaining(['E61', 'E64', 'E72']))
  s.hp = 4
  expect(pool()).not.toContain('E61')
  s.hp = 5
  expect(pool()).toContain('E61')
  s.won = 199
  expect(pool()).not.toContain('E72')
  s.won = 200
  expect(pool()).toContain('E72')
  s.unlockedCardIds = s.unlockedCardIds.filter((id) => strictRarity(id) !== '전설')
  expect(pool()).not.toContain('E64')
  s.pendingEffects = { block: 12 }
  expect(pool()).not.toContain('E65')
  s.pendingEffects = { energy: 2 }
  expect(pool()).not.toContain('E72')
  s.pendingEffects = { hand: 3 }
  expect(pool()).not.toContain('E72')
  s.pendingEffects = { hand: -3 }
  s.reservedUid = s.deck[0].uid
  addCard(s, 'MED', 'E01', 0, { temporary: true })
  expect(pool()).not.toContain('E65')
  s.pendingEffects.hand = -2
  expect(pool()).toContain('E65')
  s.pendingEffects = { block: 19, energy: 3 }
  expect(
    candidates071(s, false, ['E06', 'E10', 'E14', 'E36']).plain.filter((id) => Number(id.slice(1)) < 60),
  ).toEqual(['E10'])
})
it('예약, 히든, 시작, 일반 순서와 14/15·34/35 경계 및 빈 후보를 구분한다', () => {
  const s = visit()
  s.hp = 26
  const g = candidates071(s, false, ['E01', 'E01'])
  expect(g.plain[0]).toBe('E01')
  expect(g.hidden).toEqual(['E93', 'E94', 'E95'])
  expect(choose071(g, 14, 0, 9999)).toBe('E95')
  expect(choose071(g, 15, 34, 0)).toBe(g.start[0])
  expect(choose071(g, 15, 35, 0)).toBe('E01')
  expect(choose071({ ...g, plain: [] }, 15, 35, 0)).toBeNull()
  expect(choose071({ ...g, due: ['E85'] }, 0, 0, 9999)).toBe('E85')
  const last = visit(3)
  expect(candidates071(last, false).hidden).toContain('E96')
  last.lastWinTurn = 3
  expect(candidates071(last, false).hidden).not.toContain('E96')
  last.lastWinTurn = 0
  expect(candidates071(last, false).hidden).not.toContain('E96')
  const fifth = visit(5)
  fifth.floor = fifth.period = 97
  expect(Object.values(candidates071(fifth, true, ['E10'])).flat()).toEqual([])
})
it('물음표는 확정 전 상태를 쓰지 않고 전투 가능성 및 빈 방까지 같은 후보를 사용한다', () => {
  const s = visit(5, 2, 8)
  thread(s, 'E83')
  expect(allowQuestionFight(s.graph, s.currentNode, s.resolvedPath, false)).toBe(true)
  const before = structuredClone(s)
  expect(unknownWeights05(s).battle).toBe(25)
  expect(prospective071(s, true, candidates05(s))).toBe('E83')
  expect(s).toEqual(before)
  const room = openSchool05(s, 'help')
  expect(room.kind).toBe('help')
  expect(s.thread?.next).toBe('E83')
  s.lastUnknown = 'battle'
  expect(unknownWeights05(s).battle).toBeUndefined()
  expect(openSchool05(s, 'event')).toMatchObject({ eventId: 'E83', canFight: false })
  const empty = visit(5)
  empty.seenEvents = Array.from({ length: 96 }, (_, i) => 'E' + String(i + 1).padStart(2, '0'))
  empty.usedServices = ['COPY', 'REMOVE', 'TRANSFORM']
  empty.won = 0
  empty.lastUnknown = 'battle'
  expect(unknownWeights05(empty)).toEqual({ empty: 1 })
})
it('한 판 한 이야기, 한 히든만 보며 다른 장면을 지나가도 예약은 기한까지 남는다', () => {
  let s = enter(visit(1), 'E81')
  expect(publicEvent05(s)).toEqual({ id: 'E81', ...scenes.E81 })
  expect(advanceRun(s, { ...school(s, 'A'), uid: s.deck[0].uid }).ok).toBe(false)
  const previous = commandFor(s, school(s, 'B'))
  s = step(s, school(s, 'B'))
  expect(applyRun(s, previous).ok).toBe(false)
  expect(publicEvent05(s)).toBeNull()
  expect(s.pendingEffects).toEqual({ block: 5 })
  expect(s.thread).toEqual({ chain: 'milk', stage: 1, next: 'E82', flags: [] })
  s = step(s, school(s, 'LEAVE'))
  expect(candidates071(s, false).start).toHaveLength(0)
  const t = visit(2)
  t.started = true
  t.thread = s.thread
  enter(t, 'E94')
  const leave = step(t, school(t, 'LEAVE'))
  expect(leave.thread).toEqual(s.thread)
  expect(leave.hidden).toBe(true)
  expect(candidates071(leave, false).hidden).toEqual([])
  for (const stage of [3, 4, 5] as const) {
    const next = visit(stage)
    next.thread = s.thread
    expire071(next)
    expect(next.thread?.next).toBe(stage === 5 ? undefined : 'E82')
  }
  const follow = visit(3)
  follow.thread = s.thread
  enter(follow, 'E82')
  const named = step(follow, school(follow, 'A'))
  expect(named.thread).toEqual({ chain: 'milk', stage: 3, next: 'E83', flags: ['named'] })
  expect(step(follow, school(follow, 'LEAVE')).thread).toBeNull()
  const first = enter(visit(1), 'E81')
  const pass = step(first, school(first, 'LEAVE'))
  expect(pass).toMatchObject({ thread: null, started: true, seenEvents: ['E81'] })
  expect(step(first, school(first, 'A'))).toMatchObject({
    thread: null,
    hp: 68,
    pendingEffects: { block: 3 },
  })
  const same = visit(2)
  same.thread = { chain: 'shirt', stage: 2, next: 'E85', flags: ['dino'] }
  expect(candidates071(same, false).due).toHaveLength(0)
})
it('97개 결과 모두 유효한 명령으로 계획·확정하며 대상, 원형, 기한과 실제 차이를 보존한다', () => {
  let count = 0
  for (const id of Object.keys(outcomes) as EventId071[])
    for (const choice of ['A', 'B'] as const) {
      const rows: { weight: number; when?: string; ops: (string | number)[][]; after: string }[] =
        outcomes[id][choice]
      for (const [i, row] of rows.entries()) {
        const s = visit(rules.stories[id].stages[0] as Run071['stage'])
        if (id === 'E95') s.hp = 25
        if (id !== 'E93') s.won = 800
        const when = row.when,
          canFight = when === 'canFight'
        thread(s, id, when && !when.startsWith('!') && !canFight ? [when] : [])
        if (!when) {
          const start = rows.slice(0, i).reduce((sum, r) => sum + r.weight, 0)
          for (; s.seed < 10000; s.seed++) {
            const n = roll05(s, '071/' + s.visitId + '/branch/' + choice, 0, 100)
            if (n >= start && n < start + row.weight) break
          }
        }
        expect(Object.values(candidates071(s, canFight)).flat(), id).toContain(id)
        enter(s, id, canFight)
        let t = step(s, school(s, choice))
        expect(t.room?.outcomeId, id).toBe(i)
        expect(t.room?.line).toBe(row.after)
        expect(advanceRun(t, school(t, choice)).ok).toBe(false)
        if (t.phase === 'BATTLE') {
          expect(t.encounter).toBe('MILK071')
        } else {
          if (t.room?.step === 'target') {
            expect(t.hp).toBe(s.hp)
            expect(t.won).toBe(s.won)
            expect(advanceRun(t, school(t, 'TARGET', { uid: 'forged' })).ok).toBe(false)
            t = step(t, school(t, 'TARGET', { uid: t.room.targets[0] }))
          }
          if (t.room?.step === 'award') {
            expect(t.room.stock.length).toBeGreaterThan(0)
            expect(new Set(t.room.stock).size).toBe(t.room.stock.length)
            expect(advanceRun(t, school(t, 'AWARD', { id: 'BA01' })).ok).toBe(false)
            const offered = t.room.stock[0]
            expect(strictRarity(offered)).toBe(row.ops[0][1])
            t = step(t, school(t, 'AWARD', { id: offered }))
            expect(t.deck.at(-1)).toMatchObject({ id: offered, upgrade: 0 })
          }
          expect(t.room).toMatchObject({ paid: true, step: 'receipt' })
          expect(t.eventHistory).toHaveLength(1)
          for (const [op, value] of row.ops) {
            if (op === 'hp') expect(t.hp).toBe(Math.min(80, s.hp + Number(value)))
            if (op === 'won') expect(t.won).toBe(s.won + Number(value))
            if (op === 'focus' || op === 'hand' || op === 'block') expect(t.room?.gain?.[op]).toBe(value)
            if (op === 'blank') expect(t.deck.at(-1)).toMatchObject({ id: 'BLANK', groupId: s.visitId })
            if (op === 'copy') expect(t.deck.at(-1)?.copiedFrom).toBe(t.room?.targetUid)
            if (op === 'relic') {
              expect(t.relics).toHaveLength(1)
              if (value !== 'normal') expect(t.relics[0]).toBe(value)
            }
          }
          expect(step(t, school(t, 'LEAVE')).phase).toBe('MAP')
        }
        count++
      }
    }
  expect(count).toBe(97)
})
it('E94 대상 복구 후 예약을 무료 재지정하고 한 번만 제거하며 첫 손에 두 장을 더한다', () => {
  const s = visit()
  s.eventUid = s.deck[0].uid
  enter(s, 'E94')
  const pending = step(s, school(s, 'B'))
  const resumed: Run071 = JSON.parse(JSON.stringify(pending))
  expect(resumed.room?.targets).toEqual(pending.room?.targets)
  const remove = school(resumed, 'TARGET', { uid: s.eventUid })
  const e = step(resumed, remove)
  expect(e).toMatchObject({ phase: 'RESELECT', pendingEffects: { hand: 2 }, reselectTo: 'SCHOOL' })
  expect(e.deck).toHaveLength(s.deck.length - 1)
  expect(advanceRun(e, remove).ok).toBe(false)
  const ret = step(e, { kind: 'RESERVE', uid: e.deck[0].uid, visitId: e.visitId })
  expect(ret).toMatchObject({ phase: 'SCHOOL', room: { step: 'receipt' }, pendingEffects: { hand: 2 } })
  expect(ret.eventUid).toBe(e.deck[0].uid)
  expect(advanceRun(ret, remove).ok).toBe(false)
})

function milk(canFight: boolean, named = true) {
  const s = visit(5, 2, 8)
  thread(s, 'E83', named ? ['named'] : [])
  s.rareDrought = 3
  s.legendaryMiss = 6
  return enter(s, 'E83', canFight)
}
it('자동·동반·다중 예약은 지워진 슬롯만 복구하고 같은 전투에 한 실물을 두 번 예약하지 않는다', () => {
  for (const slot of ['reservedUid', 'companionUid', 'multi'] as const) {
    const s = visit()
    s.reservedUid = s.deck[0].uid
    s.companionUid = s.deck[1].uid
    s.reservedUids = [s.deck[2].uid, s.deck[3].uid]
    const removed = slot === 'multi' ? s.reservedUids[0] : s[slot]!
    enter(s, 'E94')
    const pending = step(s, school(s, 'B'))
    const reselect = step(pending, school(pending, 'TARGET', { uid: removed }))
    expect(reselect.phase).toBe('RESELECT')
    expect(canReselect071(reselect, s.deck[3].uid)).toBe(false)
    const visitId = s.visitId,
      uid = s.deck[4].uid
    expect(advanceRun(reselect, { kind: 'RESERVE', uid: s.deck[3].uid, visitId }).ok).toBe(false)
    const picked = step(reselect, { kind: 'RESERVE', uid, visitId })
    expect(picked.phase).toBe('SCHOOL')
    expect([picked.reservedUid, picked.companionUid, ...picked.reservedUids]).toEqual(
      s.deck.slice(0, 4).map((c) => (c.uid === removed ? uid : c.uid)),
    )
    expect(step(reselect, { kind: 'PASS', visitId }).phase).toBe('SCHOOL')
  }
})
it('체력은 상한까지 실제 차이만 표시하고 유효한 미강화 원본이 하나이면 자동 지급한다', () => {
  const hurt = visit(1)
  hurt.hp = 78
  enter(hurt, 'E81')
  expect(step(hurt, school(hurt, 'A'))).toMatchObject({ hp: 80, room: { gain: { hp: 2, block: 3 } } })
  const s = visit()
  const first = s.deck.find((c) => c.type === 'subject')!
  first.upgrade = 1
  addCard(s, first.id, 'copy', 0, { copiedFrom: first.uid })
  enter(s, 'E62')
  const auto = step(s, school(s, 'A'))
  expect(auto).toMatchObject({ hp: 55, room: { step: 'receipt', paid: true } })
  expect(auto.deck.filter((c) => c.type === 'subject').map((c) => c.upgrade)).toEqual([1, 1, 0])
})
it('이름표와 첫 손, 전투 불가 시 발자국으로 분기한다', () => {
  for (const named of [false, true]) {
    const s = milk(false, named)
    const t = step(s, school(s, 'A'))
    expect(t.relics).toEqual(['R49'])
    expect(t.pendingEffects).toEqual(named ? {} : { hand: -1 })
    expect(t.thread).toBeNull()
    const blocked = step(s, school(s, 'B'))
    expect(blocked).toMatchObject({
      phase: 'SCHOOL',
      thread: null,
      relics: [],
      pendingEffects: { block: 16, energy: 1 },
    })
    expect(blocked.battle).toBeNull()
  }
})
it('우유전은 한 번만 열리고 승리 후 희귀 카드 거절·선택에 일반 보상과 전설 보정을 섞지 않는다', () => {
  const s = milk(true)
  s.pendingEffects = { block: 4, energy: 2, hand: 1 }
  for (let i = 0; i < 6; i++) addCard(s, 'BA01', 1, 1)
  let t = step(s, school(s, 'B'))
  const start = t
  expect(t).toMatchObject({
    floor: 88,
    phase: 'BATTLE',
    encounter: 'MILK071',
    questionFight: true,
    lastUnknown: 'battle',
    resolvedUnknown: 'battle',
    relics: [],
    pendingEffects: {},
  })
  expect(t.battle?.runConfig).toMatchObject({
    sourceEvent: 'E83',
    visitId: s.visitId,
    rewardIds: t.room?.stock,
  })
  expect(t.battle?.student.block).toBe(4)
  expect(t.battle?.hand).toHaveLength(6)
  expect(publicEvent05(t)).toBeNull()
  while (t.phase === 'BATTLE' && t.rev < 100) {
    const planned = search(t.battle!, false, 20).commands
    if (!planned.length) throw Error('전투 명령 없음')
    for (const command of planned) {
      t = step(t, { kind: 'COMBAT', command })
      if (t.phase !== 'BATTLE') break
    }
  }
  expect(t).toMatchObject({
    phase: 'SCHOOL',
    battle: null,
    room: { step: 'award' },
    relics: ['R49'],
    won: s.won,
    cashGain: 0,
    rareDrought: 3,
    legendaryMiss: 6,
    primaryCursor: s.primaryCursor,
    rewards: [],
    milestones: [],
    offer: null,
  })
  expect(t.eventHistory).toHaveLength(1)
  expect(t.room?.receipts).toHaveLength(2)
  expect(start.room?.receipts).toHaveLength(1)
  expect(start.relics).toEqual([])
  expect(t.room?.stock.map(strictRarity)).toEqual(['희귀', '희귀'])
  expect(t.room?.stock[0].startsWith('AR')).toBe(true)
  expect(t.room?.stock[1].startsWith('AR')).toBe(false)
  for (const accept of [false, true]) {
    const action = accept ? school(t, 'AWARD', { id: t.room!.stock[0] }) : school(t, 'LEAVE')
    const paid = step(t, action)
    expect(paid.deck.length).toBe(s.deck.length + Number(accept))
    expect(paid.eventHistory).toHaveLength(1)
    expect(paid.room?.receipts).toHaveLength(3)
    if (accept) expect(advanceRun(paid, action).ok).toBe(false)
    const map = step(paid, school(paid, 'LEAVE'))
    expect(map.resolvedPath.at(-1)).toBe('battle')
    expect(map.floor).toBe(88)
    expect(map.completed).toHaveLength(1)
    expect(step(map, { kind: 'ENTER', nodeId: nextNodes05(map)[0].id }).floor).toBe(89)
  }
})
it('우유전 패배는 지급 없이 즉시 종료한다', () => {
  const s = milk(true)
  s.hp = 1
  const t = step(s, school(s, 'B'))
  const loss = step(t, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: t.battle!.rev } })
  expect(loss).toMatchObject({
    phase: 'RESULT',
    result: { won: false, source: 'milk071' },
    relics: [],
    won: s.won,
    thread: null,
  })
  expect(advanceRun(loss, school(loss, 'AWARD', { id: t.room!.stock[0] })).ok).toBe(false)
})
it('80층을 넘길 때 희귀·전설 보정을 유지하고 만료된 후속 이야기만 지운다', () => {
  const s = visit(4)
  s.floor = s.period = 80
  s.local = 20
  s.currentNode = s.graph[19][0].id
  s.visitId = s.runId + '-' + s.currentNode
  s.phase = 'BATTLE'
  s.resolvedPath = Array(19).fill('battle')
  s.rareDrought = 3
  s.legendaryMiss = 7
  s.previousElite = ['R01', 'R02']
  delete s.resolvedUnknown
  thread(s, 'E82')
  victory05(s)
  expect(s.phase).toBe('EXAM_GIFT')
  const t = step(s, { kind: 'RELIC', visitId: s.visitId, id: null })
  expect(t).toMatchObject({
    phase: 'MAJOR',
    floor: 81,
    rareDrought: 3,
    legendaryMiss: 7,
    previousElite: ['R01', 'R02'],
    thread: null,
  })
})
