const steps = (n: number) => Array.from({ length: n }, (_, i) => i)

export function SchoolGate() {
  return (
    <svg className="room" aria-hidden="true" viewBox="0 0 1600 720" preserveAspectRatio="none">
      <defs>
        <linearGradient id="gate-sky" x2="0" y2="1">
          <stop stopColor="#7767a0" />
          <stop offset=".42" stopColor="#fc9394" />
          <stop offset=".85" stopColor="#ffcd82" />
        </linearGradient>
        <linearGradient id="gate-road" x2="0" y2="1">
          <stop stopColor="#bc827c" />
          <stop offset="1" stopColor="#53506c" />
        </linearGradient>
        <radialGradient id="gate-light">
          <stop stopColor="#fffdb3" />
          <stop offset=".42" stopColor="#ffd489" stopOpacity=".52" />
          <stop offset="1" stopColor="#ffb262" stopOpacity="0" />
        </radialGradient>
        <pattern id="gate-panes" width="95" height="76" patternUnits="userSpaceOnUse">
          <path fill="#7d6480" d="M0 0h80v48H0z" />
          <path fill="#f6ba85" d="M3 3h34v40H3zm40 0h34v40H43z" />
          <path fill="#f39776" d="M3 14h34v29H3zm40 0h34v18H43z" />
          <path stroke="#d8816c" strokeWidth="6" d="M0 52h95" />
        </pattern>
        <g id="gate-tree">
          <path fill="#925971" d="M0 4l-58-117 36 27 5-88L7-93l44-36L7 15z" />
          <path
            fill="#af606a"
            d="M-15-111q-82 26-73-51-43-42 21-61-6-60 45-51 47-60 91 16 68 3 47 72 21 49-34 50-34 64-97 25"
          />
          <path
            fill="#e57b58"
            d="M-87-194q-11-21 34-24-23-55 43-48 46-51 82 19 59 0 34 64-34-42-73 6-39-56-120-17"
          />
          <path fill="#ffc07a" d="M-32-259q42-26 71-8l-35 6 3 11zm98 19q54-15 43 28z" />
        </g>
        <g id="gate-pillar">
          <path fill="#b96e62" d="M0 0h70v201H0z" />
          <path fill="#874e61" d="M54 0h16v201H54zM0 16h54v9H0zm0 156h54v29H0z" />
          <path stroke="#dc9171" strokeDasharray="3 16" strokeWidth="51" d="M26 31v140" />
          <path fill="#865667" d="M-8 0h85v18H-8zM21-35h27V0H21z" />
          <path fill="#ffdb88" d="M-8 0h85v6H-8zm23-37h39v28H15z" />
          <path fill="#76506b" d="m9-37 26-16 24 16z" />
        </g>
      </defs>
      <path fill="url(#gate-sky)" d="M0 0h1600v465H0z" />
      <path
        fill="#ffc397"
        d="M308 83q54-9 93-7 61-48 110-10 51-5 88 21l-96 5 211 10-433 5zm559 45q42-9 72-8 35-42 93-29 56-48 128 2l153 37-367 6z"
      />
      <path fill="#ffcf99" d="m391 157 367-13-87 14 41 4-233 4zm367 21 303-20-32 17-115 6z" />
      <path
        stroke="#985a77"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        d="M843 93q12-4 19 6 10-16 25-13m-73 36q9-2 16 5 5-12 17-12m-141-28q14-1 17 6 5-14 19-9"
      />
      <circle cx="776" cy="211" r="58" fill="#ffffcf" />
      <path fill="#bc7c91" d="M0 300 408 171l181 72 90-33 112 39 78-14 169-69 88 42 474-31v261H0z" />
      {steps(11).map((i) => (
        <g key={i} transform={`translate(${451 + i * 62} ${236 + ((i * 37) % 86)})`}>
          <path fill="#986688" d="M0 0h59v154H0zm14-8h30v8H14z" />
          <path stroke="#eba27e" strokeWidth="29" strokeDasharray="5 7" d="M9 25h44m-44 37h44" />
        </g>
      ))}
      <path
        fill="#845675"
        d="M340 368q65-99 127-32 18-66 108-33 26-40 117 20 79-43 135 12 36-68 135-31 83-57 117 23l241-56v163H336z"
      />
      <g transform="matrix(1 .14 0 1 -28 10)">
        <path fill="#e19e7c" d="M0 47h483v330H0z" />
        <path fill="url(#gate-panes)" d="M0 76h460v260H0z" />
        <path fill="#795779" d="M0 41h497v22H0zm483 24 56-25v252l-56 19z" />
        <path fill="#ffbf83" d="M0 41h496v6H0zm0 320h482v6H0z" />
        <path fill="#ac6770" d="M72 2h124v372H72z" />
        <circle cx="134" cy="65" r="45" fill="#ffe2b0" stroke="#754c69" strokeWidth="10" />
        <path d="M102 65h32l-15 19" stroke="#79526d" fill="none" strokeLinecap="round" strokeWidth="7" />
      </g>
      <use href="#gate-tree" transform="translate(504 409) scale(.9)" />
      <use href="#gate-tree" transform="translate(37 421) scale(.77)" />
      <use href="#gate-tree" transform="translate(1027 415) scale(.8)" />
      <path
        fill="none"
        stroke="#654567"
        strokeWidth="4"
        d="M371-15q234 80 681 57 186 61 391 39M483-18q245 75 570 46 185 56 367 38"
      />
      <path fill="#745371" d="M1045 15h15v406h-15zm-34 12h86v9h-86zm-6 17h93v8h-93z" />
      <g transform="matrix(1 -.21 0 1 1142 67)">
        <path fill="#695375" d="M0 0h500v448H0z" />
        <path fill="url(#gate-panes)" d="M18 74h470v113H18z" />
        <path fill="#ffce87" d="M68 185h437v213H68z" />
        {steps(4).map((i) => (
          <g key={i} transform={`translate(${75 + i * 111} 243)`}>
            <path fill="#835e7d" d="M0 0h93v201H0z" />
            <path fill="#cd8590" d="M0 12h92v54H0zm0 61h92v20L0 166z" />
            <path fill="#ffc092" d="m0 44 39-32h13L0 58zm14 22 68-54h10v15L45 66z" />
          </g>
        ))}
        <path fill="#7e4b65" d="M0 65h500v14H0zM0 211h500v16H0z" />
      </g>
      <path fill="#693e61" d="m1115 220 485-95v69l-485 65z" />
      <path fill="#c95556" d="m1115 208 485-95v52l-485 76z" />
      {steps(6).map((i) => (
        <path key={i} fill="#ffc993" d={`M${1136 + i * 82} ${204 - i * 16}l35-7v${34 + i * 3}l-35 6z`} />
      ))}
      <rect
        x="1371"
        y="35"
        width="188"
        height="101"
        rx="22"
        fill="#4b4765"
        stroke="#f1ad7b"
        strokeWidth="7"
      />
      {['#fb7165', '#ffdf58', '#aee2d2'].map((color, i) => (
        <g key={color} transform={`translate(${1417 + i * 48} ${i === 1 ? 70 : 97})`}>
          <circle r="26" fill={color} stroke="#583d5e" strokeWidth="4" />
          <circle cx="-7" cy="-9" r="7" fill="#fff5da" />
        </g>
      ))}
      <path stroke="#735773" strokeWidth="113" strokeDasharray="6 21" d="M0 309h510m37 5h158m160 0h275" />
      <path fill="#90566c" d="M0 347h520v73H0zm0-89h706v9H0zm872 0h224v9H872zm-18 86h265v76H854z" />
      <path fill="#ffac7e" d="M0 343h523v10H0zm854 0h260v10H854z" />
      <path fill="#d59b80" d="M714 327h136l147 84H564z" />
      <path fill="#eeb389" d="M738 328h88l97 83H651z" />
      <path fill="#dea187" d="M0 410h1600v80H0z" />
      <path fill="#ab707b" d="M0 441h1600v6H0zm0 24h1600v25H0z" />
      <use href="#gate-pillar" x="489" y="218" />
      <use href="#gate-pillar" x="1006" y="218" />
      <path fill="url(#gate-road)" d="M0 485h1600v235H0z" />
      {steps(7).map((i) => {
        const d = i - 3
        return (
          <path
            key={i}
            fill="#edd2ad"
            opacity=".68"
            d={`M${750 + d * 80} 494h51L${850 + d * 171} 720h-110z`}
          />
        )
      })}
      <path fill="#ffcc78" d="M0 600h296l-16 18H0zm1600 0h-312l14 18h298z" />
      <path
        fill="#694866"
        opacity=".27"
        d="M0 417h510L0 562zm1600 0h-548l548 201zM491 417h63L0 676v-61zm518 0h59l532 254v49h-65z"
      />
      <ellipse cx="778" cy="236" rx="480" ry="358" fill="url(#gate-light)" opacity=".78" />
      <path fill="#ffe099" opacity=".17" d="m722 245 86-1 387 476H273z" />
    </svg>
  )
}
