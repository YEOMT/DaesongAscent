import { it, expect } from 'vitest'
import { createRunBattle } from '../src/core'
import learning from '../src/data08/learning.json'
import { is08, subjects07, rules071, type Run08, type Node05, type Subject07 } from '../src/run/types'
import { start08, advanceRun } from '../src/run/engine'
import { transition05, victory05 } from '../src/run/advance05'
import { blankProfile } from '../src/run/profile'
import { blankStudy08 } from '../src/run/study08'
import { snapshot08, starters08, partner08 } from '../src/run/unlock08'
import { makePage08, candidates08 } from '../src/run/map08'
import { allowQuestionFight } from '../src/run/map05'
import { resolveUnknown05 } from '../src/run/school05'
import { beginDual, offer61 } from '../src/run/festival'
import { addCard } from '../src/run/term'
import { reward071 } from '../src/run/loot071'
import { strictRarity } from '../src/run/reward06'

const partial = [
  ...learning.autoUnlock,
  'm4',
  'KO.common',
  'KO.advanced',
  'MU',
  'EN.common',
  'EN.advanced',
  'EN.rare',
]
const profiles = [
  { name: '신규', owned: learning.autoUnlock },
  { name: '일부 학습', owned: partial },
  { name: '최대 학습', owned: learning.nodes.map((n) => n.id) },
]
function fixture(owned: string[], seed = 1) {
  const p = { ...blankProfile('test'), study: { ...blankStudy08(), owned } }
  return start08(seed, 'repro' + seed, p)
}
function entered(s: Run08, n: Node05) {
  s.phase = 'MAP'
  s.roomComplete = true
  s.floor = s.period = n.floor - 1
  s.local = n.floor - 20 * (s.stage - 1) - 1
  s.currentNode = s.graph[s.local - 1].find((p) => p.next.includes(n.id))!.id
  s.path = Array(s.floor - 1)
    .fill('past')
    .concat(s.currentNode)
  s.resolvedPath = Array(s.local).fill('shop')
  s.resolvedPath[0] = 'intro'
  const ok = transition05(s, { kind: 'ENTER', phase: 'MAP', runId: s.runId, rev: s.rev, nodeId: n.id })
  if (!ok) throw Error('실제 입장 실패 ' + n.id)
}
// The DP state carries exact route multiplicity. Paths with the same
// position, battle count, streak and extra-fight bit have identical futures.
// The question-room check only needs count, preceding fight and extra bit.
const combat = (n: Node05) => ['intro', 'battle', 'elite'].includes(n.kind)
function verify(s: Run08) {
  const graph = s.graph
  const last = s.stage === 5
  const all = graph.flat()
  const elites = all.filter((n) => n.kind === 'elite').map((n) => n.floor - (s.stage - 1) * 20)
  if (
    elites.join('/') !== (last ? '6/10/13' : '6/10/15') ||
    all.filter((n) => n.kind === 'help').length !== 1 ||
    all.filter((n) => n.kind === 'exam').length !== (last ? 3 : 1)
  )
    throw Error('상담, 위험 전투 또는 시험 수 오류')
  let previous = new Map<string, Map<number, number>>()
  let routes = 0
  for (const [i, row] of graph.entries()) {
    const next = new Map(row.map((n) => [n.id, new Map<number, number>()]))
    for (const n of row) {
      const source = previous.get(n.id) ?? new Map(i ? [] : [[0, 1]])
      if (!source.size) throw Error('미도달 ' + n.id)
      const edges = (graph[i + 1] ?? []).filter((x) => n.next.includes(x.id))
      if (edges.length !== n.next.length || (i !== 19 && !edges.some((x) => x.kind !== 'elite')))
        throw Error('강제 위험 전투 또는 단절 ' + n.id)
      const target = next.get(n.id)!
      for (const [bits, count] of source) {
        const extra = !!(bits & 1),
          streak = (bits >> 1) & 3,
          prior = bits >> 3
        const step = (fight: boolean, optional: boolean) => {
          const battles = prior + Number(fight),
            chain = fight ? streak + 1 : 0
          if (battles > 10 || chain >= 3 || (i === 19 && (battles < 5 || (!extra && last && battles > 9))))
            throw Error('전투 예산 ' + n.id)
          const state = (battles << 3) + (chain << 1) + Number(extra || optional)
          target.set(state, (target.get(state) ?? 0) + count)
          if (i === 19 && !extra) routes += count
        }
        step(combat(n), false)
        if (n.kind === 'unknown' && !extra) {
          const path = Array(prior).fill('battle')
          if (!streak) path.push('shop')
          if (allowQuestionFight(graph, n.id, path, false)) step(true, true)
        }
      }
    }
    previous = new Map()
    for (const n of row)
      for (const edge of n.next) {
        const dest = previous.get(edge) ?? new Map<number, number>()
        for (const [bits, count] of next.get(n.id)!) dest.set(bits, (dest.get(bits) ?? 0) + count)
        previous.set(edge, dest)
      }
  }
  return routes
}
const seeds = process.env.DAESONG_VERIFY_08 === 'full' ? 1000 : 8
it.each(profiles)(
  '$name · 시드 1~' + seeds + ' 다섯 구간 전 경로와 물음표, 전투 보상, 수강 검사',
  ({ owned }) => {
    const base = fixture(owned)
    const rights = base.unlock08
    const cardIds = new Set(rights.cards)
    let routes = 0,
      questions = 0,
      events = 0,
      empty = 0
    for (let seed = 1; seed <= seeds; seed++) {
      const s = {
        ...base,
        seed,
        deck: base.deck.slice(),
        enrolled: [] as Subject07[],
        starterBySubject: {},
        olderOffers: [],
        prioritized: [],
      } as Run08
      for (const stage of [1, 2, 3, 4, 5] as const) {
        s.stage = stage
        const options = (s.candidates = candidates08(seed, stage, rights.subjects, s.enrolled))
        const expected = stage === 5 ? 0 : Math.min(3, rights.subjects.length - s.enrolled.length)
        if (
          new Set(options).size !== expected ||
          options.length !== expected ||
          options.some(
            (k) =>
              s.enrolled.includes(k) ||
              !rights.subjects.includes(k) ||
              !starters08(k).every((id) => cardIds.has(id)),
          )
        )
          throw Error('잘못된 후보 ' + seed)
        s.graph = makePage08(seed, stage, options)
        routes += verify(s)
        if (stage < 5) {
          if (stage === 4) beginDual(s)
          s.teachers = Array.from(
            { length: stage === 4 ? 2 : 1 },
            (_, i) => options[(seed + i) % options.length],
          )
          for (const k of s.teachers) {
            s.subject = s.currentTeacher = k
            s.starterBySubject[k] = s.starterId = starters08(k)[seed % 3]
            s.enrolled.push(k)
            addCard(s, s.starterId, 'starter')
          }
          if (stage === 4) {
            offer61(s)
            const picks = s.reward61!.cards
            if (new Set(picks.map((c) => c.subject)).size !== 2 || !picks.every((c) => cardIds.has(c.id)))
              throw Error('61층 보상 오류')
          }
        } else {
          if (new Set(s.enrolled).size !== 5) throw Error('과목 중복')
          s.major = s.enrolled[seed % 5]
        }
        const q = s.graph[2].find((n) => n.kind === 'unknown')!
        s.floor = s.period = q.floor
        s.local = 3
        s.currentNode = q.id
        s.visitId = s.runId + '-' + q.id
        const p = s.graph[1].find((n) => n.next.includes(q.id))!
        s.resolvedPath = ['intro', p.kind === 'unknown' ? 'event' : p.kind]
        s.hp = seed % 2 ? 80 : 1
        s.won = 800
        const kind = resolveUnknown05(s)
        if (kind === 'battle') {
          if (
            !allowQuestionFight(s.graph, q.id, s.resolvedPath, false) ||
            allowQuestionFight(s.graph, q.id, s.resolvedPath, true)
          )
            throw Error('물음표 전투 오류')
          questions++
        } else if (kind === 'event') events++
        else if (kind === 'empty') empty++
        else throw Error('미지의 방에서 금지된 혜택')
        const cards = reward071(s, false).cards
        if (
          cards.length !== 3 ||
          new Set(cards).size !== 3 ||
          !cards.every((id) => cardIds.has(id) && s.enrolled.some((k) => id.startsWith(k)))
        )
          throw Error('잠김 또는 보상 오류 ' + seed + ' ' + stage + ' ' + cards)
      }
    }
    expect(routes).toBe(28512 * seeds)
    expect(questions).toBeGreaterThan(0)
    expect(events + questions + empty).toBe(5 * seeds)
    if (seeds === 1000) console.info({ learned: owned.length, routes, questions, events, empty })
  },
  120000,
)

it('시작 카드 36개 × 체력 80/1 × 시드 경계 두 개에서 초기 풀의 짝꿍과 선택지 셋', () => {
  for (const subject of subjects07)
    for (const starterId of starters08(subject)) {
      const needed = new Set(learning.autoUnlock)
      let key: string | null = subject
      while (key) {
        needed.add(key)
        key = learning.nodes.find((n) => n.id === key)!.parent
      }
      for (const hp of [80, 1])
        for (const seed of [0, 0xffffffff]) {
          const s = fixture([...needed], seed)
          s.enrolled = [subject]
          s.subject = s.currentTeacher = subject
          s.teachers = [subject]
          s.starterId = starterId
          s.hp = hp
          addCard(s, starterId, 'starter')
          const result = reward071(s, false)
          expect(new Set(result.cards).size).toBe(3)
          expect(result.cards).toContain(partner08(starterId))
          expect(result.cards.every((id) => s.unlock08.cards.includes(id))).toBe(true)
        }
    }
})
function senior(seed: number) {
  const s = fixture(profiles[2].owned, seed)
  s.stage = 5
  s.graph = makePage08(seed, 5)
  s.subject = s.currentTeacher = 'PE'
  s.enrolled = ['KO', 'EN', 'MA', 'SC', 'PE']
  s.major = 'PE'
  s.bellSubjects = ['KO', 'PE']
  return s
}
it('신판 10·30·50·70·90층과 각 구간 앞뒤 정예, 정비 미이월 및 정규 유물 고갈', () => {
  for (const stage of [1, 2, 3, 4, 5] as const) {
    const ids = []
    for (const n of makePage08(18, stage)
      .flat()
      .filter((n) => n.kind === 'elite')) {
      const s = senior(18)
      if (stage < 5) {
        delete s.major
        delete s.bellSubjects
        s.enrolled = s.enrolled.slice(0, stage === 4 ? 5 : stage)
        s.subject = s.currentTeacher = s.enrolled.at(-1)!
        s.teachers = s.enrolled.slice(stage === 4 ? -2 : -1)
      }
      s.stage = stage
      s.graph = makePage08(18, stage)
      entered(s, n)
      ids.push(s.encounter)
      expect(s.phase).toBe('BATTLE')
      if (s.local === 10) {
        expect(s.battle!.enemies).toHaveLength(2)
        expect(() =>
          createRunBattle({ ...s.battle!.runConfig!, ruleset: rules071, openingEnergy: undefined }),
        ).toThrow()
      }
      const before = s.won
      victory05(s)
      expect(s.won - before).toBe(450)
      expect(s.ledger).toContainEqual({ type: 'elite', floor: n.floor })
      if (s.local === 10) s.relics = s.unlock08.relics.slice()
      const answer = advanceRun(s, { kind: 'REWARD', card: null, offerId: s.offer!.id })
      if (!answer.ok || !is08(answer.state)) throw Error('전투 보상 실패')
      if (s.local === 10) {
        expect(answer.state.phase).toBe('MAP')
        expect(answer.state.won).toBe(before + 750)
      } else {
        const exit = advanceRun(answer.state, { kind: 'RELIC', visitId: s.visitId, id: null })
        expect(exit.ok && exit.state.phase).toBe('MAP')
      }
    }
    expect(new Set(ids).size).toBe(3)
  }
})
it('김우유 사건 전투도 물음표 예산에 포함하고 희귀가 잠긴 경우 후보에서 제외한다', () => {
  let fights = 0
  for (let seed = 1; seed <= 40; seed++) {
    const s = senior(seed)
    s.thread = { chain: 'milk', stage: 4, next: 'E83', flags: [] }
    const q = s.graph[2].find((n) => n.kind === 'unknown')!
    const prev = s.graph[1].find((n) => n.next.includes(q.id))!
    if (prev.kind !== 'shop') continue
    entered(s, q)
    if (s.room?.eventId !== 'E83' || !s.room.canFight) continue
    const next = advanceRun(s, { kind: 'SCHOOL', visitId: s.visitId, action: 'B' })
    if (!next.ok || !is08(next.state)) throw Error('김우유 전투 입장 실패')
    const fight = next.state
    expect(fight.encounter).toBe('MILK071')
    expect(fight.questionFight).toBe(true)
    expect(
      fight.room!.stock.every((id) => strictRarity(id) === '희귀' && fight.unlock08.cards.includes(id)),
    ).toBe(true)
    victory05(fight)
    expect(fight.phase).toBe('SCHOOL')
    expect(fight.relics).toContain('R49')
    expect(fight.ledger).toHaveLength(0)
    const restricted = senior(seed)
    restricted.thread = s.thread
    restricted.unlock08 = snapshot08()
    restricted.unlockedCardIds = restricted.unlock08.cards
    restricted.unlockedRelicIds = restricted.unlock08.relics
    entered(restricted, q)
    expect(restricted.room?.eventId).not.toBe('E83')
    fights++
  }
  expect(fights).toBeGreaterThan(0)
})
