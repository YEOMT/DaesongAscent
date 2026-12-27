import { playOptions, validate } from './command'
import type { CombatEvent, CombatState, Enemy } from './types'

export function preparePaper(s: CombatState, events?: CombatEvent[]) {
  if (
    s.config.encounter !== 'M07' &&
    s.config.encounter !== 'GRADING' &&
    s.config.encounter !== 'FEST_5' &&
    s.config.encounter !== 'DAWN_1'
  )
    return
  s.confiscated ??= []
  const paper = s.enemies.find((e) => e.hp && e.intent === 'redLine')
  if (!paper) return
  // Candidates follow physical hand order. Eligibility includes every target,
  // mode and spend. A paid mode can fail while a free one remains legal.
  const legal = playOptions(s).find((c) => !validate(s, c))
  if (!legal) return
  paper.marked = legal.uid
  events?.push({
    type: 'RED_LINE',
    source: paper.instanceId,
    target: 'student',
    uid: legal.uid,
    cardId: s.cards[legal.uid].id,
    active: true,
  })
}

export function clearLine(s: CombatState, events: CombatEvent[], paper: Enemy) {
  if (!paper.marked) return
  const uid = paper.marked
  delete paper.marked
  events.push({
    type: 'RED_LINE',
    source: paper.instanceId,
    target: 'student',
    uid,
    cardId: s.cards[uid].id,
    active: false,
  })
}

export function setDust(events: CombatEvent[], chalk: Enemy, status: 'pending' | 'cancelled' | 'applied') {
  if (status === 'applied') delete chalk.dust
  else chalk.dust = status
  events.push({ type: 'DUST', source: chalk.instanceId, target: 'student', status })
}

export function cardPlayed(s: CombatState, events: CombatEvent[], uid: string) {
  const paper = s.enemies.find((e) => e.hp && e.intent === 'redLine' && e.marked === uid)
  // Compare the marked UID BEFORE clearing it. This is the only place the
  // third-card penalty can originate, including zero-energy cards.
  if (s.played.length === 3) {
    const chalk = s.enemies.find((e) => e.hp && e.intent === 'powder')
    if (chalk) setDust(events, chalk, paper ? 'cancelled' : 'pending')
  }
  if (paper) clearLine(s, events, paper)
}
