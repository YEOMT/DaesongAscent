import { useRef, useState, useEffect, type ReactNode } from 'react'
import { type RunCard } from '../../core'
import {
  type PageRun,
  type Subject07,
  isFestivalRun,
  type RunAction,
  linkOptions05,
  qualified,
} from '../../run'
import { pairs07 } from '../../content/advanced'
import { Card041 } from '../Card041'
import { CardCopy } from '../CardCopy'
import { CardInfo } from '../CardInfo'
import { cardUI, cardName, relicUI } from '../catalog041'
import { CardPicture, RelicPicture } from '../Art041'
import { Rich } from '../Effects'
import { copyLabel } from '../Review'
import { Modal, subjects } from '../common'
import { MintIcon } from '../mintCassette/MintIcon'

export type Actions05 = { s: PageRun; send: (a: RunAction) => void }
export function Relic05({ id }: { id: string }) {
  const relic = relicUI[id]
  return (
    <span className="relic05">
      <RelicPicture id={id} />
      <b>{relic.displayName}</b>
      <small>전투당 1회</small>
      <Rich text={relic.effectText} />
    </span>
  )
}
export function Choice05({
  id,
  plus = false,
  select,
  label,
  disabled = false,
  selected,
  testId,
}: {
  id: string
  plus?: boolean
  select: () => void
  label: string
  disabled?: boolean
  selected?: boolean
  testId?: string
}) {
  const [info, inspect] = useState(false)
  const timer = useRef<number>(0)
  const held = useRef(false)
  const [peek, show] = useState(false)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const clear = () => window.clearTimeout(timer.current)
  const delay = (touch: boolean) => {
    clear()
    timer.current = window.setTimeout(
      () => {
        held.current = touch
        if (touch) inspect(true)
        else show(true)
      },
      touch ? 550 : 1000,
    )
  }
  if (id.startsWith('VOUCHER-'))
    return (
      <button onClick={select} data-testid={testId}>
        <MintIcon name="Glyph.up" />
        강화권
      </button>
    )
  return (
    <div data-offer={id} className="offer05">
      <button
        className="sample-art"
        aria-pressed={selected}
        disabled={disabled}
        aria-label={cardName(id, 'run-0.7.0', plus) + ' ' + label}
        data-testid={testId}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) show(true)
        }}
        onBlur={() => show(false)}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') delay(false)
        }}
        onPointerLeave={() => {
          clear()
          show(false)
        }}
        onPointerDown={(e) => {
          held.current = false
          clear()
          if (e.pointerType === 'touch') delay(true)
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') clear()
        }}
        onPointerCancel={clear}
        onPointerUp={clear}
        onKeyDown={(e) => {
          if (e.key === 'i') inspect(true)
        }}
        onClick={() => {
          clear()
          if (!held.current) select()
          held.current = false
        }}
      >
        <Card041 id={id} upgrade={plus} />
        <b>{label}</b>
      </button>
      {peek && (
        <span className="peek05" role="tooltip">
          {cardUI[id].detail.replace(/\[[a-z]+\|([^\]]+)\]/g, '$1')}
        </span>
      )}
      <button
        className="info05"
        aria-label={cardName(id, 'run-0.7.0') + ' 상세'}
        onClick={() => inspect(true)}
      >
        <MintIcon name="Icon.info" />
      </button>
      {info && (
        <Modal title={cardName(id, 'run-0.7.0', plus)} close={() => inspect(false)}>
          <CardInfo id={id} ruleset="run-0.7.0" upgrade={plus ? 1 : 0} />
        </Modal>
      )}
    </div>
  )
}
export function CardList05({
  s,
  list = s.deck,
  select,
}: {
  s: PageRun
  list?: RunCard[]
  select: (c: RunCard) => void
}) {
  return (
    <div className="list05">
      {list.map((c) => (
        <button key={c.uid} data-testid={'pick-' + c.uid} onClick={() => select(c)}>
          <span>
            {cardUI[c.id] ? <Card041 id={c.id} upgrade={c.upgrade} size="mini" /> : <CardPicture id={c.id} />}
          </span>
          <span>
            <b>{copyLabel(s.deck, c, s.ruleset)}</b>
            {c.uid === s.bossUid && <small> · 보스 시작 손패</small>}
            {[
              s.reservedUid,
              s.companionUid,
              s.eventUid,
              ...(isFestivalRun(s) ? s.reservedUids : []),
            ].includes(c.uid) && <small> · 시작 손패</small>}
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
}: {
  s: PageRun
  title: string
  list: RunCard[]
  accept: (c: RunCard) => void
  close?: () => void
  confirm?: boolean
}) {
  const [chosen, pick] = useState<RunCard>()
  const content = chosen ? (
    <>
      <CardInfo {...chosen} ruleset={s.ruleset} />
      <div className="row wrap">
        <button onClick={() => pick(undefined)}>다시 고르기</button>
        <button data-testid="confirm-edit" className="primary" onClick={() => accept(chosen)}>
          {copyLabel(s.deck, chosen, s.ruleset)} · {title}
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
  return (
    <section className="links05">
      <h3>
        <MintIcon name="Status.link" />
        과목 연계 <small>전투당 1회</small>
      </h3>
      {value && !ids.includes(value) && <p>{cardUI[value].subject} · 일시 정지</p>}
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
            {pairs07[id].link}
          </button>
        ))}
        {change && (
          <button disabled={!value} aria-pressed={!value} onClick={() => change(false)}>
            끄기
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
