import { useEffect, useRef } from 'react'
import scenes from '../../data071/event-scenes.json'
import { RelicPicture } from '../Art041'
import { cardUI, displayCopy, relicUI } from '../catalog041'
import { Glyph } from '../Glyph'
import { MintIcon } from '../mintCassette/MintIcon'
import type { Room05 } from '../../run/types'
import './note071.css'

// Only checked-in artwork is registered. Action IDs do not carry any effect
// metadata, and a public scene never has a hidden result node.
const drawings = import.meta.glob<string>('../v05/events/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
})
const props = import.meta.glob<string>('./scenes/*.svg', { eager: true, query: '?raw', import: 'default' })
export type SceneId = keyof typeof scenes
export type Side = 'A' | 'B'
export function hasProp(id?: string): id is SceneId {
  return !!id && Object.hasOwn(scenes, id)
}
export function Picture071({ icon }: { icon: string }) {
  return (
    <span
      className="ink071"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: drawings['../v05/events/' + icon + '.svg'].trim() }}
    />
  )
}
export type Art071 = { id: SceneId; flags?: readonly string[]; choice?: string }
export function Prop071({ id, flags, choice }: Art071) {
  const drawer = id === 'E81' && choice === 'B'
  const shirt = (flags && (id === 'E85' || id === 'E86')) || (id === 'E84' && choice)
  const named = (id === 'E82' && choice === 'A') || (id === 'E83' && flags?.includes('named'))
  const patch = shirt
    ? 'E84-' + (id === 'E84' ? choice : flags?.includes('dino') ? 'A' : 'B')
    : named
      ? 'E82-A'
      : ''
  const keepsake =
    id === 'E88' && flags
      ? 'E87-' + (flags.includes('water') ? 'A' : 'B')
      : id === 'E89' && flags?.includes('stake')
        ? 'E88-A'
        : id === 'E91' && flags
          ? 'E90-' + (flags.includes('read') ? 'A' : 'B')
          : id === 'E92' && flags
            ? 'E91-' + (flags.includes('edit') ? 'A' : 'B')
            : ''
  return (
    <span className="prop071" aria-hidden="true" data-prop071={id}>
      <span
        className="object071"
        dangerouslySetInnerHTML={{ __html: props['./scenes/' + (drawer ? 'E82' : id) + '.svg'] }}
      />
      {keepsake && (
        <span className="memory071">
          <Picture071 icon={keepsake} />
        </span>
      )}
      {patch && (
        <span className="patch071">
          <Picture071 icon={patch} />
        </span>
      )}
      {id === 'E92' && choice === 'B' && (
        <svg className="stamp071" viewBox="0 0 32 32" fill="#dc4838">
          <ellipse cx="16" cy="21" rx="8" ry="6" />
          {[5, 12, 20, 27].map((cx, i) => (
            <ellipse key={cx} cx={cx} cy={i === 0 || i === 3 ? 14 : 8} rx="3.3" ry="4.5" />
          ))}
        </svg>
      )}
    </span>
  )
}
type Gain = NonNullable<Room05['gain']>
export function Changes071({ gain }: { gain: Gain }) {
  return (
    <span className="changes071">
      {(['hp', 'won', 'block', 'focus', 'hand'] as const).map((k) => {
        const n = gain[k]
        if (!n) return null
        const name = { hp: '체력', won: '돈', block: '방어', focus: '정신력', hand: '첫 손' }[k]
        return (
          <span key={k} data-change071={k} role="img" aria-label={name + ' ' + (n > 0 ? '+' : '') + n}>
            {k === 'won' ? (
              <MintIcon name="Preview.coin" size={18} />
            ) : k === 'hand' ? (
              <MintIcon name="UI.hand" size={18} />
            ) : (
              <Glyph icon={k === 'hp' ? 'Icon.heart' : k === 'focus' ? 'Status.energy' : 'guard'} />
            )}
            {n > 0 ? '+' : ''}
            {n.toLocaleString('ko-KR')}
            {k === 'won' ? '원' : ''}
          </span>
        )
      })}
      {gain.relic && (
        <span data-change071="relic">
          <RelicPicture id={gain.relic} />
          {relicUI[gain.relic]?.displayName}
        </span>
      )}
      {gain.item && <span>{displayCopy(gain.item)}</span>}
      {gain.card && (
        <span data-change071="card">
          <MintIcon name="UI.hand" size={18} />
          {cardUI[gain.card]?.displayName}
        </span>
      )}
    </span>
  )
}
export function Receipt071({ room, close }: { room: Room05; close: () => void }) {
  const id = room.eventId
  const start = useRef<number | undefined>(undefined)
  const after = hasProp(id)
  const note = useRef<HTMLElement>(null)
  useEffect(() => {
    const content = note.current?.closest('.content05')
    if (!content) return
    const tap = (event: Event) => {
      if (event.target === content || event.target === content.firstElementChild) close()
    }
    content.addEventListener('click', tap)
    return () => content.removeEventListener('click', tap)
  }, [close])
  return (
    <section
      ref={note}
      className="receipt05 note071"
      onPointerDown={(e) => {
        if (e.isPrimary) start.current = e.pointerId
      }}
      onPointerCancel={() => {
        start.current = undefined
      }}
      onClick={(e) => {
        if (!e.detail || start.current !== undefined) {
          start.current = undefined
          close()
        }
      }}
    >
      {after && (
        <>
          <h1>{scenes[id].title}</h1>
          <Prop071 id={id} choice={room.choice} flags={room.flags} />
        </>
      )}
      <span className="result071" role="status">
        <span className="line071">{room.line}</span>
        {room.gain ? (
          <Changes071 gain={room.gain} />
        ) : (
          room.result && <span className="receipt-text071">{displayCopy(room.result)}</span>
        )}
      </span>
      <button type="button" data-testid="leave" aria-label="나가기">
        <MintIcon name="Icon.right" />
      </button>
    </section>
  )
}
