import { describe, it, expect } from 'vitest'
import { strict as assert } from 'node:assert'
import {
  createRunBattle,
  currentIntent,
  applyCommand,
  type Subject07,
  type CombatState,
  type CombatEvent,
  type RunBattleConfig,
} from '../src/core'
import { passed09, type Exam09 } from '../src/core/exam09'
import { setTarget094, solve06, finishExam06 } from '../src/core/exam06'
import { makePage08 } from '../src/run/map08'
import { formation094 } from '../src/run/encounters094'
import { createRun } from '../src/run/engine'
import teachers from '../src/data094/teacher094.json'

const fresh = (
  encounter: RunBattleConfig['encounter'],
  period: number,
  subject: Subject07 = 'KO',
  more: Partial<RunBattleConfig> = {},
) =>
  createRunBattle({
    ruleset: 'run-0.9.4',
    encounter,
    subject,
    period,
    seed: 7,
    hp: 80,
    ...(period >= 61 ? { enrolled: ['MA', subject] as Subject07[] } : {}),
    deck: ['BA01', 'BA02', 'BA03', 'BA01', 'BA02', 'BA02'].map((id, i) => ({ id, uid: 'c' + i, upgrade: 0 })),
    ...more,
  })
function act(s: CombatState, uid?: string, target?: string) {
  const r = applyCommand(
    s,
    uid ? { kind: 'PLAY', uid, rev: s.rev, ...(target ? { target } : {}) } : { kind: 'END_TURN', rev: s.rev },
  )
  if (!r.ok) throw Error(r.error)
  return r
}
const next = (s: CombatState) => act(s).state
const hits = (s: CombatState) => s.enemies.flatMap((e) => currentIntent(s, e).hits)
function hand(s: CombatState, n = 5) {
  const all = Object.keys(s.cards)
  s.hand = all.slice(0, n)
  s.draw = all.slice(n)
  s.discard = []
  return s
}
const losses = (events: readonly CombatEvent[]) =>
  events.flatMap((e) => (e.type === 'DAMAGE' && e.target === 'student' ? [e.damage] : []))
it('1,000시드, 시작점 3,000개와 9층 두 갈래, 나중 구간 보존', () => {
  let starts = 0,
    edges = 0,
    forks = 0
  for (let seed = 1; seed <= 1000; seed++) {
    const g = makePage08(seed, 1, undefined, true)
    assert.equal(new Set(g[0].map((n) => n.subject)).size, 3)
    assert(g[0].every((n) => ['KO', 'EN', 'MA', 'SO', 'SC'].includes(n.subject!)))
    assert.deepEqual(g[2].map((n) => n.kind).sort(), ['shop', 'unknown'])
    assert.deepEqual(g[10].map((n) => n.kind).sort(), ['help', 'shop', 'unknown'])
    const seen = new Set(g[0].map((n) => n.id))
    for (const [i, row] of g.entries())
      for (const n of row) {
        assert(seen.has(n.id) && n.floor === i + 1 && n.x > 0 && n.x < 100)
        const next = (g[i + 1] ?? []).filter((x) => n.next.includes(x.id))
        assert.equal(next.length, n.next.length)
        assert.equal(next.length === 0, i === 19)
        for (const x of next) seen.add(x.id)
        edges += next.length
        if (i === 8) {
          assert(next.some((v) => v.kind === 'battle') && next.some((v) => v.kind === 'elite'))
          forks++
        }
      }
    for (const pin of g[0]) {
      let reach = [pin.id]
      for (const row of g.slice(0, -1))
        reach = [...new Set(row.filter((v) => reach.includes(v.id)).flatMap((v) => v.next))]
      assert.deepEqual(reach, [g[19][0].id])
      starts++
    }
    for (let stage = 2; stage <= 5; stage++)
      assert.deepEqual(makePage08(seed, stage, undefined, true), makePage08(seed, stage))
  }
  expect({ starts, edges, forks }).toEqual({ starts: 3000, edges: 71000, forks: 2000 })
}, 20000)
it('10층 일반 중 한 곳과 26·35층 위험 중 한 곳만 교체한다', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const run = createRun(seed, 'wall094', 'run-0.9.4')
    run.floor = run.local = 10
    expect(
      run.graph[9]
        .filter((n) => n.kind === 'battle')
        .filter((n) => {
          run.currentNode = n.id
          return formation094(run, 'battle') === 'SHOE94'
        }),
    ).toHaveLength(1)
    run.stage = 2
    run.graph = makePage08(seed, 2)
    expect(
      [26, 35].filter((n) => {
        run.floor = n
        return formation094(run, 'elite') === 'ROPE94'
      }),
    ).toHaveLength(1)
  }
})
describe('10층 방어 문턱', () => {
  it.each([
    [8, 14],
    [9, 13],
    [11, 11],
  ])('방어 %d', (block, loss) => {
    const s = hand(fresh('CAMPUS_TEAM', 10), 3)
    expect(s.enemies.map((e) => [e.id, e.hp])).toEqual([
      ['cleat', 40],
      ['broom', 40],
    ])
    s.student.block = block
    expect(hits(s)).toEqual([9, 13])
    const two = next(s)
    expect(two.student.hp).toBe(80 - loss)
    expect(hits(two)).toEqual(block === 8 ? [7, 7, 8] : [8])
    const three = next(two)
    expect(three.enemies[1].block).toBe(5)
    expect(hits(three)[0]).toBe(9)
  })
  it.each([0, 1, 2, 3, 4, 5])('손패 %d와 첫 타 회피', (n) => {
    const s = hand(fresh('CAMPUS_TEAM', 10), n)
    s.student.dodge = 1
    const sweep = [4, 7, 10, 13, 16, 16][n]
    expect(hits(s)).toEqual([9, sweep])
    const end = act(s)
    expect(losses(end.events)).toEqual([0, sweep])
    expect(hits(end.state)).toEqual([8])
  })
  it.each([false, true])('반격과 기절, 빗자루는 별도 진행 · 기절 %s', (stunned) => {
    const s = hand(fresh('CAMPUS_TEAM', 10), 3)
    const shoe = s.enemies[0]
    s.student.block = 9
    s.dawn!.counters[shoe.instanceId] = { uid: s.hand[0], amount: 40 }
    if (stunned) shoe.stunned = true
    const result = act(s)
    expect(result.state.enemies[0].hp).toBe(stunned ? 40 : 0)
    expect(losses(result.events)).toEqual(stunned ? [4] : [0, 13])
  })
})
const requirements: Record<Subject07, [Exam09['facts'], Exam09['facts']]> = {
  KO: [{ draw: 1 }, { draw: 2 }],
  EN: [{ absorbed: 13 }, { absorbed: 14 }],
  SC: [{ overheated: 2 }, { overheated: 3 }],
  SO: [
    { socialBasic: 1, realBasics: 1 },
    { socialBasic: 1, realBasics: 2 },
  ],
  HI: [{ poisonTurns: 1 }, { poisonTurns: 2 }],
  PE: [{ maxSportsHit: 11 }, { maxSportsHit: 12 }],
  MA: [{ mathBonus: 0 }, { mathBonus: 1 }],
  TE: [{ deviceProc: 0 }, { deviceProc: 1 }],
  AR: [
    { paintApplied: 1, realBasics: 1 },
    { paintApplied: 1, realBasics: 2 },
  ],
  MU: [{ thirdBeatPlayed: 1 }, { thirdBeatPlayed: 2 }],
  HO: [{ returnedEnergy: 0 }, { returnedEnergy: 1 }],
  ET: [{ promiseTurns: 1 }, { promiseTurns: 2 }],
}
it.each(teachers)('$floor층 $teacher · 주기와 실격, 제출 직후 복구, 사망과 재지급 방지', (row) => {
  const code = row.teacher as Subject07
  const s = fresh('EXAM', row.floor, code)
  expect(s.enemies[0].hp).toBe(row.hp)
  expect(hits(s)).toEqual(row.t1)
  const two = next(s)
  expect(hits(two)).toEqual(row.t2)
  const three = next(two)
  expect(hits(three)).toEqual([])
  const q = three.exam09!
  q.facts = requirements[code][0]
  expect(passed09(q)).toBe(false)
  const fail = next(three)
  expect(hits(fail)).toEqual([20, 20, 20])
  expect(fail.student.block).toBe(8)
  const dead = structuredClone(fail)
  dead.student.hp = 23
  expect(losses(act(dead).events)).toEqual([12, 11])
  const restored = JSON.parse(JSON.stringify(fail))
  expect(act(restored)).toEqual(act(fail))
  expect(losses(act(fail).events)).toHaveLength(3)
  q.facts = requirements[code][1]
  const ok = next(three)
  expect(hits(ok)).toEqual([6])
  expect(ok.student.energy).toBe(4)
  expect(ok.hand).toHaveLength(6)
  const five = next(ok)
  expect(five.exam09?.pending).toBeUndefined()
  expect(five.exam09?.facts).toEqual({})
  expect(hits(five)).toEqual(row.t1.with(0, row.t1[0] + 2))
})
it('5턴 두 종류와 6턴 필통, 7턴 대체 합격 한 번과 주 조건 우선', () => {
  const s = hand(fresh('EXAM', 20, 'MA'))
  s.turn = 5
  const pen = act(s, 'c0', 'e1').state
  const second = act(pen, 'c1').state
  const six = hand(next(second))
  const seven = next(act(six, 'c2', 'e1').state)
  expect(seven.exam09?.threeBasics).toBe(true)
  const eight = next(seven)
  expect(hits(eight)).toEqual([6])
  expect(eight.exam09?.backupSpent).toBe(true)
  seven.exam09!.facts.mathBonus = 1
  expect(next(seven).exam09?.backupSpent).toBe(false)
  const again = next(eight)
  again.turn = 11
  again.exam09!.threeBasics = true
  expect(hits(next(again))).toEqual([20, 20, 20])
  const onlyPen = hand(next(pen))
  const onlyBook = hand(next(act(onlyPen, 'c1').state))
  const last = act(onlyBook, 'c2', 'e1').state
  expect(last.exam09!.cycleMask).toBe(7)
  expect(hits(next(last))).toEqual([20, 20, 20])
})
it('80층 수학 목표는 첫 잔액 기준이며 대여하지 않는다', () => {
  const s = fresh('EXAM', 80)
  const f = s.festival!
  f.exam = { phase: 'first', order: ['MA', 'KO'], crossed: [] }
  s.student.energy = 0
  setTarget094(s)
  finishExam06(s, [])
  expect(f.exam.phase).toBe('first')
  s.student.energy = 3
  setTarget094(s)
  s.student.energy = 5
  f.paid = 3
  expect(solve06('MA', f, 5, [])).toBe(true)
  finishExam06(s, [])
  expect(f.exam.crossed).toEqual(['KO'])
  f.roles = ['ATTACK', 'BLOCK']
  finishExam06(s, [])
  expect(s.advanced?.bonusDraw).toBe(1)
  expect(s.advanced?.nextEnergy).toBeUndefined()
})
it('실내화는 완전 방어와 회피에만 18 반송, 마이크는 부원 퇴장 시 종료', () => {
  const s = fresh('SHOE94', 10)
  expect(hits(s)).toEqual([12])
  s.student.block = 11
  expect(next(s).enemies[0].hp).toBe(44)
  s.student.block = 12
  expect(next(s).enemies[0].hp).toBe(26)
  s.student.block = 0
  s.student.dodge = 1
  expect(hits(next(s))).toEqual([6, 6])
  expect(next(s).enemies[0].hp).toBe(26)
  const mic = hand(fresh('MIC94', 22))
  expect(losses(act(mic).events)).toEqual([9, 6])
  mic.enemies[1].hp = 1
  expect(act(mic, 'c0', 'e2').state.phase).toBe('WON')
})
it('복사기 직전 실물 이름, 줄넘기 끊김과 약한 턴 재연장, 종례 잔액', () => {
  const printer = hand(fresh('PRINT94', 24))
  expect(hits(printer)).toEqual([8])
  const twice = act(act(printer, 'c0', 'e1').state, 'c3', 'e1').state
  expect(hits(next(twice))).toEqual([7, 7, 7])
  expect(hits(next(printer))).toEqual([11])
  const rope = fresh('ROPE94', 26)
  expect(hits(rope)).toEqual([8, 8])
  expect(hits(next(rope))).toEqual([8, 8, 8])
  rope.enemies[0].hp -= 20
  const weak = next(rope)
  expect(hits(weak)).toEqual([8])
  expect(hits(next(weak))).toEqual([8, 8])
  weak.enemies[0].hp -= 20
  expect(hits(next(weak))).toEqual([8])
  const h = fresh('HOMEROOM94', 45)
  h.student.energy = 0
  const b = next(h)
  expect(hits(b)).toEqual([14])
  expect(hits(next(b))).toEqual([10])
})
it('지우개 직접 타격과 막 방어, 사진 재촬영', () => {
  const a = hand(fresh('ERASER94', 43))
  expect(hits(a)).toEqual([6, 6, 6])
  const b = act(a, 'c0', 'e1').state
  expect(hits(b)).toEqual([6, 6])
  expect(hits(next(b))).toEqual([13])
  const c = fresh('CURTAIN94', 64)
  expect(hits(c)).toEqual([22])
  expect(losses(act(c).events)).toEqual([22])
  c.enemies[0].block = 0
  expect(hits(c)).toEqual([8])
  expect(hits(next(c))).toEqual([8, 8])
  expect(next(next(c)).enemies[0].block).toBe(12)
  const d = fresh('CAM94', 87)
  expect(hits(d)).toEqual([6, 6, 6])
  expect(hits(next(d))).toEqual([24])
  d.enemies[0].hp -= 25
  expect(hits(next(d))).toEqual([12])
})
