import { cardFace, choices, comeback, playOptions, validate, type CombatState } from '../../core'
import { unspent } from '../../content/advanced'
import { subjectStep } from '../../core/subject-step'
import type { Action07 } from '../../core/dawn07'
import type { Card074, Direct074 } from './handDelta074'

export type Face074 = ReturnType<typeof cardFace> & {
  result074?: Direct074 & { action: Action07; block: number; detail: string }
}

/** A pending continuation prevents play globally. It does not lock the
 * individual cards. Strip only those two flags in this read-only projection. */
export function ordinary074(s: CombatState) {
  if (s.lesson09?.pending) return { ...s, lesson09: { ...s.lesson09, pending: undefined } }
  if (!s.festival?.pending && !s.advanced?.exchange) return s
  return {
    ...s,
    festival: s.festival?.pending ? { ...s.festival, pending: undefined } : s.festival,
    advanced: s.advanced?.exchange ? { ...s.advanced, exchange: false } : s.advanced,
  }
}

export function decision074(face: Face074): Action07 | undefined {
  return face.result074?.action
}

export function condition074(s: CombatState, face: Face074, target?: string): boolean | undefined {
  if ('condition09' in face) return typeof face.condition09 === 'boolean' ? face.condition09 : undefined
  const { id, ops } = face.card
  const a = decision074(face)
  const living = s.enemies.filter((e) => e.hp)
  const enemy = living.find((e) => e.instanceId === target) ?? (living.length === 1 ? living[0] : undefined)
  if (a) {
    if (id === 'MA_AR') return s.festival!.previous === 1 || s.festival!.roles.at(-1) === 'BLOCK'
    if (id === 'HO03') return !!a.lunch
    if (id === 'AR_EN') return !!a.fullCounter
    if (a.promise) return
    if (id === 'SO17') return !!a.openingOthers && living.length > 1
    if (id === 'HI09') return !!a.poisonOthers
    if (id === 'HI04' && !enemy) return
    if (
      [
        'KO01',
        'KO02',
        'KO05',
        'KO06',
        'KO12',
        'KO13',
        'KO14',
        'KO16',
        'KO20',
        'KO_EN',
        'KO_PE',
        'KO_MU',
      ].includes(id)
    )
      return !!a.erase
    if (['MU02', 'MU05', 'MU09', 'MU13', 'MU17'].includes(id)) return !!a.rest
    return a.active
  }
  const p = s.student
  switch (id) {
    case 'EN05':
      return enemy ? face.effects.some((e) => e.icon === 'guard' && !e.muted) : undefined
    case 'EN02':
      return !!p.amplifiable
    case 'EN03':
    case 'EN18':
      return !!p.block
    case 'SC01':
      return !!p.heat
    case 'SC02':
    case 'SC12':
    case 'PE04':
    case 'PE07':
    case 'PE08':
    case 'PE15':
    case 'PE18':
      return
    case 'SC08':
      return p.heat >= ops[0][3]
    case 'SC20':
      return enemy ? face.effects.some((e) => e.icon === 'burn') : undefined
    case 'PE01':
      return !p.runDrawUsed
    case 'PE03':
    case 'PE06':
      return comeback(p)
    case 'PE05':
      return !p.attacks && p.momentum < 3
  }
  for (const op of ops) {
    const step = subjectStep(op, s, enemy)
    if (step && 'active' in step) return step.active
    if (
      step &&
      [
        'autoCoolBlock',
        'autoCoolDraw',
        'autoCoolOpen',
        'afterAttackDraw',
        'afterAttackDodge',
        'afterBlockGuard',
        'comebackDraw',
      ].includes(op[0])
    )
      return false
  }
}

// No parsing of captions, no simulated play, no inspection of the next draw.
// Each amount is taken before the presentation layer adds Korean labels.
function numbers(s: CombatState, uid: string, face: Face074): Pick<Card074, 'damage' | 'block'> {
  const { card, effects } = face
  if (face.result074) {
    const r = face.result074
    const others = r.others
    const damage: Direct074 | undefined =
      card.kind === 'BY_MODE' ||
      card.id === 'HO20' ||
      (decision074(face)?.individual && s.enemies.filter((e) => e.hp).length > 1)
        ? undefined
        : { hits: r.hits, all: r.all, ...(others ? { others } : {}) }
    return {
      damage,
      block: card.kind === 'BY_MODE' || card.id === 'HO19' || !Number.isFinite(r.block) ? undefined : r.block,
    }
  }
  const optional = choices(s, uid).length > 1
  const uncertain =
    card.kind === 'BY_MODE' || (!s.lesson09 && card.id === 'SC05') || (card.id === 'SC_PE' && unspent(s) > 0)
  const grouped = (area: boolean) =>
    effects.flatMap((e) => (!e.muted && (e.icon === 'eruption') === area ? (e.hits074 ?? []) : []))
  const damage =
    uncertain || (optional && card.kind === 'ATTACK')
      ? undefined
      : { hits: grouped(false), all: grouped(true) }
  const block =
    card.kind === 'BY_MODE' || (optional && card.kind === 'BLOCK')
      ? undefined
      : effects.reduce((n, e) => n + (e.block074 ?? 0), 0)
  return { damage, block }
}
function same(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i])
}
export function project074(input: CombatState, uid: string): Card074 {
  const s = ordinary074(input)
  const face = cardFace(s, uid)
  const { id, cost, target } = face.card
  const playable = playOptions(s, uid).some((c) => !validate(s, c))
  let condition = condition074(s, face)
  let { damage, block } = numbers(s, uid, face)
  const enemies = s.enemies.filter((e) => e.hp)
  if (enemies.length > 1 && (target === 'one' || target === 'all')) {
    for (const enemy of enemies) {
      const candidate = cardFace(s, uid, undefined, enemy.instanceId)
      const local = numbers(s, uid, candidate)
      if (condition !== condition074(s, candidate, enemy.instanceId)) condition = undefined
      if (local.block !== block) block = undefined
      if (
        damage &&
        (!local.damage ||
          !same(damage.hits, local.damage.hits) ||
          !same(damage.all, local.damage.all) ||
          damage.others !== local.damage.others)
      )
        damage = undefined
    }
  }
  return { id, uid, cost, playable, condition, damage, block }
}
