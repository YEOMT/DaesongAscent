import { isCourseRuleset, type CombatState } from '../core'

// The window mullions and floor seams converge on the same back wall.
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export function Classroom({ state }: { state?: CombatState }) {
  const exam =
    state && isCourseRuleset(state.ruleset) && state.config.encounter === 'EXAM' && state.student.hp > 0
      ? state.enemies[0]
      : undefined
  const warning = !!exam?.hp && (state?.turn === 6 || state?.turn === 9)
  const jump = exam?.id === 'pe' && exam.hp > 0 && (exam.intent === 'spike' || exam.intent === 'land')
  const height = jump ? (exam.landing ?? 18) : 0
  return (
    <svg className="room" aria-hidden="true" viewBox="0 0 1600 720" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#46b6ef" />
          <stop offset=".58" stopColor="#b5efff" />
          <stop offset="1" stopColor="#fff8b4" />
        </linearGradient>
        <linearGradient id="wall" x2="1" y2=".3">
          <stop stopColor="#ffe9ad" />
          <stop offset=".45" stopColor="#f9d7a3" />
          <stop offset="1" stopColor="#ce9485" />
        </linearGradient>
        <linearGradient id="board" x2=".95" y2=".6">
          <stop stopColor="#70aea0" />
          <stop offset=".3" stopColor="#377e78" />
          <stop offset="1" stopColor="#1d4c55" />
        </linearGradient>
        <linearGradient id="floor" x2=".85" y2=".55">
          <stop stopColor="#fcd07f" />
          <stop offset=".48" stopColor="#efae68" />
          <stop offset="1" stopColor="#bd7057" />
        </linearGradient>
        <radialGradient id="sun">
          <stop stopColor="#fffbc5" stopOpacity=".95" />
          <stop offset="1" stopColor="#fffbc5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shade" x2="0" y2="1">
          <stop stopColor="#303556" stopOpacity=".4" />
          <stop offset=".28" stopColor="#303556" stopOpacity="0" />
          <stop offset=".78" stopColor="#53203c" stopOpacity="0" />
          <stop offset="1" stopColor="#53203c" stopOpacity=".25" />
        </linearGradient>
        <g id="desk" stroke="#563d47" strokeWidth="3" strokeLinejoin="round">
          <path fill="#584a54" d="M0 89h168l27 8H12z" opacity=".4" stroke="none" />
          <path d="M20 86V12h97v74m-84-1V19h98v66" strokeWidth="10" fill="none" />
          <path d="M20 86V12h97v74m-84-1V19h98v66" strokeWidth="5" stroke="#88959a" fill="none" />
          <path d="M12 11h115v26H12z" fill="#976054" />
          <path d="M23 16h90v15H23z" fill="#563e4c" />
          <path fill="#e59354" d="M-2 5l10-9h122l8 9v11H-2z" />
          <path fill="#ffcd74" d="M-2 5l10-9h122l8 9z" />
          <path d="M50 91V-21h54v112M48 56h60" fill="none" strokeWidth="6" />
          <rect x="42" y="-28" width="71" height="32" rx="5" fill="#cc774d" />
          <path d="M46-23h63M52 48h52" stroke="#ffcc78" strokeWidth="5" />
          <rect x="38" y="50" width="78" height="10" rx="3" fill="#d7894f" />
        </g>
        <g id="sheet">
          <path fill="#fff3cf" d="M0 0h62v75H0z" />
          <path fill="#f3805c" d="M8 10h44v9H8z" />
          <path stroke="#b49c8e" strokeWidth="3" d="M8 31h37M8 40h46M8 49h41M8 58h25" />
          <circle cx="30" cy="2" r="4" fill="#ac5544" />
        </g>
        <g id="spark">
          <path d="M0-11Q1-1 8 0Q1 2 0 11Q-1 1-8 0Q-1-1 0-11" fill="#fffdeb" />
        </g>
      </defs>
      <rect width="1600" height="720" fill="url(#wall)" />
      <path fill="#b77d68" d="M0 0h1600v86H410z" />
      <path fill="#fde2b0" d="M0 0h1600v52H410z" />
      <path fill="#e29164" d="M0 334h1600v130H0z" />
      <path fill="#925454" d="M0 438h1600v21H0zM0 334h1600v7H0z" />
      <path fill="#805152" d="M0 0L429 68v392L0 569z" />
      <path fill="url(#sky)" d="M0 0L413 70v276L0 398z" />
      <path
        fill="#fffef3"
        d="M0 142q68-48 108-14q38-81 100-15q59-10 88 29q52-8 85 27H0zM127 245q53-32 82-19q58-60 115-9q17-18 42 5q23-7 47 23z"
      />
      <path fill="#82b9ba" d="M0 266l55-41 58 34 41-22 60 33 99-18 100 5v94L0 405z" />
      {range(13).map((i) => (
        <g key={i} transform={'translate(' + i * 33 + ' ' + (268 + (i % 4) * 13) + ')'}>
          <path fill={i % 2 ? '#dbddc8' : '#b8d7d2'} d="M0 0h29v85H0z" />
          <path stroke="#649797" strokeDasharray="4 5" strokeWidth="18" d="M6 18h18" />
        </g>
      ))}
      <path
        fill="#7eac73"
        d="M0 298q44-32 65 6q29-12 47 12q31-64 100-25q46-40 100 8q69-43 101-12v81L0 413z"
      />
      <g fill="none" stroke="#fef0c1" strokeWidth="17">
        <path d="M0 116l412 37M0 388l412-48M45 0v390M199 0v382M308 36v323M402 49v297" />
      </g>
      <path stroke="#997866" strokeWidth="5" d="M54 0v390M208 0v382M317 36v323M410 49v297M0 126l411 34" />
      <path fill="#f3bd78" d="M0 403l413-53v110L0 560z" />
      <path fill="#9d6652" d="M0 402l423-53v12L0 421z" />
      <path
        fill="#448f9b"
        d="M0 0h92Q59 152 8 241l44 171-52 3zM277 32l131 22v295l-60 9 36-128q-64-61-107-198"
      />
      <path
        fill="#90cdc8"
        d="M0 0h39Q22 133 0 163zM311 38l39 9q6 101 36 172-42-67-75-181m98 19v143l-32-150zM392 233l-23 119 29-2z"
      />
      <path stroke="#ffec9e" strokeWidth="13" d="M0 220l28 8m340-4 50-6" />
      <rect x="524" y="121" width="764" height="249" rx="5" fill="#986053" />
      <rect
        x="516"
        y="110"
        width="764"
        height="250"
        rx="5"
        fill="url(#board)"
        stroke="#674742"
        strokeWidth="15"
      />
      <path stroke="#d58b55" strokeWidth="5" fill="none" d="M512 352V106h768v246" />
      <path stroke="#ffcf8b" strokeWidth="13" d="M500 355h802" />
      <path stroke="#fff0c8" strokeWidth="7" d="M619 346h26m403 0h33" />
      <path stroke="#e8b156" strokeWidth="14" d="M1107 341h64" />
      <g stroke="#fbfff0" opacity=".5" strokeWidth="3" fill="none" strokeLinecap="round">
        {!warning && (
          <path d="M584 259l73-79 25 79zm-1 0 86-40m-32-17 19 12 7-23M590 282q49-6 91-3m-74 15h58M565 148l5 11 13 1-10 9 2 12-11-7-13 6 4-13-8-8 12-1z" />
        )}
        <path d="M1133 139v182m12-164h100m-98 44h66m-66 12h84m-84 23h44m34 53 8 7 10-15" />
        <circle cx="1192" cy="287" r="19" />
        <path d="M1184 281v4m14-4v4m-14 7q7 8 14 0" strokeDasharray="6 9" />
        {!jump && (
          <>
            <path d="M958 189q108 20 92 74t-89 17" strokeDasharray="6 9" />
            <path d="M827 243l70-44-22 49-14-17 36-32-49 33z" />
          </>
        )}
      </g>
      {warning && (
        <g
          data-bell={state?.turn}
          fill="#ffe589"
          stroke="#163f46"
          strokeWidth="6"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d="M602 165q0-24 17-24t18 24Z" />
          <circle cx="617" cy="257" r="17" />
          <path d="M563 247q16-19 16-49 1-39 41-39 39 0 40 39 1 32 16 49Z" />
          <path fill="#f69e42" stroke="none" d="M582 228q55 16 62-52 15 16 10 39l7 25h-84Z" />
          <path fill="#ffdd48" d="M562 236h116v18H562Z" />
          <path
            stroke="#fffce4"
            fill="none"
            strokeWidth="9"
            d="M596 200q0-19 16-22m-51 0-18-14m14 39-12 3m133-30 18-16m-13 43 13 4"
          />
          {state?.turn === 9 && <path stroke="#ffb66f" strokeWidth="9" d="m560 155-9-9m123 4 7-9" />}
        </g>
      )}
      {!!height && (
        <g data-landing={height} strokeWidth="6" strokeLinecap="round" fill="none" stroke="#ffffea">
          <path
            strokeDasharray="11 13"
            d={height <= 6 ? 'M1057 288Q956 165 884 290' : 'M1057 288Q922 52 740 290'}
          />
          <g transform={height <= 6 ? 'translate(884 289)' : 'translate(740 289)'}>
            <path d="m-1-28 -4 31 31-8M-20 14h55" />
          </g>
          <circle cx="1056" cy="278" r="24" fill="#ffad45" stroke="#163e4b" />
          <path d="M1036 272q28 0 32-12m-17 13q13 2 14 24m-29-6 15-15" strokeWidth="4" />
        </g>
      )}
      <rect x="1336" y="123" width="284" height="201" fill="#ae7054" strokeWidth="12" stroke="#845451" />
      <path fill="#f7d679" d="M1356 142h199v21h-199z" />
      {range(7).map((i) => (
        <use
          key={i}
          href="#sheet"
          transform={
            'translate(' +
            (1354 + (i % 4) * 66) +
            ' ' +
            (177 + Math.floor(i / 4) * 75) +
            ') rotate(' +
            ((i % 3) * 4 - 5) +
            ') scale(.87)'
          }
        />
      ))}
      <rect
        x="1284"
        y="359"
        width="321"
        height="104"
        rx="5"
        fill="#a4614c"
        stroke="#724649"
        strokeWidth="6"
      />
      {range(5).map((i) => (
        <g key={i}>
          <rect
            x={1291 + i * 62}
            y="363"
            width="59"
            height="94"
            fill="#d99359"
            stroke="#754b45"
            strokeWidth="3"
          />
          <rect x={1304 + i * 62} y="372" width="32" height="11" fill="#fbe2b0" />
          <circle cx={1335 + i * 62} cy="409" r="4" fill="#8c5241" />
        </g>
      ))}
      <path fill="url(#floor)" d="M0 555l420-100h1180v265H0z" />
      <g stroke="#94533c" opacity=".45" strokeWidth="3">
        {range(19).map((i) => (
          <path key={i} d={'M' + (420 + 69 * i) + ' 456L' + (i * 180 - 720) + ' 720'} />
        ))}
        {range(7).map((i) => (
          <path
            key={i}
            d={'M' + Math.max(0, 420 - 4 * (i * i * 6 + 8)) + ' ' + (464 + i * i * 6) + 'H1600'}
          />
        ))}
      </g>
      <g opacity=".78">
        <use href="#desk" x="412" y="397" />
        <use href="#desk" x="587" y="397" />
        <use href="#desk" x="1014" y="397" />
        <use href="#desk" x="1198" y="397" />
        <use href="#desk" x="1386" y="397" />
      </g>
      <use href="#desk" transform="translate(-97 439) scale(1.45)" />
      <use href="#desk" transform="translate(1460 432) scale(1.53)" />
      <path
        fill="#fff1ad"
        opacity=".48"
        d="M0 562l176-36 664 194H249zM223 520l100-24 760 194-149 10zM344 489l57-12 537 108-90 12z"
      />
      <path fill="#fff9b3" opacity=".2" d="M0 48l185 13 848 659H560zM234 34l58 4 996 642-174-19z" />
      <ellipse cx="226" cy="253" rx="465" ry="469" fill="url(#sun)" opacity=".63" />
      <path fill="url(#shade)" d="M0 0h1600v720H0z" />
      {range(51).map((i) => (
        <use
          key={i}
          href="#spark"
          transform={
            'translate(' +
            ((i * 107) % 1571) +
            ' ' +
            ((i * i * 29) % 682) +
            ') scale(' +
            (i % 7 === 1 ? 1 : 0.21 + (i % 4) / 10) +
            ')'
          }
          opacity={i % 3 === 0 ? 0.86 : 0.55}
        />
      ))}
    </svg>
  )
}
