import { fact09 } from './exam09'
import { trigger091, has091 } from './gifts091'
import type { CombatEvent, CombatState } from './types'

export function heatLoss092(s: CombatState) {
  const ledger = s.lesson09?.science092
  return ledger
    ? Math.min(
        s.student.hp,
        Math.max(0, s.student.heat - (ledger.insulation ? (s.lesson09?.v094 ? 3 : 2) : 0)),
      )
    : 0
}

// This is health lost to retained heat, never a payment or an enemy hit.
// The turn marker travels with the snapshot, including on forced endings.
export function cool092(s: CombatState, events: CombatEvent[]) {
  const ledger = s.lesson09?.science092
  if (!ledger || ledger.settled === s.turn || s.phase !== 'ENEMY') return
  ledger.settled = s.turn
  const p = s.student,
    before = p.hp,
    heat = p.heat
  const loss = heatLoss092(s)
  if (heat && ledger.insulation) ledger.insulation--
  ledger.last = loss
  if (loss) {
    p.hp -= loss
    events.push({
      type: 'RESOURCE_CHANGED',
      resource: 'hp',
      source: 'overheat',
      target: 'student',
      before,
      after: p.hp,
    })
    if (!p.hp) {
      s.phase = 'LOST'
      return
    }
    ledger.total += loss
    ledger.balance += loss
  }
  if (heat) {
    p.heat--
    events.push({
      type: 'RESOURCE_CHANGED',
      resource: 'heat',
      source: 'cooling',
      target: 'student',
      before: heat,
      after: p.heat,
    })
  }
  if (loss) {
    fact09(s, 'overheated', loss)
    if (has091(s, 'R02') && !s.gifts091!.counts.R02) {
      trigger091(s, 'R02')
      ledger.guard = 5
    }
  }
}
