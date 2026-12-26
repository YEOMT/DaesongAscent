import { Face } from './Face'

/** Sleeve joints have circular ends under the opposing sleeve. The grip is
 * outside both bones, so that changing the elbow never stretches a hand. */
function Sleeve() {
  const coat = '#ffbf28'
  return (
    <>
      <g data-part="arm">
        <g transform="translate(95 142) rotate(51)">
          <path fill={coat} d="M1-12Q-11-10-10 0T0 13l27 1q14-1 14-14t-13-13Z" />
          <path fill={'#ffe351'} stroke="none" d="M-7-3Q-3-13 5-10l25 1-7 7L3 2Z" />
          <path fill="none" strokeWidth="2.8" d="M18 9l6-8" />
        </g>
      </g>
      <g data-part="forearm">
        <g transform="translate(114 165) rotate(-22)">
          <path fill={coat} d="M-5-11Q-13-6-8 9l8 4 31-3V-12L8-13" />
          <path fill={'#ffdd38'} stroke="none" d="M-4-9 21-10l-6 6L-3 4Z" />
          <path fill="#fffaeb" d="M21-13h12V11H21Z" />
          <path d="M28-11V9" stroke="#e99f48" strokeWidth="2.5" />
        </g>
      </g>
    </>
  )
}
function FountainPen() {
  return (
    <g>
      <path fill="#274477" d="M-27-9H61V9H-27L-31 0Z" />
      <path fill="#5399df" d="M9-9h43V9H9z" />
      <path stroke="#b7f4ff" strokeWidth="3" d="M14-4h31" />
      <path fill="#f1a626" d="M60-8 77-13 107 0 77 14 60 8Z" />
      <path fill="#ffed7c" stroke="none" d="M64-6 77-10 98-1 65 2Z" />
      <path strokeWidth="3" d="M78 0h27" />
      <circle cx="77" r="2.5" />
      <path fill="#ffc724" d="M51-13h10v26H51Z" />
      <path fill="#ff7452" d="M-32-10h8v20h-8Z" />
      <circle data-anchor="emit" cx="107" cy="0" r="0" />
    </g>
  )
}
function PencilCase() {
  return (
    <g data-part="case" opacity="0">
      <path fill="#c6383b" d="M-22-10h23V9h-23q-11-12 0-19Z" />
      <rect fill="#a22c41" x="6" y="-22" width="92" height="48" rx="12" />
      <rect fill="#ff6040" x="6" y="-22" width="83" height="43" rx="12" />
      <path fill="#ff9561" stroke="none" d="M10-7q0-12 11-12h57q7 1 6 9L15 10Z" />
      <path fill="#ffc52a" strokeWidth="3" d="M7-13h81v8H7z" />
      <path stroke="#fff4cb" strokeWidth="3" strokeDasharray="3 6" d="M15-9h63" />
      <path fill="#fff4cb" strokeWidth="3" d="M67-5h8l2 13H64ZM27 2h24v11H27Z" />
      <path strokeWidth="2.6" d="M33 7h12" />
      <circle data-anchor="case" cx="96" cy="16" r="0" />
    </g>
  )
}
function GuardBook() {
  return (
    <g data-part="book" opacity="0">
      <path fill="#3865a4" d="M-7-14 9-20 36-9 65-20 75-13 70 47 35 54-3 45Z" />
      <path fill="#fff1c4" d="M-4-19Q8-29 36-15q21-13 36-7v59L36 50-2 37Z" />
      <g data-part="cover">
        <path fill="#63c9ff" d="M-6-15Q9-21 36-10v63L-4 42Z" />
        <path fill="#3273c0" stroke="none" d="M-3 34 33-7V49L-2 40Z" />
        <path fill="#fed54c" d="M16-6Q23 0 31 0q-1 23-14 30Q4 22 3-1Z" />
        <path fill="#ffffdf" strokeWidth="2.8" d="m17 3 6 9-6 8-6-8Z" />
      </g>
      <path fill="#368cdc" d="M36-10q19-12 39-8l-4 60-35 11Z" />
      <path fill="#67d4ff" stroke="none" d="M40-8 69-16 44 29Z" />
      <path fill="#ff5c3b" strokeWidth="3" d="M42 39h9v25l-5-6-5 5Z" />
      <path fill="#ffd59e" d="M72 9q11-3 11 8l-3 10q-5 9-13 3l-5-10Q59 8 72 9Z" />
      <path strokeWidth="2.5" d="m63 18 9-3m-7 10 7-3" />
    </g>
  )
}
function Sneaker({ rear = false }: { rear?: boolean }) {
  return (
    <g>
      <path fill="#ecfaff" d="M-13-10h22v12h-22z" />
      <path fill={rear ? '#da483b' : '#ff6341'} d="M-15-5H6l12 6q16-2 19 13h-53z" />
      <path fill="#ab3240" stroke="none" d="M-12 0H3l-6 7 20 2-2 4h-28z" />
      <path strokeWidth="3.4" fill="#ffedbd" d="M19 12q2-11 12-8l6 9Z" />
      <path fill="#fffceb" strokeWidth="3.5" d="M-17 10q40 3 54-1l1 8q-6 3-54 1Z" />
      <path stroke="white" strokeWidth="3" d="M5-2 1 3m11-2L8 6" />
    </g>
  )
}

export function Student() {
  return (
    <>
      <g data-part="desk" opacity="0">
        <path fill="#597993" d="M96 184h12v44H96zm125 0h12v44h-12z" />
        <path fill="#ab6348" d="M91 181h145v22H91Z" />
        <path fill="#ffc56a" d="M79 176 101 157h115l26 19v11H79Z" />
        <path stroke="#fff7b2" d="M86 179h149" />
      </g>
      <g data-part="knees">
        <g data-part="backThigh">
          <path fill="#33436e" d="M85 164h36l-30 32-21-3Z" />
          <g data-part="backShin">
            <path fill="#303e65" d="M74 181q14-6 19 12l-14 20-23-11Z" />
            <path fill="#172443" stroke="none" d="M75 185l14 4-14 16-11-3 12-8Z" />
            <g data-part="backFoot">
              <g transform="translate(63 205) rotate(15)">
                <Sneaker rear />
              </g>
            </g>
          </g>
        </g>
        <g data-part="pelvis">
          <path fill="#3f5074" d="m84 158 52 3 14 19-19 14-22-9-14 5-15-15Z" />
          <path fill="#202844" stroke="none" d="M86 170 133 176 115 181 96 186Z" />
        </g>
        <g data-part="shin">
          <path fill="#354974" d="M125 182q13-15 24-5l10 30-26 3-7-16-8-6" />
          <path fill="#233051" stroke="none" d="M142 186l-8 4 11 14-9 2-8-18Z" />
          <g data-part="heel">
            <g transform="translate(146 210)">
              <Sneaker />
            </g>
          </g>
        </g>
      </g>
      <g data-part="torso">
        <g data-part="bag">
          <path fill="#4e86b7" d="M49 113 38 99l7-5 16 12z" />
          <path fill="#152441" d="M40 125q6-28 26-20l33 9-15 68q-6 7-21 4l-42-13z" />
          <path fill="#265284" d="M37 119q3-17 21-16l23 7q10 4 6 21l-15 49q-4 6-13 4l-35-11q-9-3-5-15z" />
          <path fill="#4b81b9" d="M34 128q-1-32 24-24l16 5-9 31z" />
          <path fill="#ffdf81" strokeWidth="3" d="m30 130 7-10 26 9-4 11z" />
          <path fill="#33598c" d="M25 130q3-6 11-3l25 9q6 2 3 12l-8 25-36-11z" />
          <path fill="#f6b537" strokeWidth="3" d="m42 139 1 7 6 3-7 2-4 7-2-8-5-4 7-1z" />
          <path stroke="#91cced" strokeWidth="3" d="m30 133 20 7m-7-27 5-3" />
          <path fill="#f6b538" strokeWidth="3" d="m70 133 6 2-4 11-6-2z" />
        </g>
        <g data-part="rearArm">
          <g transform="translate(130 137)">
            <g transform="rotate(36)">
              <g data-part="farShoulder">
                <path fill="#ee9322" d="M0-12H28q10 5 6 22L0 12Z" />
              </g>
            </g>
            <g data-part="farWrist">
              <path fill="#ffbc83" d="M34-6q4-10 14-6l6 8q7 11-8 17-9 2-18-8Z" />
              <path fill="#faa51f" d="M20 3 33-7l11 18-17 16-14-6" />
              <path strokeWidth="3" fill="#fff7d3" d="M28-4 35-9l12 18-6 5Z" />
              <path d="m43-6 2-3m3 6 2-2" strokeWidth="2" />
            </g>
          </g>
        </g>
        <path fill="#ffbf23" d="M76 127q12-17 38-9 22 5 27 29l-1 23-59 5-6-9Z" />
        <path fill="#dc761f" stroke="none" d="m81 140 53-4-29 15 24 5-45 6Z" />
        <path fill="#ffbe85" d="M103 109h24l-1 19-7 6-17-11Z" />
        <path fill="#fff9e4" d="m102 122 16 10 11-8 11 44-21 2Z" />
        <path fill="#33619a" strokeWidth="3" d="m114 133 12-2 3 8-2 3 11 15-2 9-9-3-5-19-6-4Z" />
        <path fill="#25345c" d="m79 165 60-3 4 10-62 3zM83 118l15 4-13 45-11-7z" />
        <path fill="#ffd641" d="M72 141q-22-16-7-31 11-7 28 2l19 20-9 16Z" />
        <path fill="none" stroke="#fff58e" d="M67 122q-1-8 6-9l10 3" />
        <g data-part="head">
          <path
            fill="#1c294b"
            d="M45 83 27 63l20 4-11-28 16 8Q65 20 103 19L93 7q25 0 40 18l18-12-3 14q21 5 32 23l-12-2 12 29-13 16-76 28-19-7-14 5 1-12-21-6 13-4-24-15Z"
          />
          <path
            fill="#ffd1a1"
            d="M80 54q34-27 81-4l11 42q4 24-24 28l-26 1q-22 0-30-17-18 7-24-11-2-14 16-10Z"
          />
          <path
            fill="#ed9665"
            stroke="none"
            d="M82 77 104 83 101 66l25 10-2-12 19 10-2-12 25 10-6-21-39-13-38 20ZM94 98q6 13 31 19l22 1-26 1q-16 0-27-17Z"
          />
          <path fill="none" stroke="#ba5b50" strokeWidth="3" d="M84 93q-7-9-10-1m10 1-3 4" />
          <g transform="translate(133 88)">
            <Face student />
          </g>
          <path fill="#fff3c8" strokeWidth="2.7" d="m101 103 11-5 4 7-11 5Z" />
          <path fill="none" stroke="#ec875d" strokeWidth="2.7" d="m107 95-3 2m10-3-2 2m49-1-1 2" />
          <g data-part="fringe">
            <path
              fill="#202c50"
              d="M56 70Q69 21 117 28q30-3 59 21l-7 1 12 24-22-14 2 9-26-15 2 14q-17-5-27-17l-6 24-10-9-2 21-12-9-13 3"
            />
            <path
              fill="#354b79"
              stroke="none"
              d="M52 61q7-29 51-36l10 6-3-9q28 0 48 18l-18-4 8 9-29-9-12 6-3-6-21 15 2-9Z"
            />
            <path fill="#657fa6" stroke="none" d="m60 51 12-12 7 2-11 10zm19-14 18-6-8 9zm46-7 12 3-4 3z" />
            <path fill="#ffd34a" strokeWidth="3" d="m60 63 14-9-2 9 11-2-18 14 3-10Z" />
          </g>
        </g>
        <g data-part="nearArm">
          <Sleeve />
          <g data-part="wrist">
            <g transform="translate(149 151)">
              <path fill="#e7925f" d="M-14-9q9-10 20-4L16-4 8 10-11 8Z" />
              <g data-part="pen">
                <g transform="rotate(-28)">
                  <FountainPen />
                </g>
              </g>
              <PencilCase />
              <GuardBook />
              <g data-part="grip">
                <path fill="#ffbe87" d="M-11-4q-5-12 2-14 4-2 8 6 9-7 14 2l4 7q3 16-20 15-10-3-8-16Z" />
                <path fill="#ffd69e" stroke="none" d="M-7-11q0-5 6 4 10-8 14 3L0 1Z" />
                <path fill="none" strokeWidth="2.8" d="M-1-12q7 7 1 9l-6-2M13-9l-6 4m10 2-8 5" />
              </g>
              <g data-part="palm" opacity="0">
                <path fill="#ffc48e" d="M-12-7Q-5-20 6-18l10 4 1 10-6 12-9 6-12-7Z" />
                <path fill="#ffdaae" strokeWidth="3" d="M-8-4Q-1-15 8-9q6 5-4 8L-6 6" />
                <path d="m9-2 7 2M6 4l7 3" strokeWidth="2.5" />
              </g>
              <circle data-anchor="guard" cx="56" cy="10" r="0" />
              <circle data-anchor="fist" cx="14" cy="0" r="0" />
            </g>
          </g>
        </g>
        <circle data-anchor="hurt" cx="121" cy="149" r="0" />
      </g>
      <g data-part="slump" opacity="0">
        <path fill="#e67a29" d="M82 185h161v7H82Z" />
        <path fill="#ffca26" d="M96 170q9-17 42-9l22 15 26-16q40-1 38 19l-20 7h-93q-20 0-15-16Z" />
        <path fill="#fffde2" d="m146 169 6-7 15 16-4 6Zm24-1 8-6 13 16-9 5Z" />
        <path fill="#ffcb91" d="m157 164 12-4 9 12-8 6Z" />
      </g>
      <g data-part="dropped" opacity="0">
        <g transform="translate(116 211) scale(.85)">
          <FountainPen />
        </g>
      </g>
    </>
  )
}
