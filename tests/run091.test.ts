import { validUse091 } from '../src/core/gifts091'
import { turn, act, enroll, path } from '../scripts/policy09'
import { describe, it, expect } from 'vitest'
import {
  advanceRun,
  applyRun,
  blankProfile,
  commandFor,
  exportRun,
  is091,
  replayRun,
  samePractice,
  start091,
  start09,
  subjects07,
  giftTargets091,
  giftCount091,
  mustTake091,
  canRemove,
  replacement091,
  majorOptions,
  type RunAction,
  type Run091,
  type Subject07,
} from '../src/run'
import { blankStudy08 } from '../src/run/study08'
import { steps091, starters08 } from '../src/run/unlock08'
import { addCard } from '../src/run/term'
import { makePage08 } from '../src/run/map08'
import { validDeck09 } from '../src/run/eligibility09'
import {
  drawGifts091,
  options091,
  createGift091,
  openGift091,
  settleGift091,
  activeBindings091,
  editPins091,
} from '../src/run/gifts091'
import { relicEligible091 } from '../src/run/eligibility091'
import { victory05 } from '../src/run/advance05'
import { elite071, reward071 } from '../src/run/loot071'
import { itemPrice } from '../src/run/school'
import { openSchool05 } from '../src/run/school05'
import builds from '../src/data091/bossBuilds.json'
const ids = builds.map((b) => b.id)
const full = () => ({
  ...blankProfile('relics'),
  study: { ...blankStudy08(), owned: steps091.map((n) => n.id) },
})
function step(s: Run091, a: RunAction) {
  const r = advanceRun(s, a)
  if (!r.ok) throw Error(JSON.stringify([s.phase, a, r.error]))
  if (!is091(r.state)) throw Error(r.state.ruleset)
  return r.state
}
function fixture(k: Subject07 = 'KO', floor = 20) {
  const s = start091(91, 'r', full())
  s.floor = s.period = floor
  s.stage = floor === 80 ? 4 : floor === 60 ? 3 : floor === 40 ? 2 : 1
  s.local = 20
  s.graph = makePage08(s.seed, s.stage, s.candidates)
  s.currentNode = s.graph[19][0].id
  s.visitId = s.runId + '-' + s.currentNode
  s.resolvedPath = s.graph.slice(0, 19).map((row) => row[0].kind)
  s.encounter = 'EXAM'
  s.enrolled = [k, ...subjects07.filter((x) => x !== k).slice(0, s.stage === 4 ? 4 : s.stage - 1)]
  s.currentTeacher = s.enrolled.at(-1)
  s.teachers = s.enrolled.slice(s.stage === 4 ? -2 : -1)
  s.won = 741
  s.phase = 'BATTLE'
  for (const subject of s.enrolled) {
    s.starterBySubject[subject] = starters08(subject)[0]
    addCard(s, starters08(subject)[0], 'starter')
  }
  for (const id of ['KO02', 'KO04', 'KO05', 'KO19', 'KO20'])
    if (s.enrolled.includes('KO')) addCard(s, id, 'fixture')
  return s
}
function offer(id: string, floor = 20) {
  const s = fixture('KO', floor)
  for (let seed = 1; seed <= 150; seed++) {
    s.seed = seed
    if (createGift091(s).ids.includes(id)) return { s, p: openGift091(s) }
  }
  throw Error('not offered ' + id)
}
function choose(s: Run091, id: string | null) {
  const uids: string[] = []
  if (id) while (uids.length < giftCount091(s, id)) uids.push(giftTargets091(s, id, uids)[0].uid)
  return {
    kind: 'RELIC',
    id,
    visitId: s.visitId,
    giftKey: s.gifts091.at(-1)!.key,
    uids,
  } as const satisfies RunAction
}
describe('시험 전용 추첨과 등반 정산', () => {
  it('패키지의 전체 448조합과 표시 순서, 보유 상호배타', () => {
    const trios = options091(ids)
    expect(trios.length).toBe(448)
    expect(drawGifts091(JSON.stringify(['091/examGift/B', 1, 'r', 91, 20]), ids)).toEqual([
      'B21',
      'B19',
      'B01',
    ])
    ids.forEach((id, i) => expect(trios.filter((row) => row.includes(id))).toHaveLength(i < 12 ? 48 : 64))
    for (const eligible of [[], ['B08'], ['B10', 'B11']])
      expect(drawGifts091('k', eligible).sort()).toEqual(eligible)
    const s = fixture()
    s.relics = ['B01']
    const list = createGift091(s).eligible
    expect(list).toContain('B15')
    expect(list).not.toContain('B14')
    s.relics = ['B14', 'B22']
    const denied = createGift091(s).eligible
    for (const k of ['B15', 'B01', 'B22', 'B07', 'B24']) expect(denied).not.toContain(k)
  })
  it.each(ids)('%s 원본 지정·전용 수령·불법 선택·중복 명령·저장 직후 재접속', (id) => {
    const { s, p } = offer(id, id === 'B24' ? 60 : 20)
    const cmd = choose(s, id)
    expect(p.done).toBe(false)
    expect(openGift091(s)).toEqual(p)
    expect(advanceRun(s, { ...cmd, giftKey: p.key + '!' }).ok).toBe(false)
    expect(advanceRun(s, { ...cmd, uids: ['missing'] }).ok).toBe(false)
    expect(advanceRun(s, { ...cmd, id: 'R19' }).ok).toBe(false)
    const restored: Run091 = JSON.parse(JSON.stringify(s))
    const next = step(restored, cmd)
    expect(next).toEqual(step(s, cmd))
    expect(next.relics.filter((x) => x === id)).toHaveLength(1)
    expect(next.gifts091[0]).toMatchObject({ done: true, choice: id, uids: cmd.uids })
    expect(next.phase).toBe(id === 'B24' ? 'DUAL_SELECT' : 'ENROLL')
    expect(applyRun(next, commandFor(s, cmd)).ok).toBe(false)
    expect(settleGift091(next, p.key, id, cmd.uids)).toBe(false)
    expect(next.won).toBe(id === 'B01' ? 371 : 741)
    expect(next.deck.length).toBe(s.deck.length + (id === 'B08' ? -2 : id === 'B15' ? 1 : 0))
    if (id === 'B15') expect(next.deck.at(-1)?.copiedFrom).toBe(cmd.uids[0])
    if (id === 'B08') expect(validDeck09(next.deck)).toBe(true)
    if (id === 'B19')
      expect(new Set(next.bindings091.B19)).toEqual(
        new Set(s.deck.filter((c) => c.type === 'subject').map((c) => c.id)),
      )
  })
  it.each([20, 40, 60, 80])('%i층 시험 현금·회복 한 번과 거절', (floor) => {
    const s = fixture('KO', floor)
    s.hp = 37
    victory05(s)
    expect(s.won).toBe(1241)
    expect(s.hp).toBe(59)
    expect(s.gifts091).toHaveLength(1)
    expect(s.relicOffer).toHaveLength(3)
    const next = step(s, choose(s, null))
    expect(next.floor).toBe(floor + 1)
    expect(next.won).toBe(1241)
    expect(next.relics).toEqual([])
    const empty = fixture('KO', floor)
    empty.relics = ids.slice()
    victory05(empty)
    expect(empty.won).toBe(1541)
    expect(empty.gifts091[0]).toMatchObject({ ids: [], done: true, choice: null })
  })
  it('20층 B22 첫 칸은 저장 후 21층 실제 선택한 과목의 새 카드와 짝을 이룬다', () => {
    const { s } = offer('B22')
    const a = step(s, choose(s, 'B22'))
    expect(a.bindings091.B22).toHaveLength(1)
    expect(a.enrolled).toHaveLength(1)
    for (const subject of a.candidates) {
      const b = step(a, { kind: 'CHOOSE_SUBJECT', subject })
      const c = step(b, { kind: 'COMMIT_COURSE', id: b.starterChoices![0], tutorial: false })
      expect(c.bindings091.B22).toEqual([a.bindings091.B22![0], c.starterUid])
      expect(c.battle?.runConfig?.bindings091?.B22).toEqual(c.bindings091.B22)
      expect(c.battle?.hand).toHaveLength(4)
    }
  })
  it('80층 졸업앨범과 81층 인턴 예약은 같은 원본이면 중복 지급하지 않는다', () => {
    const { s } = offer('B24', 80)
    const a = step(s, choose(s, 'B24'))
    expect(a.phase).toBe('MAJOR')
    const k = a.enrolled.find((k) => majorOptions(a, k).intern)!
    expect(k).toBeDefined()
    const b = step(a, { kind: 'MAJOR', visitId: a.visitId, subject: k, method: 'intern' })
    expect(b.majorRelic).toBe('SP_' + k)
    expect(b.battle!.runConfig!.relics).toContain('B24')
    const expected = new Set([...a.bindings091.B24!, b.battle!.runConfig!.reservedUid!])
    expect(new Set(b.battle!.hand)).toEqual(expected)
    expect(b.battle!.hand).toHaveLength(expected.size)
  })
  it('1→20층 실제 등반 명령과 수령 전후를 재현하고 조작한 제안은 거절한다', () => {
    let s = enroll(start091(3, 'sim09', full()), 'KO', 'KO01')
    while (s.phase !== 'EXAM_GIFT' && s.phase !== 'RESULT' && s.rev < 600) {
      if (s.phase === 'BATTLE') {
        const commands = turn(s.battle!, 'turn')
        for (const command of commands) s = act(s, { kind: 'COMBAT', command })
      } else s = act(s, path(s, 'elite'))
    }
    if (!is091(s)) throw Error('규칙판 오류')
    expect(s.floor).toBe(20)
    expect(s.phase).toBe('EXAM_GIFT')
    const before = exportRun(s)
    const restored = replayRun(before)
    if (!is091(restored)) throw Error('복구 규칙판 오류')
    expect(restored.gifts091).toEqual(s.gifts091)
    const next = step(restored, choose(restored, restored.relicOffer[0]))
    expect(next.floor).toBe(21)
    expect(exportRun(replayRun(exportRun(next)))).toBe(exportRun(next))
    const changed = JSON.parse(before)
    changed.gifts091[0].ids.reverse()
    expect(() => replayRun(JSON.stringify(changed))).toThrow()
  })
  it('두 슬롯과 같은 판 연습·기존 판·저장 원본을 독립 재현한다', () => {
    for (const seat of [1, 2] as const) {
      const s = start091(9, 'replay', full(), 'regular', seat)
      const a = step(s, { kind: 'CHOOSE_SUBJECT', subject: s.candidates[0] })
      const b = step(a, { kind: 'COMMIT_COURSE', id: a.starterChoices![0], tutorial: false })
      const c = step(b, { kind: 'RELIC', id: b.relicOffer[0], visitId: b.visitId })
      expect(exportRun(replayRun(exportRun(c)))).toBe(exportRun(c))
      expect(samePractice(c, 'copy').seat091).toBe(seat)
    }
    const legacy = start09(42, 'old', blankProfile('old'))
    expect(exportRun(replayRun(exportRun(legacy)))).toBe(exportRun(legacy))
  })
})

describe('선물 영향 범위와 자격 검산', () => {
  it('B08은 실제 전투 두 칸만 남기고 61층부터 두 교사가 번갈아 나온다', () => {
    const s = fixture('KO', 80)
    s.relics = ['B08']
    for (let index = 0; index < 6; index++) {
      s.floor = s.period = 61 + index
      s.local = 1 + index
      s.visitId = 'half-' + index
      const proposal = reward071(s, index % 2 === 1)
      expect(proposal.cards).toHaveLength(2)
      const subjects = proposal.cards.map((id) => id.slice(0, 2))
      expect(subjects).toContain(s.teachers[index % 2])
      expect(s.enrolled.slice(0, 3).some((k) => subjects.includes(k))).toBe(true)
      expect(reward071(s, index % 2 === 1)).toEqual(proposal)
      expect(s.teacherCursor091).toBe(index + 1)
    }
    expect(openSchool05(s, 'shop').stock).toHaveLength(4)
    expect(elite071(s)).toHaveLength(2)
  })
  it('B19 일반 교과 수령은 필수, 위험전·사건·교환권은 건너뛸 수 있다', () => {
    const s = fixture('KO', 40)
    s.relics = ['B19']
    s.floor = s.period = 27
    s.local = 7
    s.currentNode = s.graph[6][0].id
    s.resolvedPath = s.resolvedPath.slice(0, 6)
    s.phase = 'REWARD'
    s.resolvedUnknown = 'battle'
    s.offer = reward071(s, false)
    const cmd = { kind: 'REWARD', offerId: s.offer.id, card: null } as const
    expect(mustTake091(s)).toBe(true)
    expect(advanceRun(s, cmd).ok).toBe(false)
    expect(step(s, { ...cmd, card: s.offer.cards[0] }).deck.length).toBe(s.deck.length + 1)
    s.extraReward08 = true
    expect(mustTake091(s)).toBe(false)
    delete s.extraReward08
    delete s.resolvedUnknown
    s.local = 10
    s.currentNode = s.graph[9].find((n) => n.kind === 'elite')!.id
    expect(mustTake091(s)).toBe(false)
    s.resolvedUnknown = 'battle'
    s.offer.cards = ['VOUCHER-1']
    expect(mustTake091(s)).toBe(false)
  })
  it('B12 실제 타격 지출은 21층 승리금보다 먼저 한 번만 정산한다', () => {
    const { s } = offer('B12')
    const a = step(s, choose(s, 'B12'))
    const b = step(a, { kind: 'CHOOSE_SUBJECT', subject: a.candidates[0] })
    let c = step(b, { kind: 'COMMIT_COURSE', id: b.starterChoices![0], tutorial: false })
    let spent = 0
    for (let i = 0; i < 16 && c.phase === 'BATTLE'; i++) {
      const combat = c.battle!
      expect(combat.runConfig?.cash091).toBe(s.won)
      if (spent === 0) {
        const wallet = { kind: 'RELIC_USE' as const, rev: combat.rev, id: 'B12', uids: [] }
        if (validUse091(combat, wallet)) c = step(c, { kind: 'COMBAT', command: wallet })
        c = step(c, { kind: 'COMBAT', command: { kind: 'END_TURN', rev: c.battle!.rev } })
      } else {
        for (const command of turn(combat, 'turn')) c = step(c, { kind: 'COMBAT', command })
      }
      if (c.phase === 'BATTLE') {
        spent = c.battle!.spent091!
        expect(c.won).toBe(s.won)
      }
    }
    expect(spent).toBe(60)
    expect(c.phase).toBe('REWARD')
    expect(c.won).toBe(s.won + 400 - spent)
    const d = step(c, { kind: 'REWARD', offerId: c.offer!.id, card: null })
    expect(d.won).toBe(c.won)
  })
  it('B01 상점 가격과 정산, B05 보건실·시험만 절반', () => {
    const s = fixture()
    s.won = 5000
    s.hp = 37
    s.phase = 'SCHOOL'
    s.room = openSchool05(s, 'shop')
    const prices = s.room.stock.map((id) => itemPrice(s, s.room!, id))
    s.relics = ['B01', 'B05']
    expect(s.room.stock.map((id) => itemPrice(s, s.room!, id))).toEqual(prices.map((n) => n * 2))
    const buy = step(s, { kind: 'SCHOOL', action: 'BUY', id: 'bread', visitId: s.visitId })
    expect([buy.hp, buy.won]).toEqual([49, 3800])
    s.room = openSchool05(s, 'infirmary')
    expect(step(s, { kind: 'SCHOOL', action: 'HEAL', visitId: s.visitId }).hp).toBe(43)
    victory05(s)
    expect(s.hp).toBe(48)
  })
  it('B07 제거·후임은 동시 확정, 비자발적 소실 때 중단 후 무료 재지정', () => {
    const { s } = offer('B07')
    const a = step(s, choose(s, 'B07'))
    a.won = 6000
    a.phase = 'SCHOOL'
    a.room = openSchool05(a, 'shop')
    const uid = a.bindings091.B07![0]
    const remove = { kind: 'SCHOOL', action: 'BUY', id: 'removal', uid, visitId: a.visitId } as const
    expect(canRemove(a, uid)).toBe(true)
    expect(advanceRun(a, remove).ok).toBe(false)
    const successor091 = replacement091(a, remove)![0].uid
    const b = step(a, { ...remove, successor091 })
    expect(b.bindings091.B07).toEqual([successor091])
    expect(b.won).toBe(4800)
    const lost = structuredClone(a)
    lost.deck = lost.deck.filter((c) => c.type !== 'subject')
    expect(activeBindings091(lost).B07).toBeUndefined()
    const before = structuredClone(lost)
    const newUid = addCard(lost, 'KO01', 'forced')
    expect(editPins091(lost, before, commandFor(before, { kind: 'PASS', visitId: before.visitId }))).toBe(
      true,
    )
    expect(lost.phase).toBe('RESELECT')
    expect(advanceRun(lost, { kind: 'PASS', visitId: lost.visitId }).ok).toBe(false)
    const fixed = step(lost, { kind: 'RESERVE', visitId: lost.visitId, uid: newUid })
    expect(fixed.phase).toBe('SCHOOL')
    expect(fixed.won).toBe(a.won)
    expect(activeBindings091(fixed).B07).toEqual([newUid])
  })
  it('R61 수학 식과 R62 열, R65 다른 과목 공격의 실제 조건을 확인한다', () => {
    const math = fixture('MA')
    math.deck = math.deck.filter((c) => c.type === 'basic')
    expect(relicEligible091(math, 'R61')).toBe(false)
    addCard(math, 'MA02', 'fixture')
    expect(relicEligible091(math, 'R61')).toBe(true)
    const science = fixture('SC')
    science.deck = science.deck.filter((c) => c.type === 'basic')
    addCard(science, 'SC03', 'fixture')
    addCard(science, 'SC12', 'fixture')
    expect(relicEligible091(science, 'R62')).toBe(false)
    science.deck.find((c) => c.id === 'SC03')!.upgrade = 1
    expect(relicEligible091(science, 'R62')).toBe(true)
    const music = fixture('MU')
    expect(relicEligible091(music, 'R65')).toBe(false)
    const mixed = fixture('MU', 40)
    expect(relicEligible091(mixed, 'R65')).toBe(true)
  })
  it('일반·위험은 활성·보유·해금·발동 조건을 모두 확인한다', () => {
    const s = fixture()
    addCard(s, 'KO03', 'fixture')
    for (const id of ['R05', 'R08', 'R30', 'R61', 'R49', 'R54', 'SP_KO', 'B01', 'R62'])
      expect(relicEligible091(s, id)).toBe(false)
    for (const id of ['R25', 'R26', 'R27', 'R59']) expect(relicEligible091(s, id), id).toBe(true)
    s.deck = s.deck.filter((c) => c.type === 'basic')
    for (const id of ['R25', 'R26', 'R27', 'R59']) expect(relicEligible091(s, id)).toBe(false)
    s.relics = ['R24']
    expect(relicEligible091(s, 'R25')).toBe(true)
    expect(relicEligible091(s, 'R24')).toBe(false)
    s.unlockedRelicIds = s.unlockedRelicIds.filter((id) => id !== 'R25')
    expect(relicEligible091(s, 'R25')).toBe(false)
  })
})
