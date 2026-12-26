import { useEffect, useRef, useState, type PointerEvent as PE } from 'react'
import { cards, type CombatState } from '../core'
import { subjects } from './common'
import { CardArt } from './CardArt'
const kinds = { ATTACK: '공격', BLOCK: '방어', SKILL: '보조' }
type Drag = {
  uid: string
  x: number
  y: number
  left: number
  pointer: number
  mode: 'tap' | 'scroll' | 'play'
}
type Props = {
  state: CombatState
  busy: boolean
  selected: string
  select: (uid: string) => void
  hover: (uid: string) => void
  drop: (uid: string, where: string) => void
}
export function Hand({ state: s, busy, selected, select, hover, drop }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const pointer = useRef<Drag | null>(null)
  const suppress = useRef(false)
  const [ghost, moveGhost] = useState<{ x: number; y: number; uid: string }>()
  function reset() {
    pointer.current = null
    moveGhost(undefined)
  }
  useEffect(() => {
    function abort() {
      reset()
      select('')
    }
    window.addEventListener('resize', abort)
    window.addEventListener('blur', abort)
    return () => {
      window.removeEventListener('resize', abort)
      window.removeEventListener('blur', abort)
    }
  }, [select])
  useEffect(() => {
    if (busy) reset()
  }, [busy])
  function down(e: PE<HTMLButtonElement>, uid: string) {
    if (busy || !e.isPrimary || e.button !== 0) return
    suppress.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
    pointer.current = {
      uid,
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: ref.current!.scrollLeft,
      mode: 'tap',
    }
  }
  function move(e: PE<HTMLButtonElement>) {
    const d = pointer.current
    if (!d || d.pointer !== e.pointerId) return
    const x = e.clientX - d.x,
      y = e.clientY - d.y
    if (d.mode === 'tap' && Math.hypot(x, y) >= 10) {
      d.mode = Math.abs(x) > Math.abs(y) ? 'scroll' : 'play'
      suppress.current = true
      if (d.mode !== 'play' || selected !== d.uid) select(d.mode === 'play' ? d.uid : '')
    }
    if (d.mode === 'scroll') ref.current!.scrollLeft = d.left - x
    if (d.mode === 'play') moveGhost({ uid: d.uid, x: e.clientX, y: e.clientY })
  }
  function up(e: PE<HTMLButtonElement>) {
    const d = pointer.current
    if (!d || d.pointer !== e.pointerId) return
    move(e)
    if (d.mode === 'play') {
      const zone = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-drop]')
        ?.dataset.drop
      if (zone) drop(d.uid, zone)
      else select('')
    }
    reset()
  }
  return (
    <div className="hand" ref={ref} onMouseLeave={() => hover('')}>
      {s.hand.map((uid, i) => {
        const c = cards[s.cards[uid].id]
        return (
          <button
            key={uid}
            type="button"
            className="card"
            data-testid={'card-' + i}
            data-subject={c.id.slice(0, 2)}
            data-kind={c.kind}
            data-poor={s.student.energy < c.cost}
            aria-label={i + 1 + '번 ' + c.name + ' · 정신력 ' + c.cost + ' · ' + c.text}
            aria-pressed={uid === selected}
            disabled={busy}
            onPointerDown={(e) => down(e, uid)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => {
              suppress.current = true
              reset()
              select('')
            }}
            onLostPointerCapture={() => {
              if (pointer.current) {
                reset()
                select('')
              }
            }}
            onPointerEnter={(e) => {
              if (!busy && e.pointerType === 'mouse' && !pointer.current) hover(uid)
            }}
            onClick={(e) => {
              if (!e.detail || !suppress.current) select(selected === uid ? '' : uid)
            }}
          >
            <span className="art">
              <CardArt id={c.id} />
            </span>
            <span className="cost">{c.cost}</span>
            <kbd>{i + 1}</kbd>
            <strong>{c.name}</strong>
            <span className="category">
              {subjects[c.id.slice(0, 2)]} · {kinds[c.kind]}
            </span>
            <span className="rule">{c.text}</span>
          </button>
        )
      })}
      {ghost && (
        <div className="ghost" style={{ left: ghost.x, top: ghost.y }}>
          <CardArt id={s.cards[ghost.uid].id} />
        </div>
      )}
    </div>
  )
}
