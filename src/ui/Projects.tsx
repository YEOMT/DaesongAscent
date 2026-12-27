import { useState } from 'react'
import { cards, relics04, type RunCard } from '../core'
import {
  is04,
  relicReady,
  canRemove,
  canUpgrade,
  canCraft,
  editPossible,
  linkReady,
  linkAvailable,
  qualified,
  fusionId,
  type Run03,
} from '../run'
import { CardInfo } from './CardInfo'
import { CardArt } from './CardArt'
import { Card041 } from './Card041'
import { RelicPicture } from './Art041'
import { cardUI, cardName, relicName, relicUI } from './catalog041'
import { CardCopy } from './CardCopy'
import { Rich, Effect } from './Effects'
import { RelicArt } from './SchoolArt'
import { MintIcon } from './mintCassette/MintIcon'
import { Modal, subjects, Icon } from './common'
import { copyLabel, CardMeta } from './Review'
import { Faculty, type TermProps } from './Timetable'
import data from '../../docs/brief/v0.3/data/content.json'
import text from '../../docs/brief/v0.3/data/advanced.json'
import './projects.css'

const requirements: Record<string, string> = {
  guard: '방어',
  pay: '체력 지불',
  'heat+cool': '열 획득과 소비',
  'part+spend2': '부품 획득과 2개 소비',
  landing: '매트 착지 또는 낙법 구르기',
  twoClasses: '서로 다른 두 과목',
  cashGuard: '방어를 쓰는 공격',
  blockCard: '방어 카드',
  dodge: '회피',
  useHeat: '열 활용',
  burn: '화상',
  usePart: '부품 소비',
  'mod+basic': '기본기와 가공',
  scrap: '직접 버리기',
  momentum: '기세',
  comeback: '역전 카드와 공격',
  'blockCard+attack': '방어 카드와 공격',
  basic: '기본기',
  attack: '공격',
}
export function Relic({ id, s }: { id: string; s: Run03 }) {
  const current = is04(s)
  const relic = current ? relics04[id] : data.relics.find((r) => r.id === id)!
  if (!relic) throw new Error('유물 정보 누락 ' + id)
  const inactive = current && s.relics.includes(id) && !relicReady(s, id)
  return (
    <span
      className="relic"
      data-inactive={inactive}
      data-owned-relic={current && s.relics.includes(id) ? id : undefined}
    >
      {current ? (
        <span className="legend041">
          <RelicPicture id={id} />
        </span>
      ) : (
        <RelicArt id={id} />
      )}
      <span>
        <b>{current ? relicName(id, s.ruleset) : relic.name}</b>
        <small>
          <Rich text={current ? relicUI[id].effectText : text.relics[id as keyof typeof text.relics]} />
        </small>
        {inactive && (
          <small className="bad">현재 덱에서 발동 불가 · {requirements[relics04[id].requires]} 필요</small>
        )}
      </span>
    </span>
  )
}

export function RelicOffer({ s, send }: TermProps) {
  return (
    <>
      {s.phase === 'EXAM_GIFT' && (
        <p className="term-note">첫 시험 합격 · 잃은 체력 절반 회복 · 교재비 500원 수령</p>
      )}
      <p>
        전투마다 한 번 발동해요.{' '}
        {s.phase === 'EXAM_GIFT'
          ? '한 개를 고르거나 넘기면 두 번째 수강 신청으로 이동해요.'
          : '가방에 넣을 유물을 고르세요.'}
      </p>
      <div className="term-options">
        {s.relicOffer.map((id) => (
          <button
            data-testid={'relic-' + id}
            key={id}
            onClick={() => send({ kind: 'RELIC', visitId: s.visitId, id })}
          >
            <Relic s={s} id={id} />
          </button>
        ))}
      </div>
      <button
        data-mint-button="secondary"
        data-testid="relic-skip"
        onClick={() => send({ kind: 'RELIC', visitId: s.visitId, id: null })}
      >
        이번엔 넘기기
      </button>
    </>
  )
}
export function Progress({ s }: { s: Run03 }) {
  return (
    <span className="pair-progress">
      <MintIcon name="Grade.융합" size={23} />
      {s.enrolled.map((k) => (
        <span key={k} data-course={k} data-ready={qualified(s.deck, k) >= 2}>
          {subjects[k]} {qualified(s.deck, k)}/2
        </span>
      ))}
    </span>
  )
}
const sources: Record<string, string> = {
  TE_EN: '방어를 얻는 카드',
  SC_PE: '체력 지불 카드',
  TE_SC: '체력 지불 카드',
  EN_SC: '체력 지불 카드',
  TE_PE: '글루건 예열과 가공할 기본기',
  EN_PE: '간접 의문문',
}
export function Synergy({ s, send }: TermProps) {
  const id = fusionId(s)
  const available = linkAvailable(s)
  return (
    <>
      {id && (
        <section className="pair-book">
          <Progress s={s} />
          {is04(s) ? (
            <div className="fusion-preview041" data-fusion-preview={id}>
              <span className="mini041">
                <Card041 id={id} size="mini" upgrade={0} />
              </span>
              <div>
                <h3>
                  {cardName(id, s.ruleset)} · 연계 {s.activeLink ? '켜짐' : '꺼짐'}
                </h3>
                <CardCopy id={id} ruleset={s.ruleset} />
              </div>
            </div>
          ) : (
            <h3>
              {cards[id].name} · 연계 {s.activeLink ? '켜짐' : '꺼짐'}
            </h3>
          )}
          <p>
            <Rich text={text.pairs[id as keyof typeof text.pairs].link} /> 전투당 한 번
          </p>
          {!available ? (
            <p>과목별로 정규 원본이 한 종류씩 필요해요.</p>
          ) : (
            !linkReady(s) && (
              <p>
                발동에 필요한 카드 ·{' '}
                {is04(s) && id === 'EN_PE'
                  ? '회피 카드'
                  : is04(s) && id === 'TE_PE'
                    ? '가공 카드와 기본기'
                    : sources[id]}
              </p>
            )
          )}
          {available && ['MAP', 'PROJECT', 'MAINTENANCE'].includes(s.phase) && (
            <button
              data-mint-button="secondary"
              aria-pressed={!!s.activeLink}
              data-testid="toggle-link"
              onClick={() => send({ kind: 'LINK', enabled: !s.activeLink })}
            >
              {s.activeLink ? '연계 끄기' : '연계 켜기'}
            </button>
          )}
          <p>
            {s.madePairs.length
              ? '융합 제작 완료'
              : s.projectUsed
                ? '이번 구간의 프로젝트를 사용했어요.'
                : '과목마다 서로 다른 정규 원본 두 종류가 있으면 프로젝트로 융합할 수 있어요. 사본은 세지 않아요.'}
          </p>
        </section>
      )}
      {s.relics.length > 0 && (
        <div className="relic-bag">
          <h3>가방</h3>
          {s.relics.map((id) => (
            <Relic s={s} key={id} id={id} />
          ))}
        </div>
      )}
    </>
  )
}

export function TargetPick({
  s,
  choices,
  label,
  accept,
  cancel,
  note,
  upgrade = false,
}: {
  s: Run03
  choices: RunCard[]
  label: string
  accept: (c: RunCard) => void
  cancel: () => void
  note?: (card: RunCard) => string
  upgrade?: boolean
}) {
  const [picked, pick] = useState<RunCard>()
  const inspect = picked && choices.find((c) => c.uid === picked.uid)
  return (
    <Modal title={label} close={cancel}>
      {inspect ? (
        <>
          <h3 className="term-edit-title">
            {copyLabel(s.deck, inspect, s.ruleset)}
            {upgrade && (
              <>
                {' '}
                <Icon name="next" /> {cardName(inspect.id, s.ruleset, 1)}
              </>
            )}
          </h3>
          <CardInfo ruleset={s.ruleset} id={inspect.id} upgrade={upgrade && !is04(s) ? 1 : inspect.upgrade} />
          {(inspect.uid === s.reservedUid || (is04(s) && inspect.uid === s.companionUid)) && (
            <p>첫 손에 예약된 카드예요.</p>
          )}
          {note && <p>{note(inspect)}</p>}
          <div className="row wrap">
            <button onClick={() => pick(undefined)}>다시 고르기</button>
            <button
              data-mint-button="primary"
              data-testid="term-confirm"
              className="primary"
              onClick={() => accept(inspect)}
            >
              {label} 확정
            </button>
          </div>
        </>
      ) : (
        <div className={is04(s) ? 'pick041' : 'pick-grid'}>
          {choices.map((c) => (
            <button key={c.uid} data-testid={'target-' + c.uid} onClick={() => pick(c)}>
              <span className={is04(s) ? 'mini041' : undefined}>
                {is04(s) && cardUI[c.id] ? (
                  <Card041 id={c.id} size="mini" upgrade={c.upgrade} />
                ) : (
                  <CardArt ruleset={s.ruleset} id={c.id} upgrade={c.upgrade} />
                )}
              </span>
              <span>
                {copyLabel(s.deck, c, s.ruleset)}
                {is04(s) && <CardMeta card={c} />}
                {c.uid === s.reservedUid || (is04(s) && c.uid === s.companionUid) ? ' · 예약' : ''}
                <small>
                  <CardCopy ruleset={s.ruleset} id={c.id} upgrade={c.upgrade} />
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}

export function Workshop({ s, send }: TermProps) {
  const [edit, select] = useState<'REMOVE' | 'UPGRADE' | 'RESERVE'>()
  const visitId = s.visitId
  const voucher = s.phase === 'VOUCHER'
  const project = s.phase === 'PROJECT'
  const reselect = s.phase === 'RESELECT'
  const early = project && s.period % 20 === 7
  const pair = project && fusionId(s)
  const eligible = (kind: typeof edit) =>
    s.deck.filter((c) =>
      kind === 'REMOVE'
        ? canRemove(s, c.uid)
        : kind === 'UPGRADE'
          ? canUpgrade(s, c.uid)
          : c.type !== 'pollution' && !c.temporary,
    )
  const group = (c: RunCard) =>
    !early && c.id === 'BLANK' && c.groupId
      ? s.deck.filter((v) => v.groupId === c.groupId && v.id === 'BLANK').length
      : 0
  const reason = (c: RunCard) => {
    if (edit === 'UPGRADE')
      return is04(s) ? '강화하면 ' + cardName(c.id, s.ruleset, 1) + '가 돼요.' : '강화한 뒤의 효과예요.'
    if (edit === 'RESERVE')
      return s.reselectFrom === 'event' ? '다음 전투 첫 손에 들어와요.' : '시험 첫 손에 들어와요.'
    if (group(c)) return '이 사건의 백지 ' + group(c) + '장을 한 번에 반납해요.'
    if (
      (fusionId(s) === 'TE_PE' || (is04(s) && s.deck.some((c) => c.id === 'TE05'))) &&
      c.type === 'basic' &&
      s.deck.filter((v) => v.type === 'basic').length === 1
    )
      return '마지막 기본기예요. ' + cardName('TE05', s.ruleset) + '로 가공할 카드가 사라져요.'
    const rest = s.deck.filter((v) => v.uid !== c.uid)
    if (s.enrolled.some((k) => qualified(rest, k) < qualified(s.deck, k)))
      return '덱에서 이 원본을 지우면 과목 종류가 줄어들어요. 만든 융합은 남아요.'
    return '덱에서 이 카드 한 장을 영구 제거해요.'
  }
  return (
    <>
      {voucher ? (
        <p>개조권으로 한 장을 강화하거나 넘길 수 있어요.</p>
      ) : reselect ? (
        <p>예약한 카드를 제거했어요. 새 카드를 고르거나 예약을 포기하세요.</p>
      ) : (
        <p>
          {project
            ? early
              ? '정예 특전 · 지금 프로젝트를 진행하거나 자습까지 미룰 수 있어요.'
              : '구간마다 한 번 사용할 수 있어요. 프로젝트 뒤에는 정비가 한 번 더 남아요.'
            : '한 장을 강화하거나 제거할 수 있어요. 정비를 마치면 시험으로 향합니다.'}
        </p>
      )}
      {pair && (
        <section className="fusion-ticket">
          {is04(s) ? (
            <span className="dual041">
              <Card041 id={pair} upgrade={0} size="tile" />
            </span>
          ) : (
            <span className="fusion-art">
              <CardArt ruleset={s.ruleset} id={pair} />
            </span>
          )}
          <div>
            <Progress s={s} />
            {is04(s) ? (
              <h3>{cardName(pair, s.ruleset)} 제작</h3>
            ) : (
              <>
                <h3>
                  {cards[pair].name} · 정신력 {cards[pair].cost}
                </h3>
                <Rich text={text.pairs[pair as keyof typeof text.pairs].lines} />
              </>
            )}
            <small>
              {canCraft(s)
                ? '재료를 남기고 융합 카드 한 장을 더해요.'
                : '각 과목에서 이름이 다른 원본 두 종류씩 필요해요.'}
            </small>
          </div>
          <button
            className="primary"
            data-mint-button="primary"
            data-testid="craft"
            disabled={!canCraft(s)}
            onClick={() => send({ kind: 'CRAFT', visitId })}
          >
            융합 제작 <Icon name="next" />
          </button>
        </section>
      )}
      <div className="row wrap term-actions">
        {reselect ? (
          <button className="primary" onClick={() => select('RESERVE')}>
            다시 예약
          </button>
        ) : (
          (['UPGRADE', 'REMOVE'] as const)
            .filter((k) => !voucher || k === 'UPGRADE')
            .map((kind) => (
              <button
                data-testid={kind}
                disabled={!eligible(kind).length}
                key={kind}
                onClick={() => select(kind)}
              >
                {kind === 'UPGRADE' ? '한 장 강화' : '한 장 제거'}
              </button>
            ))
        )}
        {early && (
          <button data-testid="defer" onClick={() => send({ kind: 'DEFER', visitId })}>
            자습까지 미루기
          </button>
        )}
        {project && !editPossible(s) && (
          <button onClick={() => send({ kind: 'FALLBACK', visitId })}>
            <Effect kind="heal">체력 8 회복</Effect>
          </button>
        )}
        {!project && (
          <button data-testid="pass" onClick={() => send({ kind: 'PASS', visitId })}>
            {voucher ? '넘기기' : reselect ? '예약 포기' : '정비 건너뛰기'}
          </button>
        )}
      </div>
      {!voucher && !reselect && !early && <Faculty course={s.currentTeacher!} second={s.region === 2} />}
      {edit && (
        <TargetPick
          s={s}
          label={edit === 'REMOVE' ? '영구 제거' : edit === 'UPGRADE' ? '강화' : '첫 손 예약'}
          choices={eligible(edit)}
          cancel={() => select(undefined)}
          note={reason}
          upgrade={edit === 'UPGRADE'}
          accept={(c) => send({ kind: edit, uid: c.uid, visitId })}
        />
      )}
    </>
  )
}
