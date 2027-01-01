import { description094 } from '../content/cards094'
import { description093 } from '../content/cards093'
import { description092 } from '../content/cards092'
import { basic09, description09, row09 } from '../content/cards09'
import { validate, battleCard, playOptions } from './command'
import { projectPlay } from './engine'
import type { FaceEffect } from './face'
import { basicInk094, basicAdd094, beat09, physical09, price09 } from './lesson09'
import type { CombatState } from './types'

export const lessonCard09 = (s: CombatState, id: string) => !!s.lesson09 && (!!row09[id] || basic09(id))

// Condition highlights do not decide whether a card is legal. The engine
// checks each eligible target (including a zero-spend counter punch).
function accent09(s: CombatState, id: string, uid: string, base: number) {
  const l = s.lesson09!
  const [a, b] = l.expression.slice(-2)
  const last = l.expression.at(-1)
  if (l.v094) {
    if (id === 'EN12') return l.lastBlock > 0
    if (id === 'PE04' || id === 'PE05') {
      const prev = s.played.at(-1)
      return !!prev && physical09(s, prev) && s.cards[prev].id === (id === 'PE04' ? 'PE05' : 'PE03')
    }
    if (id === 'MA01') return last === 1
    if (id === 'KO07') return s.hand.length <= 3
    if (id === 'SC14') return s.student.heat >= 1
    if (id === 'HO16') return price09(s, uid).paid === s.student.energy
    if (basic09(id)) {
      if (!physical09(s, uid)) return !!l.turn['bonus094/' + uid]
      return (
        basicInk094(s, uid) ||
        !!basicAdd094(s, uid) ||
        !!price09(s, uid).discount ||
        !!l.turn.ET14 ||
        !!l.turn['bonus094/' + uid]
      )
    }
  }
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id.startsWith('PE')) {
    if (id === 'PE20') return 2 * s.student.hp <= s.student.maxHp
    if (id === 'PE10') return s.enemies.some((e) => e.hp > 0 && !e.block)
    if (id === 'PE14') return !!l.bank.strength093
    if (id === 'PE17') return s.discard.some((u) => l.turn['attack093/' + u])
    return false
  }
  if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
    if (id === 'KO19') return !!l.turn.extra
    if (id === 'EN12') return l.lastBlock >= 2
    if (id === 'MA06') return s.festival!.saved > 0 || !!price09(s, uid).discount
    if (id === 'MA15') return l.expression.length >= 2
  }
  switch (id) {
    case 'KO04':
    case 'KO18':
      return !!l.turn.extra
    case 'KO05':
      return !!l.lastBlock
    case 'KO17':
    case 'KO19':
      return s.hand.length <= 2
    case 'MA01':
      return a === 0 && b === 1
    case 'MA02':
    case 'MA08':
    case 'MA13':
    case 'MA17':
      return last === 1
    case 'MA05':
    case 'MA18':
      return b !== undefined && a === b
    case 'MA11':
      return b !== undefined && a % 2 === 1 && b % 2 === 0 && (base + (l.shifted[uid] || 0)) % 2 === 1
    case 'MA14':
      return !!l.records.at(-1)?.id.startsWith('MA')
    case 'MA16':
      return a + b === 3 && a !== b
    case 'SC09':
      return (l.science092?.last ?? 0) >= 3
    case 'SC06':
      return !!l.science092?.last
    case 'SC08':
      return !s.student.heat
    case 'SC12':
      return s.enemies.filter((enemy) => enemy.hp > 0).length === 1
    case 'PE01':
      return s.played.length === 1
    case 'PE06':
      return !!s.student.lastLoss
    case 'PE12':
      return !s.played.length
    case 'SO15':
      return !l.science092 && !s.played.length
    case 'HO02':
      return s.student.hp * 2 <= s.student.maxHp
    case 'EN02':
      return s.student.amplifiable > 0
    case 'AR04':
    case 'AR10':
    case 'AR17':
      return !!l.paint
    default:
      return id.startsWith('MU') ? beat09(l) === 3 : undefined
  }
}

export function courseFace09(s: CombatState, uid: string, spend?: number, target?: string, waive?: boolean) {
  const print = battleCard(s, uid)
  const { id } = print
  const { paid, base } = price09(s, uid)
  const card = { ...print, cost: paid }
  const options = playOptions(s, uid).filter(
    (c) =>
      (target === undefined || !c.target || c.target === target) &&
      (waive === undefined || c.waive === waive) &&
      (spend === undefined || c.spend === spend),
  )
  const playable = options.filter((c) => !validate(s, c))
  const locked = playable.length || !options.length ? undefined : validate(s, options[0])
  const l = s.lesson09!
  const context =
    id.startsWith('MA') && l.expression.length
      ? '식 · ' + l.expression.slice(-3).join(', ')
      : id.startsWith('MU')
        ? '현재 ' + beat09(l) + '박'
        : ''
  const effects: FaceEffect[] = []
  const condition09 = accent09(s, id, uid, base)
  // Only reveal the accepted command's immediate amounts. Never predict
  // which card will be drawn, discard decisions or the next enemy turn.
  const command = playable.length === 1 ? playable[0] : undefined
  if (
    command &&
    (card.kind === 'ATTACK' || card.kind === 'BLOCK') &&
    (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4' || id !== 'PE08')
  ) {
    const projection = projectPlay(s, command)
    if (projection.ok) {
      const block = Math.max(0, (projection.student?.block ?? s.student.block) - s.student.block)
      if (block) effects.push({ icon: 'guard', value: String(block), block074: block })
      const focus = command.target ?? s.enemies.find((e) => e.hp)?.instanceId
      const hits = projection.hits
        .filter(
          (h) =>
            h.target === focus &&
            (h.direct || (l.v094 && basic09(id) && h.cause === 'machine' && !h.relicId)),
        )
        .map((h) => h.raw)
      if (hits.length)
        effects.push({
          icon: card.target === 'all' ? 'eruption' : 'blade',
          value: hits.join('+'),
          hits074: hits,
        })
    }
  }
  return {
    card,
    effects,
    formula: card.text,
    upgradeText: (l.v094 && row09[id]
      ? description094
      : s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
        ? description093
        : l.science092
          ? description092
          : description09)(id, 1),
    locked,
    summary: card.text,
    context,
    active: !!condition09,
    condition09,
  }
}
