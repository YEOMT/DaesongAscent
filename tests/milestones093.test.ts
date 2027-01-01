import { expect, it } from 'vitest'
import {
  advanceRun,
  majorOptions,
  blankProfile,
  is093,
  start092,
  start093,
  exportRun,
  replayRun,
  samePractice,
  type RunAction,
  type Run093,
  type Subject07,
} from '../src/run'
import { victory05 } from '../src/run/advance05'
import { riskPair09 } from '../src/run/eligibility09'
import { promote09 } from '../src/run/loot09'
import { reward071 } from '../src/run/loot071'
import { blankStudy092, applyStudy08, capacity092, nodes092 } from '../src/run/study08'
import progression from '../src/data093/progression093.json'

const profile = { ...blankProfile('checkpoint'), study: blankStudy092() }
function step(s: Run093, action: RunAction) {
  const result = advanceRun(s, action)
  if (!result.ok || !is093(result.state))
    throw Error(JSON.stringify([s.seed, s.phase, action, result.ok ? '판본' : result.error]))
  return result.state
}
function enroll(s: Run093, k: Subject07, id: string) {
  const choice = step(s, { kind: 'CHOOSE_SUBJECT', subject: k })
  expect(choice.starterChoices).toContain(id)
  return step(choice, { kind: 'COMMIT_COURSE', id, tutorial: false })
}
// This suite checks the actual commands at the boundaries. Intermediate rooms
// follow generated edges, with no combat simulation or loot for skipped rooms.
function enterAt(s: Run093, local: 10 | 18 | 19 | 20) {
  let current = s.graph[s.local - 1].find((n) => n.id === s.currentNode)!
  s.battle = null
  s.phase = 'MAP'
  s.roomComplete = true
  s.resolvedPath[s.local - 1] = current.kind
  while (s.local < local - 1) {
    current = s.graph[s.local].find((n) => current.next.includes(n.id))!
    s.path.push(current.id)
    s.currentNode = current.id
    s.resolvedPath.push(current.kind)
    s.local++
    s.floor = s.period = current.floor
  }
  const n = s.graph[local - 1].find(
    (n) => current.next.includes(n.id) && (local !== 10 || n.kind === 'elite'),
  )!
  return step(s, { kind: 'ENTER', nodeId: n.id })
}

function unlock() {
  let study = { ...blankStudy092(), lp: 100 }
  for (const k of ['PE', 'HI']) {
    const path: string[] = []
    let id: string | undefined = k
    while (id && !study.owned.includes(id)) {
      path.unshift(id)
      id = nodes092.get(id)?.parent ?? undefined
    }
    for (const id of path) study = applyStudy08(study, { kind: 'BUY', id })
  }
  return { ...profile, study }
}
const unlocked = unlock()
const pairs = Object.entries(progression.firstPairs)
function seedFor(k: Subject07) {
  for (let i = 0; i < 1000; i++) {
    const s = start093(i, 'pair' + i, ['PE', 'HI'].includes(k) ? unlocked : profile)
    if (s.candidates.includes(k)) return s
  }
  throw Error(k + ' 후보 없음')
}
it('체육·역사 구매는 다음 판부터 적용하고 무료 과목과 도감 분모를 보존한다', () => {
  expect(capacity092).toBe(418)
  expect(pairs).toHaveLength(21)
  for (const k of ['HI', 'PE'] as const) {
    const after = seedFor(k)
    const before = start093(after.seed, after.runId, profile)
    expect(before.candidates).not.toContain(k)
    expect(after.candidates).toContain(k)
    expect(replayRun(exportRun(before))).toMatchObject({ candidates: before.candidates })
  }
})
it.each(pairs)('%s→%s는 첫 보상에 한 장, 10층 위험 승격은 2999와 3000에서 구분', (id, pair) => {
  const subject = id.slice(0, 2) as Subject07
  const first = enroll(seedFor(subject), subject, id)
  expect(first.enrolled).toEqual([subject])
  expect(first.deck.filter((c) => c.id === id)).toHaveLength(1)
  victory05(first)
  const opening = first.offer!
  expect(opening.cards.filter((c) => c === pair)).toHaveLength(1)
  const action = { kind: 'REWARD' as const, offerId: opening.id, card: pair }
  const taken = step(first, action)
  expect(taken.deck.filter((c) => c.id === pair)).toHaveLength(1)
  expect(advanceRun(taken, action).ok).toBe(false)
  const risk = enterAt(taken, 10)
  expect(risk.battle!.config.encounter).toBe('CAMPUS_TEAM')
  const { high, rare } = riskPair09(subject, true)
  const before = [...risk.unlockedCardIds]
  for (const [tier, roll, expectation] of [
    ['일반', 2999, rare],
    ['고급', 2999, rare],
    ['일반', 3000, high],
    ['고급', 3000, id],
    ['희귀', 2999, id],
    ['전설', 2999, id],
    [null, 2999, id],
  ] as const) {
    const cards = [id, pair]
    promote09(risk, cards, [tier, '일반'], () => roll)
    expect(cards).toEqual([expectation, pair])
  }
  const duplicated = [id, rare, high]
  promote09(risk, duplicated, ['일반', '희귀', '고급'], () => 2999)
  expect(duplicated).toEqual([id, rare, high])
  victory05(risk)
  const proposal = risk.offer!
  const restored = JSON.parse(JSON.stringify(risk))
  expect(reward071(restored, true)).toEqual(proposal)
  expect(risk.unlockedCardIds).toEqual(before)
  if (proposal.trial09) {
    const after = step(risk, { kind: 'REWARD', offerId: proposal.id, card: proposal.trial09 })
    expect(after.unlockedCardIds).toEqual(before)
    expect(
      after.deck.some(
        (c) => c.id === proposal.trial09 && typeof c.source === 'string' && c.source.startsWith('trial09/'),
      ),
    ).toBe(true)
  }
})
it('두 슬롯의 092·093 시작 전투, 저장 재현 및 같은 판 연습을 분리한다', () => {
  for (const seat of [1, 2] as const) {
    const legacy = start092(91, 'legacy' + seat, profile, 'regular', seat)
    const old = exportRun(legacy)
    const s = start093(91, 'current' + seat, profile, 'regular', seat)
    const k = s.candidates[0]
    const battle = enroll(s, k, pairs.find(([id]) => id.startsWith(k))![0])
    const bytes = exportRun(battle)
    expect(exportRun(replayRun(bytes))).toBe(bytes)
    expect(exportRun(replayRun(old))).toBe(old)
    const practice = samePractice(battle, 'practice' + seat)
    expect(practice.ruleset).toBe('run-0.9.3')
    expect(practice.candidates).toEqual(s.candidates)
    expect(practice.graph).toEqual(s.graph)
  }
})
it.each(Array.from({ length: 10 }, (_, i) => 100 * i))(
  '093 고정 시드 %i부터 연속 100개에서 지도와 첫 보상 후보가 결정적이다',
  (start) => {
    for (let seed = start; seed < start + 100; seed++) {
      const first = start093(seed, 'map' + seed, profile)
      const second = start093(seed, 'map' + seed, profile)
      expect(new Set(first.candidates).size).toBe(3)
      expect(first.candidates.every((k) => progression.freeSubjects.includes(k))).toBe(true)
      expect(second.candidates).toEqual(first.candidates)
      expect(JSON.stringify(second.graph)).toBe(JSON.stringify(first.graph))
      const k = first.candidates[seed % 3]
      const [starter, pair] = pairs.filter(([id]) => id.startsWith(k))[Math.floor(seed / 3) % 3]
      const left = enroll(first, k, starter),
        right = enroll(second, k, starter)
      victory05(left)
      victory05(right)
      expect(left.offer).toEqual(right.offer)
      expect(left.offer!.cards).toContain(pair)
      expect(left.offer!.cards.every((c) => c.startsWith(k))).toBe(true)
    }
  },
  30000,
)

function nextStage(s: Run093) {
  const exam = enterAt(s, 20)
  if (exam.stage === 1) {
    expect(exam.enrolled).toEqual([s.currentTeacher])
    expect(exam.battle!.exam09?.code).toBe(s.currentTeacher)
  }
  victory05(exam)
  expect(exam.phase).toBe('EXAM_GIFT')
  expect(exam.gifts091).toHaveLength(exam.stage)
  return step(exam, {
    kind: 'RELIC',
    visitId: exam.visitId,
    id: null,
    giftKey: exam.gifts091.at(-1)!.key,
    uids: [],
  })
}

it.each([0, 11, 22, 33, 44])(
  '093 후반 경계 · 시드 %i · 중간 층과 승리는 강제하고 수강·선물·전공·졸업은 실제 명령으로 확인',
  (seed) => {
    function course(s: Run093) {
      const k = s.candidates[seed % s.candidates.length]
      return enroll(s, k, pairs.filter(([id]) => id.startsWith(k))[seed % 3][0])
    }
    let s = course(start093(seed, 'late' + seed, profile))
    for (const floor of [21, 41]) {
      s = course(nextStage(s))
      expect(s.floor).toBe(floor)
      expect(s.enrolled).toHaveLength(s.stage)
    }
    s = nextStage(s)
    expect(s.floor).toBe(61)
    expect(s.candidates).toHaveLength(2)
    const picks: Record<string, { uid: string }> = {}
    for (const k of s.candidates) {
      s = step(s, { kind: 'TOGGLE_SUBJECT', subject: k })
      picks[k] = { uid: s.dual!.offers[k]![seed % 3].uid }
    }
    s = step(s, { kind: 'COMMIT_DUAL', picks })
    expect(new Set(s.enrolled)).toEqual(new Set(progression.freeSubjects))
    for (const { uid } of Object.values(picks)) expect(s.battle!.hand).toContain(uid)
    s = nextStage(s)
    expect(s.phase).toBe('MAJOR')
    const major = s.enrolled[seed % 5]
    const method = majorOptions(s, major).intern ? 'intern' : 'edit'
    s = step(s, { kind: 'MAJOR', subject: major, method, visitId: s.visitId })
    expect(s.floor).toBe(81)
    expect(s.battle!.runConfig!.major).toBe(major)

    const head = enterAt(s, 18)
    expect(head.floor).toBe(98)
    victory05(head)
    expect(head.phase).toBe('MAP')
    const next = enterAt(head, 19)
    expect(next.floor).toBe(99)
    victory05(next)
    expect(next.phase).toBe('BELL_RESERVE')
    s = step(next, { kind: 'LEAVE', visitId: next.visitId })
    const exam = enterAt(s, 20)
    expect(exam.floor).toBe(100)
    expect(exam.battle!.runConfig!.bellSubjects).toEqual(s.bellSubjects)
    victory05(exam)
    expect(exam.phase).toBe('RESULT')
    expect(exam.result?.won).toBe(true)
    expect(exam.graduated).toBe(true)
    expect(advanceRun(exam, { kind: 'ENTER', nodeId: exam.currentNode }).ok).toBe(false)
  },
)
