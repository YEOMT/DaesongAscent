import type { Cut } from '../timeline'
import type { CombatState } from '../../core'
import { impactOf } from '../impactFeedback'
import { clamp, g, num, type Recipe, type Shot } from './ink'
import type { AttackRegistry076 } from './ids076'
import { readShot, signature } from './read'
import { special } from './special'
import { regular } from './regular'
import { hasProp09, recipe09 } from './lesson09'
import { isAttack076 } from './ids076'

export const recipes = { ...regular, ...special } satisfies AttackRegistry076<Recipe>
type Beat = { at: number; hold: number; strikes: Cut['hits'] }
type Dot = { x: number; y: number }
type Draw = (at: Dot, unit: number, attrs: Record<string, string | number>, body: string) => void

// Source data is scoped to this action. A delayed discard or music box uses
// its original card, but launches from the device rather than the student's arm.
export function prepare076(cut: Cut, before: CombatState, groups: Beat[], flight: number) {
  const action = cut.action
  const id =
    before.lesson09 && action.type === 'CARD_PLAYED' && cut.hits.length && hasProp09(action.cardId)
      ? action.cardId
      : signature(cut)
  if (!id) return
  const recipe: Recipe | undefined =
    before.lesson09 && hasProp09(id) ? recipe09[id] : isAttack076(id) ? recipes[id] : undefined
  if (!recipe) return
  const status = id === 'HI15'
  const marks = status
    ? cut.entries
        .filter((e) => e.type === 'ADVANCED' && e.effect === 'POISON' && !!e.amount)
        .map((e) => e.target)
    : []
  const at = cut.start + cut.impact
  const beats = groups.length ? groups : [{ at, hold: 0, strikes: [] }]
  const tracks = beats.flatMap((beat, i) => {
    const targets = beat.strikes.length
      ? beat.strikes.map((h) => h.target)
      : marks.length
        ? marks
        : id === 'KO_EN'
          ? ['student']
          : []
    return targets.map((target, j) => {
      const hit = beat.strikes[j]
      const info = readShot(id, cut, before, target)
      const power = impactOf(hit?.damage ?? 0)?.level
      const missed = !!hit?.dodged
      const stopped = !!hit && !power && !missed
      const last = i === beats.length - 1
      const span = Math.min(last ? (cut.heavy ? 235 : 135) : cut.spacing, cut.end - beat.at)
      const approach = i ? Math.min(flight, beat.at - beats[i - 1].at - beats[i - 1].hold) : cut.impact
      return { beat, hit, target, info, power, missed, stopped, i, last, span, approach, first: !j }
    })
  })
  if (!tracks.length) return
  return (
    ms: number,
    girl: boolean,
    cheap: boolean,
    reduced: boolean,
    unit: number,
    source: Dot,
    pad: Dot,
    origin: (at: number) => Dot | undefined,
    receiver: (id: string, h?: Cut['hits'][number]) => Dot,
    floor: (id: string) => Dot,
    draw: Draw,
  ) => {
    for (const {
      beat,
      hit,
      target,
      info,
      power,
      missed,
      stopped,
      i,
      last,
      span,
      approach,
      first,
    } of tracks) {
      const age = ms - beat.at
      if (age < -approach || age >= span || (reduced && (age < 0 || age >= 85))) continue
      const t = reduced ? 1 : clamp(1 + age / approach)
      const f = reduced ? 1 : clamp(1 + age / Math.min(flight, approach))
      const h = age < 0 ? -1 : reduced ? 0.24 : clamp(age / span)
      const r = last && !reduced ? clamp((age - beat.hold) / Math.max(1, span - beat.hold)) : 0
      const pos = origin(beat.at) ?? source
      const to = receiver(target, hit)
      const foot = floor(target)
      const x1 = (to.x - pos.x) / unit
      const y1 = (to.y - pos.y) / unit
      const empty = !!hit && hit.raw <= hit.disrupted
      const dx = empty ? 24 : x1
      const dy = empty ? 0 : y1 - (missed ? 66 : 0)
      const a = (Math.atan2(dy, dx) * 180) / Math.PI
      const progress = f * (0.62 + 0.38 * f)
      const shot: Shot = {
        ...info,
        x: dx * progress,
        y: dy * progress,
        dx,
        dy,
        a,
        t,
        f,
        h,
        r,
        i,
        count: beats.length,
        first:
          first && (last || ms < beats[i + 1].at - Math.min(flight, beats[i + 1].at - beat.at - beat.hold)),
        last,
        girl,
        cheap: cheap || reduced,
        hit: !!power,
        fatal: !!hit && !hit.hpAfter,
        blocked: stopped,
        miss: missed,
        footX: (foot.x - pos.x) / unit,
        footY: (foot.y - pos.y) / unit,
        sx: (pad.x - pos.x) / unit,
        sy: (pad.y - pos.y) / unit,
      }
      const phase =
        age < 0 ? (!i && t < 0.28 ? 'prepare' : 'travel') : last && r > 0.38 ? 'finish' : 'contact'
      const attrs: Record<string, string | number> = {
        'data-attack076': id,
        'data-phase': phase,
        'data-material': id.slice(0, 2),
        'data-receiver': target,
        'data-beat': i + 1,
        'data-branch': Number(info.ok),
        'data-paid': info.n,
      }
      if (id === 'TE02') attrs['data-spent'] = info.spend
      if (info.auto) attrs['data-origin'] = cut.id
      if (age >= 0 && power) {
        attrs['data-contact'] = target
        if (!reduced) {
          attrs['data-card-impact'] = id
          attrs['data-power'] = power
        }
        if (cut.stroke) attrs['data-vfx'] = cut.stroke
      } else if (age < 0 && !status) {
        attrs['data-card-trail'] = id
        if (f > 0) attrs['data-flight'] = id
      }
      if (id === 'BA01') attrs['data-preset'] = 'ink'
      let body = recipe(shot)
      if (!body) continue
      if (reduced) body = g(dx * 0.3, dy * 0.3, body, 0, 0.7, 0.7, 0.86)
      else if (age >= 0 && (stopped || missed)) {
        // At the shield the leading edge stays put as the object folds flat.
        const k = stopped ? clamp(1 - h * 2) : 1
        body = g(dx * (1 - k) + (missed ? h * 48 : 0), missed ? -h * 28 : 0, body, 0, k, 1, 1 - clamp(h * 2))
      }
      if (!body) continue
      attrs.opacity = reduced ? 1 : num(clamp((1 - (last ? r : h)) * 3))
      // Once a hit lands, anchor the group to the receiver. The inverse
      // offset keeps the launch-relative artwork continuous across contact.
      if (age >= 0 && power) draw(to, unit, attrs, g(-x1, -y1, body))
      else draw(pos, unit, attrs, body)
    }
  }
}

// Only the small SVG vocabulary emitted by ink.ts is admitted. Keep groups
// and their unchanged art across frames instead of rebuilding a DOM subtree.
const lastToken = new WeakMap<Element, string>()
export function updateSVG(root: SVGElement, body: string) {
  const stack = [{ node: root, index: 0 }]
  for (const m of body.matchAll(/<(\/)?(g|path|rect|ellipse|circle)\b([^>]*)>/g)) {
    const parent = stack.at(-1)!
    if (m[1]) {
      while (parent.node.childElementCount > parent.index) parent.node.lastElementChild!.remove()
      stack.pop()
      continue
    }
    const tag = m[2]
    let el = parent.node.children[parent.index++] as SVGElement | undefined
    if (el?.localName !== tag) {
      const fresh = document.createElementNS('http://www.w3.org/2000/svg', tag)
      if (el) el.replaceWith(fresh)
      else parent.node.append(fresh)
      el = fresh as SVGElement
    }
    if (lastToken.get(el) !== m[0]) {
      const keys = el.getAttributeNames()
      for (const [, name, value] of m[3].matchAll(/([\w-]+)="([^"]*)"/g)) {
        if (el.getAttribute(name) !== value) el.setAttribute(name, value)
        const n = keys.indexOf(name)
        if (n !== -1) keys.splice(n, 1)
      }
      for (const key of keys) el.removeAttribute(key)
      lastToken.set(el, m[0])
    }
    if (tag === 'g') stack.push({ node: el, index: 0 })
  }
  while (root.childElementCount > stack[0].index) root.lastElementChild!.remove()
}
