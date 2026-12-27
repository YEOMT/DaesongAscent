import paths from './mintCassette/integration/icons.json'

const names: Record<string, string> = {
  attack: '공격',
  block: '방어',
  skill: '유틸',
  choice: '선택',
  chain: '교대',
  burn: '화상',
  burnOut: '화상으로 취소',
  machine: '자동 연필깎이',
  turns: '남은 턴',
  up: '증가',
  down: '감소',
  split: '분열',
  dust: '분필가루',
  redLine: '빨간 줄',
  confiscated: '압수',
  blade: '칼날',
  guard: '방어',
  opening: '빈틈',
  echo: '조건부 복제',
  broken: '연결 해제',
  charge: '가속',
  dodge: '회피',
  counter: '반격',
  reserve: '남은 방어로 공격',
  amplify: '증폭',
  release: '방어 전환',
  heat: '열',
  beaker: '교사 비커',
  parts: '부품',
  momentum: '기세',
  prime: '펌핑',
  comeback: '역전',
  hp_cost: '체력 지불',
  note: '기록',
  slot1: '첫 번째 카드',
  slot2: '두 번째 카드',
  outline: '다음 방어',
  disrupt: '교란',
  draw: '뽑기',
  eruption: '전체 폭발',
  cool: '냉각',
  convert: '방어 소모 후 공격',
  rush: '돌진',
  fall: '넘어짐',
  noise: '잡음',
  cracked: '다음 턴 정신력',
  return: '고쳐쓰기',
  process: '가공',
  reserve_guard: '예약 방어',
  device: '자동 복귀',
  discard: '버림',
  exhaust: '소멸',
  hold: '보류',
  finish: '공격 종료',
  pressure: '시간 압박',
  lock: '잠금',
  crust: '굳은 양념',
  studs: '태클',
  shred: '낱장',
  sweep: '쓸기',
  lost: '책갈피',
  saveEnergy: '정신력 남기기',
  useEnergy: '정신력 소진',
  sting: '독침',
  mirror: '되돌리기',
  meter: '미터기',
  cue: '쓰리 쿠션',
  bookmark: '예약',
}

export function symbolText(icon: string) {
  return names[icon] ?? icon
}

const icons: Record<string, string> = {
  ...paths,
  'Subject.HI': paths.hi07,
  'Subject.HO': paths.ho07,
  'Subject.ET': paths.et07,
  'Subject.SO': paths.so07,
  'Subject.MA': paths.ma06,
  'Subject.AR': paths.ar06,
}
export function glyphPath(key: string) {
  const path = icons[key]
  if (!path && import.meta.env.DEV) console.warn('등록되지 않은 아이콘', key)
  return path ?? icons['Icon.info']
}

export function Glyph({ icon, empty = false }: { icon: string; empty?: boolean }) {
  const path = icons['Glyph.' + icon] ?? icons[icon] ?? glyphPath('Status.' + icon)
  return (
    <svg
      className="glyph"
      aria-hidden="true"
      data-glyph={icon}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
    >
      <g data-empty={empty}>
        <path d={path} />
      </g>
    </svg>
  )
}
