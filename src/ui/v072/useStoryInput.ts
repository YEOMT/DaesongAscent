import { useLayoutEffect, useRef } from 'react'
import { isPageRun, type RunState } from '../../run'

// The run reducer rejects stale revisions. Capture the origin of a gesture as
// well, so releasing a held key or tapping twice cannot act on a new screen.
export function useStoryInput(run: RunState | null, active: boolean) {
  const last = useRef<{ key: string; x: number; y: number; time: number } | undefined>(undefined)
  const down = useRef<string | undefined>(undefined)
  const key = run && active ? run.runId + '/' + run.rev : ''
  const event = !!run && isPageRun(run) && run.phase === 'SCHOOL' && run.room?.kind === 'event'
  useLayoutEffect(() => {
    if (!key) {
      last.current = undefined
      down.current = undefined
      return
    }
    if (!event && !last.current) return
    function pointer(e: PointerEvent) {
      if (e.isPrimary) down.current = key
    }
    function cancel() {
      down.current = undefined
    }
    function guard(e: MouseEvent | KeyboardEvent) {
      if (!(e.target instanceof Element) || !e.target.closest('.ascent05')) return
      const old = last.current
      if (e instanceof KeyboardEvent) {
        if (!e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return
      } else {
        if (!e.detail) return
        const crossed = !!down.current && down.current !== key
        down.current = undefined
        const double =
          old &&
          old.key !== key &&
          e.timeStamp - old.time < 320 &&
          Math.hypot(old.x - e.clientX, old.y - e.clientY) <= 24
        if (!crossed && !double) {
          last.current = event ? { key, x: e.clientX, y: e.clientY, time: e.timeStamp } : undefined
          return
        }
      }
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('pointerdown', pointer, true)
    window.addEventListener('pointercancel', cancel, true)
    window.addEventListener('click', guard, true)
    window.addEventListener('keydown', guard, true)
    return () => {
      window.removeEventListener('pointerdown', pointer, true)
      window.removeEventListener('pointercancel', cancel, true)
      window.removeEventListener('click', guard, true)
      window.removeEventListener('keydown', guard, true)
    }
  }, [key, event])
}
