import { describe, it, expect } from 'vitest'
import {
  createBattle,
  createRunBattle,
  runRulesetC,
  applyCommand,
  type CombatState,
  type Command,
} from '../src/core'
import { storyboard } from '../src/presentation/timeline'
import { render } from '../src/audio/foley'

function step(s: CombatState, move?: Pick<Extract<Command, { kind: 'PLAY' }>, 'uid' | 'target'>) {
  const command: Command = move ? { ...move, kind: 'PLAY', rev: s.rev } : { kind: 'END_TURN', rev: s.rev }
  const prev = structuredClone(s)
  const result = applyCommand(s, command)
  if (!result.ok) throw Error(result.error)
  const confirmed = structuredClone(result)
  const runs = storyboard(s, result.events)
  expect(runs).toEqual(storyboard(s, result.events))
  expect(s).toEqual(prev)
  expect(result).toEqual(confirmed)
  const keys = runs.cues.map((c) => c.key)
  expect(new Set(runs.cues.map((c) => c.id)).size).toBe(keys.length)
  return { ...runs, after: result.state, keys }
}

describe('C02 · 전투 사건과 화면·소리의 대응', () => {
  it.each([0, 4, 5, 7, 10])('초과 %i의 접촉은 한 번이고 조각은 퇴장 뒤에 나타난다', (overkill) => {
    const s = createBattle({ deck: 'SC', seed: 1, encounter: 'M02' })
    const id = overkill === 0 ? 'BA01' : 'SC01'
    const uid = s.hand.find((x) => s.cards[x].id === id)!
    s.enemies[0].hp = overkill === 0 ? 9 : 25 - overkill
    const { after, frames, cuts, cues, keys, duration } = step(s, { uid, target: 'e1' })
    expect(cuts).toHaveLength(1)
    expect(cuts[0].hits).toHaveLength(1)
    expect(cuts[0].split?.pieces).toEqual(after.enemies)
    expect(keys.filter((k) => k === 'hit.hp')).toHaveLength(1)
    expect(keys).not.toContain('ko')
    expect(cues.filter((c) => c.key === 'split.pop').map((c) => c.at)).toEqual([cuts[0].impact + 145])
    for (const [at, frame] of frames) {
      if (at < duration) expect(frame.enemies.map((e) => e.id)).toEqual(['candy'])
      else expect(frame.enemies).toEqual(after.enemies)
    }
    expect(frames.at(-1)?.[0]).toBe(duration)
    if (overkill === 10) return
    const sleep = step(after)
    expect(sleep.cues).toEqual([])
    const awake = step(sleep.after)
    expect(awake.cuts.map((c) => c.action.source)).toEqual(
      after.enemies.filter((e) => e.hp).map((e) => e.instanceId),
    )
    expect(awake.keys.filter((k) => k === 'launch.fizz')).toHaveLength(overkill >= 5 ? 1 : 2)
  })

  it('분필과 사선은 별도 상태이며 셋째 카드만 검사한다', () => {
    for (const markedThird of [false, true]) {
      let s: CombatState = createBattle({ deck: 'EN', seed: 0, encounter: 'GRADING' })
      const marked = s.enemies[0].marked!
      const shield = s.hand.find((x) => s.cards[x].id === 'BA02')!
      const pencilCase = s.hand.find((x) => s.cards[x].id === 'BA03')!
      s = step(s, { uid: pencilCase, target: 'e2' }).after
      const second = step(s, markedThird ? { uid: shield } : { uid: marked, target: 'e1' })
      const third = step(second.after, markedThird ? { uid: marked, target: 'e1' } : { uid: shield })
      expect(second.cuts[0].dust).toBeUndefined()
      const status = markedThird ? 'cancelled' : 'pending'
      expect(third.cuts[0].dust?.status).toBe(status)
      expect(third.frames[0][1].played).toHaveLength(3)
      expect(third.frames[0][1].enemies[0].marked).toBeUndefined()
      expect(third.frames[0][1].enemies[1].dust).toBe(status)
      const incoming = step(third.after)
      expect(incoming.keys).toEqual(['launch.paper', 'guard.full', 'launch.chalk', 'guard.full'])
      expect(incoming.after.hand).toHaveLength(markedThird ? 5 : 4)
    }
  })

  it('장치가 먼저 발동해도 분필 동작이 한 번만 나온다', () => {
    const deck = ['TE06', 'BA01', 'BA02', 'BA03', 'BA02', 'BA01'].map((id, i) => ({
      uid: 'u' + i,
      id,
      upgrade: 0 as const,
    }))
    const s = createRunBattle({
      subject: 'TE',
      ruleset: runRulesetC,
      period: 4,
      seed: 0,
      hp: 80,
      encounter: 'M05',
      deck,
    })
    s.enemies[0].dust = 'pending'
    s.student.chair = { uid: 'u0', amount: 10, stages: 2 }
    const { cuts, keys, after } = step(s)
    expect(cuts.map((c) => c.id)).toEqual(['chair', 'powder'])
    expect(keys).toEqual(['launch.device', 'guard.gain', 'launch.chalk', 'guard.full'])
    expect(after.hand).toHaveLength(4)
  })

  it('같은 이름 한 장만 집고 반환한다. 집게 열고 닫는 소리와 시점도 다르다', () => {
    const s = createBattle({ deck: 'EN', seed: 0, encounter: 'M07' })
    const uid = s.enemies[0].marked!
    expect(s.hand.filter((x) => s.cards[x].id === s.cards[uid].id)).toHaveLength(2)
    const claim = step(s)
    const release = step(claim.after)
    for (const [lesson, opening] of [
      [claim, false],
      [release, true],
    ] as const) {
      expect(lesson.transfers).toEqual([{ uid, start: 0, end: 180, release: opening }])
      expect(lesson.cuts[0].start).toBe(180)
      expect(lesson.keys[0]).toBe(opening ? 'clip.open' : 'clip.close')
      expect(lesson.cues[0].at).toBe(opening ? 0 : 152)
      expect(lesson.frames[0][1].confiscated).toEqual(opening ? [] : [uid])
    }
    for (const rate of [44100, 48000]) {
      const a = render('clip.open', rate),
        b = render('clip.close', rate)
      expect(a.slice(0, 512)).not.toEqual(b.slice(0, 512))
    }
  })
})
