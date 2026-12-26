import { readFileSync } from 'node:fs'
import { replayJSON } from '../src/persistence'

try {
  const path = process.argv[2]
  if (!path) throw new Error('사용법  npm run replay -- <저장 파일.json>')
  const raw = readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
  const { state, stats, events } = replayJSON(raw, true)
  console.log(JSON.stringify({ state, stats, events }, null, 2))
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
