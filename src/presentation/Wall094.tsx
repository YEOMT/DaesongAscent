import type { WallEncounter } from '../content/wall094'
import type { Enemy } from '../core'
import './wall094.css'

const navy = '#222e48',
  paper = '#fff8dd',
  mint = '#8ce2bf',
  shade = '#489b92',
  coral = '#fc856c',
  gold = '#ffce67'

function Eyes({ x = 109, y = 138 }: { x?: number; y?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} strokeWidth="4">
      <path fill="none" d="M-16 -9L-6 -5M17 -9L7 -5" />
      <path d="M-9 0v4M10 0v4" />
      <path fill="none" strokeWidth="3" d="M-4 10Q1 6 5 10" />
    </g>
  )
}

// All drawings share the student's ground plane. The timeline changes the pose
// on the surrounding rig; the props have no clocks or independent game state.
export function Wall094({ encounter, e }: { encounter: WallEncounter; e: Enemy }) {
  const ink = (
    <g
      data-foe094={encounter}
      stroke={navy}
      strokeWidth="4.5"
      fill={paper}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {encounter === 'SHOE94' && (
        <g className="shoe094">
          <path
            d="M37 163Q48 142 90 137L160 104Q192 89 213 116L221 181Q220 219 139 223Q42 231 32 195Z"
            fill={mint}
          />
          <path d="M34 179Q67 201 151 188L221 163V187Q216 214 148 224Q74 231 37 207Q28 198 34 179Z" />
          <path
            d="M58 203l2 11m17-6 2 11m17-8 1 10m20-9 1 10m23-13 1 10m24-15 2 10m19-16 3 9m14-17 3 8"
            strokeWidth="3"
          />
          <path d="M125 138L167 114Q195 102 202 127Q205 146 164 157L126 163Z" fill={navy} />
          <path d="M34 174Q43 154 77 153L78 130Q132 76 176 147L183 177Q65 217 34 174Z" />
          <path fill={shade} d="M84 132Q121 88 157 132L167 154L152 160L143 138Q126 117 99 140Z" />
          <path fill={coral} d="M74 157Q92 163 110 185L82 187Q83 175 61 164Z" />
          <Eyes x={122} y={144} />
          <path className="snap094" fill="none" d="M217 96l18-20m-8 34 19-8m-26 23 14 1" stroke={coral} />
        </g>
      )}
      {encounter === 'MIC94' &&
        (e.id === 'speaker' ? (
          <g>
            <path d="M135 164V206M139 179C214 158 236 218 181 224" fill="none" strokeWidth="8" />
            <ellipse cx="134" cy="214" rx="44" ry="12" fill={shade} />
            <g className="mic094">
              <path d="M80 108V140Q79 169 130 169T179 137V105" fill="none" strokeWidth="12" />
              <rect x="91" y="48" width="79" height="109" rx="36" fill={mint} />
              <path d="M131 55Q169 74 143 150Q166 144 164 103Q166 57 131 55" fill={shade} stroke="none" />
              <path d="M97 78h30M97 89h30M97 100h30M97 111h30" strokeWidth="6" />
              <circle cx="119" cy="132" r="8" fill={coral} />
              <path
                className="snap094"
                d="M62 62Q43 83 62 104M49 51Q20 84 49 116"
                fill="none"
                stroke={coral}
                strokeWidth="7"
              />
            </g>
          </g>
        ) : (
          <g>
            <path d="M95 48Q88 14 123 11Q166 5 166 49" strokeWidth="9" fill="none" />
            <rect x="148" y="34" width="19" height="32" rx="9" fill={coral} />
            <path d="M156 61Q150 78 113 69" strokeWidth="3" fill="none" />
            <path d="M105 67l8 1" strokeWidth="7" />
            <g className="script094">
              <path d="M64 99L103 108L110 157L73 145Z" />
              <path d="M73 110L96 115M76 119L96 123M78 128L90 130" strokeWidth="3" stroke={shade} />
            </g>
          </g>
        ))}
      {encounter === 'PRINT94' && (
        <g>
          <path d="M79 128L88 35L188 30L177 119Z" />
          <path d="M83 117L74 53L173 48L178 114Z" />
          <path d="M95 70L157 66M99 81L147 78" strokeWidth="3" stroke={shade} />
          <rect x="53" y="97" width="152" height="122" rx="13" fill={mint} />
          <path d="M182 126H204V207Q202 217 193 217H182Z" fill={shade} />
          <rect x="44" y="91" width="162" height="48" rx="11" />
          <rect x="70" y="98" width="59" height="34" rx="6" fill={gold} />
          <Eyes x={99} y={114} />
          <circle cx="155" cy="113" r="7" fill={mint} />
          <circle cx="181" cy="113" r="8" fill={coral} />
          <rect x="69" y="152" width="97" height="45" rx="8" fill={navy} />
          <g className="script094">
            <path d="M86 160H152Q160 205 137 208H36Q82 197 86 160Z" />
            <path d="M98 171H140M88 181H132M82 191H108" stroke={shade} strokeWidth="3" />
          </g>
        </g>
      )}
      {encounter === 'ROPE94' && (
        <g>
          <path
            className="rope094"
            d="M86 118C-20 243 218 273 187 122"
            strokeWidth="6"
            fill="none"
            stroke={coral}
          />
          <path d="M88 113L72 136M174 112L194 132" strokeWidth="12" />
          <path d="M88 113L72 136M174 112L194 132" strokeWidth="6" stroke={gold} />
          <path d="M86 34Q121 45 166 31L166 42Q126 55 86 45Z" fill={coral} strokeWidth="3" />
          <path d="M163 32L196 19L191 31L207 39L163 43Z" fill={coral} strokeWidth="3" />
        </g>
      )}
      {encounter === 'HOMEROOM94' && (
        <g>
          <path d="M72 147L61 224H75L94 145M159 145L181 224H197L182 147" fill="#c9926f" />
          <rect x="44" y="60" width="166" height="118" rx="6" fill="#edb774" />
          <path d="M52 70H200V168H52Z" fill={shade} />
          <circle cx="125" cy="67" r="38" fill={paper} />
          <path d="M126 43V69L145 78" className="clock094" fill="none" />
          <circle cx="125" cy="68" r="4" fill={coral} />
          <path
            d="M67 118h34m-34 13h24m-24 14h27m61-27h28m-28 13h17m-17 14h24"
            stroke={paper}
            strokeWidth="3"
          />
          <Eyes x={124} y={133} />
          <path d="M36 170h181l-6 16H40Z" fill={gold} />
          <path d="M153 165h18" strokeWidth="6" stroke={paper} />
        </g>
      )}
      {encounter === 'ERASER94' && (
        <g>
          <g className="chalk094" fill={paper} strokeWidth="3">
            <path d="M54 114Q24 105 38 82Q12 51 61 62Q76 39 91 71M172 69Q198 44 207 84Q244 111 198 124" />
            <circle cx="73" cy="39" r="6" />
            <circle cx="185" cy="46" r="5" />
            <circle cx="214" cy="137" r="7" />
          </g>
          <g transform="rotate(-19 128 135)">
            <rect x="75" y="62" width="101" height="147" rx="15" fill={gold} />
            <path d="M77 110H175V155H77Z" fill={coral} />
            <path d="M93 82Q82 75 96 71H152" fill="none" stroke={paper} strokeWidth="6" />
            <path d="M76 179Q126 190 176 179V201Q174 217 146 215H99Q77 218 76 201Z" fill={mint} />
            <Eyes x={123} y={133} />
          </g>
        </g>
      )}
      {encounter === 'CURTAIN94' && (
        <g>
          <path
            d="M37 63H219V167Q203 185 182 173Q158 202 126 176Q97 200 78 179Q54 187 37 171Z"
            fill="#ad5363"
          />
          <g className="curtain094">
            <path d="M40 66H125Q120 127 85 142Q94 178 119 205Q66 226 40 213Z" fill={coral} />
            <path d="M216 66H131Q136 127 171 142Q162 178 137 205Q188 226 216 213Z" fill={coral} />
            <path
              d="M69 77L53 121M99 83Q91 117 77 125M184 77L199 118M155 83Q167 117 180 125"
              fill="none"
              stroke="#ad5363"
              strokeWidth="6"
            />
            <path d="M36 126L88 137L83 151L36 142ZM220 126L168 137L173 151L220 142Z" fill={gold} />
          </g>
          <rect x="23" y="52" width="210" height="20" rx="10" fill={gold} />
          <path d="M40 73Q88 145 128 73Q167 145 216 73Z" fill={coral} />
          <path
            d="M127 101L135 122L157 125L140 140L146 160L127 149L108 160L114 139L97 125L119 122Z"
            fill={gold}
          />
        </g>
      )}
      {encounter === 'CAM94' && (
        <g>
          <path fill={coral} d="M183 104Q213 131 203 165Q195 177 185 152Q199 145 183 104" />
          <g className="script094">
            <path d="M53 135L114 146L98 208L39 197Z" />
            <path d="M59 143L104 151L96 188L50 180Z" fill={mint} />
            <circle cx="76" cy="161" r="9" />
            <path d="M61 181Q72 157 87 185Z" fill={navy} />
          </g>
          <path
            className="snap094"
            d="M57 41L78 61L106 42L97 72L124 89L91 93L84 118L66 94L35 98L50 73L31 53L59 60Z"
            fill={gold}
          />
        </g>
      )}
    </g>
  )
  return ink
}
