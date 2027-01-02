import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as PE,
  type RefObject,
} from 'react'
import {
  exchangeOptions06,
  canHold,
  isBuildRuleset,
  runRuleset08,
  cardFace,
  choices,
  validate,
  type CombatState,
  type Command,
} from '../core'
import {
  branchChoices,
  handTargets,
  handMotion,
  toggleDiscard,
  idle,
  paired,
  previewAim,
  resolveGesture,
  type Aim,
  type Tap,
} from './gesture'

import { live041 } from './live041'
import { createLift074, motionSpeed, type InputPrefs } from './v074/input074'

type Down = Tap & {
  node: HTMLButtonElement
  pointer: number
  // The captured node never changes. A lateral sweep can choose another physical card.
  preview: string
  timer: number
  mode: 'tap' | 'play' | 'scrub' | 'read'
}
const zone = (s: CombatState, d: Down, x: number, y: number) => {
  const el = document.elementFromPoint(x, y)
  // A fast release may be the first event beyond 10px. The actionable
  // attribute has not necessarily painted yet. Use legal UIDs from this rev.
  const uid = el?.closest<HTMLElement>('.hand button.card[data-uid]')?.dataset.uid
  if (uid) return handTargets(s, d.preview).includes(uid) ? uid : ''
  if (y >= d.y) return ''
  if (el?.closest('button:not(.target),dialog,.intent,.resources,.chips,[role=tooltip]')) return ''
  if (!el?.closest('.target[data-drop]')) return ''
  let nearest = '',
    distance = Infinity
  for (const node of document.querySelectorAll<HTMLElement>('.target[data-drop]')) {
    const r = node.getBoundingClientRect()
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue
    const delta = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2)
    if (delta < distance) {
      nearest = node.dataset.drop!
      distance = delta
    }
  }
  return nearest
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
  help?: { close: () => void; pin: (el: HTMLElement) => void },
  prefs: InputPrefs = { speed: 2, reduced: false },
) {
  const [lift] = useState(createLift074)
  const [motion, setMotion] = useState(() => motionSpeed(prefs))
  const [aim, setAim] = useState<Aim>(idle)
  const [picked, preselect] = useState<{ id: string; rev: number }>()
  const [swapRev, toggleSwap] = useState<number>()
  const swap = !!s.festival?.exchange && swapRev === s.rev
  const pending = s.festival?.pending
  const [selection, stageDiscard] = useState<{ rev: number; uids: string[] }>()
  const discard = selection?.rev === s.rev ? selection.uids : []
  const picking = pending
    ? pending.kind === 'AR07'
      ? []
      : pending.candidates
    : swap
      ? exchangeOptions06(s)
      : undefined
  const chosen = picked?.rev === s.rev ? picked.id : undefined
  const [ghost, moveGhost] = useState<{ uid: string; x: number; y: number; from: number; top: number }>()
  const [problem, report] = useState<{ uid: string; text: string }>()
  const last = useRef<Tap | undefined>(undefined),
    active = useRef<Down | undefined>(undefined),
    current = useRef(idle)
  // A preview on the first maths exam never acquires a target or arms a play.
  const [peek, setPeek] = useState<string>()
  const [examHover, setExamHover] = useState<string>()
  const measuring =
    s.ruleset === runRuleset08 && s.runConfig?.period === 20 && s.enemies[0]?.intent === 'measure'
  function previewCost(node: HTMLButtonElement) {
    if (measuring && !current.current.uid && !picking && !s.advanced?.exchange && !blocked())
      setExamHover(node.dataset.poor === 'true' ? undefined : node.dataset.uid)
  }
  const pointerType = useRef('mouse')
  const hintTimer = useRef(0)
  const moveFocus = useRef(false)
  const set = useCallback((a: Aim) => {
    current.current = a
    setAim(a)
  }, [])
  const release = useCallback(() => {
    const d = active.current
    active.current = undefined
    lift.clear()
    if (d) {
      clearTimeout(d.timer)
      if (d.node.hasPointerCapture(d.pointer)) d.node.releasePointerCapture(d.pointer)
    }
    moveGhost(undefined)
  }, [lift])
  const reset = useCallback(() => {
    moveFocus.current = false
    release()
    set(idle)
    setPeek(undefined)
    setExamHover(undefined)
    last.current = undefined
    clearTimeout(hintTimer.current)
    report(undefined)
  }, [release, set])
  const blocked = () =>
    busy ||
    !!(s.lesson09?.v094 && s.lesson09.pending) ||
    !!page.current?.closest('[hidden]') ||
    !!document.querySelector('dialog[open]')
  function detail(uid: string) {
    if (blocked()) return
    inspect(uid)
  }
  function allowed(uid: string) {
    if (blocked() || !s.hand.includes(uid)) return false
    if (s.advanced?.exchange || picking) return false
    const { card, locked, context } = cardFace(s, uid)
    if (canHold(s, uid)) return true
    const text =
      practice && practice !== card.id
        ? '빛나는 곳을 눌러요'
        : isBuildRuleset(s.ruleset) && locked
          ? live041(s, uid, { uid }).reason
          : locked === 'ENERGY'
            ? '정신력 부족'
            : locked === 'HP_COST'
              ? '체력 부족'
              : locked
                ? card.ops[0][0] === 'ascent' || card.ops[0][0] === 'festival' || card.ops[0][0] === 'dawn'
                  ? context
                  : card.target === 'card'
                    ? card.ops.some(([op]) => op === 'freeMod')
                      ? '가공할 기본기 없음'
                      : '버릴 카드 없음'
                    : card.id === 'TE12'
                      ? s.advanced?.machine
                        ? '이미 설치됨'
                        : '부품 ' + Math.max(0, card.ops[0][1] - s.student.parts) + '개 부족'
                      : ['BLANK', 'CRAMP'].includes(card.id)
                        ? '사용할 수 없는 오염'
                        : ['EN02', 'EN03', 'EN18'].includes(card.id)
                          ? '방어 필요'
                          : s.student.attackLocked
                            ? '공격 종료'
                            : card.id.startsWith('TE')
                              ? '부품 또는 대상 필요'
                              : card.id === 'SC07'
                                ? '열 필요'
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
    const { aim: next, command } = resolveGesture(s, a, where, chosen)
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
  function mode(mode: 'paid' | 'free', key: boolean) {
    last.current = undefined
    const a = { ...current.current, mode }
    if (a.confirmed) take(a, a.confirmed, key)
    else {
      set(a)
      if (key) moveFocus.current = true
    }
  }
  function branch(option: Pick<Aim, 'mode' | 'waive'>, key: boolean) {
    const a = { ...current.current, mode: option.mode, waive: option.waive }
    take(a, a.confirmed ?? 'auto', key)
  }
  function select(uid: string, key = false) {
    if (blocked() || !s.hand.includes(uid)) return
    help?.close()
    if (picking) {
      if (blocked() || !picking.includes(uid)) return
      if (pending?.kind === 'HO19' || pending?.kind === 'HO20') {
        const max = pending.max ?? 0
        stageDiscard((prev) => {
          const chosen = prev?.rev === s.rev ? prev.uids : []
          return {
            rev: s.rev,
            uids: toggleDiscard(chosen, uid, max),
          }
        })
      } else submit(pending ? { kind: 'CHOOSE', rev: s.rev, uid } : { kind: 'EXCHANGE', rev: s.rev, uid })
      return
    }
    if (s.advanced?.exchange) {
      if (!blocked() && s.hand.includes(uid)) submit({ kind: 'EXCHANGE', rev: s.rev, uid })
      return
    }
    if (handTargets(s, current.current.uid).includes(uid)) {
      take(current.current, uid, key)
      return
    }
    const selected = current.current.uid === uid
    reset()
    if (selected || !allowed(uid)) return
    set({ uid })
    if (key) moveFocus.current = true
  }
  function read(d: Down) {
    d.mode = 'read'
    lift.clear()
    last.current = undefined
    help?.pin(d.node)
  }
  function down(e: PE<HTMLButtonElement>, uid: string) {
    pointerType.current = e.pointerType
    if (e.button !== 0 || !e.isPrimary || blocked() || active.current) return
    const node = e.currentTarget
    setExamHover(undefined)
    setPeek(undefined)
    node.setPointerCapture(e.pointerId)
    if (node.dataset.actionable === 'true') over(uid)
    const d: Down = {
      ...point(e, uid, s.rev),
      node,
      pointer: e.pointerId,
      mode: 'tap',
      preview: uid,
      timer: 0,
    }
    active.current = d
    lift.pose(node, 'press')
    if (d.type !== 'mouse')
      d.timer = window.setTimeout(() => {
        if (active.current === d && d.mode === 'tap' && !blocked()) read(d)
      }, 1000)
  }
  function move(e: PE<HTMLButtonElement>) {
    const d = active.current
    if (!d) {
      const node = e.currentTarget
      if (!e.buttons && e.pointerType === 'mouse' && !blocked()) {
        if (node.dataset.actionable === 'true') over(node.dataset.uid!)
        previewCost(node)
        setPeek(node.dataset.uid)
        lift.pose(node, 'over')
      }
      return
    }
    if (d.pointer !== e.pointerId || d.rev !== s.rev) return
    const startDragging = d.mode !== 'play'
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y,
      hand = d.node.parentElement!
    if (d.mode === 'tap') {
      const next = handMotion(d.type, dx, dy)
      if (next === 'tap') return
      help?.close()
      clearTimeout(d.timer)
      last.current = undefined
      lift.clear()
      d.mode = next
      const targets = handTargets(s, current.current.uid)
      if (
        picking ||
        s.advanced?.exchange ||
        targets.includes(d.uid) ||
        (next === 'scrub' && targets.length)
      ) {
        // Do not trade, pay for or discard a card during a sweep.
        if (current.current.over) set({ ...current.current, over: undefined })
        d.mode = 'read'
        return
      }
    }
    if (d.mode === 'scrub') {
      const bounds = hand.getBoundingClientRect()
      if (e.clientY >= bounds.top) {
        if (e.clientY > bounds.bottom || e.clientX < bounds.left || e.clientX >= bounds.right) {
          set(idle)
          setPeek(undefined)
          d.preview = ''
          return
        }
        for (const card of hand.querySelectorAll<HTMLElement>('button.card[data-uid]')) {
          const r = card.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX >= r.right) continue
          d.preview = card.dataset.uid!
          if (card.dataset.poor === 'true' || (practice && card.dataset.id !== practice)) {
            set(idle)
            setPeek(d.preview)
          } else {
            setPeek(undefined)
            if (current.current.uid !== d.preview) set({ uid: d.preview })
          }
          break
        }
        return
      }
      d.mode = 'play'
      setPeek(undefined)
    }
    if (d.mode === 'play' && startDragging) {
      if (!d.preview || !allowed(d.preview)) {
        d.mode = 'read'
        return
      }
      const { uid, spend, mode, waive } = current.current
      set(uid === d.preview ? { uid, spend, mode, waive } : { uid: d.preview })
    }
    if (d.mode === 'play') {
      const dest = zone(s, d, e.clientX, e.clientY)
      if (dest !== current.current.over) set({ ...current.current, over: dest })
      moveGhost({ uid: d.preview, x: e.clientX, y: e.clientY, from: d.x, top: d.y })
    }
  }
  function up(e: PE<HTMLButtonElement>) {
    const d = active.current
    if (!d || d.pointer !== e.pointerId) return
    if (blocked() || d.rev !== s.rev || d.node !== e.currentTarget || d.node.dataset.uid !== d.uid) {
      reset()
      return
    }
    // pointerup can contain a newer position than the last pointermove.
    move(e)
    if (active.current !== d) return
    if (d.mode === 'tap' && d.type !== 'mouse' && e.timeStamp - d.at >= 1000) read(d)
    release()
    if (d.mode === 'scrub' || d.mode === 'read') return
    if (d.mode === 'play') {
      take(current.current, current.current.over ?? '')
      return
    }
    const t = point(e, d.uid, s.rev)
    if (current.current.uid === d.uid) {
      if (d.type !== 'touch' && paired(last.current, t)) take(current.current, 'auto')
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
      onPointerLeave: (e: PE<HTMLButtonElement>) => {
        if (e.pointerType === 'mouse') setPeek(undefined)
        if (measuring) setExamHover(undefined)
        lift.clear(e.currentTarget)
        if (e.pointerType !== 'touch' && current.current.over === uid) over('')
      },
      onFocus: (e: { currentTarget: HTMLButtonElement }) => {
        if (e.currentTarget.matches(':focus-visible')) previewCost(e.currentTarget)
        if (e.currentTarget.dataset.actionable === 'true') over(uid)
      },
      onBlur: () => {
        if (measuring) setExamHover(undefined)
        if (current.current.over === uid) over('')
      },
      onPointerUp: up,
      onPointerCancel: reset,
      onLostPointerCapture: (e: PE) => {
        if (active.current?.pointer === e.pointerId) reset()
      },
      onClick: (e: { detail: number; nativeEvent: MouseEvent }) => {
        // Pointer activation was consumed on up. Accept only a keyboard or AT click here.
        if (!e.detail && !active.current && !(e.nativeEvent as PointerEvent).pointerType) select(uid, true)
      },
      onContextMenu: (e: { preventDefault: () => void }) => {
        e.preventDefault()
        if (pointerType.current === 'mouse') detail(uid)
      },
    }
  }
  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      lift.clear()
      setMotion(motionSpeed(prefs))
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [lift, prefs.reduced, prefs.speed])
  useLayoutEffect(() => {
    reset()
    const scrolled = () => {
      setExamHover(undefined)
      lift.clear()
      last.current = undefined
      const d = active.current
      if (d?.mode === 'play') reset()
      else if (d) release()
      const a = current.current
      if (a.over && a.over !== (document.activeElement as HTMLElement)?.dataset?.uid)
        set({ ...a, over: undefined })
    }
    const root = page.current
    root?.addEventListener('scroll', scrolled, true)
    const abort = (e: PointerEvent) => {
      if (!e.isPrimary || (active.current && active.current.pointer !== e.pointerId)) reset()
      else if (e.button !== 0 || !(e.target instanceof Element && e.target.closest('.hand button.card'))) {
        lift.clear()
        last.current = undefined
      }
    }
    const events = ['resize', 'orientationchange', 'blur', 'pointercancel', 'pagehide']
    window.addEventListener('pointerdown', abort, true)
    events.forEach((name) => window.addEventListener(name, reset))
    document.addEventListener('visibilitychange', reset)
    return () => {
      root?.removeEventListener('scroll', scrolled, true)
      window.removeEventListener('pointerdown', abort, true)
      events.forEach((name) => window.removeEventListener(name, reset))
      document.removeEventListener('visibilitychange', reset)
      reset()
    }
  }, [reset, release, set, lift, page, s.rev, busy])
  // The first number key may arrive as soon as a restored lesson is visible.
  // Attach for that render before paint, alongside the focus hand-off.
  useLayoutEffect(() => {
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
      if (active.current && e.key !== 'Escape') {
        if (['Enter', ' '].includes(e.key)) e.preventDefault()
        return
      }
      lift.clear()
      last.current = undefined
      const a = current.current
      if (e.key === 'Escape') {
        if (a.uid) {
          const source = page.current?.querySelector<HTMLElement>('.hand [data-uid="' + a.uid + '"]')
          source?.focus({ preventScroll: true })
        }
        preselect(undefined)
        toggleSwap(undefined)
        stageDiscard(undefined)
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
        ]?.focus({ preventScroll: true })
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  // The dialog closes in the same React commit. Re-enter the normal tap path
  // only after unmount, checking both the revision and the exact physical UID.
  const listChoice = useRef<Pick<Tap, 'uid' | 'rev'> | null>(null)
  useLayoutEffect(() => {
    const pick = listChoice.current
    if (!pick) return
    listChoice.current = null
    if (s.rev === pick.rev && !blocked() && s.hand.includes(pick.uid)) {
      if (current.current.uid !== pick.uid) select(pick.uid)
    }
  })
  const opts = aim.uid ? choices(s, aim.uid) : []
  const branches = branchChoices(s, aim)
  return {
    picking,
    peekUid: peek ?? problem?.uid ?? (aim.uid || undefined),
    fromList: (uid: string) => {
      listChoice.current = { uid, rev: s.rev }
    },
    discard,
    swap,
    chosen,
    chooseEnemy: (id: string) => {
      if (!busy && !picking) {
        preselect(id === chosen ? undefined : { id, rev: s.rev })
      }
    },
    openSwap: () => {
      reset()
      toggleSwap(swap ? undefined : s.rev)
    },
    aim,
    examHover,
    previewAim: previewAim(s, aim, chosen),
    motion,
    reset,
    ghost,
    problem,
    bind,
    over,
    choose,
    branch,
    branches: branches.length > 1 ? branches : [],
    hold:
      aim.uid && canHold(s, aim.uid)
        ? () => {
            reset()
            submit({ kind: 'HOLD', rev: s.rev, uid: aim.uid })
          }
        : undefined,
    pay:
      !s.lesson09 &&
      aim.uid &&
      s.cards[aim.uid].id === 'SC05' &&
      !s.advanced?.valve &&
      s.student.hp > 2 &&
      !aim.mode
        ? mode
        : undefined,
    opts: opts.length > 1 && aim.spend === undefined ? opts : [],
    target: (where: string, key: boolean) => take(current.current, where, key),
  }
}
export type Controls = ReturnType<typeof useAim>
