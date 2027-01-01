import type { Node05, Run08, Subject07 } from './types'
import { roomName, roll05 } from './map05'

// Enrollment never consumes a map, battle or reward draw. Returning to the
// first three pins or changing a dual selection cannot shuffle them.
export function candidates08(
  seed: number,
  stage: number,
  unlocked: readonly Subject07[],
  enrolled: readonly Subject07[] = [],
) {
  const pool = [...new Set(unlocked)].filter((k) => !enrolled.includes(k))
  const pick: Subject07[] = []
  if (stage === 5) return pick
  if (stage < 1 || stage > 4 || !Number.isInteger(stage) || pool.length < (stage === 4 ? 2 : 3))
    throw Error('수강할 수 있는 교과가 부족합니다.')
  while (pool.length && pick.length < 3)
    pick.push(
      pool.splice(
        roll05(
          { seed, stage: stage as Run08['stage'], currentNode: 'course08' },
          'teacher',
          pick.length,
          pool.length,
        ),
        1,
      )[0],
    )
  return pick
}

export function makePage08(
  seed: number,
  stage: number,
  candidates?: readonly Subject07[],
  final094 = false,
): Node05[][] {
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    !Number.isInteger(stage) ||
    stage < 1 ||
    stage > 5
  )
    throw Error('지도 번호가 잘못됐습니다.')
  const draw = (key: string, i: number, max: number) =>
    roll05({ seed, stage: stage as Run08['stage'], currentNode: 'map08' }, key, i, max)
  const pin =
    stage === 1
      ? (candidates ??
        candidates08(seed, 1, final094 ? ['KO', 'EN', 'MA', 'SO', 'SC'] : ['KO', 'EN', 'MA', 'SC', 'PE']))
      : undefined
  if (pin && (pin.length !== 3 || new Set(pin).size !== 3))
    throw Error('첫 지도에는 교과 세 개가 필요합니다.')
  const rows = [
    pin ? 'III' : 'I',
    'BQS',
    final094 && stage === 1 ? 'QS' : 'QSM',
    'BBB',
    'QL',
    'BEB',
    'BQ',
    'MSM',
    'BQ',
    'BEB',
    final094 && stage === 1 ? 'QHS' : 'QHSM',
    ...(stage === 5
      ? ['SQ', 'BEB', 'MS', 'BQB', 'ML', 'D', 'X', 'X', 'X']
      : ['SL', 'BQB', 'MQ', 'BEB', 'SQ', 'BQB', 'ML', 'D', 'X']),
  ]
  const turn = 1 + draw('merge', 0, 2)
  const graph: Node05[][] = rows.map((row, i) => {
    const spread = [0, 0, 43, 66, 84][row.length]
    const offset = row.length === 1 ? 0 : draw('offset', i, 5) - 2
    const flipped = draw('flip', i, 2)
    return [...row].map((_, j) => {
      const floor = (stage - 1) * 20 + i + 1
      return {
        id: 's' + stage + 'f' + floor + 'c' + j,
        floor,
        kind: roomName[row[flipped ? row.length - 1 - j : j]],
        next: [],
        x: Math.round(50 + offset - spread / 2 + (spread * j) / Math.max(1, row.length - 1)),
        ...(pin && i === 0 ? { subject: pin[j] } : {}),
      }
    })
  })
  for (const [i, row] of graph.slice(0, -1).entries()) {
    const next = graph[i + 1],
      n = row.length,
      m = next.length
    for (const [j, node] of row.entries()) {
      let ids: number[]
      if (i === 0 && pin) ids = [[0, 1], [1], [1, 2]][j]
      else if (m === 1) ids = [0]
      else if (n === 1) ids = next.map((_, k) => k)
      else if (m === n + 1) ids = [j, j + 1]
      else if (m === n) ids = [j]
      else if (m === n - 1) ids = j === 0 ? [0] : j === n - 1 ? [m - 1] : [j - 1, j]
      else if (n === 4 && m === 2) ids = j === 0 ? [0] : j === 3 ? [1] : j === turn ? [0, 1] : [j - 1]
      else throw Error('지도 갈래가 이어지지 않습니다.')
      node.next = ids.map((k) => next[k].id)
    }
  }
  return graph
}

// An optional mystery fight, a choice of elite, and an exam cannot discharge
// a promise made for the next ordinary fight. Search the paths that avoid one.
export function guaranteedNormal08(s: Run08) {
  let open = s.graph[s.local - 1].find((n) => n.id === s.currentNode)?.next ?? []
  if (!open.length) return false
  for (const row of s.graph.slice(s.local)) {
    const bypass = row.filter((n) => open.includes(n.id) && n.kind !== 'battle')
    if (!bypass.length) return true
    if (bypass.some((n) => n.kind === 'exam' || !n.next.length)) return false
    open = bypass.flatMap((n) => n.next)
  }
  return false
}
