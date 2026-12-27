import { exportRun, is071, type Run071 } from '../src/run'
import { settlement } from '../src/run/profile'
import { profile07, route07 } from './route07'
import type { Save } from './device-checkpoint'

// Choose reachable nodes by ID. No edits to the graph, wallet, rolls, HP or deck.
export function milkRoute(visit: (s: Run071) => void, hand = false) {
  return route07(
    42,
    (s) => {
      if (!is071(s)) throw Error('새 판이 아닙니다.')
      visit(s)
    },
    'intern',
    {
      runId: 'story30',
      score: (s, n) =>
        ['s1f2c2', 's3f45c1', 's5f95c0'].includes(n.id)
          ? 200
          : n.kind === 'unknown' && s.stage === 5
            ? -70
            : n.kind === 'elite' && s.stage === 4
              ? -120
              : 0,
      action: (s) => {
        const id = s.room?.eventId
        if (s.room?.step === 'choose' && (id === 'E81' || id === 'E82' || id === 'E83'))
          return {
            kind: 'SCHOOL',
            visitId: s.visitId,
            action: id === 'E82' || (hand && id === 'E83') ? 'A' : 'B',
          }
      },
    },
  )
}

export function drawer(): Save {
  let previous: Run071 | undefined
  let profile = profile07()
  const found = new Error('도착')
  try {
    milkRoute((s) => {
      if (previous) profile = settlement(profile, previous, s).profile
      previous = s
      if (s.room?.eventId === 'E81') throw found
    })
  } catch (e) {
    if (e !== found) throw e
  }
  if (!previous || previous.room?.eventId !== 'E81') throw Error('우유가 없습니다.')
  const { rev, runId, milestones } = previous
  return { profile, active: { rev, runId, raw: exportRun(previous) }, milestones, id: 'E81' }
}
