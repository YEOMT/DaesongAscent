function Cover({ right }: { right: boolean }) {
  const part = right ? 'front' : 'back'
  return (
    <g transform={right ? 'translate(256 0) scale(-1 1)' : undefined}>
      <g data-part={part}>
        <path fill="#a52f42" d="M127 73Q70 39 14 54l6 133q56-11 107 23z" />
        <path fill="#fa6444" d="M127 64Q72 29 15 45l7 133q52-8 105 23z" />
        <path fill="#db9063" d="M128 70 24 58l5 115q55-5 99 23z" />
        <g data-part={part + 'Leaf'}>
          <path fill="#ffd88b" d="M127 66Q72 31 23 51l9 115q56-9 95 22z" />
          <path fill="#fff4c5" d="M127 67Q78 25 34 42l5 117q45-9 88 23z" />
          <path
            fill="#dba963"
            stroke="none"
            d="M43 144q43-8 80 29v7q-53-31-81-23M124 68Q89 37 64 43q29 2 48 42l12 3z"
          />
          <path fill="none" stroke="#dfa754" strokeWidth="3" d="M52 61q19 0 32 8M52 71l13 1m-10 62 16 3" />
          <path
            fill="#162545"
            d="M128 210q-17-17-46-26l14-15-13-4-11-28-22-4 10-18-19-6 14-20-3-20 23 6 27-6 26 7z"
          />
          <path fill="#374067" stroke="none" d="M56 75q44 5 67 23l4 22-23-10-30-10 7 11-23-7 9-9z" />
          <path fill="#ff6140" stroke="none" d="m63 84 51 24q-36 38-51-24" />
          <path fill="#ffdc28" stroke="none" d="m66 85 48 23q-38 26-48-23" />
          <path fill="#fff9ac" stroke="none" d="m67 85 47 23-42-10z" />
          <path fill="#161832" d="m91 98 4 16 4-12z" />
          <path fill="#fff4c8" strokeWidth="3" d="M87 126q20 10 41 5v34l-7-16-10 12-10-16-6 2z" />
        </g>
        <path fill="#fbc43c" strokeWidth="3" d="M21 159q11 1 19 20l-18 3z" />
      </g>
    </g>
  )
}

export function Textbook() {
  return (
    <>
      <g data-part="binding">
        <g data-part="ribbon">
          <path fill="#ff6341" d="M115 183q-8 33-56 34l21-15-17-12q30 13 37-10z" />
          <path stroke="#ffad57" strokeWidth="3" fill="none" d="M84 203q13 3 21-8" />
        </g>
        <path fill="#41264c" d="M103 191q22 30 50 0l-7-130q-14 10-41 4z" />
        <g data-part="pages">
          <path
            fill="#fffbde"
            d="m30 25 32-8 4 17-29 10zM175 46l25-23 15 8-19 19zM216 144l24-17-7 34-13 4z"
          />
          <path fill="#ffb845" strokeWidth="3" d="m89 42 11-17 17 10-8 18z" />
        </g>
        <Cover right={false} />
        <Cover right />
        <path fill="#ffbf41" d="m108 177 19 8 19-8-4 17-15 8-15-8z" />
        <path fill="#f24938" d="M109 70q16-11 25-25l2 16 14 7-20 26z" />
        <path fill="#ffe156" strokeWidth="3" d="m121 69 9-8 7 9-7 11z" />
        <path fill="#ffd857" d="M151 181q-4 36 17 52l-2-16 21 2q-21-13-20-41z" />
        <path fill="#f1a55d" d="m199 38 20 24-27-1z" />
        <path fill="#fff4c5" d="m41 151-8-31 27 20z" />
        <path fill="#ff6a58" strokeWidth="3" d="m122 124 5-8 6 8-6 7z" />
        <path stroke="#fff6cd" d="m22 91 2 28m156-70 18-5" strokeWidth="3" />
        <circle data-anchor="second" cx="232" cy="133" r="0" />
        <circle data-anchor="emit" cx="19" cy="121" r="0" />
      </g>
      <g data-part="shut" opacity="0">
        <path fill="#b62a35" d="M46 176h167v46H47q-21-15-1-46Z" />
        <path fill="#fff5c8" d="M49 180h164v34H48q-12-18 1-34Z" />
        <path d="M78 190h118m-72 12h48" stroke="#dfae64" strokeWidth="3" />
        <path fill="#ff6049" d="m38 180 24-28h165l-13 30Z" />
        <path fill="#ffcc48" d="M103 198h32l-17 38-6-13-27 8Z" />
      </g>
      <circle data-anchor="hurt" cx="84" cy="151" r="0" />
    </>
  )
}

function Wheel({ back = false }: { back?: boolean }) {
  return (
    <g transform={back ? 'translate(202 201) scale(.84)' : 'translate(62 196)'}>
      <g data-part={back ? 'backWheel' : 'frontWheel'}>
        <circle r="34" fill="#242e47" />
        <path stroke="#5b6486" strokeWidth="6" fill="none" d="M-29 0q2-24 27-29M28 2q-2 23-25 26" />
        <circle r="22" fill="#ff6447" />
        <circle r="12" fill="#ffcf39" />
        <path fill="none" d="M0-12v-7M0 12v7m12-19h8m-32 0h-8" />
        <circle r="4" fill="white" />
        <circle data-anchor={back ? 'second' : 'emit'} cx="0" cy="0" r="0" />
      </g>
    </g>
  )
}

export function Scooter({
  weak,
  charge,
  ready,
  fallen,
}: {
  weak?: boolean
  charge?: boolean
  ready?: boolean
  fallen?: boolean
}) {
  return (
    <>
      <g transform={fallen ? 'rotate(23 120 220) translate(4 -15)' : undefined}>
        <g data-part="engine">
          <g data-part="fire" opacity={weak || fallen ? 0 : 1}>
            <path fill="#fc5033" d="M125 175q20-26 57-31l-17 19q46-9 68-38-2 29-22 45l32-4q-28 32-55 24z" />
            <path fill="#ffca2a" stroke="none" d="m160 177 56-29-18 24 22 3-36 10z" />
          </g>
          <Wheel back />
          <g transform={charge || ready ? 'translate(-2 6)' : undefined}>
            <g data-part="deck">
              <path fill="#173351" d="M69 182h101l17-17 26 3 4 9-24-1-7 23H76z" />
              <path fill="#ff6c3e" d="m68 169 14 13h77q24-41 65-14l-5 7q-27-12-50 18H77z" />
              <path fill="#ffdf3a" strokeWidth="2" d="m128 169-22 17h16l-6 12 31-19-15 2 6-12z" />
              <g data-part="stem">
                <path data-part="cable" d="M88 80Q174 86 157 123q-7 15-32 18" fill="none" />
                <path fill="#4b7092" d="M85 63h23L75 183H54z" />
                <path fill="#eedfc1" stroke="none" d="M86 85h6l-23 89h-6z" />
                <path fill="#ffbd29" d="m78 95 24 6-6 23-24-6zM64 142l21 7-9 32-21-5z" />
                <path fill="none" strokeWidth="3" d="m77 108 20 6m-22-11 20 6" />
                <g transform={weak ? 'rotate(-17 80 180)' : ready ? 'rotate(6 80 180)' : undefined}>
                  <g data-part="handle">
                    <path d="M42 49 98 69l64-34" fill="none" strokeWidth="14" />
                    <path d="M42 48 98 68l64-34" fill="none" strokeWidth="6" stroke="#7395a6" />
                    <path fill="#fc6031" d="m18 54 8-22 42 14-7 23zM136 31l42-19 11 23-44 19z" />
                    <path fill="none" strokeWidth="3" d="m33 37-6 18m14-15-6 18m128-39 8 19m-17-15 8 20" />
                    <path fill="#ffcd36" d="M102 56q-6-26 15-30t17 18z" />
                    <path fill="#f65232" d="m40 58 20-10 20 7 25-12 40 7-6 18-18 27-25 12-35-1-19-14z" />
                    <path fill="#24283d" d="m37 63 46 13 47-22-12 34-26 15-34-6z" />
                    <path
                      fill="#ffcc22"
                      stroke="none"
                      d="m46 70 30 10q-20 21-30-10m43 11 32-16q-12 31-32 16"
                    />
                    <path fill="white" stroke="none" d="m66 92 18 2 11-2-7 8-5-5-5 5-4-6-3 3z" />
                    <path fill="#f85335" d="M130 57q39 15 66-3l-17 20 36-1q-26 23-76 6l-18-6z" />
                    <path fill="#ffcc3b" stroke="none" d="M137 66q30 5 43-1l-9 10-20-1z" />
                    <path stroke="#ffda91" strokeWidth="3" d="m94 54 10-5 15 2" />
                  </g>
                </g>
              </g>
            </g>
          </g>
          <g
            transform={
              weak ? 'translate(18 0) skewX(-15)' : charge ? 'translate(0 22) scale(1 .9)' : undefined
            }
          >
            <Wheel />
          </g>
          <path fill="#fe5136" d="M23 184q15-41 58-29l13 20q-37-26-71 9Z" />
          <path fill="#42557e" d="m79 163-9 36q-15 11-16-4l12-37z" />
          <circle fill="white" cx="62" cy="194" r="4" strokeWidth="3" />
        </g>
      </g>
      <circle data-anchor="hurt" cx="75" cy="157" r="0" />
    </>
  )
}

export function Speaker({ linked, ready }: { linked?: boolean; ready?: boolean }) {
  return (
    <>
      <g data-part="wire">
        <path strokeWidth="10" fill="none" d="M181 126q67-23 51 46t-49 8q-14-14 3-56t23-53" />
        <path fill="#546783" d="m193 77 8-23 23 10-10 20z" />
        <path strokeWidth="6" d="m209 57 5-13m6 16 5-12" />
        <g data-part="signal" opacity={linked ? 1 : 0}>
          <path stroke="#ffe238" strokeWidth="5" d="m198 67 14 5" />
          <path
            stroke="#77ffdb"
            strokeDasharray="12 17"
            strokeWidth="4"
            fill="none"
            d="M212 78q-37 46-29 99t36 26q31-43 7-78l-38 4"
          />
        </g>
      </g>
      <g data-part="base" fill="#28354c">
        <path d="m56 205 130-5-8 25-105 5z" />
        <path stroke="#547588" d="m75 220 24-1" />
      </g>
      <g data-part="cabinet">
        <path fill="#667c97" d="m36 61 56-31 98-8q14-1 15 16l8 143q1 16-10 20l-42 14L66 95z" />
        <path fill="#343654" d="m143 57 61-24 9 155-7 10-43 16z" />
        <path fill="#a1bfcc" stroke="none" d="m48 59 47-26 94-8-48 25z" />
        <path fill="#262442" stroke="#646782" strokeWidth="5" d="m170 83 23-9m-22 22 23-9m-22 22 23-9" />
        <path fill="#ffca37" d="m178 145 12-20 10 3-10 13 11-3-16 29 2-16-9 4z" />
        <path fill="#514f81" d="M34 72q-3-17 13-18l91-7q17-1 18 17l11 133q1 14-13 16l-92 6q-17 1-17-14z" />
        <path fill="#272844" d="m46 68 99-7 11 139-98 7z" />
        <path fill="#16172f" d="m56 74 81-6 2 28-80 7z" />
        <g data-part="led">
          <path
            stroke="#ff613b"
            strokeWidth="7"
            fill="none"
            strokeLinecap="square"
            d="m64 81 23 8m18-1 24-12"
          />
          <circle fill="#67f4da" cx="144" cy="196" r="5" strokeWidth="2" />
        </g>
        <path fill="#ffb432" strokeWidth="3" d="m98 41 29-6 14 28-30 2z" />
        <path stroke="#f99440" strokeWidth="3" d="m109 44 15-2" />
        <g transform={ready ? 'translate(12 0)' : undefined}>
          <g data-part="cone">
            <circle cx="98" cy="151" r="47" fill="#b2b9d0" />
            <circle cx="96" cy="151" r="41" fill="#2e324b" />
            <circle cx="94" cy="151" r="34" fill="#ff7b44" />
            <path fill="#ffb645" stroke="none" d="M63 149q7-37 47-25l-18 22 30 15q-10 19-28 20z" />
            <path fill="#2e324b" d="m112 119-14 18 15 2-5 10 19-6-13-4 4-7-9 1z" />
            <circle cx="88" cy="151" r="20" fill="#363263" />
            <path stroke="#67f4da" strokeWidth="5" fill="none" d="M75 150q6-17 22-10" />
            <path d="m57 136 5-9M119 184l11-10" stroke="white" strokeWidth="3" />
            <circle data-anchor="emit" cx="88" cy="151" r="0" />
          </g>
        </g>
        <path fill="#ffa12e" d="M39 181q2 22 21 22l2 16q-23 4-21-13z" />
      </g>
      <circle data-anchor="hurt" cx="92" cy="144" r="0" />
    </>
  )
}
