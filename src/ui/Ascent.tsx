import { School, schoolName } from './School'
import { Workshop, RelicOffer, Synergy } from './Projects'
import { Timetable, Reservation } from './Timetable'
import { Research, TermReport, Recommendations } from './Gallery'
import { is04, isTermRun, runOpened, type Profile, isCourseRun, isC, removalWarnings } from '../run'
import { actionName, runRuleset04 } from '../core'
import { cardName, cardUI, colors041 } from './catalog041'
import { Card041 } from './Card041'
import type { Subject } from '../run'
import { SubjectArt } from './CardArt'
import { Offers, Branches } from './Offers'
import { Review, Pair, copyLabel, CardMeta, PrintedCard } from './Review'
import type { SettingsProps } from '../app/preferences'
import './growth.css'
import { Glyph } from './Glyph'
const title = { EN: '영어', SC: '과학', TE: '기술', PE: '체육' }
const question = {
  EN: '막아 둔 힘을 돌려줘.',
  SC: '열을 모아 터뜨리거나 식혀.',
  TE: '지금 고칠까, 모아서 설치할까?',
  PE: '한 걸음 더 갈까, 여기서 착지할까?',
}
const staff = { EN: 'teacher', SC: 'science', TE: 'technology', PE: 'pe' } as const
import { useState, type ReactNode } from 'react'
import { canRemove, canUpgrade, periods, exportRun, type RunState, type RunAction } from '../run'
import { CardCopy } from './CardCopy'
import { Effect } from './Effects'
import { cardDetails, cards, enemies, type RunCard } from '../core'
import { Portrait } from '../presentation/Actor'
import { HeroChoice } from './mintCassette/Hero'
import { mintURL } from './mintCassette/integration/assets'
import { afterSchool } from '../run/afterSchool'
import { visitorSlots, visitors } from '../content/visitors'
import { Classroom } from './Classroom'
import { CardArt } from './CardArt'
import { CardInfo, Exam } from './CardInfo'
import { lastBlow } from './Details'
import { Export, Modal, Icon } from './common'

const names = { 1: '첫 수업', 4: '복도 질주', 7: '실습', 10: '상담', 13: '급식', 17: '자습', 20: '영어 시험' }
const subjects = {
  MAJOR: '심화 과정',
  PRIZE: '경시대회',
  BELL_RESERVE: '시작 손패 지정',
  DUAL_SELECT: '동시 수강 신청',
  REWARD_61: '카드 보상',
  MAP: '시간표',
  PROJECT: '프로젝트',
  MAINTENANCE: '시험 전 정비',
  RELIC: '유물',
  EXAM_GIFT: '첫 시험 기념품',
  VOUCHER: '개조권',
  SCHOOL: '학교',
  ENROLL: '영어 수강 신청',
  STARTER: '선생님의 제안',
  REWARD: '수업 보상',
  ROUTE: '실습 선택',
  BONUS: '정예 추가 강화',
  EARLY: '정비 선사용',
  COUNSEL: '상담실',
  LUNCH: '급식 시간',
  STUDY: '시험 전 자습',
  RESELECT: '예약 재선택',
  RESULT: '등반 결과',
  TUTORIAL: '연습',
  BATTLE: '수업',
}
const edits = { UPGRADE: '강화', REMOVE: '제거', COPY: '복사', RESERVE: '첫 손 예약' }
type Edit = keyof typeof edits
function Book({
  deck,
  reserved,
  companion,
  ruleset,
}: {
  ruleset: string
  deck: RunCard[]
  reserved: string | null
  companion?: string
}) {
  const groups = new Map<string, RunCard[]>()
  for (const c of deck) {
    const key = [
      c.id,
      c.upgrade,
      c.uid === reserved,
      c.uid === companion,
      !!c.copiedFrom,
      c.groupId,
      c.temporary,
    ].join(':')
    const row = groups.get(key) ?? []
    row.push(c)
    groups.set(key, row)
  }
  return (
    <ul className="list bookshelf-list">
      {[...groups.values()].map((copies) => {
        const c = copies[0]
        const updated = ruleset === runRuleset04 && cardUI[c.id]
        return (
          <li key={c.uid}>
            <details>
              <summary>
                {updated ? (
                  <>
                    <span className="mini041">
                      <Card041 id={c.id} upgrade={c.upgrade} size="mini" />
                    </span>
                    <span className="book-label041">
                      <span className="name041">{cardName(c.id, ruleset, c.upgrade)}</span>
                      <CardMeta card={c} />
                      <PrintedCard card={c} ruleset={ruleset} />
                      {c.copiedFrom ? ' · 사본' : ''}
                      {c.temporary ? ' · 다음 전투만' : ''}
                      {reserved === c.uid || companion === c.uid ? ' · 예약' : ''}
                      <small>
                        <CardCopy id={c.id} ruleset={ruleset} upgrade={c.upgrade} />
                      </small>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="book-icon">
                      <CardArt id={c.id} upgrade={c.upgrade} ruleset={ruleset} />
                    </span>
                    <span>
                      {cardName(c.id, ruleset)}
                      {c.upgrade ? ' +' : ''}
                      {c.copiedFrom ? ' · 사본' : ''}
                      {c.temporary ? ' · 다음 전투만' : ''}
                      {reserved === c.uid ? ' · 예약' : ''}
                      <PrintedCard card={c} ruleset={ruleset} />
                    </span>
                  </>
                )}
                <strong>×{copies.length}</strong>
              </summary>
              <CardInfo ruleset={ruleset} {...c} />
            </details>
          </li>
        )
      })}
    </ul>
  )
}
function Teacher({ course }: { course?: Subject }) {
  const kind = staff[course ?? 'EN']
  return (
    <div className="teacher">
      <div className="portrait">
        <Portrait actor={kind} />
      </div>
      <div>
        <h3>
          20교시 · {enemies[kind].name} / {course ? 116 : enemies.teacher.hp}
        </h3>
        <Exam course={course} />
      </div>
    </div>
  )
}
export function Ascent({
  run: s,
  preferences,
  onAction,
  gear,
  home,
  enroll,
  retry,
  profile,
  practice,
}: {
  run: RunState
  preferences: SettingsProps
  onAction: (action: RunAction) => void
  gear: ReactNode
  home: () => void
  enroll: (starterId?: string, course?: 'afterSchool', replaceUid?: string) => void
  retry: () => void
  profile: Profile
  practice?: () => void
}) {
  const [deck, show] = useState(false)
  const [edit, choose] = useState<Edit>()
  const [selected, pick] = useState<RunCard>()
  const phase = s.phase
  const b = isCourseRun(s)
  const term = isTermRun(s) ? s : null
  const latest = is04(s) ? s : null
  const fatal =
    term?.result?.won === false
      ? term.events.findLast((e) => e.type === 'DAMAGE' && e.target === 'student' && e.hpAfter === 0)
      : null
  const second = term?.region === 2
  const [replacement, replace] = useState('')
  const [course, select] = useState<Subject>(second && term.enrolled.includes('EN') ? 'SC' : 'EN')
  const track = afterSchool(s.seed)
  const [pairing, pair] = useState(false)
  const [review, reviewWith] = useState<[string, string?]>()
  const basics = s.deck.filter((c) => c.id.startsWith('BA')).length
  const canReview =
    (isC(s) && [10, 13, 17].includes(s.period) && s.phase !== 'RESULT') ||
    (!!term && ['MAP', 'MAINTENANCE', 'PROJECT', 'SCHOOL'].includes(s.phase))
  if (review)
    return (
      <Review
        selection={review}
        run={s}
        preferences={preferences}
        back={() => {
          reviewWith(undefined)
          pair(false)
        }}
      />
    )
  if (s.subject && s.subject !== 'EN' && s.subject !== 'SC' && s.subject !== 'TE' && s.subject !== 'PE')
    throw Error('구판 과목 오류')
  const lesson = (phase === 'STARTER' && term?.pendingCourse) || s.subject || 'EN'
  const subjectName = title[lesson]
  const warnings = selected && edit === 'REMOVE' && b ? removalWarnings(s, selected.uid) : []
  const send = (kind: 'DEFER' | 'LEAVE' | 'HEAL' | 'EXAM' | 'SKIP_BONUS' | 'FALLBACK', label: string) => (
    <button key={kind} data-testid={kind} onClick={() => onAction({ kind })}>
      {label}
    </button>
  )
  const matches = (kind: Edit, c: RunCard) =>
    kind === 'UPGRADE' ? canUpgrade(s, c.uid) : kind === 'REMOVE' ? canRemove(s, c.uid) : true
  const act = (kind: Edit) => (
    <button
      key={kind}
      data-testid={kind}
      className={kind === 'REMOVE' ? '' : 'primary'}
      disabled={!s.deck.some((c) => matches(kind, c))}
      onClick={() => choose(kind)}
    >
      {edits[kind]}
    </button>
  )
  const change =
    selected && edit
      ? edit === 'UPGRADE'
        ? cardDetails(selected.id, 0, s.ruleset).upgradeText
        : edit === 'RESERVE'
          ? '시험 첫 손에 이 카드가 들어옵니다.'
          : s.deck.length +
            '장 → ' +
            (s.deck.length + (edit === 'COPY' ? 1 : -1)) +
            '장' +
            (edit === 'REMOVE' && s.reservedUid === selected.uid ? ' · 예약 재선택 필요' : '')
      : ''
  function panel() {
    switch (phase) {
      case 'ENROLL': {
        const register = (after: boolean) => {
          if (term && !after) onAction({ kind: 'CHOOSE_SUBJECT', subject: course })
          else if (b)
            onAction({ kind: 'REGISTER', subject: course, ...(after ? { course: 'afterSchool' } : {}) })
          else enroll(undefined, after ? 'afterSchool' : undefined)
        }
        return (
          <div className="enrollment" data-course={course}>
            {b ? (
              <>
                {second && (
                  <p className="term-note">첫 시험 합격 · 잃은 체력 절반 회복 · 교재비 500원 수령</p>
                )}
                <div className={'courses' + (second ? ' second' : '')}>
                  {(Object.keys(title) as Subject[])
                    .filter((k) => !term?.enrolled.includes(k))
                    .map((k) => (
                      <button
                        key={k}
                        data-mint-button="secondary"
                        aria-pressed={course === k}
                        data-testid={'course-' + k}
                        data-course={k}
                        onClick={() => select(k)}
                      >
                        <span>
                          <SubjectArt subject={k} />
                        </span>
                        {title[k]}
                      </button>
                    ))}
                </div>
                {latest && latest.mode === 'regular' && <Research subject={course} xp={profile.xp[course]} />}
                <div className="advisor">
                  {!second && <HeroChoice />}
                  <span className="faculty">
                    <Portrait actor={staff[course]} />
                  </span>
                  <div>
                    <b>{enemies[staff[course]].name}</b>
                    <h2>
                      {latest
                        ? {
                            TE: '부품을 모을까, 기본기를 고칠까, 캔을 버릴까?',
                            EN: '방어를 쓸까, 반격할까, 피할까?',
                            SC: '열을 모을까, 식힐까, 불을 붙일까?',
                            PE: '기세를 모을까, 역전할까, 공수를 바꿀까?',
                          }[course]
                        : question[course]}
                    </h2>
                  </div>
                </div>
              </>
            ) : (
              <div className="pairing">
                <div className="sample">
                  <CardInfo id="EN06" />
                </div>
                <Teacher />
              </div>
            )}
            {b && <h3 className="registration-label">{title[course]} 수강 신청</h3>}
            <div className="register-options">
              <button
                data-mint-button="primary"
                data-testid="enroll"
                className="primary"
                onClick={() => register(false)}
              >
                {!second && (
                  <span className="opponent">
                    <Portrait actor="textbook" />
                  </span>
                )}
                <span>
                  {second ? '두 번째 과목 선택' : '정규 수업'}
                  <small>
                    {second
                      ? '21~40교시'
                      : term
                        ? '1~40교시 · ' + enemies.textbook.name
                        : enemies.textbook.name}
                  </small>
                </span>{' '}
                <Icon name="next" />
              </button>
              {!second && (
                <button
                  data-mint-button="secondary"
                  data-testid="enroll-after"
                  className="extraClass"
                  onClick={() => register(true)}
                >
                  <span className="opponent">
                    <Portrait actor={visitorSlots[track.one][0]} />
                  </span>
                  <span>
                    방과 후 코스
                    <small>
                      {term ? '20교시 · ' : ''}
                      {visitors[visitorSlots[track.one][0]].name}
                    </small>
                  </span>{' '}
                  <Icon name="next" />
                </button>
              )}
            </div>
            {b && !second && (
              <details className="preview-exam">
                <summary>20교시 시험 미리 보기</summary>
                <Teacher course={course} />
              </details>
            )}
          </div>
        )
      }
      case 'SCHOOL':
        return term && <School s={term} send={onAction} />
      case 'VOUCHER':
      case 'MAINTENANCE':
      case 'PROJECT':
        return term && <Workshop s={term} send={onAction} />
      case 'EXAM_GIFT':
      case 'RELIC':
        return term && <RelicOffer s={term} send={onAction} />
      case 'MAP':
        return term && <Timetable s={term} send={onAction} />
      case 'STARTER':
        return (
          <>
            {second && (
              <label className="course-commit">
                새 과목 첫 카드
                <select
                  value={replacement}
                  onChange={(e) => replace(e.target.value)}
                  data-testid="replace-choice"
                >
                  <option value="">추가 · 덱 {s.deck.length + 1}장</option>
                  {s.deck
                    .filter((c) => c.type === 'basic')
                    .map((c) => (
                      <option key={c.uid} value={c.uid}>
                        {copyLabel(s.deck, c, s.ruleset)} 대신 넣기
                      </option>
                    ))}
                </select>
              </label>
            )}
            {latest &&
              replacement &&
              basics === 1 &&
              (latest.pendingCourse === 'TE' || s.deck.some((c) => c.id === 'TE05')) && (
                <p className="bad">
                  마지막 기본기를 교체하면 {cardName('TE05', s.ruleset)}로 부품만 얻어요. 첫 짝꿍은{' '}
                  {cardName('TE02', s.ruleset)}로 바뀌어요.
                </p>
              )}
            <Offers
              run={s}
              replaceUid={replacement}
              select={(id) => {
                if (id) enroll(id, undefined, replacement)
              }}
            />
          </>
        )
      case 'REWARD':
        return (
          <>
            {term && (s.period === 1 || s.period === 21) && (
              <p className="term-note">
                {latest
                  ? '다음 시험 외 전투 첫 손에 받은 카드가 와요. 첫 짝꿍을 받으면 대표도 함께 와요.'
                  : '받은 카드는 다음 시험 외 전투 첫 손에 들어와요.'}
              </p>
            )}
            <Offers run={s} select={(card) => onAction({ kind: 'REWARD', offerId: s.offer!.id, card })} />
          </>
        )
      case 'ROUTE':
        if (isC(s)) return <Branches run={s} select={(route) => onAction({ kind: 'ROUTE', route })} />

        if (s.course)
          return (
            <div className="pairing">
              {(['CAMPUS', 'STREET'] as const).map((route) => {
                const id = visitorSlots[track[route]][0]
                const item = visitors[id]
                return (
                  <article key={route}>
                    <div className="portrait">
                      <Portrait actor={id} />
                    </div>
                    <h3>
                      {item.name} · {item.hp}
                    </h3>
                    <p>
                      {route === 'CAMPUS'
                        ? '교내 · 카드 제안'
                        : '교외 · 카드 제안과 추가 강화 1회. 정비를 미리 쓸 수 있어요.'}
                    </p>
                    <button
                      data-testid={route}
                      className="primary"
                      onClick={() => onAction({ kind: 'ROUTE', route })}
                    >
                      {route === 'CAMPUS' ? '일반' : '정예'} 수업 시작
                    </button>
                  </article>
                )
              })}
            </div>
          )
        return (
          <div className="pairing">
            {(['NOISE', 'BROADCAST'] as const).map((route) => (
              <article key={route}>
                <div className="row">
                  {route === 'BROADCAST' && (
                    <div className="portrait">
                      <Portrait actor="scooter" />
                    </div>
                  )}
                  <div className="portrait">
                    <Portrait actor="speaker" />
                  </div>
                </div>
                <h3>{route === 'NOISE' ? '일반 · 고장난 스피커' : '정예 · 방송 사고'}</h3>
                <p>
                  {b ? (
                    route === 'NOISE' ? (
                      '스피커 44 · <Effect kind="hit">6 → 6×2 → 16 피해</Effect> · 카드 제안'
                    ) : (
                      <>
                        <Glyph icon="echo" /> 킥보드 52 + 스피커 30 · 돌진 <Effect kind="hit">20 피해</Effect>
                        에 체력을 잃으면 <Effect kind="hit">10 추가 피해</Effect>. 카드 제안과 추가 강화 1회,
                        정비 선사용 가능
                      </>
                    )
                  ) : route === 'NOISE' ? (
                    '스피커 24 · 카드 제안'
                  ) : (
                    '킥보드 42 + 스피커 24 · 카드 제안과 추가 강화 1회. 17교시 정비를 미리 쓸 수 있어요.'
                  )}
                </p>
                <button
                  data-testid={route}
                  className="primary"
                  onClick={() => onAction({ kind: 'ROUTE', route })}
                >
                  {route === 'NOISE' ? '일반' : '정예'} 수업 시작
                </button>
              </article>
            ))}
          </div>
        )
      case 'BONUS':
        return s.bonus === 'impossible' ? (
          <>
            <p>모든 카드가 이미 강화되었습니다.</p>
            {send('SKIP_BONUS', '정비로')}
          </>
        ) : (
          <>
            <p>정예를 돌파했습니다. 정비와 별개로 한 장을 강화하세요.</p>
            {act('UPGRADE')}
          </>
        )
      case 'EARLY':
      case 'STUDY':
        return (
          <>
            {phase === 'STUDY' && <Teacher course={lesson} />}
            <p>
              {s.maintenance === 'used'
                ? '정비를 이미 사용했습니다. 덱과 예약을 확인하세요.'
                : phase === 'EARLY'
                  ? '17교시 정비를 지금 쓰거나 시험 직전까지 아껴 두세요.'
                  : '시험 전에 카드 한 장을 강화하거나 제거하세요.'}
            </p>
            <div className="row wrap">
              {s.maintenance === 'used' ? (
                send('EXAM', '20교시 시험 시작')
              ) : s.deck.some((c) => canRemove(s, c.uid) || canUpgrade(s, c.uid)) ? (
                <>
                  {act('UPGRADE')}
                  {act('REMOVE')}
                </>
              ) : (
                send('FALLBACK', '정비할 카드 없음 · 체력 8 회복')
              )}
              {phase === 'EARLY' && send('DEFER', '17교시까지 보류')}
            </div>
          </>
        )
      case 'COUNSEL':
        return (
          <>
            <p>덱에서 한 장을 제거하거나, 강화 단계까지 그대로 복사합니다.</p>
            <div className="row wrap">
              {act('COPY')}
              {act('REMOVE')}
              {send('LEAVE', '그냥 나가기')}
            </div>
          </>
        )
      case 'LUNCH':
        return (
          <>
            <p>체력을 회복하거나 시험 첫 손에 원하는 카드 한 장을 예약하세요.</p>
            <div className="row wrap">
              {send('HEAL', '체력 12 회복 · ' + s.hp + ' → ' + Math.min(80, s.hp + 12))}
              {act('RESERVE')}
            </div>
          </>
        )
      case 'RESELECT':
        if (term) return <Workshop s={term} send={onAction} />
        return (
          <>
            <p>예약한 카드가 제거되었습니다. 첫 손을 다시 골라 주세요.</p>
            {act('RESERVE')}
          </>
        )
      case 'RESULT':
        return (
          <>
            <p className="term-final">
              시드 {s.seed} · {s.period}교시{' '}
              {s.result?.won
                ? subjectName + ' 시험 합격'
                : s.result && (
                    <>
                      {enemies[s.result.source].name} · 「{actionName(s.ruleset, s.result.move)}」에 패배
                      <Effect kind="hit">{lastBlow(s.events)}</Effect>
                    </>
                  )}
            </p>
            {fatal?.type === 'DAMAGE' && (
              <p>
                마지막 타격 직전 · 체력 {fatal.hpBefore} ·{' '}
                <Effect kind="guard">방어 {fatal.blockBefore}</Effect> /{' '}
                <Effect kind="hit">{fatal.raw} 피해</Effect> 중{' '}
                <Effect kind="guard">{fatal.blocked} 막음</Effect>
              </p>
            )}
            {latest && <TermReport profile={profile} s={latest} opened={runOpened(latest)} />}
            <div className="row wrap">
              <button data-mint-button="primary" data-testid="retry-run" className="primary" onClick={retry}>
                <Icon name="retry" />
                {latest ? '새 등반' : '같은 시드로 재도전'}
              </button>
              {latest && practice && (
                <button data-testid="same-practice" onClick={practice}>
                  같은 판 연습 · 연구점 0
                </button>
              )}
              <button onClick={home}>로비로</button>
            </div>
            {term && (
              <>
                <p>
                  {term.enrolled.map((k) => title[k]).join(' → ')} · 방문 {term.path.length}곳 · 남은 소지금{' '}
                  {term.won}원
                </p>
                {term.relics.length > 0 && <Synergy s={term} send={onAction} />}
              </>
            )}
            <details className="past-rewards">
              <summary>수업 보상 · {s.rewards.length}회</summary>
              {s.rewards.length
                ? s.rewards.map((o) => (
                    <div key={o.id}>
                      {o.period}교시 ·{' '}
                      {o.chosen
                        ? o.chosen.startsWith('VOUCHER-')
                          ? '개조권'
                          : latest
                            ? cardName(o.chosen, s.ruleset)
                            : cards[o.chosen].name
                        : '받지 않음'}
                    </div>
                  ))
                : '보상 없음'}
            </details>
            <details>
              <summary>세부 기록</summary>
              <p>
                전투 {s.stats.battles}회 · {s.stats.turns}턴 · 받은 피해 {s.stats.damageTaken} · 최대 한 타{' '}
                {s.stats.maxHit} · 사용 카드 {s.stats.cardsPlayed}장
              </p>
              <Export run data={exportRun(s)} />
            </details>
            <details>
              <summary>내 덱 · {s.deck.length}장</summary>
              <Book ruleset={s.ruleset} deck={s.deck} reserved={s.reservedUid} />
            </details>
          </>
        )
    }
  }
  return (
    <main
      className="ascent"
      data-mint-zone={s.course === 'afterSchool' ? 2 : s.period > 20 ? 1 : 0}
      data-current={!!latest}
      data-phase={phase}
      style={latest ? colors041 : undefined}
    >
      {phase === 'MAP' ? (
        <img className="campus-backdrop" alt="" src={mintURL('rooms/title.png')} />
      ) : (
        <Classroom run={s} />
      )}
      <header className="top">
        <div>
          <button className="square" aria-label="로비로" data-testid="home" onClick={home}>
            <Icon name="home" />
          </button>
          <span>
            <Icon name="heart" fill="#ff6358" />
            {s.hp}/80
          </span>
          {term && (
            <span className="wallet" data-testid="balance">
              <i aria-hidden="true">₩</i>
              {term.won.toLocaleString('ko-KR')}원
            </span>
          )}
        </div>
        <div>
          {s.deck.length > 0 && (
            <button data-testid="run-deck" onClick={() => show(true)}>
              <Icon name="cards" />덱 {s.deck.length}
            </button>
          )}
          {gear}
        </div>
      </header>
      <section
        data-mint-panel={phase === 'MAP' ? undefined : ''}
        className={'paper route' + (term && !['STARTER', 'ENROLL'].includes(phase) ? ' term' : '')}
      >
        {!term && (
          <>
            <ol className="stops">
              {periods.map((n) => (
                <li key={n} data-past={n < s.period} aria-current={n === s.period ? 'step' : undefined}>
                  <b>{n}</b>
                  {n === 20 && b
                    ? s.subject
                      ? subjectName + ' 시험'
                      : '시험'
                    : s.course && n === 4
                      ? '교내 탐색'
                      : isC(s) && n === 4
                        ? '두 번째 수업'
                        : names[n]}
                </li>
              ))}
            </ol>
          </>
        )}
        {phase !== 'MAP' && (
          <>
            <small>
              {latest && latest.mode !== 'regular'
                ? latest.mode === 'guest'
                  ? '손님 연습 · '
                  : '같은 판 연습 · '
                : s.course
                  ? '방과 후 · '
                  : ''}
              {b && phase === 'ENROLL'
                ? (second ? '2' : '1') + '구간 · 수강 신청'
                : (s.subject ? subjectName + ' · ' : '') +
                  (second && phase === 'STARTER' ? 21 : s.period) +
                  '교시 · ' +
                  (phase === 'EXAM_GIFT' ? '시험 합격' : subjects[phase])}
            </small>
            <h1>
              {(phase === 'STARTER' || phase === 'REWARD') && b ? (
                <span className="draft-title">
                  <span className="faculty">
                    <Portrait actor={staff[lesson]} />
                  </span>
                  <span>
                    <small>{subjectName} 선생님</small>
                    {phase === 'STARTER' ? '첫 카드 한 장을 골라 봐!' : '한 장 가져갈까?'}
                  </span>
                </span>
              ) : phase === 'STARTER' ? (
                '첫 카드 한 장을 골라 봐!'
              ) : phase === 'ENROLL' ? (
                b ? (
                  second ? (
                    '두 번째 과목을 골라 봐!'
                  ) : (
                    '어떤 수업부터 들을까?'
                  )
                ) : (
                  '막은 힘을 언제 돌려줄까?'
                )
              ) : phase === 'RESULT' ? (
                s.result?.won ? (
                  term ? (
                    '40교시 실습 수료'
                  ) : (
                    '1구간 통과'
                  )
                ) : (
                  '등반 실패'
                )
              ) : phase === 'REWARD' ? (
                '한 장 가져갈까?'
              ) : phase === 'SCHOOL' && term?.room ? (
                schoolName(term.room)
              ) : (
                subjects[phase]
              )}
            </h1>
          </>
        )}
        {!b && phase === 'ENROLL' && <h3>대표 카드 · {cards.EN06.name}</h3>}
        {panel()}
        {term && phase !== 'MAP' && <Reservation s={term} />}
        {!term && s.reservedUid && (
          <p>시험 첫 손 예약 · {cardName(s.deck.find((c) => c.uid === s.reservedUid)!.id, s.ruleset)}</p>
        )}
      </section>
      {deck && (
        <Modal
          close={() => {
            show(false)
            pair(false)
          }}
          title={
            pairing
              ? '두 턴 복습'
              : '기본기 ' +
                basics +
                ' · ' +
                (term ? '전체 ' + s.deck.length + '장' : subjectName + ' ' + (s.deck.length - basics))
          }
        >
          {pairing ? (
            <Pair run={s} start={(a, b) => reviewWith([a, b])} />
          ) : (
            <>
              {term && <Synergy s={term} send={onAction} />}
              {latest && <Recommendations s={latest} />}
              {canReview && (
                <button data-testid="review" className="primary" onClick={() => pair(true)}>
                  <Icon name="retry" />두 턴 복습
                </button>
              )}
              <Book
                ruleset={s.ruleset}
                deck={s.deck}
                reserved={s.reservedUid}
                companion={latest?.companionUid}
              />
              <Export run data={exportRun(s)} />
            </>
          )}
        </Modal>
      )}
      {edit && (
        <Modal
          close={() => {
            choose(undefined)
            pick(undefined)
          }}
          title={edits[edit] + '할 카드'}
        >
          {selected ? (
            <>
              <h3>{copyLabel(s.deck, selected, s.ruleset)}</h3>
              <CardInfo ruleset={s.ruleset} {...selected} />
              {warnings.length > 0 && (
                <p className="bad">
                  마지막 공급 카드입니다. 제거하면{' '}
                  {warnings.map((id) => (latest ? cardName(id, s.ruleset) : cards[id].name)).join(', ')}{' '}
                  사용이 어려워집니다.
                </p>
              )}
              <div className="row wrap">
                <button onClick={() => pick(undefined)}>다시 고르기</button>
                <button
                  className="primary"
                  data-testid="confirm-edit"
                  onClick={() => onAction({ kind: edit, uid: selected.uid })}
                >
                  {cardName(selected.id, s.ruleset, selected.upgrade)} {edit === 'REMOVE' ? '영구 ' : ''}
                  {edits[edit]} · {change}
                </button>
              </div>
            </>
          ) : (
            <div className="pick-grid">
              {s.deck.map((c) => (
                <button
                  key={c.uid}
                  data-testid={'pick-' + c.uid}
                  disabled={!matches(edit, c)}
                  onClick={() => pick(c)}
                >
                  <span className={latest && cardUI[c.id] ? 'mini041' : undefined}>
                    {latest && cardUI[c.id] ? (
                      <Card041 id={c.id} size="mini" upgrade={c.upgrade} />
                    ) : (
                      <CardArt upgrade={c.upgrade} id={c.id} ruleset={s.ruleset} />
                    )}
                  </span>
                  <span>
                    {copyLabel(s.deck, c, s.ruleset)}
                    {s.reservedUid === c.uid ? ' · 예약' : ''}
                    <small>
                      <CardCopy id={c.id} upgrade={c.upgrade} ruleset={s.ruleset} />
                    </small>
                    {b && edit === 'REMOVE' && removalWarnings(s, c.uid).length > 0 && (
                      <strong className="bad">마지막 공급 카드</strong>
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </main>
  )
}
