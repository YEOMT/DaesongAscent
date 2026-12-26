import { Face } from './Face'

function Cheeks({ sharp = false, tan = false }: { sharp?: boolean; tan?: boolean }) {
  return (
    <>
      <path fill={tan ? '#edaa73' : '#ffd198'} d="M98 44q27-24 63-6l25 30-8 22q-12 27-55 24-45-4-37-40Z" />
      <path
        fill="#ba533c"
        opacity=".32"
        stroke="none"
        d="M88 82q3 33 54 27l13 2-24 1q-43-1-43-30M90 66 104 52 129 64 150 56 174 78 176 59 111 43Z"
      />
      <path fill="#f7b075" d="M162 80q11-17 20-6 6 18-19 20" />
      <path stroke="#bd5a44" fill="none" strokeWidth="3" d="M167 85q2-7 9-4" />
      <path d="m142 93 3-3m4 3 3-4" stroke="#dc6a48" strokeWidth="2.5" />
      <g transform="translate(121 81)">
        <Face sharp={sharp} />
      </g>
    </>
  )
}
function Boots({ wide = 0, color }: { wide?: number; color: string }) {
  return (
    <g data-part="stance">
      {[false, true].map((rear) => (
        <g key={Number(rear)} transform={`translate(${rear ? 176 + wide : 123 - wide} 207)`}>
          <g data-part={rear ? 'backKnee' : 'frontKnee'}>
            <path
              fill={rear ? '#283458' : '#404d73'}
              d={rear ? `M${-38 - wide} -49l34 -1 18 53h-25Z` : `M${-4 + wide}-49l31 2L11 2h-27Z`}
            />
            <path
              fill={rear ? '#47597d' : '#647499'}
              stroke="none"
              d={rear ? 'M-17-33l10 2L7-7 -1-8Z' : 'M-4-17 12-29 4-7H-6Z'}
            />
            <g data-part={rear ? 'backShoe' : 'frontShoe'}>
              <path fill={color} d="M-17-6h29l4 23h-48q-6-8 2-12l10-3Z" />
              <path fill="#fff7d9" d="M-34 11h51v9h-50Z" />
              <path strokeWidth="3.2" stroke="#ffedd3" d="m-18 1 5 4m1-6 5 4" />
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}
function Hand() {
  return (
    <g>
      <path fill="#ffc78a" d="M-14-3q0-11 13-8l5-5q11-1 10 12 8 14-10 18-17-2-18-17Z" />
      <path fill="none" strokeWidth="2.9" d="m-11-4 9 2m-10 6 9 1m2-16Q-4-1 5-4l6-4" />
      <path stroke="#ffedb3" d="M-9-7h3" strokeWidth="3" />
    </g>
  )
}
export function Science({ level = 2, ready }: { level?: number; ready?: boolean }) {
  return (
    <>
      <Boots color="#299597" />
      <g data-part="teacherBody">
        <path fill="#e4feff" d="m128 106 48 2 24 30 16 50-54 4-24-23-13 25-37-8 18-69Z" />
        <path fill="#86bfd9" stroke="none" d="m113 125 16 7-20 51-16-1ZM161 130l19 25 25 29-35 3-20-21Z" />
        <path fill="#226a87" d="m119 108 43-2-22 63Z" />
        <path fill="#8efbcb" d="M107 116l13-8 18 52-28-26 8-5ZM147 157l14-47 17 5-14 14 4 6Z" />
        <path d="M171 160h19v13h-19ZM116 169h3" fill="#c7fdff" strokeWidth="3" />
        <path fill="#ff8c30" strokeWidth="3" d="m175 144 5-1 4 17h-6Z" />
        <g data-part="teacherHead">
          <path
            fill="#1a4356"
            d="M81 80q-16-14-4-25-17-22 4-28 0-21 26-14 14-18 36-1 14-8 26 8 23-3 25 13 23 8 9 31 12 26-11 27-2 26-28 11Z"
          />
          <Cheeks />
          <g data-part="fringe">
            <path
              fill="#233955"
              d="M76 55Q62 34 85 31q0-22 23-15 21-14 35 3 19-12 29 9 19-1 24 10 8 21-6 28l-22 11-6-21q-12 3-19-7-17 17-30 2-12 14-37 4Z"
            />
            <path
              stroke="none"
              fill="#347583"
              d="M77 47q-7-12 14-14 0-20 19-12 20-14 27 3l-24 6-7-5-8 13-11 1Zm65-19q21-12 27 5l-10 2-7-7zm29 10q19-11 20 12l-12-8Z"
            />
            <path fill="none" stroke="#8ed9c6" strokeWidth="3.4" d="M95 30q3-8 8-6m16 1 8-2m59 17 3 5" />
          </g>
          <g data-part="glasses">
            <path fill="#2c8ba2" d="M155 65 194 46l1 16-34 17Z" />
            <path
              stroke="#16354b"
              fill="#75f7ec"
              fillOpacity=".32"
              d="M77 65 96 61l57-3q13-2 13 12v15q-3 18-29 11l-15-7-15 9q-26 4-28-10Z"
            />
            <path stroke="white" fill="none" strokeWidth="3.8" d="m86 83-1-12 10-2m54-3h8l-8 13" />
            <path fill="#ffcd3a" d="M165 65h11v19h-11Z" />
          </g>
        </g>
        <g data-part="paperArm">
          <path fill="#fffdf2" d="M180 118q26 2 22 36l-35 11-6-22 18-4" />
          <path fill="#8fb8d8" d="m175 138 8 26-15 3-9-26Z" />
          <g transform="translate(157 155)">
            <Hand />
          </g>
        </g>
        <g data-part="penArm">
          <path fill="white" d="M116 118q-14-2-19 15l-20 3 3 30q27 3 33-13l7-12" />
          <path fill="#a3cbe0" d="m76 135 12-4 7 35-14 4Z" />
          <g transform={ready ? 'translate(1 -12)' : undefined}>
            <g data-part="vessel">
              <path fill="#ccfdff" d="M27 82h54v75q0 11-12 11H39q-11 0-11-11Z" />
              <g data-part="liquid">
                {level > 0 && (
                  <path
                    fill={level === 2 ? '#ff7235' : '#ffc422'}
                    d={`M31 ${level === 2 ? 105 : 131}q12-7 22 0t24 0V156q0 7-10 7H40q-9 0-9-7Z`}
                  />
                )}
                {level > 0 && <path fill="#fff56d" stroke="none" d="m33 145 30-9-22 10 31-4-38 15Z" />}
              </g>
              <g data-part="foam" opacity={level >= 2 ? 1 : 0}>
                <path
                  fill="#ffe641"
                  d="M35 108q-22-8-12-20-7-14 9-14 2-21 18-11 14-8 15 7 19-4 13 16 15 16-6 21Z"
                />
                <circle cx="67" cy="49" r="8" fill="#ff9d43" />
                <circle cx="33" cy="42" r="5" fill="#fff194" />
                <path stroke="#fffcdc" d="M38 76q0-9 7-7m-16 15h2m33-36h1" />
              </g>
              <path fill="#b9feee" d="M17 80h68v10H26Z" />
              <path strokeWidth="4.2" d="M65 113h15m-15 24h15" />
              <path stroke="white" d="M38 98v40m0 9v6" />
              <g data-part="lid" opacity="0">
                <rect x="20" y="66" width="67" height="18" rx="7" fill="#357282" />
                <path d="M25 72h36" stroke="#80e8c6" />
              </g>
              <circle data-anchor="emit" cx="21" cy="87" r="0" />
              <circle data-anchor="note" cx="54" cy="88" r="0" />
              <g transform="translate(73 155)">
                <Hand />
              </g>
            </g>
          </g>
        </g>
        <circle data-anchor="hurt" cx="121" cy="146" r="0" />
      </g>
    </>
  )
}

export function Technology({ ready }: { ready?: boolean }) {
  return (
    <>
      <Boots color="#9e542b" wide={10} />
      <g data-part="teacherBody">
        <path fill="#ffd045" d="M99 113q-17 9-14 40l15 15h91l24-12q-1-39-33-46l-32-8Z" />
        <path fill="#b95e2c" d="M106 111h14l5 19h41l8-24 14 5-4 19 17 57-111 2 16-59Z" />
        <path fill="#83432c" stroke="none" d="m101 157 25 9 57-21 12 38-97 3Z" />
        <path fill="#ffc64b" strokeWidth="3" d="M121 139h45v24h-45Z" />
        <path strokeDasharray="6 7" stroke="#ffe6a4" strokeWidth="3" d="M102 179h83" />
        <path fill="#9a5a32" d="M134 143h17v10h-17Z" />
        <g data-part="teacherHead">
          <path fill="#432c3c" d="M72 44 78 17q18-4 28 6 8-18 52-12 40 7 37 42l-11 35-29 15-65-18Z" />
          <Cheeks tan sharp />
          <path
            fill="#583037"
            d="M77 56q-7-14-10-36l26 6q39-17 76-4l20 25-19 22-11-3-3-19-27 6 3-10-29 11 1-9Z"
          />
          <path
            fill="#a1553c"
            stroke="none"
            d="M75 29l20 3 41-13-11 9 22-2-26 8 1-6-23 14 4-7-23 4Zm84 1 13 5 7 11-10-6Z"
          />
          <path fill="#31839a" d="m73 54 114-19 3 14L76 67Z" />
          <path fill="#ffcb42" strokeWidth="3.3" d="m151 44-4 13-13 2 6-14Z" />
          <path fill="#ffc54e" d="m174 60 30-31 6 7-30 32Z" />
          <path fill="#b76034" d="M165 74h17v14h-17Z" />
          <path fill="#613842" strokeWidth="3" d="m133 104 15-10 13 5-16 10-22 4-16-4-14-10 7-3 12 8Z" />
          <path d="m85 71 18-5m31-3 16 3" strokeWidth="5.8" />
        </g>
        <g data-part="paperArm">
          <path fill="#ffb777" d="M209 133q26 27-1 39l-19-4 3-31Z" />
          <path fill="#fff6c8" d="m179 139 36-15 8 15-34 16Z" />
          <g data-part="toolbox">
            <path fill="#733638" d="M143 159h84v43h-84Z" />
            <g data-part="toolLid">
              <path fill="#f5712f" d="m143 161-5-18 81-13 8 30Z" />
              <path fill="none" strokeWidth="7" d="m166 138 1-13 25-3 3 13" />
            </g>
            <path fill="#f59a30" d="M140 161h91v14h-91Z" />
            <path fill="#fff5cb" d="M175 162h18v19h-18Z" />
            <path d="M152 190h33" stroke="#f39243" />
            <g transform="translate(217 156)">
              <Hand />
            </g>
          </g>
        </g>
        <g data-part="penArm">
          <path fill="#f2b574" d="m99 129 9 25-44 10-6-25Z" />
          <path fill="#fff2b8" d="M79 125 96 119l13 40-21 6Z" />
          <g transform={ready ? 'rotate(19 62 141)' : undefined}>
            <g data-part="ruler">
              <path fill="#ffbc3e" d="M15 64h23v70h49v23H15Z" />
              <path fill="#da6f30" stroke="none" d="M19 68h6v81h59v5H18Z" />
              {[72, 84, 96, 108, 120, 132, 144].map((y) => (
                <path key={y} strokeWidth="3" d={`M23 ${y}h9`} />
              ))}
              <path stroke="white" strokeWidth="3" d="M19 69v54" />
              <circle data-anchor="emit" cx="16" cy="64" r="0" />
              <g transform="translate(61 141)">
                <Hand />
              </g>
            </g>
          </g>
        </g>
        <circle data-anchor="hurt" cx="117" cy="151" r="0" />
      </g>
    </>
  )
}

export function PE({ ready }: { ready?: boolean }) {
  return (
    <>
      <Boots wide={26} color="#f85445" />
      <g transform={ready ? 'translate(-5 11) rotate(-7 140 168)' : undefined}>
        <g data-part="ponytail">
          <path
            fill="#43264b"
            d="M147 45Q164-2 198 14q24 9 29 55 3 24 21 37l-14-4 5 12q-44-6-42-43-3-24-24-21Z"
          />
          <path fill="#8e4272" stroke="none" d="M165 31q28-40 53 17l-11-9 5 12-21-23 2-6Z" />
          <path fill="#fe6442" d="M157 23h23v33h-23Z" />
        </g>
        <g data-part="teacherBody">
          <path fill="#ea403d" d="M118 106q40-10 60 5l21 57-26 17-73-10-8-28Z" />
          <path fill="#b7253d" stroke="none" d="m179 137 15 28-18 17-59-13 38-8-10-7Z" />
          <path fill="#fff5d7" d="m110 106 29 22 36-26 9 11-41 34-40-30Z" />
          <path d="M140 128v50" strokeWidth="3" />
          <path fill="#192b53" d="m101 164 81 9-6 12-77-9Z" />
          <g data-part="teacherHead">
            <path fill="#352749" d="M84 73Q61 36 112 21q29-16 59 9 23 14 12 58l-37 14Z" />
            <Cheeks tan />
            <path fill="#4a2c52" d="M119 33Q101 54 71 52l18 9-13 9q41-1 60-22l-2 18 19-13 11 23 16-24" />
            <path fill="#945177" stroke="none" d="m91 44 27-19-3 7 34-10-7 10 25 6-15 2-23-5-25 13 6-9Z" />
            <path fill="white" d="M77 45q47-14 104 4v17Q132 40 80 61Z" />
            <path d="M80 54q50-17 100 4" fill="none" stroke="#f45738" />
            <path fill="#fddb54" d="M153 41h10l-7 14h-11Z" strokeWidth="3" />
          </g>
          <g data-part="paperArm">
            <path fill="#cd3c43" d="m168 116 43 34-17 22-39-39" />
            <path d="m180 121 26 21" stroke="#fffbe2" />
            <path fill="#fffdd9" d="M185 162 204 140 215 147 195 173Z" />
            <g transform="translate(213 164)">
              <Hand />
            </g>
          </g>
          <g data-part="whistle">
            <path d="m119 114 9 28 24-34" fill="none" strokeWidth="3" />
            <path fill="#e3ebf5" d="M125 139h22v8h-11q-8 13-15 2Z" />
          </g>
          <g data-part="penArm">
            <path fill="#ff6042" d="M110 119 67 152l13 22 40-27" />
            <path d="m110 125-32 26" stroke="#ffedc9" />
            <path fill="white" d="m69 139 24 22-11 16-24-23Z" />
            <g transform="translate(64 151)">
              <Hand />
            </g>
          </g>
          <g data-part="ball">
            <circle cx="49" cy="118" r="33" fill="#fffbd8" />
            <path fill="#ffbc2a" d="M17 111q26-17 51-18l9 8q-30-1-56 33Z" />
            <path fill="#438bdf" d="M46 108q17 21 10 42l12-6q5-15-9-40Zm1 4q-7 19-24 26l12 9q8-3 20-22Z" />
            <path fill="#1a2748" opacity=".19" stroke="none" d="M78 104q-9 36-54 30 23 31 49 5 12-11 5-35Z" />
            <path stroke="white" strokeWidth="5" d="M25 113q8-9 19-11" />
            <circle data-anchor="emit" cx="49" cy="118" r="0" />
          </g>
          <circle data-anchor="hurt" cx="107" cy="148" r="0" />
        </g>
      </g>
    </>
  )
}

export function Stand({ health = 11 }: { health?: number }) {
  return (
    <>
      <g data-part="foundation">
        <path fill="#416078" d="M37 190h181l15 18-2 14H25v-15Z" />
        <path fill="#9ac2d2" d="M36 190h181l17 17H24Z" />
        <path d="M39 214h30" stroke="#a4dbef" />
      </g>
      {[false, true].map((right) => (
        <g key={Number(right)} transform={right ? 'translate(256 0) scale(-1 1)' : undefined}>
          <g data-part={right ? 'rightBeam' : 'leftBeam'}>
            <path fill="#b84b2d" d="M82 58h30v145H48v-21h13Z" />
            <path fill="#ffb33e" d="M83 58h21L85 199H61Z" />
            <path fill="#ffd169" d="M79 162 152 77l12 20-85 92Z" />
            {[95, 124, 153].map((y) => (
              <path key={y} fill="#2e354a" d={`M${82 - (y - 95) / 7} ${y}l16-7-2 15-16 7Z`} />
            ))}
            <path fill="#667c92" d="M43 178h55v23H43Z" />
            <circle fill="#e0eff1" cx="63" cy="187" r="6" strokeWidth="3" />
          </g>
        </g>
      ))}
      <g data-part="crossbeam">
        <path fill="#db572a" d="m38 64 18-20h148l16 20v21H38Z" />
        <path fill="#ffc842" d="M38 64h182v21H38Z" />
        <path d="M50 70h53m43 0h53" stroke="#fff0bb" />
        <path fill="#496783" d="M109 50h37v40h-37Z" />
        <circle fill="#fff4d6" cx="127" cy="69" r="10" />
        <path strokeWidth="3" d="M122 74l11-11" />
        <g data-part="crack" opacity={health < 11 ? 1 : 0}>
          <path d="M68 56 80 64 70 68 83 81M164 83l15-14-9-4 13-20" fill="none" />
          {health <= 5 && <path d="M65 160 92 170 78 176l12 5M165 103l20 9-10 12" fill="none" />}
        </g>
      </g>
      <circle data-anchor="hurt" cx="87" cy="137" r="0" />
      <circle data-anchor="emit" cx="130" cy="70" r="0" />
    </>
  )
}
