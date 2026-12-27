import { describe, test, expect } from 'vitest'
import {
  createRunBattle,
  applyCommand,
  validate,
  playOptions,
  replayRunBattle,
  face07,
  cardFace,
  cardDetails,
  currentIntent,
  battleCard,
  cost06,
  subjects07,
  advancedStatus,
  runRuleset07,
  runRuleset06,
  type Command,
  type CombatState,
  type PlayCommand,
  type RunBattleConfig,
  type Subject07,
} from '../src/core'
import { pairs07 } from '../src/content/advanced'
import { fusionByPair07, pairId07, roster07, relics07, specialRelics07 } from '../src/content/catalog07'
import cards from '../src/data07/cards07.json'
import pairs from '../src/data07/pairs07.json'

function battle(ids: string[], overrides: Partial<RunBattleConfig> = {}) {
  const deck = ids.slice()
  while (deck.length < 5) deck.push('BA02')
  const enrolled = overrides.enrolled ?? ['HI', 'HO', 'ET', 'SO']
  return createRunBattle({
    ruleset: runRuleset07,
    seed: 3,
    hp: 80,
    period: 98,
    encounter: 'HEAD_98',
    enrolled,
    subject: enrolled.at(-1),
    deck: deck.map((id, i) => ({ id: id.replace('+', ''), upgrade: id.endsWith('+') ? 1 : 0, uid: 'c' + i })),
    ...overrides,
  })
}
const snap = (s: CombatState) => JSON.parse(JSON.stringify(s))
function run(s: CombatState, c: Command) {
  const before = snap(s)
  const r = applyCommand(s, c)
  if (!r.ok) throw Error(JSON.stringify(c) + ' ' + r.error)
  expect(s).toEqual(before)
  expect(r.state).toEqual(snap(r.state))
  return r
}
function play(s: CombatState, i: number, options: Partial<PlayCommand> = {}) {
  const cmd = playOptions(s, 'c' + i).find((c) =>
    Object.entries(options).every(([k, v]) => c[k as keyof PlayCommand] === v),
  )
  if (!cmd) throw Error('명령 없음 ' + s.cards['c' + i].id)
  return cmd
}
const use = (s: CombatState, i: number, overrides?: Partial<PlayCommand>) =>
  run(s, play(s, i, overrides)).state
const combo = (s: CombatState, ...order: number[]) => order.reduce((b, i) => use(b, i), s)
const end = (s: CombatState) => run(s, { kind: 'END_TURN', rev: s.rev }).state
const hits = (s: CombatState) => s.enemies.map((e) => currentIntent(s, e).hits)
const choose = (s: CombatState, i: number) => run(s, { kind: 'CHOOSE', rev: s.rev, uid: 'c' + i }).state
const bell = (ids: string[] = []) =>
  battle(ids, { period: 100, encounter: 'BELL_100', major: 'HO', bellSubjects: ['ET', 'HO'] })
const admin = (ids: string[] = []) => battle(ids, { period: 99, encounter: 'ADMIN_99' })
const exam = (id: Subject07, ids: string[] = [], period = 20) =>
  battle(ids, { period, encounter: 'EXAM', enrolled: [id] })
const special = (id: Subject07, ids: string[]) =>
  battle(ids, { enrolled: [id], major: id, majorRelic: 'SP_' + id })

describe('새벽의 전투', () => {
  test('81층 두 질문을 번갈아 최초 한 번만 해결한다', () => {
    let s = battle(['HI01', 'HI02'], {
      period: 81,
      encounter: 'DAWN_PAPER',
      major: 'HO',
      bellSubjects: ['ET', 'HO'],
    })
    expect(s.festival?.teachers).toEqual([])
    expect(s.dawn?.question).toBe('ET')
    s = end(use(s, 0))
    expect(s.student.block).toBe(4)
    expect(s.dawn?.question).toBe('HO')
    s = end(combo(s, 0, 1))
    expect(s.student.block).toBe(4)
    expect(s.dawn?.practice).toEqual(['ET', 'HO'])
    expect(hits(s)).toEqual([[12]])
    s = end(use(s, 0))
    expect(s.student.block).toBe(0)
  })
  test('98층 질문은 12·22·26, 성공 시 실패가 초기화된다', () => {
    const s = battle(['ET01'], { major: 'ET' })
    expect(hits(s)).toEqual([[12]])
    expect(currentIntent(end(s), s.enemies[0]).block).toBe(10)
    const t = end(end(s))
    expect(hits(t)).toEqual([[22]])
    expect(t.enemies[0].block).toBe(10)
    const u = end(end(end(t)))
    expect(hits(u)).toEqual([[26]])
    const v = end(end(use(end(u), 0)))
    expect(hits(v)).toEqual([[12]])
    expect(v.dawn?.failures).toBe(0)
  })
  test('99층 방송은 방어 제외 11·12의 차이와 기절, 퇴장, 지시 소진을 반영한다', () => {
    const setup = (guard: number) => {
      const s = admin(['HI18+'])
      s.enemies[1].block = guard
      return use(s, 0, { target: 'e2' })
    }
    expect(hits(end(setup(4)))).toEqual([[12, 6], []])
    expect(hits(end(setup(3)))).toEqual([[6, 6], []])
    const t = admin()
    t.enemies[1].stunned = true
    expect(hits(end(t))).toEqual([[6, 6], []])
    const u = end(admin())
    u.enemies[0].stunned = true
    const v = end(u)
    expect(v.dawn?.order).toBeFalsy()
    expect(v.enemies[1].block).toBe(10)
    expect(hits(v)).toEqual([[14], [8]])
    const w = admin(['HI18'])
    w.enemies[0].hp = 5
    const x = use(w, 0)
    expect(hits(x)[1]).toEqual([])
    expect(hits(end(end(end(x))))[1]).toEqual([10])
  })
  test('100층 34·35 경계, 한 턴 한 눈금, 방어 무시 공명과 반동 취소', () => {
    const s = bell(['HI18', 'HI18', 'HI18', 'HI01'])
    s.student.energy = 6
    s.dawn!.slots = 2
    s.dawn!.loss = 23
    const t = use(s, 0)
    expect(t.dawn).toMatchObject({ loss: 34, slots: 2 })
    const r = run(t, play(t, 1))
    expect(r.events.filter((e) => e.type === 'DAMAGE').map((e) => e.damage)).toEqual([11, 45])
    expect(r.state.dawn).toMatchObject({ loss: 45, slots: 0, charged: true, cancel: true })
    const u = end(use(r.state, 2))
    expect(u.student.hp).toBe(68)
    expect(u.dawn).toMatchObject({ slots: 0, loss: 0, cancel: true })
    const v = end(u)
    expect(currentIntent(v, v.enemies[0]).cancelled).toBe(true)
    v.enemies[0].stunned = true
    const w = end(v)
    expect(w.student.hp).toBe(v.student.hp)
    expect(w.dawn?.cancel).toBeFalsy()
  })
  test('100층 독은 반동 전에 공명하지만 반격으로 채운 눈금은 다음 반동에만 적용', () => {
    const s = bell()
    s.turn = 3
    delete s.dawn!.question
    s.enemies[0].poison = 2
    s.enemies[0].block = 80
    Object.assign(s.dawn!, { slots: 2, loss: 33 })
    const r = run(s, { kind: 'END_TURN', rev: 0 })
    expect(r.state.student.hp).toBe(80)
    expect(r.state.enemies[0].hp).toBe(233)
    expect(r.events.filter((e) => e.type === 'TRIGGERED').map((e) => e.cause)).toEqual([
      'poison',
      'resonance',
    ])
    const t = bell()
    t.turn = 3
    delete t.dawn!.question
    Object.assign(t.dawn!, { slots: 2, loss: 34 })
    t.student.block = 22
    t.advanced!.thorns = { uid: 'c0', amount: 2 }
    t.advanced!.counters = ['thorns']
    const v = end(t)
    expect(v.dawn?.cancel).toBe(true)
    expect(v.enemies[0].hp).toBe(233)
    const z = bell()
    z.student.hp = 12
    z.dawn!.slots = 2
    z.dawn!.loss = 34
    z.advanced!.thorns = { uid: 'c0', amount: 3 }
    z.advanced!.counters = ['thorns']
    expect(end(z).phase).toBe('LOST')
  })
  test('86·93층 짝 퇴장 다음 턴에만 단독 행동을 시작한다', () => {
    const photo = battle(['HI18+'], { period: 86, encounter: 'DAWN_PHOTO' })
    const charged = end(photo)
    expect(hits(charged)).toEqual([[6, 6, 6], [6]])
    expect(charged.enemies[0].block).toBe(10)
    expect(hits(end(use(photo, 0)))).toEqual([[6], [6]])
    const hall = battle(['HI18+'], { period: 93, encounter: 'DAWN_HALL' })
    hall.enemies[1].hp = 5
    const one = use(hall, 0, { target: 'e2' })
    expect(hits(one)[0]).toEqual([7, 7])
    expect(hits(end(one))[0]).toEqual([11])
  })
  test('모든 일반 편성의 고정 체력, 첫 피해 상한, 예약과 첫 손 증감', () => {
    for (const [encounter, c] of Object.entries(roster07)) {
      if (!c.from) continue
      const s = battle(['BA01', 'BA01', 'BA01', 'BA01', 'BA01', 'BA01', 'BA01'], {
        encounter: encounter as RunBattleConfig['encounter'],
        period: c.from,
        reservedUids: ['c6'],
        effects: { hand: -1, block: 5 },
      })
      expect(s.enemies.map((e) => e.hp)).toEqual(c.hp)
      expect(
        hits(s)
          .flat()
          .reduce((a, b) => a + b, 0),
      ).toBeLessThanOrEqual(22)
      expect(s.hand.length).toBe(4)
      expect(s.hand[0]).toBe('c6')
      expect(s.student.block).toBe(5)
      end(s)
    }
  })
})

describe('새로운 과목과 사용 선택', () => {
  test('역사 연표 2→1→0, 당겨 쓰기는 독이 없을 때 지불하지 않는다', () => {
    const s = battle(['HI01', 'HI04', 'HI05', 'HI12'])
    expect(validate(s, play(s, 2))).toBe('TARGET')
    const t = end(end(use(s, 0)))
    expect(t.enemies[0].timeline).toEqual([2, 1])
    expect(face07(t, 'c1').hits).toEqual([9])
    expect(end(use(t, 1)).enemies[0].timeline).toEqual([1, 0])
    s.enemies[0].poison = 7
    const u = use(s, 2)
    expect(u.enemies[0].hp).toBe(143)
    expect(face07(u, 'c3').hits).toEqual([5, 3])
    const v = use(u, 3)
    expect(v.enemies[0]).toMatchObject({ hp: 135, poison: 0, timeline: [0, 0] })
  })
  test('도시락은 남은 정신력 1을 옮기고, 한 턴 회복은 한 번만 발동한다', () => {
    const s = battle(['HO01', 'HO10', 'HO04', 'HO15', 'HO05'], { major: 'HO' })
    s.student.energy = 2
    const t = end(combo(s, 0, 1))
    expect(t.dawn).toMatchObject({ lunch: 1, failures: 0 })
    t.dawn!.lunch = 2
    const u = combo(t, 2, 3)
    expect(u.dawn?.lunch).toBe(1)
    expect(u.student.energy).toBe(t.student.energy - 1)
    const v = use(t, 4)
    expect(v.student.block).toBe(16)
    expect(v.enemies[0].hp).toBe(147)
  })
  test('선택한 버리기와 뽑기 순서 및 미결 복원', () => {
    const s = battle(['HO06', 'HO03', 'HO19', 'HO20', 'HO06'])
    const a = play(s, 0),
      b: Command = { kind: 'CHOOSE', rev: 1, uid: 'c4' }
    const t = run(run(s, a).state, b).state
    expect(t.dawn?.lunch).toBe(1)
    const u = use(t, 1)
    expect(u.festival?.pending?.kind).toBe('HO03')
    const v = run(u, { kind: 'CHOOSE', rev: u.rev, uid: u.hand[0] }).state
    expect(v.dawn?.lunch).toBe(0)
    expect(v.student.block).toBe(4)
    expect(replayRunBattle(s.runConfig!, [a, b])).toEqual(t)
    for (const i of [2, 3]) {
      const pending = use(s, i),
        uids = pending.hand.slice(0, 2)
      expect(validate(pending, { kind: 'DISCARD', uids: [uids[0], uids[0]], rev: 1 })).toBe('CHOICE')
      const done = run(pending, { kind: 'DISCARD', uids, rev: 1 }).state
      expect(done.resolving).toEqual([])
      expect(done.dawn?.discards).toBe(2)
      if (i === 2) expect(done.student.block).toBe(10)
      else expect(done.enemies[0].hp).toBe(139)
    }
  })
  test('첫 약속만 선언하고 뒤의 사용을 검사한다', () => {
    const s = battle(['ET01', 'ET04', 'ET03', 'ET06'])
    const t = combo(s, 0, 1)
    expect(t.student.block).toBe(6)
    expect(t.enemies[0].hp).toBe(145)
    expect(end(t).dawn?.trust).toBe(1)
    const u = use(t, 2)
    expect(u.dawn?.promise).toMatchObject({ id: 'ET01', broken: true })
    expect(end(u).dawn?.trust).toBe(0)
    s.dawn!.trust = 3
    expect(use(s, 3).enemies[0].hp).toBe(140)
  })
  test('교역은 기본기를 건너뛰고 카드 본문 뒤에 발급, 대상 할인은 실비용 기준', () => {
    const s = battle(['MA04', 'BA02', 'KO01', 'SO04', 'SO08'])
    s.student.energy = 7
    const t = combo(s, 0, 1, 2)
    expect(t.dawn?.trade).toBe(1)
    const v = use(t, 3)
    expect(v.student.block - t.student.block).toBe(5)
    expect(v.dawn?.trade).toBe(1)
    const u = battle(['SO08', 'HI20', 'BA01', 'SO14'])
    u.dawn!.trade = 1
    const pending = use(u, 0)
    expect(pending.festival?.pending?.candidates).toEqual(['c1'])
    expect(cost06(choose(pending, 1), 'c1').paid).toBe(1)
  })
  test('역사·가정·도덕·사회의 단독 채점과 서로 다른 playId', () => {
    for (const period of [20, 40, 60]) {
      const fail = end(end(exam('HI', [], period)))
      expect(hits(fail)[0]).toHaveLength(2)
      const half = end(end(exam('HO', [], period)))
      expect(half.dawn?.stock).toBe(1)
      const ethic = end(use(end(exam('ET', ['ET01'], period)), 0))
      expect(hits(ethic)[0]).toEqual([period === 20 ? 8 : period === 40 ? 10 : 12])
      const t = end(exam('SO', ['SO13', 'BA02'], period))
      expect(end(use(t, 0)).festival?.answered).toBe(false)
      expect(end(combo(t, 0, 1)).festival?.answered).toBe(true)
    }
  })
})

describe('졸업 카탈로그와 스냅샷', () => {
  test('80종 기본·강화와 38융합을 자원 양끝과 다중 표적으로 실제 사용한다', () => {
    expect(subjects07).toHaveLength(12)
    expect(Object.keys(relics07)).toHaveLength(48)
    expect(Object.keys(specialRelics07)).toHaveLength(12)
    expect(Object.keys(fusionByPair07)).toHaveLength(66)
    for (const { id } of pairs) {
      expect(fusionByPair07[pairId07(...(id.split('_') as [Subject07, Subject07]))]).toBe(id)
      expect(pairs07[id].link).toBeTruthy()
      expect(() => cardDetails(id, 1, runRuleset07)).toThrow()
    }
    for (const item of [...cards, ...pairs])
      for (const plus of 'baseRule' in item ? [false, true] : [false])
        for (const full of [true, false]) {
          const id = item.id,
            s = admin([id + (plus ? '+' : ''), 'HI20', 'MA01'])
          if (full) {
            Object.assign(s.dawn!, { lunch: 2, trust: 3, trade: 2 })
            Object.assign(s.student, { parts: 4, momentum: 3, heat: 3, block: 12 })
            Object.assign(s.festival!, { color: 'BLOCK', length: 4 })
            s.advanced!.manuscript = { kind: 'ATTACK', value: 11 }
            for (const e of s.enemies) Object.assign(e, { block: 4, poison: 12, timeline: [6, 7] })
          }
          const before = snap(s)
          expect(battleCard(s, 'c0').name).toBe(item.displayName)
          expect(cardDetails(id, plus ? 1 : 0, runRuleset07).card.kind).toBe(
            ({ 공격: 'ATTACK', 방어: 'BLOCK', 유틸: 'SKILL' } as Record<string, string>)[item.role],
          )
          expect(() => cardDetails(id, 0, runRuleset06)).toThrow()
          face07(s, 'c0', 'e1')
          cardFace(s, 'c0', undefined, 'e1')
          expect(s).toEqual(before)
          if (id === 'HI05' && !full) continue
          let next = use(s, 0)
          const pending = next.festival?.pending
          if (pending)
            next = pending.max
              ? run(next, { kind: 'DISCARD', rev: 1, uids: pending.candidates.slice(0, pending.max) }).state
              : run(next, { kind: 'CHOOSE', rev: 1, uid: pending.candidates[0] }).state
          expect(next.resolving).toEqual([])
          expect(next.festival?.ids).toEqual([id])
          expect(next.dawn!.trade).toBeLessThanOrEqual(2)
          expect(next.student.momentum).toBeLessThanOrEqual(3)
          expect(next.student.parts).toBeLessThanOrEqual(4)
        }
  }, 15000)
  test('기록과 수열은 사용 전 읽고, 양수 효과가 없으면 재료를 남긴다', () => {
    const s = battle(['HI_KO', 'HI_MA', 'SO_MA', 'ET_TE', 'HO_SO'])
    s.advanced!.manuscript = { kind: 'BLOCK', value: 13 }
    expect(use(s, 0).advanced!.manuscript?.value).toBe(13)
    s.enemies[0].timeline = [4, 5]
    expect(use(s, 0).enemies[0].hp).toBe(138)
    s.festival!.length = 3
    s.dawn!.trade = 2
    s.dawn!.lunch = 1
    expect(use(s, 1).enemies[0].poison).toBe(3)
    expect(use(s, 1).festival?.length).toBe(0)
    expect(use(s, 2).enemies[0].hp).toBe(139)
    expect(use(s, 2).dawn?.trade).toBe(1)
    s.student.parts = 4
    s.dawn!.trust = 1
    expect(use(s, 3).student.block).toBe(16)
    expect(use(s, 3).dawn?.trust).toBe(1)
    expect(use(s, 4).dawn).toMatchObject({ lunch: 2, trade: 1 })
  })
  test('같은 턴의 독 연계·전환 초과분·예약 보상은 효과를 실제로 줄 때 소모한다', () => {
    const s = battle(['HI01', 'PE01'], {
      enrolled: ['HI', 'PE'],
      link: 'HI_PE',
      period: 99,
      encounter: 'ADMIN_99',
    })
    expect(combo(s, 0, 1).advanced?.linkUsed).toBeFalsy()
    expect(use(use(s, 0), 1, { target: 'e2' }).advanced?.linkUsed).toBe(true)
    const t = battle(['SO01', 'AR01', 'SO03'], { enrolled: ['SO', 'AR'], link: 'SO_AR' })
    const u = combo(t, 0, 1, 2)
    expect(u.advanced?.linkUsed).toBeFalsy()
    const z = battle(['ET01', 'TE01'], { enrolled: ['ET', 'TE'], link: 'ET_TE' })
    expect(advancedStatus(z)[0]).toContain('연계')
  })
  test('일반 유물 R37~48은 전투별 발동권을 따로 갖는다', () => {
    const s = battle(['HI03', 'HI05', 'HI07'], {
      period: 99,
      encounter: 'ADMIN_99',
      relics: ['R37', 'R38', 'R39'],
    })
    const t = use(s, 0)
    expect(t.enemies.map((x) => x.poison)).toEqual([3, 2])
    expect(end(end(t)).student.block).toBe(6)
    t.hand.splice(t.hand.indexOf('c4'), 1)
    t.draw.push('c4')
    expect(use(t, 1).advanced?.usedRelics).toContain('R39')
    const u = battle(['HO12+', 'HO04', 'HO05'], { relics: ['R40', 'R41', 'R42'] })
    const v = use(u, 0)
    expect(v.student.block).toBe(5)
    v.hand.splice(v.hand.indexOf('c4'), 1)
    v.draw.push('c4')
    expect(use(v, 1).advanced?.usedRelics).toContain('R41')
    expect(use(v, 2).enemies[0].hp).toBe(140)
    const w = battle(['ET01', 'ET03', 'ET04', 'ET06'], { relics: ['R43', 'R44', 'R45'] })
    expect(end(use(w, 0)).advanced?.usedRelics).toContain('R43')
    expect(combo(w, 0, 1, 2).advanced?.usedRelics).toContain('R44')
    w.dawn!.trust = 3
    expect(use(w, 3).dawn?.trust).toBe(1)
    const x = battle(['SO01', 'HO01', 'SO04'], { relics: ['R46', 'R47', 'R48'] })
    const y = combo(x, 0, 1, 2)
    expect(y.advanced?.usedRelics).toEqual(['R46', 'R47', 'R48'])
    expect(y.student.energy).toBe(x.student.energy - 3)
  })
  test('주력 유물은 일반 유물과 따로, 지출과 반납을 각 1회만 기록한다', () => {
    const k = special('KO', ['HI_KO'])
    k.advanced!.manuscript = { kind: 'ATTACK', value: 11 }
    k.enemies[0].timeline = [4, 5]
    expect(use(k, 0).advanced?.manuscript).toEqual({ kind: 'ATTACK', value: 5 })
    const m = special('MA', ['HI_MA', 'HO10', 'BA02'])
    m.festival!.length = 3
    const n = use(m, 0)
    expect(cost06(n, 'c2').paid).toBe(0)
    expect(use(n, 1).advanced?.usedRelics).not.toContain('SP_MA')
    expect(use(n, 2).advanced?.usedRelics).toContain('SP_MA')
    const en = special('EN', ['EN03'])
    en.student.block = 10
    expect(end(use(en, 0)).student.block).toBe(8)
    const sc = special('SC', ['SC02'])
    sc.student.heat = 3
    sc.student.hp = 50
    sc.dawn!.paidHealth = 3
    expect(use(sc, 0).student.hp).toBe(53)
    const te = special('TE', ['TE06'])
    te.student.parts = 3
    expect(end(end(use(te, 0))).student.chair?.stages).toBe(1)
    const ar = special('AR', ['BA01', 'BA02', 'AR01'])
    expect(face07(combo(ar, 0, 1), 'c2').hits).toEqual([11])
    const mu = special('MU', ['BA01', 'BA02', 'HO_MU'])
    const beat = end(combo(mu, 0, 1))
    beat.dawn!.lunch = 1
    expect(face07(beat, 'c2').hits).toHaveLength(5)
    const pe = special('PE', ['HI_PE'])
    pe.student.momentum = 3
    expect(use(pe, 0).advanced?.nextEnergy).toBe(1)
    const hi = special('HI', ['HI05'])
    hi.enemies[0].poison = 6
    expect(use(hi, 0).enemies[0].poison).toBe(3)
    const ho = special('HO', ['HO09'])
    ho.dawn!.lunch = 1
    expect(end(use(ho, 0)).dawn?.lunch).toBe(1)
    const et = special('ET', ['ET01'])
    expect(end(use(et, 0)).dawn?.trust).toBe(2)
    const so = special('SO', ['SO04'])
    so.dawn!.trade = 2
    expect(end(use(so, 0)).dawn?.trade).toBe(1)
  })
})
