import { useLayoutEffect, useMemo } from 'react'
import type { Prefs } from '../../app/preferences'
import { playSfx } from '../../audio/sound'
import { isPageRun, type PageRun, type RunAction, type RunState } from '../../run/types'
import { arrivals073, offerKey073 } from './plans'
import { createCardFeel073, source073, type Source073 } from './cardFeel073'
import './cardFeel073.css'

export function cardPrefs073(p: Prefs) {
  return { speed: p.speed, reduced: p.reduced, muted: p.masterMuted || !p.sfxEnabled || !p.sfxVolume }
}

const faceSelector = '[data-offer] .sample-art .card041'
function capture(s: PageRun, next: PageRun, action: RunAction): Source073[] {
  const arrivals = arrivals073(s, next, action)
  if (!arrivals.length) return []
  const faces = Array.from(document.querySelectorAll<HTMLElement>('.ascent05 ' + faceSelector))
  return arrivals.flatMap((card) => {
    const face = faces.find((node) => {
      const offer = node.closest<HTMLElement>('[data-offer]')!.dataset
      return offer.offer === card.id && (!offer.offerUid || offer.offerUid === card.uid)
    })
    if (!face) return []
    const source = source073(face)
    if (source) return [source]
    // A narrow screen only shows one of the two course rows. Anchor its
    // counterpart to the visible subject tab, never to an offscreen box.
    if (action.kind === 'COMMIT_DUAL') {
      const subject = face.closest('.dual-row')?.querySelector<HTMLElement>('.dual-summary')?.dataset.course
      const tab = subject && document.querySelector<HTMLElement>('.dual-tabs [data-course="' + subject + '"]')
      if (tab) {
        const mini = source073(face, tab)
        if (mini) return [mini]
      }
    }
    if (action.kind === 'COMMIT_DUAL' || action.kind === 'REWARD_61') {
      const accept = document.querySelector<HTMLElement>('[data-testid=commit-dual],[data-testid=accept-61]')
      const mini = accept && source073(face, accept)
      if (mini) return [mini]
    }
    return []
  })
}

function sessionCards() {
  const fx = createCardFeel073(playSfx)
  const displayed = new Set<string>()
  let dual: string | undefined
  let pending: { key: string; offer?: string; sources: Source073[] } | undefined
  let opening: string | undefined
  let frame = 0
  let epoch = 0
  const stop = () => {
    epoch++
    fx.stop()
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    opening = undefined
    pending = undefined
  }
  const show = (key: string, prefs: Prefs) => {
    const visible = Array.from(
      document.querySelectorAll<HTMLElement>('.ascent05 .picks05 ' + faceSelector),
    ).filter((face) => face.getClientRects().length)
    const group = (face: HTMLElement) =>
      face.closest('.dual-row')?.querySelector<HTMLElement>('.dual-summary')?.dataset.course ?? 'all'
    const faces = visible.filter((face) => !displayed.has(key + '/' + group(face)))
    if (!faces.length) return
    const groups = [...new Set(faces.map(group))]
    for (const id of groups) displayed.add(key + '/' + id)
    fx.offer(key + '/' + groups.join(','), faces, cardPrefs073(prefs))
  }
  return {
    stop,
    // The returned callback is invoked only when persist succeeded AND the
    // transition is published, including the deferred exit from combat.
    prepare(before: PageRun, after: PageRun, action: RunAction) {
      stop()
      const generation = epoch
      const key = after.runId + '/' + after.rev
      const offer = offerKey073(after)
      const changed = offer !== offerKey073(before)
      let sources: Source073[] = []
      try {
        sources = capture(before, after, action)
      } catch {
        // An unavailable face or layout API must never block a legitimate save.
      }
      return () => {
        if (epoch !== generation || document.hidden) return
        if (changed) dual = after.phase === 'DUAL_SELECT' ? offer : undefined
        if (after.phase === 'BATTLE' && before.phase !== 'BATTLE') opening = key
        pending = { key, offer: changed ? offer : undefined, sources }
      }
    },
    opening(s: RunState) {
      if (opening !== s.runId + '/' + s.rev) return
      const key = opening
      opening = undefined
      return key
    },
    tab(s: PageRun, prefs: Prefs) {
      const key = offerKey073(s)
      if (!key || dual !== key) return
      stop()
      frame = requestAnimationFrame(() => show(key, prefs))
    },
    render(s: PageRun, prefs: Prefs) {
      const plan = pending
      if (!plan || plan.key !== s.runId + '/' + s.rev) return
      pending = undefined
      if (plan.offer) show(plan.offer, prefs)
      if (plan.sources.length) {
        // Map navigation restores its scroll position on mount. The next
        // paint has the correct, mounted target in either map or battle.
        frame = requestAnimationFrame(() => {
          const deck = document.querySelector<HTMLElement>('[data-testid=run-deck],[data-testid=piles]')
          if (deck) fx.collect(plan.key, plan.sources, deck, cardPrefs073(prefs))
        })
      }
    },
  }
}

export function useRunCards073(run: RunState | null, session: number, prefs: Prefs) {
  const page = run && isPageRun(run) ? run : undefined
  const cards = useMemo(sessionCards, [page?.runId, session])
  useLayoutEffect(() => {
    if (!page) return
    const controller = new AbortController()
    const signal = controller.signal
    for (const event of ['pagehide', 'blur', 'resize', 'keydown', 'pointerdown']) {
      window.addEventListener(event, cards.stop, { capture: event !== 'blur', passive: true, signal })
    }
    document.addEventListener('visibilitychange', cards.stop, { signal })
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', cards.stop, { signal })
    return () => {
      controller.abort()
      cards.stop()
    }
  }, [cards, prefs])
  useLayoutEffect(() => {
    if (page) cards.render(page, prefs)
  }, [page, cards, prefs])
  return cards
}
