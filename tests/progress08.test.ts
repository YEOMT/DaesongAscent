import { expect, it } from 'vitest'
import { climb08, groups08 } from '../scripts/balance08'
import { is08, type Profile, type Run08 } from '../src/run/types'
import { blankProfile, openedAt, settlement, validateProfile } from '../src/run/profile'
import { blankStudy08, discover08, due08 } from '../src/run/study08'
import { advanceRun, applyRun, start08 } from '../src/run/engine'
import { exportRun, replayRun } from '../src/run/save'
import { majorOptions } from '../src/run/major07'

const full = process.env.DAESONG_VERIFY_08 === 'full'
const profile = (group: number): Profile => ({
  ...blankProfile('simulation'),
  study: { ...blankStudy08(), owned: [...groups08[group]] },
})
function restored(s: Run08) {
  const raw = exportRun(s)
  const replay = replayRun(raw)
  if (!is08(replay)) throw Error('판본 불일치')
  expect(exportRun(replay) === raw).toBe(true)
  return replay
}
function key(s: Run08) {
  if (s.floor === 1 && s.phase === 'ENROLL') return 'pin'
  if (s.floor === 1 && s.phase === 'STARTER') return 'teacher'
  if (s.startRelic08) return 'chosen'
  if (s.floor === 1 && s.phase === 'BATTLE') return 'book'
  if (s.floor === 61 && s.phase === 'DUAL_SELECT' && s.dual?.subjects.length === 1) return 'one'
  if (s.floor === 61 && s.phase === 'REWARD_61') return 'pair'
  if (s.phase === 'MAJOR') return 'major'
  if (s.phase === 'BATTLE' && s.encounter === 'DAWN_RALLY') return 'elite'
  if (s.phase === 'MAINTENANCE' && s.floor === 97) return 'study'
  if (s.phase === 'BATTLE' && s.floor >= 98) return 'exam' + s.floor
  if (s.phase === 'BELL_RESERVE') return 'reserve'
  if (s.phase === 'RESULT') return 'end'
  return ''
}
function route(seed: number, group: number, via?: number) {
  let p = profile(group)
  const history = { ...p, xp: { ...p.xp, EN: 18, KO: 13 } }
  history.newlyAvailable = openedAt(history.xp, 'EN')
  const initial = start08(seed, 'run-' + seed, p)
  let old = start08(seed, 'run-' + seed, history)
  expect(old).toEqual(initial)
  const saved = new Map<string, Run08>()
  let before: Run08 | undefined
  const outcome = climb08(
    seed,
    group,
    'defend',
    (s) => {
      const tag = key(s)
      if (tag && !saved.has(tag)) saved.set(tag, s)
      if (before) {
        const prior = p.study!
        p = settlement(p, before, s).profile
        const cur = p.study!
        if (cur.rp < prior.rp || cur.rp !== new Set(cur.discoveries).size)
          throw Error('발견 점수 중복 ' + s.rev)
        if (s.phase !== 'RESULT' && cur.lp !== 0) throw Error('판 종료 이전 정산 ' + s.rev)
        if (full) {
          const next = applyRun(old, s.commands.at(-1)!)
          if (!next.ok || !is08(next.state)) throw Error('구판 XP와 학습 분리 실패 ' + s.rev)
          old = next.state
        }
      }
      before = s
    },
    via,
  )
  const end = saved.get('end')!
  expect(end.result?.won).toBe(outcome.win)
  expect(end.phase).toBe('RESULT')
  const study = p.study!
  expect(study.lp).toBe(due08(end.ledger).total)
  expect(study.lp).toBe(outcome.lp)
  expect(study.rp).toBeGreaterThan(6)
  expect(p.xp).toEqual(profile(group).xp)
  expect(end.milestones).toEqual([])
  expect(discover08(study, [...end.deck.map((c) => c.id), ...end.relics], true)).toEqual(study)
  validateProfile(p)
  if (full) {
    expect(exportRun(old) === exportRun(end)).toBe(true)
    console.info({
      seed,
      group,
      via,
      commands: end.rev,
      points: study.lp,
      discoveries: study.rp,
      checkpoints: [...saved.keys()],
    })
  }
  return { p, saved, end }
}
it('정규 등반의 100층 졸업과 학습·발견 정산, 내보내기와 복원', () => {
  const { p, saved, end } = route(1, 2)
  expect([...saved.keys()]).toEqual([
    'pin',
    'teacher',
    'chosen',
    'book',
    'one',
    'pair',
    'major',
    'study',
    'exam98',
    'exam99',
    'reserve',
    'exam100',
    'end',
  ])
  expect(end.result).toEqual({ won: true })
  expect(p.graduations).toBe(1)
  expect(p.graduated).toEqual([end.major])
  expect(p.study!.lp).toBe(87)
  expect(end.ledger.filter((r) => r.type === 'boss').map((r) => r.floor)).toEqual([
    20, 40, 60, 80, 98, 99, 100,
  ])
  expect(end.ledger.filter((r) => r.type === 'clear')).toHaveLength(25)
  for (const [tag, state] of saved)
    if (tag !== 'end' && (full || ['pin', 'teacher', 'chosen', 'book'].includes(tag))) restored(state)
  const result = restored(end)
  expect(advanceRun(result, { kind: 'READY' }).ok).toBe(false)
  expect(() => settlement(p, result, result)).toThrow()
  const altered = JSON.parse(exportRun(full ? end : saved.get('book')!))
  altered.ledger.push({ type: 'boss', floor: 100 })
  expect(() => replayRun(JSON.stringify(altered))).toThrow('명령 재현 결과')
  const changed = JSON.parse(exportRun(saved.get('book')!))
  changed.unlock08.energy = 3
  expect(() => replayRun(JSON.stringify(changed))).toThrow('명령 재현 결과')
}, 120000)
if (full) {
  it('이번 판에 희귀와 전설이 잠긴 81층 및 한 과목만 선택한 61층 재현', () => {
    const { end, saved } = route(2, 0)
    const choice = restored(saved.get('one')!)
    expect(choice.dual?.subjects).toHaveLength(1)
    expect(choice.candidates).toHaveLength(2)
    const major = restored(saved.get('major')!)
    expect(major.enrolled).toHaveLength(5)
    for (const subject of major.enrolled) {
      expect(majorOptions(major, subject)).toMatchObject({ contest: false, intern: true })
      expect(
        advanceRun(major, { kind: 'MAJOR', method: 'contest', subject, visitId: major.visitId }).ok,
      ).toBe(false)
    }
    expect(restored(end).result?.won).toBe(false)
  }, 120000)
  it('90층 위험 전투가 있는 실제 경로와 저장 재생', () => {
    const { saved, end } = route(1, 2, 90)
    const elite = restored(saved.get('elite')!)
    expect(elite.encounter).toBe('DAWN_RALLY')
    expect(elite.battle!.enemies).toHaveLength(2)
    expect(restored(end).ledger.find((x) => x.type === 'elite' && x.floor === 90)).toBeDefined()
  }, 120000)
}
