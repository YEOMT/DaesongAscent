import { labels094 } from '../content/wall094'
import { Effect } from './Effects'
import icons from './mintCassette/integration/icons.json'
import { cardName } from './catalog041'
import { regularNames } from '../core'
import { labels } from '../core/intent'
import { visitorNames, isVisitorId } from '../content/visitors'
import { visitorSequence } from '../core/visitors'
import { useEffect, useRef, type ReactNode } from 'react'
import { CardInfo } from './CardInfo'
import { version } from '../../package.json'
import { cards, decks, encounters, enemies, type DeckId, type EncounterId } from '../core'
export const label = '대송 등반 · ' + (version === '0.2.0-alpha.3' ? 'v0.2-C' : 'v' + version)
export const deckNames = {
  HI: '역사',
  HO: '가정',
  ET: '도덕',
  SO: '사회',
  KO: '국어',
  MU: '음악',
  MA: '수학',
  AR: '미술',
  EN: '영어',
  TE: '기술',
  SC: '과학',
  PE: '체육',
  BRIDGE: '방어 전환',
  LIMIT: '역전',
}
export const subjects: Record<string, string> = { ...deckNames, BA: '기본' }
export const encounterNames = {
  ...labels094,
  CAMPUS_TEAM: '복도 당번',
  FIELD_TEAM: '운동장 순찰',
  STREET_TEAM: '하굣길 소동',
  FEST_PARADE: '전야제 행진',
  DAWN_RALLY: '새벽 집합',
  BOOK: '뒤틀린 교과서',
  RUSH: '지옥의 킥보드',
  NOISE: '고장난 스피커',
  BROADCAST: '방송 사고 · 2인전',
  ...regularNames,
  ...visitorNames,
  MILK071: '김우유',
  DAWN_PAPER: '아직 안 걷은 시험지',
  DAWN_1: '만화책과 시험지',
  DAWN_2: '택시',
  DAWN_3: '팻말과 말벌',
  DAWN_4: '코다리와 분필',
  DAWN_5: '선배와 사탕',
  DAWN_6: '축구화와 킥보드',
  DAWN_PHOTO: '졸업사진 다시 찍겠습니다',
  DAWN_HALL: '아무도 안 치운 강당',
  HEAD_98: '학생부장',
  ADMIN_99: '교감과 교장',
  BELL_100: '마지막 종',
  FEST_INTRO: '축제 전야 · 교과서',
  FEST_1: '분필과 만화책',
  FEST_2: '운동화와 말벌',
  FEST_3: '명태와 사탕',
  FEST_4: '선배',
  FEST_5: '시험지와 빗자루',
  FEST_6: '킥보드와 팻말',
  FEST_7: '말벌과 만화책',
  FEST_ECHO: '팻말과 스피커',
  FEST_SWEEP: '빗자루와 교과서',
}
type IconName<T extends string> = T extends `Icon.${infer Name}` ? Name : never
export function Icon({
  name,
  size = 21,
  fill = 'none',
}: {
  name: IconName<keyof typeof icons>
  size?: number
  fill?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={fill}
    >
      <path d={icons[`Icon.${name}`]} />
    </svg>
  )
}
export function Modal({
  title,
  children,
  close,
  showClose = true,
}: {
  title: string
  children: ReactNode
  close: () => void
  showClose?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    const origin = document.activeElement as HTMLElement | null
    el.showModal()
    return () => {
      el.close()
      origin?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      data-mint-panel=""
      aria-label={title}
      onCancel={(e) => {
        e.stopPropagation()
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          {showClose && (
            <button className="square" data-mint-button="secondary" onClick={close} aria-label="닫기">
              <Icon name="close" />
            </button>
          )}
        </header>
        {children}
      </section>
    </dialog>
  )
}
export function downloadJSON(data: string, filename: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  try {
    a.href = url
    a.download = filename
    a.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
}
export function Export({
  data,
  run = false,
  original = false,
}: {
  data: string
  run?: boolean
  original?: boolean
}) {
  return (
    <button
      data-testid="export"
      onClick={() => downloadJSON(data, run ? 'daesong-run.json' : 'daesong-battle.json')}
    >
      <Icon name="save" />
      {original ? '원본 파일 저장' : '기록 파일 저장'}
    </button>
  )
}
export function DeckList({ deck }: { deck: DeckId }) {
  return (
    <ul className="list">
      {[...new Set(decks[deck])].map((id) => (
        <li key={id}>
          <strong>
            {cardName(id)} × {decks[deck].filter((x) => x === id).length}
          </strong>{' '}
          · 정신력 {cards[id].cost}
          <CardInfo id={id} />
        </li>
      ))}
    </ul>
  )
}
export function Patterns({ encounter, compact = false }: { encounter: EncounterId; compact?: boolean }) {
  return (
    <div>
      {encounters[encounter].map((id) => {
        const { moves, name, hp } = enemies[id]
        const n = (move: keyof typeof moves) => {
          const v = moves[move]
          return Array.isArray(v) ? v[0] : typeof v === 'object' ? v.block : 0
        }
        return (
          <section key={id}>
            <h3>
              {compact
                ? encounters[encounter].length === 1
                  ? '행동 순서'
                  : name + ' 순서'
                : name + ' · 체력 ' + hp}
            </h3>
            {isVisitorId(id) ? (
              <ol className="visitor-order">
                {visitorSequence(id).map(({ key, title, rule }) => (
                  <li key={key}>
                    <b>{title}</b> {rule}
                  </li>
                ))}
              </ol>
            ) : id === 'candy' ? (
              <p>
                {labels.sticky} <Effect kind="hit">{n('sticky')} 피해</Effect> → {labels.balloon}{' '}
                <Effect kind="hit">{n('balloon')} 피해</Effect>. 쓰러지면 체력 5 조각 둘로 분열해요. 마지막
                타격의 초과 피해는 왼쪽부터 이어집니다. 조각은 다음 턴부터 각자 {labels.fizz}{' '}
                <Effect kind="hit">3 피해</Effect>를 줘요.
              </p>
            ) : id === 'paper' ? (
              <p>
                {labels.redLine} <Effect kind="hit">{n('redLine')} 피해</Effect> → {labels.grade}{' '}
                <Effect kind="hit">{n('grade')} 피해</Effect>. 빨간 줄 카드를 남기면 한 턴 압수돼요.
                사용하거나 버리면 해제되고 보류로는 피할 수 없어요.
              </p>
            ) : id === 'chalk' ? (
              <p>
                {labels.powder} <Effect kind="hit">{n('powder')} 피해</Effect> → {labels.toss}{' '}
                <Effect kind="hit">{n('toss')} 피해</Effect>. 가루를 날리기 전에 세 장 이상 쓰면 다음 턴에 한
                장 덜 뽑아요. 두 장까지만 쓰거나 먼저 처치하세요.{' '}
                {encounter === 'GRADING' && '빨간 줄 카드를 세 번째로 내면 먼지만 취소돼요.'}
              </p>
            ) : id === 'textbook' ? (
              <p>
                {labels.read} <Effect kind="hit">{n('read')} 피해</Effect> → {labels.close}{' '}
                <Effect kind="guard">방어 {n('close')}</Effect> → {labels.flip}{' '}
                <Effect kind="hit" speech={n('flip') + '씩 2회 피해'}>
                  {n('flip')}×2 피해
                </Effect>
              </p>
            ) : id === 'scooter' ? (
              <p>
                가속 → 돌진 <Effect kind="hit">{n('rush')} 피해</Effect> → {labels.follow}{' '}
                <Effect kind="hit">{n('follow')} 피해</Effect>. 가속을 방해하면 돌진이{' '}
                <Effect kind="hit">{n('weakRush')} 피해</Effect>로 줄어요. 돌진에 체력을 잃지 않으면 다음
                행동은 넘어짐이에요.
              </p>
            ) : (
              <p>
                매 턴 {labels.noise} <Effect kind="hit">{n('noise')} 피해</Effect>. 킥보드가 돌진할 때는 잡음
                대신 돌진 위력의 절반을 복제해요. 돌진을 완전히 막거나 킥보드를 쓰러뜨리면 복제도 취소돼요.
              </p>
            )}
          </section>
        )
      })}
    </div>
  )
}
