import { newRelics } from './art/Relics'
import type { ReactNode } from 'react'

// School supplies in the same navy ink as the actors. Every silhouette also
// has an interior highlight and a cast edge to survive the small map view.
const ink = '#192942',
  gold = '#ffc33a',
  coral = '#ff6750',
  leaf = '#55d998',
  sky = '#61caff',
  paper = '#fff7d9',
  steel = '#a8cae1',
  lilac = '#ad95ff'

function Sticker({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 72 64"
      width="100%"
      height="100%"
      fill="none"
      stroke={ink}
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <ellipse cx="36" cy="56" rx="23" ry="4" fill={ink} stroke="none" opacity=".17" />
      {children}
    </svg>
  )
}

function Tray({ broken = false }: { broken?: boolean }) {
  return (
    <g transform="rotate(-9 36 31)">
      <rect x="7" y="10" width="59" height="45" rx="7" fill="#79a5bc" />
      <rect x="7" y="8" width="58" height="43" rx="7" fill="#e0f4ff" />
      <g fill={steel} strokeWidth="2">
        <rect x="12" y="13" width="13" height="11" rx="3" />
        <rect x="29" y="13" width="13" height="11" rx="3" />
        <rect x="46" y="13" width="13" height="11" rx="3" />
        <rect x="12" y="28" width="24" height="18" rx="4" />
        <rect x="40" y="28" width="19" height="18" rx="4" />
      </g>
      {broken ? (
        <>
          <path d="m38 8-9 10 8 7-11 9 7 6-11 11 6-12-7-5 9-10-6-7Z" fill={ink} />
          <path d="m48 30-7 7m-22 3-3 2" stroke="white" />
        </>
      ) : (
        <>
          <path d="M14 21q1-11 10 0Zm33 0 5-8 5 8" fill={coral} strokeWidth="1.6" />
          <path d="M30 20q3-10 10-2l-1 4h-8Z" fill={leaf} strokeWidth="1.6" />
          <path d="M13 42q-2-8 4-9 3-9 10-4 6 0 6 6 4 9-4 9H18Z" fill="white" strokeWidth="2" />
          <rect x="42" y="34" width="15" height="10" rx="2" fill={gold} stroke="none" />
          <path d="m19 36 1 1m5-4h1m1 6 1-1" strokeWidth="1.5" />
        </>
      )}
    </g>
  )
}

function Sign({ elite = false, first = false }: { elite?: boolean; first?: boolean }) {
  return (
    <g transform={elite ? 'rotate(-8 36 28)' : 'rotate(5 36 28)'}>
      <path d="m19 22 17-17 18 17" strokeWidth="4" />
      <circle cx="36" cy="6" r="3" fill={gold} />
      <rect x="6" y="20" width="60" height="34" rx="5" fill={elite ? coral : gold} />
      <rect
        x="6"
        y="17"
        width="60"
        height="33"
        rx="5"
        fill={elite ? '#9c3957' : first ? '#266aab' : '#307574'}
      />
      <path d="M11 23h8m33 0h8" stroke="white" strokeWidth="2" />
      {elite ? (
        <>
          <path d="m19 28 10 5 7-11 7 11 10-5-3 15H22Z" fill={gold} />
          <path d="M24 39h24" stroke="#ffe98a" strokeWidth="2" />
        </>
      ) : first ? (
        <>
          <path d="M21 24q8-3 15 3 8-6 15-3v17q-8-2-15 3-7-5-15-3Z" fill={paper} />
          <path d="M36 28v14" strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M25 41 41 25l6 6-16 16-9-1Z" fill={gold} />
          <path d="M41 25q6-8 10-1t-4 7Z" fill={coral} />
          <path d="m24 40 7 6" strokeWidth="2" />
        </>
      )}
    </g>
  )
}

export function TrackShoe() {
  return (
    <g transform="rotate(-12 36 30)">
      <path d="M10 20q4-7 10-2 9 8 14-4l14 14q17 6 17 14v7H8Z" fill={coral} />
      <path d="M10 34q18 4 26-5l9 5-24 9-12-1Z" fill="#ffcf52" strokeWidth="1.8" />
      <path d="M8 40q18 6 33 3t23-4q5 8-3 12H7Z" fill={paper} />
      <path d="m31 25 6-5m-1 9 5-5m0 8 5-5" stroke="white" strokeWidth="3.5" />
      <path d="m16 48-1 4m8-4-2 4m28-5-1 4m8-5-1 4" strokeWidth="2" />
    </g>
  )
}

const supplies: Record<string, ReactNode> = {
  intro: <Sign first />,
  battle: <Sign />,
  elite: <Sign elite />,
  lunch: <Tray />,
  unknown: (
    <g transform="rotate(10 36 32)">
      <rect x="14" y="6" width="44" height="49" rx="8" fill={lilac} />
      <path d="M21 12h11M49 48h3" stroke="#ede3ff" />
      <path d="M25 23q0-11 12-11 13 1 12 12 0 6-9 9v4h-8v-7q9-4 9-7 0-4-5-4-4 0-4 4Z" fill={paper} />
      <circle cx="36" cy="44" r="4.4" fill={paper} />
    </g>
  ),
  shop: (
    <>
      <path d="M11 23h50v32H11Z" fill={gold} />
      <path d="M17 32h16v23H17ZM40 33h15v13H40Z" fill={sky} />
      <path d="M6 22 15 8h42l9 14v4q-7 9-14 0-8 8-16 0-8 8-16 0-7 9-14 0Z" fill={paper} />
      <path d="M6 22 15 8h9l-4 18q-7 9-14 0ZM36 8h11l5 18q-8 8-16 0Z" fill={coral} />
      <path d="M29 44v1m15-6 2-2" strokeWidth="2.5" />
    </>
  ),
  infirmary: (
    <g transform="rotate(-7 36 30)">
      <path d="M24 22v-7q0-8 8-8h8q8 0 8 8v7" strokeWidth="7" />
      <rect x="7" y="17" width="58" height="38" rx="7" fill={coral} />
      <path d="M14 25h10m31 23h3" stroke="#ffe3ac" />
      <path d="M31 24h10v7h8v10h-8v8H31v-8h-8V31h8Z" fill="white" strokeWidth="2" />
    </g>
  ),
  help: (
    <g transform="rotate(-7 36 32)">
      <path d="M8 17q14-8 28 1 14-9 28-1v36q-14-6-28 3-14-9-28-3Z" fill={leaf} />
      <path d="M12 12q12-6 24 2 11-8 24-2v36q-13-4-24 3-11-7-24-3Z" fill={paper} />
      <path d="M36 16v34M18 23l11 1m-11 8 9 1m17-10 10-1m-10 9 9-1" strokeWidth="2" />
      <path d="M43 10q6-2 10-1v10l-5-2-5 4Z" fill={coral} strokeWidth="2" />
    </g>
  ),
  study: (
    <g transform="rotate(28 36 31)">
      <path d="M14 12h36v40H14Z" fill={paper} />
      <path d="M19 20h11m-11 9h17m-17 9h8" strokeWidth="2" />
      <path d="M40 9q7-7 14 0v35l-7 14-7-14Z" fill={gold} />
      <path d="M40 16h14M40 44h14m-10 9h6" strokeWidth="2.5" />
      <path d="M45 21v17" stroke="white" strokeWidth="2" />
    </g>
  ),
  exam: (
    <g transform="rotate(-11 36 32)">
      <rect x="15" y="6" width="42" height="51" rx="4" fill={paper} />
      <path d="M22 16h26M22 26h11M22 35h11M22 44h11" strokeWidth="2.6" />
      <path d="m39 26 3 3 8-8m-11 14 3 3 8-8m-11 14 3 3 8-8" stroke={coral} strokeWidth="4" />
    </g>
  ),
  R01: <Tray broken />,
  R02: (
    <>
      <path d="M26 16C4 30 5 49 22 52q15 9 30-1 18-10-5-34Z" fill={sky} />
      <path d="M29 25q-10 10-6 16m18-13q9 11 3 17" stroke="#ddffff" strokeWidth="4" />
      <path d="M24 8q10-4 24 0l-2 11q-10 5-21 0Z" fill={steel} />
      <path d="M29 10v5m7-6v6m7-5v5" strokeWidth="2" />
      <path d="m49 31-1 15m-7-8 14 1" stroke="white" strokeWidth="5" />
    </>
  ),
  R03: (
    <g transform="rotate(12 36 30)">
      <path
        d="M14 15Q8 2 23 5l10 13-5 8-7-12q-5-4-7 1ZM56 47q6 14-10 10L21 31l7-6 24 26q2 1 4-4Z"
        fill={coral}
      />
      <path d="M56 14Q62 0 47 5L18 42q-5 8 2 12 8 6 16-8l-6-5-7 8 25-35q3-4 8 0Z" fill={steel} />
      <path d="m26 20 18 21 8-5-16-17" fill={steel} />
      <circle cx="35" cy="29" r="5.3" fill={gold} />
    </g>
  ),
  R04: (
    <g transform="rotate(-6 36 32)">
      <path d="M25 20V8h22v12" strokeWidth="6" />
      <rect x="7" y="17" width="58" height="38" rx="4" fill={coral} />
      <path d="M7 32h58" strokeWidth="4" />
      <path d="M17 28h7v10h-7ZM48 28h7v10h-7Z" fill={gold} />
      <path d="M15 22h29m-29 22v5" stroke="#ffbe87" />
    </g>
  ),
  R05: (
    <>
      <TrackShoe />
      <path d="m19 31 6 2m-5 3 6 1m14 15-3 4 6-1" strokeWidth="2" />
    </>
  ),
  R06: (
    <g transform="rotate(13 36 30)">
      <ellipse cx="35" cy="52" rx="23" ry="7" fill={coral} />
      <path d="M26 35q7-9 1-15-8-11 3-15 15-5 16 8-8 14 0 22Z" fill={gold} />
      <rect x="13" y="33" width="45" height="15" rx="4" fill={steel} />
      <path d="M35 10q-5 3-3 6M19 38h19" stroke="white" />
    </g>
  ),
}

const events: Record<string, ReactNode> = {
  E01: (
    <g transform="rotate(20 36 31)">
      <path d="M21 34 10 43q-9 0-6 8 2 4 7 3 4 7 11 1 2-3-2-7l10-8" fill={paper} />
      <path d="M19 32q7-6 8-16Q30 4 49 7q17 1 17 18 1 13-13 16l-20 4q-18-1-14-13Z" fill={gold} />
      <path d="M26 22Q30 0 55 8q11 4 11 16-7-2-11 5-3 8-10 0-5-9-10 0t-9-7Z" fill={leaf} />
      <path d="m40 13 3 1m13 2 2 2m-8 5 1 1" strokeWidth="4" />
    </g>
  ),
  E06: (
    <g transform="rotate(-9 36 32)">
      <rect x="12" y="8" width="44" height="43" fill={paper} />
      <path d="M17 8v44m9-44v44m17-44v44" strokeWidth="2" />
      <path d="M7 30h22l6-8h30l-5 34H11Z" fill={gold} />
      <path d="M15 36h18m22 12h-9" stroke="#fffcca" />
    </g>
  ),
  E07: (
    <g transform="rotate(12 36 29)">
      <path d="M10 11h52v30H10q7-8 0-13 8-8 0-17Z" fill={leaf} />
      <path d="M49 16v4m0 6v4m0 5v3" strokeWidth="2" />
      <path d="m19 23-3 34 12-7 9 7 2-31" fill={coral} />
      <circle cx="29" cy="26" r="16" fill={gold} />
      <path d="m29 15 4 7 7 2-6 5 1 7-6-4-7 4 2-7-6-5 7-2Z" fill={paper} strokeWidth="2" />
    </g>
  ),
  E08: (
    <>
      <path d="M21 18Q26 2 43 6q7 2 8 14" strokeWidth="6" />
      <path d="M16 26q1-16 21-15 17 0 19 15l4 25q-18 9-47 2Z" fill={lilac} />
      <path d="M23 22q10-5 24-2" stroke="#ece7ff" />
      <rect x="20" y="30" width="32" height="19" rx="5" fill={gold} />
      <path d="M21 38h30m-24 0v5" strokeWidth="2.5" />
    </>
  ),
  E10: (
    <g transform="rotate(-9 36 33)">
      <path d="M25 9Q36 20 47 9l17 8-4 17-7-2v22H19V33l-7 2-5-17Z" fill={sky} />
      <path d="M21 11q15 23 30 0m-32 36h34" stroke="white" strokeWidth="4" />
      <path d="M23 30h10v5H23Z" fill={paper} strokeWidth="1.8" />
    </g>
  ),
  E11: (
    <>
      <path d="M26 11h21v6h-4v8l15 22q3 8-8 8H21q-10 0-7-8l15-22v-8h-3Z" fill="#d0f3ff" />
      <path d="M25 34q8-4 13 0t9-1l10 15q2 6-7 6H21q-8 0-6-6Z" fill={leaf} strokeWidth="2" />
      <circle cx="28" cy="43" r="3" fill="white" stroke="none" />
      <circle cx="41" cy="41" r="2.5" fill="white" stroke="none" />
      <circle cx="52" cy="8" r="5" fill={sky} />
      <circle cx="36" cy="25" r="3" fill={leaf} strokeWidth="1.8" />
    </>
  ),
  E12: (
    <>
      <path d="M21 22 17 7l35-2 2 17" fill={paper} />
      <rect x="6" y="18" width="60" height="29" rx="4" fill={steel} />
      <path d="M8 29h56m-51 9h35" strokeWidth="4" />
      <circle cx="57" cy="24" r="2" fill={coral} strokeWidth="1.5" />
      <path
        d="M17 38q17 12 29 16l20-1Q57 50 43 38ZM16 38 6 54h25l11-16ZM19 38l1 21h27l-4-21Z"
        fill={paper}
        strokeWidth="2"
      />
      <path d="M26 45h12m-11 6h9" strokeWidth="1.7" />
    </>
  ),
  E14: (
    <g transform="rotate(-6 36 32)">
      <path d="M11 45Q-1 3 35 8q39-2 26 40Q44 64 26 45q-7-14 7-16t13 17" strokeWidth="6" />
      <path d="M11 45Q-1 3 35 8q39-2 26 40Q44 64 26 45q-7-14 7-16t13 17" stroke={gold} strokeWidth="2" />
      <path d="m7 34 8-3 8 23-8 3Zm33 7 9-1 1 15-9 1Z" fill={coral} />
    </g>
  ),
}

export function RoomArt({ id }: { id: string }) {
  return <Sticker>{events[id] ?? supplies[id] ?? supplies.unknown}</Sticker>
}
export function RelicArt({ id, used = false }: { id: string; used?: boolean }) {
  const illustration = supplies[id] ?? newRelics[id]
  if (import.meta.env.DEV && !illustration) throw new Error('유물 그림 누락 ' + id)
  return (
    <Sticker>
      <g data-art-relic={id}>{illustration}</g>
      <circle cx="58" cy="49" r="8" fill={used ? ink : gold} />
      <circle cx="58" cy="49" r="5" stroke={used ? '#7187a9' : '#fff7b4'} strokeWidth="2" />
      {!used && <path d="m56 48 2-2" stroke="white" strokeWidth="2" />}
    </Sticker>
  )
}
