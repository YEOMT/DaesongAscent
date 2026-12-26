import { isB, removalWarnings } from '../run'
import { type Card, type Subject } from '../core'
import { SubjectArt } from './CardArt'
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
import { cardDetails, cards, effectiveCard, enemies, type RunCard } from '../core'
import { Actor } from '../presentation'
import { afterSchool } from '../run/afterSchool'
import { visitorSlots, visitors } from '../content/visitors'
import { Classroom } from './Classroom'
import { CardArt } from './CardArt'
import { CardInfo, Exam } from './CardInfo'
import { moves } from './Details'
import { Export, Modal, Icon } from './common'

// Show the trade-off here. The full rules and upgrades stay in CardInfo.
function starterSummary({ id, ops, text }: Card) {
  const [[, a, b, c], second] = ops
  const [, x, y] = second ?? []
  switch (id) {
    case 'EN05':
      return `${a} 피해. 공격을 예고한 적이면 방어 +${x}.`
    case 'EN06':
      return `방어 ${a}. 적을 고르면 방어 ${x}를 써서 ${y} 피해.`
    case 'EN08':
      return `방어 ${a}. 적 행동 뒤 남은 방어로 최대 ${x} 피해.`
    case 'SC03':
      return `방어 ${a}. 열 1을 쓰면 방어 +${b}.`
    case 'SC05':
      return `${x} 피해. 체력 ${a}를 내면 ${x + y} 피해와 열 +1.`
    case 'SC08':
      return `${a} 피해. 열 ${c} 이상이면 소모 없이 ${a + b} 피해.`
    case 'TE01':
      return `방어 ${a} · 부품 +${x}`
    case 'TE02':
      return `${a} 피해. 부품 한 개당 +${b}, 최대 ${c}개.`
    case 'TE03':
      return `방어 ${a}. 부품 1개를 쓰면 방어 +${b}.`
    case 'PE05':
      return `${a} 피해. 이번 턴 첫 직접 공격이면 기세 +${x} 추가.`
    case 'PE06':
      return `${a} 피해. 역전 중이면 방어 +${x}.`
    case 'PE04':
      return `${a}×${c} 피해. 기세를 모두 써서 기세 1당 타격마다 +${b}.`
    default:
      return text
  }
}
const names = { 1: '첫 수업', 4: '복도 질주', 7: '실습', 10: '상담', 13: '급식', 17: '자습', 20: '영어 시험' }
const subjects = {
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
function Book({ deck, reserved, ruleset }: { ruleset: string; deck: RunCard[]; reserved: string | null }) {
  return (
    <ul className="list">
      {deck.map((c) => (
        <li key={c.uid}>
          <details>
            <summary>
              {cards[c.id].name}
              {c.upgrade ? '+' : ''} · {c.uid}
              {reserved === c.uid ? ' · 예약' : ''}
            </summary>
            <CardInfo ruleset={ruleset} {...c} />
          </details>
        </li>
      ))}
    </ul>
  )
}
function Teacher({ course }: { course?: Subject }) {
  const kind = staff[course ?? 'EN']
  return (
    <div className="teacher">
      <div className="portrait">
        <Actor id="exam" kind={kind} />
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
  onAction,
  gear,
  home,
  enroll,
  retry,
}: {
  run: RunState
  onAction: (action: RunAction) => void
  gear: ReactNode
  home: () => void
  enroll: (starterId?: string, course?: 'afterSchool') => void
  retry: () => void
}) {
  const [deck, show] = useState(false)
  const [edit, choose] = useState<Edit>()
  const [selected, pick] = useState<RunCard>()
  const phase = s.phase
  const b = isB(s)
  const [course, select] = useState<Subject>('EN')
  const track = afterSchool(s.seed)
  const [inspect, setInspect] = useState<string>()
  const subjectName = title[s.subject ?? 'EN']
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
          if (b) onAction({ kind: 'REGISTER', subject: course, ...(after ? { course: 'afterSchool' } : {}) })
          else enroll(undefined, after ? 'afterSchool' : undefined)
        }
        return (
          <div className="enrollment" data-course={course}>
            {b ? (
              <>
                <div className="courses">
                  {(Object.keys(title) as Subject[]).map((k) => (
                    <button
                      key={k}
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
                <div className="advisor">
                  <span className="faculty">
                    <Actor id="advisor" kind={staff[course]} />
                  </span>
                  <div>
                    <b>{enemies[staff[course]].name}</b>
                    <h2>{question[course]}</h2>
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
            <div className="register-options">
              <button data-testid="enroll" className="primary" onClick={() => register(false)}>
                {title[course]} · 정규 수업 <Icon name="next" />
              </button>
              <button data-testid="enroll-after" className="extraClass" onClick={() => register(true)}>
                <span>
                  <Actor id="after-preview" kind={visitorSlots[track.one][0]} />
                </span>
                방과 후 코스 <Icon name="next" />
              </button>
            </div>
            {b && (
              <details className="preview-exam">
                <summary>20교시 시험 미리 보기</summary>
                <Teacher course={course} />
              </details>
            )}
          </div>
        )
      }
      case 'STARTER': {
        const subject = s.subject!
        return (
          <div className="teacher-offer" data-course={subject}>
            <div className="first-draft">
              {s.starterChoices!.map((id) => {
                const card = effectiveCard(id, 0, undefined, s.ruleset)
                return (
                  <article key={id}>
                    <button className="draft-pick" data-testid={'starter-' + id} onClick={() => enroll(id)}>
                      <span className="sample-art">
                        <CardArt id={id} />
                        <span className="cost">{card.cost}</span>
                      </span>
                      <span className="draft-description">
                        <b>{card.name}</b>
                        <span>{starterSummary(card)}</span>
                        {(id === 'TE02' || id === 'SC03') && (
                          <em>첫 전투 · {id === 'TE02' ? '부품' : '열'} +1</em>
                        )}
                      </span>
                    </button>
                    <button
                      className="inspect-starter"
                      aria-label={card.name + ' 상세 보기'}
                      onClick={() => setInspect(id)}
                    >
                      상세 보기 <Icon name="right" size={14} />
                    </button>
                  </article>
                )
              })}
            </div>
            {inspect && (
              <Modal title={cards[inspect].name} close={() => setInspect(undefined)}>
                <CardInfo id={inspect} ruleset={s.ruleset} />
              </Modal>
            )}
          </div>
        )
      }
      case 'REWARD':
        return (
          <>
            <div className="offers">
              {s.offer!.cards.map((id) => (
                <article key={id}>
                  <h3>{cards[id].name}</h3>
                  <CardInfo ruleset={s.ruleset} id={id} />
                  <button
                    className="primary"
                    data-testid={'reward-' + id}
                    onClick={() => onAction({ kind: 'REWARD', offerId: s.offer!.id, card: id })}
                  >
                    {cards[id].name} 받기
                  </button>
                </article>
              ))}
            </div>
            <button
              data-testid="decline"
              onClick={() => onAction({ kind: 'REWARD', offerId: s.offer!.id, card: null })}
            >
              받지 않기 · {s.deck.length}장 유지
            </button>
          </>
        )
      case 'ROUTE':
        if (s.course)
          return (
            <div className="pairing">
              {(['CAMPUS', 'STREET'] as const).map((route) => {
                const id = visitorSlots[track[route]][0]
                const item = visitors[id]
                return (
                  <article key={route}>
                    <div className="portrait">
                      <Actor id={route} kind={id} />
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
                      <Actor id="pair" kind="scooter" />
                    </div>
                  )}
                  <div className="portrait">
                    <Actor id={route} kind="speaker" />
                  </div>
                </div>
                <h3>{route === 'NOISE' ? '일반 · 고장난 스피커' : '정예 · 방송 사고'}</h3>
                <p>
                  {b ? (
                    route === 'NOISE' ? (
                      '스피커 44 · 6 → 6×2 → 16 · 카드 제안'
                    ) : (
                      <>
                        <Glyph icon="echo" /> 킥보드 52 + 스피커 30 · 돌진 20에 체력을 잃으면 10 추가. 카드
                        제안과 추가 강화 1회, 정비 선사용 가능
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
            {phase === 'STUDY' && <Teacher course={s.subject} />}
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
        return (
          <>
            <p>예약한 카드가 제거되었습니다. 첫 손을 다시 골라 주세요.</p>
            {act('RESERVE')}
          </>
        )
      case 'RESULT':
        return (
          <>
            <p>
              시드 {s.seed} · {s.period}교시{' '}
              {s.result?.won
                ? subjectName + ' 시험 합격'
                : s.result && enemies[s.result.source].name + ' · 「' + moves[s.result.move] + '」에 패배'}
            </p>
            <div className="row wrap">
              <button data-testid="retry-run" className="primary" onClick={retry}>
                <Icon name="retry" />
                같은 시드로 재도전
              </button>
              <button onClick={home}>로비로</button>
            </div>
            <h3>수업 보상</h3>
            {s.rewards.length
              ? s.rewards.map((o) => (
                  <div key={o.id}>
                    {o.period}교시 · {o.chosen ? cards[o.chosen].name : '받지 않음'}
                  </div>
                ))
              : '보상 없음'}
            <details>
              <summary>세부 기록</summary>
              <p>
                전투 {s.stats.battles}회 · {s.stats.turns}턴 · 받은 피해 {s.stats.damageTaken} · 최대 한 타{' '}
                {s.stats.maxHit} · 사용 카드 {s.stats.cardsPlayed}장
              </p>
              <Export run data={exportRun(s)} />
            </details>
            <Book ruleset={s.ruleset} deck={s.deck} reserved={s.reservedUid} />
          </>
        )
    }
  }
  return (
    <main className="ascent" data-phase={phase}>
      <Classroom />
      <header className="top">
        <div>
          <button className="square" aria-label="로비로" data-testid="home" onClick={home}>
            <Icon name="home" />
          </button>
          <span>
            <Icon name="heart" fill="#ff6358" />
            {s.hp}/80
          </span>
        </div>
        <div>
          {s.deck.length > 0 && (
            <button onClick={() => show(true)}>
              <Icon name="cards" />덱 {s.deck.length}
            </button>
          )}
          {gear}
        </div>
      </header>
      <section className="paper route">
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
                  : names[n]}
            </li>
          ))}
        </ol>
        <small>
          {s.course ? '방과 후 · ' : ''}
          {b && phase === 'ENROLL'
            ? '1구간 · 수강 신청'
            : (s.subject ? subjectName + ' · ' : '') + s.period + '교시 · ' + subjects[phase]}
        </small>
        <h1>
          {phase === 'STARTER' ? (
            <span className="draft-title">
              <span className="faculty">
                <Actor id="advisor" kind={staff[s.subject!]} />
              </span>
              {subjectName} 카드 한 장을 골라 봐!
            </span>
          ) : phase === 'ENROLL' ? (
            b ? (
              '어떤 수업부터 들을까?'
            ) : (
              '막은 힘을 언제 돌려줄까?'
            )
          ) : phase === 'RESULT' ? (
            s.result?.won ? (
              '1구간 통과'
            ) : (
              '등반 실패'
            )
          ) : phase === 'REWARD' ? (
            '어떤 카드를 가져갈까?'
          ) : (
            subjects[phase]
          )}
        </h1>
        {!b && phase === 'ENROLL' && <h3>대표 카드 · {cards.EN06.name}</h3>}
        {panel()}
        {s.reservedUid && (
          <p>
            시험 첫 손 예약 · {cards[s.deck.find((c) => c.uid === s.reservedUid)!.id].name} ({s.reservedUid})
          </p>
        )}
      </section>
      {deck && (
        <Modal close={() => show(false)} title={subjectName + ' · ' + s.deck.length + '장'}>
          <Book ruleset={s.ruleset} deck={s.deck} reserved={s.reservedUid} />
          <Export run data={exportRun(s)} />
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
              <h3>
                {cards[selected.id].name}
                {selected.upgrade ? '+' : ''} · {selected.uid}
              </h3>
              <CardInfo ruleset={s.ruleset} {...selected} />
              {warnings.length > 0 && (
                <p className="bad">
                  마지막 공급 카드입니다. 제거하면 {warnings.map((id) => cards[id].name).join(', ')} 사용이
                  어려워집니다.
                </p>
              )}
              <div className="row wrap">
                <button onClick={() => pick(undefined)}>다시 고르기</button>
                <button
                  className="primary"
                  data-testid="confirm-edit"
                  onClick={() => onAction({ kind: edit, uid: selected.uid })}
                >
                  {cards[selected.id].name} {edit === 'REMOVE' ? '영구 ' : ''}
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
                  <span>
                    <CardArt upgrade={c.upgrade} id={c.id} />
                  </span>
                  <span>
                    {cards[c.id].name}
                    {c.upgrade ? '+' : ''} · {c.uid}
                    {s.reservedUid === c.uid ? ' · 예약' : ''}
                    <small>{effectiveCard(c.id, c.upgrade, undefined, s.ruleset).text}</small>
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
