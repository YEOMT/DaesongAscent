import { regular094 } from '../content/cards094'
import { playSfx } from '../audio/sound'
import { useState, useEffect, useEffectEvent } from 'react'
import type { RunCard, CombatState, Command } from '../core'
import { relicListing } from './v09/revision'
import { row09, regular09 } from '../content/cards09'
import { regular093 } from '../content/cards093'
import { regular092 } from '../content/cards092'
import { price09, hpCost09 } from '../core/lesson09'
import { giftOptions091, validUse091, newNames091 } from '../core/gifts091'
import { type Run091, type RunAction, giftCount091, giftTargets091, giftReady091 } from '../run'
import { cardName } from './catalog041'
import { Modal } from './common'
import { CardPicture, RelicPicture } from './Art041'

import './gifts091.css'

// Back closes an unconfirmed selection. An armed relic is cancelled by a
// normal command so a reload and command replay agree about the reservation.
export function useGiftBack091(active: boolean, cancel: () => void) {
  const undo = useEffectEvent(cancel)
  useEffect(() => {
    if (!active) return
    history.pushState({ ...history.state, gift091: true }, '')
    const back = () => undo()
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) back()
    }
    window.addEventListener('popstate', back, { once: true })
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('popstate', back)
      window.removeEventListener('keydown', esc)
      if (history.state?.gift091) history.back()
    }
  }, [active])
}
const regular = (ruleset?: string) =>
  ruleset === 'run-0.9.4'
    ? regular094
    : ruleset === 'run-0.9.3'
      ? regular093
      : ruleset === 'run-0.9.2'
        ? regular092
        : regular09
function flipped(c: RunCard, ruleset?: string) {
  if (ruleset === 'run-0.9.4') {
    const cost = regular094(c.id, c.upgrade).cost
    return cost <= 1 ? 3 : cost === 2 ? 2 : 1
  }
  const base = regular(ruleset)(c.id).cost
  return Math.max(0, 3 - base - (base - regular(ruleset)(c.id, c.upgrade).cost))
}
export function deckInfo091(id: string, deck: RunCard[], old: string[] = [], cash = 0, ruleset?: string) {
  const names = new Map<string, number>()
  const original = deck.filter((c) => row09[c.id] && !c.temporary)
  for (const c of original) names.set(c.id, (names.get(c.id) ?? 0) + 1)
  const n = [...names.values()].filter((x) => x === 1).length
  switch (id) {
    case 'B01':
      return cash + '원 → ' + Math.ceil(cash / 2) + '원'
    case 'B08':
      return deck.length + '장 → ' + (deck.length - 2) + '장'
    case 'B13': {
      const delta = original
        .filter((c) => !regular(ruleset)(c.id).variableCost)
        .map((c) => flipped(c, ruleset) - regular(ruleset)(c.id, c.upgrade).cost)
      const down = delta.filter((n) => n < 0).length
      return '비용 감소 ' + down + '장 · 증가 ' + delta.filter((n) => n > 0).length + '장'
    }
    case 'B14':
    case 'B15':
      return '한 장인 이름 ' + n + '개 · 두 장 이상 ' + (names.size - n) + '개'
    case 'B19': {
      const fresh = newNames091([...names.keys()], old)
      return fresh >= 9 ? '매 턴 +3장' : '추가 뽑기까지 새 이름 ' + (3 - (fresh % 3)) + '개'
    }
    default:
      return ''
  }
}
const details091: Record<string, string> = {
  B01: '할인한 뒤 두 배를 내요. 무료 보상과 사건에는 적용되지 않아요.',
  B02: '둘째 턴은 평소와 같아요. 정신력은 최대 7이에요.',
  B03: '직접 낸 카드만 세요. 세 장이면 다음 턴 변화가 없어요.',
  B04: '매 전투 첫 턴부터 다시 시작해요.',
  B05: '보건실과 다음 시험부터 적용해요. 98·99층의 회복은 그대로예요.',
  B06: '첫 대상의 첫 타에만 더해요. 첫 턴은 50%예요.',
  B07: '전설과 소멸 카드는 고를 수 없어요. 뺄 때는 새 카드를 골라요.',
  B08: '수강신청과 유물 제안 수는 그대로예요.',
  B09: '광역 공격도 한 장으로 세요. 반격·독·장치는 횟수에 들어가지 않아요.',
  B10: '전설·소멸·광역은 재생하지 않아요. 네 번째부터 추가 비용은 매번 1이에요.',
  B11: '원래 적이 쓰러졌다면 살아 있는 맨 왼쪽 적을 때려요.',
  B12: '턴 종료 전 예약해요. 실제 공격 직전에만 지불해요.',
  B13: '반전 후 강화 할인을 받아요. 기본기·융합과 수학 식은 그대로예요.',
  B14: '강화해도 같은 이름이에요. 이미 무료인 카드에는 기회를 쓰지 않아요.',
  B15: '강화한 상태로 복사해요. 전설·소멸·광역은 재생하지 않아요.',
  B16: '정신력이 7을 넘지 않게 고를 수 있어요. 보관과 회수는 가능해요.',
  B17: '기본기와 융합을 내면 교대가 끊겨요. 매 턴 새로 시작해요.',
  B18: '카드 자체 체력 비용까지 내고 1 이상 남아야 해요. 헌혈은 과학 시험에서 제외해요.',
  B19: '받을 때 없었던 이름만 세요. 덱에서 마지막 한 장을 빼면 다시 줄어요.',
  B20: '턴 종료 전 골라요. 한 카드를 두 턴 연속 보관할 수 없어요.',
  B21: '소멸·임시·예약 카드와 마지막 공격 수단은 남겨요.',
  B22: '이미 손에 있으면 할인만 받아요. 소멸한 카드는 되찾지 못해요.',
  B23: '여러 턴을 참아도 한 번만 더해요.',
  B24: '전설은 한 장까지만 골라요. 인턴이 예약한 카드는 따로 받아요.',
}
const special093: Record<string, string> = {
  B07: '버저비터도 첫 손에 넣을 수 있어요. X 비용은 할인되지 않아요.',
  B15: '점층법은 첫 타만 재생해요. 다른 소멸 카드와 전설·광역은 제외해요.',
  B20: '버저비터도 보관할 수 있어요. X 비용은 할인되지 않아요.',
}
const instructions: Record<string, string> = {
  B07: '첫 손에 넣을 카드',
  B08: '제거할 기본기',
  B15: '복사할 카드',
  B22: '짝지을 카드',
  B24: '세 과목의 대표 카드',
}
export function CardPick091({
  cards,
  ruleset,
  choose,
  marked = [],
  label,
}: {
  ruleset: string
  cards: RunCard[]
  choose: (uid: string) => void
  marked?: string[]
  label?: (c: RunCard) => string
}) {
  return (
    <div className="bind091">
      {cards.map((c) => (
        <button key={c.uid} type="button" onClick={() => choose(c.uid)} aria-pressed={marked.includes(c.uid)}>
          <CardPicture id={c.id} upgrade={c.upgrade} ruleset={ruleset} />
          <b>
            {cardName(c.id, ruleset)}
            {c.upgrade ? '+' : ''}
          </b>
          {label && <small>{label(c)}</small>}
        </button>
      ))}
    </div>
  )
}
export function ExamGifts091({ s, send }: { s: Run091; send: (a: RunAction) => void }) {
  const [pick, select] = useState<string>()
  const [info, detail] = useState<string>()
  const [uids, mark] = useState<string[]>([])
  useGiftBack091(!!(pick || info), () => {
    select(undefined)
    detail(undefined)
  })
  const commit = (id: string | null, selection: string[] = []) => {
    if (id) playSfx('clip.open', s.visitId + '-gift', 0.62)
    send({ kind: 'RELIC', visitId: s.visitId, id, giftKey: s.gifts091.at(-1)!.key, uids: selection })
  }
  function choose(id: string) {
    if (giftCount091(s, id)) {
      select(id)
      mark([])
    } else commit(id)
  }
  const eligible = pick ? giftTargets091(s, pick, uids) : []
  const selected = s.deck.filter((c) => uids.includes(c.uid))
  return (
    <div className="exam-gifts091">
      <h1>
        시험 선물{' '}
        <small>
          {s.floor}층 · +{s.cashGain}원
        </small>
      </h1>
      <div className="gift-options091">
        {s.relicOffer.map((id) => {
          const row = relicListing(s.ruleset)[id]
          return (
            <section key={id} data-gift={id}>
              <button className="gift-body091" data-testid={'relic-' + id} onClick={() => choose(id)}>
                <RelicPicture id={id} />
                <strong>{row.name}</strong>
                <span>{row.effect}</span>
                <span className="tradeoff091">
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
                    <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" />
                    <path d="M4 8H12" stroke="currentColor" strokeWidth="2" />
                  </svg>
                  {row.cost}
                </span>
              </button>
              <button className="read091" onClick={() => detail(id)}>
                내 덱에서 보기
              </button>
            </section>
          )
        })}
      </div>
      <button data-testid="skip-relic" onClick={() => commit(null)}>
        건너뛰기
      </button>
      {pick && (
        <Modal
          title={instructions[pick] + ' · ' + uids.length + '/' + giftCount091(s, pick)}
          close={() => select(undefined)}
        >
          {(s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && special093[pick] && (
            <p>{special093[pick]}</p>
          )}
          {pick === 'B22' && s.floor === 20 && <p>21층에서 받은 첫 카드와 짝을 이룹니다.</p>}
          <CardPick091
            ruleset={s.ruleset}
            cards={[...selected, ...eligible]}
            marked={uids}
            choose={(uid) => {
              if (uids.includes(uid)) mark(uids.filter((k) => k !== uid))
              else if (giftCount091(s, pick) === 1) commit(pick, [uid])
              else mark([...uids, uid])
            }}
          />
          {giftCount091(s, pick) > 1 && (
            <button disabled={!giftReady091(s, pick, uids)} onClick={() => commit(pick, uids)}>
              선택 확정
            </button>
          )}
        </Modal>
      )}
      {info && (
        <Modal title={relicListing(s.ruleset)[info].name} close={() => detail(undefined)}>
          <div className="info091">
            <RelicPicture id={info} />
            <strong>
              {deckInfo091(
                info,
                s.deck,
                s.deck.map((c) => c.id),
                s.won,
                s.ruleset,
              )}
            </strong>
            <p>{relicListing(s.ruleset)[info].effect}</p>
            <p className="tradeoff091">{relicListing(s.ruleset)[info].cost}</p>
            <p>
              {s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
                ? s.ruleset === 'run-0.9.4'
                  ? relicListing(s.ruleset)[info].limit
                  : (special093[info] ?? details091[info]?.replace('독', '쇠퇴'))
                : details091[info]}
            </p>
            {info === 'B13' && (
              <ul>
                {s.deck
                  .filter((c) => row09[c.id] && !c.temporary && !regular(s.ruleset)(c.id).variableCost)
                  .map((c) => {
                    const cost = regular(s.ruleset)(c.id, c.upgrade).cost
                    return (
                      <li key={c.uid}>
                        {cardName(c.id, s.ruleset)}
                        {c.upgrade ? '+' : ''} {cost} → {flipped(c, s.ruleset)}
                      </li>
                    )
                  })}
              </ul>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
export function RelicUse091({
  s,
  id,
  close,
  submit,
}: {
  s: CombatState
  id: string
  close: () => void
  submit: (c: Command) => void
}) {
  const [marked, set] = useState<string[]>([])
  const candidates = giftOptions091(s, id)
  const max =
    id === 'B16' ? (s.ruleset === 'run-0.9.4' ? 2 : Math.min(3, 7 - s.student.energy)) : id === 'B20' ? 2 : 1
  const send = (uids: string[]) => {
    const command = { kind: 'RELIC_USE' as const, rev: s.rev, id, uids }
    if (!validUse091(s, command)) return
    close()
    requestAnimationFrame(() => submit(command))
  }
  const label = ({ uid, id: cid }: RunCard) => {
    const p = price09(s, uid)
    if (id === 'B18') {
      const cost = cid === 'EN_SC' && s.lesson09?.v094 ? 4 : (hpCost09(s, cid) ?? 0)
      const shortfall = 5 * (p.paid - s.student.energy)
      if (s.lesson09?.v094 && cost && s.advanced?.valve)
        return '대납 체력 −' + shortfall + ' · 카드 체력 ' + cost + ' 면제 가능'
      const hp = shortfall + cost
      return '체력 −' + hp + ' → ' + (s.student.hp - hp)
    }
    if (id === 'R32') return '식 ' + p.base + ' → ' + s.lesson09!.expression.at(-1)
    if (id === 'B14') return '정신력 ' + p.paid + ' → 0'
    return ''
  }
  return (
    <Modal title={relicListing(s.ruleset)[id].name} close={close}>
      <p>
        {relicListing(s.ruleset)[id].effect} {relicListing(s.ruleset)[id].cost}
      </p>
      <CardPick091
        ruleset={s.ruleset}
        marked={marked}
        label={label}
        cards={candidates.map((uid) => ({ ...s.cards[uid], uid, upgrade: s.cards[uid].upgrade ?? 0 }))}
        choose={(uid) => {
          if (max === 1) send([uid])
          else if (marked.includes(uid)) set(marked.filter((k) => k !== uid))
          else if (marked.length < max) set([...marked, uid])
        }}
      />
      {max > 1 && (
        <button
          disabled={id === 'B16' && s.ruleset === 'run-0.9.4' ? marked.length !== 2 : !marked.length}
          onClick={() => send(marked)}
        >
          선택 확정 · {marked.length}/{max}
        </button>
      )}
    </Modal>
  )
}
