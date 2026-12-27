import { chooseSequence } from '../scripts/ascent/decide'
import type { Command } from '../src/core'
import { advanceRun, createRun, isTermRun, nextNodes, rules03, type Run03, type RunAction } from '../src/run'

export function take03(s: Run03, action: RunAction): Run03 {
  const step = advanceRun(s, action)
  if (!step.ok) throw Error([s.phase, s.period, JSON.stringify(action), step.error].join(' '))
  if (!isTermRun(step.state) || step.state.ruleset !== s.ruleset) throw Error('규칙판 불일치')
  return step.state
}

// One ordinary route using only commands the player can submit. These helpers
// live outside the browser bundle. No hand, outcome or reward is injected.
export function walk03(s: Run03, until: (state: Run03) => boolean): Run03 {
  let queue: Command[] = []
  while (!until(s)) {
    if (s.rev >= 300) throw Error('시드 3 진행 한도 초과')
    const visitId = s.visitId
    let action: RunAction
    switch (s.phase) {
      case 'ENROLL':
        action = { kind: 'CHOOSE_SUBJECT', subject: s.region === 1 ? 'TE' : 'EN' }
        break
      case 'STARTER':
        action = { kind: 'COMMIT_COURSE', id: s.region === 1 ? 'TE02' : 'EN06', tutorial: false }
        break
      case 'MAP':
        action = { kind: 'ENTER', nodeId: nextNodes(s)[0].id }
        break
      case 'BATTLE':
        if (!queue.length) queue = [...chooseSequence(s.battle!).commands]
        action = { kind: 'COMBAT', command: queue.shift()! }
        break
      case 'REWARD':
        action = {
          kind: 'REWARD',
          offerId: s.offer!.id,
          card: s.period === 1 ? 'TE05' : s.period === 21 ? 'EN03' : null,
        }
        break
      case 'PROJECT':
        action = s.region === 1 ? { kind: 'UPGRADE', uid: 'r001', visitId } : { kind: 'CRAFT', visitId }
        break
      case 'SCHOOL':
        action = {
          kind: 'SCHOOL',
          visitId,
          action: s.room!.kind === 'lunch' && s.room!.step !== 'receipt' ? 'HEAL' : 'LEAVE',
        }
        break
      case 'MAINTENANCE':
        action = { kind: 'PASS', visitId }
        break
      default:
        throw Error('예상하지 않은 단계 ' + s.phase + ' ' + s.period)
    }
    s = take03(s, action)
    if (s.phase !== 'BATTLE') queue = []
  }
  return s
}

export const start03 = () => createRun(3, 'course', rules03)
export const toFirstMap = (seed: number): Run03 =>
  walk03(createRun(seed, 'course', rules03), (s) => s.phase === 'MAP' && s.period === 1)
export const toSecond = (): Run03 => walk03(start03(), (s) => s.region === 2 && s.phase === 'ENROLL')
export const toStudy = (): Run03 => walk03(toSecond(), (s) => s.period === 37 && s.phase === 'PROJECT')
