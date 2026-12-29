import { describe, expect, it } from 'vitest'
import {
  applyStudy08,
  blankStudy08,
  discover08,
  due08,
  migrate08,
  nodes08,
  parent08,
  route08,
  validateStudy08,
  visible08,
  type LearningEntry08,
  type Study08,
} from '../src/run/study08'
import { snapshot08, snapshot091 } from '../src/run/unlock08'
import pool from '../src/data08/pool.json'
import research from '../src/data08/research.json'
import { direction08 } from '../src/ui/v08/studyCamera08'

const complete = { ...blankStudy08(), owned: [...nodes08.keys()] }
const prototypes = [...Object.keys(pool.cards), ...Object.keys(pool.relics)]
const filled = (n: number) => discover08(complete, prototypes.slice(0, n), true)
const pay = (s: Study08, id: string) => applyStudy08(s, { kind: 'BUY', id })
const grab = (s: Study08, id: string) => applyStudy08(s, { kind: 'CLAIM', id })
const earn = (lp: number) => ({ ...blankStudy08(), lp })

describe('0.8 학습 나무', () => {
  it('키보드 방향키만으로 95곳을 모두 고를 수 있다', () => {
    const visited = new Set(['mind'])
    for (const step of visited) {
      for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
        visited.add(direction08(step, key))
      }
    }
    expect(visited).toEqual(new Set(nodes08.keys()))
  })
  it('무료 여섯 곳부터 95개가 연결되고, 89단계 938점이면 모두 학습한다', () => {
    const initial = blankStudy08()
    expect(initial.lp).toBe(0)
    expect(initial.owned).toHaveLength(6)
    expect(nodes08.size).toBe(95)
    expect([...nodes08.keys()].filter((k) => parent08(k))).toHaveLength(94)
    let cursor = earn(938)
    for (const id of nodes08.keys()) {
      const { path, remaining } = route08(cursor, id)
      expect(path[0]).toBe('mind')
      for (const step of remaining) cursor = pay(cursor, step)
    }
    expect(cursor.lp).toBe(0)
    expect(cursor.owned).toHaveLength(95)
    expect(cursor.rp).toBe(0)
    validateStudy08(cursor)
    expect(snapshot091(cursor.owned)).toMatchObject({ energy: 6, cash: 400, cards: expect.any(Array) })
    expect(snapshot091(cursor.owned).cards).toHaveLength(240)
    const previous = cursor.owned.filter((id) => id !== 'gp3' && id !== 'gp4')
    expect(previous).toHaveLength(93)
    expect(snapshot08(previous).relics).toHaveLength(48)
    expect(snapshot091(cursor.owned).relics).toHaveLength(66)
    expect(snapshot091(cursor.owned).fusions).toHaveLength(66)
    expect(visible08(cursor).size).toBe(0)
  })
  it('경로는 한 단계씩 결제하고 누적 가격을 다시 센다', () => {
    const s = earn(100)
    expect(route08(s, 'MA.legendary')).toMatchObject({
      first: 'MA.common',
      cost: 37,
      path: ['mind', 'MA', 'MA.common', 'MA.advanced', 'MA.rare', 'MA.legendary'],
    })
    expect(route08(s, 'carry').cost).toBe(56)
    expect(route08(s, 'SO').cost).toBe(93)
    const next = pay(s, 'MA.common')
    expect(s.lp).toBe(100)
    expect(next.lp).toBe(97)
    expect(route08(next, 'MA.legendary')).toMatchObject({ first: 'MA.advanced', cost: 34 })
    expect(() => pay(next, 'MA.common')).toThrow()
    for (const id of ['mind', 'MA.legendary', 'MA.advanced', 'MA01', 'toString', '__proto__'])
      expect(() => pay(s, id)).toThrow()
    expect(() => pay(earn(2), 'MA.common')).toThrow()
    for (const lp of [-1, NaN, 0.5, Number.MAX_SAFE_INTEGER + 1])
      expect(() => pay(earn(lp), 'MA.common')).toThrow()
  })
  it('누락·중복·건너뛴 선행 단계가 있는 저장을 거절한다', () => {
    const s = blankStudy08()
    for (const owned of [
      s.owned.slice(1),
      [...s.owned, 'PE'],
      [...s.owned, 'carry'],
      [...s.owned, 'invalid'],
    ]) {
      expect(() => validateStudy08({ ...s, owned })).toThrow()
    }
  })
})

describe('0.8 등반 정산', () => {
  const clear = (count: number): LearningEntry08[] =>
    Array.from({ length: count }, (_, i) => ({ floor: i + 1, type: 'clear' }))
  it('목표층, 정예, 위험 사건이 겹치며 같은 증거는 한 번만 지급한다', () => {
    expect(due08(clear(5)).total).toBe(2)
    expect(due08(clear(10)).total).toBe(3)
    const first: LearningEntry08[] = [
      ...clear(19),
      { floor: 10, type: 'elite' },
      { floor: 5, type: 'riskPaid' },
    ]
    expect(due08([...first, ...first])).toEqual({ milestones: 5, elite: 2, event: 1, boss: 0, total: 8 })
    expect(due08([...first, { floor: 20, type: 'boss' }]).total).toBe(14)
  })
  it('고정 87점, 사건은 구간마다 두 건, 이론상 최대 127점', () => {
    const log = clear(100)
    for (const floor of [20, 40, 60, 80, 98, 99, 100]) log.push({ floor, type: 'boss' })
    expect(due08(log)).toEqual({ milestones: 25, elite: 0, event: 0, boss: 62, total: 87 })
    for (let stage = 0; stage < 5; stage++) {
      for (const step of [6, 10, 13]) log.push({ floor: stage * 20 + step, type: 'elite' })
      for (const step of [3, 5, 7]) log.push({ floor: stage * 20 + step, type: 'riskPaid' })
    }
    expect(due08(log)).toEqual({ milestones: 25, elite: 30, event: 10, boss: 62, total: 127 })
    expect(() => due08([...log, { floor: 15, type: 'elite' }])).toThrow()
    for (const floor of [0, 101, 0.5, 19]) expect(() => due08([{ floor, type: 'boss' }])).toThrow()
  })
})

describe('0.8 발견과 표지', () => {
  it('첫 수업 3종 → 재열람 3종 → 기본기 확정 6종, 보상 수령 후에도 6 RP를 유지한다', () => {
    const start = blankStudy08()
    const first = discover08(start, pool.subjects.MA.starters)
    expect(first.rp).toBe(3)
    expect(first.discoveries).toContain('discovery-v1/card/MA01')
    expect(discover08(first, pool.subjects.MA.starters)).toBe(first)
    const full = discover08(first, [...pool.baseCards, 'BA01', 'BA01', 'MA03'], true)
    expect(full.rp).toBe(6)
    const claimed = grab(full, 'apricot')
    expect(claimed).toMatchObject({ lp: 0, rp: 6, cover: 'apricot', claimed: ['apricot'] })
    expect(snapshot08(claimed.owned)).toEqual(snapshot08(start.owned))
    expect(() => grab(claimed, 'apricot')).toThrow()
    expect(() => applyStudy08(claimed, { kind: 'EQUIP', id: 'sea' })).toThrow()
    const back = applyStudy08(claimed, { kind: 'EQUIP', id: 'original' })
    expect(back).toMatchObject({ rp: 6, cover: 'original', claimed: ['apricot'] })
    expect(applyStudy08(back, { kind: 'EQUIP', id: 'apricot' })).toEqual(claimed)
  })
  it('권리만 있는 항목도, 권리 없이 기록만 있는 항목도 도감에 나타나지 않는다', () => {
    const blank = blankStudy08()
    expect(discover08(blank, ['TE01', 'MA14', 'BA01', 'R49', 'SP_KO', 'unknown', 'BLANK', 'toString'])).toBe(
      blank,
    )
    const actual = discover08(blank, ['BA01', 'R49', 'SP_KO', 'SP_TE', 'R01'], true)
    expect(visible08(actual)).toEqual(new Set(['BA01', 'R49', 'SP_KO', 'R01']))
    expect(actual.discoveries).toContain('discovery-v1/relic/R01')
    const bad = { ...blank, rp: 1, discoveries: ['discovery-v1/card/TE01'] }
    expect(visible08(bad).size).toBe(0)
    expect(() => validateStudy08(bad)).toThrow()
  })
  it('과거 발견을 보존했다가 해당 과목, 유물, 양쪽 융합 권리를 얻을 때 한 번씩만 이관한다', () => {
    const pair = pool.fusions.find((f) => f.requires.includes('KO') && f.requires.includes('MA'))!.id
    const evidence = ['MA01', 'TE01', 'SP_TE', 'R31', pair, 'unknown']
    let s = migrate08(earn(100), evidence)
    expect(s.rp).toBe(1)
    expect(s.pending.length).toBe(4)
    expect(migrate08(s, evidence)).toBe(s)
    for (const step of route08(s, 'TE').remaining) s = pay(s, step)
    expect(s.rp).toBe(3)
    for (const step of route08(s, 'MA.fusion').remaining) s = pay(s, step)
    expect(s.rp).toBe(4)
    expect(visible08(s).has(pair)).toBe(false)
    for (const step of route08(s, 'KO.fusion').remaining) s = pay(s, step)
    expect(s.rp).toBe(5)
    expect(visible08(s).has(pair)).toBe(true)
    expect(s.pending).toEqual([])
    expect(migrate08(s, evidence)).toBe(s)
    validateStudy08(s)
  })
  it.each(research.milestones)('$at RP 경계와 다른 탭의 중복 수령을 차단한다', ({ at, id }) => {
    expect(() => grab(filled(at - 1), id)).toThrow()
    const reached = grab(filled(at), id)
    expect(reached).toMatchObject({ rp: at, cover: id, claimed: [id] })
    expect(() => grab(reached, id)).toThrow()
    validateStudy08(reached)
  })
  it('한번에 여러 문턱을 넘어도 수령 순서는 자유롭고 구판의 375종을 보존한다', () => {
    const all = filled(375)
    expect(visible08(all).size).toBe(375)
    expect(discover08(all, prototypes, true)).toBe(all)
    expect(grab(grab(all, 'gold'), 'blue')).toMatchObject({
      rp: 375,
      cover: 'blue',
      claimed: ['gold', 'blue'],
    })
    for (const fake of [
      { rp: 4 },
      { discoveries: ['missing'], rp: 1 },
      { claimed: ['gold'] },
      { cover: 'lemon' },
      { pending: ['discovery-v1/relic/R01'] },
    ]) {
      expect(() => validateStudy08({ ...blankStudy08(), ...fake })).toThrow()
    }
  })
})
