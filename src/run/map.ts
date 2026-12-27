import { createRunBattle, type EncounterId, type CombatState } from '../core'
import { visitorGroups } from '../content/visitors'
import { periods, is04, type MapKind, type MapNode, type Period, type Run03 } from './types'

/** A draw is addressed, never consumed by viewing a room or by another stream. */
export function roll(s: Run03, stream: string, index: number, max: number, nodeId = s.currentNode): number {
  if (!Number.isSafeInteger(max) || max < 1 || max > 2 ** 32 || !Number.isSafeInteger(index) || index < 0)
    throw Error('잘못된 추첨 범위')
  let x = s.seed
  for (const ch of [stream, s.region, nodeId, index].join(':'))
    x = Math.imul(x ^ ch.charCodeAt(0), 0x01000193)
  const limit = 2 ** 32 - (2 ** 32 % max)
  for (;;) {
    x = (x + 0x9e3779b9) >>> 0
    let y = Math.imul(x ^ (x >>> 16), 0x7feb352d)
    y = Math.imul(y ^ (y >>> 15), 0x846ca68b)
    const n = (y ^ (y >>> 16)) >>> 0
    if (n < limit) return n % max
  }
}

export function nextNodes(s: Run03): MapNode[] {
  const nodes = s.graph.flat()
  const current = nodes.find((n) => n.id === s.currentNode)
  return current ? nodes.filter((n) => current.next.includes(n.id)) : []
}

export function reachable(s: Run03, kind: MapKind, from = s.currentNode): boolean {
  const seen = new Set([from])
  for (const n of s.graph.flat()) {
    if (!seen.has(n.id)) continue
    if (n.id !== from && n.kind === kind) return true
    for (const id of n.next) seen.add(id)
  }
  return false
}

function layout(region: 1 | 2, flags: number) {
  const early = flags & 1
  const cols: MapKind[][] = [
    ['intro'],
    ['battle', early ? 'unknown' : 'shop'],
    ['battle', 'elite'],
    ['help', flags & 2 ? 'unknown' : 'infirmary', 'battle'],
    ['lunch', early ? 'shop' : 'unknown'],
    ['study'],
    ['exam'],
  ]
  const graph = cols.map((column, i) =>
    column.map(
      (kind, j): MapNode => ({
        kind,
        id: 'r' + region + '_' + i + '_' + j,
        time: (periods[i] + (region - 1) * 20) as Period,
        next: [],
      }),
    ),
  )
  graph.forEach((col, i) =>
    col.forEach((node, row) => {
      const following = graph[i + 1]
      if (!following) return
      let indices = following.map((_, index) => index)
      if (i === 1 && row === 1 && flags & 4) indices = [0]
      if (i === 2) indices = row === 0 ? [0, 1] : [0, 2]
      if (i === 3 && row !== 0) indices = row === 1 ? [1] : [0]
      node.next = indices.map((index) => following[index].id)
    }),
  )
  return graph
}

function connected(graph: MapNode[][]) {
  let frontier = [graph[0]?.[0]?.id]
  return (
    graph.length === 7 &&
    graph.every((col, i) => {
      if (!col.length || col.some((node) => !frontier.includes(node.id))) return false
      frontier = col.flatMap((n) => n.next)
      return col.every((n) =>
        i === 6
          ? n.kind === 'exam' && !n.next.length
          : n.next.length > 0 && n.next.every((id) => graph[i + 1].some((other) => other.id === id)),
      )
    })
  )
}

const regular = ['M02', 'M05', 'M07'] as const
const mixed: EncounterId[] = ['RUSH', ...regular, 'NOISE']
export function buildGraph(s: Run03) {
  const flags = (Math.imul(s.seed ^ 0x53a8bc79, 0x9e3779b9) >>> 28) ^ (s.region === 2 ? 5 : 0)
  let g = layout(s.region, flags)
  if (!connected(g)) {
    s.diagnostic = '지도 연결 오류로 기본 경로를 사용합니다.'
    g = layout(s.region, 0)
  }
  function pick(node: MapNode, ids: readonly EncounterId[]) {
    const pool = ids.filter((id) => !s.seenEncounters.includes(id))
    const source = pool.length ? pool : ids
    return source[roll(s, 'encounter', 0, source.length, node.id)]
  }
  const intro = g[0][0],
    four = g[1][0],
    seven = g[2][0],
    elite = g[2][1]
  if (s.region === 1) {
    intro.encounter = 'BOOK'
    four.encounter = s.tutorial ? 'RUSH' : pick(four, ['RUSH', ...regular])
    seven.encounter = 'NOISE'
    elite.encounter = pick(elite, ['BROADCAST', 'GRADING'])
  } else {
    intro.encounter = pick(intro, regular)
    four.encounter = pick(four, visitorGroups.classroom)
    seven.encounter = pick(seven, visitorGroups.campus)
    elite.encounter = s.previousGraph?.[2][1].encounter === 'BROADCAST' ? 'GRADING' : 'BROADCAST'
  }
  g[6][0].encounter = 'EXAM'
  const pool = s.region === 1 ? mixed : [...mixed, ...visitorGroups.classroom, ...visitorGroups.campus]
  const used = new Set(g.flat().map((n) => n.encounter))
  for (const n of g.flat()) {
    if (n.kind !== 'unknown' && !(n.kind === 'battle' && !n.encounter)) continue
    const open = pool.filter((e) => !used.has(e))
    const id = pick(n, open.length ? open : pool)
    if (n.kind === 'unknown') n.questionBattle = id
    else n.encounter = id
    used.add(id)
  }
  return g
}

export function previewNode(s: Run03, n: MapNode): CombatState {
  const encounter = n.encounter ?? n.questionBattle
  if (
    !encounter ||
    !s.currentTeacher ||
    !s.graph
      .flat()
      .some((x) => x.id === n.id && x.time === n.time && (x.encounter ?? x.questionBattle) === encounter)
  )
    throw Error('지도에 없는 전투입니다.')
  const reserved =
    s.reservation === 'reward' ? n.kind !== 'exam' : s.reservation === 'lunch' ? n.kind === 'exam' : true
  const effects = { ...s.pendingEffects }
  delete effects.lunch
  return createRunBattle({
    encounter,
    subject: s.currentTeacher,
    enrolled: [...s.enrolled],
    seed: roll(s, 'combat', 0, 2 ** 32, n.id),
    hp: s.hp,
    deck: s.deck,
    period: n.time,
    ruleset: s.ruleset,
    link: s.activeLink,
    relics: s.relics,
    effects,
    ...(reserved && s.reservedUid ? { reservedUid: s.reservedUid } : {}),
    ...(reserved && is04(s) && s.companionUid ? { companionUid: s.companionUid } : {}),
  })
}
