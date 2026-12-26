import { visitorGroups } from '../content/visitors'
import { periodSeed } from './rewards'

// A separate mix leaves both the reward stream and the draw order untouched.
// Any two of the four campus monsters must be distinct in a given run.
export function afterSchool(seed: number) {
  const { classroom, campus, street } = visitorGroups
  const roll = (p: 1 | 4 | 7) => periodSeed(seed ^ 0x53494445, p, 'combat')
  const first = roll(4) % campus.length
  const rest = campus.filter((_, i) => i !== first)
  const route = roll(7)
  return {
    one: classroom[roll(1) % classroom.length],
    four: campus[first],
    CAMPUS: rest[route % rest.length],
    STREET: street[Math.floor(route / rest.length) % street.length],
  }
}
