import icons from '../../data08/subject-icons.json'
import palette from '../../data08/palette.json'
import { subjects } from '../common'
import { HeroChoice } from '../mintCassette/Hero'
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
  modern = false,
  final094 = false,
  enter,
  reduced,
}: {
  modern?: boolean
  final094?: boolean
  page: Page
  enter: (id: string) => void
  reduced: boolean
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const pointer = useRef<{ id: number; x: number; y: number; top: number; moved: boolean } | null>(null)
  const nodes = page.flat()
  const current = nodes.find((n) => n.access === 'current') ?? nodes[0]
  const enrolling = nodes.some((n) => n.subject && n.access === 'next')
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
                const active = n.access === 'current' || (enrolling && n.access === 'next')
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
              title={
                final094 && n.floor === 10 && n.kind === 'elite'
                  ? '축구화 · 빗자루 · 유물 선택 · 학습 +2'
                  : undefined
              }
              className="pin05"
              data-testid={n.subject ? 'course-' + n.subject : undefined}
              data-course={n.subject}
              data-risk={(modern && n.kind === 'elite') || undefined}
              data-state={n.access}
              data-dim={n.floor < current.floor && n.access === 'later'}
              data-boss={n.kind === 'exam'}
              style={{
                top: y(n.floor),
                left: n.x + '%',
                ...(n.subject ? { background: palette[n.subject], color: '#212e48' } : {}),
              }}
              aria-current={n.access === 'current' ? 'step' : undefined}
              aria-label={
                n.subject
                  ? subjects[n.subject] + (n.access === 'next' ? ' 수업 미리보기' : ' 수업')
                  : n.floor +
                    '층, ' +
                    (modern && n.kind === 'elite'
                      ? final094 && n.floor === 10
                        ? '위험 전투 · 축구화 · 빗자루 · 유물 선택 · 학습 +2'
                        : '위험 전투'
                      : rooms[n.kind])
              }
              disabled={n.access !== 'next'}
              onClick={() => enter(n.id)}
            >
              {n.subject ? (
                <>
                  <svg
                    width="24"
                    height="24"
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  >
                    <path d={icons[n.subject]} />
                  </svg>
                  <b className="subject08">{subjects[n.subject]}</b>
                </>
              ) : modern && n.kind === 'elite' ? (
                <>
                  <MintIcon name="Room.battle" size={24} />
                  <svg className="risk08" width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M8 20V17C0 13 4 3 12 3S24 13 16 17V20Z"
                      fill="#ff9573"
                      stroke="#212e48"
                      strokeWidth="2"
                    />
                    <path
                      d="M8 11h1M15 11h1M12 19v-2"
                      stroke="#212e48"
                      strokeLinecap="round"
                      strokeWidth="3"
                    />
                  </svg>
                </>
              ) : (
                <MintIcon
                  name={n.kind === 'intro' ? 'Room.battle' : `Room.${n.kind}`}
                  size={n.kind === 'exam' ? 28 : 24}
                />
              )}
              {n.access === 'past' && (
                <span className="visited072" aria-hidden="true">
                  <MintIcon name="Preview.check" size={15} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      {enrolling ? (
        <footer className="register08">
          <b>첫 수업</b>
          <HeroChoice />
        </footer>
      ) : (
        <footer className="legend072">
          <span>
            {start}~{start + page.length - 1}층
          </span>
          {final094 && current.floor === 9 ? (
            <span className="elite094">축구화 · 빗자루 / 유물 선택 · 학습 +2</span>
          ) : (
            <span>
              <MintIcon name="Room.unknown" size={17} />
              {rooms.unknown}
            </span>
          )}
          <button className="locate05" aria-label="현재 위치" onClick={() => locate(true)}>
            <MintIcon name="Icon.target" />
            {current.floor}층
          </button>
        </footer>
      )}
    </section>
  )
}
