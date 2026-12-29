import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Effect, EffectText, type Line, type Tone } from './Effects'
import { Glyph } from './Glyph'

type Copy = {
  action?: string
  effect?: Line
  typeLabel?: string
  title: string
  text: string | Line
  titleTone?: Tone
  detail?: string | Line
  icon?: string
}
type Tip = { anchor: HTMLElement; key: string; path: 'mouse' | 'key' | 'pin'; rev: number; copy?: string }
const selector = '[data-help]'
function from(node: EventTarget | null) {
  return node instanceof Element ? node.closest<HTMLElement>(selector) : null
}
export function help(key: string, content: Copy) {
  return { 'data-help': key, 'data-copy': JSON.stringify(content) }
}
function position(node: HTMLElement, anchor: HTMLElement) {
  const r = anchor.getBoundingClientRect(),
    w = node.offsetWidth,
    h = node.offsetHeight
  const x = r.left + (r.width - w) / 2,
    y = r.top + (r.height - h) / 2
  const sides = [
    [r.left - w - 8, y],
    [r.right + 8, y],
  ]
  const vertical = [
    [x, r.top - h - 8],
    [x, r.bottom + 8],
  ]
  const areas = Array.from(
    anchor
      .closest('.battle')!
      .querySelectorAll<HTMLElement>(
        '.intent,.chips,.branch,.end,.vital,.resources,.enemy-status,.top button,.top>div:first-child,.hand,.energy,.coach',
      ),
  )
    .filter(
      (el) =>
        el !== anchor && el.offsetWidth && el.offsetHeight && getComputedStyle(el).visibility === 'visible',
    )
    .map((el) => el.getBoundingClientRect())
  const targets = Array.from(
    anchor
      .closest('.battle')!
      .querySelectorAll('.target[data-actionable=true],.end,.card[data-actionable=true]'),
    (el) => el.getBoundingClientRect(),
  )
  const actors = Array.from(anchor.closest('.battle')!.querySelectorAll('.figure'), (el) =>
    el.getBoundingClientRect(),
  )
  const positions = innerHeight < 550 ? [...sides, ...vertical] : [...vertical, ...sides]
  for (const a of actors) positions.push([a.right + 8, y], [a.left - w - 8, y])
  const center = (innerWidth - w) / 2
  positions.push([center, r.top - h - 8], [center, Math.max(68, r.bottom + 8)], [center, Math.max(68, y)])
  // Look for usable gaps if a narrow portrait forces the help away from its preferred side.
  for (const a of areas)
    positions.push([x, a.top - h - 8], [x, a.bottom + 8], [a.left - w - 8, y], [a.right + 8, y])
  for (const box of areas) {
    for (const edge of [box.left - w - 8, box.right + 8]) {
      positions.push([edge, r.top - h - 8], [edge, r.bottom + 8], [edge, (innerHeight - h) / 2], [edge, 62])
    }
  }
  let best = Infinity
  for (const [ax, ay] of positions) {
    const left = Math.max(10, Math.min(innerWidth - w - 10, ax))
    const top = Math.max(10, Math.min(innerHeight - h - 10, ay))
    const overlap = (box: DOMRect) =>
      Math.max(0, Math.min(box.right, left + w + 7) - Math.max(box.left, left - 7)) *
      Math.max(0, Math.min(box.bottom, top + h + 7) - Math.max(box.top, top - 7))
    const score =
      targets.reduce((sum, t) => sum + overlap(t), 0) * 1e6 +
      overlap(r) * 1e5 +
      areas.reduce((a, b) => a + overlap(b), 0) * 100 +
      actors.reduce((a, b) => a + overlap(b), 0) * 0.06 +
      Math.hypot(left - x, top - y)
    if (score < best) {
      node.style.left = left + 'px'
      node.style.top = top + 'px'
      best = score
    }
  }
}

// WebKit can issue a pointerover AND a pointermove at the release coordinates
// when a click replaces the lobby with a hand. Track the release across mounts.
let released: { x: number; y: number } | undefined
export function watchHelpPointer() {
  const abort = new AbortController()
  const options = { signal: abort.signal, capture: true }
  window.addEventListener(
    'pointerup',
    (e) => {
      released = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : undefined
    },
    options,
  )
  window.addEventListener(
    'pointermove',
    (e) => {
      if (released && (Math.abs(e.clientX - released.x) >= 1 || Math.abs(e.clientY - released.y) >= 1))
        released = undefined
    },
    options,
  )
  return () => {
    abort.abort()
    released = undefined
  }
}
export function useHelp(
  page: RefObject<HTMLElement | null>,
  rev: number,
  busy: boolean,
  inspect: (uid?: string) => void,
) {
  const id = useId()
  const [tip, set] = useState<Tip>()
  // Restoring focus after a pointer play must not turn it into a keyboard request.
  const keyboard = useRef(true)
  const shown = useRef<Tip | undefined>(undefined)
  const timer = useRef(0),
    exit = useRef(0)
  const pop = useRef<HTMLDivElement>(null)
  const inspectRef = useRef(inspect)
  useLayoutEffect(() => {
    inspectRef.current = inspect
  })
  const close = useCallback(() => {
    clearTimeout(timer.current)
    clearTimeout(exit.current)
    if (shown.current) {
      shown.current.anchor.removeAttribute('aria-describedby')
      shown.current = undefined
      set(undefined)
    }
  }, [])
  const open = useCallback(
    (anchor: HTMLElement, path: Tip['path']) => {
      if (busy || !anchor.isConnected || anchor.closest('[hidden]') || document.querySelector('dialog[open]'))
        return
      if (path === 'mouse' && page.current?.querySelector('.ghost')) return
      close()
      const next = { anchor, path, rev, key: anchor.dataset.help!, copy: anchor.dataset.copy }
      // Live cards already expose the current numbers in their name and
      // the full rule in aria-description. Don't read the same copy again.
      if (!anchor.hasAttribute('aria-description')) anchor.setAttribute('aria-describedby', id)
      shown.current = next
      set(next)
    },
    [busy, rev, close, id, page],
  )
  // Focus can select a discard preview in the same React commit. Read the
  // committed copy before painting, never the previous target's rules.
  useLayoutEffect(() => {
    if (!tip || shown.current !== tip || tip.anchor.dataset.copy === tip.copy) return
    const updated = { ...tip, copy: tip.anchor.dataset.copy }
    shown.current = updated
    set(updated)
  })
  useLayoutEffect(() => {
    if (!tip || !pop.current) return
    if (!tip.anchor.isConnected || tip.anchor.dataset.help !== tip.key || tip.rev !== rev || busy) {
      close()
      return
    }
    position(pop.current, tip.anchor)
    const observer = new ResizeObserver(() => {
      if (pop.current && tip.anchor.isConnected) position(pop.current, tip.anchor)
    })
    observer.observe(pop.current)
    return () => observer.disconnect()
  }, [tip, rev, busy, close])
  useEffect(() => {
    const root = page.current!
    if (busy) {
      close()
      return
    }
    let swallowed = false
    // A newly mounted hand under a stationary pointer dispatches pointerover without movement.
    let waiting: HTMLElement | null = null
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons || shown.current?.path === 'pin') return
      const el = from(e.target)
      if (pop.current?.contains(e.target as Node)) {
        clearTimeout(exit.current)
        clearTimeout(timer.current)
        return
      }
      if (!el || el === from(e.relatedTarget)) return
      clearTimeout(timer.current)
      if (shown.current?.anchor === el) {
        clearTimeout(exit.current)
        return
      }
      // Cancel the old anchor's grace timer before scheduling a different UID.
      close()
      waiting = el
    }
    const motion = (e: PointerEvent) => {
      if (released || e.buttons || e.pointerType !== 'mouse' || shown.current?.path === 'pin') return
      const el = from(e.target)
      if (!el || shown.current?.anchor === el) return
      if (el.dataset.uid) {
        // Only a real move starts the one-second stationary-card timer.
        // A fresh hand under a stationary cursor can dispatch pointerover.
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => open(el, 'mouse'), 1000)
      } else if (el === waiting) {
        waiting = null
        timer.current = window.setTimeout(() => open(el, 'mouse'), 150)
      }
    }
    const leave = (e: PointerEvent) => {
      if (from(e.target) !== from(e.relatedTarget)) waiting = null
      const el = from(e.target)
      if ((!el && !pop.current?.contains(e.target as Node)) || (el && el === from(e.relatedTarget))) return
      clearTimeout(timer.current)
      if (shown.current?.path === 'mouse') {
        clearTimeout(exit.current)
        const last = shown.current
        exit.current = window.setTimeout(() => {
          if (shown.current === last) close()
        }, 120)
      }
    }
    const down = (e: PointerEvent) => {
      waiting = null
      keyboard.current = false
      swallowed = false
      const old = shown.current,
        el = from(e.target)
      if (!e.isPrimary) {
        close()
        return
      }
      if (old?.path === 'pin') {
        if (el && !el.dataset.uid) return
        swallowed = true
        e.preventDefault()
        e.stopPropagation()
        close()
        if (el === old.anchor && el.dataset.uid) inspectRef.current(el.dataset.uid)
      } else close()
    }
    const click = (e: MouseEvent) => {
      if (swallowed) {
        swallowed = false
        e.preventDefault()
        e.stopPropagation()
        return
      }
      const el = from(e.target)
      if (el && !el.dataset.uid) {
        e.stopPropagation()
        if (shown.current?.anchor === el && shown.current.path === 'pin') close()
        else open(el, 'pin')
      } else if (shown.current?.path !== 'pin') close()
    }
    const key = (e: KeyboardEvent) => {
      if (root.closest('[hidden]') || document.querySelector('dialog[open]')) return
      swallowed = false
      keyboard.current =
        e.key === 'Tab' ||
        e.key.startsWith('Arrow') ||
        /^[1-9]$/.test(e.key) ||
        e.key === 'Enter' ||
        e.key === ' '
      if (e.key === 'Escape') {
        const visible = !!shown.current
        close()
        if (visible && !root.querySelector('.card[aria-pressed="true"]')) {
          e.preventDefault()
          e.stopImmediatePropagation()
        }
      }
      if (e.key.toLowerCase() === 'i' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = shown.current?.anchor ?? from(document.activeElement)
        if (!e.repeat && el && (el.dataset.uid || el.dataset.move)) {
          e.preventDefault()
          e.stopImmediatePropagation()
          close()
          inspectRef.current(el.dataset.uid)
        }
      }
    }
    const focus = (e: FocusEvent) => {
      const el = from(e.target)
      if (keyboard.current && el) open(el, 'key')
    }
    const blur = () => {
      if (shown.current?.path === 'key') close()
    }
    const observer = new MutationObserver(() => {
      const live = shown.current?.anchor
      if (
        live &&
        (!live.isConnected ||
          live.closest('[hidden]') ||
          live.dataset.help !== shown.current?.key ||
          document.querySelector('dialog[open]'))
      )
        close()
    })
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open', 'hidden', 'data-help'],
    })
    const abort = new AbortController()
    const options = { signal: abort.signal, capture: true }
    root.addEventListener('pointermove', motion, options)
    root.addEventListener('pointerover', hover, options)
    root.addEventListener('pointerout', leave, options)
    root.addEventListener('pointerdown', down, options)
    root.addEventListener('click', click, options)
    root.addEventListener('focusin', focus, options)
    root.addEventListener('focusout', blur, options)
    window.addEventListener('keydown', key, options)
    function clear() {
      waiting = null
      close()
    }
    const scroll = () => {
      // Logical keyboard focus follows the card during its own minimal reveal.
      const current = shown.current
      if (
        current?.path === 'key' &&
        current.anchor === document.activeElement &&
        current.anchor.dataset.uid
      ) {
        const frame = current.anchor.closest('.hand')?.getBoundingClientRect(),
          box = current.anchor.getBoundingClientRect()
        if (frame && box.left >= frame.left && box.right <= frame.right) {
          if (pop.current) position(pop.current, current.anchor)
          return
        }
      }
      clear()
    }
    window.addEventListener('scroll', scroll, options)
    for (const name of [
      'pointercancel',
      'resize',
      'blur',
      'orientationchange',
      'visibilitychange',
      'pagehide',
      'pageshow',
    ])
      window.addEventListener(name, clear, name === 'blur' ? { signal: abort.signal } : options)
    return () => {
      observer.disconnect()
      abort.abort()
      close()
    }
  }, [page, busy, close, open])
  const copy: Copy | undefined = tip?.copy ? JSON.parse(tip.copy) : undefined
  return {
    close,
    pin: (el: HTMLElement) => open(el, 'pin'),
    layer: tip && copy && (
      <div ref={pop} id={id} role="tooltip" data-origin={tip.path} className="quick-help">
        {copy.action ? (
          <>
            <strong className="intent-heading">
              <span className="intent-type">
                {copy.icon && <Glyph icon={copy.icon} />}
                {copy.typeLabel}
              </span>
              {copy.action !== copy.typeLabel && <span className="intent-action">{copy.action}</span>}
            </strong>
            {!!copy.effect?.length && (
              <b className="intent-effect">
                <EffectText parts={copy.effect} />
              </b>
            )}
          </>
        ) : (
          <strong>
            {copy.icon && <Glyph icon={copy.icon} />}{' '}
            {copy.titleTone ? <Effect kind={copy.titleTone}>{copy.title}</Effect> : copy.title}
          </strong>
        )}
        {!!copy.text.length && (
          <div>{typeof copy.text === 'string' ? copy.text : <EffectText parts={copy.text} />}</div>
        )}
        {!!copy.detail?.length && (
          <div className="condition">
            {typeof copy.detail === 'string' ? copy.detail : <EffectText parts={copy.detail} />}
          </div>
        )}
      </div>
    ),
  }
}
