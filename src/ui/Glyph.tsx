// Drawn on a 32-unit grid. Each silhouette also works without colour.
const shield = 'M16 3 29 7 27 19Q25 25 16 30 7 25 5 19L3 7Z'
const sword = 'M3 29 6 19 19 6 26 13 13 26Z'
const atlas: Record<string, [string, React.ReactNode]> = {
  attack: [
    '공격',
    <g>
      <path d="M5 25 20 4l10-2-2 10-21 15Z" fill="#ff5449" />
      <path d="M10 23 25 7" stroke="#fff3b8" strokeWidth="2" />
      <path d="m5 14 13 13-3 3L2 17Z" fill="#ffbc39" />
    </g>,
  ],
  block: [
    '방어',
    <g>
      <path d={shield} fill="#57b7ff" />
      <path d="M16 7v18M9 13h14" stroke="#e4fdff" strokeWidth="3.5" />
    </g>,
  ],
  skill: [
    '보조',
    <g>
      <path d="m14 2 4 11 11 4-11 4-4 9-4-9-9-4 9-4Z" fill="#ffd454" />
      <path d="M25 1v9m-4-5h8M25 23v7m-3-4h6" stroke="#172746" strokeWidth="3.3" />
      <path d="M25 1v9m-4-5h8M25 23v7m-3-4h6" stroke="#fff3bc" strokeWidth="1.6" />
    </g>,
  ],
  choice: [
    '선택',
    <g>
      <path d="M15 28v-8Q4 18 6 9H2l7-7 7 7h-5q0 5 5 6" fill="#72c5ff" />
      <path d="M14 29V16q7-1 7-7h-5l7-7 7 7h-4q1 8-7 12v8Z" fill="#ff7963" />
    </g>,
  ],
  chain: [
    '교대',
    <g transform="rotate(-34 16 16)">
      <rect x="1.8" y="9" width="16" height="14" rx="6" fill="#80caff" />
      <rect x="14" y="9" width="16" height="14" rx="6" fill="#ff9e52" />
      <path d="M10 16h12" strokeWidth="4" />
    </g>,
  ],
  burn: [
    '화상',
    <g>
      <path d="M4 25Q-1 18 7 8L8 15Q17 8 13 1Q22 4 20 17Q26 12 26 7Q37 29 17 30Q9 31 4 25Z" fill="#55ec85" />
      <path d="M13 28Q8 23 14 16l1 6q5-3 5-6 7 9-3 12Z" fill="#f2ff92" stroke="#16643f" strokeWidth="1.5" />
      <path d="M11 16 15 11" stroke="#f2fff2" strokeWidth="1.7" />
    </g>,
  ],
  burnOut: [
    '화상으로 취소',
    <g>
      <path d="M4 24Q0 17 8 9l1 6Q17 8 14 2Q21 5 21 16q4-3 5-8Q36 27 18 30 8 31 4 24Z" fill="#61ea92" />
      <path d="M4 28 28 4" strokeWidth="6" />
      <path d="M4 28 28 4" stroke="#fff7de" strokeWidth="2" />
    </g>,
  ],
  machine: [
    '자동 연필깎이',
    <g>
      <path d="M4 7h19v21H4Z" fill="#ffb538" />
      <path d="M7 3h13v5H7ZM23 12h6v10h-6Z" fill="#accde5" />
      <circle cx="13" cy="17" r="6" fill="#ffe39a" />
      <circle cx="13" cy="17" r="2.6" fill="#223456" stroke="none" />
    </g>,
  ],
  turns: [
    '남은 턴',
    <g>
      <path d="M7 5h18Q24 13 18 16q6 3 7 11H7q0-8 7-11-6-3-7-11Z" fill="#bbe8ff" />
      <path d="M5 4h22M5 28h22" strokeWidth="4" />
      <path d="M11 10h10l-5 5Zm5 10 5 5H11Z" fill="#db6500" stroke="none" />
    </g>,
  ],
  up: ['증가', <path d="M2 22 16 6l14 16-6 4-8-9-8 9Z" fill="#fff298" />],
  down: ['감소', <path d="M2 10 16 26l14-16-6-4-8 9-8-9Z" fill="#fff4c4" />],
  split: [
    '분열',
    <>
      <path d="M8 14 1 9l1 12 7-2m14 0 7 4 1-13-8 4" fill="#ffcf49" />
      <path d="M15 5Q5 5 5 16t7 11l5-7-5-4 5-11Z" fill="#ff7189" />
      <path d="M21 6q7 4 6 12-2 9-10 9l5-8-6-5Z" fill="#54e6ca" />
      <path d="m8 13 2-3m12 13 2-3" fill="none" stroke="white" />
    </>,
  ],
  dust: [
    '분필가루',
    <>
      <path d="M9 23C-2 24 0 10 7 11Q12-3 22 7Q25 6 26 13C34 14 30 24 24 23Z" fill="#c6e9ff" />
      <path d="M8 15Q6 17 9 19m2-9q3-5 8-2" stroke="#fff" fill="none" />
      <path d="m4 28 1-1m18 1 1-1M12 28h1m6-9h1" strokeWidth="3" />
      <path d="m11 15-1 2m6-5-1 2" stroke="#8e62d6" />
    </>,
  ],
  redLine: [
    '빨간 줄',
    <>
      <path d="M2 26 26 2l4 4L6 30Z" fill="#ff464f" />
      <path d="M11 14Q4 10 7 5c4-5 8 1 10 4M7 9q-4 7 6 8" fill="none" strokeWidth="3" />
      <path d="M6 15 17 4l7 8-10 10Z" fill="#ff5357" />
      <path d="m15 23 10-10" strokeWidth="3.8" />
      <path d="m11 14 4-4" stroke="white" strokeWidth="2" />
    </>,
  ],
  confiscated: [
    '압수',
    <>
      <path d="M4 10h24v19H4Z" fill="#fff4d9" />
      <path d="M12 10C4 0 28 0 20 10" fill="none" />
      <path d="M7 9h18l-2 8H9Z" fill="#f94752" />
      <path d="M8 17h16M10 23h12" fill="none" strokeWidth="3" />
      <path d="M11 12h6" stroke="#fee6d6" strokeWidth="2" />
    </>,
  ],
  blade: [
    '칼날',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 20L19 5 30 2 27 13 12 26Z" fill="#ff5c4c" stroke="#162442" strokeWidth="2.4" />
        <path d="M29 3L12 22 8 19 20 6Z" fill="#ff9a62" stroke="none" />
        <path d="M12 17L21 7 25 6" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
        <path d="M4 24L10 18 14 22 8 29Q6 31 3 28T4 24Z" fill="#ff903e" stroke="#162442" strokeWidth="2.4" />
        <path d="M3 18L7 15 17 25 14 29Z" fill="#ffcf4f" stroke="#162442" strokeWidth="2.4" />
      </g>
    </>,
  ],
  guard: [
    '방어',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M3 7L16 2 29 7Q29 24 16 30Q3 24 3 7Z" fill="#a5f0ff" stroke="#162442" strokeWidth="2.4" />
        <path d="M7 10L16 6 25 10Q24 21 16 26Q8 21 7 10Z" fill="#53b7ff" stroke="#162442" strokeWidth="1.8" />
        <path d="M16 7L24 10Q23 20 16 25Z" fill="#2372dc" stroke="none" />
        <path d="M10 13L10.5 11 14 9" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  opening: [
    '빈틈',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M15 2Q3 3 2 16Q2 27 12 29L14 21 9 18Z" fill="#ff5c4c" stroke="#162442" strokeWidth="2.4" />
        <path
          d="M22 3Q30 7 30 16Q30 29 16 30L22 17 17 14Z"
          fill="#ff5c4c"
          stroke="#162442"
          strokeWidth="2.4"
        />
        <path d="M12 9Q4 16 10 22M23 10Q28 18 21 23" fill="none" stroke="#fffdf1" strokeWidth="2.6" />
        <path d="M18 2L12 17 17 19 14 28 20 18 15 15 21 2Z" fill="#ffcf4f" stroke="none" />
      </g>
    </>,
  ],
  echo: [
    '조건부 복제',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M13 12L19 6Q23 2 27 6T27 14L21 20M19 20L13 26Q9 30 5 26T5 18L11 12"
          fill="none"
          stroke="#162442"
          strokeWidth="7.7"
        />
        <path
          d="M13 12L19 6Q23 2 27 6T27 14L21 20M19 20L13 26Q9 30 5 26T5 18L11 12"
          fill="none"
          stroke="#ffcf4f"
          strokeWidth="3.35"
        />
        <path d="M11 21L21 11" fill="none" stroke="#162442" strokeWidth="7" />
        <path d="M11 21L21 11" fill="none" stroke="#fffdf1" strokeWidth="2.55" />
      </g>
    </>,
  ],
  broken: [
    '연결 해제',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M16 9L20 5Q24 2 27 5T27 13L24 16M16 23L12 27Q8 30 5 27T5 19L8 16"
          fill="none"
          stroke="#162442"
          strokeWidth="7.4"
        />
        <path
          d="M16 9L20 5Q24 2 27 5T27 13L24 16M16 23L12 27Q8 30 5 27T5 19L8 16"
          fill="none"
          stroke="#9baac0"
          strokeWidth="3.1"
        />
        <path d="M7 7L25 25" fill="none" stroke="#162442" strokeWidth="7" />
        <path d="M7 7L25 25" fill="none" stroke="#ff5c4c" strokeWidth="3.2" />
      </g>
    </>,
  ],
  charge: [
    '가속',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M3 24A14 14 0 1 1 29 24L22 21A7 7 0 1 0 10 21Z"
          fill="#ffcf4f"
          stroke="#162442"
          strokeWidth="2.4"
        />
        <path d="M6 16L9 16M11 7L13 11M21 7L19 11" fill="none" stroke="#162442" strokeWidth="2.2" />
        <path d="M13 22L29 9 19 26Z" fill="#ff5c4c" stroke="#162442" strokeWidth="2.4" />
        <circle cx="15" cy="24" r="4" fill="#ff5c4c" stroke="#162442" strokeWidth="2.2" />
      </g>
    </>,
  ],
  dodge: [
    '회피',
    <g>
      <path d="M6 26Q5 15 13 10L10 15Q17 3 28 3q4 11-3 17l-7 2 5 1q-4 6-17 3Z" fill="#78cdff" />
      <path d="M3 30 23 9" strokeWidth="3" />
      <path d="M13 17 17 12" stroke="#f9ffff" strokeWidth="2" />
    </g>,
  ],
  counter: [
    '반격',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M3 11L14 7 26 11Q25 24 14 30Q4 24 3 11Z" fill="#53b7ff" stroke="#162442" strokeWidth="2.4" />
        <path
          d="M14 2L3 12 14 21 14 15Q25 13 29 24Q31 7 14 7Z"
          fill="#ff7668"
          stroke="#162442"
          strokeWidth="2.4"
        />
        <path d="M10 11L12 9" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  reserve: [
    '남은 방어로 공격',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M2 6L12 2 23 6Q22 19 12 24Q3 19 2 6Z" fill="#53b7ff" stroke="#162442" strokeWidth="2.4" />
        <path d="M6 9L12 6" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
        <circle cx="20" cy="20" r="10" fill="#ffcf4f" stroke="#162442" strokeWidth="2.4" />
        <circle cx="20" cy="20" r="7.2" fill="#fffdf1" stroke="#162442" strokeWidth="0" />
        <path d="M20 15L20 20 24 22" fill="none" stroke="#162442" strokeWidth="2.5" />
      </g>
    </>,
  ],
  amplify: [
    '증폭',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M2 6L12 2 22 6Q22 18 12 24Q2 18 2 6Z" fill="#2372dc" stroke="#162442" strokeWidth="2.4" />
        <path d="M9 11L19 7 30 11Q30 24 19 30Q9 24 9 11Z" fill="#a5f0ff" stroke="#162442" strokeWidth="2.4" />
        <path d="M19.5 13V22M15 17.5H24" fill="none" stroke="#162442" strokeWidth="3" />
      </g>
    </>,
  ],
  release: [
    '방어 전환',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M2 11L12 7 23 11Q22 24 12 30Q3 24 2 11Z" fill="#53b7ff" stroke="#162442" strokeWidth="2.4" />
        <path d="M8 20L19 9 14 6 30 2 26 18 23 14 12 25Z" fill="#ffcf4f" stroke="#162442" strokeWidth="2.4" />
        <path d="M19 13L13 19" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  heat: [
    '열',
    <g>
      <path d="M7 16V7a5 5 0 0 1 10 0v9a8 8 0 1 1-10 0Z" fill="#fff8df" />
      <path d="M12 11v10" stroke="#f76822" strokeWidth="4" />
      <circle cx="12" cy="23" r="4.5" fill="#ff7321" stroke="none" />
      <path d="M22 6h7m-7 6h4m-4 6h7" strokeWidth="3" />
    </g>,
  ],
  beaker: [
    '교사 비커',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M2 4H30L27 9 25 28Q16 31 7 28L5 9Z" fill="#a5f0ff" stroke="#162442" strokeWidth="2.4" />
        <path d="M7 14H26L24 27Q16 29 8 27Z" fill="#b59aff" stroke="none" />
        <path d="M7 14H26M7 21H25M17 9H26" fill="none" stroke="#162442" strokeWidth="2.25" />
        <path d="M10 9L10 11M11 17L11 18M12 24L12 25" fill="none" stroke="#fffdf1" strokeWidth="2.5" />
      </g>
    </>,
  ],
  parts: [
    '부품',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M12 2H20L21 6 25 8 29 8 30 14 26 17 27 20 29 23 24 28 20 26 18 30H12L11 26 8 24 4 25 2 19 6 16 5 12 3 10 8 5 11 7Z"
          fill="#ffcf4f"
          stroke="#162442"
          strokeWidth="2.4"
        />
        <circle cx="16" cy="16" r="6" fill="#ff903e" stroke="#162442" strokeWidth="2" />
        <circle cx="16" cy="16" r="3" fill="#fffdf1" stroke="#162442" strokeWidth="0" />
        <path d="M14 6H17M6 20L7 21" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  momentum: [
    '기세',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M3 13L16 2 29 13 29 19 16 12 3 19Z" fill="#ffcf4f" stroke="#162442" strokeWidth="2.4" />
        <path d="M3 23L16 16 29 23 29 30 16 24 3 30Z" fill="#ff903e" stroke="#162442" strokeWidth="2.4" />
        <path d="M11 10L16 6" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  prime: [
    '펌핑',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M5 19L4 8Q6 3 11 6Q14 0 18 4Q23 2 25 7Q31 6 30 14L28 22 23 29 8 29Z"
          fill="#ff903e"
          stroke="#162442"
          strokeWidth="2.4"
        />
        <path d="M11 6V11M18 4V11M25 7V12" fill="none" stroke="#162442" strokeWidth="2.2" />
        <path d="M8 28L3 22 3 15 16 13Q20 18 12 20L15 25" fill="#ffcf4f" stroke="#162442" strokeWidth="2.2" />
        <path d="M16 24H25" fill="none" stroke="#162442" strokeWidth="2.1" />
        <path d="M7 17H11" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  comeback: [
    '역전',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M3 8L8 16 13 8 12 20H4Z" fill="#ff5c4c" stroke="#162442" strokeWidth="2" />
        <path
          d="M3 24Q16 28 17 12L12 12 22 2 30 13H25Q23 32 5 29Z"
          fill="#ffcf4f"
          stroke="#162442"
          strokeWidth="2.4"
        />
        <path d="M20 15L19 19" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  hp_cost: [
    '체력 지불',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M16 29L5 18Q-2 10 6 5Q11 2 16 8Q22 1 28 6Q34 13 24 22Z"
          fill="#ff5167"
          stroke="#162442"
          strokeWidth="2.4"
        />
        <path d="M9 16L23 16" fill="none" stroke="#162442" strokeWidth="6" />
        <path d="M9 16L23 16" fill="none" stroke="#fffdf1" strokeWidth="3" />
        <path d="M7 10L9 8" fill="none" stroke="#fffdf1" strokeWidth="2.0" />
      </g>
    </>,
  ],
  note: [
    '기록',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 4H27L28 30 5 29Z" fill="#fffdf1" stroke="#162442" strokeWidth="2.4" />
        <path d="M6 6H11V28H6Z" fill="#ffcf4f" stroke="none" />
        <path
          d="M10 2V7M16 2V7M22 2V7M12 13H22M12 18H22M12 23H19"
          fill="none"
          stroke="#162442"
          strokeWidth="2.4"
        />
      </g>
    </>,
  ],
  slot1: [
    '첫 번째 카드',
    <g strokeLinejoin="round" strokeLinecap="round">
      <rect x="6" y="4" width="20" height="24" rx="3" fill="#ffcf4f" stroke="#162442" strokeWidth="2.4" />
      <path d="M12 13l5-4v14m-5 0h10" fill="none" stroke="#162442" strokeWidth="3" />
    </g>,
  ],
  slot2: [
    '두 번째 카드',
    <>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M2 9L11 5 18 23 8 27Z" fill="#9baac0" stroke="#162442" strokeWidth="2.4" />
        <path d="M9 5L27 3 30 26 12 29Z" fill="#ffcf4f" stroke="#162442" strokeWidth="2.4" />
        <path d="M15 12C14 6 25 7 23 13L16 22 25 21" fill="none" stroke="#162442" strokeWidth="3" />
      </g>
    </>,
  ],
}
const paths: Record<string, [string, string, string?, string?]> = {
  outline: ['다음 방어', 'none', shield, 'M11 11l5-2 5 2'],
  disrupt: ['교란', '#ffd444', 'M2 26l6-12 6 1-2-6 4-6 12 12-8 5-5-2 1 6z', 'M4 28l6-6M23 4l1-3m4 8 3-1'],
  draw: ['뽑기', '#fffdee', 'M6 2h14l7 7v21H6z', 'M19 3v7h7M11 16h11m-11 6h7'],
  eruption: ['전체 폭발', '#ff7546', 'M2 22 4 11l6 6L9 4l6 9 5-11 1 13 6-7 3 14-14 8z', 'M10 22l6-6 5 6'],
  cool: ['냉각', '#7be7fb', 'M16 2C15 8 5 14 6 21a10 10 0 0 0 20 0C27 15 19 8 16 2z', 'M11 21h10'],
  convert: ['방어 소모 후 공격', '#ff8c52', sword + 'M9 3 1 6l2 8 6 4 6-4 2-8Z', 'M6 10h6M18 4l10 10'],
  rush: ['돌진', '#ff6049', sword, 'M18 5l10 10M5 5h7M2 11h6M28 21l-5 6'],
  fall: ['넘어짐', '#ffd663', 'M2 24 8 7h10L9 11l-3 9h13l-3 4zM30 24a5 5 0 1 1-10 0 5 5 0 1 1 10 0'],
  noise: ['잡음', '#ff6358', sword, 'M8 4q-5 2-5 8m10-5q-5 2-5 6m9-8 10 10'],
  cracked: ['다음 턴 정신력', '#9bceff', 'M16 2 29 14 16 30 3 14Z', 'M16 2l-4 11 8 3-4 14'],
  return: ['고쳐쓰기', '#69c9ff', 'M16 2 2 14l14 11v-7q11 0 13 11 3-20-13-20Z'],
  process: ['가공', '#ffd055', 'M3 28l2-9L21 3l8 8-16 16z', 'M17 8l7 7M5 20l7 7M21 21h9m-4-4v13'],
  reserve_guard: [
    '예약 방어',
    '#94dcff',
    'M17 4a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 10l10 4-2 10-8 6-8-6-2-10Z',
    'M18 6v6l5 2',
  ],
  device: ['자동 복귀', '#ffbf50', 'M3 23h26v6H3zM6 4h20v5H6z', 'M9 9l14 3-14 4 14 3-14 4'],
  discard: ['버림', '#fff1bb', 'M4 3h15v19H4zM23 10h5v11h3l-6 9-7-9h5Z', 'M8 9h7m-7 6h5'],
  exhaust: ['소멸', '#f6d4c1', 'M4 3h14l-3 5 6 5-6 3 4 6-6 7H4Z', 'M22 4h1m5 6h1m-4 8h1m-3 8h1'],
  hold: ['보류', '#ffd04a', 'M7 3h12l6 6v21l-9-6-9 6Z', 'M18 3v8h7m-14 4h8'],
  finish: ['공격 종료', '#ff7660', 'M3 23l4-10L20 2l5 5-12 12Z M2 26h28v4H2Z', 'M6 15l5 5M16 6l5 5'],
  pressure: ['시간 압박', '#ffb548', 'M6 3h20v5l-8 8 8 8v5H6v-5l8-8-8-8Z', 'M11 8h10M11 24h10'],
  lock: ['잠금', '#ffe9b0', 'M4 13h24v16H4Z', 'M9 13V9a7 7 0 0 1 14 0v4M16 20v4'],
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
  return atlas[icon]?.[0] ?? paths[icon]?.[0] ?? icon
}
export function Glyph({ icon, empty = false }: { icon: string; empty?: boolean }) {
  const [, color, path, detail] = paths[icon] ?? ['', 'none', undefined, undefined]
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
      {atlas[icon] ? <g data-empty={empty}>{atlas[icon][1]}</g> : <path d={path} />}
      {!atlas[icon] && detail && <path d={detail} fill="none" stroke={icon === 'blade' ? '#ffe599' : dark} />}
    </svg>
  )
}
