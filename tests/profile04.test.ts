import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  addCard,
  advanceRun,
  applyRun,
  blankProfile,
  builds04,
  commitDevice,
  commitRun,
  exportRun,
  is04,
  linkReady,
  nextNodes,
  partner04,
  propose,
  qualified,
  relicPool,
  replayRun,
  runOpened,
  samePractice,
  snapshot,
  start04,
  starterOptions04,
  subjects,
  validDeck,
  type Profile,
  type Run03,
  type Run04,
  type Subject,
} from '../src/run'
import { expose, settlement } from '../src/run/profile'
import { relicsFor04 } from '../src/run/pool04'
import { checkReservation } from '../src/run/project'
import { take03, walk03 } from './term-path'

function current(s: Run03) {
  if (!is04(s)) throw Error('다른 규칙판')
  return s
}
const profile = () => blankProfile('regular')
function full() {
  const p = profile()
  for (const key of subjects) p.xp[key] = 18
  return p
}
function enrolled(p: Profile, id: string) {
  const subject = id.slice(0, 2) as Subject
  const s = start04(3, 'first', p)
  const picked = take03(s, { kind: 'CHOOSE_SUBJECT', subject })
  expect(picked.starterChoices).toEqual(starterOptions04(subject))
  expect(picked.starterChoices).toHaveLength(3)
  return current(take03(picked, { kind: 'COMMIT_COURSE', id, tutorial: false }))
}

describe('기기 프로필과 첫 제안', () => {
  it('0점과 18점의 대표 24건 및 수강 순서 216건에서 사용 가능한 첫 짝꿍·연계 수단을 확인한다', () => {
    let first = 0,
      ordered = 0
    for (const p of [profile(), full()]) {
      const catalog = snapshot(p.xp)
      expect(catalog.cards).toHaveLength(p.xp.TE ? 80 : 56)
      expect(catalog.relics).toHaveLength(p.xp.TE ? 24 : 16)
      for (const a of builds04) {
        first++
        const s = enrolled(p, a.starter)
        expect(s.deck).toHaveLength(8)
        expect(s.battle?.hand).toContain(s.starterUid)
        expect(s.battle?.student.parts ?? 0).toBe(a.starter === 'TE02' ? 1 : 0)
        expect(s.battle?.student.heat ?? 0).toBe(0)
        const choices = propose(s, 0)
        expect(choices[0]).toBe(a.partner)
        expect(new Set(choices).size).toBe(3)
        expect(choices.every((id) => catalog.cards.includes(id) && id.startsWith(s.enrolled[0]))).toBe(true)
        for (const b of builds04) {
          const sub = b.starter.slice(0, 2) as Subject
          if (s.enrolled.includes(sub)) continue
          ordered++
          // Evaluate the second-slot pool with only the seven basic cards
          // and the two originals, the minimal deck from the design matrix.
          const t: Run04 = {
            ...s,
            region: 2,
            period: 21,
            enrolled: [...s.enrolled, sub],
            currentTeacher: sub,
            starterId: b.starter,
          }
          addCard(t, b.starter, 'starter')
          const offers = propose(t, 0)
          expect(offers[0]).toBe(b.partner)
          expect(offers.map((id) => id.slice(0, 2))).toEqual([sub, sub, s.enrolled[0]])
          expect(offers.every((id) => catalog.cards.includes(id))).toBe(true)
          expect(new Set(offers).size).toBe(3)
          const eligible =
            linkReady(t) ||
            offers.some((id) => {
              const test = { ...t }
              addCard(test, id, 21)
              return linkReady(test)
            })
          expect(eligible, [a.starter, b.starter, ...offers].join(' ')).toBe(true)
        }
      }
    }
    expect([first, ordered]).toEqual([24, 216])
  })
  it('수강 실물과 짝꿍은 다음 전투 한 번만 예약하고, 제거한 실물의 예약만 취소한다', () => {
    const s = enrolled(profile(), 'TE05')
    const first = current(walk03(s, (x) => x.phase === 'REWARD'))
    const accepted = current(take03(first, { kind: 'REWARD', offerId: first.offer!.id, card: 'TE10' }))
    expect(accepted.companionUid).toBe(s.starterUid)
    for (const removed of ['r008', 'r009']) {
      const t = structuredClone(accepted)
      t.deck = t.deck.filter((c) => c.uid !== removed)
      checkReservation(t, 'MAP')
      expect(t.reservedUid).toBe(removed === 'r008' ? 'r009' : 'r008')
      expect(t.companionUid).toBeUndefined()
    }
    const next = current(take03(accepted, { kind: 'ENTER', nodeId: nextNodes(accepted)[0].id }))
    expect(next.battle?.hand).toEqual(expect.arrayContaining(['r008', 'r009']))
    expect(next.battle?.hand).toHaveLength(5)
    expect(next.battle?.hand.some((uid) => next.battle?.cards[uid].id.startsWith('BA'))).toBe(true)
    expect(next.reservedUid).toBeNull()
    expect(next.companionUid).toBeUndefined()
    const refused = current(take03(first, { kind: 'REWARD', offerId: first.offer!.id, card: null }))
    expect(refused.deck).toHaveLength(8)
    expect(refused.reservedUid).toBeNull()
    refused.deck = refused.deck.filter((c) => c.type !== 'basic')
    expect(partner04(refused)).toBe('TE02')
    expect(propose({ ...refused, rewards: [] }, 0)[0]).toBe('TE02')
  })
  it('쓸 수 있는 사본과 원본을 구분하고, 발동할 수 있는 다른 과목 유물도 제안한다', () => {
    const s = start04(3, 'full', full())
    s.enrolled = ['TE', 'EN']
    addCard(s, 'EN10', 21)
    addCard(s, 'TE20', 1)
    expect(linkReady(s)).toBe(true)
    expect(relicPool(s)).toContain('R06')
    expect(relicPool(s)).toContain('R18')
    expect(relicPool(s)).not.toContain('R09')
    addCard(s, 'EN20', 21, 0, { copiedFrom: 'r200' })
    expect(qualified(s.deck, 'EN')).toBe(1)
    expect(relicPool(s)).toContain('R09')
    s.remainingPriority = ['R14', 'R09']
    const offer = relicsFor04(s)
    expect(offer[0]).toBe('R09')
    expose(s, offer)
    expect(s.remainingPriority).toEqual(['R14'])
    s.deck = s.deck.filter((c) => c.id !== 'EN20')
    expect(relicPool(s)).not.toContain('R09')
    s.deck = []
    for (const id of ['SC01', 'SC04', 'SC18', 'TE17', 'TE06']) addCard(s, id, 1)
    expect(validDeck(s.deck, s.ruleset)).toBe(false)
    addCard(s, 'SC05', 1)
    expect(validDeck(s.deck, s.ruleset)).toBe(true)
  })
})

function journey() {
  let s: Run03 = start04(3, 'four', profile())
  let gift: Run04 | undefined
  while (s.phase !== 'RESULT') {
    s = walk03(s, (v) => ['REWARD', 'EXAM_GIFT', 'RESULT'].includes(v.phase))
    if (s.phase === 'REWARD')
      s = take03(s, {
        kind: 'REWARD',
        offerId: s.offer!.id,
        card: [1, 21].includes(s.period) ? s.offer!.cards[0] : null,
      })
    else if (s.phase === 'EXAM_GIFT') {
      gift = current(s)
      s = take03(s, { kind: 'RELIC', visitId: s.visitId, id: s.relicOffer[0] })
      expect(s.phase).toBe('ENROLL')
      expect(s.region).toBe(2)
    }
  }
  if (!gift) throw Error('기념품 누락')
  return { gift, result: current(s) }
}

it('실제 40교시 명령에서 1·20·21·40교시 승리만 정산하고 시험 기념품을 한 번만 준다', () => {
  const { gift, result } = journey()
  expect(gift.relicOffer).toHaveLength(2)
  expect(gift.relicOffer.every((id) => gift.unlockedRelicIds.includes(id))).toBe(true)
  expect(gift.unlockedCardIds).not.toContain('TE15')
  expect(replayRun(exportRun(gift))).toEqual(gift)
  const after = current(take03(gift, { kind: 'RELIC', visitId: gift.visitId, id: null }))
  expect(after.won).toBe(gift.won)
  expect(applyRun(after, after.commands.at(-1)!).ok).toBe(false)
  expect(result.result).toEqual({ won: true })
  expect(runOpened(result)).toEqual(['TE15', 'TE16', 'EN15', 'EN16'])
  expect(exportRun(result)).not.toContain('"receipts":[')
  let p = profile()
  let s = start04(result.seed, result.runId, p)
  const grants: number[] = []
  for (const cmd of result.commands) {
    const raw = exportRun(s)
    const step = applyRun(s, cmd)
    if (!step.ok || !is04(step.state)) throw Error('재현 실패')
    expect(exportRun(s)).toBe(raw)
    const update = settlement(p, s, step.state)
    p = update.profile
    for (const m of update.milestones) grants.push(m.period)
    if (s.period === 20 && update.milestones.length) {
      expect(p.xp.TE).toBe(3)
      expect(p.newlyAvailable).toEqual(['TE15', 'TE16'])
    }
    s = step.state
  }
  expect(grants).toEqual([1, 20, 21, 40])
  expect(p.xp).toEqual({ TE: 3, EN: 3, SC: 0, PE: 0, KO: 0, MU: 0, MA: 0, AR: 0, HI: 0, HO: 0, ET: 0, SO: 0 })
  expect(replayRun(exportRun(s))).toEqual(s)
  const practice = samePractice(s, 'repeat')
  expect(practice.unlockedCardIds).toEqual(s.unlockedCardIds)
  const first = current(walk03(practice, (t) => t.phase === 'REWARD'))
  expect(first.milestones).toEqual([])
  expect(first.offer?.cards).toEqual(result.rewards[0].cards)
  expect(() => settlement(p, s, first)).toThrow()
  const fresh = start04(s.seed, 'new', p)
  expect(fresh.unlockedCardIds).toContain('TE15')
  expect(fresh.unlockedRelicIds).not.toContain('R14')
  const reward = current(walk03(fresh, (t) => t.phase === 'REWARD'))
  const before = replayRun(exportRun(fresh))
  let prev = current(before as Run03)
  for (const cmd of reward.commands) {
    const taken = applyRun(prev, cmd)
    if (!taken.ok || !is04(taken.state)) throw Error('두 번째 판 재현 실패')
    p = settlement(p, prev, taken.state).profile
    prev = taken.state
  }
  expect(p.xp.TE).toBe(4)
  expect(p.newlyAvailable).toContain('R14')
  expect(runOpened(prev)).toEqual(['R14'])
  expect(prev.offer?.cards).toContain('TE15')
  expect(p.newlyAvailable).not.toContain('TE15')
  expect(p.gallerySeen).toEqual([])
}, 25000)

it('구판에는 연구점과 기념품이 없고 게스트·잘못된 계약은 정규 저장이 불가능하다', async () => {
  const raw = readFileSync('tests/fixtures/run-03/3.json', 'utf8').trim()
  const old = replayRun(raw)
  expect(exportRun(old)).toBe(raw)
  const second = walk03(old as Run03, (s) => s.region === 2)
  expect(second.phase).toBe('ENROLL')
  expect('milestones' in second).toBe(false)
  const p = profile()
  const s = start04(3, 'guest', p, 'guest')
  const slot = { state: null, raw: null, error: null, unavailable: false }
  expect(await commitRun(slot, s)).toBeNull()
  expect(await commitDevice({ seat:1, profile: p, slot, unavailable: false }, s)).toBeNull()
  const pending = current(walk03(s, (t) => t.phase === 'REWARD'))
  expect(pending.milestones).toEqual([])
  const tamper = { ...s, unlockedCardIds: [...s.unlockedCardIds, 'TE20'] }
  expect(() => replayRun(exportRun(tamper))).toThrow()
  expect(advanceRun(pending, { kind: 'REWARD', offerId: pending.offer!.id, card: 'TE20' }).ok).toBe(false)
})
