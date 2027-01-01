import { Glyph } from '../Glyph'
import { internReady091, is091 } from '../../run'
import { RelicPicture } from '../Art041'
import { relicListing } from '../v09/revision'
import { is08 } from '../../run'
import { useState } from 'react'
import {
  canReserve,
  majorOptions,
  type MajorMethod,
  type Profile,
  type Run07,
  type Subject07,
} from '../../run'
import { subjects } from '../common'
import { MintIcon } from '../mintCassette/MintIcon'
import visual from '../../data07/visual07.json'
import { mintURL } from '../mintCassette/integration/assets'
import { cardName } from '../catalog041'
import { Choice05, Pick05, type Actions05 } from './Choices'

type Props = Actions05 & { s: Run07 }
const need091: Record<Subject07, string> = {
  KO: 'draw',
  MA: 'series06',
  EN: 'guard',
  SC: 'heat',
  TE: 'device',
  AR: 'pigment06',
  MU: 'Subject.MU',
  PE: 'momentum',
  HI: 'date07',
  HO: 'bento07',
  ET: 'pledge07',
  SO: 'trade07',
}
const methods = {
  intern: ['연구실 인턴', '심화 유물 획득'],
  edit: ['첨삭', '이 과목의 미강화 카드 강화'],
  contest: ['경시대회', '보상 카드 1장 선택'],
} as const
export function Major07({ s, send }: Props) {
  const [major, select] = useState<Subject07>()
  const [method, choose] = useState<MajorMethod>()
  const visitId = s.visitId
  if (s.phase === 'PRIZE' && s.majorOffer) {
    const offer = s.majorOffer
    return (
      <>
        <h1>
          경시대회 <small>{subjects[s.major!]} · 보상 카드</small>
        </h1>
        <div className="picks05">
          {offer.cards.map(({ id, upgrade }) => (
            <Choice05
              key={id}
              s={s}
              card={{ id, uid: offer.newUid, upgrade }}
              label="받기"
              testId={'prize-' + id}
              select={() => send({ kind: 'PRIZE', visitId, offerId: offer.id, id })}
            />
          ))}
        </div>
      </>
    )
  }
  const options = major && majorOptions(s, major)
  function change(k?: Subject07) {
    select(k)
    choose(undefined)
  }
  return (
    <>
      <h1>심화 과정</h1>
      <div className="major07">
        <section aria-label="심화 과목">
          {s.enrolled.map((k) => {
            const cards = s.deck.filter((c) => c.type === 'subject' && c.subject === k && !c.temporary)
            return (
              <button
                key={k}
                data-course={k}
                aria-pressed={major === k}
                data-testid={'major-' + k}
                onClick={() => change(major === k ? undefined : k)}
              >
                <MintIcon name={k === 'MA' ? 'ma06' : k === 'AR' ? 'ar06' : `Subject.${k}`} size={27} />
                <b>{subjects[k]}</b>
                <small>
                  {cards.length}장 · 강화 {cards.filter((c) => c.upgrade).length}
                </small>
              </button>
            )
          })}
        </section>
        <section aria-label="심화 방법">
          {(Object.keys(methods) as MajorMethod[])
            .filter((k) => !is08(s) || k !== 'contest' || (options && options.contest))
            .map((k) => (
              <button
                key={k}
                data-testid={'method-' + k}
                disabled={!options?.[k]}
                aria-pressed={method === k}
                onClick={() => choose(method === k ? undefined : k)}
              >
                <MintIcon name={`${k}07`} size={40} />
                <span>
                  <b>{methods[k][0]}</b>
                  {is091(s) && major && k === 'intern' ? (
                    <small className="intern091">
                      <RelicPicture id={'SP_' + major} />
                      {!internReady091(s, major) && (
                        <span className="missing091">
                          <Glyph icon={need091[major]} /> 발동 조건 부족
                        </span>
                      )}{' '}
                      {relicListing(s.ruleset)['SP_' + major].effect}
                    </small>
                  ) : (
                    <small>
                      {k === 'edit' && options
                        ? '이 과목의 미강화 카드 ' + options.editable.length + '장 강화'
                        : methods[k][1]}
                    </small>
                  )}
                </span>
              </button>
            ))}
        </section>
      </div>
      <div className="row wrap">
        <button disabled={!major} onClick={() => change()}>
          다시 고르기
        </button>
        <button
          data-testid="confirm-major"
          className="primary"
          disabled={!major || !method}
          onClick={() => major && method && send({ kind: 'MAJOR', subject: major, method, visitId })}
        >
          심화 확정
        </button>
      </div>
    </>
  )
}

export function BellReserve({ s, send }: Props) {
  const visitId = s.visitId
  return (
    <>
      <h1>100층 첫 손패에 넣기</h1>
      <button data-testid="skip-bell" onClick={() => send({ kind: 'LEAVE', visitId })}>
        건너뛰기
      </button>
      <Pick05
        s={s}
        title=""
        list={s.deck.filter((c) => canReserve(s, c.uid))}
        accept={(c) => send({ kind: 'RESERVE', visitId, uid: c.uid })}
      />
    </>
  )
}

type DiplomaProps = {
  s: Run07
  learning?: import('react').ReactNode
  profile: Profile
  retry: () => void
  practice: () => void
  deck: () => void
  history: () => void
  relics: () => void
  home: () => void
  reduced: boolean
}
export function Graduation({
  s,
  profile,
  learning,
  retry,
  practice,
  deck,
  relics,
  history,
  home,
  reduced,
}: DiplomaProps) {
  const [fade, animate] = useState(!reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  return (
    <div className="dawn07" data-testid="graduation" data-fade={fade} onAnimationEnd={() => animate(false)}>
      <img className="window07" src={mintURL(visual.ending)} alt="졸업식 날 새벽 교실" />
      <section className="diploma07">
        <header>
          <MintIcon name="diploma07" size={34} />
          대송중학교
        </header>
        <h1>졸업장</h1>
        <p>{s.enrolled.map((k) => subjects[k]).join(' · ')}</p>
        <b>
          {subjects[s.major!]} 심화 / {methods[s.majorMethod!][0]}
        </b>
        {s.lastPlayed && (
          <p>
            마지막 카드 <strong>{cardName(s.lastPlayed.id, s.ruleset, s.lastPlayed.upgrade)}</strong>
          </p>
        )}
        <div className="seal07">100층 완주</div>
        {s.mode === 'regular' ? (
          <small>
            졸업 {profile.graduations}회 · 심화 졸업 과목 {profile.graduated?.length ?? 0} / 12
          </small>
        ) : (
          <small>연습 등반</small>
        )}
        <nav>
          <button data-testid="run-deck" onClick={deck}>
            덱 보기 · {s.deck.length}장
          </button>
          <button onClick={relics}>유물 {s.relics.length + Number(!!s.majorRelic)}개</button>
          {learning}
          <button onClick={history}>기록</button>
          <button data-testid="home" onClick={home}>
            로비
          </button>
          <button data-testid="same-practice" onClick={practice}>
            같은 조건으로 연습
          </button>
          <button className="primary" data-testid="retry-run" onClick={retry}>
            다시 등반
          </button>
        </nav>
      </section>
      {fade && (
        <button className="skip07" onClick={() => animate(false)}>
          연출 건너뛰기
        </button>
      )}
    </div>
  )
}
