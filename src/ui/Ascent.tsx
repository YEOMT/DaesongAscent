import { useState, type ReactNode } from 'react'
import { canRemove, canUpgrade, periods, exportRun, type RunState, type RunAction } from '../run'
import { cardDetails, cards, effectiveCard, enemies, type RunCard } from '../core'
import { afterSchool } from '../run/afterSchool'
import { visitorSlots, visitors } from '../content/visitors'
import { Actor } from '../presentation'
import { Classroom } from './Classroom'
import { CardArt } from './CardArt'
import { CardInfo, Exam } from './CardInfo'
import { moves } from './Details'
import { Export, Modal, Icon } from './common'

const names = { 1: '첫 수업', 4: '복도 질주', 7: '실습', 10: '상담', 13: '급식', 17: '자습', 20: '영어 시험' }
const subjects = {
  ENROLL: '영어 수강 신청',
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
function Book({ deck, reserved }: { deck: RunCard[]; reserved: string | null }) {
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
            <CardInfo {...c} />
          </details>
        </li>
      ))}
    </ul>
  )
}
function Teacher() {
  return (
    <div className="teacher">
      <div className="portrait">
        <Actor id="exam" kind="teacher" />
      </div>
      <div>
        <h3>
          20교시 · {enemies.teacher.name} / {enemies.teacher.hp}
        </h3>
        <Exam />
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
  enroll: (course?: 'afterSchool') => void
  retry: () => void
}) {
  const [deck, show] = useState(false)
  const [edit, choose] = useState<Edit>()
  const [selected, pick] = useState<RunCard>()
  const phase = s.phase
  const track = afterSchool(s.seed)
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
        ? cardDetails(selected.id).upgradeText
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
      case 'ENROLL':
        return (
          <>
            <div className="pairing">
              <div className="sample">
                <CardInfo id="EN06" />
              </div>
              <Teacher />
            </div>
            <div className="row wrap">
              <button data-testid="enroll" className="primary" onClick={() => enroll()}>
                영어 수강 확정 <Icon name="next" />
              </button>
              <button className="extraClass" data-testid="enroll-after" onClick={() => enroll('afterSchool')}>
                <span>
                  <Actor id="after-preview" kind={visitorSlots[track.one][0]} />
                </span>
                방과 후 코스 <Icon name="next" />
              </button>
            </div>
          </>
        )
      case 'REWARD':
        return (
          <>
            <p>덱에 한 장을 더하거나 지금 구성을 유지하세요.</p>
            <div className="offers">
              {s.offer!.cards.map((id) => (
                <article key={id}>
                  <h3>{cards[id].name}</h3>
                  <CardInfo id={id} />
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
                      {route === 'CAMPUS' ? '교내 · 카드 제안' : '교외 · 카드 제안과 추가 강화 1회. 정비를 미리 쓸 수 있어요.'}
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
                  {route === 'NOISE'
                    ? '스피커 24 · 카드 제안'
                    : '킥보드 42 + 스피커 24 · 카드 제안과 추가 강화 1회. 17교시 정비를 미리 쓸 수 있어요.'}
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
            {phase === 'STUDY' && <Teacher />}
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
                ? '영어 시험 합격'
                : s.result && enemies[s.result.source].name + '의 ' + moves[s.result.move] + '에 패배'}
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
            <Book deck={s.deck} reserved={s.reservedUid} />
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
              {s.course && n === 4 ? '교내 탐색' : names[n]}
            </li>
          ))}
        </ol>
        <small>
          {s.course ? '방과 후 · ' : ''}
          {s.period}교시 · {subjects[phase]}
        </small>
        <h1>
          {phase === 'ENROLL'
            ? '막은 힘을 언제 돌려줄까?'
            : phase === 'RESULT'
              ? s.result?.won
                ? '1구간 통과'
                : '등반 실패'
              : phase === 'REWARD'
                ? '어떤 카드를 가져갈까?'
                : subjects[phase]}
        </h1>
        {phase === 'ENROLL' && <h3>대표 카드 · {cards.EN06.name}</h3>}
        {panel()}
        {s.reservedUid && (
          <p>
            시험 첫 손 예약 · {cards[s.deck.find((c) => c.uid === s.reservedUid)!.id].name} ({s.reservedUid})
          </p>
        )}
      </section>
      {deck && (
        <Modal close={() => show(false)} title={'영어 · ' + s.deck.length + '장'}>
          <Book deck={s.deck} reserved={s.reservedUid} />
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
              <CardInfo {...selected} />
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
                    <CardArt id={c.id} />
                  </span>
                  <span>
                    {cards[c.id].name}
                    {c.upgrade ? '+' : ''} · {c.uid}
                    {s.reservedUid === c.uid ? ' · 예약' : ''}
                    <small>{effectiveCard(c.id, c.upgrade).text}</small>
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
