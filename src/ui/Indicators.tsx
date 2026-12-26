import { useEffect, useRef, useState } from 'react'
import { isVisitorMove, visitorRules, type VisitorMove } from '../content/visitors'
import { labels, nextMove } from '../core/intent'
import { type Enemy, type CombatState, plan, intentInfo, enemies } from '../core'
import { Glyph } from './Glyph'
import { Icon } from './common'

export function Vital({
  actor,
  loss = 0,
  spent = 0,
}: {
  actor: { hp: number; maxHp: number; block: number }
  loss?: number
  spent?: number
}) {
  return (
    <span className="vital">
      <span className="life">
        <i style={{ width: (actor.hp / actor.maxHp) * 100 + '%' }}>
          {loss > 0 && <em data-loss={loss} style={{ width: (loss / actor.hp) * 100 + '%' }} />}
        </i>
        <strong>
          <span data-hp-heart="">
            <Icon name="heart" size={15} fill="#ff6550" />
          </span>
          {actor.hp}/{actor.maxHp}
        </strong>
      </span>
      {actor.block > 0 && (
        <span data-block-icon="" className="block" data-spent={spent}>
          <Glyph icon="guard" />
          {actor.block}
          {!!spent && <em style={{ width: Math.min(1, spent / actor.block) * 100 + '%' }} />}
        </span>
      )}
    </span>
  )
}
export function Resources({ s }: { s: CombatState }) {
  const p = s.student
  return (
    <span className="resources">
      {!!p.dodge && (
        <span>
          <Glyph icon="dodge" />
          {p.dodge}
        </span>
      )}
      {!!p.parts && (
        <span>
          <Glyph icon="parts" />
          {p.parts}
        </span>
      )}
      {!!p.heat && (
        <span data-resource="heat">
          <Glyph icon="heat" />
          {p.heat}
          {p.heat === 3 && (
            <>
              <Glyph icon="cracked" />
              −1
            </>
          )}
        </span>
      )}
      {!!p.momentum && Object.values(s.cards).some((c) => c.id === 'PE04') && (
        <span>
          <Glyph icon="momentum" />
          {p.momentum}
        </span>
      )}
      {p.primed && (
        <span>
          <Glyph icon="prime" />
          ×2
        </span>
      )}
      {p.counter && (
        <span>
          <Glyph icon="counter" />
          {p.counter.amount}
        </span>
      )}
    </span>
  )
}
const visitorGlyph: Partial<Record<VisitorMove, string>> = {
  crust: 'crust',
  simmer: 'crust',
  splash: 'studs',
  slide: 'studs',
  shred: 'shred',
  rebind: 'shred',
  sweep: 'sweep',
  dust: 'sweep',
  bookmark: 'lost',
  spoiler: 'lost',
  pledge: 'saveEnergy',
  rally: 'useEnergy',
  buzz: 'sting',
  sting: 'sting',
  mirror: 'mirror',
  freestyle: 'prime',
  speed: 'rush',
  skid: 'rush',
  cushion: 'cue',
  chalk: 'cue',
}
export function VisitorIntent({ s, e, busy }: { s: CombatState; e: Enemy; busy: boolean }) {
  const [open, show] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  const timer = useRef<number | undefined>(undefined)
  function close() {
    window.clearTimeout(timer.current)
    show(false)
  }
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      window.clearTimeout(timer.current)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  const m = e.intent
  if (!isVisitorMove(m)) return null
  const name = enemies[e.id].name,
    text = intentInfo(s, e).label
  const tip = 'intent-' + e.instanceId
  return (
    <>
      <button
        className="visitor-intent"
        ref={ref}
        data-testid="visitor-intent"
        type="button"
        disabled={busy}
        aria-label={name + ' · ' + text}
        aria-describedby={open ? tip : undefined}
        onPointerEnter={(ev) => {
          if (!busy && ev.pointerType === 'mouse' && !ev.buttons)
            timer.current = window.setTimeout(() => show(true), 180)
        }}
        onPointerLeave={(ev) => {
          if (ev.pointerType === 'mouse') close()
        }}
        onFocus={(ev) => {
          if (ev.currentTarget.matches(':focus-visible')) show(true)
        }}
        onBlur={close}
        onClick={(ev) => {
          window.clearTimeout(timer.current)
          show((prev) => ev.detail === 0 || !prev)
        }}
      >
        <Intent s={s} e={e} lit={false} />
      </button>
      {open && !busy && (
        <div role="tooltip" id={tip} className="visitor-tip">
          <strong>{text}</strong>
          <span>{visitorRules[m]}</span>
          <small>
            {m === 'cushion' || m === 'chalk' ? '사용 ' + s.played.length + '장 · ' : ''}다음 행동 ·{' '}
            {labels[nextMove(s, e)]}
          </small>
        </div>
      )}
    </>
  )
}
export function Intent({ s, e, lit }: { s: CombatState; e: Enemy; lit: boolean }) {
  const p = plan(s, e),
    m = e.intent
  if (!m) return null
  const n =
    p.hits.length > 1 && p.hits.every((v) => v === p.hits[0])
      ? p.hits[0] + '×' + p.hits.length
      : p.hits.length > 2 && p.hits.slice(1).every((v) => v === p.hits[1])
        ? p.hits[0] + '+' + p.hits[1] + '×' + (p.hits.length - 1)
        : p.hits.join('+')
  const glyph = isVisitorMove(m) ? visitorGlyph[m] : undefined
  return (
    <span className="intent" data-lit={lit} aria-hidden="true" data-move={m} data-note={e.note}>
      {m === 'charge' || m === 'meter' ? (
        <>
          <Glyph icon={m === 'meter' ? 'meter' : 'charge'} />
          <sup>›</sup>
          {p.next}
        </>
      ) : m === 'fall' ? (
        <Glyph icon="fall" />
      ) : m === 'return' ? (
        <>
          <Glyph icon="return" />
          {e.note ?? 0}
        </>
      ) : p.block && !p.hits.length ? (
        <>
          <Glyph icon="outline" />
          {p.block}
        </>
      ) : p.cancelled ? (
        <Glyph icon="broken" />
      ) : (
        <>
          {m === 'echo' && <Glyph icon="echo" />}
          <Glyph
            icon={glyph || (m === 'noise' ? 'noise' : m === 'rush' || m === 'weakRush' ? 'rush' : 'blade')}
          />
          {n}
          {!!p.block && (
            <span className="next-block">
              <Glyph icon="outline" />
              {p.block}
            </span>
          )}
          {m === 'example' && <Glyph icon="note" />}
        </>
      )}
    </span>
  )
}
