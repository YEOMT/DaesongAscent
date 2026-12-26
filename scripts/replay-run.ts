import { readFileSync } from 'node:fs'
import { replayRun } from '../src/run'

try {
  const file = process.argv[2]
  if (!file) throw new Error('사용법  npm run replay:run -- <등반 파일.json>')
  const state = replayRun(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  console.log(JSON.stringify(state, null, 2))
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
