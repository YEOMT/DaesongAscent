import { useLayoutEffect, useRef, useState } from 'react'
import { cardFace, type CombatState } from '../core'
import { CardArt } from './CardArt'
import { Glyph, symbolText } from './Glyph'
import type { Controls } from './useAim'
import { resolveGesture } from './gesture'

export function Hand({
  s,
  c,
  busy,
  practice,
}: {
  s: CombatState
  c: Controls
  busy: boolean
  practice?: string
}) {
  const { aim, opts, problem, ghost } = c
  const [left, anchor] = useState(0)
  const hand = useRef<HTMLDivElement>(null)
  const floating = problem?.uid || aim.uid
  useLayoutEffect(() => {
    if (!busy && practice) {
      hand.current?.querySelector<HTMLElement>('[data-lit=true]')?.scrollIntoView({
        inline: 'center',
        block: 'nearest',
      })
    }
  }, [practice, busy])
  useLayoutEffect(() => {
    const panel = hand.current!
    const el = panel.querySelector<HTMLElement>('[data-uid="' + floating + '"]')
    if (!el) return
    const align = () => {
      const r = el.getBoundingClientRect()
      anchor(Math.max(100, Math.min(innerWidth - 100, r.x + r.width / 2)))
    }
    align()
    panel.addEventListener('scroll', align)
    return () => panel.removeEventListener('scroll', align)
  }, [floating])
  const branch = aim.uid && s.cards[aim.uid].id === 'EN06' ? cardFace(s, aim.uid).effects : null
  const drop = ghost && resolveGesture(s, aim, aim.over ?? '')
  const valid = !!(drop?.command || drop?.aim.confirmed)
  return (
    <>
      <div className="hand" ref={hand}>
        {s.hand.map((uid, i) => {
          const selected = aim.uid === uid
          const { card, effects, locked } = cardFace(
            s,
            uid,
            selected ? aim.spend : undefined,
            selected ? aim.confirmed || aim.over : undefined,
          )
          const bookmarked = s.enemies.some((e) => e.hp && e.marked === uid)
          const up = !!s.cards[uid].upgrade
          const active = card.id === practice
          const summary = effects
            .map((e) => symbolText(e.icon) + ' ' + e.value + (e.muted ? ' 조건 미충족' : ''))
            .join(', ')
          const constraint =
            locked === 'ENERGY'
              ? '정신력 부족'
              : locked === 'HP_COST'
                ? '체력 부족'
                : locked
                  ? '조건 미충족'
                  : ''
          return (
            <button
              key={uid}
              {...c.bind(uid)}
              type="button"
              className="card"
              data-testid={'card-' + i}
              data-uid={uid}
              data-bookmark={bookmarked || undefined}
              data-id={card.id}
              data-subject={card.id.slice(0, 2)}
              data-lit={active}
              data-poor={!!locked}
              aria-label={
                i +
                1 +
                '번 ' +
                card.name +
                (bookmarked ? ' 책갈피' : '') +
                (up ? ' 강화' : '') +
                ', 정신력 ' +
                card.cost +
                ', ' +
                summary +
                ' ' +
                constraint +
                '. ' +
                card.text
              }
              aria-pressed={selected}
              disabled={busy}
            >
              <span className="face">
                <span className="art">
                  <CardArt id={card.id} />
                  {bookmarked && (
                    <span className="lost-page" aria-hidden="true">
                      <Glyph icon="lost" />
                    </span>
                  )}
                </span>
                <span className="cost">{card.cost}</span>
                {up && <b className="plus">+</b>}
                <strong>{card.name}</strong>
                <span className="effects" data-long={effects.reduce((a, b) => a + b.value.length, 0) > 4}>
                  {effects.map(({ icon, value, muted }) => (
                    <span key={icon} data-muted={muted} data-effect={icon}>
                      <Glyph icon={icon} empty={muted} />
                      {value}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {!!opts.length && (
        <div className="chips" style={{ left }}>
          <Glyph icon={s.cards[aim.uid].id === 'TE02' ? 'parts' : 'heat'} />
          {opts.map((n) => (
            <button
              data-testid={'spend-' + n}
              key={n}
              aria-label={(s.cards[aim.uid].id === 'TE02' ? '부품 ' : '열 ') + n + ' 소비'}
              onClick={(e) => c.choose(n, !e.detail)}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      {branch && (
        <div className="branch" style={{ left }}>
          <span>
            <Glyph icon="guard" />+{branch[0].value}
          </span>
          <svg width="24" height="25" aria-hidden="true">
            <path d="M12 25V12L2 3M12 12 22 3" fill="none" stroke="currentColor" strokeWidth="3" />
          </svg>
          <span>
            <Glyph icon="convert" />
            {branch[1].value}
          </span>
        </div>
      )}
      {problem && (
        <span className="hint" style={{ left }} role="status">
          {problem.text}
        </span>
      )}
      {ghost && (
        <>
          <svg className="line" aria-hidden="true">
            <path
              d={
                'M' +
                ghost.from +
                ' ' +
                (ghost.top - 15) +
                ' Q' +
                (ghost.from + ghost.x) / 2 +
                ' ' +
                (ghost.y - 140) +
                ' ' +
                ghost.x +
                ' ' +
                (ghost.y - 72)
              }
              stroke={valid ? '#ffed83' : 'white'}
              fill="none"
              strokeWidth="5"
              strokeDasharray="9 7"
            />
          </svg>
          <div className="ghost" data-valid={valid} style={{ left: ghost.x, top: ghost.y }}>
            <CardArt id={s.cards[ghost.uid].id} />
          </div>
        </>
      )}
    </>
  )
}
