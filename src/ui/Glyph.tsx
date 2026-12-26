// Drawn on a 32-unit grid. Each silhouette also works without colour.
const shield = 'M16 3 29 7 27 19Q25 25 16 30 7 25 5 19L3 7Z'
const sword = 'M3 29 6 19 19 6 26 13 13 26Z'
const paths: Record<string, [string, string, string?, string?]> = {
  blade: ['칼날', '#ff503d', sword, 'M7 24 19 12M17 5l10 10M23 8l5-5'],
  guard: ['방어', '#45a8ff', shield, 'M10 10l6-2v15'],
  outline: ['다음 방어', 'none', shield, 'M11 11l5-2 5 2'],
  disrupt: ['교란', '#ffd444', 'M2 26l6-12 6 1-2-6 4-6 12 12-8 5-5-2 1 6z', 'M4 28l6-6M23 4l1-3m4 8 3-1'],
  draw: ['뽑기', '#fffdee', 'M6 2h14l7 7v21H6z', 'M19 3v7h7M11 16h11m-11 6h7'],
  amplify: ['증폭', '#64c7ff', 'M11 7 9 3 2 6l2 10q1 4 6 7M20 7l10 3-2 12-8 7-8-7-2-12Z', 'M20 13v9m-4-4h8'],
  release: [
    '방어 전환',
    '#67c9ff',
    'M11 3 2 6l2 12 5 5 6-7 4-10Z M10 30l7-12L27 8l3 4-9 12Z',
    'M6 10l4-2M22 10l7 7',
  ],
  dodge: [
    '회피',
    '#75def7',
    'M9 16Q0 19 3 8q3-8 8-4 4 3-2 12zM4 21l5-1-1 6-5 1zM21 20Q14 9 24 8q9 2 3 14zM21 24l6 1v5l-5-1z',
  ],
  parts: [
    '부품',
    '#ffbc3f',
    'M13 2h6l1 4 4 2 4-1 3 6-4 3v3l3 3-4 5-4-2-3 2-1 4h-6l-1-4-4-2-3 1-3-5 3-3v-4l-3-3 3-5 4 2 4-2z',
    'M21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  ],
  hp_cost: ['체력 지불', '#ff4c64', 'M16 29 4 17C-4 5 9-1 16 8c7-9 20-3 12 9z', 'M21 2 10 28'],
  eruption: ['전체 폭발', '#ff7546', 'M2 22 4 11l6 6L9 4l6 9 5-11 1 13 6-7 3 14-14 8z', 'M10 22l6-6 5 6'],
  cool: ['냉각', '#7be7fb', 'M16 2C15 8 5 14 6 21a10 10 0 0 0 20 0C27 15 19 8 16 2z', 'M11 21h10'],
  prime: [
    '펌핑',
    '#ff9966',
    'M4 17 3 7q2-5 6-2l3-3 5 2 5-1 6 4 1 12-5 10H9z',
    'M10 5v7m6-7v7m6-7v7M4 15h14v4l-6 3',
  ],
  counter: ['반격', '#73bbff', shield, 'M22 20q-1-8-11-7m4-5-5 5 5 5'],
  reserve: ['남은 방어로 공격', '#fc8749', sword + 'M31 22a9 9 0 1 1-18 0 9 9 0 1 1 18 0', 'M22 17v6l5 1'],
  convert: ['방어 소모 후 공격', '#ff8c52', sword + 'M9 3 1 6l2 8 6 4 6-4 2-8Z', 'M6 10h6M18 4l10 10'],
  charge: ['가속', '#ffcb42', 'M2 22 23 3l7 8L9 30Z', 'M5 16l11 10M10 11l11 10M15 6l11 10'],
  rush: ['돌진', '#ff6049', sword, 'M18 5l10 10M5 5h7M2 11h6M28 21l-5 6'],
  fall: ['넘어짐', '#ffd663', 'M2 24 8 7h10L9 11l-3 9h13l-3 4zM30 24a5 5 0 1 1-10 0 5 5 0 1 1 10 0'],
  noise: ['잡음', '#ff6358', sword, 'M8 4q-5 2-5 8m10-5q-5 2-5 6m9-8 10 10'],
  echo: [
    '조건부 복제',
    '#ffe9d1',
    'M10 21c-5 0-9-6-5-11l5-5c4-4 10-1 11 3M22 11c6 0 9 7 5 11l-5 5q-7 6-12-2',
    'M10 16l5-5m3 10 5-5',
  ],
  broken: ['연결 해제', '#a3b8c4', 'M9 19Q-3 12 10 4q5-4 10 2M23 13q12 7-1 15-6 4-10-2', 'M24 2 8 30'],
  heat: ['열', '#ff7039', 'M12 17V6a4 4 0 0 1 8 0v11a8 8 0 1 1-8 0Z', 'M16 12v11M24 6h4m-4 6h2'],
  cracked: ['다음 턴 정신력', '#9bceff', 'M16 2 29 14 16 30 3 14Z', 'M16 2l-4 11 8 3-4 14'],
  momentum: ['기세', '#ffaf4a', 'M4 16 16 3l12 13-12-5zM4 28l12-13 12 13-12-6z'],
  note: ['기록', '#fff1c4', 'M4 3h23v26H4z', 'M10 4v24m5-17h8m-8 6h8m-8 6h5'],
  return: ['고쳐쓰기', '#69c9ff', 'M16 2 2 14l14 11v-7q11 0 13 11 3-20-13-20Z'],
  crust: ['굳은 양념', '#ff8747', 'M3 10 16 3 29 10 25 23 16 29 6 23Z', 'M3 10l11 6 15-6M17 4l-4 8 6 5-4 8'],
  studs: ['태클', '#69d6ed', 'M7 3l12 2v9l8 4 3 7H3l1-9 5-3z', 'M6 26v3m9-3v3m10-3v3M14 13l5 4M8 19h8'],
  shred: ['낱장', '#fff0c0', 'M9 3h19v23l-5-3-3 6-5-4-7 3z', 'M3 8v17m11-16h9m-9 6h8'],
  sweep: ['쓸기', '#ffbc50', 'M3 23 10 9l13 11-13 10zM15 12l9-10 5 4-10 10z', 'M6 17l10 8M8 22l-3 2m8 1-3 3'],
  lost: ['책갈피', '#ff5e71', 'M6 2h20v28L16 23 6 30z', 'M12 12h8m-4-4v8'],
  saveEnergy: ['정신력 남기기', '#82d6ff', 'M4 4h24v19H4zM16 23v7', 'M16 8v11m-5-5h10'],
  useEnergy: ['정신력 소진', '#ffcc47', 'M4 4h24v19H4zM16 23v7', 'M11 13h10'],
  sting: ['독침', '#ffd348', 'M3 29l6-17Q20-2 27 5q7 7-7 18Z', 'M9 13l11 10M14 8l11 10'],
  mirror: ['되돌리기', '#bba2ff', 'M3 4h20l5 5v17H3Z', 'M11 11l-4 4 4 5m-3-5h8q7 0 6 6M20 9l4 4'],
  meter: ['미터기', '#ffc340', 'M2 23a14 14 0 1 1 28 0Z', 'M16 21l7-10M6 17h2m8-10v3m-7 0 1 2M5 28h22'],
  cue: ['쓰리 쿠션', '#61dfbc', 'M2 4h28v24H2Z', 'M6 19l6-10 8 14 5-9m2-3a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  bookmark: ['예약', '#ffcb46', 'M6 2h20v28L16 23 6 30z', 'M12 10h8'],
}
export function symbolText(icon: string) {
  return paths[icon]?.[0] ?? icon
}
export function Glyph({ icon, empty = false }: { icon: string; empty?: boolean }) {
  const [, color, path, detail] = paths[icon] ?? paths.blade
  const dark = icon === 'outline' ? '#206cb7' : '#152443'
  return (
    <svg
      className="glyph"
      aria-hidden="true"
      data-glyph={icon}
      viewBox="0 0 32 32"
      stroke={dark}
      strokeWidth="2.5"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill={empty ? 'none' : color}
    >
      <path d={path} />
      {detail && <path d={detail} fill="none" stroke={icon === 'blade' ? '#ffe599' : dark} />}
    </svg>
  )
}
