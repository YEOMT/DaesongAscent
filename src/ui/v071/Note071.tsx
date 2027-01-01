import { newEvent094, scene094 } from '../../run/events094'
import { useEffect, useRef } from 'react'
import eventCopy from '../v072/event-copy072.json'
import scenes from '../../data071/event-scenes.json'
import { RelicPicture } from '../Art041'
import { cardUI, displayCopy, relicView } from '../catalog041'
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
  const [id, option] = icon.split('-')
  if (newEvent094(id)) icon = scene094(id).options[option === 'A' ? 'A' : 'B'].icon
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
export function Changes071({ gain, compact = false }: { gain: Gain; compact?: boolean }) {
  return (
    <span className="changes071">
      {(['hp', 'won', 'block', 'focus', 'hand'] as const).map((k) => {
        const n = gain[k]
        if (!n) return null
        const unit = k === 'won' ? '원' : k === 'hand' ? '장' : ''
        const label = { hp: '체력', won: '', block: '방어', focus: '정신력', hand: '첫 손패' }[k]
        const amount = (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('ko-KR') + unit
        const change = [label, amount].filter(Boolean).join(' ')
        const when = k === 'hand' ? '다음 전투' : k === 'block' || k === 'focus' ? '다음 전투 첫 턴' : ''
        const full = when ? when + ' · ' + change : change
        return (
          <span key={k} data-change071={k} role="img" aria-label={full}>
            {k === 'won' ? (
              <MintIcon name="Preview.coin" size={18} />
            ) : k === 'hand' ? (
              <MintIcon name="UI.hand" size={18} />
            ) : (
              <Glyph icon={k === 'hp' ? 'Icon.heart' : k === 'focus' ? 'Status.energy' : 'guard'} />
            )}
            {compact ? amount : k === 'focus' && gain.block ? change : full}
          </span>
        )
      })}
      {gain.relic && (
        <span data-change071="relic">
          <RelicPicture id={gain.relic} />
          {relicView(gain.relic)?.displayName}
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
// Historical runs store settled text. Add timing labels to the known tokens
// only, without replaying outcomes or changing the serialized receipt.
export function legacyReceipt072(result: string, opening = '다음 전투 첫 손패') {
  const entries = displayCopy(result).split(' · ')
  const timed: string[] = []
  const immediate: string[] = []
  for (const [i, item] of entries.entries()) {
    if (/^(방어|정신력) [−+]|^회피 [1-9]/.test(item)) timed.push(item)
    else if (item === '시작 손패') immediate.push(opening)
    else if (item.startsWith('첫 손 ')) immediate.push(item.replace('첫 손 ', '첫 손패 '))
    else if (item.startsWith('두 번째 턴 ')) timed.push(item)
    else if (i && item.startsWith('첫 턴 ') && entries[i - 1] === '다음 전투') {
      immediate.pop()
      immediate.push('다음 전투 첫 턴', item.slice(4))
    } else immediate.push(item)
  }
  if (timed.length) immediate.push('다음 전투 첫 턴', ...timed)
  return immediate.join(' · ')
}
export function Receipt071({ room, close, opening }: { room: Room05; close: () => void; opening?: string }) {
  const id = room.eventId
  const start = useRef<number | undefined>(undefined)
  const after = hasProp(id)
  const note = useRef<HTMLElement>(null)
  useEffect(() => {
    const content = note.current?.closest<HTMLElement>('.content05')
    if (!content) return
    const tap = (event: MouseEvent) => {
      if (event.target === content && event.detail === 1) close()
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
          <h1>{eventCopy[id]?.title ?? scenes[id].title}</h1>
          <Prop071 id={id} choice={room.choice} flags={room.flags} />
        </>
      )}
      <span className="result071" role="status">
        <span className="line071">{room.line}</span>
        {room.gain ? (
          <Changes071 gain={room.gain} />
        ) : (
          room.result && <span className="receipt-text071">{legacyReceipt072(room.result, opening)}</span>
        )}
      </span>
      <button
        type="button"
        data-testid="leave"
        aria-label="계속"
        onKeyDown={(e) => {
          if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
        }}
      >
        계속 <MintIcon name="Icon.right" size={18} />
      </button>
    </section>
  )
}
