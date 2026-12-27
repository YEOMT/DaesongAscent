import { activateRelic, stopRelics } from './relics'
import { comeback, isBuildRuleset, type CombatEvent, type CombatState } from '../core'
import { presets } from './effects'
import { playSfx, stopSfx } from '../audio/sound'
import { painter } from './paint'
import { clamp, rig, type Rig } from './rig'
import { storyboard, type Cue, type Cut } from './timeline'

export interface MotionOptions {
  speed: 0 | 1 | 2
  shake: boolean
  reduced: boolean
}
function materialOf({ action, id }: Cut, source: Rig) {
  if (action.type === 'TRIGGERED') {
    if (action.cause === 'poison' || action.cause === 'resonance') return action.cause
    if (action.cardId?.includes('MU')) return 'MU'
    if (action.relicId === 'R11' || action.cause === 'burn') return 'SC'
    return ['stand', 'chair', 'launcher', 'machine', 'scrap'].includes(action.cause) ? 'TE' : 'EN'
  }
  if (action.type !== 'CARD_PLAYED') return source.kind
  return id === 'BA03' ? 'BA03' : id.slice(0, 2)
}
const shift = (p: DOMPoint, x: number, y: number) => new DOMPoint(p.x + x, p.y + y)

/** Test probes and live animation sample the same clock. Only live playback
 * receives a cue sink. Repainting an old frame cannot replay a sound. */
export function scene(
  stage: HTMLElement,
  before: CombatState,
  events: readonly CombatEvent[],
  onFrame: (s: CombatState) => void,
  play?: (cue: Cue) => void,
  committed?: CombatState,
) {
  const { cuts, duration, frames, cues, transfers, activations, reactions } = storyboard(
    before,
    events,
    committed,
  )
  const actors: Record<string, Rig> = {}
  for (const svg of stage.querySelectorAll<SVGSVGElement>('svg[data-actor]'))
    actors[svg.dataset.actor!] = rig(svg)
  const paint = painter(stage)
  const room = stage.parentElement?.querySelector<SVGSVGElement>('.room')
  const page = stage.closest('.battle')
  function marker(selector: string, fallback: DOMPoint) {
    const r = page?.querySelector(selector)?.getBoundingClientRect()
    return r?.width && r.height ? new DOMPoint(r.x + r.width / 2, r.y + r.height / 2) : fallback
  }
  // The hand is emptied as soon as turn cleanup starts. Capture the
  // original physical card before React unmounts its button.
  const center = (selector: string) => {
    const r = page?.querySelector(selector)?.getBoundingClientRect()
    return r?.width && r.height ? new DOMPoint(r.x + r.width / 2, r.y + r.height / 2) : undefined
  }
  const scrapOrigins = new Map<string, DOMPoint>()
  for (const event of events)
    if (event.type === 'ADVANCED' && event.effect === 'SCRAP' && event.uid) {
      const pos = center(`.hand .card[data-uid="${event.uid}"]`)
      if (pos) scrapOrigins.set(event.uid, pos)
    }
  const cardOrigins = new Map<string, DOMPoint>()
  for (const uid of before.hand) {
    const home = center(`.hand .card[data-uid="${uid}"]`)
    if (home) cardOrigins.set(uid, home)
  }
  const folded = events.filter(
    (event) =>
      event.type === 'CARD_MOVED' &&
      event.from === 'hand' &&
      ['BLANK', 'CRAMP', 'MED', 'BURNT'].includes(before.cards[event.uid].id),
  )
  const comebackAt = comeback(before.student) ? undefined : frames.find(([, s]) => comeback(s.student))?.[0]
  const comebackCut = comebackAt === undefined ? undefined : cuts.find((c) => c.end >= comebackAt)
  const cancelled = new Set(cuts.flatMap((c) => (c.brokenLink ? [c.brokenLink.target] : [])))
  const motions = transfers.map((move) => ({
    ...move,
    from:
      center(move.release ? '[data-confiscated]' : `.hand .card[data-uid="${move.uid}"]`) ??
      actors.student.foot(),
  }))
  const defeated = cuts.flatMap((c) =>
    c.hits.filter((h) => !h.hpAfter).map((h) => ({ id: h.target, end: c.end })),
  )
  let nextRelic = 0
  let lastFrame = -1,
    lastCue = -1,
    cheap = false,
    previous = 0
  let pinned: HTMLElement | null | undefined
  function clear() {
    Object.values(actors).forEach((actor) => actor.reset())
    if (room) room.style.removeProperty('translate')
    if (pinned) {
      pinned.style.removeProperty('outline')
      pinned = undefined
    }
  }
  function drawReactions(ms: number, reduced: boolean) {
    for (const { kind, sheet, target, start } of reactions) {
      if (ms < start) continue
      const pos = sheet
        ? center('[data-sheet06="' + sheet + '"]')
        : kind === 'echo06'
          ? (center('.soundwire') ??
            (actors.e1 && actors.e2 ? midpoint(actors.e1.hurt(), actors.e2.hurt()) : undefined))
          : actors[target]?.hurt()
      if (pos) paint.festival(kind, pos, ms - start, reduced)
    }
  }
  function midpoint(a: DOMPoint, b: DOMPoint) {
    return new DOMPoint((a.x + b.x) * 0.5, (a.y + b.y) * 0.5)
  }
  function render(ms: number, options: MotionOptions) {
    const { reduced } = options
    if (ms > previous && previous && ms - previous > 36 * options.speed) cheap = true
    previous = ms
    while (lastFrame + 1 < frames.length && frames[lastFrame + 1][0] <= ms) onFrame(frames[++lastFrame][1])
    while (nextRelic < activations.length && activations[nextRelic].at <= ms) {
      const entry = activations[nextRelic++]
      if (play && !reduced) activateRelic(stage, entry)
    }
    while (lastCue + 1 < cues.length && cues[lastCue + 1].at <= ms) {
      const cue = cues[++lastCue]
      if (play) play(cue)
    }
    clear()
    const cut = cuts.find((c) => ms >= c.start && ms < c.end)
    if (!cut) {
      paint.start()
      const transfer = motions.find((m) => ms >= m.start && ms < m.end)
      if (transfer) {
        const { start, end, from, uid, release } = transfer
        const target =
          (release ? center('[data-pile="discard"]') : center('[data-confiscated]')) ?? actors.student.hurt()
        paint.transfer(from, target, uid, release, (ms - start) / (end - start), reduced)
      }
      drawReactions(ms, reduced)
      paint.finish()
      return
    }
    for (const actor of defeated) if (ms >= actor.end) actors[actor.id].retire()
    const { action, id, hits, heavy, impact, block, cost, heat, note, opening, beaker, spacing: gap } = cut
    const source = actors[action.source],
      t = ms - cut.start,
      age = t - impact,
      shakeAge = age - cut.shakeAt
    const material = materialOf(cut, source)
    if (options.shake && !reduced && shakeAge >= 0 && shakeAge < 90) {
      const dx = Math.cos(shakeAge * 0.22) * (stage.clientWidth < 600 ? 2 : 4) * (1 - shakeAge / 90)
      for (const actor of Object.values(actors)) actor.shake(dx)
      if (room) room.style.translate = dx + 'px 0'
    }
    const first = hits[0]
    // The receiver is posed before measuring the emission and contact points.
    // For multi-hit moves the later pose replaces rather than compounds the first.
    const elapsedOf = (hit: typeof first) => age - (hit.hit - cut.firstHit) * gap
    const targetOf = (hit: typeof first) => {
      const actor = actors[hit.target]
      return hit.blocked || hit.dodged ? actor.guard() : actor.hurt()
    }
    for (const hit of hits) {
      const actor = actors[hit.target],
        elapsed = elapsedOf(hit),
        fatal = !hit.hpAfter
      if (hit.dodged && elapsed >= -45 && elapsed < 130) actor.dodge(elapsed, reduced)
      if (hit.blocked && elapsed >= -45 && elapsed < 134) actor.brace(elapsed, reduced)
      if (hit.damage && elapsed >= 0 && (elapsed < cut.pause + 142 || fatal))
        actor.hit(elapsed, fatal, reduced, cut.pause)
    }
    const active = hits.findLast((h) => elapsedOf(h) >= -45) ?? first
    if (
      action.type === 'CARD_PLAYED' ||
      (action.type === 'ENEMY_ACTED' && !action.cancelled && id !== 'fall')
    ) {
      const reach = active
        ? source.kind === 'taxi'
          ? actors[active.target].guard()
          : targetOf(active)
        : undefined
      if (reach && id !== 'follow' && source.kind === 'scooter' && !active.blocked && !active.dodged) {
        const palm = actors[active.target].guard()
        reach.x += (palm.x - reach.x) * 0.64
      }
      if (reach && active.dodged) reach.y -= stage.clientHeight * 0.15
      // Hold a single advancing pose through a burst, and restart recovery
      // only after the final contact in the current (possibly interrupted) cut.
      const burst = (hits.length ? hits.at(-1)!.hit - cut.firstHit : 0) * gap
      // Both kicks fit the same 410 ms move. Release the foot only after
      // the second impact at 340 ms, then recover over the last 70 ms.
      const poseTime =
        id === 'milkKick' && burst && age > burst
          ? impact + ((age - burst) * (cut.end - cut.start - impact)) / (cut.end - cut.start - impact - burst)
          : t - Math.min(burst, Math.max(0, age))
      const pulse =
        age > 0 && age < burst
          ? Math.sin(Math.PI * clamp(((age % gap) - cut.pause) / (gap - cut.pause))) ** 2
          : 0
      source.attack(poseTime, impact, cut.end - cut.start - burst, cut.pause, reduced, id, reach, pulse)
    }

    if (id === 'resonance' && first && t < 160) actors[first.target]?.resonate()
    paint.start(cheap)
    if (cut.dust && cut.dust.status !== 'applied') {
      const slot = center('[data-dust-slot]') ?? actors[cut.dust.source]?.note()
      if (slot) paint.dust(slot, cut.dust.status === 'cancelled', t, reduced)
    }
    const origin = source.hurt(),
      hand = source.emit(),
      guard = source.guard(),
      foot = source.foot()
    const ratio = clamp(stage.clientWidth / 800 + 0.2)
    const skin = actors.student.id === 'girl' ? 'girl' : 'boy'
    const styles = presets(cut, skin, !isBuildRuleset(before.ruleset))
    const single = styles.length === 1
    const main = styles.length ? styles.at(-1) : undefined
    const floor = (name: string) => ['land', 'dash', 'kick', 'roll', 'rope'].includes(name)
    if (!reduced) {
      if (cut === cuts[0])
        for (const event of folded) {
          if (event.type !== 'CARD_MOVED') continue
          const pos = cardOrigins.get(event.uid) ?? actors.student.foot()
          const out =
            center(before.cards[event.uid].id === 'BLANK' ? '[data-pile=discard]' : '[data-pile=exhaust]') ??
            actors.student.guard()
          paint.preset('neutral', pos, out, t / impact, 'BA')
        }
      if (action.type === 'CARD_PLAYED') {
        if (!single && styles.length) {
          const rule = styles[0]
          const pos = floor(rule) ? foot : guard
          paint.preset(rule, pos, pos, t / (impact * 0.56), material)
        }
        if (main === 'scrap' && cut.scrap) {
          const from = scrapOrigins.get(cut.scrap) ?? foot
          paint.preset('scrap', from, guard, t / impact, 'TE')
        } else if (main && main !== 'neutral' && !first) {
          const pos = floor(main) ? foot : guard
          const to = cut.processed ? (cardOrigins.get(cut.processed) ?? pos) : pos
          const offset = single ? 0 : impact * 0.45
          paint.preset(main, pos, to, (t - offset) / (impact - offset), material)
        }
        if (t < impact * 0.74 && id.startsWith('EN') && !id.includes('_'))
          paint.prop('notebook', guard, t, false)
        if (t < impact * 0.74 && id.startsWith('SC') && !id.includes('_'))
          paint.prop('beaker', guard, t, false)
      }
      if (action.type === 'ENEMY_ACTED' && !action.cancelled) {
        if (id === 'edit') paint.preset('manuscript', hand, source.note(), t / impact, 'KO')
        if (id === 'rebind') paint.preset('glue', guard, guard, t / impact, material)
        if (id === 'assemble') paint.preset('gear', hand, hand, t / impact, material)
        if (id === 'preheat') paint.preset('steam', hand, hand, t / impact, material)
        if (id === 'jump') paint.preset('dash', foot, foot, t / impact, material)
        if (id === 'bookmark' || id === 'spoiler' || id === 'sweep') {
          const enemy = before.enemies.find((e) => e.instanceId === action.source)
          const uid = enemy?.marked ?? before.hand.at(-1)
          const target = uid ? cardOrigins.get(uid) : undefined
          if (target)
            paint.thread(
              hand,
              target,
              Math.sin((Math.PI * t) / (cut.end - cut.start)),
              id === 'sweep' ? '#805b00' : '#b62032',
            )
        }
      }
      if (cut.mark) {
        const to = center(`.hand .card[data-uid="${cut.mark}"]`)
        if (to) paint.thread(hand, to, clamp((age + 22) / 76), '#b62032')
      }
    }
    if (cut.brokenLink) {
      const speaker = actors[cut.brokenLink.target]
      if (speaker) paint.mark(speaker.guard(), 'split', age, reduced, { 'data-link': 'broken' })
    }
    if (action.type === 'ENEMY_ACTED' && action.cancelled && source.kind === 'lastBell')
      paint.festival('cancel07', origin, t, reduced)
    else if (action.type === 'ENEMY_ACTED' && action.cancelled && !cancelled.has(action.source))
      paint.mark(origin, 'split', t, reduced, { 'data-cancel': id })
    if (action.type === 'ENEMY_ACTED' && action.cancelled && source.kind === 'pe' && !reduced) {
      source.serve(true)
      const ball = source.emit()
      paint.prop('volleyball', shift(ball, 0, (foot.y - ball.y - 16 * ratio) * clamp(t / 154) ** 2), t, false)
    }
    if (action.type === 'ENEMY_ACTED' && id === 'echo' && !action.cancelled && first && !reduced) {
      const linked = before.enemies.find((e) => e.instanceId === action.source)?.linked
      const driver = linked ? actors[linked] : actors.e1
      if (driver && driver !== source && t <= impact)
        paint.thread(driver.hurt(), guard, t / impact, '#397575')
    }
    if (cut === comebackCut && age >= 0) {
      paint.mark(marker('[data-resource="momentum"]', actors.student.foot()), 'hook', age, reduced, {
        'data-comeback': '',
      })
    }
    const device = shift(foot, (id === 'chair' || id === 'nextBlock' ? 140 : 83) * ratio, -19 * ratio)
    if (before.advanced) {
      const student = actors.student
      const pad = shift(student.guard(), 0, -34 * ratio)
      const heart = marker('[data-hp-heart]', student.hurt())
      const target = first ? targetOf(first) : pad
      const progress = t / impact
      if (cost < 0 && age >= 0)
        paint.label(heart, '+' + -cost, '#FF9FD3', age, -14, true, reduced, {
          'data-effect': 'heal',
          'data-tone': 'heal',
        })
      if (id === 'TE_EN') paint.fusion('roof', pad, target, progress, reduced)
      if (id === 'nextBlock' && before.played.some((uid) => before.cards[uid]?.id === 'TE_EN'))
        paint.fusion('restore', pad, pad, progress, reduced)
      if (action.type === 'CARD_PLAYED') {
        if (id === 'SC_PE' && action.mode === 'heal') paint.fusion('heal', target, heart, age / 100, reduced)
        if (id === 'SC_PE' && action.mode === 'boost') paint.fusion('boost', hand, target, progress, reduced)
        if (id === 'EN_SC' && cost > 0) paint.fusion('tube', heart, pad, progress, reduced)
        if (id === 'EN_PE' && action.mode === 'evade') paint.fusion('steps', foot, foot, progress, reduced)
        else if (first && before.advanced.feintBonus)
          paint.fusion('steps', foot, foot, 1 - clamp(progress), reduced)
        if (cut.waived) paint.prop('steam', pad, t, reduced)
        else if (cost > 0 && before.advanced.valve) paint.fusion('valve', pad, pad, progress, reduced)
      }
      if (cut.refund && age >= 0) paint.fusion('tube', pad, heart, age / 100, reduced)
      if (action.type === 'TRIGGERED' && action.cardId === 'TE_PE')
        paint.fusion('spring', device, target, progress, reduced)
    }
    if (cost > 0) {
      const heart = marker('[data-hp-heart]', shift(origin, -24, 45))
      paint.mark(heart, 'cost', t, reduced)
      paint.label(heart, '−' + cost, '#FF99AC', t, -20, true, reduced, {
        'data-source': 'student',
        'data-effect': 'cost',
      })
      if (!reduced && t <= impact) {
        const meter = marker('[data-resource="heat"]', shift(origin, 35, -40))
        paint.thread(heart, meter, clamp(t / impact), '#ff6e2e')
      }
    }
    if (heat && action.type === 'CARD_PLAYED') {
      const meter = marker('[data-resource="heat"]', shift(origin, 35, -40))
      if (heat > 0) paint.mark(meter, 'heat', t, reduced)
      else if (t < impact && !reduced) paint.thread(meter, hand, t / impact, '#41d5d3')
    }
    if (block && block.amount > 0) {
      const where = actors[block.target].guard(),
        progress = t - cut.guardAt
      paint.mark(where, 'shield', progress, reduced, { 'data-effect': 'guard', 'data-target': block.target })
      paint.label(where, '+' + block.amount, '#84BFFF', progress, 8, true, true, {
        'data-effect': 'gained',
        'data-target': block.target,
      })
    }
    if (note)
      paint.label(source.note(), String(note), '#FFB15B', age, 0, true, true, {
        'data-effect': 'note',
        'data-source': action.source,
      })
    if (beaker && age >= 0) paint.prop('steam', actors[beaker].note(), age, reduced)
    if (action.type === 'CARD_PLAYED') {
      if (id === 'EN07') paint.mark(guard, 'hook', age, reduced)
      if (id === 'EN08') paint.mark(actors[action.target].hurt(), 'clock', age, reduced)
      if (id === 'EN04') paint.mark(shift(foot, -34 * ratio, -10), 'dodge', age, reduced)
      if (cut.processed && age >= 0) {
        pinned = page?.querySelector<HTMLElement>(`[data-uid="${cut.processed}"]`)
        if (pinned) pinned.style.outline = '3px solid #ffd242'
      }
      if (['TE06', 'TE08', 'PE07'].includes(id)) paint.prop(id, device, age, reduced)
      if (
        ['SC03', 'SC06', 'TE01', 'TE03', 'TE07'].includes(id) ||
        (id === 'SC08' && !isBuildRuleset(before.ruleset))
      )
        paint.prop(id, shift(hand, 0, -31 * ratio), age, reduced)
      if (id === 'SC07' || (id === 'SC03' && action.spend))
        paint.prop('steam', shift(hand, 0, -40 * ratio), age, reduced)
      if (id === 'PE08') paint.prop(id, device, age, reduced)
      if (['PE04', 'PE07', 'PE08'].includes(id) && age < 55 && before.student.momentum)
        paint.prop('steps', foot, age, reduced, before.student.momentum)
    }
    if (cut.stand?.after && !actors[cut.stand.target]) {
      const svg = stage.querySelector<SVGSVGElement>('[data-kind="stand"]')
      if (svg) actors[cut.stand.target] = rig(svg)
    }
    if (cut.stand && age >= 0) {
      const stand = actors[cut.stand.target]
      if (stand) {
        if (!cut.stand.after && !hits.some((h) => h.target === cut.stand?.target)) stand.retire()
        if (cut.stand.after) stand.deploy(age, reduced)
        if (cut.stand.after && !reduced) paint.thread(source.emit(), stand.emit(), clamp(age / 90), '#f9b831')
      }
    }
    if (!first && cut.stroke && !(action.type === 'ENEMY_ACTED' && action.cancelled)) {
      const pos =
        source.kind === 'principal' && actors.e1
          ? midpoint(actors.e1.hurt(), hand)
          : action.type === 'ENEMY_ACTED'
            ? hand
            : guard
      paint.festival(cut.stroke, pos, age, reduced)
    }
    if (!first && id === 'return') paint.mark(source.note(), 'hook', age, reduced)
    if (id === 'chair' || id === 'launcher' || id === 'nextBlock') paint.prop(id, device, age, reduced)
    for (const hit of hits) {
      const actor = actors[hit.target]
      const target = targetOf(hit)
      const elapsed = elapsedOf(hit)
      if (action.type === 'TRIGGERED') {
        const cause = action.cause
        if (cause === 'poison' || cause === 'resonance') {
          // These contacts originate inside the receiving actor.
          if (!reduced && cause === 'resonance' && elapsed < 0)
            paint.rings(target, 1 + elapsed / impact, true)
        } else if (main === 'reel') {
          if (!reduced) paint.preset('reel', source.guard(), target, 1 + elapsed / impact, material)
        } else if (cause === 'burn') {
          paint.scorch(actor.foot(), hit.target, elapsed, reduced)
        } else if (cause === 'machine' || cause === 'scrap' || cause === 'relic') {
          const home =
            cause === 'relic'
              ? center(`[data-relic="${action.relicId}"]`)
              : cause === 'machine'
                ? center('[data-resource="machine"]')
                : scrapOrigins.get(action.uid ?? '')
          paint.automatic(cause, home ?? device, target, t / impact, reduced, action.relicId ?? action.cardId)
        } else if (cause === 'launcher' || cause === 'stand') {
          const pos = cause === 'stand' ? actors.e2.emit() : device
          if (!reduced) paint.preset('launch', pos, target, (elapsed + impact) / impact, material)
          if (elapsed < 0) paint.mark(pos, 'hook', 50, reduced, { 'data-origin': cause, 'data-cause': cause })
        } else if (cause !== 'chair') {
          const dodge = action.cardId === 'EN20'
          const pos = cause === 'return' ? actor.note() : dodge ? source.foot() : source.guard()
          if (cause !== 'return') paint.mark(pos, dodge ? 'dodge' : 'shield', t, reduced)
          if (main === 'land' && !reduced) paint.preset('land', foot, foot, t / impact, 'PE')
          paint.rebound(pos, target, elapsed, hit.raw, cause, reduced)
        }
      } else if (!reduced && hit.raw > hit.disrupted) {
        const dest = hit.dodged ? shift(target, 0, -stage.clientHeight * 0.15) : target
        const launch = id === 'EN03' || id === 'EN06' ? guard : source.emit(hit.hit === 2 || id === 'follow')
        const move =
          id === 'land' && before.enemies.find((e) => e.instanceId === action.source)?.landing === 6
            ? 'landWeak'
            : id
        if (action.type === 'CARD_PLAYED' && main) {
          const floorMove = floor(main)
          const from = floorMove ? foot : main === 'release' || !id.startsWith('BA') ? guard : launch
          const to = floorMove ? actor.foot() : dest
          const window = single ? impact * (id.startsWith('BA') ? 0.48 : 0.75) : impact * 0.55
          paint.preset(main, from, to, 1 + elapsed / window, material, skin === 'girl')
        } else {
          const flight = paint.trail(
            launch,
            dest,
            material,
            elapsed + impact,
            impact,
            move,
            hit.hit === 2,
            hit.hit,
          )
          // Mask the grip only for a projectile that was actually painted.
          if (flight && source.kind === 'pe') source.serve()
        }
      }
      if (elapsed < 0) continue
      if (hit.reduced) paint.festival('ring071', actor.guard(), elapsed, reduced)
      if (before.festival && hit.blocked && !hit.damage && !hit.dodged && !hit.reduced)
        paint.festival('seal06', actor.guard(), elapsed, reduced)
      if (!hit.hpAfter && !reduced) paint.exit(actor.hurt(), actor.kind, actor.exit, elapsed, actor.unit())
      if (hit.damage && hit.cause !== 'burn') {
        const hurt = actor.hurt()
        if (cut.stroke === 'resonance07' && !reduced) paint.rings(hurt, elapsed / 390, false)
        if (cut.stroke) paint.festival(cut.stroke, hurt, elapsed, reduced)
        else paint.splash(hurt, material, hit.target, elapsed, heavy, reduced, actor.unit())
        if (id === 'TE04') paint.prop(id, hurt, elapsed, reduced)
      }
      if (id === 'EN05' && block && !reduced) paint.thread(target, guard, clamp(elapsed / 100), '#298cd9')
      if (hit.opening || opening === hit.target) {
        const dest = marker(`[data-opening="${hit.target}"]`, shift(actor.hurt(), 0, 25))
        if (opening === hit.target && !reduced) {
          const p = clamp(elapsed / 88)
          const from = actor.hurt()
          paint.prop(
            'opening',
            shift(from, (dest.x - from.x) * p, (dest.y - from.y) * p),
            elapsed - 80,
            false,
          )
        } else paint.prop('opening', dest, elapsed, reduced)
      }
      if (cut.split && !hit.hpAfter)
        paint.split(actor.foot(), actor.unit(), cut.split.pieces, elapsed - 145, reduced)
      if (hit.dodged) paint.number(shift(actor.foot(), -25, -12), actor.label(hit.hit), hit, elapsed, reduced)
      else {
        const label = actor.label(hit.hit)
        if (cut.split) label.x -= stage.clientWidth * 0.12
        paint.number(target, label, hit, elapsed, reduced)
      }
    }
    drawReactions(ms, reduced)
    paint.finish()
  }
  return {
    duration,
    render,
    dispose() {
      clear()
      Object.values(actors).forEach((actor) => actor.dispose())
      paint.remove()
    },
  }
}

let serial = 0
export function animateBattle(
  stage: HTMLElement,
  before: CombatState,
  after: CombatState,
  events: readonly CombatEvent[],
  options: MotionOptions,
  onFrame: (display: CombatState) => void,
) {
  let current = options
  let animation: ReturnType<typeof scene> | undefined
  let handle = 0,
    elapsed = 0,
    previous = performance.now(),
    stopped = false
  let resolve: () => void
  const done = new Promise<void>((finish) => {
    resolve = finish
  })
  const prefix = ++serial + '/'
  function play(cue: Cue) {
    playSfx(cue.key, prefix + cue.id, cue.scale, cue.breakGuard)
  }
  function finish(cancel = false) {
    if (stopped) return
    stopped = true
    document.removeEventListener('visibilitychange', visibility)
    cancelAnimationFrame(handle)
    try {
      animation?.dispose()
      if (cancel) {
        stopSfx()
        stopRelics(stage)
      }
      onFrame(after)
    } finally {
      resolve()
    }
  }
  function skip() {
    finish(true)
  }
  function visibility() {
    if (document.hidden) skip()
  }
  function tick(now: number) {
    if (stopped) return
    try {
      const time = Math.max(previous, now)
      elapsed += (time - previous) * current.speed
      previous = time
      if (!current.speed || !animation || !stage.isConnected || document.hidden) return skip()
      animation.render(Math.min(elapsed, animation.duration), current)
      if (elapsed >= animation.duration) return finish()
      handle = requestAnimationFrame(tick)
    } catch (error) {
      console.warn('전투 연출 중단', error)
      skip()
    }
  }
  if (document.hidden || !stage.isConnected) skip()
  else if (!options.speed) {
    try {
      const cues = storyboard(before, events).cues
      const main =
        cues.find((c) => ['guard.full', 'guard.partial', 'hit.hp', 'evade', 'status.burn'].includes(c.key)) ??
        cues.find((c) => !c.key.startsWith('launch.')) ??
        cues[0]
      if (main) play(main)
    } finally {
      finish()
    }
  } else {
    try {
      animation = scene(stage, before, events, onFrame, play, after)
      document.addEventListener('visibilitychange', visibility)
      tick(previous)
    } catch (error) {
      console.warn('전투 연출 초기화 실패', error)
      skip()
    }
  }
  return {
    done,
    skip,
    setOptions(value: MotionOptions) {
      current = value
      if (value.reduced) stopRelics(stage)
      if (!value.speed) skip()
    },
  }
}
