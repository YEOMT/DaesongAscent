import { cardFace, isBuildRuleset, type CombatState } from '../core'
import { cardName, cardUI } from './catalog041'
import { liveEffects } from './CardCopy'
import { handView } from './Card041'
import { EffectText } from './Effects'
import { Modal } from './common'

import type { Controls } from './useAim'

function copy(s: CombatState, uid: string, c: Controls) {
  const instance = s.cards[uid]
  const aim = c.previewAim
  if (isBuildRuleset(s.ruleset) && cardUI[instance.id]) {
    const view = handView(s, uid, aim)
    return {
      name: view.print.name,
      value: view.cost,
      effect: view.summary.length ? view.summary : view.detail,
    }
  }
  const aimed = uid === aim.uid
  const { card, effects, summary } = cardFace(
    s,
    uid,
    aimed ? aim.spend : undefined,
    aimed ? aim.confirmed || aim.over : undefined,
    aimed ? aim.mode : undefined,
    aimed ? aim.waive : undefined,
  )
  const live = liveEffects(s, card, effects)
  return {
    name: cardName(card.id, s.ruleset, !!instance.upgrade),
    value: card.cost,
    effect: live.length ? live : [summary || card.text],
  }
}

type HandProps = { s: CombatState; c: Controls }
export function HandList({ s, c, close }: HandProps & { close: () => void }) {
  return (
    <Modal title={'손패 · ' + s.hand.length + '장'} close={close}>
      <div className="hand-list">
        {s.hand.map((uid, n) => {
          const { name, value, effect } = copy(s, uid, c)
          return (
            <button
              type="button"
              key={uid}
              data-testid={'hand-pick-' + n}
              aria-pressed={c.aim.uid === uid || c.discard.includes(uid)}
              onClick={() => {
                close()
                c.fromList(uid)
              }}
            >
              <b aria-label={'정신력 ' + value}>{value}</b>
              <span>
                <strong>{name}</strong>
                <span>
                  <EffectText parts={effect} />
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </Modal>
  )
}

export function ReadCard({ s, c, inspect }: HandProps & { inspect: (uid: string) => void }) {
  const uid = c.peekUid
  if (!uid || !s.hand.includes(uid) || c.ghost) return null
  const { name, effect } = copy(s, uid, c)
  return (
    <button type="button" className="card-readout" data-testid="card-readout" onClick={() => inspect(uid)}>
      <span>
        <strong>{name}</strong> <EffectText parts={effect} />
      </span>
      <svg
        viewBox="0 0 20 20"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6" />
        <path d="m13 13 5 5M5 8h6m-3-3v6" />
      </svg>
    </button>
  )
}
