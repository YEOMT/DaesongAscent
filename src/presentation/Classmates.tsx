// Local 256-unit joints. The emitters move with the material that lands
// the blow. Resting poses also serve as portraits on the route screen.
const cream = '#fff9dc',
  ink = '#171d3b'
const colors = [
  ['#ff5479', '#c32c63', '#ffadb2'],
  ['#31e6c5', '#099cae', '#a4ffe0'],
]
function Spark({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${r / 10})`}
      d="M0-11Q1-2 9 0Q1 2 0 11Q-1 2-9 0Q-1-2 0-11Z"
      fill="#fffce5"
      stroke="none"
    />
  )
}

function SugarEye({ x, y, angle, size = 1 }: { x: number; y: number; angle: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`} stroke="none">
      <ellipse rx="10" ry="16" />
      <ellipse cx="-3" cy="-7" rx="3.5" ry="4.5" fill="white" />
      <path d="M-5 7Q1 11 6 4Q2 17-5 7" fill="#7196e4" />
    </g>
  )
}
function Twist({ right = false }: { right?: boolean }) {
  return (
    <g transform={right ? 'translate(252 0) scale(-1 1)' : undefined}>
      <g data-part={right ? 'rightKnot' : 'leftKnot'}>
        <path d="M54 124 16 83 10 99 0 105 8 119 0 134 11 142 10 158 22 170 57 139Z" fill="#ffbe2a" />
        <path
          d="M8 108 45 127 16 121ZM6 135 44 134 15 141ZM15 151 43 140 22 163Z"
          fill="#eb6d1e"
          stroke="none"
        />
        <path d="m19 98 23 23m-25 9 25 1m-19 17 18-9" fill="none" stroke="#fff894" strokeWidth="5" />
        <path d="M42 119Q49 115 58 120L59 143Q54 148 42 144Q37 136 42 119Z" fill="#ff7d1a" />
        <path d="M44 125h9" stroke="#fff5ac" strokeWidth="4" />
      </g>
    </g>
  )
}
export function Candy() {
  return (
    <g transform="rotate(-13 126 132)">
      <Twist />
      <Twist right />
      <g data-part="core">
        <path
          d="M52 84Q58 59 89 59L160 57Q199 55 207 94L210 157Q210 193 175 201L92 205Q57 202 47 171Q39 129 52 84Z"
          fill="#fef9d0"
        />
        <g data-part="raspberry">
          <path
            d="M125 65H91Q59 63 56 95L52 146Q51 199 91 198L130 196 146 154 120 128 141 105Z"
            fill="#ff5375"
            stroke="none"
          />
          <path d="M54 119Q60 179 93 175L133 171 123 197H85Q50 195 54 146Z" fill="#be245f" stroke="none" />
          <path d="M58 109Q62 70 89 71H115L123 86 83 91 65 117Z" fill="#ffb0a7" stroke="none" />
          <path d="m68 94 12-13 19-1" fill="none" stroke="#fff5d5" strokeWidth="8" />
          <Spark x={101} y={102} r={8} />
        </g>
        <g data-part="mint">
          <path
            d="M133 64H166Q197 64 201 98L203 159Q203 192 170 194L124 197 145 153 120 128 141 105Z"
            fill="#23e2be"
            stroke="none"
          />
          <path d="M198 88Q212 190 135 177L124 197 171 194Q205 191 203 160Z" fill="#0792ae" stroke="none" />
          <path d="M142 70H168Q187 70 193 96L177 90 151 92Z" fill="#abffe8" stroke="none" />
          <path d="M152 77h19" stroke="white" strokeWidth="7" />
          <Spark x={178} y={101} r={10} />
          <Spark x={188} y={119} r={5} />
        </g>
        <path
          d="M130 58L113 92 131 104 115 131 137 151 119 184 130 203"
          fill="none"
          stroke={ink}
          strokeWidth="12"
        />
        <path
          d="M130 58L113 92 131 104 115 131 137 151 119 184 130 203"
          fill="none"
          stroke="#ffe975"
          strokeWidth="4"
        />
        <path
          data-part="cracks"
          d="M56 123 76 135 67 156 104 165 97 191M116 92 98 85 90 111M138 151 163 170 188 151 206 168M132 105 160 89 165 61"
          fill="none"
          opacity="0"
          strokeWidth="4"
        />
        <g data-part="face">
          <path d="M74 107 99 120M146 118 170 108" strokeWidth="8" />
          <SugarEye x={87} y={129} angle={10} />
          <SugarEye x={156} y={128} angle={-12} size={1.1} />
          <path d="M96 143Q124 158 148 138Q149 176 121 172Q99 169 96 143Z" strokeWidth="4" />
          <path d="M109 162Q116 150 137 159Q126 177 109 162Z" fill="#ff847b" stroke="none" />
          <path d="M99 147 110 151 104 157ZM140 146 145 143 144 152Z" fill="white" stroke="none" />
          <path d="m72 148-4 4m11-5-4 5m90-5-3 5m11-5-3 5" stroke="#fffab9" strokeWidth="4" />
        </g>
        <path
          d="M55 83Q63 61 90 59L164 57Q192 56 203 83M54 186Q69 207 104 204L171 201Q193 198 202 184"
          fill="none"
        />
        <circle data-anchor="hurt" cx="78" cy="132" r="0" />
        <circle data-anchor="emit" cx="6" cy="130" r="0" />
      </g>
    </g>
  )
}
export function Piece({ mint }: { mint: boolean }) {
  const [base, shadow, light] = colors[Number(mint)]
  return (
    <g transform={mint ? 'rotate(10 124 166)' : 'rotate(-8 124 166)'}>
      <g data-part="core" strokeWidth="6.5">
        <g data-part="tuft">
          <path
            d={
              mint
                ? 'M129 113Q124 75 145 67L147 88 170 84 149 120Z'
                : 'M118 116 90 93 110 87 107 62Q143 78 134 111Z'
            }
            fill="#ffbf2f"
          />
          <path d="m125 100 3-9" stroke={cream} />
        </g>
        <path
          d="M66 135Q68 113 86 111L111 103 149 109 173 130 182 181Q185 204 164 212L105 218Q71 217 67 192Z"
          fill={base}
        />
        <path
          d="M71 166Q90 202 136 189Q167 182 169 137L179 182Q182 207 158 209L107 215Q70 213 71 186Z"
          fill={shadow}
          stroke="none"
        />
        <path d="M74 140 87 117 113 106 142 112 127 126 90 133Z" stroke="none" fill={light} />
        <path d="m83 129 10-9 11-3" stroke="white" fill="none" />
        <Spark x={145} y={132} r={12} />
        <g data-part="face">
          <SugarEye x={91} y={153} angle={-3} />
          <SugarEye x={134} y={154} angle={6} />
          <path
            d={mint ? 'M100 175Q112 164 124 174' : 'M97 174Q112 193 125 172'}
            strokeWidth="6"
            fill="none"
          />
          <path d="m79 170-1 2m68-1-1 3m9-5-1 3" stroke={cream} strokeWidth="4" />
        </g>
        <path data-part="cracks" d="M87 110 115 140 108 155 138 189 131 210" opacity="0" fill="none" />
        <circle data-anchor="hurt" cx="94" cy="161" r="0" />
        <circle data-anchor="emit" cx="66" cy="151" r="0" />
      </g>
    </g>
  )
}

const snow = '#fbfff9',
  lilac = '#c4c7fb',
  cornflower = '#7d8dda'
export function Chalk() {
  return (
    <>
      <g data-part="core">
        <g data-part="plume">
          <path
            d="M104 177Q69 176 76 212Q92 205 99 212Q130 239 156 211Q214 220 203 182Q260 179 226 131Q245 116 228 98Q206 87 205 116L149 120Z"
            fill={cornflower}
          />
          <path d="M196 136Q224 123 228 147T193 169Q202 195 179 201" fill={lilac} stroke="none" />
          <path d="M101 215Q134 237 156 211Q183 218 198 201M217 148Q219 132 202 138" fill="none" />
        </g>
        <path d="M55 108Q28 70 43 41L93 72 108 102Z" fill="#8261c5" />
        <path d="M47 52Q48 74 58 77L79 73Z" fill="#ff93b5" stroke="none" />
        <path d="M69 69 56 88" strokeWidth="4" />
        <path
          d="M61 81Q58 52 88 48Q92 21 123 28Q150-4 179 35Q209 31 202 65Q232 80 210 112Q232 135 206 162Q202 193 171 184Q155 213 120 194Q82 213 71 184Q31 195 33 157Q6 145 31 120Q22 82 61 81Z"
          fill={snow}
        />
        <path
          d="M129 158Q191 154 188 95Q204 95 205 79Q225 97 201 112Q232 134 197 158Q194 191 165 174Q151 201 124 183Q90 208 75 174Q50 195 38 161Q104 179 129 158Z"
          fill={lilac}
          stroke="none"
        />
        <path
          d="M188 104Q219 110 207 139M176 151Q182 137 195 141M53 104Q63 95 76 105M81 81Q75 68 90 65M111 50Q134 31 153 56"
          fill="none"
          stroke={lilac}
          strokeWidth="7"
        />
        <g data-part="horn">
          <path d="M152 64Q192 50 213 21Q225 75 177 94Q157 94 152 64Z" fill="#9774db" />
          <path d="M165 64Q197 51 210 33Q212 48 200 62Q186 71 166 73Z" fill="#ff96c7" stroke="none" />
          <path d="m179 56 15 23M198 41 210 55" fill="none" strokeWidth="4" />
        </g>
        <path d="M133 64Q165 46 174 83Q195 75 200 94L170 108 115 81Z" fill={snow} stroke="none" />
        <path d="M133 64Q165 46 174 83Q195 75 200 94" fill="none" />
        <g data-part="face">
          <path d="M54 99Q65 74 86 92L104 102Q120 85 149 89Q182 92 173 130L149 122Q144 171 105 170Q64 168 61 131L46 138Z" />
          <path d="M63 90 95 110Q68 130 63 90M114 111 160 96Q145 134 114 111" fill="#ff70ac" stroke="none" />
          <path d="M72 103 84 109Q73 115 72 103M137 109 150 104Q142 117 137 109" fill={cream} stroke="none" />
          <path
            d="M71 127 87 144 96 132 109 146 120 132 127 140 142 128Q103 180 71 127"
            fill="white"
            stroke="none"
          />
          <path d="m49 144 4-3m103 1 5-3m6 5 4-3" stroke="#ff88af" />
        </g>
        <g data-part="dent" opacity="0" fill="none">
          <path d="M40 95Q87 119 58 164" stroke={cornflower} strokeWidth="13" />
          <path d="M29 114Q65 132 42 153" stroke={snow} strokeWidth="20" />
        </g>
        <circle data-anchor="hurt" cx="58" cy="118" r="0" />
      </g>
      <g data-part="stick">
        <path d="M15 157 24 145 95 187 85 205 17 170Z" fill="#7cd1ee" />
        <path d="M25 150 90 188 82 194 22 161Z" fill="white" stroke="none" />
        <ellipse
          cx="19"
          cy="157"
          rx="7"
          ry="12"
          transform="rotate(26 19 157)"
          fill="#fffef9"
          strokeWidth="3.5"
        />
        <path
          d="M96 167Q117 166 112 185Q123 215 85 213Q76 223 59 214Q37 208 48 192Q43 173 60 174Q76 154 96 167Z"
          fill={lilac}
        />
        <path
          d="M57 177Q75 161 92 170Q106 176 100 189Q84 210 55 194Q46 187 57 177"
          fill="white"
          stroke="none"
        />
        <path d="M64 190Q61 178 69 175M79 188Q76 174 86 173" fill="none" strokeWidth="3" />
        <circle data-anchor="emit" cx="16" cy="157" r="0" />
      </g>
      <g data-part="grains" fill={snow} strokeWidth="3">
        <circle cx="38" cy="69" r="6" />
        <circle cx="117" cy="11" r="4" />
        <circle cx="223" cy="72" r="7" />
        <circle cx="237" cy="89" r="4" />
        <circle cx="28" cy="191" r="5" />
        <circle cx="210" cy="203" r="7" />
        <circle cx="58" cy="211" r="4" />
      </g>
      <g data-part="eraser" opacity="0">
        <path d="M72 57 142 34 160 60 91 86Z" fill="#839ed8" />
        <path d="M91 86 160 60 164 85 95 110Z" fill="#35458a" />
        <path d="M72 57 91 86 95 110 75 87Z" fill="#566caa" />
        <path d="M75 87 95 110 164 85 161 98 93 125 73 101Z" fill="#ffbd43" />
      </g>
    </>
  )
}

const red = '#ec384e',
  gray = '#7e88ab'
export function Paper() {
  return (
    <g data-part="core">
      <g data-part="corner">
        <path d="M131 120 208 45 223 188 175 210 151 183Z" fill="#929ccc" />
        <path d="M111 85 174 29 219 36 222 169 181 146 162 111Z" fill="#f3ebd4" />
        <path d="M144 66 181 32 220 36 237 86 226 79 221 98 206 74 196 98Z" fill="#faf4eb" />
        <path d="M187 46 217 42 229 77 212 67 211 79Z" fill={red} stroke="none" />
      </g>
      <g data-part="rightFold">
        <path
          d="M121 31 176 26Q197 23 205 52L213 166 195 207 137 213 127 175 144 148 125 122 142 107 118 84 130 64Z"
          fill="#fff9e8"
        />
        <path
          d="M183 34 202 57 209 169 196 201 169 206 188 175 178 136 193 121Z"
          fill="#c9cce4"
          stroke="none"
        />
        <path
          d="m143 58 36-3m-34 12 22-2M156 172l18-2m-16 11 24-3m-18 11 19-2"
          fill="none"
          stroke={gray}
          strokeWidth="4"
        />
        <path d="M195 110 180 136 203 156 165 151" fill="none" stroke={gray} strokeWidth="4" />
        <path
          d="M167 84Q199 54 190 87Q178 110 161 104Q147 102 167 84"
          fill="none"
          stroke={red}
          strokeWidth="6"
        />
      </g>
      <g data-part="leftFold">
        <path
          d="M137 33 52 46 55 126 40 144 57 154 69 220 141 213 127 176 145 148 125 122 143 107 119 84 130 64Z"
          fill="#fffdf3"
        />
        <path
          d="M127 36 120 63 102 85 120 110 101 134 121 151 112 175 130 212 139 210 124 175 141 148 124 122 140 107 115 84Z"
          fill="#e8e2d7"
          stroke="none"
        />
        <path d="M69 72 101 68m-30 17 20-2m-19 14 26-4" fill="none" stroke={gray} strokeWidth="4" />
        <path d="m71 164 9 34 34-4m-32-12 19-2" fill="none" stroke={gray} strokeWidth="5" />
        <path d="M69 221 100 173 140 212Z" fill="#f7efe0" />
        <path d="m53 47 29 5-19 22Z" fill="#a3b6d9" stroke="none" />
        <path d="M109 208 92 197 72 220Z" fill="#c6c5d7" stroke="none" />
      </g>
      <g data-part="clip">
        <path d="M88 52C50 9 124-16 114 40" fill="none" strokeWidth="9" />
        <path d="M88 52C50 9 124-16 114 40" fill="none" stroke="#edeef3" strokeWidth="3" />
        <path d="M61 39 123 31 122 58 73 66Z" fill={red} />
        <path d="m70 65 57-8" strokeWidth="8" />
        <path d="m73 45 28-4" stroke="#ffb58f" strokeWidth="5" />
      </g>
      <g data-part="face">
        <path d="M49 94 104 111 172 82Q171 130 116 125L100 136Q51 143 49 94Z" />
        <path d="M59 107 92 116Q62 136 59 107M120 114 160 95Q155 127 120 114" fill="white" stroke="none" />
        <path d="m72 112 5 8m60-12 5 6" stroke={red} strokeWidth="8" />
        <path d="M82 145Q117 151 147 125L135 160 122 155 115 168 103 157 96 166Z" strokeWidth="4" />
        <path d="m101 150 24-7-9 11Z" fill={red} stroke="none" />
      </g>
      <g data-part="nib">
        <path d="M72 150 30 151 8 165 83 184 104 168Z" fill="#ff475a" />
        <path d="M8 165 85 163 27 177Z" fill="#fff4d8" />
        <path d="M8 165 84 162 27 159Z" fill="#ffd573" strokeWidth="3" />
        <path d="M78 147 109 149 118 177 85 188 71 178Z" fill="#fffef5" />
        <path d="m73 176 30-17-15 24Z" fill="#a9afd5" stroke="none" />
        <circle data-anchor="emit" cx="8" cy="165" r="0" />
      </g>
      <g data-part="stamp">
        <path d="M173 172 220 118 228 174 192 191Z" fill="#d8d7e6" />
        <path d="M184 160 230 127 249 176 235 176 224 188 207 172Z" fill="#fff9e9" />
        <path d="m196 161 28-20 15 29-15-3-2 10Z" fill={red} stroke="none" />
        <path d="m202 158 18-11" stroke="#ffd3a5" strokeWidth="3" />
      </g>
      <path
        data-part="creases"
        opacity="0"
        d="M58 64 78 89 62 122M112 58 132 76 158 51M85 180 126 148 132 176 156 196M164 182 151 156 170 141 175 110"
        fill="none"
        strokeWidth="5"
        stroke={gray}
      />
      <circle data-anchor="hurt" cx="74" cy="120" r="0" />
    </g>
  )
}
