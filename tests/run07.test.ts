import { it, expect } from 'vitest'
import { route07, profile07 } from './route07'
import {
  advanceRun,
  applyRun,
  commandFor,
  addCard,
  is07,
  makePage,
  bellPair,
  publicEvent05,
  allowQuestionFight,
  majorOptions,
  subjects07,
  schedule07,
  starterOptions07,
  snapshot07,
  blankProfile,
  start07,
  start06,
  partner05,
  relicPool05,
  canCraft05,
  linkOptions05,
  fusionOptions05,
  qualified,
  exportRun,
  replayRun,
  samePractice,
  type Run07,
  type RunAction,
  type EventId07,
  type Node05,
} from '../src/run'
import { rarity06 } from '../src/run/reward06'
import { offerFifth, formation07, opening07 } from '../src/run/dawn07'
import { createRunBattle, plan, type EncounterId } from '../src/core'
import { victory05 } from '../src/run/advance05'
import { beginDual, offer61 } from '../src/run/festival'
import { branch07, eligible07 } from '../src/run/events07'
import { candidates05 } from '../src/run/events05'
import { settlement } from '../src/run/profile'
import { roll05, reachable05 } from '../src/run/map05'
import scenes from '../src/data07/event-scenes.json'
import outcomes from '../src/data07/event-outcomes.json'

const fresh = () => start07(42, 'dawn', blankProfile('student'))
function step(s: Run07, c: RunAction) {
  const result = advanceRun(s, c)
  if (!result.ok || !is07(result.state)) throw Error([s.phase, s.floor, JSON.stringify(c)].join(' '))
  return result.state
}

function exam() {
  const s = fresh()
  s.phase = 'BATTLE'
  s.floor = s.period = 80
  s.stage = 4
  s.local = 20
  s.graph = makePage(s.seed, 4)
  s.resolvedPath = Array(19).fill('battle')
  s.currentNode = s.graph.at(-1)![0].id
  s.visitId = s.runId + '-' + s.currentNode
  s.enrolled = ['MU', 'EN', 'PE', 'MA', 'AR']
  s.teachers = ['MA', 'AR']
  s.currentTeacher = s.subject = 'AR'
  s.won = 600
  s.hp = 29
  for (const id of ['MU01', 'MU04', 'EN06', 'EN12', 'PE05', 'PE04', 'MA01', 'MA04', 'AR01', 'AR04'])
    addCard(s, id, 'starter')
  addCard(s, 'AR01', 'help', 0, { copiedFrom: s.deck.find((c) => c.id === 'AR01')!.uid })
  addCard(s, 'MA_AR', 'project')
  s.madePairs = ['MA_AR']
  s.projectUsed = true
  return s
}

function major() {
  const s = exam()
  victory05(s)
  return step(s, { kind: 'RELIC', visitId: s.visitId, id: null })
}

it('80층 두 영수증과 올림 회복 이후 인턴·첨삭·0장·기념품 부재를 분리한다', () => {
  const s = exam()
  victory05(s)
  expect(s).toMatchObject({
    phase: 'EXAM_GIFT',
    hp: 55,
    won: 1100,
    cashGain: 500,
    milestones: [
      { subject: 'MA', points: 2, period: 80 },
      { subject: 'AR', points: 2, period: 80 },
    ],
  })
  expect(s.relicOffer).toHaveLength(2)
  const m = step(s, { kind: 'RELIC', visitId: s.visitId, id: null })
  expect(m).toMatchObject({ phase: 'MAJOR', stage: 5, period: 81, won: 1100, hp: 55 })
  const c = { kind: 'MAJOR', subject: 'AR', method: 'intern', visitId: m.visitId } as const
  const start = step(m, c)
  expect(start.majorRelic).toBe('SP_AR')
  expect(start.relics).not.toContain('SP_AR')
  expect(start.bellSubjects).toEqual(['MU', 'AR'])
  const first = start.battle!.hand[0]
  expect(start.deck.find((x) => x.uid === first)).toMatchObject({ subject: 'AR', upgrade: 0 })
  expect(start.deck.find((x) => x.uid === first)?.copiedFrom).toBeUndefined()
  expect(start.battle?.runConfig).toMatchObject({
    period: 81,
    encounter: 'DAWN_PAPER',
    reservedUid: first,
    major: 'AR',
    majorRelic: 'SP_AR',
  })
  expect(applyRun(start, commandFor(m, c)).ok).toBe(false)
  expect(advanceRun(start, c).ok).toBe(false)
  expect(advanceRun(m, { ...c, subject: 'SO' }).ok).toBe(false)
  expect(advanceRun(m, { ...c, visitId: 'old' }).ok).toBe(false)
  expect(majorOptions(m, 'AR').editable).toHaveLength(3)
  const edited = step(m, { ...c, method: 'edit' })
  const artwork = edited.deck.filter((x) => x.subject === 'AR')
  expect(artwork.map((x) => x.upgrade)).toEqual([1, 1, 1])
  expect(artwork.map((x) => x.uid)).toContain(edited.battle?.hand[0])
  expect(edited.deck.find((x) => x.id === 'MA_AR')?.upgrade).toBe(0)
  expect(linkOptions05(edited)).toHaveLength(10)
  expect(fusionOptions05(edited)).toHaveLength(3)
  expect(fusionOptions05(edited).every((id) => id.includes('AR') && canCraft05(edited, id))).toBe(true)
  expect(qualified(artwork, 'AR')).toBe(2)
  expect(step(m, { ...c, subject: 'MU' }).bellSubjects).toEqual(['EN', 'MU'])
  m.deck = m.deck.filter((x) => x.subject !== 'AR')
  expect(majorOptions(m, 'AR')).toMatchObject({ intern: true, edit: false })
  expect(advanceRun(m, { ...c, method: 'edit' }).ok).toBe(false)
  expect(step(m, c).battle?.runConfig?.reservedUid).toBeUndefined()
  const noGifts = exam()
  noGifts.relics = [...noGifts.unlockedRelicIds]
  victory05(noGifts)
  expect(noGifts).toMatchObject({ phase: 'MAJOR', won: 1400 })
})

it('경시대회 39/40 경계, 추첨 직후 복구, 미보유 우선, 전부 보유한 경우에만 사본과 단일 UID', () => {
  for (const roll of [39, 40]) {
    const s = major()
    while (roll05(s, 'major07', 0, 100) !== roll) s.seed++
    const choose = { kind: 'MAJOR', subject: 'AR', method: 'contest', visitId: s.visitId } as const
    const prize = step(s, choose),
      o = prize.majorOffer!
    expect(prize.phase).toBe('PRIZE')
    expect(prize.nextUid).toBe(s.nextUid + 1)
    expect(o).toMatchObject({ roll, rarity: roll === 39 ? '전설' : '희귀' })
    expect(o.cards.length).toBe(roll === 39 ? 1 : 2)
    expect(
      o.cards.every((c) => !Object.hasOwn(c, 'uid') && !c.copiedFrom && c.upgrade === Number(roll === 40)),
    ).toBe(true)
    const accept = { kind: 'PRIZE', offerId: o.id, visitId: prize.visitId, id: o.cards[0].id } as const
    const won = step(JSON.parse(JSON.stringify(prize)), accept)
    expect(won.nextUid).toBe(prize.nextUid)
    expect(won.battle!.hand[0]).toBe(o.newUid)
    expect(won.majorReceipt?.chosen).toBe(accept.id)
    expect(advanceRun(prize, { ...accept, id: 'AR03' }).ok).toBe(false)
    expect(advanceRun(prize, { ...accept, offerId: 'other' }).ok).toBe(false)
    expect(advanceRun(won, accept).ok).toBe(false)
    const forged = structuredClone(prize)
    forged.majorOffer!.cards[0].id = 'AR03'
    expect(advanceRun(forged, { ...accept, id: 'AR03' }).ok).toBe(false)
    for (const c of o.cards) addCard(s, c.id, 65)
    const copies = step(s, choose).majorOffer!.cards
    expect(copies.every((c) => c.copiedFrom && s.deck.find((x) => x.uid === c.copiedFrom)?.id === c.id)).toBe(
      true,
    )
  }
})

it('12과목 첫 선택 36개, 초기 희귀·전설, 개방 240종과 일반 48종, 구판 격리', () => {
  const freshProfile = blankProfile('admission')
  const initial = snapshot07(freshProfile.xp)
  for (const subject of subjects07) {
    const pool = initial.cards.filter((id) => id.startsWith(subject))
    expect(pool.map(rarity06)).toEqual(expect.arrayContaining(['희귀', '전설']))
    const s = step(fresh(), { kind: 'CHOOSE_SUBJECT', subject })
    expect(s.starterChoices).toEqual(starterOptions07(subject))
    expect(new Set(s.starterChoices).size).toBe(3)
    for (const id of s.starterChoices!) {
      const start = step(s, { kind: 'COMMIT_COURSE', id, tutorial: false })
      expect(start.battle?.cards[start.battle.hand[0]].id).toBe(id)
      expect(start.enrolled).toEqual([subject])
      if (['HI', 'HO', 'ET', 'SO'].includes(subject))
        expect(partner05(start)).toBe(subject + '0' + (Number(id.slice(2)) + 3))
    }
    freshProfile.xp[subject] = 18
  }
  const max = snapshot07(freshProfile.xp)
  expect(new Set(max.cards).size).toBe(240)
  expect(new Set(max.relics).size).toBe(48)
  expect(max.relics.some((id) => id.startsWith('SP_'))).toBe(false)
  const old = start06(40, 'old', freshProfile)
  expect(advanceRun(old, { kind: 'CHOOSE_SUBJECT', subject: 'HI' }).ok).toBe(false)
  expect(Object.keys(old.previousXp)).toHaveLength(8)
  expect(is07(old)).toBe(false)
})

it('47,520개 수강 순서와 237,600가지 심화에서 66쌍과 마지막 종 132개 순서를 검증한다', () => {
  const pairs = new Map<string, number>(),
    bells = new Map<string, number>(),
    sets = new Set<string>()
  let count = 0
  for (const a of subjects07)
    for (const b of subjects07)
      for (const c of subjects07) {
        const prior = [a, b, c]
        if (new Set(prior).size < 3) continue
        const remaining = subjects07.filter((k) => !prior.includes(k))
        for (const [i, x] of remaining.entries())
          for (const y of remaining.slice(i + 1)) {
            const p = schedule07(prior, [y, x])
            if (
              p.teachers[0] !== x ||
              p.teachers[1] !== y ||
              new Set(p.links).size !== 10 ||
              new Set(p.projects).size !== 7
            )
              throw Error(prior.join())
            const key = p.links[9]
            pairs.set(key, (pairs.get(key) ?? 0) + 1)
            sets.add([...p.enrolled].sort().join())
            for (const k of p.enrolled) {
              const pair = bellPair(p.enrolled, k).join('_')
              bells.set(pair, (bells.get(pair) ?? 0) + 1)
            }
            count++
          }
      }
  expect([count, sets.size, pairs.size, bells.size]).toEqual([47520, 792, 66, 132])
  expect(new Set(pairs.values())).toEqual(new Set([720]))
  expect(new Set(bells.values())).toEqual(new Set([1800]))
  expect(pairs.get('HI_EN')).toBe(720)
  const s = fresh()
  s.stage = 4
  s.floor = s.period = 61
  s.enrolled = ['MU', 'EN', 'PE']
  s.graph = makePage(s.seed, 4)
  beginDual(s)
  expect(Object.keys(s.dual!.offers)).toHaveLength(9)
  const t = step(step(s, { kind: 'TOGGLE_SUBJECT', subject: 'SO' }), {
    kind: 'TOGGLE_SUBJECT',
    subject: 'HI',
  })
  const open = step(t, {
    kind: 'COMMIT_DUAL',
    picks: { HI: { uid: t.dual!.offers.HI![1].uid }, SO: { uid: t.dual!.offers.SO![2].uid } },
  })
  expect(open.teachers).toEqual(['HI', 'SO'])
  offer61(open)
  expect(open.reward61?.cards.map((c) => c.id)).toEqual(['HI05', 'SO06'])
})

it('5페이지 128시드에서 138,392개 기본 경로와 137,168개 물음표 전투 경로를 검사한다', () => {
  let fixed = 0,
    additional = 0
  const candidates = new Set<number>()
  for (let seed = 0; seed < 128; ++seed) {
    const graph = makePage(seed, 5)
    const byId = new Map(graph.flat().map((n) => [n.id, n]))
    const allowed = new Map<string, boolean>()
    const elites = new Set<number>()
    for (const [i, row] of graph.entries()) {
      if (row.length < 1 || row.length > 4) throw Error('폭')
      for (const n of row) {
        const next = n.next.map((id) => byId.get(id)!)
        const kinds = new Set(next.map((x) => x.kind))
        if (
          n.floor !== 81 + i ||
          n.next.length > 3 ||
          (!next.length && i !== 19) ||
          next.some((x) => x.floor !== n.floor + 1) ||
          kinds.size !== next.length ||
          (kinds.has('elite') && !kinds.has('battle'))
        )
          throw Error(n.id)
      }
    }
    function visit(n: Node05, fights: number, streak: number, bonus: boolean, elite: number, forks: number) {
      if (n.floor === 98) {
        if (fights < 5 || fights > (bonus ? 10 : 9) || forks < 6 || forks > 13) throw Error(n.id)
        elites.add(elite)
        if (bonus) additional++
        else fixed++
        return
      }
      const combat = ['intro', 'battle', 'elite'].includes(n.kind)
      const consecutive = combat ? streak + 1 : 0
      if (consecutive > 2) throw Error(n.id)
      let fight = false
      if (n.kind === 'unknown' && !bonus) {
        const k = n.id + '/' + fights + '/' + streak
        if (!allowed.has(k))
          allowed.set(
            k,
            allowQuestionFight(
              graph,
              n.id,
              [...Array(fights).fill('battle'), ...(streak ? [] : ['shop'])],
              false,
            ),
          )
        fight = allowed.get(k)!
        if (fight) candidates.add(n.floor)
      }
      for (const id of n.next) {
        const node = byId.get(id)!,
          branches = forks + Number(n.next.length > 1)
        visit(node, fights + Number(combat), consecutive, bonus, elite + Number(n.kind === 'elite'), branches)
        if (fight) visit(node, fights + 1, 1, true, elite, branches)
      }
    }
    visit(graph[0][0], 0, 0, false, 0, 0)
    expect(elites).toEqual(new Set([0, 1, 2]))
  }
  expect([fixed, additional]).toEqual([138392, 137168])
  expect(candidates).toEqual(new Set([88, 95]))
})

it('주력 2장과 수강 순환 1장, 희귀 보장, 정예 우회와 직전 편성 제외', () => {
  const s = major()
  s.major = 'AR'
  for (const k of ['MU', 'EN', 'PE', 'MA', 'MU']) {
    s.rareDrought = 3
    const offer = offerFifth(s)
    expect(new Set(offer).size).toBe(3)
    expect(offer.map((id) => id.slice(0, 2)).sort()).toEqual(['AR', 'AR', k].sort())
    expect(offer.some((id) => ['희귀', '전설'].includes(rarity06(id)))).toBe(true)
    expect(s.rareDrought).toBe(0)
  }
  for (const floor of [82, 84, 86, 88, 89, 92, 93, 95]) {
    s.floor = floor
    const id = formation07(s, 'battle')
    expect(id).not.toBe(s.seenEncounters.at(-1))
    s.seenEncounters.push(id)
    if (floor === 86 || floor === 93)
      expect(formation07(s, 'elite')).toBe(floor === 86 ? 'DAWN_PHOTO' : 'DAWN_HALL')
  }
})

it('첫 턴 기본 타격 합이 23이면 대체 편성을 우선하고 대안도 전부 초과한 경우에만 마지막 공격을 준비로 바꾼다', () => {
  const ready = major()
  const s = step(ready, { kind: 'MAJOR', subject: 'AR', method: 'intern', visitId: ready.visitId })
  s.floor = s.period = 82
  s.encounter = 'DAWN_3'
  const build = (id: EncounterId) =>
    createRunBattle({ ...s.battle!.runConfig!, period: 82, encounter: id, effects: { energy: -5 } })
  const high = build('DAWN_3')
  expect(high.enemies.flatMap((e) => plan(high, e).base)).toEqual([16, 7])
  expect(opening07(s, high, build).config.encounter).not.toBe('DAWN_3')
  s.encounter = 'DAWN_3'
  const prepared = opening07(s, high, () => build('DAWN_3'))
  expect(prepared.enemies[1].intent).toBe('prepare')
  expect(plan(prepared, prepared.enemies[1]).hits).toEqual([])
})

function scene(id: EventId07) {
  const s = major()
  s.stage = 5
  s.floor = s.period = 82
  s.local = 2
  s.phase = 'SCHOOL'
  s.major = 'AR'
  s.won = 800
  s.currentNode = s.graph[1].find((n) => n.kind === 'unknown')!.id
  s.visitId = s.runId + '-' + s.currentNode
  s.room = {
    kind: 'event',
    step: 'choose',
    stock: [],
    sold: [],
    offers: {},
    receipts: [],
    targets: [],
    services: [],
    eventId: id,
    visitId: s.visitId,
  }
  s.seenEvents.push(id)
  addCard(s, 'BLANK', 'pollution', 0, { groupId: 'other' })
  addCard(s, 'BLANK', 'pollution', 0, { groupId: 'other' })
  return s
}
it('8개 사건 19결말의 최초·최종 추첨, 지불 직전 복구, 새로 고침과 위조 입력 경계를 확인한다', () => {
  let count = 0
  for (const id of Object.keys(scenes) as EventId07[]) {
    for (const action of ['A', 'B'] as const) {
      let start = 0
      for (const [index, outcome] of outcomes[id][action].entries()) {
        const s = scene(id)
        expect(eligible07(s, id), id).toBe(true)
        expect(publicEvent05(s)).toEqual(scenes[id])
        expect(branch07(id, action, start)).toBe(index)
        expect(branch07(id, action, start + outcome.weight - 1)).toBe(index)
        while (roll05(s, 'event/' + id + '/' + action, 0, 100) !== start) s.seed++
        start += outcome.weight
        const select = { kind: 'SCHOOL', visitId: s.visitId, action } as const
        let t = step(s, select)
        expect(publicEvent05(t)).toBeNull()
        expect(applyRun(t, commandFor(s, select)).ok).toBe(false)
        expect(t.room?.outcomeId).toBe(index)
        if (t.room?.step === 'target') {
          expect(t.won).toBe(s.won)
          expect(t.room.paid).toBe(false)
          expect(advanceRun(t, { ...select, action: 'LEAVE' }).ok).toBe(false)
          expect(advanceRun(t, { ...select, action: 'TARGET', uid: 'invalid' }).ok).toBe(false)
          const uid = t.room.targets[0]
          const commit = commandFor(t, { ...select, action: 'TARGET', uid })
          const paid = applyRun(JSON.parse(JSON.stringify(t)), commit)
          if (!paid.ok || !is07(paid.state)) throw Error(id)
          t = paid.state
          expect(applyRun(t, commit).ok).toBe(false)
          if (id === 'E58') {
            const before = s.deck.find((c) => c.uid === uid)!,
              after = t.deck.find((c) => c.uid === uid)!
            expect(before.id).not.toBe(after.id)
            expect(after).toMatchObject({
              baseId: after.id,
              upgrade: before.upgrade,
              subject: before.subject,
            })
            expect(rarity06(after.id)).toBe(rarity06(before.id))
          }
        }
        expect(t.room).toMatchObject({ step: 'receipt', paid: true, line: outcome.after })
        expect(t.eventHistory).toHaveLength(1)
        expect(t.rareDrought).toBe(s.rareDrought)
        expect(t.primaryCursor).toBe(s.primaryCursor)
        if (id === 'E51' && action === 'B')
          expect(t).toMatchObject({ won: 1300, pendingEffects: { hand: -1 } })
        if (id === 'E52' && action === 'B') expect(t.deck.filter((c) => c.id === 'BLANK')).toHaveLength(1)
        if (id === 'E53' && action === 'B')
          expect(t).toMatchObject({ hp: s.hp + 4, pendingEffects: { hand: 1 } })
        if (id === 'E55' && action === 'B') expect(t.won).toBe(400)
        if (id === 'E56' && action === 'B') expect(t.pendingEffects.block).toBe(8)
        if ((id === 'E54' || id === 'E57') && index === 1)
          expect(t.deck.at(-1)).toMatchObject({ id: 'BLANK', groupId: s.visitId })
        count++
      }
    }
  }
  expect(count).toBe(19)
  const s = scene('E52')
  s.hp = 6
  expect(eligible07(s, 'E52')).toBe(false)
  s.hp = 7
  expect(step(s, { kind: 'SCHOOL', visitId: s.visitId, action: 'A' }).hp).toBe(1)
  expect(reachable05(s, 'shop')).toBe(true)
  expect(eligible07(s, 'E52', false)).toBe(false)
})

it('95층 사건의 다음 전투는 98층이며 일반전 전용 선택은 제외하고 마지막 지정만 남긴다', () => {
  const s = scene('E53')
  s.majorMethod = 'edit'
  s.bellSubjects = ['MU', 'AR']
  s.local = 15
  s.period = s.floor = 95
  const node = s.graph[14].find((n) => n.kind === 'unknown')!
  s.currentNode = node.id
  s.visitId = s.room!.visitId = s.runId + '-' + node.id
  s.resolvedPath = Array(14).fill('battle')
  s.resolvedUnknown = 'event'
  s.path = [...Array(94).fill('earlier'), node.id]
  expect(candidates05(s)).not.toContain('E36')
  const use = step(s, { kind: 'SCHOOL', visitId: s.visitId, action: 'B' })
  let t = step(use, { kind: 'SCHOOL', visitId: use.visitId, action: 'LEAVE' })
  const lunch = t.graph[15].find((n) => n.kind === 'lunch' && node.next.includes(n.id))!
  t = step(t, { kind: 'ENTER', nodeId: lunch.id })
  const uid = t.deck[0].uid
  t = step(t, { kind: 'SCHOOL', visitId: t.visitId, action: 'RESERVE', uid })
  t = step(t, { kind: 'SCHOOL', visitId: t.visitId, action: 'LEAVE' })
  t = step(t, { kind: 'ENTER', nodeId: t.graph[16][0].id })
  expect(t.phase).toBe('PROJECT')
  t = step(t, { kind: 'REMOVE', uid, visitId: t.visitId })
  expect(t.phase).toBe('RESELECT')
  t = step(t, { kind: 'RESERVE', uid: t.deck[0].uid, visitId: t.visitId })
  expect(t.phase).toBe('MAINTENANCE')
  const chosen = t.deck.find((c) => c.id === 'MA_AR')!
  t = step(t, { kind: 'RESERVE', uid: chosen.uid, visitId: t.visitId })
  t = step(t, { kind: 'ENTER', nodeId: t.graph[17][0].id })
  expect(t.battle?.hand[0]).toBe(chosen.uid)
  expect(t.battle?.hand).toHaveLength(6)
  expect(t.pendingEffects).toEqual({})
  expect(t.bossUid).toBeUndefined()
})

it('유물 후보가 수강한 과목과 실제 지불 가능한 카드·공급·소비를 따라간다', () => {
  const p = blankProfile('all')
  for (const k of subjects07) p.xp[k] = 18
  const s = start07(8, 'relic', p)
  s.enrolled = ['HI', 'HO', 'ET', 'SO', 'MU']
  const newPool = () => relicPool05(s).filter((id) => Number(id.slice(1)) >= 37)
  expect(newPool()).toEqual([])
  for (const id of ['HI08', 'HO18', 'ET01', 'SO01']) addCard(s, id, 1)
  expect(newPool()).toEqual(['R37', 'R38', 'R40', 'R43', 'R44', 'R46'])
  for (const id of ['HI05', 'HO04', 'HO09', 'ET06', 'SO10', 'SO02']) addCard(s, id, 1)
  expect(newPool()).toHaveLength(12)
  s.relics = ['R37']
  s.deck = s.deck.filter((c) => c.id !== 'HI08')
  expect(newPool()).toHaveLength(9)
  expect(relicPool05(s).some((id) => id.startsWith('SP_'))).toBe(false)
})

it('1층 정규 명령부터 심화와 97~100층, 졸업까지 재현하고 대회 갈림길도 복구한다', () => {
  let profile = profile07(),
    previous: Run07 | undefined
  const records = new Map<string, Run07>()
  const last = route07(42, (s) => {
    if (previous) profile = settlement(profile, previous, s).profile
    previous = s
    if (s.phase === 'EXAM_GIFT' && s.floor === 80) records.set('gift', s)
    if (s.phase === 'MAJOR') records.set('major', s)
    if (s.floor === 81 && s.phase === 'BATTLE' && s.battle!.rev === 0) records.set('opening', s)
    if (s.floor === 97 && s.phase === 'MAINTENANCE') records.set('maintenance', s)
    if (s.floor === 99 && s.battle?.turn === 2 && !records.has('order')) records.set('order', s)
    if (s.floor === 99 && s.battle?.rev === 0) records.set('admin', s)
    if (s.phase === 'BELL_RESERVE') records.set('reserve', s)
    if (s.floor === 100 && s.battle?.rev === 0) records.set('bell', s)
    if (s.floor === 100 && s.battle?.dawn?.slots === 2 && !records.has('slots')) records.set('slots', s)
    if (s.floor === 100 && s.battle?.dawn?.cancel && !records.has('cancel')) records.set('cancel', s)
  })
  expect(last.result).toEqual({ won: true })
  expect(last).toMatchObject({
    graduated: true,
    floor: 100,
    major: 'AR',
    majorMethod: 'intern',
    bellSubjects: ['MU', 'AR'],
    encounter: 'BELL_100',
  })
  expect(last.completed.map((item) => item.floor)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1))
  expect(last.milestones).toHaveLength(10)
  expect(last.milestones.at(-1)?.period).toBe(80)
  expect(last.lastPlayed?.id).toBeTruthy()
  expect(profile).toMatchObject({ graduations: 1, graduated: ['AR'], xp: { MA: 18, AR: 18 } })
  expect(samePractice(last, 'again').mode).toBe('practice')
  expect(records.get('bell')?.battle?.runConfig?.reservedUid).toBe(
    last.deck.find((c) => c.id === 'MA_AR')?.uid,
  )
  expect(records.get('maintenance')?.won).toBe(last.won)
  const reservation = records.get('reserve')!
  const switched = step(reservation, { kind: 'LINK', pair: false })
  expect(switched.phase).toBe('BELL_RESERVE')
  expect(switched.activeLink).toBe(false)
  expect(step(switched, { kind: 'LEAVE', visitId: switched.visitId }).phase).toBe('MAP')
  const m = records.get('major')!
  const prize = step(m, { kind: 'MAJOR', visitId: m.visitId, subject: 'AR', method: 'contest' })
  records.set('prize', prize)
  records.set('diploma', last)
  let lost = records.get('admin')!
  for (let i = 0; i < 30 && lost.phase === 'BATTLE'; i++) {
    lost = step(lost, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: lost.battle!.rev } })
  }
  expect(lost.result?.won).toBe(false)
  expect(lost.graduated).toBeUndefined()
  expect(advanceRun(lost, { kind: 'ENTER', nodeId: lost.graph[19][0].id }).ok).toBe(false)
  records.set('lost', lost)
  for (const key of [
    'gift',
    'major',
    'prize',
    'opening',
    'maintenance',
    'order',
    'reserve',
    'bell',
    'slots',
    'cancel',
    'lost',
    'diploma',
  ]) {
    const s = records.get(key)
    expect(s, key).toBeDefined()
    expect(replayRun(exportRun(s!))).toEqual(s)
  }
}, 30000)
