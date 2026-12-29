import { describe, it, expect } from 'vitest'
import {
  advanceRun,
  blankProfile,
  exportRun,
  is09,
  isTrial09,
  partner05,
  pool05,
  replayRun,
  samePractice,
  start09,
  start08,
  subjects07,
  type Run09,
  type RunAction,
  type Subject07,
} from '../src/run'
import { starters08 } from '../src/run/unlock08'
import { blankStudy08 } from '../src/run/study08'
import { addCard, qualified } from '../src/run/term'
import { progress08, migrateRun08 } from '../src/run/progress08'
import { eligible09, riskPair09, relicEligible09, ready09 } from '../src/run/eligibility09'
import { offer071, reward071 } from '../src/run/loot071'
import { promote09, weights09 } from '../src/run/loot09'
import { strictRarity } from '../src/run/reward06'
import { victory05 } from '../src/run/advance05'
import { linkOptions05, fusionOptions05 } from '../src/run/pool05'
import data from '../src/data09/cards.json'
import learning from '../src/data08/learning.json'

const cards: Record<string, typeof data.KO01> = data
function profile(subject: Subject07, full = false) {
  const owned = new Set(learning.autoUnlock)
  let id: string | null = subject
  while (id && !owned.has(id)) {
    owned.add(id)
    id = learning.nodes.find((n) => n.id === id)!.parent
  }
  return {
    ...blankProfile('subject09'),
    study: { ...blankStudy08(), owned: full ? learning.nodes.map((n) => n.id) : [...owned] },
  }
}
function step(s: Run09, action: RunAction): Run09 {
  const r = advanceRun(s, action)
  if (!r.ok) throw Error(action.kind + ': ' + r.error)
  if (!is09(r.state)) throw Error('ruleset')
  return r.state
}
function enroll(k: Subject07, starter = starters08(k)[0], full = false) {
  const p = profile(k, full)
  let seed = 1,
    s = start09(seed, 'test09', p)
  while (!s.candidates.includes(k) && seed < 200) s = start09(++seed, 'test09', p)
  s = step(s, { kind: 'CHOOSE_SUBJECT', subject: k })
  s = step(s, { kind: 'COMMIT_COURSE', id: starter, tutorial: false })
  if (s.phase === 'RELIC') s = step(s, { kind: 'RELIC', visitId: s.visitId, id: s.relicOffer[0] })
  return s
}
function at10(s: Run09) {
  const n = s.graph[9].find((n) => n.kind === 'elite')!
  s.floor = s.period = s.local = 10
  s.currentNode = n.id
  s.visitId = s.runId + '-' + n.id
  s.encounter = 'CAMPUS_TEAM'
  s.resolvedPath = s.graph.slice(0, 9).map((row) => row[0].kind)
  s.rewards.push({ id: 'opening', period: 1, cards: [partner05(s)], chosen: null })
  s.phase = 'REWARD'
  s.battle = null
  return s
}

describe('Rev C 한 과목과 교사 핀', () => {
  it('구판 및 신규 저장과 같은 판 연습은 개별 규칙판을 유지한다', () => {
    const p = profile('SC')
    for (const start of [start08, start09]) {
      const s = start(42, 'rev', p)
      expect(exportRun(replayRun(exportRun(s)))).toBe(exportRun(s))
      expect(samePractice(s, 'other').ruleset).toBe(s.ruleset)
    }
    for (const c of Object.values(cards)) expect(strictRarity(c.id)).toBe(c.rarity)
  })
  it.each(subjects07)('%s 최소·전체 해금 세 시작 카드와 첫 짝, 두 길, 위험전 지정 카드', (subject) => {
    for (const full of [false, true])
      for (const starter of starters08(subject)) {
        const s = enroll(subject, starter, full)
        expect(s.enrolled).toEqual([subject])
        expect(s.currentTeacher).toBe(subject)
        expect(s.phase).toBe('BATTLE')
        expect(s.graph[0].map((n) => n.subject)).toEqual(s.candidates)
        expect(s.graph[4].map((n) => n.kind).sort()).toEqual(['lunch', 'unknown'])
        for (const node of s.graph[8])
          expect(
            s.graph[9]
              .filter((n) => node.next.includes(n.id))
              .map((n) => n.kind)
              .sort(),
          ).toEqual(['battle', 'elite'])
        expect(fusionOptions05(s)).toEqual([])
        expect(linkOptions05(s)).toEqual([])
        expect(pool05(s, subjects07.find((k) => k !== subject)!)).toEqual([])
        expect(partner05(s)).toBe(cards[starter].pair)
        s.rareDrought = 7
        s.legendaryMiss = 11
        const offer = reward071(s, false)
        expect(offer.cards).toContain(cards[starter].pair)
        expect(offer.cards.every((id) => id.startsWith(subject))).toBe(true)
        expect([s.rareDrought, s.legendaryMiss]).toEqual([7, 11])
        expect(relicEligible09(s, 'R06')).toBe(false)
        expect(relicEligible09(s, 'R48')).toBe(false)
        for (const id of ['MU19', 'ET19', 'SO11', 'SO16', 'SO17', 'SO19'])
          expect(eligible09(s, id)).toBe(false)
        at10(s)
        const { rare, high } = riskPair09(subject)
        expect([strictRarity(high), strictRarity(rare)]).toEqual(['고급', '희귀'])
        for (const id of [high, rare]) {
          expect(ready09(s, id)).toBe(true)
          expect(eligible09(s, id)).toBe(full)
        }
      }
  })
  it('12교과의 실제 첫 전투 복원, 10층 위험전과 20층 출제자 연결', () => {
    for (const k of subjects07) {
      const s = enroll(k)
      expect(exportRun(replayRun(exportRun(s)))).toBe(exportRun(s))
      let node = s.graph[0].find((n) => n.subject === k)!
      s.phase = 'MAP'
      s.roomComplete = true
      s.battle = null
      s.resolvedPath = [node.kind]
      for (const row of s.graph.slice(1, 19)) {
        node = row.find((n) => node.next.includes(n.id))!
        s.path.push(node.id)
        s.currentNode = node.id
        s.floor = s.local = s.period = node.floor
        s.resolvedPath.push(node.kind)
        if (node.floor === 9) {
          const risk = step(s, { kind: 'ENTER', nodeId: s.graph[9].find((n) => n.kind === 'elite')!.id })
          expect(risk.battle?.config.encounter).toBe('CAMPUS_TEAM')
        }
      }
      const exam = step(s, { kind: 'ENTER', nodeId: s.graph[19][0].id })
      expect(exam.enrolled).toEqual([k])
      expect(exam.battle?.enemies[0].subject).toBe(k)
      expect(exam.battle?.exam09?.code).toBe(k)
    }
  })
  it('21층에만 두 번째 과목을 고르고 2+1 보상과 첫 짝을 유지한다', () => {
    const s = enroll('EN')
    const previous = s.deck.map((c) => c.uid)
    s.local = s.period = s.floor = 20
    s.currentNode = s.graph[19][0].id
    s.visitId = s.runId + '-' + s.currentNode
    s.encounter = 'EXAM'
    s.resolvedPath = s.graph.slice(0, 19).map((row) => row[0].kind)
    s.hp = 20
    const cash = s.won
    victory05(s)
    expect(s.hp).toBe(50)
    expect(s.won).toBe(cash + 500)
    expect(s.phase).toBe('EXAM_GIFT')
    const next = step(s, { kind: 'RELIC', visitId: s.visitId, id: null })
    expect(next.floor).toBe(21)
    expect(next.phase).toBe('ENROLL')
    expect(next.candidates).not.toContain('EN')
    const k = next.candidates[0]
    const first = step(next, { kind: 'CHOOSE_SUBJECT', subject: k })
    const second = step(first, { kind: 'COMMIT_COURSE', tutorial: false, id: first.starterChoices![0] })
    expect(second.deck.slice(0, previous.length).map((c) => c.uid)).toEqual(previous)
    const offer = reward071(second, false)
    expect(offer.cards.filter((id) => id.startsWith(k))).toHaveLength(2)
    expect(offer.cards.filter((id) => id.startsWith('EN'))).toHaveLength(1)
    expect(offer.cards).toContain(partner05(second))
  })
})

describe('Rev C 제시 시점에만 보정', () => {
  it('논리 첫 칸만 10000 기준으로 전설 우선 보정', () => {
    expect(weights09('normal', 0, 4, 7)).toEqual([6850, 2400, 550, 200])
    expect(weights09('normal', 0, 5, 8)).toEqual([6500, 2400, 850, 250])
    expect(weights09('elite', 0, 7, 11)).toEqual([0, 5000, 3800, 1200])
    expect(weights09('elite', 0, 7, 11, false, true)).toEqual([800, 5000, 3000, 1200])
    expect(weights09('elite', 1, 7, 11)).toEqual([1000, 5000, 3000, 1000])
    expect(weights09('shop', 0, 7, 11)).toEqual([5400, 3000, 1100, 500])
  })
  it('10층 2999/3000 경계, 중복, 희귀·전설·교환권 보존과 다른 층 제외', () => {
    const s = at10(enroll('KO'))
    const replace = (tier: string | null, roll: number, other = 'KO02') => {
      const cards = ['original', other, 'KO03']
      promote09(s, cards, [tier, '일반', '일반'], () => roll)
      return cards[0]
    }
    expect(replace('일반', 2999)).toBe('KO13')
    expect(replace('일반', 3000)).toBe('KO10')
    expect(replace('고급', 3000)).toBe('original')
    expect(replace('일반', 0, 'KO13')).toBe('KO10')
    expect(replace('일반', 3000, 'KO10')).toBe('original')
    for (const tier of ['희귀', '전설', null]) expect(replace(tier, 0)).toBe('original')
    for (const floor of [6, 15, 30]) {
      s.floor = floor
      expect(replace('일반', 0)).toBe('original')
    }
  })
  it('특전 적용 후 실제 등급으로만 카운터를 변경한다', () => {
    const s = at10(enroll('KO'))
    const a = offer071({
      source: 'elite',
      slots: ['KO', 'KO', 'KO'],
      pool: pool05(s, 'KO').map((id) => ({ id, subject: 'KO', rarity: strictRarity(id) })),
      rareDrought: 6,
      legendaryMiss: 10,
      rolls: [9999, 9999, 9999],
      picks: [0, 0, 0],
      rev09: { state: s, bonus: () => 2999 },
    })
    expect(a.sampled[0]).toBe('전설')
    expect(a.tiers[0]).toBe('희귀')
    expect(a.trial09).toBe('KO13')
    expect([a.rareDrought, a.legendaryMiss]).toEqual([0, 10])
  })
  it('잠긴 실물과 사본은 융합·도감·연구점에서 제외하고 위조·중복 수령을 거부한다', () => {
    const s = at10(enroll('KO'))
    const offer = reward071(s, true)
    expect(reward071(s, true)).toBe(offer)
    const card = offer.trial09!
    expect(card).toBeTruthy()
    expect(eligible09(s, card)).toBe(false)
    const action = { kind: 'REWARD' as const, card, offerId: offer.id }
    expect(advanceRun({ ...s, visitId: 'other' } as Run09, action).ok).toBe(false)
    const after = step(s, action)
    expect(advanceRun(after, action).ok).toBe(false)
    expect(after.unlockedCardIds).not.toContain(card)
    const instance = after.deck.at(-1)!
    expect(isTrial09(instance)).toBe(true)
    addCard(after, card, 'copy', 1, { copiedFrom: instance.uid })
    expect(isTrial09(after.deck.at(-1)!)).toBe(true)
    expect(qualified(after.deck, 'KO')).toBe(1)
    expect(() => addCard(after, card, 11)).toThrow()
    const p = profile('KO', true)
    expect(JSON.stringify(progress08(p, s, after).profile.study)).not.toContain(card)
    expect(JSON.stringify(migrateRun08(p, after))).not.toContain(card)
  })
  it('체력·장치·독·약속·교역권 공급처는 패에서 빼거나 아직 못 받은 카드로 충족하지 못한다', () => {
    const sc = at10(enroll('SC'))
    sc.hp = 6
    expect(ready09(sc, 'SC01')).toBe(false)
    expect(ready09(sc, 'SC08')).toBe(true)
    for (const [k, id] of [
      ['TE', 'TE13'],
      ['HI', 'HI12'],
      ['ET', 'ET10'],
    ] as const) {
      const s = at10(enroll(k))
      expect(
        ready09(
          s,
          id,
          s.deck.filter((c) => (k === 'TE' ? c.id !== 'BA02' : c.subject !== k)),
        ),
      ).toBe(false)
    }
    const so = enroll('SO', 'SO02', true)
    expect(relicEligible09(so, 'SP_SO')).toBe(false)
    addCard(so, 'SO12', 'reward')
    expect(relicEligible09(so, 'SP_SO')).toBe(true)
  })
})
