import { is07, isFestivalRun, type DualChoice, type PageRun, type RunAction } from '../../run/types'
import type { CombatEvent } from '../../core'
import { drawPlan073, received073 } from './cardFeel073'

// An offer survives changes to selected cards, the pending link and revision.
// A reroll reuses its RNG key but has a new offer id.
export function offerKey073(s: PageRun): string | undefined {
  const prefix = [s.runId, s.visitId, s.floor, s.phase].join('/') + '/'
  switch (s.phase) {
    case 'STARTER':
      return prefix + [s.pendingCourse, ...(s.starterChoices ?? [])].join(',')
    case 'REWARD':
      return s.offer ? prefix + s.offer.id : undefined
    case 'PRIZE':
      if (is07(s) && s.majorOffer) return prefix + s.majorOffer.id
      break
    case 'REWARD_61':
      if (isFestivalRun(s) && s.reward61) return prefix + s.reward61.id
      break
    case 'DUAL_SELECT': {
      const dual: DualChoice | undefined = isFestivalRun(s) ? s.dual : undefined
      if (dual?.subjects.length === 2)
        return (
          prefix +
          dual.subjects.map((k) => [k, ...(dual.offers[k] ?? []).map((c) => c.uid)].join(',')).join('/')
        )
      break
    }
    case 'SCHOOL':
      if (s.room?.step === 'award') return prefix + [s.room.visitId, ...s.room.stock].join(',')
  }
}

// Only a committed command can produce an arrival. Picking a card for a future
// confirmation doesn't qualify. Neither do other additions (such as status cards).
export function arrivals073(before: PageRun, after: PageRun, action: RunAction) {
  const take = (ids: string[], uids?: string[]) =>
    received073(before.deck, uids ? after.deck.filter((c) => uids.includes(c.uid)) : after.deck, ids)
  switch (action.kind) {
    case 'COMMIT_COURSE':
      return take([action.id])
    case 'REWARD':
      return action.card ? take([action.card]) : []
    case 'PRIZE':
      return is07(before) && before.majorOffer ? take([action.id], [before.majorOffer.newUid]) : []
    case 'COMMIT_DUAL': {
      const dual: DualChoice | undefined = isFestivalRun(before) ? before.dual : undefined
      if (!dual) return []
      return dual.subjects.flatMap((k) => {
        const option = dual.offers[k]?.find((c) => c.uid === action.picks[k]?.uid)
        return option ? take([option.id], [option.uid]) : []
      })
    }
    case 'REWARD_61': {
      const offer = isFestivalRun(before) && before.reward61
      if (!offer) return []
      return action.chosenUids.flatMap((uid) => {
        const option = offer.cards.find((c) => c.uid === uid)
        return option ? take([option.id], [uid]) : []
      })
    }
    case 'SCHOOL':
      if (!action.id) return []
      if (action.action === 'BUY' && before.room?.kind === 'shop') return take([action.id])
      // A new gain.card belongs to Story071, including the milk encounter.
      if (
        action.action === 'AWARD' &&
        before.room?.step === 'award' &&
        !(after.room?.gain?.card && after.room.gain.card !== before.room.gain?.card)
      )
        return take([action.id])
  }
  return []
}

// Walk the timeline's actual onFrame states. Group only cards arriving in this
// frame, starting each batch's stagger at zero. Never use deck order.
export function drawFrames073(previous: readonly string[], events: readonly CombatEvent[]) {
  const pending = new Set(drawPlan073(events).map((c) => c.uid))
  return (hand: readonly string[]) => {
    const entered = Array.from(pending).filter((uid) => hand.includes(uid) && !previous.includes(uid))
    previous = hand
    for (const uid of entered) pending.delete(uid)
    return handPlan073(entered)
  }
}

export function handPlan073(hand: readonly string[]) {
  return drawPlan073(hand.map((uid) => ({ type: 'CARD_MOVED', uid, from: 'draw', to: 'hand' })))
}
