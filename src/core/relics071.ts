import { relicRows071, type Trigger071 } from '../content/catalog071'
import type { CardRole, RelicState071 } from './types'

export type StorySignal071 =
  | { kind: 'turn'; turn: number; source?: string }
  | {
      kind: 'card'
      approved: boolean
      direct: boolean
      paid: number
      cardKind: CardRole
      blockCard: boolean
      source?: string
    }
  | { kind: 'hit'; hpDamage: number; source: string }
type Effect071 = Pick<(typeof relicRows071)[number], 'id' | 'op' | 'value'>

export function emptyRelics071(): RelicState071 {
  return { last: 0, plays: 0, used: [] }
}

// One sequence across the fight, independent of the current turn, hit
// number, or rendering frame. Only the three engine boundaries call this.
export function relicStep071(
  state: RelicState071,
  owned: readonly string[],
  event: StorySignal071 & { seq: number },
) {
  if (!Number.isSafeInteger(event.seq) || event.seq <= 0) throw new RangeError('전투 사건 번호 오류')
  if (event.kind === 'hit' && (!Number.isSafeInteger(event.hpDamage) || event.hpDamage < 0))
    throw new RangeError('피해량 오류')
  const effects: Effect071[] = []
  if (event.seq <= state.last) return { state, effects, hpDamage: null, ignored: true }
  const card =
    event.kind === 'card' &&
    event.approved &&
    event.direct &&
    (event.source === undefined || event.source === 'player')
  const refresh = event.kind === 'turn' && (event.source === undefined || event.source === 'engine')
  const plays = state.plays + Number(card)
  let hpDamage = event.kind === 'hit' ? event.hpDamage : null
  const eligible: Record<Trigger071, boolean> = {
    start: refresh && event.turn === 1,
    turn2: refresh && event.turn === 2,
    thirdPlay: card && plays === 3,
    firstBlock: card && event.blockCard,
    firstSkill: card && event.cardKind === 'SKILL' && Number.isSafeInteger(event.paid) && event.paid > 0,
    firstHpHit: event.kind === 'hit' && event.source === 'enemyAttack' && event.hpDamage > 0,
  }
  const used = state.used.slice()
  for (const row of relicRows071) {
    const { id, op } = row
    if (!eligible[row.trigger] || !owned.includes(id) || used.includes(id)) continue
    let value = row.value
    if (op === 'reduce' && hpDamage !== null) {
      value = Math.min(value, hpDamage)
      hpDamage -= value
    }
    used.push(id)
    effects.push({ id, op, value })
  }
  return { state: { last: event.seq, plays, used }, effects, hpDamage, ignored: false }
}
