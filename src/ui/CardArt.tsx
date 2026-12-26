// Original prop illustrations. The card frame supplies the subject background.
const ink = '#182441'
const gold = '#ffbc24'
const blue = '#58c7ff'
const orange = '#ff6446'
const mint = '#65d79b'
const cream = '#fff7d9'

function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      fill="#fff377"
      strokeWidth="1.9"
      d="M0-9 2-3 8 0 2 2 0 9-3 2-8 0-2-3Z"
    />
  )
}

function Gear({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        fill={gold}
        d="M-3-14h6l1 4 5-2 4 6-4 3 1 4 4 2-2 6-6-1-2 2-1 5h-6l-1-5-3-2-4 1-3-6 4-3v-3l-4-3 4-6 5 2z"
      />
      <circle r="6" fill="#ec7239" />
      <path stroke="#fff19a" d="M-6-5q3-4 8-3" />
    </g>
  )
}

function Bubbles() {
  return (
    <g fill="#caffdb" strokeWidth="1.8">
      <circle cx="23" cy="23" r="4" />
      <circle cx="17" cy="32" r="2" />
      <circle cx="96" cy="16" r="5" />
      <circle cx="105" cy="25" r="2" />
      <path stroke="white" d="M95 14h1" />
    </g>
  )
}

function Flask() {
  return (
    <g>
      <path fill="#d6fdff" d="M-7-23H7v15L20 13q4 8-5 8H-15q-10 0-5-9L-7-8Z" />
      <path fill={mint} d="M-12 0q7-5 12 0T12 0l8 13q4 8-5 8H-15q-10 0-5-9Z" />
      <path fill="#199d87" stroke="none" d="M-17 16q17 2 28-12l7 10q2 4-4 4h-29z" />
      <path fill={gold} d="M-10-24H10v6h-20z" />
      <path stroke="white" strokeWidth="3.5" d="M-3-14v7L-13 11" />
      <path strokeWidth="1.6" d="M8 7h6M4 12h11" />
    </g>
  )
}

const art = {
  BA01: (
    <g>
      <path
        fill={ink}
        stroke="none"
        d="M3 53 67 13 45 33 11 46 36 29 8 35 65 20 52 39 14 65 66 46zM50 61l31-22-10 13z"
      />
      <path fill="#fff" stroke="none" d="M3 59 72 22 35 51zM26 28l28-11-16 10z" />
      <path fill={gold} d="M89 10 88 4l8 5 13-5-6 9 10 6-14-1-2 10-5-9-12-4z" />
      <g transform="rotate(-30 60 34)">
        <path fill="#243357" d="M16 26H70v16H16l-5-8z" />
        <path fill="#4c98ed" d="M26 26h33v16H26z" />
        <path stroke="#cdfeff" strokeWidth="3.8" d="M31 30h22" />
        <path fill={gold} d="M69 27l14-5 24 12-24 12-14-5Z" />
        <path fill="#fff87e" stroke="none" d="M73 29l10-5 17 9H73Z" />
        <path d="M85 34h21" />
        <circle cx="84" cy="34" r="2" fill={ink} />
        <path fill={gold} d="M62 23h9v22h-9z" />
        <path fill={orange} d="M15 25h8v18h-8z" />
      </g>
      <circle cx="77" cy="49" r="3" fill={ink} />
      <circle cx="86" cy="44" r="1.2" fill={ink} />
      <Spark x={51} y={14} size={0.75} />
    </g>
  ),
  BA02: (
    <g>
      <path fill="#fff" stroke="none" d="M5 45 44 17 8 30 41 3 49 31 7 60 37 33Z" />
      <path fill={gold} d="M77 27 99 8 93 25 115 19 99 36 112 42 87 47Z" />
      <g transform="rotate(12 57 34)">
        <path fill={orange} d="M37 8h43v50H37q-8 0-8-8V16q0-8 8-8Z" />
        <path fill={cream} d="M36 11h41v44H35q-4-2-2-6V14z" />
        <path fill={blue} d="M36 15h43v40H36v3h-3q-5-2-5-7V17q0-6 8-9Z" />
        <path fill="#386dc3" stroke="none" d="M36 53 77 19v34z" />
        <path fill={cream} d="M36 48h43v9H36q-8-4 0-9z" />
        <path fill={orange} d="M45 52h10v13l-5-4-5 4Z" />
        <path fill={gold} d="M58 15q7 5 16 5c0 15-4 23-16 29Q42 42 42 20q9 0 16-5Z" />
        <path fill="#ffefe6" d="M58 23 66 32 58 41 50 32Z" />
      </g>
      <Spark x={20} y={21} />
      <Spark x={95} y={54} size={0.74} />
    </g>
  ),
  BA03: (
    <g>
      <path fill={cream} d="M10 54Q49 66 109 14 84 61 22 62l16-5z" />
      <path fill={gold} d="M13 8 43 15 42 20 13 14 7 10Z" />
      <path fill={blue} d="M77 36 93 7l7 4-15 28z" />
      <path strokeWidth="1.7" d="m90 14 3 2m-6 3 4 2m-7 3 3 2" />
      <g transform="rotate(-20 57 33)">
        <rect x="24" y="17" width="67" height="34" rx="9" fill="#ad324e" />
        <rect x="24" y="16" width="60" height="30" rx="9" fill={orange} />
        <path fill="#ff966b" stroke="none" d="M28 24q0-6 9-6h39l5 4-5 5-48 11z" />
        <path fill={gold} d="M24 24h60v5H24z" />
        <path fill={cream} d="M68 29h6l2 9h-9zM38 33h19v8H38z" />
        <path d="M43 37h9" strokeWidth="1.8" />
      </g>
      <path fill="#f4aed0" d="M87 53 99 48l4 7-12 6z" />
      <Spark x={22} y={35} />
      <Spark x={106} y={29} size={0.76} />
    </g>
  ),
  EN01: (
    <g>
      {[false, true].map((flip) => (
        <g key={Number(flip)} transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
          <path fill={cream} d="M49 25Q24 24 5 10q2 11 12 18L9 26q5 11 16 14l-6 1q8 11 29 10Z" />
          <path fill={blue} d="M49 37Q27 35 17 28l4 7 11 7-7-2 3 5 17 5z" />
        </g>
      ))}
      <path fill="white" d="M27 34Q59-5 93 34 59 75 27 34Z" />
      <circle cx="60" cy="34" r="20" fill={blue} />
      <path fill="#3782d3" stroke="none" d="M43 29q6-22 28-9l7 13q-16-9-35-4Z" />
      <ellipse cx="60" cy="34" rx="9" ry="13" fill={ink} />
      <circle cx="65" cy="28" r="5" fill="white" stroke="none" />
      <path d="M52 46l-2-3" stroke="white" />
      <path d="M60 3v5M44 5l3 5M76 5l-3 5M53 59l-2 4m17-4 2 4" />
      <Spark x={21} y={54} size={0.8} />
      <Spark x={91} y={11} size={0.74} />
    </g>
  ),
  EN02: (
    <g transform="rotate(-9 60 34)">
      <path fill="#358acc" d="M22 40Q14 12 65 12V5l26 14-26 14v-8Q29 23 22 40Z" />
      <path fill="#9ef5ff" stroke="none" d="M25 26q9-12 42-12V9l19 10H59q-16 0-34 7Z" />
      <path fill="#3270be" d="M98 28Q106 56 55 56v7L29 49l26-14v8q36 2 43-15Z" />
      <path fill={blue} stroke="none" d="M95 38Q86 54 53 54v5L34 49h27q17 1 34-11Z" />
      <path fill={gold} d="M57 27l-1 6 12-3-12 12 2-6-12 2Z" />
      <path strokeWidth="2" d="M12 26l3-5m9-9 5-2M86 58l4-2m13-10 3-6" />
      <Spark x={99} y={20} />
      <Spark x={20} y={48} size={0.78} />
    </g>
  ),
  EN03: (
    <g>
      <path fill="white" stroke="none" d="M17 3 60 36 41 5 76 24 86 2 72 44H44z" />
      <path fill="#2175b7" d="M17 22q23-4 42 9 19-12 42-9l-7 34q-22-3-29 6H53q-9-8-29-6z" />
      <path fill={cream} d="M24 17q20-3 35 10 16-14 35-10l-6 32q-16-1-29 8-11-9-28-8z" />
      <path fill="#ffcc82" stroke="none" d="M30 40q13 0 28 10V30l8-6-1 26-6 6q-11-8-27-8z" />
      <path d="M32 28q8 0 15 4m-14 3 10 3m32-3 9-3m-9 10 7-2M59 27v29" fill="none" strokeWidth="2" />
      <path fill={blue} d="M48 43q4-21 18-28l-8-7 28-5-4 28-6-7q-16 6-28 19Z" />
      <path fill="white" stroke="none" d="M54 34q3-11 15-18l-6-7 19-4Z" />
      <Spark x={38} y={11} size={0.74} />
      <Spark x={98} y={42} />
    </g>
  ),
  EN04: (
    <g>
      <path
        d="M12 22Q23 42 10 43 3 44 9 35 24 20 45 34M70 25q17-21 24-8"
        fill="none"
        strokeDasharray="3 4"
        strokeWidth="2"
      />
      <path fill="white" d="M91 12l18-7-8 18-2-7Z" />
      <path d="M99 16l8-9" strokeWidth="1.6" />
      <path fill={gold} d="M62 43 72 34l24 20q4 4-2 9-5 3-9 0z" />
      <path d="M78 53l8-7" stroke="#feec8b" strokeWidth="4" />
      <circle cx="52" cy="30" r="25" fill="#2e70bf" />
      <circle cx="52" cy="30" r="20" fill="#cdfaff" />
      <path fill={blue} stroke="none" d="M35 36q23 4 34-14 3 21-14 26-15 1-20-12Z" />
      <path d="M46 23q0-6 7-6 8 0 8 7c0 5-9 6-9 11" fill="none" strokeWidth="5" />
      <circle cx="52" cy="42" r="2" fill={ink} />
      <Spark x={29} y={47} />
    </g>
  ),
  EN05: (
    <g>
      <g transform="rotate(-9 60 34)">
        <rect x="22" y="11" width="78" height="49" rx="5" fill="#3579c9" />
        <rect x="20" y="7" width="78" height="49" rx="5" fill={cream} />
        <path d="M67 22h21m-21 9h13m-13 9h18" stroke="#8197a6" strokeWidth="3.5" />
        <path fill="#ffdf56" d="M66 10h16V5H66z" />
      </g>
      <circle fill="#bcf6ff" cx="44" cy="34" r="20" />
      <path fill={blue} d="M31 45q13-24 26 0-12 12-26 0Z" />
      <circle cx="44" cy="28" r="8" fill={gold} />
      <path d="M44 8v9m0 35v8M17 34h9m36 0h9" stroke={ink} strokeWidth="4" />
      <path fill={orange} d="M49 38 72 3l10 2 1 7-26 29-12 5Z" />
      <path fill="#fff4b7" d="m49 38 8 3-12 5Z" />
      <path stroke="#fdf6ea" d="M68 20l7-10" />
      <Spark x={99} y={47} />
      <Spark x={20} y={18} size={0.76} />
    </g>
  ),
  EN06: (
    <g>
      <path fill="#987345" d="M41 14Q60-1 80 16l6-6 4 16-19-2 5-5q-13-11-35-5z" />
      <path fill={gold} d="M40 14Q60-4 80 13l6-6 4 16-19-2 5-5q-13-11-36-2z" />
      <path fill={cream} d="M79 53Q60 72 39 56l-5 5-5-17 19 3-5 5q11 12 36 1z" />
      <g transform="rotate(-13 35 29)">
        <rect x="17" y="13" width="36" height="34" rx="5" fill="#336fc2" />
        <rect x="16" y="9" width="36" height="34" rx="5" fill="#92e7ff" />
        <path fill={blue} d="M34 15q4 3 11 3 0 14-11 20-11-5-11-20 6 0 11-3Z" />
        <path fill="#fcfffb" stroke="none" d="m26 21 7-2v14q-6-4-7-12" />
      </g>
      <g transform="rotate(13 84 40)">
        <rect x="67" y="27" width="36" height="34" rx="5" fill="#b84439" />
        <rect x="66" y="23" width="36" height="34" rx="5" fill={orange} />
        <path fill={cream} d="m77 46 11-16 8-1-1 8-14 12z" />
        <path stroke={ink} strokeWidth="3.8" d="m76 41 8 9m-4-5-5 6" />
      </g>
      <Spark x={12} y={50} size={0.62} />
      <Spark x={106} y={13} size={0.7} />
    </g>
  ),
  EN07: (
    <g>
      <path fill="#2b70cd" d="M24 17q8-6 30-4l23 3-8 44-46-2q-10-1-5-12z" />
      <path fill={cream} d="M24 9q25-6 52 4l-7 42q-29-8-51-3z" />
      <path stroke="#4c89b8" d="M33 15h18m-20 7h27m-31 22h14" />
      <path fill="#244b7a" strokeDasharray="3 4" d="m28 28 35 1-2 11-35-2Z" />
      <g transform="rotate(16 81 34)">
        <path
          fill="#2073b7"
          d="M66 14h11q-5-10 5-10t5 10h12v14q10-6 10 5t-10 4v14H86q6-10-4-10t-6 10H63V38q-8 6-8-5t8-5V14Z"
        />
        <path fill={blue} stroke="none" d="M65 16h15q-4-10 2-10 6 0 3 10h12v8L66 40z" />
        <path d="m71 26 8 8 12-15" stroke="white" strokeWidth="4" />
      </g>
      <path fill={gold} d="m61 46 8 18-9-6-9 6z" />
      <Spark x={14} y={21} size={0.75} />
      <Spark x={104} y={53} size={0.87} />
    </g>
  ),
  EN08: (
    <g>
      <g transform="rotate(-14 58 34)">
        <path fill="#21468e" d="M24 12h56v48H24q-9-5-5-13V19q0-7 5-7z" />
        <path fill={cream} d="M25 39h53v17H25q-11-4 0-17z" />
        <path fill={blue} d="M19 47V14q0-8 7-8h54v38H25q-5-1-6 3Z" />
        <path fill="#437bcd" d="M31 6h8v38h-8z" />
        <path fill="#fff3c9" d="m43 14 30 1v15H43z" />
        <path d="M49 21h17" />
        <path fill={orange} d="M37 48h15v17l-7-5-8 5z" />
      </g>
      <g transform="rotate(12 81 39)">
        <path fill={gold} d="M77 10h10v11H77Z" />
        <circle cx="82" cy="40" r="21" fill={gold} />
        <circle cx="82" cy="40" r="16" fill={cream} />
        <path d="M82 29v11l9 4" strokeWidth="3.6" />
        <circle cx="82" cy="40" r="2.2" fill={orange} strokeWidth="1.6" />
      </g>
      <Spark x={103} y={18} size={0.78} />
      <Spark x={14} y={35} size={0.94} />
    </g>
  ),
  TE01: (
    <g>
      <Gear x={86} y={20} />
      <g transform="rotate(5 59 34)">
        <path fill="#869bb9" d="M26 28h8v22h36V28h8v29H26z" />
        <path fill="#345279" d="M22 52h16v8H22zm45 0h15v8H67z" />
        <path fill="#d17843" d="M23 20h56v16H23z" />
        <path fill="#753c3b" d="M30 25h42v6H30z" />
        <path fill="#ec9732" d="M17 14 24 7h51l9 7v7H17Z" />
        <path fill="#ffd16f" d="M17 14 24 7h51l9 7Z" />
        <path stroke={cream} d="M25 17h26" />
      </g>
      <path fill="#adc5dd" d="M46 62q-6-3-2-9L69 35q-2-17 15-17l-6 9 6 6 9-8q3 18-16 18L54 61q-4 4-8 1Z" />
      <path stroke="white" d="M50 54 68 41" />
      <circle cx="50" cy="57" r="2" fill={ink} />
      <Spark x={95} y={49} />
      <Spark x={14} y={39} size={0.65} />
    </g>
  ),
  TE02: (
    <g>
      <path fill="#fff9be" d="M57 29 70 8l3 6 22-9-11 15 9 2z" />
      <path fill="#3f547a" d="M98 5 109 3 117 12 112 21 102 23 93 14z" />
      <path fill="#96b8d5" stroke="none" d="M99 6l9-1 4 5-10 2-5 6-2-5z" />
      <path fill="#cd6d3e" d="M29 46 47 20h10l20 26H66L52 29 40 46Z" />
      <path fill={gold} d="M22 40 82 8l4 7-61 32z" />
      <path fill={orange} d="M68 9q14 7 21-3l4 10q-21 13-25-7Z" />
      <path fill="#e39142" d="M17 44h69v11H17z" />
      <path d="M20 47h57" stroke="#ffe789" />
      {[32, 73].map((x) => (
        <g key={x}>
          <circle cx={x} cy="53" r="11" fill="#3c5078" />
          <circle cx={x} cy="53" r="5" fill={gold} />
        </g>
      ))}
      <circle cx="51" cy="29" r="6" fill={orange} />
      <path d="M50 28h2" />
      <Spark x={29} y={19} />
      <path d="M10 37h8M6 44h5m88-17-8 5m-75 25H9" />
    </g>
  ),
  TE03: (
    <g>
      <path fill="#ac5937" d="M18 52Q24 14 61 13q35-1 43 39l-6 7H78Q74 35 60 35 46 36 43 59H23z" />
      <path fill={gold} d="M15 52Q23 9 59 9q38 0 42 43H76q-1-22-17-22T40 52z" />
      <path stroke="none" fill="#ffdf72" d="M19 47Q26 9 65 11q-36 1-40 36Z" />
      <path d="M39 10l9 22m-23-6 17 12M78 11l-9 21m23-7L74 37M18 41l23 5m35-1 22-4" />
      <path fill="#f78728" d="M46 5h25l-5 28H52Z" />
      <path fill="#fff27f" d="M51 5h15l-2 8H51z" />
      <circle cx="59" cy="22" r="4" fill={cream} />
      <path fill="#506587" d="M13 50h31v10H13zm60 0h31v10H73z" />
      <path stroke="#f4f9ff" d="M19 54h13m47 0h11" />
      <Spark x={23} y={15} size={0.82} />
      <Spark x={95} y={13} />
    </g>
  ),
  TE04: (
    <g>
      <Gear x={29} y={43} />
      <path fill="#fffa77" d="M51 49l2 14 6-6 4 8 6-16z" />
      <g transform="translate(0 1.5) rotate(-6 60 32)">
        <path fill="#5e7899" d="M42 34 26 29l-4-7 5-4 20 10zm31-5 15 4 4-6 7 4-8 11-21-4Z" />
        <path
          fill={gold}
          d="M15 15l8 5 4-4-3-8q12 5 7 16l-7 5q-10-1-9-14zm75 14q-1-13 11-12l-3 7 6 5 8-5q-1 13-16 12Z"
        />
        <path d="M60 18V7" />
        <circle cx="60" cy="7" r="4" fill={orange} />
        <path fill="#3a5174" d="M45 36h28l-4 18H50z" />
        <path fill={gold} d="M39 21q2-7 10-7h23q9 0 10 7v13q0 8-9 8H46q-8 0-8-9Z" />
        <rect x="44" y="22" width="32" height="15" rx="6" fill="#304461" />
        <path stroke="#69fff5" strokeWidth="4.5" d="M52 27v5m15-5v5" />
        <path stroke={cream} d="M46 18h14M56 47h7" />
      </g>
      <Spark x={85} y={52} size={0.8} />
    </g>
  ),
  SC01: (
    <g>
      <Bubbles />
      <g transform="translate(3 2) scale(.95 .94) rotate(10 60 34)">
        {[0, 57, -57].map((angle) => (
          <g key={angle} transform={`rotate(${angle} 60 34)`}>
            <ellipse cx="60" cy="34" rx="32" ry="12" strokeWidth="5.8" />
            <ellipse cx="60" cy="34" rx="32" ry="12" stroke="#a3ffc3" strokeWidth="2.4" />
            <circle cx="28" cy="34" r="5" fill={mint} />
            <path d="M27 32h1" stroke="white" strokeWidth="1.5" />
          </g>
        ))}
        <path fill="#ff8948" d="M64 19 52 34l6 3-8 8q-12-7-5-20 6-10 19-6Z" />
        <path fill={gold} d="M68 23q17 10 5 23-7 7-19 2l14-13-7-4Z" />
        <path stroke="white" strokeWidth="3.5" d="M48 30l4-6" />
      </g>
      <path stroke="none" fill="#fffba4" d="M80 4 60 32l8 2-30 30 19-26-7-4Z" />
      <Spark x={92} y={42} />
      <Spark x={37} y={14} size={0.7} />
    </g>
  ),
  SC02: (
    <g>
      <path fill="#fff8c3" d="M50 42 32 15 44 20Q27-3 56 10L64 2l2 14 20-8-12 15 9-2-18 23z" />
      <path fill={orange} d="M52 36 43 14l12 5 6-9 2 13 13-6-11 20Z" />
      <path fill="#5d4e65" d="M16 54l20-12 13-14h21l13 14 20 12-44 8Z" />
      <path fill="#918291" stroke="none" d="M24 53 45 40l13-10-8 13-4-1-8 13zm51-12 18 11-18-2Z" />
      <path fill={orange} d="M48 27q12-4 22 0l15 18-14-6 4 12-15-16-8 18-2-14-17 6Z" />
      <path fill="#fff969" stroke="none" d="M49 28h19l7 8-14-5-6 9-2-8-10 4z" />
      <path fill={mint} d="M16 53l43 6 44-6v6l-44 7-43-7z" />
      <path fill={orange} d="M26 11l5 2-2 7-6-2zm62 9 8-3 3 6-9 5z" />
      <path d="M30 31 14 22m78 17 15-8M72 10l5-6M33 6l2 2" />
      <Spark x={21} y={38} size={0.7} />
    </g>
  ),
  SC03: (
    <g>
      <Bubbles />
      <path fill="#add6e5" d="M26 23h54q14 0 14 13v7H80v-6H26z" />
      <path fill="#6892a7" stroke="none" d="M28 32h47q13 0 17 6v4H81v-6H28z" />
      <path fill="#5d7b9f" d="M23 18h9v24h-9zm54 20h20v8H77z" />
      <path stroke="white" d="M36 27h42q8 0 10 4" />
      <path fill="#8faebe" d="M50 12h10v12H50z" />
      <path fill={gold} d="M40 23h29v7l-4 1v7l-5 4H49l-5-5v-6l-4-1z" />
      <rect x="35" y="6" width="40" height="10" rx="4" fill={mint} />
      <circle cx="55" cy="11" r="7" fill="#31aa82" />
      <path d="M53 13l4-4" />
      <path fill={blue} d="M87 47q14 15 0 18-13-4 0-18Z" />
      <path stroke="white" d="M85 56v3" />
      <path fill={mint} d="M62 45Q54 60 38 54l4-5-18-2 9 16 2-5q23 7 27-13Z" />
      <Spark x={17} y={16} size={0.7} />
    </g>
  ),
  SC04: (
    <g>
      <g transform="translate(-13 -8) scale(1.2 1)">
        <Bubbles />
      </g>
      <g transform="translate(34 35) rotate(-33)">
        <Flask />
      </g>
      <g transform="translate(86 35) rotate(33)">
        <Flask />
      </g>
      <path
        fill="#ff8041"
        d="M56 27 44 9l13 7L63 2l3 16 14-6-14 19 13-2-9 10 7 18-14-8-5 16-4-16-13 6 8-14-9-9Z"
      />
      <path fill="#fffb95" stroke="none" d="M56 33l-3-10 6 4 5-12-1 19 7-2-8 8 1 7-6-5-9 6 7-12-8-1Z" />
      <path d="M17 55l-7 5m92-5 9 4M43 4l-6 5M82 5l3 4" />
    </g>
  ),
  PE01: (
    <g>
      <path fill="white" stroke="none" d="M1 15 52 26 5 23 47 36 14 35 40 52 53 34z" />
      <path fill={ink} stroke="none" d="M4 24 41 30 17 31 40 42 1 33 28 35zM33 52 52 50 6 47Z" />
      <g transform="translate(2 3) rotate(12 62 34)">
        <path fill={orange} d="M35 12h7q7 12 20 5l2-4 8 2q5 14 21 15 14 0 13 13l-6 7H34q-7 0-6-8z" />
        <path fill="#c52e4f" stroke="none" d="M32 42 45 18l6 7-7 10 19 4 13-4 22 5 3 9H33z" />
        <path fill={cream} d="M27 40q31 2 38 5 29 2 41-8v10q-10 8-37 7l-42-5Z" />
        <path fill="#fff" d="M82 41q5-11 13-11 9 1 11 9Z" />
        <path fill={gold} d="M30 28Q17 22 12 11q22 4 38 18L37 34Q27 35 22 24Z" />
        <path stroke={cream} d="M24 18 34 23" />
        <path stroke="white" strokeWidth="3.5" d="M61 26l11-3m-7 8 10-3m-4 8 9-4" />
        <path d="M32 48v-4m9 5v-4m8 5v-4m29 7v-4m10 3v-4m8 1v-3" strokeWidth="1.9" />
      </g>
      <Spark x={84} y={19} />
      <Spark x={16} y={55} size={0.62} />
    </g>
  ),
  PE02: (
    <g>
      <path fill={gold} d="M26 53 8 41l16 3L12 18l35 25L70 4 74 21l20-11-1 34 17 5-23 10Z" />
      <path
        fill="#ffc58c"
        d="M31 24 43 8q5-6 12 0l9 6-4 14-10 1-4-6-4 3 5 13q6-15 21-7 9-16 26-1l-3 22q-10 8-23 3-4 6-15 6l-22-7-7-27Z"
      />
      <path
        fill="#e78654"
        stroke="none"
        d="M26 28 38 51l20 5 11-5q12 5 22-9l-1 10q-12 7-22 2-7 6-17 6l-19-6zM47 22l10-9 4 4-3 9-7 2z"
      />
      <path d="M42 26 52 16l7 2m-9 11 4-5m14 8 4 5m-23 9q8 7 19 3m-8-38-3 4" strokeWidth="2.2" />
      <path fill={orange} d="M25 34 44 27l3 10-19 7z" />
      <path stroke={cream} d="M30 37l12-5M55 37l4-2m17-4 5-2" />
      <Spark x={93} y={15} />
      <Spark x={104} y={35} size={0.7} />
    </g>
  ),
  PE03: (
    <g>
      <path
        fill="#fb5335"
        d="M5 7q14 6 36 6L30 4q15 7 44 7l-6-7q25 3 28 23L74 59Q52 68 33 45L15 39l15-2Q11 32 5 7Z"
      />
      <path fill="#ffc221" stroke="none" d="M14 16q28 17 51 11l-12-8 26 3-12 32Q40 44 31 32l12 1Z" />
      <path fill="#fffb96" stroke="none" d="M24 29 64 38 74 56 41 38 53 40Z" />
      <g transform="rotate(-22 75 36)">
        <circle cx="75" cy="36" r="26" fill="#fff5de" />
        <path fill={gold} d="M50 29q18-14 38-15l8 7q-24-1-43 23l-4-5Z" />
        <path fill="#3999e8" d="M74 26Q90 43 84 60l11-7q5-11-9-31Z" />
        <path fill="#3999e8" d="M76 28Q73 42 54 50l9 8q9-2 19-16Z" />
        <path fill={ink} stroke="none" opacity="0.19" d="M98 26q-22 31-46 18 13 24 33 14 18-8 13-32Z" />
        <path stroke="white" strokeWidth="4" d="M56 32q5-6 15-9" />
      </g>
      <Spark x={98} y={15} size={0.9} />
      <path d="M27 51 43 61M7 34l8 2m82 20 10 6" />
    </g>
  ),
  PE04: (
    <g>
      <path fill="#2169bc" d="M14 39 30 32l71 8 4 14-15 9-74-7z" />
      <path fill={blue} d="M14 39 30 32l74 8-14 9Z" />
      <path fill="#234179" d="M90 49 104 40l1 14-15 9Z" />
      <path fill={orange} d="M16 26 34 21l18 13 18 1 14-10 18 1v12L88 49 18 43Z" />
      <path fill="#ff9979" d="M16 26 34 21l18 13 18 1 14-10 18 1L87 38 75 39 50 38 34 32Z" />
      <path d="M22 37l8 1m39 5 13 1M23 50l14 2m35 3 12 1" stroke={cream} />
      <path fill={gold} d="M41 44 18 13l19 9-3-16 19 20L64 9l2 20L89 8l-3 15 23-9-29 30Z" />
      <path fill="#fffbbb" stroke="none" d="M41 40 30 26l13 3-2-10 17 20 26-13-5 14Z" />
      <path fill={ink} d="M47 4h17l-2 17 13 4q7 2 5 9H44Z" />
      <path fill={orange} d="M45 16h19l2 4 11 3q8 3 6 10H42Z" />
      <path fill={cream} d="M41 31h43v6H41z" />
      <path d="M53 10h6m5 13v3m6-2v2" stroke="white" strokeWidth="3" />
      <path d="M10 38 4 34m105 9 8-6M73 14V5M11 25l-6-5" />
    </g>
  ),
}

export function CardArt({ id }: { id: string }) {
  return (
    <svg
      viewBox="0 0 120 68"
      width="100%"
      height="100%"
      style={{ display: 'block' }}
      fill="none"
      stroke={ink}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {art[id as keyof typeof art]}
    </svg>
  )
}
