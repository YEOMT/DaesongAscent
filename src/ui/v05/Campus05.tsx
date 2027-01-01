import { is08, is091 } from '../../run'
import { relics091 } from '../../content/relics091'
import { useState } from 'react'
import {
  isFestivalRun,
  is07,
  isStoryRun,
  canReselect071,
  canCopy,
  canRemove,
  canUpgrade,
  canReserve,
  canCraft05,
  fusionOptions05,
  publicEvent05,
  type SchoolAction,
} from '../../run'
import { itemPrice } from '../../run/school'
import type { RunCard } from '../../core'
import { RoomArt } from '../SchoolArt'
import { Event05 } from './Event05'
import { useStoryArrival071 } from '../v071/Story071'
import { Receipt071, hasProp, Changes071 } from '../v071/Note071'
import { Action05, Choice05, PairCount, Pick05, bossHand, type Actions05 } from './Choices'
import { MintIcon } from '../mintCassette/MintIcon'
import { cardUI, displayCopy } from '../catalog041'
import { Card041 } from '../Card041'
import { Modal } from '../common'
import { copyLabel } from '../Review'

const verbs = {
  PICK: '카드 선택',
  REMOVE: '카드 제거',
  UPGRADE: '강화',
  RESERVE: '다음 전투 첫 손패에 넣기',
  COPY: '카드 복사',
  TRANSFORM: '카드 교체',
}
type Request = {
  title: string
  list: RunCard[]
  accept: (c: RunCard) => void
  confirm?: boolean
  confirmLabel?: (c: RunCard) => string
}

export function Workshop05({ s, send, expose }: Actions05) {
  const project = s.phase === 'PROJECT',
    voucher = s.phase === 'VOUCHER',
    reserve = s.phase === 'RESELECT'
  const [request, pick] = useState<Request>()
  const [craft, select] = useState(false)
  const visitId = s.visitId
  const upgrades = s.deck.filter((c) => canUpgrade(s, c.uid))
  const removal = s.deck.filter((c) => canRemove(s, c.uid))
  const reserveList = s.deck.filter((c) =>
    reserve && isStoryRun(s) ? canReselect071(s, c.uid) : canReserve(s, c.uid),
  )
  const options =
    project || (is08(s) && s.phase === 'MAINTENANCE')
      ? fusionOptions05(s).filter((id) => !isFestivalRun(s) || canCraft05(s, id))
      : []
  const repair = reserve && is091(s) && s.repair091
  const title = repair
    ? relics091[repair.id].name + ' · 무료 재지정'
    : reserve
      ? s.reselectFrom === 'event'
        ? verbs.RESERVE
        : bossHand(s) + '에 넣기'
      : voucher
        ? '카드 강화'
        : project
          ? '특별 정비'
          : is07(s) && s.floor === 97
            ? '마지막 자습'
            : '자습'
  const edit = (kind: 'REMOVE' | 'UPGRADE' | 'RESERVE', list: RunCard[]) =>
    pick({
      title: kind === 'RESERVE' ? bossHand(s) + '에 넣기' : verbs[kind],
      list,
      confirm: kind === 'REMOVE',
      accept: (c) => send({ kind, visitId, uid: c.uid }),
    })
  const fallback = !upgrades.length && !removal.length && !options.some((id) => canCraft05(s, id))
  return (
    <>
      <RoomArt id="study" />
      <h1>{title}</h1>
      {reserve || voucher ? (
        <Pick05
          s={s}
          list={reserve ? reserveList : upgrades}
          title=""
          accept={(c) => send({ kind: reserve ? 'RESERVE' : 'UPGRADE', visitId, uid: c.uid })}
        />
      ) : (
        <div className="actions05">
          {!!options.length && (
            <Action05
              icon="Grade.융합"
              onClick={() => {
                select(true)
                expose?.({ kind: 'CRAFT', id: s.visitId })
              }}
            >
              카드 융합
            </Action05>
          )}
          {!!upgrades.length && (
            <Action05 icon="Glyph.up" onClick={() => edit('UPGRADE', upgrades)}>
              강화
            </Action05>
          )}
          {!!removal.length && (
            <Action05 icon="UI.trash" onClick={() => edit('REMOVE', removal)}>
              카드 제거
            </Action05>
          )}
          {!project && (
            <Action05 icon="UI.hand" onClick={() => edit('RESERVE', reserveList)}>
              {bossHand(s)}에 넣기
            </Action05>
          )}
          {project && fallback && (
            <Action05 icon="Icon.heart" onClick={() => send({ kind: 'FALLBACK', visitId })}>
              체력 8 회복
            </Action05>
          )}
        </div>
      )}
      {project
        ? s.local !== (is07(s) && s.stage === 5 ? 17 : 19) && (
            <button onClick={() => send({ kind: 'DEFER', visitId })}>미루기</button>
          )
        : !repair && <button onClick={() => send({ kind: 'PASS', visitId })}>건너뛰기</button>}
      {request && <Pick05 {...request} s={s} close={() => pick(undefined)} />}
      {craft && (
        <Modal title="카드 융합" close={() => select(false)}>
          <p>두 과목에서 각각 2종 필요 · 복사본 제외</p>
          <p>융합에 쓴 원본은 덱에 남습니다.</p>
          <div className="fusion05">
            {options.map((id) => (
              <button
                key={id}
                disabled={!canCraft05(s, id)}
                onClick={() => send({ kind: 'CRAFT', visitId, pair: id })}
              >
                <Card041 id={id} ruleset={s.ruleset} />
                <PairCount s={s} id={id} />
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}

export function Campus05({ s, send, expose }: Actions05) {
  useStoryArrival071(s)
  const [request, pick] = useState<Request>()
  const [convert, exchange] = useState<RunCard>()
  const r = s.room!
  const act = (action: SchoolAction['action'], uid?: string, id?: string) =>
    send({ kind: 'SCHOOL', visitId: r.visitId, action, ...(uid ? { uid } : {}), ...(id ? { id } : {}) })
  const leave = (
    <button data-testid="leave" onClick={() => act('LEAVE')}>
      나가기 <MintIcon name="Icon.right" />
    </button>
  )
  if (r.step === 'receipt' && r.kind === 'event')
    return (
      <Receipt071
        room={r}
        opening={s.bossUid && !s.eventUid ? bossHand(s) : undefined}
        close={() => act('LEAVE')}
      />
    )
  if (r.step === 'receipt')
    return (
      <div className="receipt05" role="status">
        <MintIcon name="Preview.check" size={42} />
        <h2>{r.line}</h2>
        <p>{displayCopy(r.result ?? '').replace('보스 시작 손패', bossHand(s))}</p>
        {leave}
      </div>
    )
  if (r.step === 'award')
    return (
      <>
        <h2>{r.line}</h2>
        {r.gain && <Changes071 gain={r.gain} />}
        <div className="picks05">
          {r.stock.map((id) => (
            <Choice05
              s={s}
              card={{ id, upgrade: !hasProp(r.eventId) && r.eventId !== 'E29' && r.eventId !== 'E99' }}
              label="받기"
              key={id}
              select={() => act('AWARD', undefined, id)}
            />
          ))}
        </div>
        {is08(s) && r.eventId === 'E99' && <button onClick={() => act('CANCEL')}>취소</button>}
        {hasProp(r.eventId) && (
          <button type="button" onClick={() => act('LEAVE')}>
            건너뛰기
          </button>
        )}
      </>
    )
  if (r.step === 'extra' || r.step === 'target') {
    const extra = r.step === 'extra'
    return (
      <>
        {r.line && <p>{r.line}</p>}
        <Pick05
          s={s}
          title={
            extra
              ? '추가 강화'
              : r.task === 'PICK'
                ? r.eventId === 'E58'
                  ? '교체할 카드'
                  : r.selected?.length
                    ? '두 번째 카드'
                    : '첫 번째 카드'
                : verbs[r.task!]
          }
          list={s.deck.filter((c) => (extra ? canUpgrade(s, c.uid) : r.targets.includes(c.uid)))}
          confirm={r.task === 'REMOVE'}
          accept={(c) => act(extra ? 'EXTRA' : 'TARGET', c.uid)}
        />
        {is08(s) && (r.eventId === 'E99' || r.eventId === 'E97') && (
          <button onClick={() => act('CANCEL')}>취소</button>
        )}
        {extra && <button onClick={() => act('LEAVE')}>건너뛰기</button>}
      </>
    )
  }
  if (r.kind === 'event')
    return (
      <Event05
        final094={s.ruleset === 'run-0.9.4'}
        canFight={r.canFight}
        scene={publicEvent05(s)!}
        flags={r.flags}
        choose={(option) => act(option)}
      />
    )
  const remove = s.deck.filter((c) => canRemove(s, c.uid))
  const status = s.deck.filter((c) => c.type === 'pollution')
  const eligible = s.deck.filter((c) => canUpgrade(s, c.uid))
  const lunch = r.kind === 'lunch',
    nurse = r.kind === 'infirmary',
    help = r.kind === 'help',
    shop = r.kind === 'shop'
  return (
    <>
      {!shop && <RoomArt id={r.kind} />}
      <h1>{shop ? '매점' : help ? '상담' : nurse ? '보건실' : lunch ? '급식' : '빈 교실'}</h1>
      {shop ? (
        <div className="shop05">
          {r.stock.map((id, i) => {
            if (id.startsWith('VOUCHER-'))
              return (
                <button type="button" key={id} disabled>
                  품절
                </button>
              )
            const cost = itemPrice(s, r, id)
            const sold = r.sold.includes(id)
            const price = cost.toLocaleString('ko-KR') + '원'
            const shortage = s.won < cost ? ' · ' + (cost - s.won).toLocaleString('ko-KR') + '원 부족' : ''
            const label = sold ? '구매함' : price + shortage
            const disabled = sold || s.won < cost
            const buy = (uid?: string) => act('BUY', uid, id)
            return cardUI[id] ? (
              <Choice05
                s={s}
                card={{ id, upgrade: i === 1 }}
                key={id}
                label={label}
                disabled={disabled}
                select={() => buy()}
                testId={'buy-' + id}
              />
            ) : id === 'bread' ? (
              <button
                key={id}
                disabled={disabled || s.hp === 80}
                data-testid="buy-bread"
                onClick={() => buy()}
              >
                <RoomArt id="lunch" />빵 ·{' '}
                {s.hp === 80 ? '체력 가득' : '체력 ' + Math.min(12, 80 - s.hp) + ' 회복'}
                <b>{label}</b>
              </button>
            ) : (
              <button
                key={id}
                disabled={disabled || !remove.length}
                data-testid="buy-removal"
                onClick={() =>
                  pick({
                    title: '카드 제거 · ' + price,
                    list: remove,
                    confirm: true,
                    confirmLabel: (c) => copyLabel(s.deck, c, s.ruleset) + ' 제거 · ' + price,
                    accept: (c) => buy(c.uid),
                  })
                }
              >
                <RoomArt id="help" />
                카드 제거<b>{label}</b>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="actions05">
          {help &&
            r.services.map((service) => (
              <Action05
                key={service}
                icon={service === 'REMOVE' ? 'UI.trash' : service === 'COPY' ? 'Icon.cards' : 'Icon.retry'}
                onClick={() =>
                  pick({
                    title: verbs[service],
                    confirm: service === 'REMOVE',
                    list: s.deck.filter((c) =>
                      service === 'TRANSFORM'
                        ? r.offers[c.uid]?.length
                        : service === 'COPY'
                          ? canCopy(s, c.uid)
                          : canRemove(s, c.uid),
                    ),
                    accept: (c) => {
                      if (service === 'TRANSFORM') {
                        pick(undefined)
                        exchange(c)
                        expose?.({ kind: 'SWAP', id: c.uid })
                      } else act(service, c.uid)
                    },
                  })
                }
              >
                {verbs[service]}
              </Action05>
            ))}
          {is08(s) && (nurse || lunch) && (
            <>
              <Action05
                icon="Icon.heart"
                testId="school-heal"
                disabled={s.hp >= 80}
                onClick={() => act('HEAL')}
              >
                {s.hp >= 80
                  ? '체력 가득'
                  : '체력 ' +
                    Math.min(
                      80 - s.hp,
                      nurse
                        ? (s.ruleset === 'run-0.9.1' ||
                            s.ruleset === 'run-0.9.2' ||
                            s.ruleset === 'run-0.9.3' ||
                            s.ruleset === 'run-0.9.4') &&
                          s.relics.includes('B05')
                          ? 6
                          : 12
                        : 8,
                    ) +
                    ' 회복'}
              </Action05>
              {nurse && (
                <Action05
                  icon="Glyph.up"
                  testId="school-upgrade"
                  disabled={!eligible.length}
                  onClick={() =>
                    pick({ title: '카드 강화', list: eligible, accept: (c) => act('UPGRADE', c.uid) })
                  }
                >
                  {eligible.length ? '카드 강화' : '강화할 카드 없음'}
                </Action05>
              )}
            </>
          )}
          {!is08(s) && (!help || !r.services.length) && s.hp < 80 && (
            <Action05 icon="Icon.heart" testId="school-heal" onClick={() => act('HEAL')}>
              체력 {nurse ? 12 : lunch ? 8 : 4} 회복
            </Action05>
          )}
          {lunch && (
            <Action05
              icon="UI.hand"
              onClick={() =>
                pick({
                  title: bossHand(s) + '에 넣기',
                  list: s.deck.filter((c) => canReserve(s, c.uid)),
                  accept: (c) => act('RESERVE', c.uid),
                })
              }
            >
              {bossHand(s)}에 넣기
            </Action05>
          )}
          {!is08(s) && nurse && !!status.length && (
            <Action05
              icon="UI.trash"
              onClick={() =>
                pick({
                  title: '상태 카드 제거',
                  list: status,
                  confirm: true,
                  accept: (c) => act('CLEAN', c.uid),
                })
              }
            >
              상태 카드 제거
            </Action05>
          )}
          {!is08(s) && !lunch && !nurse && !r.services.length && (
            <Action05 icon="Icon.shield" onClick={() => act('BLOCK')}>
              다음 전투 방어 5
            </Action05>
          )}
        </div>
      )}
      {r.result && <p role="status">{displayCopy(r.result)}</p>}
      {leave}
      {request && !(shop && r.sold.includes('removal')) && (
        <Pick05 {...request} s={s} close={() => pick(undefined)} />
      )}
      {convert && (
        <Modal title="카드 교체" close={() => exchange(undefined)}>
          <p>덱에서 뺄 카드 · {copyLabel(s.deck, convert, s.ruleset)}</p>
          <div className="picks05">
            {r.offers[convert.uid].map((id) => (
              <Choice05
                key={id}
                s={s}
                card={{ ...convert, id }}
                label="카드 교체"
                select={() => act('TRANSFORM', convert.uid, id)}
              />
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
