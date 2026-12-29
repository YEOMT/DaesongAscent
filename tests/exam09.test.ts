import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  currentIntent,
  runRuleset09,
  type CombatState,
  type Subject07,
} from '../src/core'
import { fact09, passed09, type Exam09 } from '../src/core/exam09'
import { plan } from '../src/core/intent'
import exams from '../src/data09/exams.json'
import { ExamStrip08 } from '../src/ui/v08/ExamStrip08'
import { storyboard } from '../src/presentation/timeline'

const basics = ['BA02', 'BA02', 'BA01', 'BA01', 'BA03']

describe('실물 카드로 응답하는 20층', () => {
  it('국어는 기본 손패를 제외하고, 퇴고로 기본기를 버린 뒤 실제 뽑은 두 장만 센다', () => {
    const s = first('KO', ['KO03', 'BA02', 'BA02', 'BA01', 'BA03'])
    expect(s.exam09?.facts.draw).toBeUndefined()
    const waiting = act(s, 'c0').state
    const pick = applyCommand(waiting, { kind: 'DISCARD', rev: waiting.rev, uids: ['c1'] })
    if (!pick.ok) throw Error(pick.error)
    expect(pick.state.exam09?.facts.draw).toBe(1)
    const follow = next(pick.state)
    expect(follow.exam09?.facts.draw).toBe(1)
    expect(hits(next(follow, 2))).toEqual([20, 20, 20])
    const paired = first('KO', ['KO01', 'KO02', 'BA02', 'BA01', 'BA03'])
    const discarded = act(act(paired, 'c4', 'e1').state, 'c3', 'e1').state
    const a = act(act(discarded, 'c0', 'e1').state, 'c1').state
    expect(a.exam09?.facts.draw).toBe(2)
    expect(hits(next(a, 3))).toEqual([6])
  })
  it.each([
    ['MA', 'BA03', 'MA02', 'mathBonus'],
    ['PE', 'PE05', 'BA01', 'maxSportsHit'],
    ['SC', 'SC05', 'SC04', 'paidLife'],
    ['AR', 'AR03', 'BA02', 'paintApplied'],
    ['SO', 'SO02', 'BA03', 'basicSinceTrade'],
  ] as const)('%s 실물 사용으로 제출 조건을 채운 뒤 6 한 타를 받는다', (subject, firstId, secondId, key) => {
    const s = first(subject, [firstId, secondId, 'BA01', 'BA02', 'BA02'])
    const a = act(s, 'c0', firstId === 'BA03' ? 'e1' : undefined).state
    expect(passed09(a.exam09!)).toBe(false)
    let b = act(a, 'c1', secondId === 'BA02' ? undefined : 'e1').state
    if (subject === 'AR' || subject === 'SO') {
      expect(passed09(b.exam09!)).toBe(false)
      b = act(b, 'c2', 'e1').state
    }
    expect(b.exam09!.facts[key]).toBeGreaterThan(0)
    expect(passed09(b.exam09!)).toBe(true)
    expect(hits(next(b, 3))).toEqual([6])
  })
  it('기술 설치와 가정 저축은 동작과 반환이 있어야 통과한다', () => {
    for (const subject of ['TE', 'HO'] as const) {
      const s = first(subject, [subject === 'TE' ? 'TE02' : 'HO01', ...basics.slice(0, 4)])
      const a = act(s, 'c0', subject === 'TE' ? 'e1' : undefined).state
      expect(passed09(a.exam09!)).toBe(false)
      const b = next(a)
      expect(passed09(b.exam09!)).toBe(true)
      expect(hits(next(b, 2))).toEqual([6])
    }
  })
  it('음악은 세 턴에 걸친 기본기 여섯 장의 셋째 박자 두 번을 센다', () => {
    const two = (s: CombatState) => act(act(s, 'c0').state, 'c1').state
    const s = first('MU')
    const a = two(next(two(s)))
    expect(a.exam09?.facts.thirdBeatPlayed).toBe(1)
    expect(hits(next(a, 2))).toEqual([20, 20, 20])
    const b = two(next(a))
    expect(b.exam09?.facts.thirdBeatPlayed).toBe(2)
    expect(hits(next(b))).toEqual([6])
  })
  it.each([160, 60, 30])(
    '영어 음소거는 두 타만 회피하고 반격으로 처치하면 즉시 멈춘다 · 교사 HP %i',
    (hp) => {
      const s = next(first('EN', ['EN20', ...basics.slice(0, 4)]), 3)
      s.enemies[0].hp = hp
      const armed = act(act(s, 'c1').state, 'c0').state
      const r = act(armed)
      const damage = r.events.filter((e) => e.type === 'DAMAGE')
      const targets = damage.filter((e) => e.target === 'student')
      const returned = damage.filter((e) => e.target === 'e1')
      expect(returned.map((e) => e.damage)).toEqual(hp === 30 ? [30] : [30, 30])
      expect(targets.map((e) => e.dodged)).toEqual(
        hp === 30 ? [true] : hp === 60 ? [true, true] : [true, true, false],
      )
      expect(r.state.phase).toBe(hp > 60 ? 'PLAYER' : 'WON')
      expect(r.state.student.hp).toBe(armed.student.hp - (hp === 160 ? 4 : 0))
      expect(r.state.exam09?.pending).toBeUndefined()
      expect(armed.exam09?.shownHits).toBeUndefined()
      if (hp === 160) {
        const { frames } = storyboard(armed, r.events, r.state)
        const shown = frames.map(([, frame]) => frame.exam09?.shownHits).filter(Boolean)
        expect([...new Set(shown)]).toEqual([1, 2, 3])
      }
    },
  )
  it('도덕 갈등 조정은 각 타를 10으로 줄여 방어 24에서 6만 잃는다', () => {
    const s = next(first('ET', ['ET10', ...basics.slice(0, 4)]), 3)
    s.dawn!.trust = 1
    const armed = act(act(act(s, 'c1').state, 'c2').state, 'c0', 'e1').state
    expect(hits(armed)).toEqual([10, 10, 10])
    const r = act(armed)
    expect(r.events.filter((e) => e.type === 'DAMAGE').map((e) => e.damage)).toEqual([0, 0, 6])
    expect(r.state.student.hp).toBe(s.student.hp - 6)
    expect(armed.dawn!.trust).toBe(0)
  })
  it('수동태는 대비를 제외한 직접 방어 16만 더한다', () => {
    const s = next(first('EN', ['EN02', ...basics.slice(0, 4)]), 3)
    const armed = act(act(act(s, 'c1').state, 'c2').state, 'c0').state
    expect(armed.student.block).toBe(40)
    expect(armed.student.amplifiable).toBe(0)
    expect(next(armed).student.hp).toBe(s.student.hp - 20)
  })
  it('간접 의문문과 되묻기는 회피를 흡수로 세지 않고 실제 반격으로 통과한다', () => {
    const s = first('EN', ['EN04', 'EN11', ...basics.slice(0, 3)])
    const r = next(act(act(s, 'c0').state, 'c1').state)
    expect(r.student.hp).toBe(80)
    expect(r.enemies[0].hp).toBe(150)
    expect(r.exam09?.facts).toMatchObject({ counter: 1 })
    expect(r.exam09?.facts.absorbed).toBeUndefined()
    expect(hits(next(r, 2))).toEqual([6])
  })
  it('아무것도 내지 않겠다는 약속을 깬 다음 턴만 반성문으로 신뢰를 얻는다', () => {
    const s = first('ET', ['ET15', 'ET16', 'BA01', 'BA02', 'BA02'])
    const prepared = act(s, 'c0').state
    const broken = next(act(prepared, 'c2', 'e1').state)
    expect(broken.dawn!.trust).toBe(0)
    expect(broken.exam09!.facts.promiseTurns).toBeUndefined()
    expect(act(broken, 'c1').state.dawn!.trust).toBe(1)
  })
  it('약속 도장은 이미 공격한 턴에 거절하고 약속한 다음 턴 첫 기본기만 네 배로 바꾼다', () => {
    const s = first('ET', ['ET20', 'ET01', 'BA01', 'BA02', 'BA02'])
    const attack = act(s, 'c2', 'e1').state
    expect(applyCommand(attack, { kind: 'PLAY', rev: attack.rev, uid: 'c0' }).ok).toBe(false)
    const promised = act(s, 'c0').state
    expect(applyCommand(promised, { kind: 'PLAY', rev: promised.rev, uid: 'c1' }).ok).toBe(false)
    const again = next(promised)
    expect(again.dawn!.trust).toBe(2)
    const guard = act(again, 'c3').state
    expect(guard.student.block).toBe(32)
    expect(act(guard, 'c4').state.student.block).toBe(40)
  })
  it('역사 중복 기록과 재발동은 추가 자연 독 턴을 만들지 않는다', () => {
    const s = first('HI', ['HI01', 'HI04', 'HI06', 'BA02', 'BA02'])
    const t = next(act(act(s, 'c0', 'e1').state, 'c2').state)
    expect(t.enemies[0]).toMatchObject({ hp: 154, poison: 2, timeline: [3, 3] })
    const replay = act(t, 'c1', 'e1').state
    expect(replay.enemies[0]).toMatchObject({ hp: 151, poison: 2, timeline: [0, 3] })
    expect(replay.exam09?.facts.poisonTurns).toBe(1)
  })
  it('반격 복제의 두 타는 상한을 각각 적용하고 재귀 발동하지 않는다', () => {
    const s = first('EN', ['EN10', 'EN19', 'BA02', 'BA02', 'BA02'])
    s.student.block = 12
    const t = act(act(act(s, 'c0').state, 'c1').state)
    expect(t.events.flatMap((e) => (e.type === 'DAMAGE' && e.cause === 'counter' ? [e.damage] : []))).toEqual(
      [12, 12, 12],
    )
  })
  it('역사 반복의 8→7→6은 63 피해를 주고 자연 독 3턴, 기록 두 칸만 남긴다', () => {
    const s = first('HI', ['HI20', ...basics.slice(0, 4)])
    s.enemies[0].poison = 8
    const r = next(act(s, 'c0').state, 3)
    expect(r.enemies[0]).toMatchObject({ hp: 97, poison: 5, timeline: [7, 6] })
    expect(r.exam09?.facts.poisonTurns).toBe(3)
    expect(hits(r)).toEqual([6])
  })
  it('역사의 수레바퀴는 방어와 독을 유지하고 기록 두 칸만 쓴다', () => {
    const s = first('HI', ['HI14', ...basics.slice(0, 4)])
    Object.assign(s.enemies[0], { timeline: [8, 12], poison: 7, block: 20 })
    const r = act(s, 'c0', 'e1')
    expect(r.events.filter((e) => e.type === 'DAMAGE').map((e) => e.damage)).toEqual([8, 8, 12, 12, 12])
    expect(r.state.enemies[0]).toMatchObject({ hp: 108, poison: 7, block: 20, timeline: [0, 0] })
    expect(r.state.exam09?.facts.poisonTurns).toBeUndefined()
  })
  it('둘째 턴 흑사병도 제출 턴 자연 독을 포함하여 통과한다', () => {
    const s = next(first('HI', ['HI03', ...basics.slice(0, 4)]))
    const r = next(act(s, 'c0', 'e1').state, 2)
    expect(r.enemies[0]).toMatchObject({ hp: 151, poison: 3, timeline: [5, 4] })
    expect(hits(r)).toEqual([6])
  })
  it('비폭력 대화 약속을 지킨 뒤 신뢰를 써야 통과하고 헌법은 다음 턴에만 발동한다', () => {
    const s = first('ET', ['ET03', 'ET06', 'BA01', 'BA02', 'BA02'])
    const pledged = next(act(s, 'c0').state)
    expect(pledged.dawn!.trust).toBe(1)
    expect(pledged.exam09?.facts.promiseTurns).toBe(1)
    expect(passed09(pledged.exam09!)).toBe(false)
    const paid = act(pledged, 'c1').state
    expect(passed09(paid.exam09!)).toBe(true)
    const before = act(paid, 'c2', 'e1').state
    expect(before.enemies[0].hp).toBe(153)
    const after = act(next(before), 'c2', 'e1').state
    expect(after.enemies[0].hp).toBe(139)
    expect(hits(next(after))).toEqual([6])
  })
})
function first(subject: Subject07, ids = basics) {
  return createRunBattle({
    seed: 7,
    hp: 80,
    openingEnergy: 5,
    deck: ids.map((id, i) => ({ id, uid: 'c' + i, upgrade: 0 })),
    ruleset: runRuleset09,
    subject,
    period: 20,
    encounter: 'EXAM',
  })
}
function act(s: CombatState, uid?: string, target?: string) {
  const result = applyCommand(
    s,
    uid ? { kind: 'PLAY', rev: s.rev, uid, ...(target ? { target } : {}) } : { kind: 'END_TURN', rev: s.rev },
  )
  if (!result.ok) throw Error([s.turn, uid, result.error].join(' '))
  return result
}
const hits = (s: CombatState) => currentIntent(s, s.enemies[0]).hits
const strip = (s: CombatState) => renderToStaticMarkup(createElement(ExamStrip08, { s }))
function next(s: CombatState, n = 1) {
  for (let i = 0; i < n; i++) s = act(s).state
  return s
}
const examples: Record<Subject07, Exam09['facts'][]> = {
  KO: [{ draw: 2 }],
  EN: [{ absorbed: 14 }, { counter: 1 }],
  MA: [{ mathBonus: 1 }],
  SC: [{ paidLife: 4 }, { paidLife: 2, spentHeat: 1 }],
  HI: [{ poisonTurns: 2 }],
  PE: [{ maxSportsHit: 12 }],
  TE: [{ craftedUsed: 1 }, { deviceProc: 1 }],
  AR: [{ paintApplied: 1, realBasics: 2 }],
  MU: [{ thirdBeatPlayed: 2 }],
  HO: [{ returnedEnergy: 1 }, { storedUsed: 1 }, { basicAfterHeal: 1 }],
  ET: [{ promiseTurns: 2 }, { promiseTurns: 1, spentAfterKept: 1 }],
  SO: [{ basicSinceTrade: 2 }],
}

describe('20층의 네 턴 주기', () => {
  it.each(Object.keys(examples) as Subject07[])('%s 문항, 출제, 채점, 저장 복원, 독립 타격', (subject) => {
    let s = first(subject)
    expect(s.enemies).toHaveLength(1)
    expect(s.enemies[0]).toMatchObject({ subject, hp: 160, maxHp: 160 })
    expect(s.exam09?.code).toBe(subject)
    expect(strip(s)).toContain(exams[subject].line)
    expect(strip(s)).toContain('미달 20×3')
    expect(hits(s)).toEqual(exams[subject].t1)
    s = next(s)
    expect(hits(s)).toEqual(exams[subject].t2)
    s = next(s)
    expect(hits(s)).toEqual([])
    expect(passed09(s.exam09!)).toBe(false)
    for (const facts of examples[subject]) {
      const solved = structuredClone(s)
      solved.exam09!.facts = facts
      const response = next(solved)
      expect(hits(response)).toEqual([6])
      expect(response.student.energy).toBe(s.student.energy + 1)
      expect(response.exam09?.pending).toMatchObject({ ok: true, granted: true, reserve: 0 })
      expect(response.phase).toBe('PLAYER')
    }
    const handoff = act(s)
    expect(handoff.events.some((e) => e.type === 'DAMAGE')).toBe(false)
    expect(s.exam09!.pending).toBeUndefined()
    const fourth = handoff.state
    expect(fourth.student.block).toBe(8)
    expect(fourth.student.amplifiable).toBe(0)
    expect(fourth.exam09!.pending).toMatchObject({
      teacher: 'e1',
      graded: 3,
      due: 4,
      hits: [20, 20, 20],
      ok: false,
      granted: true,
    })
    expect(hits(fourth)).toEqual([20, 20, 20])
    const restored = JSON.parse(JSON.stringify(fourth)) as CombatState
    const defended = act(act(restored, 'c0').state, 'c1').state
    const done = act(defended)
    expect(done.events.filter((e) => e.type === 'ENEMY_ACTED')).toHaveLength(1)
    expect(done.events.filter((e) => e.type === 'DAMAGE').map((e) => [e.raw, e.blocked, e.damage])).toEqual([
      [20, 20, 0],
      [20, 4, 16],
      [20, 0, 20],
    ])
    expect(done.state.exam09).toMatchObject({ facts: {}, resolvedThrough: 4 })
    expect(done.state.exam09!.pending).toBeUndefined()
    expect(done.state.student.hp).toBe(fourth.student.hp - 36)
    expect(done.state.turn).toBe(5)
    expect(hits(done.state)).toEqual(exams[subject].t1.map((n, i) => (i === 0 ? n + 2 : n)))
    expect(applyCommand(done.state, { kind: 'END_TURN', rev: defended.rev }).ok).toBe(false)
  })

  it('통과 턴에 실제 한 장을 더 뽑고 다음 턴으로 이월하지 않는다', () => {
    let s = next(first('KO', [...basics, 'BA01', 'BA02']), 2)
    expect(s.exam09!.facts.draw).toBeUndefined()
    fact09(s, 'draw', 2)
    const normal = s.hand.length
    s = next(s)
    expect(s.hand).toHaveLength(normal + 1)
    expect(next(s).hand).toHaveLength(normal)
  })

  it.each([0, 1, 2, 3])('남은 정신력 %i만큼 대비하고 사망하면 즉시 후속타 취소', (energy) => {
    const s = next(first('EN'), 2)
    s.student.energy = energy
    s.student.hp = 11
    const response = next(s)
    expect(response.student.block).toBe(4 * Math.min(2, energy))
    const loss = act(response)
    expect(loss.state.phase).toBe('LOST')
    expect(loss.events.filter((e) => e.type === 'DAMAGE')).toHaveLength(1)
    expect(loss.state.exam09!.pending).toBeUndefined()
  })

  it('대응 턴에 먼저 처치하면 예약이 사라진다', () => {
    const s = next(first('EN'), 3)
    s.enemies[0].hp = 1
    const done = act(s, 'c2', 'e1')
    expect(done.state.phase).toBe('WON')
    expect(done.state.exam09!.pending).toBeUndefined()
    expect(done.events.some((e) => e.type === 'ENEMY_ACTED')).toBe(false)
  })

  it('7턴 이후 보충은 한 턴 실물 세 종류이며 원문항을 못 맞힌 한 주기에만 쓴다', () => {
    const s = first('MA')
    s.turn = 7
    s.enemies[0].intent = 'submit'
    const firstTwo = act(act(s, 'c0').state, 'c2', 'e1').state
    const all = act(firstTwo, 'c4', 'e1').state
    expect(all.exam09?.threeBasics).toBe(true)
    const failed = next(firstTwo)
    expect(hits(failed)).toEqual([20, 20, 20])
    const alternate = next(all)
    expect(hits(alternate)).toEqual([6])
    expect(alternate.exam09?.backupSpent).toBe(true)
    fact09(all, 'mathBonus')
    expect(next(all).exam09?.backupSpent).toBe(false)
    const later = next(alternate)
    expect(later.exam09?.threeBasics).toBe(false)
    expect(hits(later)).toEqual([14])
    later.turn = 15
    later.exam09!.threeBasics = true
    expect(hits(next(later))).toEqual([20, 20, 20])
    later.turn = 21
    expect(plan(later, later.enemies[0]).hits).toEqual([16])
  })

  it('서로 다른 약속 턴, 자연 독 턴과 체육 단발만 센다', () => {
    const s = first('PE')
    for (let i = 0; i < 2; i++) {
      fact09(s, 'promiseTurns')
      fact09(s, 'poisonTurns')
      fact09(s, 'maxSportsHit', 8)
    }
    expect(s.exam09!.facts).toMatchObject({ promiseTurns: 1, poisonTurns: 1, maxSportsHit: 8 })
    expect(passed09(s.exam09!)).toBe(false)
    fact09(s, 'maxSportsHit', 12)
    expect(passed09(s.exam09!)).toBe(true)
  })
})
