import { thirdBeat } from './ascent05'
import type { Op } from '../content'
import type { CombatState, Enemy } from './types'
import { comeback } from './power'

export function firstHit(s: CombatState) {
  const unused = (id: string) => s.runConfig?.relics?.includes(id) && !s.advanced?.usedRelics.includes(id)
  return (unused('R22') ? 4 : 0) + (s.advanced?.firstHitBonus ?? 0) + (thirdBeat(s) && unused('R28') ? 4 : 0)
}
export function firstTarget(s: CombatState, target: Enemy | undefined, area: boolean) {
  return !area || s.enemies.find((e) => e.hp) === target ? firstHit(s) : 0
}
export function hasDevice(s: CombatState) {
  return !!(s.advanced?.machine || s.student.chair || s.student.launcher)
}

type Decision = {
  hit?: number
  bonus?: number
  count?: number
  block?: number
  draw?: number
  dodge?: number
  opening?: number
  spend?: 'dodge' | 'block' | 'heat' | 'parts' | 'momentum'
  cost?: number
  active?: boolean
}
// All conditional values are evaluated against the pre-card state. No draw,
// equipment activation, or second hit can re-evaluate an already chosen branch.
export function subjectStep([op, a, b, c]: Op, s: CombatState, target?: Enemy): Decision | undefined {
  const p = s.student,
    prior = s.advanced?.lastKind
  const reverse = comeback(p)
  const hot = p.heat > 0
  const previousAttack = prior === 'ATTACK',
    previousBlock = prior === 'BLOCK'
  switch (op) {
    case 'cashDodge':
      return p.dodge ? { hit: b, spend: 'dodge', cost: 1, active: true } : { hit: a }
    case 'readGuard':
      return { hit: a, bonus: Math.min(p.block, b), active: !!p.block }
    case 'guardBurst': {
      const cost = Math.min(a, p.block)
      return { hit: cost, spend: 'block', cost }
    }
    case 'readHeat':
      return { hit: a, bonus: b * p.heat, active: hot }
    case 'warmBlock':
      return { block: a + b * p.heat, active: hot }
    case 'consumeHeat':
      return { hit: a, bonus: b * p.heat, spend: 'heat', cost: p.heat, active: hot }
    case 'autoCoolBlock':
      return hot ? { spend: 'heat', cost: 1, block: a, active: true } : {}
    case 'autoCoolDraw':
      return hot ? { spend: 'heat', cost: 1, draw: a, active: true } : {}
    case 'autoCoolOpen':
      return hot ? { spend: 'heat', cost: 1, opening: a, active: true } : {}
    case 'ifBurn':
      return { hit: target?.burn ? b : a, active: !!target?.burn }
    case 'afterMod':
      return { hit: s.advanced?.modified ? b : a, active: !!s.advanced?.modified }
    case 'scrapBurst':
      return { hit: a, bonus: b * (s.advanced?.scraps ?? 0), active: !!s.advanced?.scraps }
    case 'autoPartsHit':
      return p.parts >= a ? { hit: c, spend: 'parts', cost: a, active: true } : { hit: b }
    case 'machineHit':
      return { hit: a, count: hasDevice(s) ? b : 1, active: hasDevice(s) }
    case 'skipRope':
      return { hit: a, count: p.momentum >= 2 ? c : b, active: p.momentum >= 2 }
    case 'ifComebackBlock':
      return { block: reverse ? b : a, active: reverse }
    case 'comebackDraw':
      return reverse ? { draw: a, active: true } : {}
    case 'comebackDouble':
      return { hit: a, count: reverse ? 2 : 1, active: reverse }
    case 'afterAttackDraw':
      return previousAttack ? { draw: a, active: true } : {}
    case 'afterAttackDodge':
      return previousAttack ? { dodge: a, active: true } : {}
    case 'afterBlockHit':
      return { hit: previousBlock ? b : a, active: previousBlock }
    case 'afterBlockGuard':
      return previousBlock ? { block: a, active: true } : {}
    case 'hitTwice':
      return { hit: a, count: 2 }
    case 'jump':
      return { hit: a, bonus: b * p.momentum, spend: 'momentum', cost: p.momentum, active: !!p.momentum }
  }
}
