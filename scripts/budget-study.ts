import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { run } from './ascent/run'
import { subjects, drafts, replayRun, exportRun } from '../src/run'

// Keep all policies, encounters, offers and balance constants identical.
// Only expand the number of distinct visible commands explored in one turn.
const folder = resolve(process.argv[2] ?? 'docs/verification/v0.2-b/simulation')
const rows = []
let processedWin = false
for (const subject of subjects)
  for (const path of [0, 1]) {
    const starter = drafts[subject].paths[path][0]
    for (const route of ['NOISE', 'BROADCAST'] as const) {
      const samples = []
      for (const budget of [32, 160]) {
        let wins = 0,
          hp = 0,
          signature = 0,
          entries = 0,
          cycles = 0,
          solved = 0,
          upgrade = 0
        for (let seed = 0; seed < 20; seed++) {
          const { state, m, timedOut } = run(
            seed,
            { subject, path, route, group: 'G4', strategy: 'sequence' },
            undefined,
            budget,
          )
          if (timedOut) throw Error('탐색 시간 초과')
          if (state.result?.won) wins++
          if (m.signature) signature++
          if (m.entry) entries++
          cycles += m.counts.cycles ?? 0
          solved += m.counts.solved ?? 0
          upgrade += m.effects['exam.consumed'] ?? 0
          hp += state.hp
          if (!processedWin && starter === 'TE02' && budget === 160 && m.signature && state.result?.won) {
            const raw = exportRun(state)
            replayRun(raw)
            writeFileSync(resolve(folder, 'processing.json'), raw + '\n')
            processedWin = true
          }
        }
        samples.push({
          budget,
          wins,
          meanHp: hp / 20,
          signature,
          entries,
          cycles,
          solved,
          processedUses: upgrade,
        })
      }
      rows.push({ subject, path, starter, route, samples })
    }
    console.error(starter)
  }
const info = { seeds: 20, attempts: 640, processedWin, rows }
writeFileSync(resolve(folder, 'budget.json'), JSON.stringify(info, null, 2) + '\n')
console.log(JSON.stringify({ attempts: info.attempts, processedWin }))
