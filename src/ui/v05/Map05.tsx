import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import type { publicMap05 } from '../../run'
import { MintIcon } from '../mintCassette/MintIcon'

export const rooms = {
  intro: '전투',
  battle: '전투',
  elite: '정예',
  shop: '매점',
  help: '상담',
  unknown: '미지의 방',
  exam: '보스',
  lunch: '급식',
  infirmary: '보건실',
  study: '자습',
}
const pitch = 82
type Page = ReturnType<typeof publicMap05>

// Coordinates in the public graph are percentages. Keep the edges in the same
// coordinate space as the buttons, including when the phone changes orientation.
export function Map05({
  page,
  enter,
  reduced,
}: {
  page: Page
  enter: (id: string) => void
  reduced: boolean
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const pointer = useRef<{ id: number; x: number; y: number; top: number; moved: boolean } | null>(null)
  const nodes = page.flat()
  const current = nodes.find((n) => n.access === 'current')!
  const start = page[0][0].floor
  const height = pitch * (page.length - 1) + 128
  const y = (floor: number) => 64 + pitch * (page.length - 1 + start - floor)
  const position = y(current.floor)
  function locate(animate: boolean) {
    const el = viewport.current!
    el.scrollTo({
      top: position - el.clientHeight * 0.75,
      behavior:
        animate && !reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
    })
  }
  useLayoutEffect(() => {
    locate(false)
    const resize = new ResizeObserver(() => locate(false))
    resize.observe(viewport.current!)
    const restore = () => locate(false)
    window.addEventListener('pageshow', restore)
    return () => {
      resize.disconnect()
      window.removeEventListener('pageshow', restore)
    }
  }, [position, start])
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    const el = viewport.current!
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      el.scrollBy(0, e.key === 'ArrowUp' ? -pitch : pitch)
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const choices = Array.from(el.querySelectorAll<HTMLButtonElement>('button:enabled'))
      const i = choices.indexOf(document.activeElement as HTMLButtonElement)
      choices[(i < 0 ? 0 : i + (e.key === 'ArrowRight' ? 1 : -1) + choices.length) % choices.length]?.focus()
    }
  }
  return (
    <section className="route05" aria-label="등반 지도">
      <div
        className="scroll05"
        ref={viewport}
        tabIndex={0}
        onKeyDown={navigate}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          pointer.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            top: e.currentTarget.scrollTop,
            moved: false,
          }
        }}
        onPointerMove={(e) => {
          const p = pointer.current
          if (!p || e.pointerId !== p.id || !e.buttons) return
          if (Math.hypot(e.clientX - p.x, e.clientY - p.y) >= 8) p.moved = true
          if (p.moved && e.pointerType !== 'touch') {
            e.currentTarget.setPointerCapture(e.pointerId)
            e.currentTarget.scrollTop = p.top + p.y - e.clientY
          }
        }}
        onPointerUp={(e) => {
          const p = pointer.current
          if (
            p &&
            p.id === e.pointerId &&
            (p.top !== e.currentTarget.scrollTop || Math.hypot(e.clientX - p.x, e.clientY - p.y) >= 8)
          )
            p.moved = true
        }}
        onPointerCancel={() => {
          if (pointer.current) pointer.current.moved = true
        }}
        onScroll={() => {
          if (pointer.current) pointer.current.moved = true
        }}
        onClickCapture={(e) => {
          if (e.detail && pointer.current?.moved) {
            e.preventDefault()
            e.stopPropagation()
          }
          pointer.current = null
        }}
      >
        <div className="paper05" style={{ height }}>
          <svg
            viewBox={'0 0 100 ' + height}
            width="100%"
            height={height}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {nodes.flatMap((n) =>
              n.next.map((id) => {
                const dest = nodes.find((t) => t.id === id)!
                const active = n.access === 'current'
                const past = n.access === 'past' && (dest.access === 'past' || dest.access === 'current')
                const cy = y(n.floor) - pitch / 2
                return (
                  <path
                    key={n.id + id}
                    className={active ? 'available' : past ? 'walked' : ''}
                    vectorEffect="non-scaling-stroke"
                    d={`M${n.x} ${y(n.floor)} C${n.x} ${cy} ${dest.x} ${cy} ${dest.x} ${y(dest.floor)}`}
                  />
                )
              }),
            )}
          </svg>
          {page.map(([{ floor }]) => (
            <span
              aria-hidden="true"
              key={floor}
              className="level05"
              style={{ top: y(floor) }}
              data-offset={floor - current.floor}
            >
              {floor}
            </span>
          ))}
          {nodes.map((n) => (
            <button
              key={n.id}
              data-node={n.id}
              className="pin05"
              data-state={n.access}
              data-dim={n.floor < current.floor && n.access === 'later'}
              data-boss={n.kind === 'exam'}
              style={{ top: y(n.floor), left: n.x + '%' }}
              aria-current={n.access === 'current' ? 'step' : undefined}
              aria-label={n.floor + '층, ' + rooms[n.kind]}
              disabled={n.access !== 'next'}
              onClick={() => enter(n.id)}
            >
              <MintIcon
                name={n.kind === 'intro' ? 'Room.battle' : `Room.${n.kind}`}
                size={n.kind === 'exam' ? 28 : 24}
              />
              {n.access === 'past' && (
                <span className="visited072" aria-hidden="true">
                  <MintIcon name="Preview.check" size={15} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <footer className="legend072">
        <span>
          {start}~{start + page.length - 1}층
        </span>
        <span>
          <MintIcon name="Room.unknown" size={17} />
          {rooms.unknown}
        </span>
        <button className="locate05" aria-label="현재 위치" onClick={() => locate(true)}>
          <MintIcon name="Icon.target" />
          {current.floor}층
        </button>
      </footer>
    </section>
  )
}
