import { name094 } from '../../content/wall094'
import { ExamGifts091, CardPick091 } from '../Gifts091'
import { is091, replacement091, mustTake091 } from '../../run'
import palette from '../../data08/palette.json'
import { teacherListing } from '../v09/revision'
import { due08 } from '../../run/study08'
import type { Exposure08 } from '../../run/device'
import { is08 } from '../../run'
import './ascent08.css'
import { actionName, enemies } from '../../core'
import { lastBlow } from '../Details'
import { Graduation, Major07, BellReserve } from './Graduation'
import { useState, type ReactNode } from 'react'
import {
  subjects05,
  subjects06,
  subjects07,
  is07,
  isFestivalRun,
  replaceable06,
  type Subject,
  is06,
  type PageRun,
  type Subject07,
  subjects as original,
  runOpened,
  exportRun,
  publicMap05,
  starterOptions07,
  type Profile,
  type RunAction,
} from '../../run'
import { Portrait } from '../../presentation/Actor'
import type { SettingsProps } from '../../app/preferences'
import { HeroChoice } from '../mintCassette/Hero'
import { MintIcon } from '../mintCassette/MintIcon'
import { Scenery } from '../mintCassette/Scenery'
import { room } from '../mintCassette/integration/mint'
import { Export, Icon, Modal, subjects } from '../common'
import { TermReport } from '../Gallery'
import { CardInfo } from '../CardInfo'
import { colors041, displayCopy } from '../catalog041'
import { Review, Pair, copyLabel } from '../Review'
import { Map05 } from './Map05'
import { Campus05, Workshop05 } from './Campus05'
import { Choice05, Links05, Relic05, CardList05, swapLabel, type Actions05 } from './Choices'
import { DualSelect, DualReward, staff } from './Dual06'
import './ascent05.css'
import './festival06.css'
import './graduation.css'

const places: Record<string, string> = {
  intro: '전투',
  battle: '전투',
  event: '사건',
  empty: '빈 교실',
  shop: '매점',
  elite: '정예',
  exam: '보스',
  study: '자습',
  lunch: '급식',
  help: '상담',
  infirmary: '보건실',
}
const stages = ['등교', '이동 수업', '방과 후', '축제 전야', '졸업일 새벽']

function Register({ s, send }: Actions05) {
  const [after, setAfter] = useState(false)
  const available: readonly Subject07[] = is08(s)
    ? s.candidates
    : after
      ? original
      : is07(s)
        ? subjects07
        : is06(s)
          ? subjects06
          : subjects05
  return (
    <>
      <h1>{after ? '방과 후 연습' : '수강 신청'}</h1>
      <div className="courses05" data-dawn={!after && is07(s)} data-eight={!after && is06(s) && s.stage <= 2}>
        {available
          .filter((id) => !s.enrolled.some((old) => old === id))
          .map((subject) => (
            <button
              data-testid={'course-' + subject}
              data-course={subject}
              key={subject}
              onClick={() => {
                if (after && original.some((k) => k === subject))
                  send({ kind: 'REGISTER', course: 'afterSchool', subject: subject as Subject })
                else send({ kind: 'CHOOSE_SUBJECT', subject })
              }}
            >
              <Portrait actor={staff[subject]} />
              <span>
                <MintIcon
                  name={subject === 'MA' ? 'ma06' : subject === 'AR' ? 'ar06' : `Subject.${subject}`}
                />
                {subjects[subject]}
              </span>
            </button>
          ))}
      </div>
      {s.stage === 1 && !is08(s) && (
        <div className="row wrap">
          <HeroChoice />
          <button data-testid="enroll-after" onClick={() => setAfter(!after)}>
            {after ? '정규 등반' : '방과 후 연습'}
          </button>
        </div>
      )}
    </>
  )
}
function Draft({ s, send }: Actions05) {
  const starter = s.phase === 'STARTER'
  const [swap, replace] = useState('')
  const [link, setLink] = useState<string | false | undefined>()
  const course = s.pendingCourse!
  const xp = s.milestones.find((m) => m.period === s.floor)?.points
  const basics =
    starter && s.stage > 1
      ? s.deck.filter((c) =>
          isFestivalRun(s) ? replaceable06(s, c.uid) : c.type === 'basic' && !c.temporary,
        )
      : []
  const choices = starter ? (s.starterChoices ?? starterOptions07(course)) : s.offer!.cards
  function take(id: string) {
    if (starter)
      send({
        kind: 'COMMIT_COURSE',
        id,
        tutorial: false,
        ...(swap ? { replaceUid: swap } : {}),
        ...(link === undefined ? {} : { link }),
      })
    else send({ kind: 'REWARD', offerId: s.offer!.id, card: id })
  }
  return (
    <>
      {starter && is08(s) ? (
        <div className="teacher08" data-course={course}>
          <Portrait actor={staff[course]} />
          <div>
            <b style={{ backgroundColor: palette[course] }}>
              {subjects[course]} · {teacherListing(s.ruleset)[course][1]}
            </b>
            <h2>{teacherListing(s.ruleset)[course][2]}</h2>
            <p>{teacherListing(s.ruleset)[course][3]}</p>
          </div>
          <button
            data-testid="back-course"
            aria-label="다른 수업 보기"
            onClick={() => send({ kind: 'BACK_COURSE' })}
          >
            <Icon name="left" />
            돌아가기
          </button>
        </div>
      ) : (
        <h1>
          {starter ? (
            <>
              <Portrait actor={staff[course]} />
              {subjects[course]} · 시작 카드
            </>
          ) : (
            <>
              카드 보상{' '}
              <small>
                +{s.cashGain}원 {!!xp && ' · 연구점 +' + xp}
              </small>
            </>
          )}
        </h1>
      )}
      {starter && s.stage > 1 && (
        <>
          {!!basics.length && (
            <select
              aria-label={subjects[course] + ' 카드 추가 또는 교체'}
              data-testid="replace-choice"
              value={swap}
              onChange={(e) => replace(e.target.value)}
            >
              <option value="">덱에 추가</option>
              {basics.map((c) => (
                <option key={c.uid} value={c.uid}>
                  {swapLabel(s, c)}
                </option>
              ))}
            </select>
          )}
          <Links05 s={s} pending value={link ?? s.selectedLink} change={setLink} />
        </>
      )}
      <div className="picks05">
        {choices.map((id) => (
          <Choice05
            key={id}
            s={s}
            card={{ id }}
            label={starter ? '선택' : '받기'}
            select={() => take(id)}
            testId={(starter ? 'starter-' : 'reward-') + id}
          />
        ))}
      </div>
      {!starter && isFestivalRun(s) && s.reroll && (
        <button data-testid="reroll" onClick={() => send({ kind: 'REROLL', offerId: s.offer!.id })}>
          보상 다시 뽑기
        </button>
      )}
      {!starter && !mustTake091(s) && (
        <button
          data-testid="skip-reward"
          onClick={() => send({ kind: 'REWARD', offerId: s.offer!.id, card: null })}
        >
          건너뛰기
        </button>
      )}
    </>
  )
}
function Reward({ s, send }: Actions05) {
  if (is091(s) && s.phase === 'EXAM_GIFT') return <ExamGifts091 s={s} send={send} />
  const choose = (id: string | null) => send({ kind: 'RELIC', id, visitId: s.visitId })
  return (
    <>
      <h1>
        {is08(s) && s.startRelic08 ? '시작 유물 선택' : '유물 선택'}{' '}
        {s.local === 20 && <small>+{s.cashGain}원</small>}
      </h1>
      <div className="relics05">
        {s.relicOffer.map((id) => (
          <button key={id} data-testid={'relic-' + id} onClick={() => choose(id)}>
            <Relic05 ruleset={s.ruleset} id={id} />
          </button>
        ))}
      </div>
      {!(is08(s) && s.startRelic08) && <button onClick={() => choose(null)}>건너뛰기</button>}
    </>
  )
}

type Props = {
  learn: () => void
  expose: (a: Exposure08) => void
  run: PageRun
  revealTab?: () => void
  profile: Profile
  preferences: SettingsProps
  gear: ReactNode
  send: (a: RunAction) => void
  home: () => void
  retry: () => void
  practice: () => void
}
export function Ascent05({
  run: s,
  learn,
  expose,
  profile,
  preferences,
  gear,
  home,
  send: dispatch,
  practice,
  retry,
  revealTab,
}: Props) {
  const [successor, rebind] = useState<RunAction>()
  function send(action: RunAction) {
    if (replacement091(s, action)?.length) {
      rebind(action)
      return
    }
    dispatch(action)
  }
  const [panel, open] = useState<'deck' | 'review' | 'relics' | 'history'>()
  const [detail, inspect] = useState<PageRun['deck'][number]>()
  const [selection, review] = useState<[string, string?]>()
  const { phase, stage, floor } = s
  const first = is08(s) && stage === 1 && (phase === 'ENROLL' || phase === 'STARTER')
  const map = phase === 'MAP' || first
  const learning =
    is08(s) && s.mode === 'regular' && s.phase === 'RESULT' ? (
      <div className="payout08">
        <b>이번 판 학습 포인트 {due08(s.ledger).total}점 · 한 번만 정산</b>
        <button onClick={learn}>학습</button>
      </div>
    ) : null
  const reduced = preferences.prefs.reduced
  if (selection)
    return <Review run={s} preferences={preferences} selection={selection} back={() => review(undefined)} />
  function view() {
    switch (phase) {
      case 'MAJOR':
      case 'PRIZE':
        return is07(s) && <Major07 s={s} send={send} />
      case 'BELL_RESERVE':
        return is07(s) && <BellReserve s={s} send={send} />
      case 'DUAL_SELECT':
        return isFestivalRun(s) && <DualSelect expose={expose} s={s} send={send} revealTab={revealTab} />
      case 'REWARD_61':
        return isFestivalRun(s) && <DualReward s={s} send={send} />
      case 'ENROLL':
        return <Register s={s} send={send} />
      case 'STARTER':
      case 'REWARD':
        return <Draft s={s} send={send} />
      case 'EXAM_GIFT':
      case 'RELIC':
        return <Reward s={s} send={send} />
      case 'SCHOOL':
        return <Campus05 expose={expose} s={s} send={send} />
      case 'VOUCHER':
      case 'PROJECT':
      case 'MAINTENANCE':
      case 'RESELECT':
        return <Workshop05 expose={expose} key={phase} s={s} send={send} />
      case 'RESULT':
        if (is07(s) && s.floor === 99 && s.result && !s.result.won)
          return (
            <>
              <h1>99층 · 등반 종료</h1>
              {learning}
              <p>
                {s.result.source === 'overheat' ? (
                  '과열'
                ) : (
                  <>
                    {name094(s.encounter ?? '', s.result.source) ?? enemies[s.result.source].name} ·{' '}
                    {actionName(s.ruleset, s.result.move)}
                  </>
                )}
                {lastBlow(s.events)}
              </p>
              <p>
                {s.major && subjects[s.major] + ' 심화 · '}
                {s.stats.battles}전투 · {s.stats.turns}턴
              </p>
              <div className="row wrap">
                <button onClick={() => open('history')}>기록</button>
                <button data-testid="retry-run" className="primary" onClick={retry}>
                  새 등반
                </button>
                <button data-testid="same-practice" onClick={practice}>
                  같은 조건으로 연습
                </button>
              </div>
            </>
          )
        return (
          <>
            <MintIcon name={s.result?.won ? 'Room.exam' : 'Preview.tape'} size={56} />
            <h1>{s.result?.won ? floor + '층 수료' : floor + '층 · 등반 종료'}</h1>
            <p>
              {s.enrolled.map((id) => subjects[id]).join(' · ')}
              <br />
              {s.stats.battles}전투 · {s.stats.turns}턴 · 카드 {s.stats.cardsPlayed}장 사용
            </p>
            {s.result && !s.result.won && s.result.source === 'overheat' && <p>과열{lastBlow(s.events)}</p>}
            {is07(s) && s.major && <p>{subjects[s.major]} 심화</p>}
            <div className="row wrap">
              <button onClick={() => open('deck')}>덱 {s.deck.length}장</button>
              <button onClick={() => open('relics')}>
                유물 {s.relics.length + Number(is07(s) && !!s.majorRelic)}개
              </button>
            </div>
            {is08(s) ? learning : <TermReport s={s} profile={profile} opened={runOpened(s)} />}
            <div className="row wrap">
              <button data-testid="retry-run" className="primary" onClick={retry}>
                새 등반
              </button>
              <button data-testid="same-practice" onClick={practice}>
                같은 조건으로 연습
              </button>
              <button onClick={() => open('history')}>기록</button>
            </div>
          </>
        )
    }
  }
  return (
    <main className="ascent05" data-phase={phase} style={colors041} data-stage={stage} data-reduced={reduced}>
      {is07(s) && s.graduated ? (
        <Graduation
          learning={learning}
          s={s}
          profile={profile}
          retry={retry}
          practice={practice}
          home={home}
          deck={() => open('deck')}
          history={() => open('history')}
          relics={() => open('relics')}
          reduced={reduced}
        />
      ) : (
        <>
          <Scenery
            {...room(is07(s) ? 'graduation' : is06(s) ? 'festival' : 'ascent', floor, 'BOOK')}
            reduced={reduced}
          />
          <div className="book05">
            <header>
              <button data-testid="home" aria-label="로비로" onClick={home}>
                <Icon name="home" />
              </button>
              <b>
                <small>
                  {s.mode === 'regular' ? '' : '연습 · '}
                  {stage}구간
                </small>
                {stages[stage - 1]} · {floor}층
              </b>
              <span>
                <Icon name="heart" size={18} fill="#F27555" />
                {s.hp}
              </span>
              <span data-testid="balance">
                <MintIcon name="Preview.coin" size={19} />
                {s.won.toLocaleString('ko-KR')}원
              </span>
              <button
                data-testid="run-deck"
                aria-label={'덱 ' + s.deck.length + '장'}
                onClick={() => open('deck')}
              >
                <Icon name="cards" />
                {s.deck.length}
              </button>
              <button aria-label="유물" onClick={() => open('relics')}>
                <MintIcon name="UI.relic" />
              </button>
              {gear}
            </header>
            {map ? (
              <>
                <div style={{ display: 'contents' }} inert={first && phase === 'STARTER'}>
                  <Map05
                    final094={s.ruleset === 'run-0.9.4'}
                    modern={is08(s)}
                    page={publicMap05(s)}
                    reduced={reduced}
                    enter={(nodeId) => {
                      const course = first ? s.graph[0].find((n) => n.id === nodeId)?.subject : undefined
                      send(course ? { kind: 'CHOOSE_SUBJECT', subject: course } : { kind: 'ENTER', nodeId })
                    }}
                  />
                </div>
                {first && phase === 'STARTER' && (
                  <div className="admission08 content05">
                    <div>
                      <Draft s={s} send={send} />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div key={phase} className="content05">
                <div>{view()}</div>
              </div>
            )}
          </div>
        </>
      )}
      {successor && (
        <Modal title="예약할 카드 다시 선택" close={() => rebind(undefined)}>
          <CardPick091
            ruleset={s.ruleset}
            cards={replacement091(s, successor) ?? []}
            choose={(uid) => {
              dispatch({ ...successor, successor091: uid } as RunAction)
              rebind(undefined)
            }}
          />
        </Modal>
      )}
      {panel && (
        <Modal
          title={
            {
              deck: '덱 · ' + s.deck.length + '장',
              relics: '유물',
              review: '두 턴 복습',
              history: '등반 기록',
            }[panel]
          }
          close={() => open(undefined)}
        >
          {panel === 'review' ? (
            <Pair run={s} start={(a, b) => review([a, b])} />
          ) : panel === 'history' ? (
            <>
              <p>
                {floor}층 ·{' '}
                {s.result
                  ? s.result.won
                    ? is07(s) && s.graduated
                      ? '졸업'
                      : '수료'
                    : '등반 종료'
                  : '등반 중'}{' '}
                {is07(s) && s.major && ' · ' + subjects[s.major] + ' 심화'}
              </p>
              <div className="row wrap">
                <button onClick={() => open('deck')}>덱 {s.deck.length}장</button>
                <button onClick={() => open('relics')}>
                  유물 {s.relics.length + Number(is07(s) && !!s.majorRelic)}개
                </button>
              </div>
              {[...s.enrolled.slice(0, 4), ...(is07(s) && s.major ? [s.major] : [])].map((course, i) => (
                <details key={i}>
                  <summary>
                    {stages[i]} ·{' '}
                    {i === 3
                      ? s.enrolled
                          .slice(3)
                          .map((k) => subjects[k])
                          .join(' · ')
                      : subjects[course]}
                  </summary>
                  {s.completed
                    .filter((x) => Math.ceil(x.floor / 20) === i + 1)
                    .map((x) => (
                      <div key={x.nodeId}>
                        {x.floor}층 · {places[x.kind]}
                      </div>
                    ))}
                </details>
              ))}
              {s.eventHistory.map((e) => (
                <p key={e.visitId}>
                  {e.line} {displayCopy(e.result)}
                </p>
              ))}
              <details>
                <summary>기록 상세</summary>
                <p>
                  시드 {s.seed} · 규칙판 {s.ruleset}
                </p>
                <Export run data={exportRun(s)} />
              </details>
            </>
          ) : panel === 'relics' ? (
            <div className="relics05">
              {is07(s) && s.majorRelic && (
                <div className="sp07">
                  <b>심화 유물</b>
                  <Relic05 ruleset={s.ruleset} id={s.majorRelic} />
                </div>
              )}
              {s.relics.length
                ? s.relics.map((id) => <Relic05 ruleset={s.ruleset} key={id} id={id} />)
                : is07(s) && s.majorRelic
                  ? null
                  : '아직 유물이 없습니다.'}
            </div>
          ) : (
            <>
              <Links05
                s={s}
                value={s.selectedLink}
                change={
                  ['ENROLL', 'STARTER', 'DUAL_SELECT', 'MAJOR', 'PRIZE', 'RESULT'].includes(phase)
                    ? undefined
                    : (pair) => send({ kind: 'LINK', pair })
                }
              />
              <div className="row wrap">
                {!!s.enrolled.length && (
                  <button data-testid="review" onClick={() => open('review')}>
                    두 턴 복습
                  </button>
                )}
                <button onClick={() => open('history')}>기록</button>
              </div>
              <CardList05 s={s} select={inspect} highlight={detail && ((c) => c.uid === detail.uid)} />
              {detail && (
                <Modal title={copyLabel(s.deck, detail, s.ruleset)} close={() => inspect(undefined)}>
                  <CardInfo {...detail} ruleset={s.ruleset} />
                </Modal>
              )}
            </>
          )}
        </Modal>
      )}
    </main>
  )
}
