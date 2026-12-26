// The moving parts use stage coordinates, so collision and emission markers
// remain on their painted surfaces throughout the pose.
export function Sign() {
  return (
    <g data-part="core">
      <g data-part="trim">
        <path fill="#ea4444" d="m178 53 23-21 11 8 26-13-6 18 13 13-27 4-17-6-9 24z" />
        <path stroke="none" fill="#ffb642" d="m199 41 15 5 18-11-5 13 10 7-19 1z" />
      </g>
      <path fill="none" strokeWidth="17" d="m118 172-26 33m46-35 31 36m19-73 36 20-2-37" />
      <path
        fill="#327779"
        d="m95 199-15 4q-21-3-26 13l2 8 49 1 5-12zM160 199l20-4 5 11q17 0 19 17h-53l-1-9z"
      />
      <path strokeWidth="3" fill="#f9f8de" d="m54 217 53 1-1 9-53-2zm96 0h54v9h-54z" />
      <path strokeWidth="3" stroke="white" d="m80 204 3 6m6-8 3 6m73-4 10-3m-8 9 10-3" />
      <path fill="#eb9842" d="m99 128 55-3-11 20 4 49-31 1-4-48z" />
      <path fill="#ffcc6e" strokeWidth="3" d="m118 159 13-1 2 36-13-1z" />
      <circle cx="182" cy="162" r="16" fill="#ffb139" />
      <path fill="#176875" d="m24 58 14-11 152-20 16 11 3 112-18 11-143 18-14-10z" />
      <path fill="#34c5ae" d="m24 58 165-20 5 121-156 13z" />
      <path fill="#fffde4" strokeWidth="3" d="M36 67 178 50l5 97-135 13z" />
      <path fill="#fbe4b0" stroke="none" d="m41 76 135-24 1 9-130 24 6 69-5 3z" />
      <path fill="#f75447" strokeWidth="3" d="m33 56 29-14 5 13-29 16zm121 95 28-20 9 12-26 22z" />
      <path fill="#ffcb38" strokeWidth="3" d="m71 50 6-31 15 11 19-18 15 18 12-8-1 21z" />
      <path fill="#fff5c8" stroke="none" d="m91 40 17-20 8 12-10-5z" />
      <path strokeWidth="3" d="m198 55 2 38m1 15v6" />
      <g data-part="face">
        <path fill="#1b3046" d="m49 85 44 13-21 15-19-8zm61 12 56-33-5 32-39 13z" />
        <path stroke="none" fill="#ffbe27" d="m56 92 26 7-10 8-13-5zm65 6 37-23-5 16-27 12z" />
        <path strokeWidth="3" fill="#bd3b4a" d="m79 123 64-13q0 27-29 31-23 4-35-18z" />
        <path fill="#fff" strokeWidth="2" d="m81 122 60-11-5 10-45 9z" />
        <path stroke="#ed7559" strokeWidth="4" d="m62 119-4 6m12-6-4 5m86-13-4 6m13-7-4 6" />
        <circle data-anchor="hurt" cx="102" cy="98" r="0" />
      </g>
      <path fill="#fff7d6" d="m213 135-5-18q-9-17 4-20 1-11 12-8 9-6 15 9 7 4 3 17l-10 16z" />
      <path fill="#39c8b2" d="m208 126 29-2-1 13-26 3z" />
      <path strokeWidth="3" fill="none" d="m212 97 13 3q9 7-9 11l3 9m5-30 5 9m10-1-2 8" />
      <g data-part="tool">
        <path fill="none" strokeWidth="12" d="m91 145-18 22-24-3" />
        <path fill="#36758a" d="m37 150 18-3 8 44-17 1z" />
        <path fill="#fff6dc" d="m60 159q-19-6-24 1-9 18 4 25l16 2 12-8q8-21-8-20z" />
        <path fill="none" strokeWidth="3" d="m59 159-5 9 11 6m-28-7 9 2m-10 6 9 2" />
        <path fill="#ffba27" d="m46 132 23 3 1 23H47z" />
        <path fill="#fffae8" d="m19 117 37 18-1 22-41 17z" />
        <path fill="#f4a645" stroke="none" d="m25 150 28-5v10l-31 14z" />
        <ellipse cx="17" cy="145" rx="12" ry="30" fill="#fb5446" />
        <ellipse cx="15" cy="145" rx="5" ry="18" strokeWidth="2" />
        <circle data-anchor="emit" cx="6" cy="145" r="0" />
        <circle data-anchor="guard" cx="48" cy="142" r="0" />
      </g>
    </g>
  )
}

export function Hornet() {
  return (
    <g data-part="core">
      <g data-part="trim">
        <path fill="#addef2" d="M143 110Q74 44 105 22q31-24 39 42l8 37z" />
        <path fill="none" stroke="#effcff" strokeWidth="5" d="M113 31q-9 10 0 27" />
        <path fill="#cefcff" d="M134 112q39-98 89-82 35 14-6 53-23 19-83 29z" />
        <path fill="#85c8eb" stroke="none" d="m142 108 62-44 28-16-26 24 14 4q-9 12-40 21z" />
        <path
          stroke="#4383aa"
          strokeWidth="3"
          fill="none"
          d="m146 104 57-43 10-20m-10 20 23 7m-49 13 3-21m-3 21 27 4"
        />
        <path stroke="#fff" strokeWidth="6" fill="none" d="M180 58q24-28 42-18" />
      </g>
      <path fill="none" strokeWidth="10" d="m147 137 9 29-9 18m-24-56-11 39-20 8" />
      <g data-part="tool">
        <path fill="#354064" d="M144 183 45 203l64-46z" />
        <path fill="#9ca7c9" stroke="none" d="m100 173 25 4-64 19z" />
        <path fill="#ffa224" d="M148 107q51-27 72 11 35 65-94 71l-17-25q40-12 39-57z" />
        <path fill="#e65c25" stroke="none" d="M126 184q82-19 90-65 37 62-90 65" />
        <path
          fill="#222740"
          strokeWidth="3"
          d="M183 99q20 21 42 31-1 10-2 13-38-13-56-42zm-18 26q22 29 46 37l-14 10q-22-7-45-37zm-32 28q11 20 32 31l-23 3q-12-7-22-27z"
        />
        <path stroke="#fff06a" strokeWidth="5" fill="none" d="m199 104 8 5m-24 30 11 10m-37 11 13 10" />
        <circle data-anchor="emit" cx="46" cy="203" r="0" />
      </g>
      <path fill="#252942" d="M101 94q42-26 67 8l12 33-11-4-12 19-8-8-12 13-39-8z" />
      <path fill="#424869" stroke="none" d="m121 100 20-14 19 9 6 14-12-8-11-1-1 10z" />
      <g data-part="face">
        <path strokeWidth="6" fill="none" d="M73 65Q55 29 29 44m73 18q12-40 55-38" />
        <path fill="#ff9532" d="m16 47 10-11 13 5-9 14zm129-25 14-9 10 9-18 10z" />
        <path
          fill="#ffad1d"
          d="M43 67Q79 30 131 63l13 20 13 4-11 13 3 24-13-2-25 22-47 4-31-22-3-25-12-26 21 4z"
        />
        <path fill="#ffe348" stroke="none" d="M44 82q8-22 48-27l-9 10 34 6-22 16-18 37-7-29z" />
        <path
          fill="#252945"
          d="M61 56q17-8 33-3L73 78zM20 77l42 21-6 29-21-8zM81 101l57-32-1 29q-8 32-51 27z"
        />
        <path fill="#ee3c34" stroke="none" d="m88 103 44-26q-2 42-43 43zM30 87l27 14-5 18q-15-4-22-32" />
        <path fill="#ffdf5f" stroke="none" d="m90 105 34-21q-3 12-32 30zm-56-13 19 11-2 6z" />
        <path stroke="#fff" strokeWidth="4" d="m110 101 9-6m-75 7 4 2" />
        <path fill="#272844" d="m45 125 26 6 25-6 15 10-24 25-9-18-11 18z" />
        <path fill="#fff4cd" strokeWidth="3" d="m38 123 33 11-20 27 1-20zm39 12 36-9-3 14-24 21 4-19z" />
        <path fill="#ff702d" strokeWidth="3" d="m63 113 10-7 9 11-12 8z" />
        <circle data-anchor="hurt" cx="90" cy="95" r="0" />
        <circle data-anchor="guard" cx="42" cy="123" r="0" />
      </g>
      <path fill="none" strokeWidth="10" d="m158 118-15 30-24 11-7 14m55-51 17 24-15 14" />
      <path fill="#ffb023" strokeWidth="3" d="m145 131 9 8-9 15-13-1zm33 1 13 11-8 7-12-14z" />
    </g>
  )
}

export function Senior() {
  return (
    <g data-part="core">
      <g data-part="trim">
        <path fill="#a047b5" d="m169 132 63-1-13 15 17 11-61 4z" />
        <path fill="#45ded4" d="m159 148 68 19-15 7 4 14-60-26z" />
        <path stroke="#ffc9ee" d="m184 142 19-1m6 0h2" />
      </g>
      <path fill="#394367" d="m98 153 62 4 40 50-24 10-41-27-27 26-30-7z" />
      <path fill="#212744" stroke="none" d="m106 159 52 7 30 37-46-24 2-4-26 7-16 22-14-2z" />
      <path fill="none" stroke="#6477a6" strokeWidth="4" d="m89 197 9-21m69 4 9 10" />
      <path fill="#f6f6dc" d="m81 197 31 10-4 20H43q-2-16 24-16zm87 9 25-12 14 8q15 1 17 17l-44 9z" />
      <path fill="#13bdbe" strokeWidth="3" d="m57 213 24-12 25 11-1 9-32-1zm123-8 17-8 11 12 11 2-34 10z" />
      <path
        stroke="#161e38"
        strokeWidth="3"
        fill="none"
        d="M44 220h62m-27-10 3-6m6 8 3-5m88 16 43-9m-29-8-2-6"
      />
      <path fill="#f5a77c" d="M190 138q24 18 19 35-13 13-24 4l-1-21z" />
      <path fill="#f4f1f5" d="M97 117q37-23 77-7 29 5 39 40l-28 16-14-16 5 31-96-11z" />
      <path fill="#7840a6" d="M104 119q25-8 50-15l24-2 21 24-23 16 11 32-51-1-13-30-26 27-20-6z" />
      <path
        fill="#39356d"
        stroke="none"
        d="m175 111 17 15-22 8 8 32-36 3-10-24 23-8zM84 161l17-27 7 12-13 17z"
      />
      <path strokeWidth="3" fill="#70fbe0" d="m168 121 14 4-14 7 2 24-18 4-7-5 13-6-1-18z" />
      <path stroke="#fff0bf" fill="none" strokeWidth="3" d="m113 130-9 21m33-21 6 24" />
      <path fill="#b757bb" d="M90 111q33-13 69-7l34-19 5 27-21 18-48 8z" />
      <g data-part="face">
        <path
          fill="#222744"
          d="M71 87Q37 61 47 32l14 13 3-30 22 14q32-25 66-11l21-7-5 13q29 13 31 42l13 7-18 9 8 20-29 2-13 11-53-7z"
        />
        <path fill="#ffc589" d="M76 54Q94 23 158 61l11 35-26 17q-14 18-48 10-31-6-26-32l-9-8 11-7z" />
        <path fill="#f39766" stroke="none" d="M71 72 98 64l11 22 28-10-2 18 23 7-25 12 13-18-2-33-49-14z" />
        <path stroke="none" fill="#ffffe5" d="m72 84 19 6-7 12-11-7zm32 8 32-10q2 26-28 15z" />
        <path fill="none" strokeWidth="5" d="m69 81 20 5m15 2 31-13" />
        <path strokeWidth="8" d="m79 88 1 6m33-6v7" />
        <path stroke="#fff" strokeWidth="3" d="M81 90h.1m34 0h.1" />
        <path stroke="#ee835a" strokeWidth="3" d="m130 99-3 4m9-6-3 4" />
        <path fill="#fff6d0" strokeWidth="3" d="m85 108 29-5q-8 17-29 5z" />
        <path
          fill="#29264e"
          d="M55 40 77 29q74-28 106 16l-6 33-25-9-8 9-6-27-28 25 2-15-22 12 2-17-39 12 14-11z"
        />
        <path
          fill="#aa4aaa"
          stroke="none"
          d="M52 39 68 46l2-20 14 12 31-17 29 4-30 9 13 6-30 12 5-12-32 13 9-9z"
        />
        <path stroke="#fb93cf" strokeWidth="4" d="m77 39 12-5m4 7 14-7" />
        <path strokeWidth="12" fill="none" d="M111 17q58-6 63 63" />
        <path strokeWidth="5" stroke="#81e8e9" fill="none" d="M111 16q57-6 62 60" />
        <ellipse cx="165" cy="88" rx="23" ry="27" fill="#567ea0" />
        <ellipse cx="170" cy="88" rx="20" ry="24" fill="#21bdb8" />
        <ellipse cx="171" cy="88" rx="12" ry="15" fill="#2e3e64" strokeWidth="3" />
        <path fill="none" stroke="#82f6d8" strokeWidth="3" d="M165 89h3l2-8 3 14 2-8h3" />
        <path stroke="#fff" fill="none" strokeWidth="3" d="M158 80q2-9 12-10" />
        <circle data-anchor="hurt" cx="113" cy="93" r="0" />
      </g>
      <g data-part="tool">
        <path fill="#9c4db0" d="M89 124q22 5 12 30-13 18-28 11l-19-12 8-31z" />
        <path fill="#4c347f" stroke="none" d="m61 149 25 4 15-10-9 17-18 3z" />
        <path fill="#faf0ff" d="m61 119 14 3-7 39-19-4z" />
        <path fill="#ffd19f" d="m19 132 5-13 31-7q15 9 6 36-7 13-28 5l-12-7z" />
        <path fill="#10c7be" strokeWidth="3" d="m20 133 8-9 12 2 18-9q9 14 0 32l-19 1-2-11z" />
        <path fill="#f3a570" strokeWidth="3" d="m32 140 12-3q15-5 12 7l-14 10-9-1z" />
        <path strokeWidth="3" d="m34 118 1 7m9-9 1 7m-24 17 6 2" />
        <circle data-anchor="emit" cx="20" cy="136" r="0" />
        <circle data-anchor="guard" cx="47" cy="140" r="0" />
      </g>
    </g>
  )
}

function Tyre({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 30})`}>
      <ellipse rx="22" ry="30" fill="#222642" />
      <ellipse cx="6" rx="16" ry="25" fill="#4e6485" />
      <ellipse cx="8" rx="11" ry="18" fill="#cfe1f3" strokeWidth="3" />
      <path strokeWidth="3" fill="none" d="M8-17v33M-2-8 17 8m0-16L0 8" />
      <ellipse cx="8" rx="5" ry="7" fill="#ffae37" strokeWidth="3" />
    </g>
  )
}

export function Taxi() {
  return (
    <g data-part="core">
      <path fill="#fe7440" d="m205 126 40-29-15 28 18-3-13 23-30 11z" />
      <path fill="#ffe947" stroke="none" d="m211 136 22-23-11 21 16-5-9 11-20 8z" />
      <path d="M30 145 207 119l20 46-31 28-147 17q-18-1-19-28z" />
      <Tyre x={52} y={191} r={28} />
      <Tyre x={210} y={163} r={29} />
      <path
        fill="#ffab1c"
        d="M15 151q4-25 31-38l25-45q4-9 25-11l65-4q24 0 42 50l25 4 6 45-8 5q-16-37-35 4l-1 17-56 25-105-16z"
      />
      <path fill="#ffde45" d="m39 120 42-58 80-8-19 61-31 24-84 4z" />
      <path fill="#234264" d="m51 115 32-47 60-5-10 52zm96-2 9-47q21-1 37 38z" />
      <path
        fill="#6bbbe0"
        stroke="none"
        d="m58 111 27-39 48-4-28 11-28 32zm27 1 30-39 15-1-30 39zm71-17 4-23q11 1 16 15z"
      />
      <path fill="none" strokeWidth="3" stroke="#f9f8dc" d="m86 79 32-3m40 13 4-12" />
      <path fill="#121c34" strokeWidth="3" d="m163 65 12 42-6 2-10-44z" />
      <g data-part="trim">
        <path fill="#fff4b5" d="m96 57 5-21q2-7 13-8l31-2 11 27z" />
        <path fill="#f38315" d="m140 28 11 6 12 20-17 1z" />
        <path stroke="none" d="m104 42 9-1v8l-9 1zm9-8h8v7h-8zm8 7h8v7h-8zm8-8h8v8h-8z" />
      </g>
      <path fill="#ee7123" stroke="none" d="m157 122 68-11-14 18-25 32-4 14-47 19z" />
      <path
        strokeWidth="3"
        d="m160 130 9-2v8l-9 3zm9 6 9-2v8l-9 3zm9-10 10-3v8l-10 3zm10 5 10-3v8l-10 3zm10-11 10-2v8l-10 2z"
      />
      <path fill="#ffd32c" d="M15 145q1-17 31-30l89-2 13 16-12 27-114 8z" />
      <path stroke="#fff5ae" fill="none" d="m30 132 19-10 50-2" />
      <path fill="#ffbf2e" d="m137 119 20-10q16-2 9 13l-19 6zm-91-9-10-8q-17 1-9 12l11 5z" />
      <g data-part="face">
        <path d="m17 129 37 16-19 15-20-12zm56 15 55-21-9 28-36 8z" />
        <path fill="#ff683e" stroke="none" d="m20 135 26 11-11 9-15-10zm60 11 41-16-5 17-31 8z" />
        <path fill="#fffcbe" stroke="none" d="m21 136 23 10-10 4-13-8zm60 10 38-15-12 13-21 7z" />
        <circle data-anchor="hurt" cx="92" cy="137" r="0" />
      </g>
      <Tyre x={137} y={193} r={37} />
      <path fill="#ffbf20" d="m109 174 9-27 27-12 20 7 9 22-10 5q-20-36-42 5z" />
      <g data-part="tool">
        <path fill="#546587" d="m18 151 36 10 56-9 13 17-6 36-96-15-10-15z" />
        <path fill="#18203e" d="m22 158 34 9 45-7-14 27-51-6z" />
        <path fill="#ffffdb" strokeWidth="2" d="m26 159 29 8 44-6-11 15-5-9-12 15-6-12-10 12-7-12-8 6z" />
        <path fill="#ffcf25" d="m7 173 112 16-8 16-96-16z" />
        <path fill="#fff4c0" strokeWidth="3" d="m32 179 37 6-2 12-37-6z" />
        <circle data-anchor="emit" cx="9" cy="174" r="0" />
        <circle data-anchor="guard" cx="49" cy="165" r="0" />
      </g>
    </g>
  )
}

export function Hustler() {
  return (
    <g data-part="core">
      <path fill="#36364f" d="M83 154h99l21 54-39 10-26-23-23 18-51-8z" />
      <path stroke="none" fill="#25243f" d="M83 176q71 11 102-5l9 29-39-16-24 6-16 11 2-16-38 12z" />
      <path fill="#8d3a3d" d="m68 194 48 7-4 26-76-2q-2-17 30-17zm95 9 35-12 10 14q20 1 21 19l-64 3z" />
      <path fill="#f9ce7d" strokeWidth="3" d="m36 217 76 2-2 9-75-2zm128 1 65-2 1 9-65 2z" />
      <path fill="none" stroke="#ffaf59" strokeWidth="4" d="m67 211 11-5m0 7 11-5m92-4 12-5m-4 9 10-4" />
      <path fill="#e34b42" d="M52 168q-22-40 19-60 27-18 92-10 47-1 62 40l-11 37-40 1-75-6z" />
      <path fill="#fcdca7" d="M58 138q-22 42 12 41l25-11 4-27z" />
      <path fill="#155b65" d="M82 113q38-29 88-2 14 18 19 65l-65 13-54-13z" />
      <path fill="#0b3d50" stroke="none" d="m83 128 15 35 40 10 35-45 12 45-57 11-55-11z" />
      <path fill="#fff5d1" d="m82 107 62 2-27 52z" />
      <path fill="#d84445" strokeWidth="3" d="m96 123 17-2 15 1-4 13-12-6-10 6z" />
      <path fill="none" strokeWidth="3" stroke="#f6bc52" d="m78 172 46 10 52-10m-58-14 6 23" />
      <circle cx="125" cy="169" r="4" fill="#fcbd57" strokeWidth="2" />
      <g data-part="face">
        <path fill="#19223d" d="M67 76 42 58l14-1Q22 15 85 13l49 11q63-4 51 65l-27 11z" />
        <path
          fill="#414363"
          stroke="none"
          d="M50 38q-2-25 42-21l49 14-28 7 9-7-40-4-13 3 11-8-20 8zM141 31q25 3 32 16l-23-7z"
        />
        <path fill="#eca16c" d="M69 61q45 4 60-15l19 4 10 22q14-17 26 0 4 21-23 24l-9 18-50 5-38-13-5-23z" />
        <path fill="#ffbf86" stroke="none" d="m69 66 61-13-12 18-23 7-2 16 30 3 4 15-51-6-13-14z" />
        <path fill="#60344d" d="m58 80-8-12 34 1 10 6 13-10 41-3-10 24-23 6-13-11h-9L76 92l-13-1z" />
        <path stroke="#fdc0aa" strokeWidth="3" d="m62 74 11 9m-2-9 7 7m37-10 11 12m-3-13 7 8" />
        <path fill="#a44b41" strokeWidth="3" d="m91 81-8 12 17 1z" />
        <path fill="white" strokeWidth="3" d="m78 101 43-5q-9 20-43 5z" />
        <path strokeWidth="3" d="m110 106-1-8" />
        <path stroke="#be674d" strokeWidth="2" d="m127 101-1 3m6-5-1 3m5 2-1 3m-9 0-1 3" />
        <path fill="#d98950" strokeWidth="3" d="m165 81 8-6" />
        <path fill="#ffd959" strokeWidth="3" d="M163 91q18-10 11 6-8 12-11-6z" />
        <circle data-anchor="hurt" cx="103" cy="84" r="0" />
      </g>
      <g data-part="trim">
        <circle cx="59" cy="148" r="27" fill="#292c40" />
        <ellipse cx="58" cy="143" rx="21" ry="19" fill="#3d5776" stroke="none" />
        <circle cx="54" cy="149" r="17" fill="#fffce9" strokeWidth="3" />
        <circle cx="54" cy="143" r="4" strokeWidth="3.5" fill="none" />
        <ellipse cx="54" cy="153" rx="6" ry="5" strokeWidth="3.5" fill="none" />
        <path stroke="white" strokeWidth="4" d="m44 131 6-3" />
        <path fill="#ffc188" d="m65 176 6-15q11-13 14-4 5 9-8 18z" />
      </g>
      <g data-part="tool">
        <path fill="#e84f38" d="M175 116q35-12 50 29l-47 16-13-17z" />
        <path fill="#ffd48c" strokeWidth="3" d="m175 146 48-12 4 12-49 14z" />
        <path fill="#f6b47e" d="m181 152 38-8q4 34-49 38l-16-18z" />
        <path fill="#ffcc88" strokeWidth="4" d="m10 190 225-91 6 14L13 196z" />
        <path fill="#a04937" strokeWidth="3" d="m177 123 58-24 6 14-57 21z" />
        <path fill="#47bcb0" strokeWidth="3" d="m8 190 11-4 2 8-11 4zm186-73 5-3 5 12-5 2z" />
        <path fill="#ffca92" d="M140 161q-10-12-1-17l17-8q8-3 9 4 14 6 12 18l-5 13-23-2z" />
        <path fill="none" strokeWidth="3" d="m138 145 19 2-7 5m11 4-4 9m13-6-4 8" />
        <circle data-anchor="emit" cx="10" cy="194" r="0" />
        <circle data-anchor="guard" cx="94" cy="163" r="0" />
      </g>
    </g>
  )
}
