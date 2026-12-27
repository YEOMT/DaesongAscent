import { describe, expect, it } from 'vitest'
import { profile06, route06 } from './route06'
import {
  advanceRun,
  applyRun,
  addCard,
  allowQuestionFight,
  canCraft05,
  commandFor,
  exportRun,
  fusionOptions05,
  is06,
  linkOptions05,
  makePage,
  nextNodes05,
  pool05,
  publicEvent05,
  publicMap05,
  qualified,
  relicReady05,
  replayRun,
  rules06,
  samePractice,
  schedule06,
  start06,
  starterOptions06,
  subjects06,
  validDeck,
  type DualPicks,
  type EventId06,
  type Run06,
  type RunAction,
  type Subject06,
} from '../src/run'
import { settlement } from '../src/run/profile'
import { accept61, beginDual, offer61 } from '../src/run/festival'
import { offerFourth, rarity06 } from '../src/run/reward06'
import { eligible06, branch06 } from '../src/run/events06'
import { roll05, reachable05 } from '../src/run/map05'
import { openSchool05 } from '../src/run/school05'
import scenes from '../src/data06/event-scenes.json'
import outcomes from '../src/data06/event-outcomes.json'

function fresh() {
  return start06(42, 'exam', profile06())
}
function step(s: Run06, c: RunAction) {
  const result = advanceRun(s, c)
  if (!result.ok || !is06(result.state)) throw Error(JSON.stringify(c) + ' in ' + s.phase)
  return result.state
}
function fourth() {
  const s = fresh()
  s.stage = 4
  s.graph = makePage(s.seed, 4)
  s.floor = s.period = 61
  s.enrolled = ['EN', 'TE', 'PE']
  for (const id of ['EN06', 'EN05', 'TE02', 'TE04', 'PE05', 'PE01']) addCard(s, id, 'starter')
  beginDual(s)
  return s
}

describe('두 번째 수강과 61층 실물', () => {
  it('3,360가지 순서에 대해 클릭 순서 독립성, 28개 카드 ID, 열 연계와 일곱 융합, 수령 조합 13,440개를 검증한다', () => {
    const base = fresh(),
      ids = new Set<string>()
    let routes = 0,
      choices = 0
    for (const a of subjects06)
      for (const b of subjects06)
        for (const c of subjects06) {
          const earlier = [a, b, c]
          if (new Set(earlier).size !== 3) continue
          const available = subjects06.filter((k) => !earlier.includes(k))
          for (const [i, x] of available.entries())
            for (const y of available.slice(i + 1)) {
              const plan = schedule06(earlier, [x, y])
              const swapped = schedule06(earlier, [y, x])
              routes++
              if (
                plan.teachers.join() !== swapped.teachers.join() ||
                plan.links.length !== 10 ||
                plan.projects.length !== 7 ||
                new Set(plan.projects).size !== 7
              )
                throw Error(earlier.join() + x + y)
              const s: Run06 = {
                ...base,
                stage: 4,
                floor: 61,
                period: 61,
                currentTeacher: y,
                teachers: [x, y],
                enrolled: plan.enrolled,
                starterBySubject: {},
                reservedUids: [],
              }
              for (const k of s.enrolled) {
                const id = starterOptions06(k)[0]
                s.starterBySubject[k] = id
                addCard(s, id, 'starter')
              }
              if (linkOptions05(s).length !== 10 || fusionOptions05(s).length !== 7)
                throw Error('자격 계산 오류')
              const joint = plan.projects.at(-1)!
              ids.add(joint)
              offer61(s)
              const cards = s.reward61!.cards
              for (let bits = 0; bits < 4; bits++) {
                const t = { ...s }
                const selected = cards.filter((_, idx) => bits & (1 << idx)).map((card) => card.uid)
                if (
                  !accept61(t, s.reward61!.id, selected) ||
                  t.reservedUids.join() !== selected.join() ||
                  t.deck.length !== s.deck.length + selected.length ||
                  canCraft05(t, joint) !== (bits === 3)
                )
                  throw Error('수령 조합 ' + joint)
                choices++
              }
            }
        }
    expect([routes, choices, ids.size]).toEqual([3360, 13440, 28])
    expect(ids.has('MA_KO')).toBe(true)
    expect(ids.has('KO_MA')).toBe(false)
  }, 15000)

  it('수강 취소와 재선택은 덱·지갑·후보를 바꾸지 않고 중복 교체·사본·타 과목·예약을 거절한다', () => {
    const initial = fourth()
    const toggle = (s: Run06, subject: Subject06) => step(s, { kind: 'TOGGLE_SUBJECT', subject })
    const both = toggle(toggle(initial, 'AR'), 'MA')
    const swapped = toggle(toggle(initial, 'MA'), 'AR')
    expect(both.dual).toEqual(swapped.dual)
    expect(advanceRun(both, { kind: 'TOGGLE_SUBJECT', subject: 'SC' }).ok).toBe(false)
    expect(advanceRun(initial, { kind: 'TOGGLE_SUBJECT', subject: 'TE' }).ok).toBe(false)
    const [ma, ar] = [both.dual!.offers.MA![0].uid, both.dual!.offers.AR![0].uid]
    const chosen = step(both, { kind: 'PICK_DUAL', subject: 'MA', uid: ma, replace: 'r001' })
    const back = toggle(toggle(chosen, 'MA'), 'MA')
    expect(back.dual).toEqual(chosen.dual)
    expect(back.deck).toEqual(initial.deck)
    expect(back.won).toBe(initial.won)
    const picks: DualPicks = { MA: { uid: ma, replace: 'r001' }, AR: { uid: ar } }
    const commit = { kind: 'COMMIT_DUAL', picks } as const
    const raw = exportRun(chosen)
    for (const replace of ['r001', 'missing', 'r008'])
      expect(
        advanceRun(chosen, { kind: 'COMMIT_DUAL', picks: { ...picks, AR: { uid: ar, replace } } }).ok,
      ).toBe(false)
    expect(advanceRun(chosen, { kind: 'COMMIT_DUAL', picks: { ...picks, AR: { uid: ma } } }).ok).toBe(false)
    expect(exportRun(chosen)).toBe(raw)
    const bad = structuredClone(chosen)
    bad.bossUid = 'r001'
    expect(advanceRun(bad, commit).ok).toBe(false)
    delete bad.bossUid
    bad.deck[0].copiedFrom = 'copy'
    expect(advanceRun(bad, commit).ok).toBe(false)
    const intro = step(chosen, commit)
    expect(intro.battle).toEqual(step(swapped, commit).battle)
    expect(intro.enrolled).toEqual(['EN', 'TE', 'PE', 'MA', 'AR'])
    expect(intro.activeLink).toBe(false)
    expect(intro.deck).toHaveLength(initial.deck.length + 1)
    expect(intro.battle?.hand.slice(0, 2)).toEqual([ma, ar])
    expect(intro.battle?.enemies[0].hp).toBe(58)
    expect(advanceRun(intro, commit).ok).toBe(false)
  })
})

it('4페이지 128개에서 484,480개 기본 경로와 물음표 전투 추가 280,496개를 따로 센다', () => {
  let direct = 0,
    extra = 0
  type Prefix = {
    count: number
    path: string[]
    fights: number
    streak: number
    used: boolean
    flags: number
    forks: number
  }
  const combat = (k: string) => ['battle', 'intro', 'elite', 'exam'].includes(k)
  const layouts = new Set<string>()
  for (let seed = 0; seed < 128; seed++) {
    const page = makePage(seed, 4)
    layouts.add(page.map((row) => row.map((n) => n.kind).join('.')).join('/'))
    const state = new Map(page.flat().map((n) => [n.id, new Map<string, Prefix>()]))
    const routes = new Set<number>()
    let early = false,
      late = false
    state
      .get(page[0][0].id)!
      .set('start', { count: 1, path: [], fights: 0, streak: 0, used: false, flags: 0, forks: 0 })
    for (const [index, row] of page.entries()) {
      let previous = -1
      for (const n of row) {
        if (
          n.floor !== index + 61 ||
          !state.get(n.id)!.size ||
          n.next.length > 3 ||
          (!n.next.length && n.floor !== 80)
        )
          throw Error(n.id)
        const kinds = new Set<string>()
        for (const id of n.next) {
          const to = page[index + 1].findIndex((x) => x.id === id)
          if (to < 0 || to < previous) throw Error('교차 또는 단절 ' + id)
          previous = to
          kinds.add(page[index + 1][to].kind)
        }
        if (kinds.size !== n.next.length || (kinds.has('elite') && kinds.size === 1))
          throw Error('강제 정예 ' + n.id)
        for (const p of state.get(n.id)!.values()) {
          const options = [n.kind]
          if (n.kind === 'unknown' && allowQuestionFight(page, n.id, p.path, p.used)) options.push('battle')
          for (const k of options) {
            const fights = p.fights + Number(combat(k) && k !== 'exam'),
              streak = combat(k) ? p.streak + 1 : 0
            const forks = p.forks + Number(n.next.length > 1),
              used = p.used || k !== n.kind
            if (streak > 2 || fights > 10) throw Error(n.id)
            let flags = p.flags
            if (k === 'help' && n.floor <= 65) flags |= 1
            if (k === 'elite') flags |= n.floor < 70 ? 2 : 16
            if (n.floor >= 68 && n.floor <= 72) {
              if (k === 'shop') flags |= 4
              if (k === 'lunch' || k === 'infirmary') flags |= 8
            }
            if (k === 'exam') {
              if (fights < 6 || forks < 6) throw Error(n.id)
              if (used) extra += p.count
              else {
                direct += p.count
                routes.add(Number(!!(flags & 2)) + Number(!!(flags & 16)))
                early ||= (flags & 3) === 3
                late ||= (flags & 30) === 28
              }
            } else
              for (const id of n.next) {
                const peers = state.get(id)!,
                  key = [fights, streak, used, flags, forks].join('.'),
                  old = peers.get(key)
                if (old) old.count += p.count
                else
                  peers.set(key, { count: p.count, path: [...p.path, k], fights, streak, used, flags, forks })
              }
          }
        }
      }
    }
    expect(early && late && routes.size === 3).toBe(true)
  }
  expect([direct, extra, layouts.size]).toEqual([484480, 280496, 128])
}, 15000)

function eventFixture(id: EventId06) {
  const s = fourth()
  delete s.dual
  s.enrolled.push('MA', 'AR')
  s.teachers = ['MA', 'AR']
  s.currentTeacher = 'AR'
  s.subject = 'AR'
  s.phase = 'SCHOOL'
  addCard(s, 'MA01', 'starter')
  addCard(s, 'AR01', 'starter')
  s.hp = 76
  s.won = 450
  s.normalOffer = { cards: ['EN06', 'AR01', 'MA01'], chosen: 'EN06' }
  for (const n of s.graph.flat()) {
    if (n.kind !== 'unknown') continue
    s.currentNode = n.id
    s.floor = s.period = n.floor
    s.local = n.floor - 60
    if (reachable05(s, 'shop') && eligible06(s, id)) break
  }
  s.visitId = s.runId + '-' + s.currentNode
  s.room = openSchool05(s, 'event')
  s.room.eventId = id
  s.seenEvents = [id]
  return s
}

it('6종 사건 17결말 가중치의 시작과 끝, 1회 지불·보류·비공개를 검증한다', () => {
  let branches = 0
  for (const id of Object.keys(scenes) as EventId06[]) {
    const base = eventFixture(id)
    const visitId = base.visitId
    expect(publicEvent05(base)).toEqual(scenes[id])
    expect(base.room).not.toHaveProperty('outcomeId')
    expect(base.room!.stock).toEqual([])
    expect(base.room!.targets).toEqual([])
    for (const option of ['A', 'B'] as const) {
      let low = 0
      for (const [i, outcome] of outcomes[id][option].entries()) {
        const high = low + outcome.weight - 1
        expect(branch06(id, option, low)).toBe(i)
        expect(branch06(id, option, high)).toBe(i)
        branches++
        const s = structuredClone(base)
        for (let seed = 0; seed < 256; seed++) {
          s.seed = seed
          const draw = roll05(s, 'event/' + id + '/' + option, 0, 100)
          if (draw >= low && draw <= high) break
        }
        low = high + 1
        const c = commandFor(s, { kind: 'SCHOOL', action: option, visitId })
        expect(applyRun(s, Object.assign({ ...c }, { outcomeId: 0 })).ok).toBe(false)
        let next = step(s, c)
        while (next.room!.step === 'target' || next.room!.step === 'award') {
          expect([next.hp, next.won, next.room?.paid]).toEqual([s.hp, s.won, false])
          expect(next.deck).toEqual(s.deck)
          expect(advanceRun(next, { kind: 'SCHOOL', action: 'LEAVE', visitId }).ok).toBe(false)
          if (id === 'E13') {
            expect(next.room!.outcomeId).toBeUndefined()
            if (next.room!.selected?.length) {
              expect(next.room!.targets).not.toContain(next.room!.selected[0])
              expect(
                advanceRun(next, { kind: 'SCHOOL', action: 'TARGET', uid: next.room!.selected[0], visitId })
                  .ok,
              ).toBe(false)
            }
          }
          next =
            next.room!.step === 'award'
              ? step(next, { kind: 'SCHOOL', action: 'AWARD', visitId, id: next.room!.stock[0] })
              : step(next, { kind: 'SCHOOL', action: 'TARGET', visitId, uid: next.room!.targets[0] })
        }
        expect(next.room).toMatchObject({ paid: true, outcomeId: i, step: 'receipt', line: outcome.after })
        expect(next.eventHistory).toHaveLength(1)
        expect(publicEvent05(next)).toBeNull()
        expect(applyRun(next, c).ok).toBe(false)
        if (id === 'E18') expect(next.won - s.won).toBe(option === 'A' ? [2000, 250, -400][i] : 200)
        if (id === 'E13' && option === 'A' && i === 2) {
          const changed = next.deck.filter((x, j) => x.id !== s.deck[j].id)
          expect(new Set(changed.map((c) => c.id)).size).toBe(2)
          for (const c of changed) expect(rarity06(c.id)).toBe('일반')
        }
        if (id === 'E24' && option === 'B') expect(next.pendingEffects.exchange).toBe(true)
        if (id === 'E30' && option === 'B' && i === 1) expect(next.forfeit).toBe(true)
        if (id === 'E37' && option === 'A')
          expect(next.pendingEffects).toMatchObject({ energy: 2, energy2: -1 })
      }
      expect(low).toBe(100)
    }
  }
  expect(branches).toBe(17)
})

it('수학 할인 전제, 유물, 사본, 순환·희귀 보장과 재추첨을 실제 과목 구성으로 제한한다', () => {
  const s = eventFixture('E29')
  s.phase = 'REWARD'
  expect(pool05(s, 'MA')).not.toContain('MA12')
  addCard(s, 'MA19', 'shop')
  expect(pool05(s, 'MA')).toContain('MA12')
  addCard(s, 'MA04', 'copy', 0, { copiedFrom: 'r100' })
  expect(qualified(s.deck, 'MA')).toBe(2)
  expect(relicReady05(s, 'R31')).toBe(true)
  expect(relicReady05(s, 'R33')).toBe(true)
  expect(relicReady05(s, 'R34')).toBe(true)
  expect(relicReady05(s, 'R35')).toBe(true)
  expect(relicReady05(s, 'R36')).toBe(true)
  const subset = s.deck.filter((c) => ['AR01', 'MA01'].includes(c.id))
  expect(validDeck(subset, rules06)).toBe(false)
  for (const older of ['EN', 'TE', 'PE', 'EN']) {
    s.rareDrought = 3
    const cards = offerFourth(s)
    expect(new Set(cards.map((id) => id.slice(0, 2)))).toEqual(new Set(['MA', 'AR', older]))
    expect(cards.some((id) => ['희귀', '전설'].includes(rarity06(id)))).toBe(true)
    expect(s.rareDrought).toBe(0)
  }
})

it('정규 명령으로 60층→61층, E37, 황금비, E13, 79층 정비, 첫 공동출제와 80층 수료를 복원한다', () => {
  const records = new Map<string, Run06>()
  let previous: Run06 | undefined
  let p = profile06()
  const last = route06(42, (s) => {
    if (previous) {
      const update = settlement(p, previous, s)
      if (update.milestones.length === 2) expect(update.profile.rev).toBe(p.rev + 1)
      p = update.profile
    }
    previous = s
    if (s.phase === 'EXAM_GIFT' && s.floor === 60) records.set('exam60', s)
    if (s.phase === 'DUAL_SELECT' && s.dual!.picks.AR) records.set('dual', s)
    if (s.phase === 'BATTLE' && s.floor === 61 && s.battle!.rev === 0) records.set('intro', s)
    if (s.phase === 'REWARD_61' && s.reward61?.chosen.length === 1) records.set('one', s)
    if (s.phase === 'BATTLE' && s.floor === 66 && s.battle!.rev === 0) records.set('energy', s)
    if (s.phase === 'PROJECT' && s.floor === 66) records.set('craft', s)
    if (s.room?.eventId === 'E13' && s.room.step === 'target' && s.room.selected?.length === 1)
      records.set('print', s)
    if (s.phase === 'MAINTENANCE' && s.floor === 79) records.set('study', s)
    if (s.phase === 'BATTLE' && s.floor === 80 && s.battle!.turn === 2 && !records.has('question'))
      records.set('question', s)
    if (s.phase === 'MAP' && s.floor >= 61) {
      expect(s.completed).toHaveLength(s.floor)
      expect(nextNodes05(s).every((n) => n.floor === s.floor + 1)).toBe(true)
      expect(Object.keys(publicMap05(s)[0][0]).sort()).toEqual(['access', 'floor', 'id', 'kind', 'next', 'x'])
    }
  })
  expect(last.result).toEqual({ won: true })
  expect(last.floor).toBe(80)
  expect(last.completed).toHaveLength(80)
  expect(last.madePairs).toEqual(['MA_AR'])
  expect(last.seenEncounters).toEqual(expect.arrayContaining(['FEST_INTRO', 'FEST_SWEEP', 'FEST_ECHO']))
  expect(last.olderOffers).toEqual(last.olderOffers.map((_, i) => last.enrolled[i % 3]))
  expect(last.milestones.slice(-4).map((m) => [m.period, m.subject, m.points])).toEqual([
    [61, 'MA', 1],
    [61, 'AR', 1],
    [80, 'MA', 0],
    [80, 'AR', 2],
  ])
  expect(p.xp).toMatchObject({ MA: 18, AR: 18 })
  expect(samePractice(last, 'new').previousXp).toMatchObject({ MA: 17, AR: 15 })
  expect(nextNodes05(last)).toEqual([])
  expect(advanceRun(last, { kind: 'ENTER', nodeId: 's5f81c0' }).ok).toBe(false)
  expect(records.get('energy')?.battle?.student.energy).toBe(7)
  const one = records.get('one')!,
    offer = one.reward61!
  const accepted = step(one, { kind: 'REWARD_61', offerId: offer.id, chosenUids: offer.chosen })
  expect(accepted.deck).toHaveLength(one.deck.length + 1)
  expect(accepted.reservedUids).toEqual(offer.chosen)
  expect(
    advanceRun(one, { kind: 'REWARD_61', offerId: offer.id, chosenUids: [...offer.chosen, ...offer.chosen] })
      .ok,
  ).toBe(false)
  expect(applyRun(accepted, accepted.commands.at(-1)!).ok).toBe(false)
  const craft = records.get('craft')!
  const deferred = step(craft, { kind: 'DEFER', visitId: craft.visitId })
  expect(deferred.projectUsed).toBe(false)
  expect(replayRun(exportRun(deferred))).toEqual(deferred)
  for (const key of ['exam60', 'dual', 'intro', 'one', 'energy', 'print', 'study', 'question']) {
    const record = records.get(key)!
    expect(record, key).toBeDefined()
    expect(replayRun(exportRun(record))).toEqual(record)
  }
  expect(replayRun(exportRun(last))).toEqual(last)
}, 30000)

it('E29에서만 새 후보를 한 번 뽑고 순번과 비용을 복원한다', () => {
  let before: Run06 | undefined, after: Run06 | undefined
  route06(4, (s) => {
    if (s.phase === 'REWARD' && s.reroll) before = s
    if (s.phase === 'REWARD' && s.offer?.id.endsWith('-again')) after = s
  })
  expect(after).toBeDefined()
  expect(before!.olderCursor).toBe(after!.olderCursor)
  expect(before!.rareDrought).toBe(after!.rareDrought)
  expect(
    after!.offer!.cards.every(
      (id, i) => id !== before!.offer!.cards[i] && id.slice(0, 2) === before!.offer!.cards[i].slice(0, 2),
    ),
  ).toBe(true)
  expect(replayRun(exportRun(after!))).toEqual(after)
  expect(advanceRun(after!, { kind: 'REROLL', offerId: after!.offer!.id }).ok).toBe(false)
}, 15000)
