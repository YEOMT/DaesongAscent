import { Effect } from './Effects'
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
  EN: '영어',
  TE: '기술',
  SC: '과학',
  PE: '체육',
  BRIDGE: '방어 전환',
  LIMIT: '역전',
}
export const subjects: Record<string, string> = { ...deckNames, BA: '기본' }
export const encounterNames = {
  BOOK: '뒤틀린 교과서',
  RUSH: '지옥의 킥보드',
  NOISE: '고장난 스피커',
  BROADCAST: '방송 사고 · 2인전',
  ...regularNames,
  ...visitorNames,
}
const icons = {
  settings:
    'M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  right: 'M9 5l7 7-7 7',
  left: 'M15 5l-7 7 7 7',
  next: 'M4 12h16M13 5l7 7-7 7',
  play: 'M6 3l14 9-14 9z',
  skip: 'M4 5l10 7-10 7z M19 5v14',
  dice: 'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3 M8 8h.2M16 16h.2M8 16h.2M16 8h.2M12 12h.2',
  home: 'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
  sound: 'M3 9h5l6-5v16l-6-5H3z',
  cards: 'M3 17L1 5l11-2 1 4M8 7l13 2-2 13-13-2zM12 13l2-2 1 3-2 2z',
  log: 'M5 3h15v18H5zM3 7h4M3 12h4M3 17h4M10 8h6M10 12h6M10 16h4',
  close: 'M5 5l14 14M19 5L5 19',
  target: 'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 12h.1',
  shield: 'M12 2l9 3v6q-1 7-9 11-8-4-9-11V5z',
  heart: 'M12 21L3 12C-2 3 8 0 12 7c4-7 14-4 9 5z',
  bolt: 'M14 2L4 14h7l-1 8 10-13h-7z',
  blades: 'M4 3l4 1 11 12-3 3L4 7zM14 20l6-6m-2 4 3 3M9 14l-4 4m-2-4 6 6m-3-2-3 3M14 9l3-5 4-1-1 4-4 4',
  flask: 'M9 3h6m-5 0v7L3 20q0 1 2 1h14q2 0 2-1l-7-10V3M7 14h10',
  info: 'M12 11v5m0-9v.3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  retry: 'M3 11a9 9 0 1 1 1 6M3 4v8h7',
  save: 'M12 2v13l-5-5m5 5 5-5M3 16v5h18v-5',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
}
export function Icon({
  name,
  size = 21,
  fill = 'none',
}: {
  name: keyof typeof icons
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
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={fill}
    >
      <path d={icons[name]} />
    </svg>
  )
}
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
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
          <button className="square" onClick={close} aria-label="닫기">
            <Icon name="close" />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}
export function Export({ data, run = false }: { data: string; run?: boolean }) {
  return (
    <button
      data-testid="export"
      onClick={() => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
        a.download = run ? 'daesong-run.json' : 'daesong-battle.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      }}
    >
      <Icon name="save" />
      JSON 내보내기
    </button>
  )
}
export function DeckList({ deck }: { deck: DeckId }) {
  return (
    <ul className="list">
      {[...new Set(decks[deck])].map((id) => (
        <li key={id}>
          <strong>
            {cards[id].name} × {decks[deck].filter((x) => x === id).length}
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
