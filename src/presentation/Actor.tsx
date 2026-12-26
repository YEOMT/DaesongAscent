import { plan, type CombatState } from '../core'
import { Science, Technology, PE, Stand } from './Exams'
import { Pollock, Cleat, TornBook, Broom, Comic } from './Campus'
import { Sign, Hornet, Senior, Taxi, Hustler } from './Street'
import { Candy, Piece, Chalk, Paper } from './Classmates'
import { Student } from './Student'
import { Teacher } from './Teacher'
import { Textbook, Scooter, Speaker } from './Monsters'

const drawings = {
  candy: Candy,
  piece: Piece,
  chalk: Chalk,
  paper: Paper,
  student: Student,
  textbook: Textbook,
  scooter: Scooter,
  speaker: Speaker,
  teacher: Teacher,
  science: Science,
  technology: Technology,
  pe: PE,
  stand: Stand,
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

export function Actor({ id, kind, state }: { id: string; kind: ActorKind; state?: CombatState }) {
  const enemy = state?.enemies.find((e) => e.instanceId === id)
  const action = state && enemy?.intent && enemy.hp ? plan(state, enemy) : undefined
  const ready =
    !!action &&
    !action.cancelled &&
    (action.hits.some((n) => n >= 20) ||
      action.move === 'spike' ||
      action.move === 'rush' ||
      action.move === 'echo')
  const weak = enemy?.intent === 'weakRush' || (enemy?.intent === 'charge' && action?.next === 10)
  const Drawing = drawings[kind]
  return (
    <svg
      data-actor={id}
      data-kind={kind}
      data-ready={ready || undefined}
      data-move={enemy?.intent ?? undefined}
      aria-hidden="true"
      viewBox="0 0 256 256"
      width="100%"
      height="100%"
      style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
    >
      <ellipse cx="122" cy="227" rx={kind === 'piece' ? 55 : 94} ry="10" fill="#162d47" opacity=".19" />
      <ellipse cx="122" cy="227" rx={kind === 'piece' ? 34 : 59} ry="7" fill="#162d47" opacity=".18" />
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
        <Drawing
          mint={id === 'e3'}
          level={enemy?.beaker}
          health={enemy?.hp}
          ready={ready}
          weak={weak}
          charge={enemy?.intent === 'charge'}
          fallen={enemy?.intent === 'fall'}
          linked={enemy?.intent === 'echo' && ready}
        />
      </g>
    </svg>
  )
}
