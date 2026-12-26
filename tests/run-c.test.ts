import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { applyCommand, createReview, isReviewDone } from '../src/core'
import {
  advanceRun,
  applyRun,
  commandFor,
  createRun,
  exportRun,
  firstOffers,
  previewLesson,
  regularEncounters,
  replayRun,
  routeChoices,
  rulesA,
  rulesB,
  rulesC,
  subjects,
  starterOptions,
  type RunAction,
  type RunState,
  type Subject,
} from '../src/run'
import { chooseSequence } from '../scripts/ascent/decide'

it('M07 압수 중과 반환 후에도 다시 읽으면 UID와 손패가 유지된다', () => {
  const s = take(clear(begin(2)))
  const mark = s.battle!.enemies[0].marked!
  expect(s.battle!.hand).toContain(mark)
  const end = (x: RunState) => step(x, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: x.battle!.rev } })
  const confiscated = restore(end(restore(s)))
  expect(confiscated.battle?.confiscated).toEqual([mark])
  expect(confiscated.battle?.hand).not.toContain(mark)
  const restored = restore(end(confiscated)).battle!
  expect(restored.confiscated ?? []).toEqual([])
  expect([...restored.hand, ...restored.draw, ...restored.discard].filter((x) => x === mark)).toHaveLength(1)
})

it.each([2, 3])('채점 오류에서 표시 카드를 %i번째로 낸 뒤 저장·재개해도 다음 손이 동일하다', (position) => {
  const route = take(clear(take(clear(begin(8, 'SC08')))))
  let s = step(route, { kind: 'ROUTE', route: 'GRADING' })
  const marked = s.battle!.enemies[0].marked!
  expect(marked).toBe('r006')
  const order = ['r007', 'r003']
  order.splice(position - 1, 0, marked)
  for (const uid of order) {
    s = step(s, {
      kind: 'COMBAT',
      command: { kind: 'PLAY', uid, rev: s.battle!.rev, ...(uid === marked ? {} : { target: 'e1' }) },
    })
  }
  const resume = restore(s)
  const end: RunAction = { kind: 'COMBAT', command: { kind: 'END_TURN', rev: s.battle!.rev } }
  expect(step(resume, end)).toStrictEqual(step(s, end))
  expect(restore(step(resume, end)).battle?.hand).toHaveLength(position === 3 ? 5 : 4)
})

function step(s: RunState, action: RunAction) {
  const result = advanceRun(s, action)
  if (!result.ok) throw Error(result.error + ' ' + JSON.stringify(action))
  return result.state
}
function restore(s: RunState) {
  const copy = replayRun(exportRun(s))
  expect(copy).toStrictEqual(s)
  return copy
}
function begin(seed: number, id = 'SC03', tutorial = false, school = false) {
  const s = step(createRun(seed, 'test-C'), {
    kind: 'REGISTER',
    subject: id.slice(0, 2) as Subject,
    ...(school ? { course: 'afterSchool' as const } : {}),
  })
  return step(s, { kind: 'PICK_STARTER', id, tutorial })
}
function clear(s: RunState) {
  for (let turn = 0; turn < 64 && s.phase === 'BATTLE'; turn++) {
    for (const command of chooseSequence(s.battle!).commands) s = step(s, { kind: 'COMBAT', command })
  }
  expect(s.phase).toBe('REWARD')
  return s
}
function take(s: RunState, pick: number | null = 0) {
  return step(s, { kind: 'REWARD', offerId: s.offer!.id, card: pick === null ? null : s.offer!.cards[pick] })
}

for (const folder of ['run-a', 'run-b']) {
  for (const name of readdirSync('tests/fixtures/' + folder).filter((x) => x.endsWith('.json'))) {
    it('원본 ' + folder + '/' + name + ' 명령, 실물, 손패, 판정, RNG, 체력을 그대로 재현한다', () => {
      const raw = readFileSync('tests/fixtures/' + folder + '/' + name, 'utf8').trim()
      const s = replayRun(raw)
      expect(s.ruleset).toBe(folder === 'run-a' || name === 'a1-school.json' ? rulesA : rulesB)
      expect(JSON.parse(exportRun(s))).toEqual(JSON.parse(raw))
      if (folder === 'run-b') expect(exportRun(s)).toBe(raw)
      if (s.ruleset === rulesB && name === 'exam.json') {
        expect(s).toMatchObject({
          period: 20,
          hp: 58,
          battle: { turn: 2, rngState: 2967430629, hand: ['r003', 'r004', 'r005', 'r007', 'r010'] },
        })
      }
      if (s.battle && s.phase === 'BATTLE') {
        const end: RunAction = { kind: 'COMBAT', command: { kind: 'END_TURN', rev: s.battle.rev } }
        expect(step(s, end)).toEqual(step(restore(s), end))
      }
    })
  }
}

it('기본 C와 이전 규칙을 구별하고 잘못된 등록·재수강·중복 선택·미지 버전을 거절한다', () => {
  const s = createRun(3, 'fresh')
  expect(s.ruleset).toBe(rulesC)
  const legacy = { kind: 'ENROLL', subject: 'SC', starterId: 'SC03', tutorial: false } as const
  expect(advanceRun(s, legacy).ok).toBe(false)
  expect(step(createRun(3, 'old', rulesB), legacy).battle?.ruleset).toBe(rulesB)
  const register = commandFor(s, { kind: 'REGISTER', subject: 'SC' })
  const registered = restore(step(s, register))
  expect(registered.deck).toHaveLength(7)
  expect(applyRun(registered, register).ok).toBe(false)
  expect(advanceRun(registered, { kind: 'PICK_STARTER', id: 'TE02', tutorial: false }).ok).toBe(false)
  const pick = commandFor(registered, { kind: 'PICK_STARTER', id: 'SC03', tutorial: false })
  const selected = restore(step(registered, pick))
  expect(applyRun(selected, pick).ok).toBe(false)
  expect(() => replayRun(exportRun({ ...selected, ruleset: 'unknown' }))).toThrow()
  expect(() => replayRun(exportRun({ ...selected, tutorial: true }))).toThrow()
  expect(() => replayRun(exportRun({ ...selected, encounters: { four: 'M02', elite: 'GRADING' } }))).toThrow()
})

it('공개 편성은 보상·첫 카드와 독립이고 튜토리얼은 4교시만 킥보드로 고정한다', () => {
  const all = new Set<string>()
  for (let seed = 0; seed < 128; seed++) {
    const regular = regularEncounters(seed)
    all.add(regular.four + '-' + regular.elite)
    expect(regularEncounters(seed, true)).toEqual({ ...regular, four: 'RUSH' })
  }
  expect(all.size).toBe(8)
  const tutorial = restore(begin(2, 'TE02', true))
  expect(tutorial.phase).toBe('TUTORIAL')
  expect(tutorial.encounters).toEqual({ four: 'RUSH', elite: 'GRADING' })
  expect(step(tutorial, { kind: 'READY' }).battle?.student.parts).toBe(1)
  const s = begin(2, 'SC03')
  expect(s.encounters).toEqual({ four: 'M07', elite: 'GRADING' })
  const raw = exportRun(s)
  const before = previewLesson(s, 4)
  expect(before.config.encounter).toBe('M07')
  for (const route of routeChoices(s)) expect(previewLesson(s, 7, route).config.encounter).toBe(route)
  expect(exportRun(s)).toBe(raw)
  expect(() => previewLesson(s, 7, 'BROADCAST')).toThrow()
})

it('12가지 출발, 대표 카드 첫 손·수업 보너스, 첫 승리 보상만 다음 수업에 한 장 예약한다', () => {
  for (const subject of subjects)
    for (const id of starterOptions(subject)) {
      const s = begin(3, id)
      expect(s.deck).toHaveLength(8)
      expect(s.battle?.hand[0]).toBe('r008')
      expect(s.battle?.student).toMatchObject({ heat: Number(id === 'SC03'), parts: Number(id === 'TE02') })
      const offer = restore(clear(s))
      expect(offer.offer?.cards).toEqual(firstOffers[id])
      const action = commandFor(offer, {
        kind: 'REWARD',
        offerId: offer.offer!.id,
        card: offer.offer!.cards[0],
      })
      const next = restore(step(offer, action))
      expect(next.deck).toHaveLength(9)
      expect(next.battle?.hand).toHaveLength(5)
      expect(next.battle?.hand[0]).toBe('r009')
      expect(next.battle?.student).toMatchObject({ heat: 0, parts: 0 })
      expect(next.battle?.runConfig?.reservedUid).toBe('r009')
      expect(next.reservedUid).toBeNull()
      expect(applyRun(next, action).ok).toBe(false)
      expect(take(offer, null).battle?.runConfig?.reservedUid).toBeUndefined()
    }
}, 30000)

it.each([true, false])(
  'C에서 3회 수령 여부 %s 에 따라 11장/8장, 4·7교시 보상은 자동 예약하지 않는다',
  (all) => {
    let s = begin(3, 'SC08')
    const choose = all ? 0 : null
    s = take(clear(s), choose)
    s = restore(take(clear(s), choose))
    expect(s.deck).toHaveLength(all ? 10 : 8)
    expect(s.phase).toBe('ROUTE')
    expect(advanceRun(s, { kind: 'ROUTE', route: 'GRADING' }).ok).toBe(false)
    s = step(s, { kind: 'ROUTE', route: 'NOISE' })
    expect(s.battle?.runConfig?.reservedUid).toBeUndefined()
    s = restore(take(restore(clear(s)), choose))
    expect(s.deck).toHaveLength(all ? 11 : 8)
    expect(s.reservedUid).toBeNull()
    expect(s.phase).toBe('COUNSEL')
    expect(s.rewards.map((r) => r.period)).toEqual([1, 4, 7])
    if (all) expect(s.deck.slice(8).map((c) => c.source)).toEqual([1, 4, 7])
  },
)

it('정예 강화, 정비 선사용·미루기, 복사 원본과 실물 분리, 예약 제거와 재선택', () => {
  let s = take(clear(take(clear(begin(3, 'SC08')))))
  s = step(s, { kind: 'ROUTE', route: 'BROADCAST' })
  s = restore(take(clear(s)))
  expect(s.phase).toBe('BONUS')
  s = step(s, { kind: 'UPGRADE', uid: 'r008' })
  expect(s.bonus).toBe('used')
  const early = step(s, { kind: 'REMOVE', uid: 'r005' })
  const lunch = restore(step(early, { kind: 'COPY', uid: 'r008' }))
  expect(lunch.deck.at(-1)).toEqual({ id: 'SC08', upgrade: 1, uid: 'r012', source: 10 })
  const study = step(lunch, { kind: 'RESERVE', uid: 'r012' })
  expect(advanceRun(study, { kind: 'UPGRADE', uid: 'r001' }).ok).toBe(false)
  expect(restore(step(study, { kind: 'EXAM' })).battle?.hand[0]).toBe('r012')
  const deferred = step(s, { kind: 'DEFER' })
  const reserved = step(step(deferred, { kind: 'LEAVE' }), { kind: 'RESERVE', uid: 'r008' })
  const reselect = restore(step(reserved, { kind: 'REMOVE', uid: 'r008' }))
  expect(reselect).toMatchObject({ phase: 'RESELECT', maintenance: 'used', reservedUid: null })
  expect(advanceRun(reselect, { kind: 'EXAM' }).ok).toBe(false)
  expect(advanceRun(reselect, { kind: 'RESERVE', uid: 'r008' }).ok).toBe(false)
  const again = step(reselect, { kind: 'RESERVE', uid: 'r009' })
  expect(restore(step(again, { kind: 'EXAM' })).battle?.hand[0]).toBe('r009')
})

it('방과 후에도 첫 수령 예약을 적용하며 별도 편성은 유지한다', () => {
  const school = begin(0, 'TE02', false, true)
  expect(school.encounters).toBeUndefined()
  expect(routeChoices(school)).toEqual(['CAMPUS', 'STREET'])
  const next = restore(take(clear(school)))
  expect(next.battle?.hand[0]).toBe('r009')
  expect(next.battle?.config.encounter).toBe(previewLesson(school, 4).config.encounter)
  expect(next.battle?.student.parts).toBe(0)
})

it('같은 실물의 복습은 본편 HP·예약·RNG·명령을 바꾸지 않고 두 턴이면 종료된다', () => {
  const s = take(clear(begin(3)))
  const before = exportRun(s)
  const review = createReview('SC', s.deck, 'r009', 'r008')
  expect(review.hand.slice(0, 2)).toEqual(['r009', 'r008'])
  expect(review.student).toMatchObject({ hp: 80, energy: 5, heat: 0, parts: 0, momentum: 0 })
  expect(isReviewDone(review)).toBe(false)
  const turn2 = applyCommand(review, { kind: 'END_TURN', rev: 0 }).state
  expect(isReviewDone(turn2)).toBe(false)
  expect(isReviewDone(applyCommand(turn2, { kind: 'END_TURN', rev: turn2.rev }).state)).toBe(true)
  expect(createReview('SC', s.deck, 'r009', 'r008')).toEqual(review)
  expect(exportRun(s)).toBe(before)
  expect(() => createReview('SC', s.deck, 'r008', 'r008')).toThrow()
})
