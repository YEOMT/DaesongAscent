import { describe, it, expect } from 'vitest'
import { applyCommand, createRunBattle, currentIntent, examHint08, type CombatState } from '../src/core'
import learning from '../src/data08/learning.json'
import { start08, start071, advanceRun, commandFor, applyRun, samePractice } from '../src/run/engine'
import { victory05 } from '../src/run/advance05'
import { openSchool05, unknownWeights05 } from '../src/run/school05'
import { riskCandidates08, record08 } from '../src/run/events08'
import { addCard } from '../src/run/term'
import { blankProfile, openedAt } from '../src/run/profile'
import { blankStudy08, due08 } from '../src/run/study08'
import { starters08 } from '../src/run/unlock08'
import { candidates08, makePage08, guaranteedNormal08 } from '../src/run/map08'
import { nextNodes05 } from '../src/run/map05'
import { beginDual } from '../src/run/festival'
import { majorOptions } from '../src/run/major07'
import { strictRarity } from '../src/run/reward06'
import {
  is08,
  rules08,
  rules071,
  subjects07,
  type Run08,
  type RunAction,
  type Subject07,
  type EventId08,
  type Room05,
} from '../src/run/types'
import type { SchoolAction } from '../src/run/school'

const blank = blankProfile('test08')
const studied = { ...blank, study: { ...blankStudy08(), owned: learning.nodes.map((n) => n.id) } }
function go(s: Run08, action: RunAction) {
  const next = advanceRun(s, action)
  if (!next.ok) throw Error(s.phase + ' ' + action.kind + ' ' + JSON.stringify(action) + ' ' + next.error)
  if (!is08(next.state)) throw Error('판본이 바뀌었습니다.')
  return next.state
}
function first(seed = 3) {
  let s = start08(seed, 'first', blank)
  s = go(s, { kind: 'CHOOSE_SUBJECT', subject: s.candidates[0] })
  return go(s, { kind: 'COMMIT_COURSE', id: s.starterChoices![0], tutorial: false })
}
function room(kind: Room05['kind'] = 'infirmary', id?: EventId08) {
  const s = first()
  const n = s.graph[2].find((n) => n.kind === 'unknown')!
  s.floor = s.period = s.local = 3
  s.hp = 54
  s.won = 1000
  s.phase = 'SCHOOL'
  s.battle = null
  s.path.push(s.graph[1][1].id, n.id)
  s.resolvedPath = ['intro', 'shop']
  s.resolvedUnknown = 'event'
  s.currentNode = n.id
  s.visitId = s.runId + '-' + n.id
  s.room = openSchool05(s, kind === 'event' ? 'empty' : kind)
  if (id) {
    s.room.kind = 'event'
    s.room.eventId = id
    s.seenEvents.push(id)
  }
  return s
}
function school(
  s: Run08,
  action: SchoolAction['action'],
  extras: Pick<SchoolAction, 'uid' | 'id'> = {},
): SchoolAction {
  return { kind: 'SCHOOL', action, visitId: s.visitId, ...extras }
}
function nextOrdinary(s: Run08) {
  s = go(s, school(s, 'LEAVE'))
  return go(s, { kind: 'ENTER', nodeId: nextNodes05(s)[0].id })
}
const skip = (s: Run08) => go(s, { kind: 'REWARD', offerId: s.offer!.id, card: null })
describe('신판 첫 수강과 교과 풀', () => {
  it('세 지도 핀 미리보기, 취소, 첫 수업, BOOK, 물리 카드 예약은 같은 갈래를 쓴다', () => {
    const base = start08(882, 'test08', blank)
    expect(base.path).toEqual([])
    expect(base.graph).toEqual(makePage08(base.seed, 1))
    expect(nextNodes05(base).map((n) => n.subject)).toEqual(base.candidates)
    expect(base.unlock08.subjects).toEqual(['KO', 'EN', 'MA', 'SC', 'PE'])
    expect(base.won).toBe(300)
    expect(advanceRun(base, { kind: 'CHOOSE_SUBJECT', subject: 'TE' }).ok).toBe(false)
    expect(advanceRun(base, { kind: 'ENTER', nodeId: base.graph[0][2].id }).ok).toBe(false)
    for (const [i, subject] of base.candidates.entries()) {
      const pin = base.graph[0][i]
      const candidate = go(base, { kind: 'CHOOSE_SUBJECT', subject })
      const back = go(candidate, { kind: 'BACK_COURSE' })
      expect(back.graph).toEqual(base.graph)
      expect(back.path).toEqual([])
      expect(back.enrolled).toEqual([])
      expect(advanceRun(candidate, { kind: 'COMMIT_COURSE', id: 'SO01', tutorial: false }).ok).toBe(false)
      for (const id of candidate.starterChoices!) {
        let s = go(candidate, { kind: 'COMMIT_COURSE', id, tutorial: true })
        expect(s.currentNode).toBe(pin.id)
        expect(s.phase).toBe('TUTORIAL')
        s = go(s, { kind: 'READY' })
        expect(s).toMatchObject({
          path: [pin.id],
          phase: 'BATTLE',
          encounter: 'BOOK',
          stats: { battles: 1 },
          enrolled: [subject],
          deck: expect.any(Array),
        })
        expect(s.deck).toHaveLength(8)
        expect(s.battle!.hand).toContain(s.starterUid)
        expect(s.battle!.student.energy).toBe(3)
        victory05(s)
        expect(new Set(s.offer!.cards).size).toBe(3)
        expect(nextNodes05(skip(s)).map((n) => n.id)).toEqual(pin.next)
      }
    }
  })
  it('기존 XP와 발견, 우선 노출은 무관하다. 학습한 시작 유물은 소지품 한 개만 허용한다', () => {
    const xp = { ...blank.xp, EN: 18 }
    const historical = { ...blank, xp, newlyAvailable: openedAt(xp, 'EN') }
    expect(start08(88, 'same', historical)).toEqual(start08(88, 'same', blank))
    let s = start08(88, 'same', studied)
    expect(samePractice(s, 'other').unlock08).toEqual(s.unlock08)
    s = go(s, { kind: 'CHOOSE_SUBJECT', subject: s.candidates[2] })
    s = go(s, { kind: 'COMMIT_COURSE', id: s.starterChoices![0], tutorial: false })
    expect(s.startRelic08).toBe(true)
    expect(s.relicOffer).toHaveLength(4)
    expect(advanceRun(s, { kind: 'RELIC', id: null, visitId: s.visitId }).ok).toBe(false)
    const id = s.relicOffer[0]
    s = go(s, { kind: 'RELIC', id, visitId: s.visitId })
    expect(s.relics).toEqual([id])
    expect(s.battle!.student.energy).toBe(6)
    expect(s.path).toEqual([s.graph[0][2].id])
  })
  it('선택 가능 7과목 모든 부분집합에서 1/21/41/61층 후보와 세 시작 카드를 충족한다', () => {
    const initial = first().unlock08.subjects
    for (let mask = 0; mask < 128; mask++) {
      const unlocked = [
        ...initial,
        ...subjects07.filter((k) => !initial.includes(k)).filter((_, i) => mask & (1 << i)),
      ]
      const taken: Subject07[] = []
      for (let stage = 1; stage <= 4; stage++) {
        const options = candidates08(mask, stage, unlocked, taken)
        expect(new Set(options).size).toBe(Math.min(3, unlocked.length - taken.length))
        expect(
          options.every(
            (k) => unlocked.includes(k) && !taken.includes(k) && new Set(starters08(k)).size === 3,
          ),
        ).toBe(true)
        taken.push(...options.slice(0, stage === 4 ? 2 : 1))
      }
      expect(candidates08(mask, 5, unlocked, taken)).toEqual([])
    }
  })
  it('61층 교체가 같은 UID에 겹치면 양쪽 모두 거절하고 다른 UID이면 두 원본을 예약한다', () => {
    let s = first()
    s.stage = 4
    s.floor = s.period = 61
    s.battle = null
    s.enrolled = s.unlock08.subjects.slice(0, 3)
    s.candidates = candidates08(s.seed, s.stage, s.unlock08.subjects, s.enrolled)
    s.graph = makePage08(s.seed, 4)
    beginDual(s)
    const [a, b] = s.candidates
    expect(advanceRun(s, { kind: 'TOGGLE_SUBJECT', subject: 'TE' }).ok).toBe(false)
    for (const subject of [a, b]) s = go(s, { kind: 'TOGGLE_SUBJECT', subject })
    const replace = s.deck[0].uid
    const one = { uid: s.dual!.offers[a]![0].uid, replace },
      two = { uid: s.dual!.offers[b]![1].uid, replace }
    s = go(s, { kind: 'PICK_DUAL', subject: a, ...one })
    expect(advanceRun(s, { kind: 'PICK_DUAL', subject: b, ...two }).ok).toBe(false)
    expect(advanceRun(s, { kind: 'COMMIT_DUAL', picks: { [a]: one, [b]: two } }).ok).toBe(false)
    s = go(s, { kind: 'COMMIT_DUAL', picks: { [a]: one, [b]: { ...two, replace: s.deck[1].uid } } })
    expect(s.battle!.hand).toEqual(expect.arrayContaining([one.uid, two.uid]))
    victory05(s)
    expect(new Set(s.reward61!.cards.map((c) => c.subject))).toEqual(new Set([a, b]))
    expect(s.reward61!.cards.every((c) => s.unlock08.cards.includes(c.id))).toBe(true)
    expect(majorOptions(s, a)).toMatchObject({ intern: true, contest: false })
  })
})
describe('사건은 실제 대가를 치른 뒤 한 번만 기록한다', () => {
  it('E97A 취소·체력 하한·UID·명령 재사용 및 지급 시점', () => {
    const original = room('event', 'E97')
    expect(advanceRun({ ...original, hp: 6 }, school(original, 'A')).ok).toBe(false)
    let s = go({ ...original, hp: 7 }, school(original, 'A'))
    const uid = s.room!.targets[0]
    const back = go(s, school(s, 'CANCEL'))
    expect(back.deck).toEqual(original.deck)
    expect(back.hp).toBe(7)
    expect(back.ledger).toEqual([])
    expect(advanceRun(s, school(s, 'TARGET', { uid: 'unknown' })).ok).toBe(false)
    const charge = commandFor(s, school(s, 'TARGET', { uid }))
    s = go(s, charge)
    expect(s.hp).toBe(1)
    expect(s.deck.find((c) => c.uid === uid)?.upgrade).toBe(1)
    expect(s.ledger).toEqual([{ type: 'riskPaid', eventId: 'E97', floor: 3 }])
    expect(applyRun(s, charge).ok).toBe(false)
    expect(advanceRun(s, school(s, 'TARGET', { uid })).ok).toBe(false)
  })
  it('E97B 모든 적이 방어 5를 받고 승리 후 일반 보상과 사건 선택을 각각 한 번만 연다', () => {
    let s = room('event', 'E97')
    s = nextOrdinary(go(s, school(s, 'B')))
    expect(s.battle!.enemies.every((e) => e.block >= 5)).toBe(true)
    expect(s.ledger).toEqual([])
    victory05(s)
    expect(s.ledger).toEqual([{ type: 'riskPaid', eventId: 'E97', floor: 3 }])
    const first = s.offer!.id
    s = skip(s)
    expect(s.extraReward08).toBe(true)
    expect(s.offer!.cards.every((c) => s.unlock08.cards.includes(c))).toBe(true)
    expect(advanceRun(s, { kind: 'REWARD', offerId: first, card: null }).ok).toBe(false)
    const count = s.deck.length
    s = go(s, { kind: 'REWARD', offerId: s.offer!.id, card: s.offer!.cards[0] })
    expect(s.phase).toBe('MAP')
    expect(s.deck.length).toBe(count + 1)
    expect(s.ledger).toHaveLength(1)
  })
  it('E98 실회복과 지불, 다음 전투 첫 손패 임시 오염이 들어온 뒤 정산', () => {
    let s = room('event', 'E98')
    expect(go({ ...s, hp: 74 }, school(s, 'A'))).toMatchObject({ hp: 80, won: 600, ledger: [] })
    const poor = { ...s, won: 399 }
    expect(advanceRun(poor, school(poor, 'A')).ok).toBe(false)
    s = go(s, school(s, 'B'))
    expect(s).toMatchObject({ hp: 54, won: 1500, ledger: [] })
    s = nextOrdinary(s)
    const debt = s.deck.find((c) => c.id === 'MED' && c.temporary)!
    expect(s.battle!.hand).toContain(debt.uid)
    expect(s.ledger).toEqual([{ type: 'riskPaid', eventId: 'E98', floor: 3 }])
    victory05(s)
    expect(s.deck.some((c) => c.temporary)).toBe(false)
    expect(s.ledger).toHaveLength(1)
  })
  it('E99 원본 복사와 오염, 일반 교체 선택 취소·잠금 차단', () => {
    let s = room('event', 'E99')
    const copy = go(s, school(s, 'A'))
    const uid = copy.room!.targets[0]
    const done = go(copy, school(copy, 'TARGET', { uid }))
    expect(done.deck.at(-2)?.copiedFrom).toBe(uid)
    expect(done.deck.at(-1)?.id).toBe('BLANK')
    expect(done.ledger).toHaveLength(1)
    s = go(s, school(s, 'B'))
    const target = s.room!.targets[0]
    s = go(s, school(s, 'TARGET', { uid: target }))
    expect(s.room!.stock.every((id) => strictRarity(id) === '일반' && s.unlock08.cards.includes(id))).toBe(
      true,
    )
    expect(advanceRun(s, school(s, 'AWARD', { id: 'SO20' })).ok).toBe(false)
    expect(go(s, school(s, 'CANCEL'))).toMatchObject({ won: 1000, deck: s.deck })
    const id = s.room!.stock[0]
    s = go(s, school(s, 'AWARD', { id }))
    expect(s).toMatchObject({ won: 700, ledger: [] })
    expect(s.deck.at(-1)?.id).toBe(id)
    expect(s.deck.some((c) => c.uid === target)).toBe(false)
  })
  it('E100 거절, 승리 조건, 약속 불가능한 경로와 구간 정산 상한', () => {
    let s = room('event', 'E100')
    expect(go(s, school(s, 'B')).risk08).toBeUndefined()
    s = nextOrdinary(go(s, school(s, 'A')))
    expect(s.battle!.student.energy).toBe(2)
    expect(s.ledger).toEqual([])
    victory05(s)
    expect(s.ledger).toEqual([{ type: 'riskPaid', eventId: 'E100', floor: 3 }])
    record08(s, 'riskPaid', 3, 'E100')
    record08(s, 'riskPaid', 5, 'E97')
    record08(s, 'riskPaid', 12, 'E99')
    expect(due08(s.ledger).event).toBe(2)
    s.local = s.period = s.floor = 17
    s.currentNode = s.graph[16].find((n) => n.kind === 'unknown')!.id
    s.seenEvents = []
    expect(guaranteedNormal08(s)).toBe(false)
    expect(riskCandidates08(s).every((id) => id === 'E99')).toBe(true)
  })
})
describe('의무실과 학교 서비스는 한 번에 한 가지', () => {
  it('구판 특별 정비는 자습으로 연결되며 신판은 한 번만 행동한다', () => {
    const legacy = start071(15, 'legacy', blank)
    expect(legacy.graphVersion).toBe(4)
    const s = room('infirmary')
    const uid = s.deck[0].uid
    s.phase = 'MAINTENANCE'
    s.floor = s.period = s.local = 19
    s.currentNode = s.graph[18][0].id
    s.resolvedPath = Array(18).fill('shop')
    s.visitId = 'study-19'
    delete s.resolvedUnknown
    delete s.room
    const done = go(s, { kind: 'UPGRADE', uid, visitId: s.visitId })
    expect(done.phase).toBe('MAP')
    expect(done.studyUsed).toBe(true)
    expect(done.ledger).toEqual([{ type: 'clear', floor: 19 }])
    expect(advanceRun(done, { kind: 'REMOVE', uid, visitId: s.visitId }).ok).toBe(false)
    expect(advanceRun({ ...s, phase: 'PROJECT' }, { kind: 'FALLBACK', visitId: s.visitId }).ok).toBe(false)
    legacy.phase = 'PROJECT'
    legacy.floor = legacy.period = legacy.local = 19
    legacy.currentNode = legacy.graph[18][0].id
    legacy.visitId = s.visitId
    legacy.deck = s.deck
    const old = advanceRun(legacy, { kind: 'UPGRADE', uid, visitId: s.visitId })
    expect(old.ok && old.state.phase).toBe('MAINTENANCE')
  })
  it('보건실 실회복·만피·강화 대상·중복 사용·오염 정화, 급식·빈 방 구분', () => {
    const s = room()
    const uid = s.deck[0].uid
    const pollution = addCard(s, 'BLANK', 'event')
    expect(advanceRun(s, school(s, 'CLEAN', { uid: pollution })).ok).toBe(false)
    expect(advanceRun({ ...s, hp: 80 }, school(s, 'HEAL')).ok).toBe(false)
    expect(go({ ...s, hp: 77 }, school(s, 'HEAL'))).toMatchObject({ hp: 80, room: { result: '체력 +3' } })
    expect(advanceRun(s, school(s, 'UPGRADE', { uid: pollution })).ok).toBe(false)
    const done = go(s, school(s, 'UPGRADE', { uid }))
    expect(done.deck[0].upgrade).toBe(1)
    expect(done.deck[1].upgrade).toBe(0)
    expect(advanceRun(done, school(done, 'HEAL')).ok).toBe(false)
    expect(advanceRun(done, school(done, 'UPGRADE', { uid: s.deck[1].uid })).ok).toBe(false)
    s.deck.forEach((c) => {
      if (c.type !== 'pollution') c.upgrade = 1
    })
    expect(advanceRun(s, school(s, 'UPGRADE', { uid })).ok).toBe(false)
    const lunch = room('lunch')
    expect(go(lunch, school(lunch, 'HEAL')).hp).toBe(62)
    expect(advanceRun(lunch, school(lunch, 'EXTRA', { uid })).ok).toBe(false)
    const empty = room('empty')
    expect(advanceRun(empty, school(empty, 'HEAL')).ok).toBe(false)
    expect(go(empty, school(empty, 'LEAVE')).hp).toBe(54)
  })
  it('한 번의 상담 복사·제거, 해당 UID만 유료 제거, 중복 결제 방지', () => {
    const h = room('help')
    expect(new Set(h.room!.services).size).toBe(2)
    for (const action of ['COPY', 'REMOVE'] as const) {
      const copy = action === 'COPY'
      h.room!.services = [action]
      const uid = h.deck[copy ? 7 : 0].uid
      const done = go(h, school(h, action, { uid }))
      expect(done.deck.length).toBe(h.deck.length + (copy ? 1 : -1))
      expect(advanceRun(done, school(done, action, { uid })).ok).toBe(false)
    }
    const s = room('shop'),
      uid = s.deck[1].uid
    const remove = school(s, 'BUY', { id: 'removal', uid })
    const duplicate = { ...s, won: 2000, deck: [...s.deck, { ...s.deck[1] }] }
    expect(advanceRun(duplicate, remove).ok).toBe(false)
    expect(advanceRun(s, remove).ok).toBe(false)
    const done = go({ ...s, won: 2000 }, remove)
    expect(done.won).toBe(800)
    expect(done.deck.some((c) => c.uid === uid)).toBe(false)
    expect(done.deck[0]).toEqual(s.deck[0])
    expect(advanceRun(done, remove).ok).toBe(false)
  })
  it('상담과 매점에서는 선택한 오염 실물만, 자습에서는 같은 묶음만 한 번에 지운다', () => {
    for (const kind of ['shop', 'help'] as const) {
      const s = room(kind)
      s.won = 1500
      const a = addCard(s, 'BLANK', 'event', 0, { groupId: 'one' })
      const b = addCard(s, 'BLANK', 'event', 0, { groupId: 'one' })
      const temp = addCard(s, 'MED', 'event', 0, { temporary: true })
      s.room!.services = ['REMOVE']
      const op = (uid: string) =>
        kind === 'shop' ? school(s, 'BUY', { id: 'removal', uid }) : school(s, 'REMOVE', { uid })
      expect(advanceRun(s, op(temp)).ok).toBe(false)
      const done = go(s, op(a))
      expect(done.deck.filter((c) => c.id === 'BLANK').map((c) => c.uid)).toEqual([b])
      expect(done.won).toBe(kind === 'shop' ? 300 : 1500)
    }
    const s = room()
    s.phase = 'MAINTENANCE'
    s.floor = s.period = s.local = 19
    s.currentNode = s.graph[18][0].id
    s.resolvedPath = Array(18).fill('shop')
    s.visitId = 'study'
    delete s.resolvedUnknown
    delete s.room
    const a = addCard(s, 'BLANK', 'event', 0, { groupId: 'one' })
    addCard(s, 'BLANK', 'event', 0, { groupId: 'one' })
    const b = addCard(s, 'BLANK', 'event', 0, { groupId: 'two' })
    const done = go(s, { kind: 'REMOVE', uid: a, visitId: s.visitId })
    expect(done.deck.filter((c) => c.id === 'BLANK').map((c) => c.uid)).toEqual([b])
    expect(done.studyUsed).toBe(true)
    expect(advanceRun(done, { kind: 'REMOVE', uid: b, visitId: s.visitId }).ok).toBe(false)
  })
  it('물음표는 유효한 사건과 전투만 허용하고 둘 다 막히면 통과한다', () => {
    const s = room('empty')
    delete s.room
    s.resolvedPath = ['intro', 'event']
    s.questionFight = true
    expect(unknownWeights05(s)).toEqual({ empty: 1 })
    s.resolvedPath = ['intro', 'shop']
    s.questionFight = false
    const weights = unknownWeights05(s)
    expect(weights.event).toBe(75)
    expect(weights.help).toBeUndefined()
    expect(weights.shop).toBeUndefined()
  })
})
function battle(subject: Subject07, ruleset: string = rules08, seed = 7) {
  const deck = Array.from({ length: 8 }, (_, i) => ({
    uid: 'card' + i,
    id: i < 4 ? 'BA01' : 'BA02',
    upgrade: 0 as const,
  }))
  return createRunBattle({ seed, hp: 80, deck, ruleset, subject, period: 20, encounter: 'EXAM' })
}
function play(s: CombatState, id?: 'BA01' | 'BA02') {
  const uid = s.hand.find((k) => s.cards[k].id === id)!
  const result = applyCommand(
    s,
    id
      ? { kind: 'PLAY', rev: s.rev, uid, ...(id === 'BA01' ? { target: 'e1' } : {}) }
      : { kind: 'END_TURN', rev: s.rev },
  )
  if (!result.ok) throw Error(id + ' ' + result.error)
  return result.state
}
const hits = (s: CombatState) => currentIntent(s, s.enemies[0]).hits
describe('정신력과 20층 시험은 판본별로 분리한다', () => {
  it('수강 당시 첫 턴 정신력 3~6과 예약 합산 상한 8, 이후에는 기본 5', () => {
    const s = first().battle!
    for (let openingEnergy = 3; openingEnergy <= 6; openingEnergy++) {
      const start = createRunBattle({ ...s.runConfig!, openingEnergy, effects: { energy: 3 } })
      expect(start.student.energy).toBe(Math.min(8, openingEnergy + 3))
      expect(play(start).student.energy).toBe(5)
    }
    expect(() => createRunBattle({ ...s.runConfig!, openingEnergy: 7 })).toThrow()
    expect(() => createRunBattle({ ...s.runConfig!, ruleset: rules071, openingEnergy: 3 })).toThrow()
    expect(battle('KO', rules071).student.energy).toBe(5)
  })
  it('국어는 앞선 첫 역할이 다를 때만 성공한다', () => {
    const ko = battle('KO')
    const second = play(play(ko, 'BA01'))
    expect(examHint08(second)).toContain('공격')
    expect(hits(play(play(second, 'BA02')))).toEqual([8])
    expect(hits(play(play(second, 'BA01')))).toEqual([22])
    expect(hits(play(play(play(ko), 'BA02')))).toEqual([22])
    expect(hits(play(play(battle('KO', rules071))))).toEqual([16])
  })
  it('수학은 실제 지불 4면 성공하고 부족하면 신판에서만 22 피해를 예고한다', () => {
    const second = play(battle('MA'))
    expect(examHint08(second)).toContain('0/4')
    expect(hits(play(second))).toEqual([22])
    const paid = play(play(second, 'BA01'), 'BA02')
    expect(examHint08(paid)).toContain('4/4')
    expect(hits(play(paid))).toEqual([8])
    expect(hits(play(play(battle('MA', rules071))))).toEqual([16])
  })
  it('공동시험과 종의 첫 수학 문항에서만 개전 부족분을 대여한다', () => {
    const base = first().battle!.runConfig!
    const enrolled: Subject07[] = ['MA', 'EN', 'SC', 'KO', 'PE']
    const bell = createRunBattle({
      ...base,
      subject: 'PE',
      enrolled,
      major: 'PE',
      bellSubjects: ['MA', 'PE'],
      period: 100,
      encounter: 'BELL_100',
    })
    expect(bell.openingLoan).toBe(1)
    expect(bell.student.energy).toBe(4)
    expect(examHint08(bell)).toContain('대여')
    expect(play(bell).student.energy).toBe(5)
    const joint = Array.from({ length: 16 }, (_, seed) =>
      createRunBattle({
        ...base,
        seed,
        subject: 'PE',
        enrolled: ['EN', 'SC', 'KO', 'MA', 'PE'],
        period: 80,
        encounter: 'EXAM',
      }),
    )
    expect(joint.some((s) => s.openingLoan === 1 && s.student.energy === 4)).toBe(true)
    expect(joint.some((s) => !s.openingLoan && s.student.energy === 3)).toBe(true)
  })
})
