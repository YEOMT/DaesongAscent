import { exportRun, replayRun } from '../../src/run'
import { play, inc, sample, type Trial, type Counts } from './run'

export const countFor = (trial: Trial, seeds: number) =>
  trial.kind.startsWith('tech') ? Math.min(20, seeds) : seeds

export function batch(trial: Trial, seeds: number) {
  const n = countFor(trial, seeds)
  const sums = sample()
  const deaths: Counts = {},
    turns: Counts = {},
    hp: Counts = {},
    final: Counts = {}
  let proof = '',
    best = -1
  const outcome = { wins: 0, hp: 0, firstWin: -1, firstLoss: -1, unusedWin: -1 }
  for (let seed = 0; seed < n; seed++) {
    const { s, m } = play(trial, seed)
    const { period, result } = s
    if (!result || (!result.won && s.hp !== 0)) throw Error('종료 상태 불일치')
    if (result.won) {
      outcome.wins++
      if (outcome.firstWin < 0) outcome.firstWin = seed
      if (m.totals.legal && !m.totals.earlyUsed) {
        inc(m.totals, 'unusedWin')
        if (outcome.unusedWin < 0) outcome.unusedWin = seed
      }
      if (trial.kind === 'live') {
        const score =
          Number(!!m.totals.earlyUsed) +
          Number(
            s.rewards.every((r) => r.chosen && Object.keys(m.used).some((k) => k.endsWith('.' + r.chosen))),
          ) +
          Number(Object.keys(m.used).some((key) => key.endsWith('.' + trial.starter))) +
          Number(s.route === 'GRADING') +
          Number(
            !!m.resources['hit.counter'] ||
              !!m.resources['hit.reserve'] ||
              !!m.resources.chair ||
              !!m.resources['TE05.process'] ||
              !!m.resources['heat.spent'] ||
              !!m.resources['momentum.spent'],
          )
        if (score > best) {
          proof = exportRun(s)
          best = score
        }
      }
    } else {
      if (outcome.firstLoss < 0) outcome.firstLoss = seed
      inc(deaths, String(period))
    }
    outcome.hp += s.hp
    if (Object.values(m.turns).reduce((sum, t) => sum + t, 0) !== s.stats.turns) throw Error('전투 턴 누락')
    inc(hp, String(s.hp))
    for (const c of s.deck) inc(final, c.id)
    for (const [p, t] of Object.entries(m.turns)) inc(turns, p + '.' + t)
    for (const key of Object.keys(m) as (keyof typeof m)[]) {
      if (key === 'exam') sums.exam += m.exam
      else for (const [id, value] of Object.entries(m[key])) inc(sums[key], id, value)
    }
  }
  if (proof && !replayRun(proof).result?.won) throw Error('승리 재생 불일치')
  return { row: { trial, n, ...outcome, deaths, turns, hpDistribution: hp, final, sums }, proof }
}
export type Batch = ReturnType<typeof batch>
export type Row = Batch['row']
