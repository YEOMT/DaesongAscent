import { it, expect } from 'vitest'
import {
  applyRun,
  commandFor,
  subjects05,
  addCard,
  runOpened,
  starterOptions05,
  qualified,
  canCraft05,
  fusionOptions05,
  linkOptions05,
  publicMap05,
  publicEvent05,
  makePage,
  allowQuestionFight,
  rules05,
  samePractice,
  validDeck,
  snapshot05,
  type EventId05,
  type SchoolAction,
} from '../src/run'
import { offer05, relicReady05 } from '../src/run/pool05'
import { openSchool05 } from '../src/run/school05'
import { roll05, reachable05, guaranteedBattle } from '../src/run/map05'
import { settlement, validateProfile } from '../src/run/profile'
import { candidates05 } from '../src/run/events05'
import { manuscriptSources } from '../src/run/capabilities05'
import scenes from '../src/data05/event-scenes.json'
import outcomes from '../src/data05/event-outcomes.json'
import validation from '../src/data05/route-validation.json'
import { search } from '../scripts/ascent/decide'
import {
  advanceRun,
  start05,
  blankProfile,
  is05,
  nextNodes05,
  canUpgrade,
  canRemove,
  partner05,
  type Run05,
  type RunAction,
  type Node05,
  type Subject05,
  exportRun,
  replayRun,
} from '../src/run/index'
import type { Command } from '../src/core'
const prefs = [
  'KO01',
  'KO04',
  'KO13',
  'KO12',
  'KO07',
  'MU01',
  'MU04',
  'MU05',
  'MU07',
  'MU10',
  'MU11',
  'EN12',
  'EN06',
  'EN02',
  'EN04',
  'SC05',
  'TE01',
  'TE02',
  'PE04',
]
function take(s: Run05, action: RunAction) {
  const step = advanceRun(s, action)
  if (!step.ok || !is05(step.state))
    throw Error([s.phase, s.floor, JSON.stringify(action), step.ok ? 'ruleset' : step.error].join(' '))
  return step.state
}
function preferred(s: Run05) {
  const scores: Record<string, number> = {
    elite: s.stage === 1 ? 100 : -25,
    unknown: 3,
    lunch: 10,
    infirmary: 10,
    help: 3,
    shop: 5,
  }
  const cache = new Map<string, number>()
  function value(n: Node05): number {
    const seen = cache.get(n.id)
    if (seen !== undefined) return seen
    const future = s.graph[n.floor % 20]?.filter((x) => n.next.includes(x.id)).map(value) ?? []
    const points = (scores[n.kind] ?? 0) + Math.max(0, ...future)
    cache.set(n.id, points)
    return points
  }
  return nextNodes05(s).sort((a, b) => value(b) - value(a))[0]
}
function route(seed: number, visit: (s: Run05) => void, subjects: Subject05[] = ['EN', 'KO', 'MU']) {
  let s = start05(seed, 'sample', blankProfile('test'))
  let queue: Command[] = []
  while (s.rev < 700) {
    visit(s)
    const { stage, visitId, room, phase } = s
    let action: RunAction
    const sub = subjects[stage - 1]
    const basic = s.deck.find((c) => c.id === 'BA01' && canRemove(s, c.uid))
    const school = { kind: 'SCHOOL', visitId } as const
    switch (phase) {
      case 'ENROLL':
        action = { kind: 'CHOOSE_SUBJECT', subject: sub }
        break
      case 'STARTER':
        action = {
          kind: 'COMMIT_COURSE',
          id:
            sub === 'TE'
              ? 'TE02'
              : sub === 'EN'
                ? 'EN06'
                : sub === 'SC'
                  ? 'SC05'
                  : sub === 'PE'
                    ? 'PE04'
                    : sub + '01',
          tutorial: false,
          ...(s.stage > 1 && basic ? { replaceUid: basic.uid } : {}),
        }
        break
      case 'MAP':
        action = { kind: 'ENTER', nodeId: preferred(s).id }
        break
      case 'BATTLE':
        if (!queue.length) queue = [...search(s.battle!, false, 40).commands]
        action = { kind: 'COMBAT', command: queue.shift()! }
        break
      case 'REWARD':
        queue = []
        action = {
          kind: 'REWARD',
          offerId: s.offer!.id,
          card:
            s.local === 1
              ? partner05(s)
              : (prefs.find((id) => s.offer!.cards.includes(id) && !s.deck.some((c) => c.id === id)) ?? null),
        }
        break
      case 'EXAM_GIFT':
      case 'RELIC':
        queue = []
        action = { kind: 'RELIC', visitId, id: s.relicOffer[0] }
        break
      case 'PROJECT':
      case 'MAINTENANCE': {
        const card =
          prefs.map((id) => s.deck.find((c) => c.id === id && canUpgrade(s, c.uid))).find((x) => !!x) ??
          s.deck.find((c) => canUpgrade(s, c.uid))
        action =
          phase === 'PROJECT' && s.local < 10
            ? { kind: 'DEFER', visitId }
            : card
              ? { kind: 'UPGRADE', visitId, uid: card.uid }
              : { kind: 'PASS', visitId }
        break
      }
      case 'SCHOOL': {
        const r = room!
        if (r.step === 'extra')
          action = { ...school, action: 'EXTRA', uid: s.deck.find((c) => canUpgrade(s, c.uid))!.uid }
        else if (r.step === 'target') action = { ...school, action: 'TARGET', uid: r.targets[0] }
        else if (r.step === 'award') action = { ...school, action: 'AWARD', id: r.stock[0] }
        else if (r.step === 'choose' && r.kind === 'event' && r.eventId === 'E08')
          action = { ...school, action: 'B' }
        else if (r.step === 'choose' && r.kind === 'event' && r.eventId === 'E35')
          action = { ...school, action: 'B' }
        else if (r.step === 'choose' && r.kind === 'event' && r.eventId === 'E11')
          action = { ...school, action: 'A' }
        else if (r.step === 'choose' && r.kind === 'help' && r.services.includes('REMOVE') && basic)
          action = { ...school, action: 'REMOVE', uid: basic.uid }
        else if (
          r.step === 'choose' &&
          r.kind === 'shop' &&
          s.won >= 600 &&
          !r.sold.includes('bread') &&
          s.hp < 80
        )
          action = { ...school, action: 'BUY', id: 'bread' }
        else if (r.step === 'choose' && ['lunch', 'infirmary', 'empty'].includes(r.kind) && s.hp < 80)
          action = { ...school, action: 'HEAL' }
        else action = { ...school, action: 'LEAVE' }
        break
      }
      case 'RESULT':
        return s
      default:
        throw Error(phase)
    }
    s = take(s, action)
  }
  throw Error('Exceeded turn limit')
}

it('신규 유물은 정신력 5와 실제 원고 기록 가능 여부를 확인한다', () => {
  const p = blankProfile('test')
  p.xp.KO = p.xp.MU = 18
  const s = start05(42, 'test', p)
  s.enrolled = ['KO', 'MU']
  s.deck = []
  addCard(s, 'MU05', 'starter')
  addCard(s, 'KO07', 'reward')
  expect(relicReady05(s, 'R29')).toBe(true)
  expect(relicReady05(s, 'R30')).toBe(true)
  expect(relicReady05(s, 'R28')).toBe(false)
  addCard(s, 'KO02', 'reward')
  expect(relicReady05(s, 'R28')).toBe(true)
  expect(relicReady05(s, 'R26')).toBe(true)
  s.deck = s.deck.filter((c) => c.id !== 'MU05')
  addCard(s, 'MU03', 'reward')
  expect(manuscriptSources(s.deck).attack).toBe(false)
  expect(relicReady05(s, 'R26')).toBe(false)
  addCard(s, 'BA03', 'starter')
  expect(relicReady05(s, 'R26')).toBe(true)
})

it('시드 0~127의 384페이지가 기준 경로 수와 일치한다', () => {
  let routes = 0
  const kinds = new Set<string>()
  for (let seed = 0; seed < 128; seed++)
    for (const stage of [1, 2, 3]) {
      const page = makePage(seed, stage)
      expect(page).toHaveLength(20)
      kinds.add(page.map((row) => row.map((n) => n.kind).join(',')).join('/'))
      const count = new Map<string, number>([[page[0][0].id, 1]])
      for (const [i, row] of page.entries()) {
        const next = page[i + 1] ?? []
        let crossed = -1
        for (const n of row) {
          if (
            n.floor !== (stage - 1) * 20 + i + 1 ||
            !count.has(n.id) ||
            n.next.length > 3 ||
            (!n.next.length && i !== 19)
          )
            throw Error(n.id)
          for (const id of n.next) {
            const to = next.findIndex((x) => x.id === id)
            if (to < 0 || to < crossed) throw Error(n.id + ' → ' + id)
            crossed = to
            count.set(id, (count.get(id) ?? 0) + count.get(n.id)!)
          }
        }
      }
      routes += count.get(page[19][0].id)!
    }
  expect(routes).toBe(validation.totalRoutes)
  expect(kinds.size).toBe(validation.distinctKindLayouts)
})

it('120가지 수강 순서에서 세 번째 교사, 세 연계와 두 융합, 복사·강화·임시 자격을 독립 검증한다', () => {
  let count = 0
  for (const a of subjects05)
    for (const b of subjects05)
      for (const c of subjects05) {
        if (new Set([a, b, c]).size !== 3) continue
        count++
        let s = start05(count, 'school', blankProfile('p'))
        s.stage = 3
        s.floor = s.period = 41
        s.graph = makePage(s.seed, 3)
        s.enrolled = [a, b]
        s.currentTeacher = b
        for (const k of [a, b]) addCard(s, starterOptions05(k)[0], 'starter')
        expect(advanceRun(s, { kind: 'CHOOSE_SUBJECT', subject: b }).ok).toBe(false)
        s = take(s, { kind: 'CHOOSE_SUBJECT', subject: c })
        const links = linkOptions05(s, c)
        expect(links).toHaveLength(3)
        const commit: RunAction = {
          kind: 'COMMIT_COURSE',
          tutorial: false,
          id: s.starterChoices![0],
          link: links[0],
        }
        expect(advanceRun(s, { ...commit, replaceUid: 'missing' }).ok).toBe(false)
        expect(advanceRun(s, { ...commit, link: 'bad' }).ok).toBe(false)
        s = take(s, commit)
        expect(s.currentTeacher).toBe(c)
        expect(s.battle?.runConfig?.subject).toBe(c)
        expect(s.battle?.hand).toContain(s.starterUid)
        expect(s.activeLink).toBe(links[0])
        expect(linkOptions05(s)).toHaveLength(3)
        const options = fusionOptions05(s)
        expect(options).toHaveLength(2)
        expect(options.every((pair) => pair.split('_').includes(c) && !canCraft05(s, pair))).toBe(true)
        for (const k of [a, b, c]) {
          const [one, two] = starterOptions05(k)
          addCard(s, one, 'dup', 1)
          addCard(s, two, 'temp', 0, { temporary: true })
          addCard(s, two, 'copy', 1, { copiedFrom: s.starterUid })
          expect(qualified(s.deck, k)).toBe(1)
          addCard(s, two, 'new')
        }
        expect(options.every((pair) => canCraft05(s, pair))).toBe(true)
      }
  expect(count).toBe(120)
})

it('후보를 정한 뒤 섞고 거절해도 이전 과목 순번을 넘긴다', () => {
  const positions = new Set<number>()
  for (let seed = 0; seed < 25; seed++) {
    const s = start05(seed, 'reward', blankProfile('p'))
    s.stage = 3
    s.floor = s.period = 41
    s.currentTeacher = 'MU'
    s.enrolled = ['EN', 'KO', 'MU']
    s.starterId = 'MU02'
    s.activeLink = 'KO_MU'
    for (const k of s.enrolled) addCard(s, k + '01', 'starter')
    for (let j = 0; j < 7; j++) {
      const cards = offer05(s)
      if (!j) positions.add(cards.indexOf('MU05'))
      expect(new Set(cards).size).toBe(3)
      expect(cards.filter((id) => id.startsWith('MU'))).toHaveLength(2)
      expect(cards.some((id) => id.startsWith(j % 2 ? 'EN' : 'KO') && id !== 'KO01' && id !== 'EN01')).toBe(
        true,
      )
      expect(cards.every((id) => s.unlockedCardIds.includes(id))).toBe(true)
      s.rewards.push({ id: 'offer' + j, cards, period: 41 + j, chosen: null })
    }
  }
  expect([...positions].sort()).toEqual([0, 1, 2])
})

it('EN→KO→MU 실제 명령으로 두 정예·물음표 전투·결과 대기를 거쳐 60회 완료하고 정산과 재현을 검증한다', () => {
  const saves = new Map<string, Run05>()
  let p = blankProfile('test')
  let previous: Run05 | undefined
  const final = route(42, (s) => {
    if (previous) {
      p = settlement(p, previous, s).profile
      expect(applyRun(s, s.commands.at(-1)!).ok).toBe(false)
    }
    previous = s
    if (
      s.phase === 'EXAM_GIFT' ||
      s.phase === 'PROJECT' ||
      s.phase === 'MAINTENANCE' ||
      s.phase === 'STARTER' ||
      s.room?.step === 'target' ||
      s.phase === 'RESULT'
    )
      saves.set(s.phase + s.floor, s)
    if (s.phase === 'MAP') {
      expect(s.completed).toHaveLength(s.floor)
      const map = publicMap05(s)
      expect(
        map
          .flat()
          .filter((n) => n.access === 'next')
          .map((n) => n.id)
          .sort(),
      ).toEqual(
        nextNodes05(s)
          .map((n) => n.id)
          .sort(),
      )
      expect(Object.keys(map[0][0]).sort()).toEqual(['access', 'floor', 'id', 'kind', 'next', 'x'])
      expect(advanceRun(s, { kind: 'ENTER', nodeId: s.currentNode }).ok).toBe(false)
      const unfinished = { ...s, roomComplete: false }
      expect(advanceRun(unfinished, { kind: 'ENTER', nodeId: nextNodes05(s)[0].id }).ok).toBe(false)
      const command = commandFor(s, { kind: 'ENTER', nodeId: nextNodes05(s)[0].id })
      expect(applyRun(s, Object.assign(command, { room: 'event' })).ok).toBe(false)
      if (s.commands.at(-1)?.kind === 'DEFER') saves.set('defer', s)
    }
    if (s.phase === 'REWARD') {
      expect(s.cashGain).toBe(
        s.local === 1
          ? 400
          : s.graph[s.local - 1].find((n) => n.id === s.currentNode)?.kind === 'elite'
            ? 450
            : 250,
      )
      if (s.local === 1) expect(s.offer!.cards).toContain(partner05(s))
    }
    if (s.phase === 'BATTLE' && s.battle!.rev === 0) {
      expect(s.battle!.runConfig!.period).toBe(s.period)
      if (s.battle!.runConfig!.companionUid) {
        expect(s.battle!.hand).toContain(s.battle!.runConfig!.companionUid)
        expect(s.battle!.hand).toContain(s.battle!.runConfig!.reservedUid)
      }
    }
  })
  expect(final.result).toEqual({ won: true })
  expect(final.floor).toBe(60)
  expect(final.completed.map((n) => n.floor)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1))
  expect(final.completed.map((n) => n.nodeId)).toEqual(final.path)
  expect(final.completed.filter((n) => n.kind === 'exam').map((n) => n.floor)).toEqual([20, 40, 60])
  expect(final.seenEncounters).toEqual(expect.arrayContaining(['GRADING', 'BROADCAST']))
  expect(final.milestones.map((m) => m.period)).toEqual([1, 20, 21, 40, 41, 60])
  expect(runOpened(final)).toEqual(['EN15', 'EN16', 'KO15', 'KO16', 'MU15', 'MU16'])
  expect(p.xp).toMatchObject({ EN: 3, KO: 3, MU: 3 })
  expect(samePractice(final, 'repeat').unlockedCardIds).not.toContain('KO15')
  expect(start05(42, 'next', p).unlockedCardIds).toContain('KO15')
  expect(nextNodes05(final)).toEqual([])
  expect(advanceRun(final, { kind: 'ENTER', nodeId: 's4f61c0' }).ok).toBe(false)
  const graphs = [...final.previousGraphs, final.graph]
  const fights = final.completed.filter(
    (n) => n.kind === 'battle' && graphs.flat(2).find((x) => x.id === n.nodeId)?.kind === 'unknown',
  )
  expect(fights.length).toBeGreaterThan(0)
  for (const { nodeId, floor } of fights) {
    const stage = Math.floor((floor - 1) / 20),
      page = graphs[stage]
    const path = final.completed.slice(20 * stage, floor - 1).map((n) => n.kind)
    expect(allowQuestionFight(page, nodeId, path, false)).toBe(true)
    expect(allowQuestionFight(page, nodeId, path, true)).toBe(false)
    expect(allowQuestionFight(page, nodeId, [...path, 'elite'], false)).toBe(false)
  }
  for (const key of [
    'defer',
    'PROJECT13',
    'SCHOOL10',
    'EXAM_GIFT40',
    'STARTER41',
    'MAINTENANCE59',
    'RESULT60',
  ]) {
    const state = saves.get(key)!
    expect(state, key).toBeDefined()
    expect(replayRun(exportRun(state))).toEqual(state)
  }
  const tampered = { ...final, floor: 59 }
  expect(() => replayRun(exportRun(tampered))).toThrow()
}, 30000)

function eventFixture() {
  const s = start05(8, 'event', blankProfile('p'))
  s.stage = 3
  s.graph = makePage(s.seed, 3)
  s.enrolled = ['EN', 'KO', 'MU']
  s.currentTeacher = 'MU'
  for (const k of s.enrolled) addCard(s, k + '01', 'starter')
  s.hp = 78
  s.won = 1200
  s.phase = 'SCHOOL'
  const n = s.graph.flat().find((x) => {
    if (x.kind !== 'unknown') return false
    s.floor = s.period = x.floor
    s.local = x.floor - 40
    s.currentNode = x.id
    return reachable05(s, 'shop') && reachable05(s, 'lunch') && guaranteedBattle(s)
  })!
  s.visitId = s.runId + '-' + n.id
  return s
}
function choose(s: Run05, action: SchoolAction['action'], more: Partial<SchoolAction> = {}) {
  return take(s, { kind: 'SCHOOL', visitId: s.visitId, action, ...more })
}
it('14개 사건의 모든 가중 분기에서 선택 전 비공개, 대상 확정 전 보류, 확정 후 단 한 번 반영한다', () => {
  const fixture = eventFixture()
  expect(candidates05(fixture).sort()).toEqual(['E31', 'E32', 'E33', 'E34', 'E35', 'E36'])
  for (const id of Object.keys(scenes) as EventId05[])
    for (const option of ['A', 'B'] as const) {
      let low = 0
      for (const [branch, o] of outcomes[id][option].entries()) {
        const s = structuredClone(fixture)
        s.room = openSchool05(s, 'event')
        Object.assign(s.room, { eventId: id })
        s.seenEvents = [id]
        expect(publicEvent05(s)).toEqual(scenes[id])
        expect(s.room).not.toHaveProperty('outcomeId')
        expect(s.room.targets).toEqual([])
        expect(s.room.stock).toEqual([])
        for (let seed = 0; seed < 500; seed++) {
          s.seed = seed
          const n = roll05(s, 'event/' + id + '/' + option, 0, 100)
          if (n >= low && n < low + o.weight) break
        }
        low += o.weight
        const malicious = Object.assign(
          commandFor(s, { kind: 'SCHOOL', visitId: s.visitId, action: option }),
          { roll: 0, won: 1200 },
        )
        expect(applyRun(s, malicious).ok).toBe(false)
        let next = choose(s, option)
        expect(next.room?.outcomeId).toBe(branch)
        expect(publicEvent05(next)).toBeNull()
        expect(advanceRun(next, { kind: 'SCHOOL', visitId: s.visitId, action: 'B' }).ok).toBe(false)
        if (next.room!.step !== 'receipt') {
          expect(next.hp).toBe(s.hp)
          expect(next.won).toBe(s.won)
          expect(next.room?.paid).toBe(false)
          expect(next.deck).toEqual(s.deck)
          expect(advanceRun(next, { kind: 'SCHOOL', visitId: s.visitId, action: 'LEAVE' }).ok).toBe(false)
          next =
            next.room!.step === 'target'
              ? choose(next, 'TARGET', { uid: next.room!.targets[0] })
              : choose(next, 'AWARD', { id: next.room!.stock[0] })
        }
        expect(next.room).toMatchObject({ paid: true, line: o.after, step: 'receipt' })
        expect(next.eventHistory).toHaveLength(1)
        expect(next.eventHistory[0].line).toBe(o.after)
        if (id === 'E31' && option === 'A') expect(next.room?.result).toBe('체력 +2')
        if (id === 'E33' && option === 'B') expect(next.won).toBe(s.won - 400)
        if (id === 'E36' && option === 'B') expect(next.eventUid).toBeTruthy()
      }
    }
})
it('프로필을 검증한 다음 옛 읽음과 알림을 보존하고 신규 연구점만 확장한다', () => {
  const old = {
    ...blankProfile('old'),
    xp: { EN: 4, SC: 0, TE: 0, PE: 0 },
    newlyAvailable: ['EN15'],
    gallerySeen: ['EN16'],
  }
  const s = start05(1, 'test', old)
  expect(s.previousXp).toEqual({ ...old.xp, KO: 0, MU: 0 })
  expect(s.priorityIds).toEqual(old.newlyAvailable)
  expect(() => validateProfile({ ...old, xp: { ...old.xp, KO: 5 } })).toThrow()
  const full = snapshot05({ EN: 18, SC: 18, TE: 18, PE: 18, KO: 18, MU: 18 })
  expect(full.cards).toHaveLength(120)
  expect(full.relics).toHaveLength(30)
  expect(relicReady05(s, 'R25')).toBe(false)
  s.enrolled.push('KO')
  addCard(s, 'KO01', 'starter')
  expect(relicReady05(s, 'R25')).toBe(true)
  expect(
    validDeck(
      s.deck.filter((c) => c.id !== 'BA01' && c.id !== 'BA03' && c.id !== 'KO01'),
      rules05,
    ),
  ).toBe(false)
})
