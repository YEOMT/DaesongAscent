import { beat09 } from './lesson09'
import type { Card } from '../content'
import { courseSubject } from '../content/subjects'
import type { CombatState, Manuscript, Rest05 } from './types'

export const thirdBeat = (s: CombatState) =>
  s.lesson09 ? beat09(s.lesson09) === 3 : (s.played.length + (s.dawn?.music ? 2 : 0)) % 3 === 2
// Resolve from cards actually played on this turn. Fusion IDs themselves
// are not evidence of a prior play by either subject.
export function studied093(s: CombatState, subject: 'KO' | 'PE') {
  return s.played.some((uid) => !s.lesson09!.copies[uid] && courseSubject(s.cards[uid]?.id) === subject)
}
export function previousCourse(s: CombatState) {
  const uid = s.played.at(-1)
  return uid ? courseSubject(s.cards[uid].id) : undefined
}
export function otherCourse(s: CombatState) {
  const previous = previousCourse(s)
  return !!previous && previous !== 'MU'
}
export function retainable(s: CombatState, other: string) {
  return !s.cards[other].held && s.cards[other].id !== 'CRAMP'
}
export function target05(s: CombatState, uid: string, card: Card): Card {
  const draft = s.advanced?.manuscript
  switch (card.id) {
    case 'KO19':
      if (!draft && card.kind === 'BY_MODE') return { ...card, target: 'self', kind: 'BLOCK' }
      break
    case 'KO_EN':
      if (!draft) return { ...card, target: 'self', kind: 'BLOCK' }
      break
    case 'MU14':
      if (otherCourse(s)) return { ...card, target: 'one' }
      break
    case 'MU20':
      if (thirdBeat(s) && s.hand.some((other) => other !== uid && retainable(s, other)))
        return { ...card, target: 'card' }
  }
  return card
}

export type Action05 = {
  hits?: number[]
  all?: number[]
  block?: number
  draw?: number
  opening?: number
  nextDraw?: number
  bonus?: number
  heat?: number
  parts?: number
  rest?: Rest05
  nextEnergy?: number
  keep?: boolean
  counter?: number
  musicBox?: number
  // A normal line never overwrites a protected manuscript. Explicit revision
  // (editing, saving or erasing) is separate from writing a new line.
  write?: Manuscript
  edit?: Manuscript
  erase?: Manuscript
  active?: boolean
}

const attack = (value: number): Manuscript => ({ kind: 'ATTACK', value })
const guard = (value: number): Manuscript => ({ kind: 'BLOCK', value })
const save = (m: Manuscript): Manuscript => ({ ...m, saved: 'pending' })

// 04's conditional, paid, area, multi-hit and automatic operations cannot
// accidentally become eligible by changing the order of events or public text.
// The exact line of a dual-mode card is chosen after the mode is committed.
const fixedAttack = new Set([
  'BA01',
  'BA03',
  'EN01',
  'EN05',
  'EN17',
  'SC10',
  'SC11',
  'SC19',
  'SC20',
  'TE04',
  'TE14',
  'PE01',
  'PE05',
  'PE06',
  'PE17',
])
const fixedBlock = new Set([
  'BA02',
  'EN04',
  'EN08',
  'EN09',
  'EN10',
  'EN13',
  'EN14',
  'EN15',
  'EN16',
  'SC07',
  'SC16',
  'SC17',
  'TE01',
  'TE07',
  'TE09',
  'TE11',
  'TE13',
  'TE17',
  'PE10',
  'PE11',
  'PE13',
])
export function fixedLine(card: Card, processed: number): Manuscript | undefined {
  if (card.id === 'EN06') return card.kind === 'ATTACK' ? attack(card.ops[1][2]) : guard(card.ops[0][1])
  if (card.id === 'SC05' && card.ops[0][0] === 'hit') return attack(card.ops[0][1])
  if (fixedAttack.has(card.id)) return attack(card.ops[0][1] + processed)
  if (fixedBlock.has(card.id)) {
    const value = card.ops.find((op) => op[0] === 'block')?.[1]
    if (value) return guard(value + processed)
  }
}

// Called exactly once before costs, holding, draw or enemy reactions. The same
// object supplies the numbers on a card and the ordered combat operations.
export function action05(s: CombatState, card: Card): Action05 {
  const p = s.student,
    draft = s.advanced?.manuscript
  const [, a, b, c] = card.ops[0]
  const n = draft?.value ?? 0
  const stored = draft?.saved === 'stored'
  const written = draft?.kind === 'ATTACK'
  const defended = draft?.kind === 'BLOCK'
  const first = s.played.length === 0,
    second = s.played.length === 1,
    third = thirdBeat(s)
  const duet = otherCourse(s),
    previousGuard = s.advanced?.lastKind === 'BLOCK'
  switch (card.id) {
    case 'KO01':
      return { hits: [a + Math.min(b, Math.floor(n / 2))], erase: draft }
    case 'KO02':
      return { block: a + (written ? b : 0), erase: written ? draft : undefined }
    case 'KO03':
      return { block: a, edit: save(draft ?? guard(a)) }
    case 'KO04':
      return { hits: [a], write: attack(a) }
    case 'KO05':
      return { hits: [a + (defended ? b : 0)], erase: defended ? draft : undefined }
    case 'KO06':
      return { hits: [a + (stored ? b : 0)], erase: stored ? draft : undefined }
    case 'KO07':
      return { block: a, write: guard(a) }
    case 'KO08':
      return { write: attack(a), draw: 1 }
    case 'KO09':
      return { hits: [a], write: draft ? undefined : attack(a) }
    case 'KO10':
      return { draw: 1, block: a, edit: draft ? save(draft) : undefined }
    case 'KO11':
      return { block: a, edit: draft ? { ...draft, kind: written ? 'BLOCK' : 'ATTACK' } : undefined }
    case 'KO12':
      return { hits: [a], erase: draft, block: Math.min(b, n) }
    case 'KO13':
      return { hits: [a + Math.min(b, n), a, a], erase: draft }
    case 'KO14':
      return { all: [a + (stored ? Math.min(b, n) : 0)], erase: stored ? draft : undefined }
    case 'KO15':
      return { block: a, draw: stored ? 1 : 0, active: stored }
    case 'KO16':
      return { hits: [a], opening: written ? 1 : 0, erase: written ? draft : undefined }
    case 'KO17':
      return { draw: a, erase: draft }
    case 'KO18':
      return { edit: save({ kind: draft?.kind ?? 'ATTACK', value: Math.min(b, a + n) }) }
    case 'KO19':
      return card.kind === 'ATTACK'
        ? { hits: [Math.min(n, a)], erase: draft }
        : { block: draft ? Math.min(n, a) : b, erase: draft }
    case 'KO20':
      return { hits: [a + Math.min(n, b)], erase: draft, write: draft ? guard(Math.min(n, b)) : undefined }
    case 'MU01':
      return { hits: [a], all: third ? [b] : undefined, active: third }
    case 'MU02':
      return { block: a, rest: second ? { energy: 1 } : undefined, write: guard(a) }
    case 'MU03':
      return { hits: [a + (previousGuard ? b : 0) + (duet ? c : 0)], active: previousGuard || duet }
    case 'MU04':
      return { hits: [a], draw: first ? 1 : 0, write: attack(a), active: first }
    case 'MU05':
      return { hits: [a], rest: first ? { draw: 1 } : undefined, write: attack(a) }
    case 'MU06':
      return { block: a, bonus: b, write: guard(a) }
    case 'MU07':
      return { all: [a + (third ? b : 0)], active: third }
    case 'MU08':
      return { block: a + (third ? b : 0), active: third }
    case 'MU09':
      return { block: a, rest: second ? { block: b } : undefined, write: guard(a) }
    case 'MU10':
      return { hits: [a + (third ? b : 0)], active: third }
    case 'MU11':
      return { hits: third ? [a, a, a] : [a, a], active: third }
    case 'MU12':
      return { draw: 1, block: duet ? a : 0, active: duet }
    case 'MU13':
      return { block: a, rest: second ? { dodge: true } : undefined, write: guard(a) }
    case 'MU14':
      return { all: [a], hits: duet ? [b] : undefined, active: duet }
    case 'MU15':
      return { hits: [a], write: attack(a) }
    case 'MU16':
      return { block: a, bonus: first ? b : 0, active: first, write: guard(a) }
    case 'MU17':
      return { draw: 1, rest: second ? { block: a } : undefined }
    case 'MU18':
      return { hits: [a], opening: third ? 1 : 0, active: third, write: attack(a) }
    case 'MU19':
      return { block: a, nextDraw: duet ? 1 : 0, active: duet, write: guard(a) }
    case 'MU20':
      return {
        block: a,
        keep: card.target === 'card',
        nextEnergy: third ? 1 : 0,
        active: third,
        write: guard(a),
      }
    case 'KO_EN':
      return { block: a, hits: draft ? [Math.min(n, b)] : undefined, erase: draft }
    case 'KO_SC':
      return { hits: [a], heat: p.heat ? 1 : 0, write: p.heat ? attack(b) : undefined }
    case 'KO_TE':
      return { block: a, parts: p.parts ? 1 : 0, write: p.parts ? guard(b) : undefined }
    case 'KO_PE':
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
        return { hits: [studied093(s, 'KO') ? 16 : 8] }
      return { hits: [a + (draft ? b * p.momentum : 0)], erase: draft }
    case 'EN_MU':
      return { block: a, counter: b }
    case 'SC_MU':
      return { all: p.heat ? [a, a] : [a], heat: p.heat ? 1 : 0 }
    case 'TE_MU':
      return { hits: [a, a], parts: p.parts ? 1 : 0, musicBox: p.parts ? a : 0 }
    case 'PE_MU':
      return { hits: [a, a, a], block: third ? b : 0, active: third }
    case 'KO_MU':
      return { hits: [draft && third ? b : a], block: draft ? (third ? b : a) : 0, erase: draft }
    default:
      throw new RangeError('미등록 0.5 카드 ' + card.id)
  }
}
