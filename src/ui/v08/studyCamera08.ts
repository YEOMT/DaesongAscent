import { useLayoutEffect, useRef, type PointerEvent as Contact } from 'react'
import layout from '../../data08/layout.json'

export const xy08: Record<string, number[]> = {
  ...Object.fromEntries(
    Object.entries(layout.xy).map(([id, xy]) => [
      id.replace(/^(PE|SO)(?=\.|$)/, (k) => (k === 'PE' ? 'SO' : 'PE')),
      xy,
    ]),
  ),
  gp3: [103, 109],
  gp4: [214, 109],
}
type Point = { x: number; y: number }
type Camera = Point & { zoom: number }
type Drag = Point & { id: string | null; blocked: boolean }
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const [width, height] = layout.board
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v))

export function direction08(id: string, key: string) {
  const [x, y] = xy08[id]
  let best = Infinity,
    next = id
  const axis = key === 'ArrowLeft' || key === 'ArrowRight' ? 0 : 1
  const sign = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1
  for (const [candidate, [u, v]] of Object.entries(xy08)) {
    const delta = [u - x, v - y]
    const forward = sign * delta[axis],
      side = Math.abs(delta[1 - axis])
    const score = forward + side * 1.8
    if (forward > 0 && side <= forward * 1.35 && score < best) {
      best = score
      next = candidate
    }
  }
  return next
}

// The board is a camera over fixed world coordinates. Updating the transform
// directly keeps all focusable buttons mounted, including while pinching.
export function useStudyCamera08(select: (id: string) => void) {
  const windowRef = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const zoomText = useRef<HTMLOutputElement>(null)
  const camera = useRef<Camera>({ zoom: 1, x: 0, y: 0 })
  const mode = useRef<'fit' | 'default' | 'custom'>('default')
  const contacts = useRef(new Map<number, Point>())
  const drag = useRef<Drag | null>(null)

  function minZoom() {
    const el = windowRef.current!
    return Math.min(el.clientWidth / width, el.clientHeight / height, 1.45)
  }
  function position({ zoom, x, y }: Camera, next: typeof mode.current = 'custom') {
    const el = windowRef.current!
    zoom = Math.min(Math.max(minZoom(), zoom), 2.15)
    x = clamp(x, (width * zoom) / 2)
    y = clamp(y, (height * zoom) / 2)
    camera.current = { x, y, zoom }
    mode.current = next
    world.current!.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')'
    zoomText.current!.textContent = Math.round(zoom * 100) + '%'
    el.dataset.dense = String(zoom * 66 < 44)
  }
  const fit = () => position({ x: 0, y: 0, zoom: minZoom() }, 'fit')
  function locate(id: string, zoom = Math.max(1, camera.current.zoom)) {
    const [x, y] = xy08[id]
    position({ x: -x * zoom, y: -y * zoom, zoom })
  }
  function zoomBy(factor: number, from: Point = { x: 0, y: 0 }, to = from) {
    const c = camera.current,
      zoom = Math.min(2.15, Math.max(minZoom(), c.zoom * factor))
    position({ x: to.x - ((from.x - c.x) * zoom) / c.zoom, y: to.y - ((from.y - c.y) * zoom) / c.zoom, zoom })
  }
  function relative(e: Point) {
    const el = windowRef.current!.getBoundingClientRect()
    return { x: e.x - el.left - el.width / 2, y: e.y - el.top - el.height / 2 }
  }
  function point(e: Contact) {
    return { x: e.clientX, y: e.clientY }
  }
  function onPointerDown(e: Contact<HTMLDivElement>) {
    if (e.button !== 0) return
    const active = contacts.current
    const id = (e.target as Element).closest<HTMLElement>('[data-node]')?.dataset.node ?? null
    if (active.size === 0) drag.current = { ...point(e), id, blocked: false }
    else if (drag.current) drag.current.blocked = true
    active.set(e.pointerId, point(e))
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: Contact<HTMLDivElement>) {
    const active = contacts.current,
      start = drag.current
    const previous = active.get(e.pointerId)
    if (!previous || !start) return
    const next = point(e)
    if (!start.blocked && distance(next, start) < 5) return
    start.blocked = true
    const other = [...active].find(([id]) => id !== e.pointerId)?.[1]
    if (active.size === 2 && other) {
      const factor = distance(other, next) / Math.max(1, distance(other, previous))
      zoomBy(factor, relative(midpoint(previous, other)), relative(midpoint(next, other)))
    } else if (active.size === 1) {
      const c = camera.current
      position({ zoom: c.zoom, x: c.x + next.x - previous.x, y: c.y + next.y - previous.y })
    }
    active.set(e.pointerId, next)
  }
  function onPointerEnd(e: Contact<HTMLDivElement>) {
    const start = drag.current,
      active = contacts.current
    if (!active.delete(e.pointerId) || active.size) return
    drag.current = null
    if (!start || start.blocked || e.type !== 'pointerup' || distance(point(e), start) >= 5) return
    if (e.pointerType !== 'mouse' && camera.current.zoom * 66 < 44) {
      if (start.id) locate(start.id, 1)
      else zoomBy(1 / camera.current.zoom, relative(point(e)), { x: 0, y: 0 })
      return
    }
    if (start.id) select(start.id)
  }

  useLayoutEffect(() => {
    const el = windowRef.current!
    function resize() {
      if (mode.current === 'custom') position(camera.current)
      else if (mode.current === 'fit' || el.clientWidth >= 700) fit()
      else position({ x: 0, y: 0, zoom: Math.min(1.05, el.clientWidth / 330) }, 'default')
    }
    function wheel(e: WheelEvent) {
      e.preventDefault()
      if (!e.deltaY) return
      zoomBy(Math.exp(-clamp(e.deltaY, 200) * 0.002), relative({ x: e.clientX, y: e.clientY }))
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [])
  return {
    windowRef,
    world,
    zoomText,
    locate,
    fit,
    zoomBy,
    pointers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onLostPointerCapture: onPointerEnd,
    },
  }
}
