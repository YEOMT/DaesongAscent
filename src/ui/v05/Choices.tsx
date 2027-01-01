import { fusion093 } from '../../content/fusion093'
import { hasGifts, relicListing } from '../v09/revision'
import { is08 } from '../../run'
import { useRef, useState, useEffect, useId, type ReactNode, type PointerEvent } from 'react'
import { type RunCard } from '../../core'
import {
  type PageRun,
  type Subject07,
  isFestivalRun,
  is07,
  subjects07,
  type RunAction,
  linkOptions05,
  qualified,
} from '../../run'
import { pairs07 } from '../../content/advanced'
import { Card041, CardSummary } from '../Card041'
import { CardCopy } from '../CardCopy'
import { CardInfo } from '../CardInfo'
import { cardUI, cardView, type CardIdentity, relicView } from '../catalog041'
import { CardPicture, RelicPicture } from '../Art041'
import { Rich } from '../Effects'
import { copyLabel } from '../Review'
import { Modal, subjects } from '../common'
import { MintIcon } from '../mintCassette/MintIcon'

export type Actions05 = {
  expose?: (a: import('../../run/device').Exposure08) => void
  s: PageRun
  send: (a: RunAction) => void
}
export function Relic05({ id, ruleset }: { id: string; ruleset?: string }) {
  const relic = relicView(id, ruleset)
  return (
    <span className="relic05">
      <RelicPicture id={id} />
      <b>{relic.displayName}</b>
      <small>{hasGifts(ruleset) ? relicListing(ruleset)[id]?.limit : '전투당 1회'}</small>
      <Rich text={relic.effectText} />
    </span>
  )
}
type ChoiceProps = {
  s: PageRun
  card: CardIdentity
  select: () => void
  label: string
  disabled?: boolean
  selected?: boolean
  testId?: string
}

export function Choice05(props: ChoiceProps) {
  const { s, card, select, testId } = props
  if (card.id.startsWith('VOUCHER-'))
    return (
      <button onClick={select} data-testid={testId}>
        <MintIcon name="Glyph.up" />
        강화권
      </button>
    )
  // Cards without a physical UID are proposals. The same prototype can be
  // offered again after a refresh, but a pending press must not follow it.
  const generation = [
    s.runId,
    s.visitId,
    s.phase,
    s.offer?.id,
    s.rev,
    card.uid,
    card.id,
    card.upgrade,
    card.temporaryUpgrade,
    card.processed,
  ].join('/')
  return <OfferedCard key={generation} {...props} />
}

type Press = { id: number; x: number; y: number; cancelled: boolean }
function OfferedCard({ s, card, select, label, disabled, selected, testId }: ChoiceProps) {
  const model = { ...card, ruleset: s.ruleset }
  const view = cardView(model)
  const action = s.offer?.trial09 === card.id && !card.uid ? label + ' · 이번 등반 한정' : label
  const [info, inspect] = useState(false)
  const [peek, show] = useState(false)
  const timer = useRef(0)
  const press = useRef<Press | null>(null)
  const tooltip = useId()
  const clear = () => window.clearTimeout(timer.current)
  function cancel() {
    clear()
    if (press.current) press.current.cancelled = true
    show(false)
  }
  useEffect(() => {
    const reset = () => {
      window.clearTimeout(timer.current)
      if (press.current) press.current.cancelled = true
      show(false)
    }
    const events = ['scroll', 'resize', 'blur', 'pagehide', 'orientationchange', 'visibilitychange']
    for (const event of events) window.addEventListener(event, reset, event !== 'blur')
    return () => {
      window.clearTimeout(timer.current)
      for (const event of events) window.removeEventListener(event, reset, event !== 'blur')
    }
  }, [])
  function details(button: HTMLButtonElement) {
    cancel()
    button.focus({ preventScroll: true })
    show(false)
    inspect(true)
  }
  function start(e: PointerEvent<HTMLButtonElement>) {
    cancel()
    if (e.pointerType !== 'touch' || e.isPrimary === false) return
    const button = e.currentTarget
    const p: Press = { id: e.pointerId, x: e.clientX, y: e.clientY, cancelled: false }
    press.current = p
    if (e.isTrusted && !button.hasPointerCapture(e.pointerId)) button.setPointerCapture(e.pointerId)
    timer.current = window.setTimeout(() => {
      if (press.current === p && !p.cancelled && button.isConnected) details(button)
    }, 550)
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const p = press.current
    if (p?.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) cancel()
  }
  return (
    <div
      data-offer={card.id}
      data-offer-uid={card.uid}
      className="offer05"
      onPointerDownCapture={(e) => {
        if (e.isPrimary) press.current = null
        else cancel()
      }}
      onClickCapture={(e) => {
        const p = press.current
        if (!p) return
        // A keyboard activation has detail 0. A fresh physical tap has
        // already replaced the old press, even if its pointerId is reused.
        press.current = null
        if (e.detail && p.cancelled) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
    >
      <button
        className="sample-art"
        aria-pressed={selected}
        disabled={disabled}
        aria-label={view.label + ' · ' + action}
        aria-keyshortcuts="I"
        aria-describedby={peek ? tooltip : undefined}
        data-testid={testId}
        onFocus={(e) => {
          if (!info && e.currentTarget.matches(':focus-visible')) show(true)
        }}
        onBlur={() => {
          // WebKit can blur a previously keyboard-focused button while
          // synthesizing the compatibility mouse click for a stationary tap.
          if (!press.current) clear()
          show(false)
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse' && !info) {
            clear()
            timer.current = window.setTimeout(() => show(true), 1000)
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') cancel()
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerCancel={(e) => {
          if (press.current?.id === e.pointerId) cancel()
        }}
        onPointerUp={(e) => {
          if (press.current?.id === e.pointerId) {
            move(e)
            clear()
            if (!press.current.cancelled) press.current = null
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') cancel()
          if (e.repeat && [' ', 'Enter', 'i', 'I'].includes(e.key)) e.preventDefault()
          else if (e.key.toLowerCase() === 'i') details(e.currentTarget)
        }}
        onClick={() => {
          clear()
          if (!info) select()
        }}
      >
        <Card041 {...model} />
        <b>{action}</b>
      </button>
      {peek && !info && (
        <span id={tooltip} className="peek05" role="tooltip">
          <CardSummary {...model} />
        </span>
      )}
      <button
        className="info05"
        aria-label={view.name + ' 상세'}
        aria-haspopup="dialog"
        onClick={(e) => details(e.currentTarget)}
      >
        <MintIcon name="Icon.info" />
      </button>
      {info && (
        <Modal title={view.name} close={() => inspect(false)}>
          <CardInfo {...model} />
        </Modal>
      )}
    </div>
  )
}

export const bossHand = (s: PageRun) =>
  is07(s) && s.stage === 5 ? (s.floor >= 99 ? '100층' : '98층') + ' 첫 손패' : '보스전 첫 손패'
export function swapLabel(s: PageRun, c: RunCard) {
  const name = copyLabel(s.deck, c, s.ruleset)
  const code = name.charCodeAt(name.length - 1)
  return name + (code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0 ? '과' : '와') + ' 교체'
}

export function CardList05({
  s,
  highlight,
  list = s.deck,
  select,
}: {
  s: PageRun
  highlight?: (card: RunCard) => boolean
  list?: RunCard[]
  select: (c: RunCard) => void
}) {
  return (
    <div className="list05">
      {list.map((c) => (
        <button
          key={c.uid}
          aria-pressed={highlight?.(c)}
          data-testid={'pick-' + c.uid}
          onClick={() => select(c)}
        >
          <span>
            {cardUI[c.id] ? <Card041 {...c} ruleset={s.ruleset} size="mini" /> : <CardPicture id={c.id} />}
          </span>
          <span>
            <b>{copyLabel(s.deck, c, s.ruleset)}</b>
            {c.uid === s.bossUid && <small> · {bossHand(s)}</small>}
            {[
              s.reservedUid,
              s.companionUid,
              s.eventUid,
              ...(isFestivalRun(s) ? s.reservedUids : []),
            ].includes(c.uid) && <small> · 다음 전투 첫 손패</small>}
            <CardCopy id={c.id} ruleset={s.ruleset} upgrade={c.upgrade} />
          </span>
        </button>
      ))}
    </div>
  )
}
export function Pick05({
  s,
  title,
  list,
  accept,
  close,
  confirm = false,
  confirmLabel,
}: {
  s: PageRun
  title: string
  list: RunCard[]
  accept: (c: RunCard) => void
  close?: () => void
  confirm?: boolean
  confirmLabel?: (c: RunCard) => string
}) {
  const [chosen, pick] = useState<RunCard>()
  // Only removals request confirmation. Keep this independent of the translated heading or price.
  const simple = is08(s) && confirm
  const group = s.phase === 'MAINTENANCE' && chosen?.id === 'BLANK' ? chosen.groupId : undefined
  useEffect(() => {
    if (!simple || !chosen) return
    const url = location.href
    const token = { remove08: chosen.uid }
    history.pushState(token, '', url)
    const back = () => pick(undefined)
    window.addEventListener('popstate', back, { once: true })
    return () => {
      window.removeEventListener('popstate', back)
      if (history.state?.remove08 === chosen.uid) history.back()
    }
  }, [simple, chosen])
  const content = simple ? (
    <>
      <CardList05
        s={s}
        list={list}
        highlight={
          chosen
            ? (c) => c.uid === chosen.uid || (!!group && c.id === 'BLANK' && c.groupId === group)
            : undefined
        }
        select={pick}
      />
      {chosen && (
        <Modal title="제거하시겠습니까?" close={() => pick(undefined)} showClose={false}>
          <div className="row wrap">
            <button data-testid="confirm-edit" className="primary" onClick={() => accept(chosen)}>
              예
            </button>
            <button onClick={() => pick(undefined)}>아니오</button>
          </div>
        </Modal>
      )}
    </>
  ) : chosen ? (
    <>
      <CardInfo {...chosen} ruleset={s.ruleset} />
      <div className="row wrap">
        <button onClick={() => pick(undefined)}>다시 고르기</button>
        <button data-testid="confirm-edit" className="primary" onClick={() => accept(chosen)}>
          {confirmLabel ? confirmLabel(chosen) : copyLabel(s.deck, chosen, s.ruleset) + ' · ' + title}
        </button>
      </div>
    </>
  ) : (
    <CardList05 s={s} list={list} select={(c) => (confirm ? pick(c) : accept(c))} />
  )
  return close ? (
    <Modal title={title} close={close}>
      {content}
    </Modal>
  ) : (
    <>
      <h2>{title}</h2>
      {content}
    </>
  )
}
export function Links05({
  s,
  value,
  change,
  pending = false,
}: {
  s: PageRun
  value: string | false
  change?: (id: string | false) => void
  pending?: boolean
}) {
  const additional = pending ? (isFestivalRun(s) && s.dual ? s.dual.subjects : s.pendingCourse) : undefined
  const ids = linkOptions05(s, additional)
  const list = [...s.enrolled, ...(Array.isArray(additional) ? additional : additional ? [additional] : [])]
  const [tab, focus] = useState<Subject07>()
  const selected = tab && list.includes(tab) ? tab : undefined
  const bySubject = isFestivalRun(s) && list.length > 2
  const visible = bySubject
    ? ids.filter((id) => (selected ? pairs07[id].subjects.includes(selected) : value === id))
    : ids
  if (!ids.length && !value) return null
  const missing =
    value && !ids.includes(value)
      ? subjects07.filter(
          (k) =>
            pairs07[value].subjects.includes(k) &&
            (!list.includes(k) || (!qualified(s.deck, k) && s.enrolled.some((x) => x === k))),
        )
      : []
  return (
    <section className="links05">
      <h3>
        <MintIcon name="Status.link" />
        과목 연계 <small>전투당 1회</small>
      </h3>
      {value && !ids.includes(value) && (
        <p>
          연계 조건 부족 ·{' '}
          {missing.length ? missing.map((k) => subjects[k]).join(' · ') : cardUI[value].subject}
        </p>
      )}
      <div>
        {bySubject &&
          list.map((subject) => (
            <button
              key={subject}
              data-course={subject}
              aria-pressed={selected === subject}
              onClick={() => focus(selected === subject ? undefined : subject)}
            >
              {subjects[subject]}
            </button>
          ))}
      </div>
      <div>
        {visible.map((id) => (
          <button
            key={id}
            disabled={!change || value === id}
            aria-pressed={value === id}
            onClick={() => change?.(id)}
          >
            <b>{cardUI[id].subject}</b>
            {s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
              ? (fusion093[id]?.link ?? pairs07[id].link)
              : pairs07[id].link}
          </button>
        ))}
        {change && (
          <button disabled={!value} aria-pressed={!value} onClick={() => change(false)}>
            연계 해제
          </button>
        )}
      </div>
    </section>
  )
}
export function PairCount({ s, id }: { s: PageRun; id: string }) {
  return (
    <small>
      {s.enrolled
        .filter((k) => pairs07[id].subjects.includes(k))
        .map((k) => subjects[k] + ' ' + qualified(s.deck, k) + '/2종')
        .join(' · ')}
    </small>
  )
}
export function Action05({
  icon,
  children,
  onClick,
  disabled = false,
  testId,
}: {
  icon: Parameters<typeof MintIcon>[0]['name']
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  testId?: string
}) {
  return (
    <button className="action05" onClick={onClick} disabled={disabled} data-testid={testId}>
      <MintIcon name={icon} size={32} />
      {children}
    </button>
  )
}
