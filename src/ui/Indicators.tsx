import { type Enemy, type CombatState, plan } from '../core'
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
export function Intent({ s, e, lit }: { s: CombatState; e: Enemy; lit: boolean }) {
  const p = plan(s, e),
    m = e.intent
  if (!m) return null
  const n =
    p.hits.length > 1 && p.hits.every((v) => v === p.hits[0])
      ? p.hits[0] + '×' + p.hits.length
      : p.hits.join('+')
  return (
    <span className="intent" data-lit={lit} aria-hidden="true" data-move={m} data-note={e.note}>
      {m === 'charge' ? (
        <>
          <Glyph icon="charge" />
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
      ) : p.block ? (
        <>
          <Glyph icon="outline" />
          {p.block}
        </>
      ) : p.cancelled ? (
        <Glyph icon="broken" />
      ) : (
        <>
          {m === 'echo' && <Glyph icon="echo" />}
          <Glyph icon={m === 'noise' ? 'noise' : m === 'rush' || m === 'weakRush' ? 'rush' : 'blade'} />
          {n}
          {m === 'example' && <Glyph icon="note" />}
        </>
      )}
    </span>
  )
}
