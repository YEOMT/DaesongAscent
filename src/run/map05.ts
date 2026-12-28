import { is08 } from './types'
import type { MapKind, Node05, PageRun } from './types'
// Data-only 20-floor reference. Do not consume combat, event, or loot RNG.
export const roomName: Record<string, MapKind> = {
  I: 'intro',
  B: 'battle',
  E: 'elite',
  Q: 'unknown',
  H: 'help',
  S: 'shop',
  L: 'lunch',
  M: 'infirmary',
  D: 'study',
  X: 'exam',
}
export function makePage(seed: number, stage: number): Node05[][] {
  if (!Number.isSafeInteger(seed) || !Number.isInteger(stage) || stage < 1 || stage > 5)
    throw new RangeError('seed or stage')
  let state = 0x811c9dc5
  for (const c of (stage === 5 ? 'page07/' : stage === 4 ? 'page06/' : 'page05/') + seed + '/' + stage)
    state = Math.imul(state ^ c.charCodeAt(0), 16777619)
  function roll(max: number) {
    state = (state + 0x9e3779b9) >>> 0
    let x = Math.imul(state ^ (state >>> 16), 0x21f0aaad)
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
    return Math.floor((((x ^ (x >>> 15)) >>> 0) / 4294967296) * max)
  }
  function band(a: string, b: string) {
    return roll(2) ? [a, b] : [b, a]
  }
  const codes =
    stage === 5
      ? [
          'I',
          'BQH',
          'SL',
          'B',
          'HQ',
          'BE',
          'MS',
          'BQ',
          'BH',
          'LS',
          'HQ',
          'B',
          'BE',
          'MH',
          'BQ',
          'LS',
          'D',
          'X',
          'X',
          'X',
        ]
      : [
          'I',
          'BQH',
          'SH',
          'B',
          'LQ',
          ...band('BE', 'BH'),
          'MQ',
          'B',
          'SQ',
          'BH',
          'LQ',
          ...band('BE', 'QS'),
          'BQ',
          'MH',
          'B',
          'LS',
          'D',
          'X',
        ]
  // Row widths allow every predecessor of an elite to reach a normal room.
  const widths =
    stage === 5
      ? [1, 3, 2, 2, 3, 4, 3, 2, 3, 4, 3, 3, 4, 3, 2, 3, 1, 1, 1, 1]
      : [1, 3, 4, 4, 2, 3, 4, 3, 3, 2, 3, 2, 3, 4, 3, 2, 2, 3, 1, 1]
  // Insert a different split/merge at one or both of the two elite bands.
  // The elite row must expand by one, never converge onto a forced elite.
  if (stage === 5) {
    if (roll(2)) {
      widths[2] = 3
      widths[3] = 3
    }
    if (roll(2)) widths[6] = 4
    if (roll(2)) {
      widths[9] = 4
      widths[10] = 2
      widths[11] = 2
      widths[12] = 3
    }
    if (roll(2)) widths[13] = 4
  } else
    for (const j of [5, 12]) {
      if (codes[j] === 'BE' && roll(2) === 1) {
        widths[j - 1] = 3
        widths[j] = 4
        widths[j + 1] = 3
      }
    }
  const turn = 1 + roll(2)
  const graph: Node05[][] = codes.map((row, i) => {
    const n = widths[i],
      start = roll(row.length),
      spread = n > 1 ? (n === 2 ? 35 + roll(17) : n === 3 ? 57 + roll(15) : 79 + roll(7)) : 0
    const left = (100 - spread) / 2 + (n === 1 ? 0 : roll(7) - 3)
    return Array.from({ length: n }, (_, j) => {
      const floor = 20 * (stage - 1) + i + 1
      return {
        id: 's' + stage + 'f' + floor + 'c' + j,
        floor,
        kind: roomName[row[(start + j) % row.length]],
        x: Math.round(10 * (left + (n > 1 ? (j * spread) / (n - 1) : 0))) / 10,
        next: [],
      }
    })
  })
  for (let i = 0; i < 19; i++) {
    const lower = graph[i],
      upper = graph[i + 1],
      n = lower.length,
      m = upper.length
    lower.forEach((node, j) => {
      let to: number[]
      if (m === 1) to = [0]
      else if (n === 1) to = upper.map((_, k) => k)
      else if (m === n + 1) to = [j, j + 1]
      else if (m === n) to = [j]
      else if (m === n - 1) to = j === 0 ? [0] : j === n - 1 ? [m - 1] : [j - 1, j]
      else if (n === 4 && m === 2) to = j === 0 ? [0] : j === 3 ? [1] : j === turn ? [0, 1] : [j - 1]
      else throw Error('unhandled shape')
      node.next = to.map((k) => upper[k].id)
    })
  }
  return graph
}
// Called at entry. resolvedPath contains completed room kinds (including resolved ? rooms).
// The boss is excluded from the pre-boss budget, but included in the consecutive check.
const combat = (kind: string | undefined) => !!kind && ['intro', 'battle', 'elite', 'exam'].includes(kind)
export function allowQuestionFight(
  graph: Node05[][],
  nodeId: string,
  resolvedPath: readonly string[],
  alreadyRolledFight: boolean,
) {
  const nodes = new Map(graph.flat().map((x) => [x.id, x]))
  const n = nodes.get(nodeId)
  if (!n || n.kind !== 'unknown' || alreadyRolledFight || combat(resolvedPath.at(-1))) return false
  if (
    n.next.some((id) => {
      const next = nodes.get(id)!
      return combat(next.kind) && next.next.some((id) => combat(nodes.get(id)!.kind))
    })
  )
    return false
  const cache = new Map<string, number>()
  function remaining(id: string): number {
    if (cache.has(id)) return cache.get(id)!
    const node = nodes.get(id)!
    const count = Number(combat(node.kind) && node.kind !== 'exam') + Math.max(0, ...node.next.map(remaining))
    cache.set(id, count)
    return count
  }
  return resolvedPath.filter(combat).length + 1 + remaining(n.id) <= 10
}

export function roll05(
  s: Pick<PageRun, 'seed' | 'stage' | 'currentNode'>,
  stream: string,
  index: number,
  max: number,
) {
  if (!Number.isSafeInteger(max) || max <= 0) throw Error('추첨할 후보가 없습니다.')
  let x = 0x811c9dc5
  for (const c of [s.seed, s.stage, s.currentNode, stream, index].join('/'))
    x = Math.imul(x ^ c.charCodeAt(0), 16777619)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return Math.floor((((x ^ (x >>> 15)) >>> 0) / 4294967296) * max)
}
export function sample05<T>(s: PageRun, stream: string, values: readonly T[], count: number) {
  const pool = [...new Set(values)],
    result: T[] = []
  while (pool.length && result.length < count)
    result.push(...pool.splice(roll05(s, stream, result.length, pool.length), 1))
  return result
}
export function nextNodes05(s: PageRun): Node05[] {
  if (is08(s) && s.phase === 'ENROLL' && s.stage === 1 && !s.path.length && !s.currentNode)
    return s.graph[0].filter((n) => n.subject && s.candidates.includes(n.subject))
  if (
    !s.roomComplete ||
    s.phase !== 'MAP' ||
    s.local >= 20 ||
    s.path.at(-1) !== s.currentNode ||
    s.path.length !== s.floor
  )
    return []
  const n = s.graph[s.local - 1]?.find((n) => n.id === s.currentNode && n.floor === s.floor)
  return n
    ? s.graph[s.local].filter(
        (x) => n.next.includes(x.id) && x.floor === s.floor + 1 && !s.path.includes(x.id),
      )
    : []
}
export function publicMap05(s: PageRun) {
  const next = nextNodes05(s).map((n) => n.id)
  const access = (id: string) =>
    id === s.currentNode
      ? ('current' as const)
      : next.includes(id)
        ? ('next' as const)
        : s.path.includes(id)
          ? ('past' as const)
          : ('later' as const)
  return s.graph.map((row) =>
    row.map(({ id, floor, x, kind, next, subject }) => ({
      id,
      floor,
      x,
      kind,
      next: [...next],
      access: access(id),
      ...(subject ? { subject } : {}),
    })),
  )
}
export function reachable05(s: PageRun, kind: MapKind) {
  let open = [s.currentNode]
  for (const row of s.graph.slice(s.local - 1)) {
    const nodes = row.filter((n) => open.includes(n.id))
    if (nodes.some((n) => n.kind === kind && n.id !== s.currentNode)) return true
    open = nodes.flatMap((n) => n.next)
  }
  return false
}
export function guaranteedBattle(s: PageRun) {
  let avoid = [s.currentNode]
  // E36 promises an ordinary or elite opening. The three final exams do
  // not satisfy that promise, even though two are before the last row.
  for (const row of s.graph.slice(s.local - 1)) {
    if (row.some((n) => n.kind === 'exam')) break
    avoid = row.filter((n) => avoid.includes(n.id) && !combat(n.kind)).flatMap((n) => n.next)
    if (!avoid.length) return true
  }
  return false
}
