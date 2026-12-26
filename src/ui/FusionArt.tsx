import type { ReactNode } from 'react'
import { TrackShoe } from './SchoolArt'

const gold = '#ffbe33',
  sky = '#58d3ff',
  coral = '#ff7159',
  mint = '#6dd895',
  steel = '#a6c9db',
  paper = '#fff8db',
  ink = '#172745'
const star = <path d="M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z" fill="#fff47c" strokeWidth="1.8" />
const cards: Record<string, ReactNode> = {
  TE_EN: (
    <g transform="rotate(-6 60 31)">
      <path d="M20 57h82l-7 5H24Z" fill={steel} />
      <path d="M32 33 63 9 91 32v25H32Z" fill={paper} />
      <path d="M63 11 34 33h56v7H35l-2-6Z" fill="#cedcdb" stroke="none" />
      <path d="M39 42h18m-18 6h17m-17 6h14m14-13h18m-18 6h18" stroke="#70abde" strokeWidth="1.6" />
      <path d="M62 31v26" stroke={coral} strokeWidth="1.6" />
      <path d="M69 57V39h14v18M42 37h12v11H42Z" fill={sky} />
      <path d="M49 37v11M42 42h12m20 6v1" strokeWidth="1.6" />
      <path d="M71 18V6h14v24M63 5l39 25-5 8-35-22-36 22-6-8Z" fill={coral} />
      <path d="M63 5 25 30l5 8 33-22Z" fill={gold} />
      <path d="m32 26 3 5m3-8 2 3m4-7 3 5m3-8 2 3m3-7 3 4" strokeWidth="1.9" />
      <g transform="translate(97 14)">{star}</g>
    </g>
  ),
  SC_PE: (
    <g transform="rotate(10 61 34)">
      <path d="M46 8h31v7h-6v11l20 26q5 8-8 8H36q-12-1-5-10l20-24V15h-5Z" fill="#c3efff" />
      <path d="M43 36q7-6 16 0t18-1l13 18q4 7-9 7H37q-9 0-7-7Z" fill={mint} strokeWidth="2" />
      <path d="M56 20v9l-14 20" stroke="white" strokeWidth="5" />
      <path d="m72 18-20 7 24 8-36 8 43 7" stroke={ink} strokeWidth="7" />
      <path d="m72 18-20 7 24 8-36 8 43 7" stroke={gold} strokeWidth="3.6" />
      <path d="M55 25Q37 2 31 16T55 25Q41 38 34 29T55 25L33 9" fill={coral} />
      <circle cx="54" cy="24" r="4" fill={gold} />
      <circle cx="82" cy="21" r="4.5" fill={sky} />
      <circle cx="91" cy="11" r="3" fill={mint} />
    </g>
  ),
  TE_SC: (
    <>
      <path d="M84 16q12-2 5-9m3 13q14-6 7-14" stroke="#edffff" strokeWidth="4" />
      <rect x="17" y="27" width="85" height="10" rx="4" fill={ink} />
      <path d="M29 28h60l-4 23q-1 9-24 9-27 0-29-9Z" fill={sky} />
      <path d="M38 36v12q0 3 5 4" stroke="white" strokeWidth="4" />
      <path d="M26 27q4-10 33-11t34 11v4H26Z" fill={steel} />
      <path d="M78 17v-6h6v8Z" fill={coral} />
      <circle cx="59" cy="15" r="11" fill={paper} />
      <path d="m59 18 5-8" stroke={coral} strokeWidth="3.5" />
      <circle cx="59" cy="18" r="2" fill={ink} />
      <path d="M54 48 78 34q0-10 10-9l-5 7 5 3 7-6q2 11-11 12L59 56q-8 0-5-8Z" fill={gold} />
      <circle cx="59" cy="51" r="2" fill={paper} strokeWidth="1.5" />
    </>
  ),
  EN_SC: (
    <>
      <path d="M21 14q17-7 37 2 13-11 34-10l6 45q-23-1-37 10-17-8-36-3Z" fill={paper} />
      <path
        d="m58 16 3 45m7-39 19-5m-18 14 19-5m-17 14 17-5m-58-14 20 1m-18 8 18 1m-17 8 17 1"
        stroke="#659fdb"
        strokeWidth="1.8"
      />
      <path d="m31 47 5-17 7 17m-10-5 7-1" stroke={ink} />
      <path d="M61 7v13q-27 15 2 26v12M61 20q30 10 2 26" strokeWidth="11" />
      <path d="M61 7v13q-27 15 2 26v12M61 20q30 10 2 26" strokeWidth="6" stroke="#c5f5ff" />
      <path d="M63 56V45q18-8 12-15m-12 15q-15-5-13-13" strokeWidth="4.5" stroke={coral} />
      <path d="M55 6h12m-10 52h12" />
      <g transform="translate(92 16)">{star}</g>
    </>
  ),
  TE_PE: (
    <g transform="rotate(-7 60 35)">
      <path d="M25 47h61l14 9-4 5H32L20 52Z" fill={steel} />
      <path d="M35 18q29 8 3 13t1 10q22 3-2 10M74 18q29 8 3 13t1 10q22 3-2 10" strokeWidth="7" />
      <path
        d="M35 18q29 8 3 13t1 10q22 3-2 10M74 18q29 8 3 13t1 10q22 3-2 10"
        stroke={gold}
        strokeWidth="3.5"
      />
      <path d="M18 12h69l13 9v8H32l-14-9Z" fill={mint} />
      <path d="M18 12 31 22h68M32 22v7M41 12l11 10m11-10 11 10" strokeWidth="2" />
      <path d="M20 30 13 42m9-5-2 6m74-11 6 8" stroke={paper} strokeWidth="4" />
      <g transform="translate(94 8)">{star}</g>
    </g>
  ),
  EN_PE: (
    <>
      <g opacity=".85" stroke={paper} strokeWidth="3.5">
        <path d="m25 35 8-7 6-13-8-5-11 12ZM15 42l8-5-2 12-8-5ZM84 20l11-7 9 13-6 11-12-5ZM103 40l-6 4 6 8 5-5Z" />
        <path d="m32 20-5-1m2 7-4-1m65-2 6-3m-3 9 7-4" strokeWidth="2" />
      </g>
      <g transform="translate(24 9) rotate(11 34 31)">
        <TrackShoe />
      </g>
      <path d="M72 20 84 8l-1 7 5 2-15 8" fill={gold} />
    </>
  ),
  MED: (
    <g transform="rotate(19 60 35)">
      <rect x="38" y="10" width="42" height="49" rx="6" fill={paper} />
      <path d="M40 17h37m-37 35h37" stroke={coral} />
      <path d="M59 21v25m-12-12h24" stroke={mint} strokeWidth="8" />
      <rect x="72" y="35" width="15" height="27" rx="7" fill="white" />
      <path d="M72 48v-6q6-14 15 0v6Z" fill={coral} />
    </g>
  ),
  CRAMP: (
    <>
      <path d="m44 7 23 2-5 26 18 5v12H44L37 39Z" fill={paper} />
      <g transform="translate(14 20) scale(.93 .77)">
        <TrackShoe />
      </g>
      <path d="M67 9h17L72 22l9 1-23 18 8-15-9-1Z" fill={gold} />
    </>
  ),
  BLANK: (
    <g transform="rotate(-7 60 33)">
      <path d="M36 10h46v50H36Z" fill={steel} />
      <path d="M41 6h33l13 13v36H41Z" fill="#fffcf2" />
      <path d="M74 6v13h13" fill={paper} />
      <path d="M48 14v29" stroke="#dce6f6" strokeWidth="3" />
    </g>
  ),
  BURNT: (
    <g transform="rotate(8 58 31)">
      <path d="M35 7h48v28l-6 7 3 5-13 5-7 8H35Z" fill={paper} />
      <path d="M43 17h32m-31 8h26m-25 8h26m-26 8h12" stroke="#6686ae" />
      <path d="M63 56q-12-6 1-20l2 8q11-7 7-23 12 6 11 18l6-6q9 26-18 26Z" fill={coral} />
      <path d="M70 56 78 41q9 16-8 15Z" fill={gold} strokeWidth="1.7" />
    </g>
  ),
}

export function FusionArt({ id }: { id: string }) {
  if (import.meta.env.DEV && !cards[id]) throw new Error('카드 그림 누락 ' + id)
  return <g data-special={id}>{cards[id]}</g>
}
