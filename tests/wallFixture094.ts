import { blankProfile, start094, advanceRun } from '../src/run'
import { is094 } from '../src/run/types'
import { addCard } from '../src/run/term'
import { formation094 } from '../src/run/encounters094'
export const profile = blankProfile('wall094')
// Pin a legitimate pre-10F mystery node with the shoe route adjacent. The event,
// both battle choices and subsequent contacts use the shipping components.
export function fixture() {
  for (let seed = 1; seed < 100; seed++) {
    const s = start094(seed, 'wall094', profile)
    const n = s.graph[8].find((x) => x.kind === 'unknown')!
    const ordinary = s.graph[9].find((x) => x.kind === 'battle' && n.next.includes(x.id))!
    s.floor = s.period = s.local = 10
    s.currentNode = ordinary.id
    if (formation094(s, 'battle') !== 'SHOE94') continue
    s.floor = s.period = s.local = 9
    s.currentNode = n.id
    s.visitId = s.runId + '-' + n.id
    s.path = [n.id]
    s.resolvedPath = []
    for (let i = 7; i >= 0; i--) {
      const prev = s.graph[i].find((x) => x.next.includes(s.path[0]))!
      s.path.unshift(prev.id)
      s.resolvedPath.unshift(prev.kind)
    }
    s.currentTeacher = s.graph[0].find((x) => x.id === s.path[0])!.subject!
    s.enrolled = [s.currentTeacher]
    const pin = advanceRun(start094(seed, 'wall094', profile), {
      kind: 'CHOOSE_SUBJECT',
      subject: s.currentTeacher,
    })
    if (!pin.ok || !is094(pin.state) || !pin.state.starterChoices?.length) throw Error('교과 선택 실패')
    addCard(s, pin.state.starterChoices[0], 'starter')
    s.phase = 'SCHOOL'
    s.resolvedUnknown = 'event'
    s.room = {
      kind: 'event',
      step: 'choose',
      eventId: 'E103',
      visitId: s.visitId,
      stock: [],
      sold: [],
      offers: {},
      targets: [],
      services: [],
      receipts: [],
    }
    return s
  }
  throw Error('실내화 편성 누락')
}
