import { useState } from 'react'
import { cards, relics04, effectiveCard, runRuleset04, type RunCard } from '../core'
import { cardName, relicName, cardUI, targetName } from './catalog041'
import { Card041 } from './Card041'
import {
  canRemove,
  canUpgrade,
  canCopy,
  canReserve,
  reachable,
  is04,
  type Run03,
  type SchoolAction,
  type SchoolRoom,
} from '../run'
import { eventTargets, itemPrice, needsTarget, removalCost } from '../run/school'
import { Rich, Effect } from './Effects'
import { CardArt } from './CardArt'
import { CardCopy } from './CardCopy'
import { RoomArt } from './SchoolArt'
import { Relic, TargetPick } from './Projects'
import type { TermProps } from './Timetable'
import { Icon, subjects } from './common'
import data from '../../docs/brief/v0.3/data/content.json'
import wording from '../../docs/brief/v0.3/data/advanced.json'
import './school.css'

const names = {
  event: '학교 사건',
  help: '상담실',
  lunch: '급식 시간',
  shop: '학교 매점',
  infirmary: '보건실',
  empty: '빈 교실',
}
const serviceLabels = { COPY: '한 장 복사', REMOVE: '한 장 제거', TRANSFORM: '같은 과목으로 변환' }
type Intent = Omit<SchoolAction, 'kind' | 'visitId'>
type Target = { label: string; action: Intent; choices: RunCard[]; note?: string; upgrade?: boolean }

export function schoolName(r: SchoolRoom) {
  return data.events.find((e) => e.id === r.eventId)?.name ?? names[r.kind]
}

// Receipts in existing runs are stored as text. Translate only whole item
// names at the start of an outcome, without guessing from the present deck.
function receipt(s: Run03) {
  const room = s.room!
  if (!room.result) return room.result
  if (!is04(s)) return room.result.replaceAll(cards.BA01.name, cardName('BA01', s.ruleset))
  if (room.relic && room.result === relics04[room.relic].name + ' 획득')
    return relicName(room.relic, s.ruleset) + ' 획득'
  return room.result
    .split(' → ')
    .map((part) => {
      const row = Object.values(cardUI).find(
        ({ id }) => cards[id] && (part === cards[id].name || part.startsWith(cards[id].name + ' ')),
      )
      if (!row) return part
      const suffix = part.slice(cards[row.id].name.length)
      const plus = suffix.startsWith(' +')
      return cardName(row.id, s.ruleset, plus) + (plus ? suffix.slice(2) : suffix)
    })
    .join(' → ')
}

function StockCard({ id, plus, ruleset }: { ruleset: string; id: string; plus: boolean }) {
  if (ruleset === runRuleset04 && cardUI[id]) {
    const upgrade = plus ? 1 : 0
    return (
      <span className="stock041">
        <span className="mini041">
          <Card041 id={id} upgrade={upgrade} size="mini" />
        </span>
        <span>
          <small>
            <span className="sr">
              {cardUI[id].rarity} · {plus ? '강화 · ' : ''}
              {targetName(cardUI[id].target)} ·{' '}
            </span>
            {cardUI[id].subject} · {cardUI[id].role} · 정신력{' '}
            {effectiveCard(id, upgrade, undefined, ruleset).cost}
          </small>
          <b className="name041">{cardName(id, ruleset, plus)}</b>
          <CardCopy id={id} ruleset={ruleset} upgrade={upgrade} />
        </span>
      </span>
    )
  }
  return (
    <span className="shop-card">
      <span>
        <CardArt ruleset={ruleset} id={id} upgrade={plus ? 1 : 0} />
      </span>
      <span>
        <small>
          {subjects[id.slice(0, 2)]} · 정신력 {effectiveCard(id, plus ? 1 : 0, undefined, ruleset).cost}
        </small>
        <b>
          {cardName(id, ruleset)}
          {plus ? ' +' : ''}
        </b>
        <CardCopy id={id} ruleset={ruleset} upgrade={plus ? 1 : 0} />
      </span>
    </span>
  )
}
function Consequence({ s, r }: { s: Run03; r: SchoolRoom }) {
  const id = r.eventId!
  if (id === 'E01')
    return (
      <p>
        소화제는 다음 전투 첫 손 한 칸을 써요. 정신력 1로 치울 수 있어요. 도시락은 급식을 지나치면 사라져요.
      </p>
    )
  if (id === 'E14')
    return (
      <>
        <Relic s={s} id={r.relic!} />
        <p>쥐 난 다리는 다음 전투 첫 턴에만 손을 막아요.</p>
      </>
    )
  if (id === 'E11' || id === 'E12') {
    const options = [
      reachable(s, 'help') ? '상담에서 무료 제거가 나오면 한 장' : null,
      reachable(s, 'shop') ? '매점에서 ' + removalCost(s) + '원에 한 장' : null,
      reachable(s, 'infirmary') ? '보건실에서 무료 한 장' : null,
      '자습 정리 한 번으로 ' + (id === 'E12' ? '같은 백지 묶음 전부' : '한 장'),
    ].filter(Boolean)
    return (
      <p>
        {id === 'E11'
          ? '탄 보고서는 정신력 1로 그 전투에서만 치워요.'
          : '백지는 사용할 수 없어요. 턴 끝에 버려요.'}{' '}
        덱에 남아요. 반납 · {options.join(' / ')}
      </p>
    )
  }
  return null
}

export function School({ s, send }: TermProps) {
  const r = s.room!
  const [request, pick] = useState<Target>()
  const [convert, transform] = useState<RunCard>()
  const act = (input: Intent) => send({ kind: 'SCHOOL', visitId: s.visitId, ...input })
  const leave = (
    <button
      data-mint-button={r.step === 'receipt' ? 'primary' : 'secondary'}
      data-testid="school-leave"
      className={r.step === 'receipt' ? 'primary' : ''}
      onClick={() => act({ action: 'LEAVE' })}
    >
      시간표로 <Icon name="next" />
    </button>
  )
  const event = data.events.find((e) => e.id === r.eventId)
  const action = (choice: 'A' | 'B', label: string) => {
    if (needsTarget(r.eventId!, choice))
      pick({
        action: { action: choice },
        label,
        choices: eventTargets(s, r, choice),
        note:
          r.eventId === 'E11'
            ? '체력 12 지불 · 지정 강화 결과가 나오면 이 카드가 강화돼요.'
            : r.eventId === 'E08'
              ? choice === 'A'
                ? '400원 지불 · 이 기본기를 영구 제거해요.'
                : '강화 후 다음 첫 손에 예약 · 첫 턴 정신력 −1'
              : '원본은 보존해요. 35% 확률로 백지 세 장을 받아요.',
      })
    else act({ action: choice })
  }
  function panel() {
    if (r.step === 'receipt')
      return (
        <div className="school-receipt">
          <small>처리 완료</small>
          <h3 role="status">{receipt(s)}</h3>
          {leave}
        </div>
      )
    if (r.step === 'award')
      return (
        <>
          <p>체력 12를 냈어요. 강화 카드 한 장을 가져가세요.</p>
          <div className="term-options">
            {r.stock.map((id) => (
              <button data-testid={'award-' + id} key={id} onClick={() => act({ action: 'AWARD', id })}>
                <StockCard ruleset={s.ruleset} id={id} plus />
              </button>
            ))}
          </div>
        </>
      )
    if (r.step === 'extra')
      return (
        <button
          className="primary"
          onClick={() =>
            pick({
              label: '도시락 추가 강화',
              upgrade: true,
              action: { action: 'EXTRA' },
              choices: s.deck.filter((c) => canUpgrade(s, c.uid)),
            })
          }
        >
          도시락 · 급식 전 한 장 더 강화
        </button>
      )
    if (event && r.eventId) {
      const key = r.eventId
      return (
        <>
          <div className="event-grid">
            {event.choices.map((opt, i) => (
              <button
                key={opt.id}
                data-mint-button="secondary"
                data-testid={'event-' + opt.id}
                onClick={() => action(i ? 'B' : 'A', opt.name)}
              >
                <strong>
                  {opt.name}
                  <Icon name="right" size={18} />
                </strong>
                {wording.events[key][i].map((line) => (
                  <span key={line}>
                    <Rich text={line} />
                  </span>
                ))}
                {needsTarget(key, i ? 'B' : 'A') && <small>카드 지정 후 확정</small>}
                {i === 0 && key === 'E14' && <small>{r.relic && relicName(r.relic, s.ruleset)}</small>}
              </button>
            ))}
          </div>
          {r.stock.length > 0 && (
            <div className="stock-preview">
              {r.stock.map((id) => (
                <StockCard ruleset={s.ruleset} key={id} id={id} plus />
              ))}
            </div>
          )}
          <Consequence s={s} r={r} />
        </>
      )
    }
    if (r.kind === 'shop')
      return (
        <>
          <div className="shop-grid">
            {r.stock.map((id, i) => {
              const price = itemPrice(s, r, id),
                sold = r.sold.includes(id),
                bread = id === 'bread',
                removal = id === 'removal'
              const choices = removal ? s.deck.filter((c) => canRemove(s, c.uid)) : []
              const blocked =
                bread && s.hp === 80 ? '체력 가득' : removal && !choices.length ? '대상 없음' : null
              return (
                <button
                  key={id}
                  data-testid={'buy-' + id}
                  data-stock={sold ? 'sold' : blocked ? 'blocked' : s.won < price ? 'short' : 'ready'}
                  data-mint-button="secondary"
                  disabled={sold || !!blocked || s.won < price}
                  onClick={() => {
                    const buy: Intent = { action: 'BUY', id }
                    if (removal)
                      pick({
                        label: '매점 제거',
                        action: buy,
                        choices,
                        note: price + '원 지불 · 다음 매점 제거는 ' + (price + 400) + '원이에요.',
                      })
                    else act(buy)
                  }}
                >
                  {i < 2 ? (
                    <StockCard ruleset={s.ruleset} id={id} plus={i === 1} />
                  ) : (
                    <span className="shop-service">
                      <RoomArt id={bread ? 'lunch' : 'help'} />
                      <span>
                        <b>{bread ? '따끈한 빵' : '카드 한 장 제거'}</b>
                        {bread ? <Effect kind="heal">체력 12 회복</Effect> : <small>다음 제거 +400원</small>}
                      </span>
                    </span>
                  )}
                  <strong>
                    {sold
                      ? '판매 완료'
                      : price.toLocaleString('ko-KR') +
                        '원' +
                        (blocked ? ' · ' + blocked : s.won < price ? ' · 부족' : '')}
                  </strong>
                </button>
              )
            })}
          </div>
          {r.result && <p role="status">{receipt(s)}</p>}
          {leave}
        </>
      )
    if (r.kind === 'help') {
      if (convert)
        return (
          <>
            <p>
              {cardName(convert.id, s.ruleset, convert.upgrade)} 대신 하나를 골라요. 강화와 사본 여부는
              유지돼요.
            </p>
            <div className="term-options">
              {r.offers[convert.uid].map((id) => (
                <button key={id} onClick={() => act({ action: 'TRANSFORM', uid: convert.uid, id })}>
                  <StockCard ruleset={s.ruleset} id={id} plus={!!convert.upgrade} />
                </button>
              ))}
            </div>
            <button onClick={() => transform(undefined)}>취소</button>
          </>
        )
      return (
        <>
          <p>무료 상담은 한 번이에요. 카드를 정한 뒤에도 취소할 수 있어요.</p>
          <div className="term-options">
            {r.services.map((service) => (
              <button
                key={service}
                data-testid={'service-' + service}
                onClick={() =>
                  pick({
                    label: serviceLabels[service],
                    action: { action: service },
                    choices: s.deck.filter((c) =>
                      service === 'TRANSFORM'
                        ? !!r.offers[c.uid]
                        : service === 'COPY'
                          ? canCopy(s, c.uid)
                          : canRemove(s, c.uid),
                    ),
                    note:
                      service === 'TRANSFORM'
                        ? '다음 화면에서 두 후보를 보고 취소할 수 있어요.'
                        : service === 'COPY'
                          ? '강화는 유지돼요. 사본은 융합 재료로 셀 수 없어요.'
                          : '선택한 카드 한 장을 영구 제거해요.',
                  })
                }
              >
                {serviceLabels[service]} <Icon name="next" />
              </button>
            ))}
          </div>
          {leave}
        </>
      )
    }
    const lunch = r.kind === 'lunch',
      medical = r.kind === 'infirmary',
      amount = lunch ? 12 : medical ? 16 : 4
    const pollution = s.deck.filter((c) => c.type === 'pollution' && !c.temporary)
    return (
      <>
        {r.result && <p>{receipt(s)}</p>}
        <div className="row wrap term-actions">
          {(lunch || s.hp < 80) && (
            <button data-testid="school-heal" onClick={() => act({ action: 'HEAL' })}>
              <Effect kind="heal">
                {s.hp < 80
                  ? '체력 ' + amount + ' 회복 · ' + s.hp + ' → ' + Math.min(80, s.hp + amount)
                  : '그대로 식사하기'}
              </Effect>
              {lunch && s.reservedUid ? ' · 예약 유지' : ''}
            </button>
          )}
          {lunch && s.reservation !== 'reward' && (
            <button
              data-testid="lunch-reserve"
              onClick={() =>
                pick({
                  label: '시험 첫 손 예약',
                  action: { action: 'RESERVE' },
                  choices: s.deck.filter((c) => canReserve(s, c.uid)),
                  note: s.reservedUid
                    ? '기존 예약을 해제하고 이 카드로 교체해요.'
                    : '첫 손에 이 카드를 포함해요.',
                })
              }
            >
              시험 첫 손 예약{s.reservedUid ? ' · 기존 예약 해제' : ''}
            </button>
          )}
          {medical && !!pollution.length && (
            <button
              onClick={() => pick({ label: '오염 제거', choices: pollution, action: { action: 'CLEAN' } })}
            >
              오염 한 장 제거
            </button>
          )}
          {!lunch && (!medical || (s.hp === 80 && !pollution.length)) && (
            <button onClick={() => act({ action: 'BLOCK' })}>
              다음 전투 <Effect kind="guard">방어 +5</Effect>
            </button>
          )}
        </div>
      </>
    )
  }
  const art = r.eventId ?? r.kind
  return (
    <div className="school-panel" data-kind={r.kind}>
      <div className="school-scene">
        <RoomArt id={art} />
        {event ? (
          <p>{event.scene}</p>
        ) : (
          <b>
            {r.kind === 'shop'
              ? '상품마다 한 번씩 구입할 수 있어요.'
              : r.kind === 'help'
                ? '무엇을 도와줄까?'
                : r.kind === 'infirmary'
                  ? '잠깐 쉬어 가자.'
                  : r.kind === 'lunch'
                    ? '오늘의 급식은?'
                    : '아직 아무도 없는 교실이야.'}
          </b>
        )}
      </div>
      <div className="school-menu">{panel()}</div>
      {request && (
        <TargetPick
          s={s}
          choices={request.choices}
          label={request.label}
          upgrade={request.upgrade}
          cancel={() => pick(undefined)}
          note={(card) =>
            [
              request.note,
              card.type === 'basic' &&
              s.deck.filter((v) => v.type === 'basic').length === 1 &&
              request.action.action !== 'COPY'
                ? '마지막 기본기예요. 가공 대상이 없어질 수 있어요.'
                : '',
            ].join(' ')
          }
          accept={(c) => {
            if (request.action.action === 'TRANSFORM') {
              pick(undefined)
              transform(c)
            } else act({ ...request.action, uid: c.uid })
          }}
        />
      )}
    </div>
  )
}
