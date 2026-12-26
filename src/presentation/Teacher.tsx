import { Face } from './Face'
/** The notebook and pen have distinct attachment points. Recorded damage
 * leaves the notebook, whereas grading attacks start at the nib. */
export function Teacher({ ready }: { ready?: boolean }) {
  return (
    <>
      <g data-part="stance">
        <g data-part="frontKnee">
          <path fill="#343554" d="m115 162 38 5-11 19-12 30h-26Z" />
          <path fill="#535678" stroke="none" d="M119 177 111 203l10-6-3-5 10-10Z" />
          <g data-part="frontShoe">
            <path fill="#713140" d="M105 205q13 6 27 1l2 21H85q-1-13 12-13Z" />
            <path fill="#ee9d67" strokeWidth="2.8" d="M99 212q11 1 13 7l-8 1Z" />
            <path strokeWidth="3" d="M88 224h43" />
          </g>
        </g>
        <path fill="#2e2b48" d="m140 175 36-9 9 47h-25Z" />
        <path fill="#434364" stroke="none" d="m164 186 10-8 4 28-6-3Z" />
        <g data-part="backShoe">
          <path fill="#803f48" d="M158 206q12 5 25-1l7 22h-48q-4-10 8-13Z" />
          <path fill="#ee9d67" strokeWidth="2.8" d="M152 212q13-1 14 6l-9 1Z" />
          <path strokeWidth="3" d="M145 224h42" />
        </g>
      </g>
      <g data-part="teacherBody">
        <path fill="#115260" d="M127 106q-18 3-21 27l-9 43 39 5 9-12 6 13 48-8-19-48q-6-22-23-22Z" />
        <path
          fill="#28897c"
          stroke="none"
          d="M116 118q26-15 44-6l17 56-25 7-7-16-13 16-30-3 5-11 23-6-12-2Z"
        />
        <path fill="#fff9e7" d="m113 115 44-6-16 52Z" />
        <path fill="#f35a4a" strokeWidth="3" d="M136 123q-19-11-22-3l1 13 14-3-6 15 12-5 5-11 12 4 1-18Z" />
        <circle fill="#ffcc51" cx="135" cy="126" r="6" strokeWidth="3" />
        <path fill="#eeffad" d="M139 157h4m-32 7 15-2" />
        <g data-part="paperArm">
          <path fill="#237b79" d="M170 114q29-4 36 27l-9 25-33-9Z" />
        </g>
        <circle data-anchor="hurt" cx="118" cy="137" r="0" />
        <g data-part="teacherHead">
          <path fill="#533042" d="M150 40q17-40 47-25 18 8 12 27 18 9 5 25l-31 19z" />
          <path fill="#98524c" stroke="none" d="M164 34q10-22 28-18l10 8-15-4-13 7 22-2-21 14z" />
          <path
            fill="#673644"
            d="M79 57q-4-15 14-22 7-18 36-20 52-4 60 38 12 31-12 47l19 5-17 8q-29-2-34-14l-57-4-12-9z"
          />
          <path fill="#ffd0a1" d="M94 49q27-18 60-5l27 26-13 26q-12 22-47 18-40-4-35-28Z" />
          <path fill="#ee915c" stroke="none" d="m96 67-3 11 30-17 23 15-2-13 18 16 3-17-41-19z" />
          <path fill="#673644" d="M117 32q-11 20-45 24 2 17 20 12 22-5 31-19 16 17 37 20l-3-13 16 24 6-21" />
          <path
            fill="#a75549"
            stroke="none"
            d="M88 55q14-27 42-31l22 3-17 1-11 9-1-8-16 21zM151 37l13 6-4-8 14 13-5 5z"
          />
          <path fill="#d98559" stroke="none" d="m97 48 8-9 5 1-7 8zm14-12 9-7-4 9z" />
          <path fill="#ffb87d" d="M162 80q20-17 18 2 0 13-15 14" />
          <path stroke="#cc694f" strokeWidth="3" d="m167 85 6-4" />
          <circle cx="171" cy="96" r="4" fill="#ffcb45" strokeWidth="3" />
          <g transform="translate(120 83)">
            <Face />
          </g>
          <g data-part="glasses">
            <path
              fill="#fff8bd"
              fillOpacity=".12"
              d="m83 73 31-2q3 28-17 24-15 0-14-22Zm42-2 35-2q2 26-19 25-17 0-16-23Z"
            />
            <path d="m114 77 11-1m36-3 11-2" />
            <path stroke="#fffbe7" strokeWidth="2.6" d="m108 77-4 7m49-8-5 9" />
          </g>
          <path stroke="#eb7f69" strokeWidth="3" d="m142 95 2-2m4 2 3-3" />
          <path fill="#ffca38" strokeWidth="3.5" d="m175 35 9-12 3 13 13 2-10 9 2 12-13-8-10 6 2-11-9-8z" />
          <circle cx="180" cy="41" r="4" stroke="none" fill="#fff290" />
        </g>
        <g data-part="penArm">
          <path fill="#2c9e92" d="M112 119q-12-7-22 4l-15-6-10 28q35 19 51-6" />
          <path fill="#f8f1d7" d="m75 114 14 5-9 32-15-6z" />
          <g data-part="penSleeve">
            <path fill="#e38b60" d="M77 107q-8-7-21-1l-5 8 16 17 9-4Z" />
            <g transform={ready ? 'rotate(13 64 118)' : undefined}>
              <g data-part="redPen">
                <path fill="#b42f3e" d="m24 54 9-4 63 108-13 8-61-99z" />
                <path fill="#f64c47" d="m22 65-5-18 16 8 50 84-13 8z" />
                <path fill="#fff6cc" d="M17 47 11 29l17 11 5 15-16-8z" />
                <path fill="#fa4937" d="m11 29 12 7-9 6z" strokeWidth="3" />
                <path stroke="#ffbeb0" d="m32 65 24 40" strokeWidth="3" />
                <path fill="#ffba29" d="m65 146 20-12 4 9-19 12zM16 53l17-10 6 10-17 11z" strokeWidth="3" />
                <path fill="#fff5bf" d="m47 68 6-2 14 23-6 3z" strokeWidth="3" />
                <circle data-anchor="emit" cx="11" cy="29" r="0" />
              </g>
            </g>
            <path fill="#ffca93" d="M74 108q1-16-10-11l-3 9q-14-2-13 10l5 11q8 13 22 2 7-7-1-21Z" />
            <path fill="none" strokeWidth="2.7" d="m49 118 13-5m-8 12 11-5m-4-14q-1 8 7 7l3-5" />
          </g>
        </g>
        <g data-part="notebook">
          <g data-part="leftPage">
            <path fill="#23456d" d="m123 132 42 14 6 46-48-15z" />
            <path fill="#fff6dc" d="M127 125q21-1 38 15l5 44q-24-17-44-14z" />
            <path fill="#ff6254" stroke="none" d="m136 139 8 7 12-12 2 6-13 15-10-11z" />
            <path stroke="#957569" strokeWidth="3" d="m135 161 18 5" />
          </g>
          <g data-part="rightPage">
            <path fill="#386abc" d="m164 146 64-23-6 57-51 12z" />
            <path fill="#fff7d6" d="M164 141q29-21 57-26l-6 55q-20 0-45 14z" />
            <path fill="#e5bc77" stroke="none" d="m168 142 9-6 4 36-9 8z" />
            <path stroke="#cc5445" strokeWidth="4" d="m182 145 25-8m-25 17 17-4" />
            <path fill="#f74b44" strokeWidth="3" d="m198 163 11-4 1 30-6-4-5 8z" />
          </g>
          <g data-part="backPage" opacity="0">
            <path fill="#21599b" d="M163 142q16-11 58-21l-4 57-46 13Z" />
            <path stroke="#78dfff" d="m177 147 32-12" />
          </g>
          <circle data-anchor="note" cx="190" cy="149" r="0" />
          <path fill="#ffbf83" d="M183 178q-11-15-17-8-8 3-6 10-7 9 8 15 14 4 18-7Z" />
          <path strokeWidth="2.5" d="m160 180 9 5m-3-15 7 7" />
        </g>
        <g fill="#fff8dd" strokeWidth="3.5">
          <path data-part="sheet1" opacity="0" d="M175 138h28v35h-28z" />
          <path data-part="sheet2" opacity="0" d="M142 140h23v34h-23z" />
          <path data-part="sheet3" opacity="0" d="M171 135h24v30h-24z" />
        </g>
      </g>
    </>
  )
}
