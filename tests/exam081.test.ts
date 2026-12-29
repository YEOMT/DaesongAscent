import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  applyCommand,
  createRunBattle,
  currentIntent,
  runRuleset08,
  type CombatState,
  type Subject07,
} from '../src/core'
import { FacultyMarks } from '../src/ui/Festival'
import { ExamStrip08 } from '../src/ui/v08/ExamStrip08'

const deck = Object.entries({ pen: 'BA01', copy: 'BA01', mark: 'BA03', guard: 'BA02', wall: 'BA02' }).map(
  ([uid, id]) => ({ uid, id, upgrade: 0 as const }),
)
function firstExam(subject: Subject07) {
  return createRunBattle({
    seed: 7,
    hp: 80,
    openingEnergy: 4,
    deck,
    ruleset: runRuleset08,
    subject,
    period: 20,
    encounter: 'EXAM',
  })
}
function act(s: CombatState, uid?: string) {
  const result = applyCommand(
    s,
    uid
      ? { kind: 'PLAY', rev: s.rev, uid, ...(s.cards[uid].id === 'BA02' ? {} : { target: 'e1' }) }
      : { kind: 'END_TURN', rev: s.rev },
  )
  if (!result.ok) throw Error(result.error)
  return result
}
function before(subject: Subject07, intent: string) {
  let s = firstExam(subject)
  while (s.enemies[0].intent !== intent && s.turn < 4) s = act(s).state
  expect(s.enemies[0].intent).toBe(intent)
  return s
}
const strip = (s: CombatState, aimUid?: string) =>
  renderToStaticMarkup(createElement(ExamStrip08, { s, aimUid }))
const marks = (s: CombatState) =>
  s.enemies.map((e) => renderToStaticMarkup(createElement(FacultyMarks, { s, e }))).join('')
const hits = (s: CombatState) => currentIntent(s, s.enemies[0]).hits
function checkNext(s: CombatState, power: number) {
  const row = strip(s)
  expect(row).toContain('다음 공격 위력 ' + power)
  expect(row).toContain('<b>' + power + '</b>')
  expect(hits(act(s).state)).toEqual([power])
}

describe('첫 시험 수학의 지불 칸과 다음 공격 위력', () => {
  it.each([0, 1, 2, 3, 4, 5])('실제 지불 %i, 네 칸과 결과가 엔진 판정과 일치한다', (paid) => {
    let s = before('MA', 'measure')
    if (paid >= 2) s = act(s, 'guard').state
    if (paid >= 4) s = act(s, 'wall').state
    if (paid % 2) {
      s.cards.pen.discount = 1
      s = act(s, 'pen').state
    }
    const row = strip(s)
    expect(s.festival!.paid).toBe(paid)
    expect(row).toContain(paid + '/4')
    expect(row.match(/data-cell=/g)).toHaveLength(4)
    expect(row.match(/data-cell="on"/g) ?? []).toHaveLength(Math.min(paid, 4))
    expect(row.includes('data-over="true"')).toBe(paid > 4)
    expect(row.includes('data-result="pass"')).toBe(paid === 4)
    expect(row.includes('data-result="fail"')).toBe(paid > 4)
    expect(marks(s)).not.toContain('data-ruler')
    checkNext(s, paid === 4 ? 8 : 22)
  })
  it('할인·무료인 같은 원형의 실물을 구분하고 조준 취소와 사용 후 사선을 지운다', () => {
    const s = act(before('MA', 'measure'), 'guard').state
    s.cards.copy.discount = 1
    const original = strip(s)
    expect(strip(s, 'pen').match(/data-cell="aim"/g)).toHaveLength(2)
    expect(strip(s, 'pen')).toContain('4/4')
    expect(strip(s, 'copy').match(/data-cell="aim"/g)).toHaveLength(1)
    expect(strip(s, 'copy')).toContain('3/4')
    expect(strip(s)).toEqual(original)
    s.cards.copy.discount = 2
    expect(strip(s, 'copy')).toEqual(original)
    const free = act(s, 'copy').state
    expect(free.festival!.paid).toBe(2)
    const paid = act(free, 'pen').state
    expect(strip(paid, 'pen')).toEqual(strip(paid))
    checkNext(paid, 8)
  })
  it('다음 턴의 압박과 상한을 반영하되 학생 방어를 빼지 않는다', () => {
    const s = before('MA', 'measure')
    s.turn = 6
    s.student.block = 30
    checkNext(act(act(s, 'guard').state, 'wall').state, 14)
    s.turn = 9
    checkNext(s, 32)
  })
  it('공동시험과 마지막 종의 첫 턴에만 대여하고 기존 눈금과 중복하지 않는다', () => {
    const base = { ...firstExam('PE').runConfig!, openingEnergy: 3 }
    const joint = Array.from({ length: 16 }, (_, seed) =>
      createRunBattle({ ...base, seed, enrolled: ['EN', 'SC', 'KO', 'MA', 'PE'], period: 80 }),
    ).find((s) => s.openingLoan)!
    const bell = createRunBattle({
      ...base,
      enrolled: ['MA', 'EN', 'SC', 'KO', 'PE'],
      major: 'PE',
      bellSubjects: ['MA', 'PE'],
      period: 100,
      encounter: 'BELL_100',
    })
    for (const s of [joint, bell]) {
      expect(s.openingLoan).toBe(1)
      expect(s.student.energy).toBe(4)
      expect(strip(s)).toBe('')
      expect(marks(s).match(/data-ruler=/g)).toHaveLength(1)
      const paid = act(act(s, 'guard').state, 'wall').state
      expect(marks(paid)).toContain('data-ruler="4"')
      expect(act(paid).state.student.energy).toBe(5)
    }
  })
})

describe('첫 시험의 과목별 표시와 엔진 기록', () => {
  it('국어는 첫 역할만 기억하며 빈 기록은 성공할 수 없다', () => {
    const s = before('KO', 'dictation')
    const recorded = act(act(s, 'pen').state, 'guard').state
    expect(strip(recorded)).toContain('첫 장 역할 공격')
    expect(strip(recorded)).toContain('data-glyph="attack"')
    const edit = act(recorded).state
    for (const [start, card, ok] of [
      [edit, 'guard', true],
      [edit, 'pen', false],
      [act(s).state, 'guard', false],
    ] as const) {
      const { state, events } = act(start, card)
      expect(events).toContainEqual(
        expect.objectContaining({ type: 'ADVANCED', effect: 'GRADE', amount: +ok }),
      )
      expect(strip(state).includes('data-glyph="guard"')).toBe(!ok)
      checkNext(state, ok ? 8 : 22)
    }
  })
  it('영어는 둘째 장만 공격인지 확인한다', () => {
    const s = before('EN', 'return')
    const note = s.enemies[0].note ?? 0
    for (const success of [true, false]) {
      const first = act(s, success ? 'guard' : 'pen').state
      expect(strip(first)).toContain('둘째 장 공격 미정')
      const { state, events } = act(first, success ? 'pen' : 'guard')
      expect(events).toContainEqual(expect.objectContaining({ type: 'REVISION', success }))
      expect(strip(state)).toContain(success ? '둘째 장 공격 성공' : '둘째 장 공격 실패')
      checkNext(state, 24 + (success ? -note : note))
    }
  })
  it('과학은 같은 공격의 두 번째 실물을 다시 세지 않는다', () => {
    const s = before('SC', 'switch')
    checkNext(s, 30)
    const first = act(s, 'pen').state
    const repeated = act(first, 'copy')
    expect(repeated.events.some((e) => e.type === 'BEAKER_CHANGED')).toBe(false)
    expect(strip(repeated.state)).toContain('공격 종류 1/2')
    checkNext(repeated.state, 22)
    const { state, events } = act(first, 'mark')
    expect(events).toContainEqual(expect.objectContaining({ type: 'BEAKER_CHANGED', before: 1, after: 0 }))
    expect(strip(state)).toContain('공격 종류 2/2')
    checkNext(state, 14)
  })
  it.each([0, 1, 4, 5])('체육은 방어 후 실제 체력 손실 %i에 따라 착지한다', (loss) => {
    const s = before('PE', 'spike')
    s.student.block = hits(s)[0] - loss
    const power = loss === 0 ? 0 : loss <= 4 ? 6 : 18
    expect(strip(s)).toContain((loss === 0 ? '0' : loss <= 4 ? '1~4' : '5+') + '→' + power)
    const { state, events } = act(s)
    expect(s.student.hp - state.student.hp).toBe(loss)
    expect(events).toContainEqual(expect.objectContaining({ type: 'LANDING', amount: power }))
    expect(hits(state)).toEqual(power ? [power] : [])
  })
})
