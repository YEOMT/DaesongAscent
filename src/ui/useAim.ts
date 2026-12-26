import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as PE,
  type RefObject,
} from 'react'
import { cardFace, choices, validate, type CombatState, type Command } from '../core'
import { idle, paired, resolveGesture, type Aim, type Tap } from './gesture'

type Down = Tap & {
  node: HTMLButtonElement
  pointer: number
  left: number
  timer: number
  mode: 'tap' | 'play' | 'scroll'
}
const zone = (x: number, y: number) => {
  const el = document.elementFromPoint(x, y)
  if (el?.closest('button:not(.fighter),dialog,.intent,.resources,.chips')) return ''
  return el?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? ''
}
const point = (e: PE, uid: string, rev: number): Tap => ({
  x: e.clientX,
  y: e.clientY,
  at: e.timeStamp,
  type: e.pointerType,
  uid,
  rev,
})

export function useAim(
  s: CombatState,
  page: RefObject<HTMLElement | null>,
  busy: boolean,
  inspect: (uid: string) => void,
  submit: (command: Command) => void,
  practice?: string,
) {
  const [aim, setAim] = useState<Aim>(idle)
  const [ghost, moveGhost] = useState<{ uid: string; x: number; y: number; from: number; top: number }>()
  const [problem, report] = useState<{ uid: string; text: string }>()
  const last = useRef<Tap | undefined>(undefined),
    active = useRef<Down | undefined>(undefined),
    current = useRef(idle)
  const hintTimer = useRef(0)
  const moveFocus = useRef(false)
  const set = useCallback((a: Aim) => {
    current.current = a
    setAim(a)
  }, [])
  const release = useCallback(() => {
    const d = active.current
    active.current = undefined
    if (d) {
      clearTimeout(d.timer)
      if (d.node.hasPointerCapture(d.pointer)) d.node.releasePointerCapture(d.pointer)
    }
    moveGhost(undefined)
  }, [])
  const reset = useCallback(() => {
    moveFocus.current = false
    release()
    set(idle)
    last.current = undefined
    clearTimeout(hintTimer.current)
    report(undefined)
  }, [release, set])
  const blocked = () =>
    busy || !!page.current?.closest('[hidden]') || !!document.querySelector('dialog[open]')
  function detail(uid: string) {
    if (blocked()) return
    reset()
    page.current?.querySelector<HTMLElement>('[data-uid="' + uid + '"]')?.focus({ preventScroll: true })
    inspect(uid)
  }
  function allowed(uid: string) {
    if (blocked() || !s.hand.includes(uid)) return false
    const { card, locked } = cardFace(s, uid)
    const text =
      practice && practice !== card.id
        ? '빛나는 곳을 눌러요'
        : locked === 'ENERGY'
          ? '정신력 부족'
          : locked === 'HP_COST'
            ? '체력 부족'
            : locked
              ? ['EN02', 'EN03'].includes(card.id)
                ? '방어 필요'
                : '이미 준비됨'
              : ''
    if (!text) return true
    reset()
    report({ uid, text })
    hintTimer.current = window.setTimeout(() => report(undefined), 960)
    return false
  }
  // A following Enter may already be queued before the next animation frame.
  useLayoutEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    const target =
      page.current?.querySelector<HTMLElement>('.chips button:not(:disabled)') ??
      page.current?.querySelector<HTMLElement>('[data-actionable=true]')
    target?.focus({ preventScroll: true })
  }, [page, aim])
  function take(a: Aim, where: string, key = false) {
    last.current = undefined
    if (blocked() || !a.uid) return
    const { aim: next, command } = resolveGesture(s, a, where)
    if (command) {
      reset()
      if (!validate(s, command)) submit(command)
      return
    }
    set(next)
    if (key && next.uid) moveFocus.current = true
  }
  function choose(n: number, key: boolean) {
    const a = { ...current.current, spend: n }
    last.current = undefined
    if (a.confirmed) take(a, a.confirmed, key)
    else {
      set(a)
      if (key) moveFocus.current = true
    }
  }
  function select(uid: string, key = false) {
    reset()
    if (!allowed(uid)) return
    set({ uid })
    if (key) {
      const el = page.current?.querySelector<HTMLElement>('[data-uid="' + uid + '"]')
      el?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
      moveFocus.current = true
    }
  }
  function down(e: PE<HTMLButtonElement>, uid: string) {
    if (e.button !== 0 || !e.isPrimary || blocked() || active.current) return
    const node = e.currentTarget
    node.setPointerCapture(e.pointerId)
    const d: Down = {
      ...point(e, uid, s.rev),
      node,
      pointer: e.pointerId,
      mode: 'tap',
      left: node.parentElement!.scrollLeft,
      timer: window.setTimeout(() => {
        if (active.current === d && d.mode === 'tap') detail(uid)
      }, 420),
    }
    active.current = d
  }
  function move(e: PE<HTMLButtonElement>) {
    const d = active.current
    if (!d || d.pointer !== e.pointerId || d.rev !== s.rev) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y,
      hand = d.node.parentElement!
    if (d.mode === 'tap' && Math.hypot(dx, dy) >= 10) {
      clearTimeout(d.timer)
      last.current = undefined
      const scroll =
        d.type === 'touch' && hand.scrollWidth > hand.clientWidth + 1 && Math.abs(dx) > Math.abs(dy)
      d.mode = scroll ? 'scroll' : 'play'
      if (scroll) set(idle)
      else if (allowed(d.uid))
        set(current.current.uid === d.uid ? { uid: d.uid, spend: current.current.spend } : { uid: d.uid })
      else return
    }
    if (d.mode === 'scroll') hand.scrollLeft = d.left - dx
    if (d.mode === 'play') {
      const dest = zone(e.clientX, e.clientY)
      if (dest !== current.current.over) set({ ...current.current, over: dest })
      moveGhost({ uid: d.uid, x: e.clientX, y: e.clientY, from: d.x, top: d.y })
    }
  }
  function up(e: PE<HTMLButtonElement>) {
    const d = active.current
    if (!d || d.pointer !== e.pointerId) return
    if (blocked() || d.rev !== s.rev) {
      reset()
      return
    }
    move(e)
    if (!active.current) return
    release()
    if (d.mode === 'scroll') return
    if (d.mode === 'play') {
      if (e.clientY >= d.y) {
        reset()
        return
      }
      take(current.current, zone(e.clientX, e.clientY))
      return
    }
    if (e.timeStamp - d.at >= 420) {
      detail(d.uid)
      return
    }
    const t = point(e, d.uid, s.rev)
    if (current.current.uid === d.uid) {
      if (paired(last.current, t)) take(current.current, 'auto')
      else reset()
    } else {
      select(d.uid)
      if (current.current.uid === d.uid) last.current = t
    }
  }
  function over(id: string) {
    const a = current.current
    if (a.uid && !active.current && !a.confirmed && a.over !== id) set({ ...a, over: id })
  }
  function bind(uid: string) {
    return {
      onPointerDown: (e: PE<HTMLButtonElement>) => down(e, uid),
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: reset,
      onLostPointerCapture: (e: PE) => {
        if (active.current?.pointer === e.pointerId) reset()
      },
      onClick: (e: { detail: number }) => {
        if (!e.detail) select(uid, true)
      },
      onContextMenu: (e: { preventDefault: () => void }) => {
        e.preventDefault()
        detail(uid)
      },
    }
  }
  useEffect(() => {
    reset()
    const abort = (e: PointerEvent) => {
      if (!e.isPrimary || (active.current && active.current.pointer !== e.pointerId)) reset()
    }
    const events = ['resize', 'orientationchange', 'blur', 'pointercancel']
    window.addEventListener('pointerdown', abort, true)
    events.forEach((name) => window.addEventListener(name, reset))
    document.addEventListener('visibilitychange', reset)
    return () => {
      window.removeEventListener('pointerdown', abort, true)
      events.forEach((name) => window.removeEventListener(name, reset))
      document.removeEventListener('visibilitychange', reset)
      reset()
    }
  }, [reset, s.rev, busy])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        blocked() ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]')
      )
        return
      if (e.repeat) {
        if (['Enter', ' '].includes(e.key)) e.preventDefault()
        return
      }
      const a = current.current
      if (e.key === 'Escape') {
        reset()
        return
      }
      if (e.key.toLowerCase() === 'i') {
        const uid = (document.activeElement as HTMLElement)?.dataset.uid || a.uid
        if (uid) detail(uid)
        return
      }
      if (/^[1-9]$/.test(e.key)) {
        const uid = s.hand[Number(e.key) - 1]
        if (uid) select(uid, true)
        return
      }
      if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        const controls = Array.from(
          page.current?.querySelectorAll<HTMLElement>(
            a.uid ? '[data-actionable=true],.chips button' : 'button:not(:disabled)',
          ) ?? [],
        ).filter((x) => x.getClientRects().length && x.style.visibility !== 'hidden')
        const i = controls.indexOf(document.activeElement as HTMLElement)
        controls[
          (i + controls.length + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1)) % controls.length
        ]?.focus()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const opts = aim.uid ? choices(s, aim.uid) : []
  return {
    aim,
    reset,
    ghost,
    problem,
    bind,
    over,
    choose,
    opts: opts.length > 1 && aim.spend === undefined ? opts : [],
    target: (where: string, key: boolean) => take(current.current, where, key),
  }
}
export type Controls = ReturnType<typeof useAim>
