import { inspectAudio } from './audio'
const { errors, log, count } = await inspectAudio()
console.log(log.join('\n'), '\n연결', count, '/ 5')
if (errors.length || (process.argv.includes('--require-bgm') && count !== 5)) process.exitCode = 1
