import { useLayoutEffect, useState } from 'react'
import type { CombatEvent, CombatState } from '../../core'
import { isPageRun, type RunState } from '../../run/types'
import { playSfx } from '../../audio/sound'
import type { Prefs } from '../../app/preferences'
import { createCardFeel073 } from './cardFeel073'
import { drawFrames073, handPlan073 } from './plans'
import { cardPrefs073 } from './runCards'

type Batch = { key: string; cards: ReturnType<typeof handPlan073> }

function battleCards() {
  const fx = createCardFeel073(playSfx)
  let next: Batch | undefined
  let generation = 0
  const stop = () => {
    generation++
    next = undefined
    fx.stop()
  }
  return {
    stop,
    begin(
      run: RunState | undefined,
      before: CombatState,
      events: readonly CombatEvent[],
      display: (s: CombatState) => void,
    ) {
      stop()
      if (!run || !isPageRun(run)) return display
      const key = [run.runId, run.visitId, run.floor, run.rev + 1].join('/')
      const plan = drawFrames073(before.hand, events)
      const current = generation
      let batch = 0
      return (state: CombatState) => {
        if (current === generation) {
          const cards = plan(state.hand)
          // When several frames are skipped, keep only the newest arrival,
          // rather than playing a backlog on the final frame.
          if (cards.length) next = { key: key + '/' + batch++, cards }
        }
        display(state)
      }
    },
    apply(hand: HTMLElement, prefs: Prefs, opening?: Batch) {
      const batch = opening ?? next
      next = undefined
      if (!batch) return
      const nodes = Array.from(hand.querySelectorAll<HTMLElement>('[data-uid] .card041'))
      const entries = batch.cards.flatMap(({ uid, delay }) => {
        const el = nodes.find((face) => face.closest<HTMLElement>('[data-uid]')?.dataset.uid === uid)
        return el ? [{ el, delay }] : []
      })
      fx.draw(batch.key, entries, cardPrefs073(prefs))
    },
  }
}

export type HandDraw073 = (hand: HTMLElement, s: CombatState) => void
export function useDraw073(prefs: Prefs, opening?: () => string | undefined) {
  const [flow] = useState(battleCards)
  useLayoutEffect(() => flow.stop, [flow, prefs])
  const paint: HandDraw073 = (lane, s) => {
    const key = opening?.()
    flow.apply(lane, prefs, key ? { key: key + '/opening', cards: handPlan073(s.hand) } : undefined)
  }
  return { begin: flow.begin, stop: flow.stop, paint }
}
