import { Pollock, Cleat, TornBook, Broom, Comic } from './Campus'
import { Sign, Hornet, Senior, Taxi, Hustler } from './Street'
import { Student } from './Student'
import { Teacher } from './Teacher'
import { Textbook, Scooter, Speaker } from './Monsters'

const drawings = {
  student: Student,
  textbook: Textbook,
  scooter: Scooter,
  speaker: Speaker,
  teacher: Teacher,
  pollock: Pollock,
  cleat: Cleat,
  tornBook: TornBook,
  broom: Broom,
  comic: Comic,
  sign: Sign,
  hornet: Hornet,
  senior: Senior,
  taxi: Taxi,
  hustler: Hustler,
}
export type ActorKind = keyof typeof drawings

export function Actor({ id, kind }: { id: string; kind: ActorKind }) {
  const Drawing = drawings[kind]
  return (
    <svg
      data-actor={id}
      data-kind={kind}
      aria-hidden="true"
      viewBox="0 0 256 256"
      width="100%"
      height="100%"
      style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
    >
      <ellipse cx="122" cy="227" rx="94" ry="10" fill="#162d47" opacity=".19" />
      <ellipse cx="122" cy="227" rx="59" ry="7" fill="#162d47" opacity=".18" />
      <circle data-anchor="top" cx="122" cy="10" r="0" />
      <circle data-anchor="foot" cx="122" cy="227" r="0" />
      <g
        data-body=""
        stroke="#161e38"
        strokeWidth="4.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="#161e38"
      >
        <Drawing />
      </g>
    </svg>
  )
}
