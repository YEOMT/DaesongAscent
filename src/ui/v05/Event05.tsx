import events094 from '../../data094/events094.json'
import eventCopy from '../v072/event-copy072.json'
import type { publicEvent05 } from '../../run'
import { Prop071, Picture071, hasProp } from '../v071/Note071'

export function Event05({
  final094,
  canFight,
  scene,
  choose,
  flags,
}: {
  final094?: boolean
  canFight?: boolean
  scene: NonNullable<ReturnType<typeof publicEvent05>>
  choose: (option: 'A' | 'B' | 'LEAVE') => void
  flags?: readonly string[]
}) {
  const id = 'id' in scene && typeof scene.id === 'string' ? scene.id : scene.options.A.icon.split('-')[0]
  const copy = Object.hasOwn(eventCopy, id) ? eventCopy[id as keyof typeof eventCopy] : scene
  return (
    <section className="event05 note071" data-risk={['E97', 'E98', 'E99', 'E100'].includes(id) || undefined}>
      <h1>{(final094 && events094.find((row) => row.id === id)?.title) || copy.title}</h1>
      {hasProp(id) && <Prop071 id={id} flags={flags} />}
      <p className="line071">{copy.line}</p>
      <div className="choices071">
        {(['A', 'B'] as const).map((side) => {
          const { icon } = scene.options[side]
          const label = final094
            ? caption094(id, side, flags, canFight) || copy.options[side].label
            : copy.options[side].label
          return (
            <button
              type="button"
              aria-label={label}
              key={side}
              data-choice071={side}
              onKeyDown={(e) => {
                if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
              }}
              onClick={(e) => {
                if (e.detail < 2) choose(side)
              }}
            >
              <Picture071 icon={icon} />
              <span className="caption072">{label}</span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="pass05"
        aria-label="지나가기"
        onKeyDown={(e) => {
          if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
        }}
        onClick={(e) => {
          if (e.detail < 2) choose('LEAVE')
        }}
      >
        지나가기
      </button>
    </section>
  )
}
function caption094(id: string, side: 'A' | 'B', flags?: readonly string[], canFight?: boolean) {
  if (id === 'E101' && side === 'A' && !canFight) return '강화 50% · 빈손 50%'
  if (id === 'E83')
    return side === 'B'
      ? canFight
        ? '급식판으로 막기 · 전투'
        : '시작 방어 +16'
      : flags?.includes('named')
        ? '손 내밀기'
        : '손 내밀기 · 첫 손 −1'
  if (id === 'E86' && side === 'B')
    return flags?.includes('dino') ? '방어 +10 · 첫 손 +1' : '방어 +14 · 첫 손 +2'
  if (id === 'E92' && side === 'A') return flags?.includes('read') ? '체력 +15' : '첫 손 +2'
  return captions094[id]?.[side === 'A' ? 0 : 1]
}
const captions094: Record<string, [string, string]> = {
  E66: ['체력 −3 · 강화', '시작 방어 +5'],
  E71: ['체력 −4 · 기본기 제거', '첫 손 +1'],
  E72: ['첫 손 −1 · 방어 +12', '−200원 · 첫 손 +2'],
  E82: ['이름표 붙이기 · 첫 손 +1', '서랍 닫기 · 방어 +6'],
  E85: ['', '가위로 자르기 · 방어 +7'],
  E88: ['', '줄넘기 · 첫 손 +1'],
  E91: ['', '하트로 접기 · 첫 손 +1'],
  E96: ['시계 멈추기', '첫 손 +2 · 방어 +8'],
  E07: ['체력 −4 · +700원', '첫 손 −1 · 강화 카드'],
  E11: ['체력 −12 · 강화 선택 25% / 강화 50% / 탄 보고서 25%', '그대로 두기'],
  E12: ['강화 복사 2장 20% / 복사 45% / 백지 3장 35%', '취소'],
  E14: ['체력 −6 · 유물 15% / 450원 55% / 쥐 난 다리 30%', '돌아가기'],
  E31: ['−150원 · 체력 +6', '체력 −7 · 유물 30% / 500원 70%'],
  E33: ['지나가기', '−400원 · 전설 25% / 강화 50% / 백지 2장 25%'],
  E34: ['첫 손 −1 · +500원', '체력 −6 · 이전 교과 강화 카드'],
  E36: ['시작 방어 +6', '체력 −4 · 첫 손 예약'],
  E37: ['첫 손 +2 · 둘째 턴 정신력 −1', '카드 제거'],
  E54: ['돌려주기', '복사 35% / 백지 65%'],
  E57: ['그대로 두기', '전설 25% / 백지 75%'],
  E78: ['유물 25% / 백지 75%', '그림 접기'],
  E18: ['−400원 · 2400원 10% / 650원 40% / 빈손 50%', '바닥 쓸기 · +50원'],
  E61: ['체력 +14 40% / 빈손 35% / 체력 −4 · 첫 손 −1 25%', '줄 서기 · 체력 +3'],
  E101: ['강화 50% / 빈손 30% / 전투 20%', '복도에서 기다리기'],
  E102: ['복사 40% / 빈손 35% / 첫 손 −1 25%', '−300원 · 첫 손 예약'],
  E103: ['방어 +14 45% / 빈손 35% / 정신력 −1 20%', '체력 −3 · 방어 +8'],
  E104: ['체력 −12 · −800원 / 매 전투 첫 턴 정신력 +1', '집에 가기'],
}
