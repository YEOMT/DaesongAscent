import { isCourseRuleset, type CombatState } from '../core'
import type { RunState } from '../run'
import { Scenery } from './mintCassette/Scenery'
import { locationFor } from './mintCassette/location'
import { useReduced } from './mintCassette/Hero'

export function Classroom({ state, run }: { state?: CombatState; run?: RunState }) {
  const { zone, place, path, curtain } = locationFor(state, run)
  const exam =
    state && isCourseRuleset(state.ruleset) && state.config.encounter === 'EXAM' && state.student.hp > 0
      ? state.enemies[0]
      : undefined
  const warning = zone !== 3 && !!exam?.hp && (state?.turn === 6 || state?.turn === 9)
  const landing =
    exam?.id === 'pe' && exam.hp > 0 && (exam.intent === 'spike' || exam.intent === 'land')
      ? (exam.landing ?? 18)
      : 0
  return (
    <>
      <Scenery zone={zone} place={place} path={path} curtain={curtain} reduced={useReduced()} />
      {(warning || !!landing) && (
        <svg
          className="exam-hint"
          aria-hidden="true"
          viewBox="0 0 144 108"
          stroke="#212e48"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
        >
          {warning && (
            <g data-bell={state?.turn} transform="translate(72 27)">
              <circle r="25" fill="#fffef9" strokeWidth="2" />
              <path d="M-16 -13l-3 6 M16 -13l3 6 M0 -16v6 M-3 13h6" />
              <path d="M-13 8Q-9 4 -9 -3A9 9 0 0 1 9 -3Q9 4 13 8Z" fill="#ffbd58" />
            </g>
          )}
          {!!landing && (
            <g data-landing={landing} transform={landing <= 6 ? 'translate(22 40) scale(.65)' : ''}>
              <path stroke="#fffef9" strokeWidth="8" d="M135 94Q56 21 10 94" />
              <path strokeDasharray="5 7" d="M135 94Q56 21 10 94" />
              <path fill="#ff896a" d="M9 76L5 99L28 92Z" />
            </g>
          )}
        </svg>
      )}
    </>
  )
}
