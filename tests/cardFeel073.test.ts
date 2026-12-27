import { expect, it } from 'vitest'
import { advanceRun, blankProfile, is071, start071, type Run071, type RunAction } from '../src/run'
import type { CombatEvent, RunCard } from '../src/core'
import { gradeFX073, timing073 } from '../src/ui/v073/cardFeel073'
import { arrivals073, drawFrames073, handPlan073, offerKey073 } from '../src/ui/v073/plans'

const fresh = () => start071(42, 'feel073', blankProfile('cards'))
const card = (id: string, uid: string): RunCard => ({ id, uid, upgrade: 0 })
function advance(s: Run071, a: RunAction) {
  const step = advanceRun(s, a)
  if (!step.ok || !is071(step.state)) throw Error(step.ok ? 'rule' : step.error)
  return step.state
}

it('073 · 수강 제안은 리렌더와 선택에 고정되고 실제 추가된 실물만 수령한다', () => {
  const s = advance(fresh(), { kind: 'CHOOSE_SUBJECT', subject: 'MU' })
  expect(offerKey073(s)).toContain(s.pendingCourse)
  expect(offerKey073({ ...s, rev: 44 })).toBe(offerKey073(s))
  const commit = { kind: 'COMMIT_COURSE', id: 'MU01', tutorial: false } as const
  const next = advance(s, commit)
  expect(offerKey073(next)).toBeUndefined()
  expect(arrivals073(s, next, commit).map((c) => c.uid)).toEqual([next.starterUid])
  expect(arrivals073(next, next, commit)).toEqual([])
  const replacement = { ...next, deck: next.deck.slice(1) }
  expect(replacement.deck.length).toBe(s.deck.length)
  expect(arrivals073(s, replacement, commit).map((c) => c.uid)).toEqual([next.starterUid])
  expect(advance(s, commit)).toEqual(next)
})

it('073 · 재추첨은 같은 난수 키여도 새 제안, 건너뛰기와 강화권은 비행 없음', () => {
  const s = fresh()
  s.phase = 'REWARD'
  s.offer = { id: 'before', key: 'seed', period: 64, cards: ['MU01', 'MU02', 'MU03'] }
  expect(offerKey073({ ...s, offer: { ...s.offer, id: 'before-again' } })).not.toBe(offerKey073(s))
  const next = { ...s, deck: [...s.deck, card('VOUCHER-1', 'voucher')] }
  for (const selected of [null, 'VOUCHER-1']) {
    expect(arrivals073(s, next, { kind: 'REWARD', offerId: 'before', card: selected })).toEqual([])
  }
})

it('073 · 공동 수강과 61층 카드 0·1·2장은 확정한 UID와 추가된 UID가 일치해야 한다', () => {
  const s = fresh()
  const a = card('MA04', 'a'),
    b = card('AR04', 'b')
  s.phase = 'DUAL_SELECT'
  const picks = { MA: { uid: 'a' }, AR: { uid: 'b' } }
  s.dual = { subjects: ['MA', 'AR'], offers: { MA: [a], AR: [b] }, picks: {} }
  const key = offerKey073(s)
  s.dual.picks = picks
  expect(offerKey073(s)).toBe(key)
  expect(
    offerKey073({ ...s, dual: { ...s.dual, offers: { ...s.dual.offers, MA: [card('MA04', 'other')] } } }),
  ).not.toBe(key)
  const next = { ...s, deck: [...s.deck, a, b] }
  expect(arrivals073(s, next, { kind: 'PICK_DUAL', subject: 'MA', uid: a.uid })).toEqual([])
  expect(arrivals073(s, next, { kind: 'COMMIT_DUAL', picks })).toEqual([a, b])
  s.phase = 'REWARD_61'
  s.reward61 = { id: '61', cards: [a, b], chosen: [] }
  expect(arrivals073(s, next, { kind: 'TOGGLE_61', uid: a.uid })).toEqual([])
  for (const chosen of [[], [b], [a, b]]) {
    const cmd: RunAction = { kind: 'REWARD_61', offerId: '61', chosenUids: chosen.map((c) => c.uid) }
    expect(arrivals073(s, next, cmd)).toEqual(chosen)
    expect(arrivals073(s, { ...next, deck: [card('MA04', 'x'), card('AR04', 'y')] }, cmd)).toEqual([])
  }
})

it('073 · 사건 gain.card는 기존 영수증이 담당하며 매점은 구매 전에는 공개하지 않는다', () => {
  const s = fresh()
  const added = { ...card('MU11', 'plus'), upgrade: 1 as const }
  s.phase = 'SCHOOL'
  s.room = {
    kind: 'event',
    step: 'award',
    visitId: s.visitId,
    stock: [added.id],
    sold: [],
    targets: [],
    offers: {},
    receipts: [],
    services: [],
  }
  const next = { ...s, deck: [...s.deck, added] }
  const action = { kind: 'SCHOOL', action: 'AWARD', id: added.id, visitId: s.visitId } as const
  expect(offerKey073(s)).toContain(added.id)
  expect(arrivals073(s, next, action)).toEqual([added])
  expect(
    arrivals073(s, { ...next, room: { ...s.room, step: 'receipt', gain: { card: added.id } } }, action),
  ).toEqual([])
  s.room = { ...s.room, kind: 'shop', step: 'choose' }
  expect(offerKey073(s)).toBeUndefined()
  expect(arrivals073(s, next, { ...action, action: 'BUY' })).toEqual([added])
})

it('073 · 실제 프레임에 등장한 드로우만 한 묶음씩 재생하고 기존 손패는 그대로 둔다', () => {
  const draw = (uid: string): CombatEvent => ({
    type: 'CARD_MOVED',
    source: 'student',
    target: 'student',
    uid,
    from: 'draw',
    to: 'hand',
  })
  const discard: CombatEvent = {
    type: 'CARD_MOVED',
    source: 'student',
    target: 'student',
    uid: 'discard',
    from: 'discard',
    to: 'hand',
  }
  const events = [draw('a'), discard, draw('b'), draw('a'), draw('c')]
  const frame = drawFrames073(['old'], events)
  expect(frame(['old', 'discard'])).toEqual([])
  expect(frame(['old', 'a', 'b'])).toEqual([
    { uid: 'a', delay: 0 },
    { uid: 'b', delay: 20 },
  ])
  expect(frame(['a', 'b', 'old'])).toEqual([])
  expect(frame(['a', 'b', 'c'])).toEqual([{ uid: 'c', delay: 0 }])
  expect(handPlan073('abcdef'.split('')).map((c) => c.delay)).toEqual([0, 20, 40, 60, 80, 80])
})

it('073 · 희귀도별 강조 횟수와 최대 시간', () => {
  const grades = ['일반', '고급', '희귀', '전설', '융합'].map(gradeFX073)
  expect(grades.map((g) => g.stars)).toEqual([0, 0, 3, 6, 0])
  expect(grades.map((g) => g.rings)).toEqual([0, 1, 1, 2, 0])
  expect(grades.map((g) => g.end)).toEqual([180, 238, 310, 420, 180])
  expect(timing073.flight + timing073.pairLag + timing073.catch).toBe(365)
})
