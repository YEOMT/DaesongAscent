import { row093 } from '../content/cards093'
import { row09 } from '../content/cards09'
import { battleCard } from '../core/command'
import { beat09, price09 } from '../core/lesson09'
import type { CombatEvent, CombatState } from '../core'
import type { Cut } from './timeline'
import { beat073 } from './contact073'
import { box, clamp, e, g, gold, ink, l, p, paper } from './v076/ink'

type Hit = Cut['hits'][number]
type Cue = { id: string; grade: string; hit?: Hit; at: number; duration: number }

// Optional bonuses require more than a successful PLAY. Check their actual
// receiver, resource or recorded outcome, without projecting another command.
function activated(s: CombatState, cut: Cut) {
  const { id, hits, entries, action } = cut
  const first = hits[0]
  const l = s.lesson09!
  const p = s.student
  const x = l.expression.at(-2),
    y = l.expression.at(-1)
  const third = beat09(l) === 3
  const comeback = p.hp * 2 <= p.maxHp || (p.lastLoss ?? 0) >= 8
  switch (id) {
    case 'KO09':
      return entries.some(
        (e) => e.type === 'DRAW' && s.cards[e.uid] && battleCard(s, e.uid).kind === 'ATTACK',
      )
    case 'KO16':
      return entries.some((e) => e.type === 'DRAW')
    case 'MA08':
    case 'MA13':
    case 'MA17':
      return y === 1
    case 'MA11':
      return (
        x !== undefined &&
        x % 2 === 1 &&
        (y ?? 1) % 2 === 0 &&
        action.uid !== undefined &&
        (price09(s, action.uid).base + (l.shifted[action.uid] ?? 0)) % 2 === 1
      )
    case 'MA16':
      return x !== undefined && x + (y ?? 0) === 3 && x !== y
    case 'MA19':
      return !!y
    case 'EN02':
    case 'EN07':
    case 'ET12':
      return !!cut.block?.amount
    case 'EN04':
    case 'EN08':
    case 'EN10':
    case 'EN16':
    case 'EN19':
    case 'EN20':
      return false
    case 'SC08':
      return !p.heat
    case 'SC19':
      return !!s.enemies.find((e) => e.instanceId === first?.target)?.block
    case 'HI16':
      return l.bank.natural === s.turn - 1
    case 'PE03':
      return comeback
    case 'PE04':
    case 'PE15':
    case 'PE18':
      return hits.some((h) => h.hpAfter === 0)
    case 'PE12':
      return !l.records.length
    case 'PE17':
      return comeback && !!p.momentum
    case 'PE19':
      return s.enemies.some((e) => e.instanceId === first?.target && e.hp * 4 <= e.maxHp)
    case 'MU16':
    case 'MU17':
    case 'MU18':
      return third
    case 'HO16':
      return entries.some(
        (e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'hp' && Number(e.after) > Number(e.before),
      )
    case 'HO19':
      return entries.some(
        (e) => e.type === 'ADVANCED' && e.effect === 'LUNCH' && (e.amount ?? 0) - (s.dawn?.lunch ?? 0) >= 2,
      )
    case 'ET08':
    case 'ET09':
    case 'ET11':
    case 'ET19':
    case 'ET20':
      return false
    case 'ET16':
      return l.bank.broken === s.turn - 1
    case 'SO08':
      return entries.filter((e) => e.type === 'DRAW').length > 1
    default:
      return true
  }
}

const lifetime: Record<string, number> = { 일반: 84, 고급: 118, 희귀: 142, 전설: 138 }
export function gradeCues09(cuts: Cut[], before: CombatState, events: readonly CombatEvent[]) {
  const result = new Map<Cut, Cue[]>()
  const lesson = before.lesson09
  if (!lesson) return result
  const used = new Set<string>()
  function cue(cut: Cut, id: string, hit?: Hit) {
    const grade = row09[id]?.rarity
    if (!grade || used.has(id) || (grade === '일반' && (!hit || hit.dodged || hit.raw <= hit.disrupted)))
      return
    const at = cut.start + cut.impact + (hit ? (beat073(cut, hit) - cut.firstHit) * cut.spacing : 0)
    const duration = Math.min(lifetime[grade], cut.end - at)
    if (!(duration > 0)) return
    used.add(id)
    result.set(cut, [...(result.get(cut) ?? []), { id, grade, hit, at, duration }])
  }
  for (const cut of cuts) {
    const { action, hits, id } = cut
    if ((before.ruleset === 'run-0.9.3' || before.ruleset === 'run-0.9.4') && row093[id]) continue
    if (action.type === 'CARD_PLAYED' && row09[id] && activated(before, cut)) {
      const hit = row09[id].rarity === '전설' ? hits.at(-1) : hits[0]
      cue(cut, id, hit)
    }
    if (action.type === 'TRIGGERED' && action.cause === 'counter' && hits.length) {
      if (action.cardId) cue(cut, action.cardId, hits[0])
      if (lesson.turn.EN19) cue(cut, 'EN19', hits[0])
    }
    if (action.type === 'ENEMY_ACTED') {
      const dodge = hits.find((h) => h.dodged)
      if (dodge && lesson.turn.EN08) cue(cut, 'EN08', dodge)
      if (lesson.turn.EN04 && (dodge || cut.block?.amount)) cue(cut, 'EN04', dodge)
    }
  }
  const promise = before.dawn?.promise?.id
  if (
    promise &&
    cuts.length &&
    events.some((e) => e.type === 'ADVANCED' && e.effect === 'PROMISE' && e.amount === 2)
  )
    cue(cuts[0], promise)
  return result
}

// The same seekable stage clock paints one short mark per activation.
// No separate timer, camera motion, RNG, sound or haptic call.
const violet = '#9D8ACF',
  blue = '#5289BA'
const bracket =
  p('M7-18Q-9-15-9 0Q-9 15 7 18', 'none', ink, 6) + p('M7-18Q-9-15-9 0Q-9 15 7 18', 'none', blue, 3)
const reel = e(0, 0, 11, 11, gold) + e(0, 0, 4, 4, paper, ink, 2) + l(-8, 0, -5, 0) + l(5, 0, 8, 0)
export function drawGrade09(cue: Cue, ms: number, reduced: boolean, cheap: boolean) {
  const age = ms - cue.at
  if (reduced || age < 0 || age >= cue.duration) return ''
  const t = age / cue.duration,
    alpha = clamp((1 - t) * 3),
    snap = 1 - (1 - clamp(2 * t)) ** 3
  switch (cue.grade) {
    case '일반':
      return g(0, 0, e(0, 0, 5, 4, ink, paper, 1.4) + e(7, -6, 1.8, 1.6, ink, 'none'), 0, 1, 1, alpha)
    case '고급': {
      const spread = 30 - 20 * snap
      return g(0, 0, g(-spread, 0, bracket) + g(spread, 0, bracket, 180), 0, 1, 1, alpha)
    }
    case '희귀': {
      const n = cheap ? 6 : 12
      const chalk = Array.from({ length: n }, (_, i) =>
        g(
          0,
          0,
          box(
            -1.8,
            9 + (24 + (i % 4) * 6) * (1 - (1 - t) ** 2),
            i % 2 ? 3 : 5,
            i % 3 ? 6 : 4,
            i % 3 ? paper : violet,
            1,
            violet,
            1.3,
          ),
          (360 * i) / n + 8 * t,
        ),
      ).join('')
      return g(0, 8 * t * t, chalk, 0, 1, 1, alpha)
    }
    case '전설': {
      const theta = 120 * snap,
        dx = 21 - 9 * snap
      return g(
        0,
        -27,
        g(-dx, 0, reel, theta) + g(dx, 0, reel, -theta) + g(0, -16, p('M-5-3H5L0 5Z', gold, ink, 2), 0, snap),
        0,
        1,
        1,
        alpha,
      )
    }
    default:
      return ''
  }
}
