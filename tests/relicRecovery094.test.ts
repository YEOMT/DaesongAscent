import { expect, it } from 'vitest'
import { room } from '../scripts/late094'
import {
  advanceRun,
  applyRun,
  blankProfile,
  commandFor,
  exportRun,
  is094,
  nextNodes05,
  replayRun,
  start094,
  type Profile,
  type Run094,
  type RunAction,
} from '../src/run'
import { validateProfile } from '../src/run/profile'
import { progress08 } from '../src/run/progress08'
import { blankStudy092, visible08 } from '../src/run/study08'
import { steps094 } from '../src/run/unlock08'
import routes from './fixtures/relicRecovery094.json'

// Real command sequences from the late094 policy, recorded once to avoid
// repeating its 18/80-candidate search in CI. Each row is a physical card UID,
// optionally @enemy. A vertical bar ends the turn. No fight outcomes are stored.
function next(s: Run094, a: RunAction) {
  const step = advanceRun(s, a)
  if (!step.ok || !is094(step.state))
    throw Error(JSON.stringify([s.runId, s.floor, s.phase, a, step.ok ? 'ruleset' : step.error]))
  return step.state
}
function recover(s: Run094) {
  const raw = exportRun(s)
  const restored = replayRun(raw)
  if (!is094(restored)) throw Error('규칙판 복원 오류')
  expect(exportRun(restored)).toBe(raw)
  return restored
}
it.each(routes)(
  '$id · 실제 $floor층 제시, 획득, 재접속과 도감 등록',
  ({ id, seed, runId, floor, fights }) => {
    const boss = id.startsWith('B')
    // Public relics: unlock the shared packs without specializing in
    // subject relics. Boss routes use the full study tree.
    const owned = steps094
      .map((n) => n.id)
      .filter((k) => boss || (!k.endsWith('.relic') && !k.endsWith('.fusion')))
    let profile: Profile = { ...blankProfile('late094'), study: { ...blankStudy092(), owned } }
    let s = start094(seed, runId, profile)
    const advance = (after: Run094) => {
      profile = progress08(profile, s, after).profile
      s = after
    }
    const offered = boss ? 'EXAM_GIFT' : 'RELIC'
    while (s.floor !== floor || s.phase !== offered) {
      if (s.floor > floor || s.phase === 'RESULT') throw Error('목표 층에 도달하지 못함 ' + runId)
      if (s.phase === 'BATTLE') {
        const line = (fights as Record<string, string>)[s.floor]
        if (!line) throw Error('전투 명령 누락 ' + s.floor)
        for (const card of line.split(' ')) {
          const [uid, target] = card.split('@')
          const rev = s.battle!.rev
          advance(
            next(s, {
              kind: 'COMBAT',
              command:
                card === '|'
                  ? { kind: 'END_TURN', rev }
                  : { kind: 'PLAY', rev, uid, ...(target ? { target } : {}) },
            }),
          )
        }
        expect(s.phase).not.toBe('BATTLE')
      } else if (!boss && s.phase === 'MAP' && s.floor === floor - 1) {
        const elite = nextNodes05(s).find((n) => n.kind === 'elite')!
        advance(next(s, { kind: 'ENTER', nodeId: elite.id }))
      } else if (id === 'R79' && s.phase === 'ENROLL')
        advance(next(s, { kind: 'CHOOSE_SUBJECT', subject: 'PE' }))
      else if (id === 'R79' && s.phase === 'REWARD' && s.local === 1)
        advance(next(s, { kind: 'REWARD', offerId: s.offer!.id, card: 'PE10' }))
      else advance(room(s))
    }
    expect(s.relicOffer).toContain(id)
    expect(s.relics).not.toContain(id)
    expect(visible08(profile.study!).has(id)).toBe(!boss)
    s = recover(s)
    const { visitId } = s
    const choice: RunAction = boss
      ? { kind: 'RELIC', visitId, id, giftKey: s.gifts091.at(-1)!.key, uids: [] }
      : { kind: 'RELIC', visitId, id }
    const original = commandFor(s, choice)
    const before = profile.study!.rp
    advance(next(s, choice))
    expect(profile.study!.rp).toBe(before + Number(boss))
    const restoredProfile: Profile = JSON.parse(JSON.stringify(profile))
    validateProfile(restoredProfile)
    expect(visible08(restoredProfile.study!).has(id)).toBe(true)
    const loaded = recover(s)
    expect(loaded.relics.filter((k) => k === id)).toHaveLength(1)
    if (boss) expect(loaded.gifts091.at(-1)).toMatchObject({ floor, choice: id, done: true })
    expect(applyRun(loaded, original).ok).toBe(false)
    expect(exportRun(room(loaded))).toBe(exportRun(room(s)))
  },
  30000,
)
