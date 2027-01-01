import { expect, it } from 'vitest'
import {
  advanceRun,
  blankProfile,
  is092,
  majorOptions,
  start092,
  type Run092,
  type RunAction,
} from '../src/run'
import { victory05 } from '../src/run/advance05'
import { riskPair09 } from '../src/run/eligibility09'
import { reward071 } from '../src/run/loot071'
import { roll05 } from '../src/run/map05'
import { progress08 } from '../src/run/progress08'
import { blankStudy092 } from '../src/run/study08'
import { partner092 } from '../src/run/unlock08'
import progression from '../src/data092/progression092.json'

const profile = { ...blankProfile('checkpoint'), study: blankStudy092() }
function step(s: Run092, action: RunAction) {
  const r = advanceRun(s, action)
  if (!r.ok || !is092(r.state))
    throw Error(JSON.stringify([s.seed, s.floor, s.phase, action, r.ok ? '판본' : r.error]))
  return r.state
}
function enroll(s: Run092) {
  const k = s.candidates[s.seed % s.candidates.length]
  const chosen = step(s, { kind: 'CHOOSE_SUBJECT', subject: k })
  return step(chosen, {
    kind: 'COMMIT_COURSE',
    id: chosen.starterChoices![Math.floor(s.seed / 3) % 3],
    tutorial: false,
  })
}

// This suite checks the actual commands at the boundaries. Intermediate rooms
// follow generated edges, with no combat simulation or loot for skipped rooms.
function enterAt(s: Run092, local: 10 | 20) {
  let current = s.graph[s.local - 1].find((n) => n.id === s.currentNode)!
  s.battle = null
  s.phase = 'MAP'
  s.roomComplete = true
  s.resolvedPath[s.local - 1] = current.kind
  while (s.local < local - 1) {
    current = s.graph[s.local].find((n) => current.next.includes(n.id))!
    s.path.push(current.id)
    s.currentNode = current.id
    s.resolvedPath.push(current.kind)
    s.local++
    s.floor = s.period = current.floor
  }
  const n = s.graph[local - 1].find(
    (n) => current.next.includes(n.id) && (local === 20 || n.kind === 'elite'),
  )!
  return step(s, { kind: 'ENTER', nodeId: n.id })
}
function nextStage(s: Run092) {
  const exam = enterAt(s, 20)
  if (exam.stage === 1) {
    expect(exam.enrolled).toEqual([s.currentTeacher])
    expect(exam.battle!.exam09?.code).toBe(s.currentTeacher)
  }
  victory05(exam)
  return step(exam, {
    kind: 'RELIC',
    visitId: exam.visitId,
    id: null,
    giftKey: exam.gifts091.at(-1)!.key,
    uids: [],
  })
}

it.each(Array.from({ length: 10 }, (_, i) => i * 100))(
  '0.9.2 · 시드 %i부터 100개 · 첫 짝과 10층 위험 보상, 공동수강과 마지막 종',
  (start) => {
    const trials = new Set<string>()
    for (let seed = start; seed < start + 100; seed++) {
      const first = enroll(start092(seed, 'check' + seed, profile))
      const subject = first.enrolled[0]
      const pair = partner092(first.starterBySubject[subject]!)!
      expect(first.enrolled).toHaveLength(1)
      victory05(first)
      const opening = first.offer!
      expect(opening.cards).toContain(pair)
      expect(opening.cards.every((id) => id.startsWith(subject))).toBe(true)
      const action = { kind: 'REWARD' as const, offerId: opening.id, card: pair }
      const taken = step(first, action)
      expect(advanceRun(taken, action).ok).toBe(false)
      const risk = enterAt(taken, 10)
      expect(risk.battle!.config.encounter).toBe('CAMPUS_TEAM')
      victory05(risk)
      const offer = risk.offer!
      const restored: Run092 = JSON.parse(JSON.stringify(risk))
      expect(reward071(restored, true)).toEqual(offer)
      expect(offer.cards.every((id) => id.startsWith(subject))).toBe(true)
      const { high, rare } = riskPair09(subject)
      if (subject === 'SO') expect([high, rare]).toEqual(['SO08', 'SO12'])
      if (subject === 'SC') expect([high, rare]).toEqual(['SC08', 'SC01'])
      const roll = roll05(risk, '090/elite10/' + offer.id, 0, 10000)
      // A free profile has no unlocked rare/legendary cards. The opening
      // promotion therefore depends only on the logical slot and this roll.
      if (roll < 3000) expect(offer.trial09).toBe(rare)
      if (offer.trial09) {
        const expected = roll < 3000 ? rare : high
        expect(offer.trial09).toBe(expected)
        expect(offer.cards.filter((id) => id === expected)).toHaveLength(1)
        expect(risk.unlockedCardIds).not.toContain(expected)
        trials.add(roll < 3000 ? '희귀' : '고급')
      }
      let s = step(risk, { kind: 'REWARD', offerId: offer.id, card: null })
      if (s.phase === 'RELIC') s = step(s, { kind: 'RELIC', visitId: s.visitId, id: null })
      for (const floor of [21, 41]) {
        s = enroll(nextStage(s))
        expect(s.floor).toBe(floor)
        expect(s.enrolled).toHaveLength(s.stage)
      }
      s = nextStage(s)
      expect(s.floor).toBe(61)
      expect(s.candidates).toHaveLength(2)
      const picks: Record<string, { uid: string }> = {}
      for (const k of s.candidates) {
        s = step(s, { kind: 'TOGGLE_SUBJECT', subject: k })
        picks[k] = { uid: s.dual!.offers[k]![seed % 3].uid }
      }
      s = step(s, { kind: 'COMMIT_DUAL', picks })
      expect(new Set(s.enrolled)).toEqual(new Set(progression.freeSubjects))
      for (const { uid } of Object.values(picks)) expect(s.battle!.hand).toContain(uid)
      s = nextStage(s)
      expect(s.phase).toBe('MAJOR')
      const major = s.enrolled[seed % 5]
      const method = majorOptions(s, major).intern ? 'intern' : 'edit'
      s = step(s, { kind: 'MAJOR', subject: major, method, visitId: s.visitId })
      expect(s.floor).toBe(81)
      expect(s.battle!.runConfig!.major).toBe(major)
      const exam = enterAt(s, 20)
      expect(exam.floor).toBe(100)
      expect(exam.battle!.runConfig!.bellSubjects).toEqual(s.bellSubjects)
      const result = { ...exam, rev: exam.rev + 1 }
      victory05(result)
      expect(result.phase).toBe('RESULT')
      expect(result.result?.won).toBe(true)
      expect(progress08(profile, exam, result).graduation).toBe(major)
      expect(advanceRun(result, { kind: 'ENTER', nodeId: result.currentNode }).ok).toBe(false)
    }
    expect(trials).toEqual(new Set(['고급', '희귀']))
  },
  30000,
)
