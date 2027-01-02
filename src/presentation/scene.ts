import { prepare093, ripple093 } from './mint093'
import { approachD, contactD } from './kineticD'
import { facultyD } from './teacherD'
import { phase081, camera08, impactClock08, tempo08 } from './tempo08'
import { tier08 } from './impactFeedback'
import { runRuleset08, runRuleset09 } from '../core'
import { resolution, sparkTrail } from './v076/aftermath'
import { prepare076 } from './v076/stage'
import { gradeCues09, drawGrade09 } from './grade09'
import { attackPace } from './attackPace'
import { beat073, contacts073, style073, camera073, pulse073, movesRoom } from './contact073'
import { respondProps } from '../ui/mintCassette/props'
import { haptics073 } from './haptics073'
import './impact073.css'
import { activateRelic, stopRelics } from './relics'
import { comeback, isAscentRuleset, isBuildRuleset, type CombatEvent, type CombatState } from '../core'
import { presets } from './effects'
import { playSfx, stopSfx } from '../audio/sound'
import { painter } from './paint'
import { dawnSchedule } from './rework7Dawn'
import { clamp, flightMs073, rig, type Rig } from './rig'
import { storyboard, type Cue, type Cut } from './timeline'

export interface MotionOptions {
  speed: 0 | 1 | 2
  shake: boolean
  propsMotion?: boolean
  haptics?: boolean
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
  pulseDevice?: (milliseconds: number | number[]) => void,
) {
  const { cuts, duration, frames, cues, transfers, activations, reactions, overheat092 } = storyboard(
    before,
    events,
    committed,
  )
  const flash = dawnSchedule(before, frames, cuts, committed)
  const modern =
    before.ruleset === runRuleset08 ||
    before.ruleset === runRuleset09 ||
    before.ruleset === 'run-0.9.1' ||
    before.ruleset === 'run-0.9.2' ||
    before.ruleset === 'run-0.9.3' ||
    before.ruleset === 'run-0.9.4'
  const watch = impactClock08()
  const promise = resolution(before, events)
  const gradeCues = gradeCues09(cuts, before, events)
  const actors: Record<string, Rig> = {}
  for (const svg of stage.querySelectorAll<SVGSVGElement>('svg[data-actor]'))
    actors[svg.dataset.actor!] = rig(svg)
  // One immutable contact schedule per command. Mixed-area hits share a camera,
  // sound and pulse time but each receiver has its own shield and recoil.
  const motion = new Map(
    cuts.map((c) => {
      const actor = actors[c.action.source]?.id ?? ''
      const groups = contacts073(c, actor)
      const style = groups[0]?.style ?? style073(c, actor)
      const contacts = groups.map((group) => ({
        ...group,
        teacher: c.action.type === 'ENEMY_ACTED' && facultyD(actor),
        targets: group.targets.map((receiver) => {
          const next = groups.find(
            (g) => g.at > group.at && g.targets.some((t) => t.target === receiver.target),
          )
          // Slow heavy attacks have a longer authored return. Use it rather
          // than packing the biggest knockback into two or three frames.
          const span = c.heavy && c.impact === 190 ? 235 : 140
          return { ...receiver, windowMs: Math.min(span, (next?.at ?? c.end) - group.at) }
        }),
        strikes: c.hits.filter(
          (h) => c.start + c.impact + (beat073(c, h) - c.firstHit) * c.spacing === group.at,
        ),
      }))
      const flight = flightMs073(c.id, actor, style, c.impact, groups.length > 1 ? c.spacing : 0)
      return [
        c,
        {
          style,
          contacts,
          flight,
          drawCard:
            c.id === 'SC08' && !isBuildRuleset(before.ruleset)
              ? undefined
              : (prepare093(c, before) ?? prepare076(c, before, contacts, flight)),
        },
      ] as const
    }),
  )
  const groups = cuts.flatMap((c) => motion.get(c)!.contacts)
  const launches = new Map<number, DOMPoint>()
  const paint = painter(stage)
  const room = stage.parentElement?.querySelector<SVGSVGElement>('.room')
  let impulse: { start: number; x: number; loss: number; teacher: boolean } | undefined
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
  const comebackAt =
    before.ruleset === 'run-0.9.3' || before.ruleset === 'run-0.9.4' || comeback(before.student)
      ? undefined
      : frames.find(([, s]) => comeback(s.student))?.[0]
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
  const warmBar = overheat092 === undefined ? null : page?.querySelector<HTMLElement>('.fighter.player .life')
  function clear() {
    warmBar?.style.removeProperty('filter')
    warmBar?.style.removeProperty('outline')
    Object.values(actors).forEach((actor) => actor.reset())
    if (room) {
      room.style.removeProperty('translate')
      room.style.removeProperty('scale')
      room.style.removeProperty('transform-origin')
    }
    if (pinned) {
      pinned.style.removeProperty('outline')
      pinned = undefined
    }
  }
  function drawReactions(ms: number, reduced: boolean) {
    const token = promise?.(ms, reduced)
    if (token)
      paint.illustration(
        actors.student.guard(),
        actors.student.unit(),
        { 'data-promise': before.dawn!.promise!.id },
        token,
      )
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
  function roomFor(actor: Rig, target: string, field: DOMRect) {
    const centre = actor.foot().x,
      unit = Math.max(0.01, actor.unit())
    // The student's tilted hurt pose extends past the standing foot on the left.
    let distance = target === 'student' ? centre - field.left - unit * 96 : field.right - centre - unit * 68
    if (target !== 'student')
      for (const [id, next] of Object.entries(actors)) {
        if (id === target || id === 'student') continue
        const gap = next.foot().x - centre
        if (gap > 0) distance = Math.min(distance, gap - (next.unit() + unit) * 58)
      }
    return Math.max(0, distance / unit)
  }
  function render(ms: number, options: MotionOptions, now = ms / (options.speed || 1)) {
    const { reduced } = options
    const current = groups.findLast((g) => g.at <= ms)
    if (modern && !reduced) {
      if (current?.realtime)
        ms = watch.sample(
          current.at,
          current.at + Math.max(...current.targets.map((t) => t.windowMs)),
          ms,
          now,
          current.realtime.stopMs,
        )
    }
    if (ms > previous && previous && ms - previous > 36 * options.speed) cheap = true
    if (pulseDevice) {
      const milliseconds = pulse073(groups, previous, ms, options)
      if (milliseconds) pulseDevice(milliseconds)
    }
    const fresh = current && current.at > previous && ms - current.at <= 50 * options.speed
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
    // Use the same wall-time origin as the flash and pulse. Only the first
    // frame of a real contact may start a reaction, even on a held frame.
    if (room) {
      if (fresh && current && movesRoom(current, current.teacher, options)) {
        const field = stage.getBoundingClientRect()
        const x = actors[current.focusTarget].receiver().x
        impulse = {
          start: now,
          x: clamp((x - field.left) / Math.max(1, field.width)),
          loss: current.loss,
          teacher: current.teacher,
        }
      }
      if (impulse) {
        const age = now - impulse.start
        if (!options.speed || reduced || options.propsMotion === false || age < 0 || age > 822) {
          impulse = undefined
          respondProps(room)
        } else respondProps(room, { ...impulse, age })
      }
    }
    if (warmBar && overheat092 !== undefined && ms >= overheat092 && ms < overheat092 + 180) {
      const pulse = reduced ? 0.75 : Math.sin((Math.PI * (ms - overheat092)) / 180)
      warmBar.style.outline = '2px solid rgba(229,89,46,' + pulse + ')'
      if (!reduced) warmBar.style.filter = 'brightness(' + (1 + pulse * 0.45) + ')'
    }
    const cut = cuts.find((c) => ms >= c.start && ms < c.end)
    const display = frames[lastFrame]?.[1] ?? before
    for (const actor of Object.values(actors)) actor.elite?.sync(display, ms, cut, reduced, flash)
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
      age = t - impact
    const { style, contacts, flight, drawCard } = motion.get(cut)!
    const material = materialOf(cut, source)
    const group = contacts.findLast((g) => g.at <= ms)
    const stageBox = modern ? stage.getBoundingClientRect() : undefined
    // Keep strong incoming numbers over the vacant shoulder, out of the recoil path.
    const inward = (hit: (typeof hits)[number]) =>
      modern && !reduced && hit.target === 'student' && hit.damage >= 15
    const fixedLabels = modern ? hits.map((hit) => actors[hit.target].label(hit.hit, inward(hit))) : []
    const focus = group?.realtime ? actors[group.focusTarget].receiver() : undefined
    const lens =
      stageBox && group?.realtime && options.shake && !reduced
        ? camera08(group.realtime, watch.age(group.at, now), stageBox.width, group.sign)
        : undefined
    const { x: dx, y: dy } =
      lens ??
      (group && !modern
        ? camera073(group, ms, { ...options, compact: stage.clientWidth < 600 || stage.clientHeight < 280 })
        : { x: 0, y: 0 })
    if (dx || dy || (lens && lens.zoom !== 1)) {
      for (const actor of Object.values(actors)) actor.shake(dx, dy, lens?.zoom, focus)
      if (room) {
        if (focus && lens && lens.zoom !== 1) {
          const box = room.getBoundingClientRect()
          room.style.transformOrigin = focus.x - box.left + 'px ' + (focus.y - box.top) + 'px'
          room.style.scale = String(lens.zoom)
        }
        room.style.translate = dx + 'px ' + dy + 'px'
      }
    }
    const first = hits[0]
    const atOf = (hit: typeof first) => cut.start + impact + (beat073(cut, hit) - cut.firstHit) * gap
    const elapsedOf = (hit: typeof first) => ms - atOf(hit)
    const targetOf = (hit: typeof first) => {
      const actor = actors[hit.target]
      return hit.blocked || hit.dodged || (hit.reduced && !hit.damage) ? actor.guard() : actor.hurt()
    }
    // Freeze class-specific effects in the stage plane before a hit deforms
    // the receiver. No additional camera motion and no read of future turn data.
    const plane = new Map<string, { centre: DOMPoint; guard: DOMPoint; foot: DOMPoint }>()
    if (modern && !reduced) {
      for (const h of hits)
        if (!plane.has(h.target)) {
          const r = actors[h.target]
          plane.set(h.target, { centre: r.receiver(), guard: r.guard(), foot: r.foot() })
        }
    }
    // Measure the original contact before moving the receiver. Otherwise the
    // attacker's extended arm chases the knockback and cancels the separation.
    const active = hits.findLast((h) => elapsedOf(h) >= -45) ?? first
    let contactPoint =
      active && style === 'melee' && !active.dodged && active.damage > 0
        ? actors[active.target].receiver()
        : undefined
    // Choose one local pose per receiver. Earlier contacts keep their own
    // numbers and marks, but never compound transforms with a later one.
    const posed = new Set<string>()
    for (let i = hits.length - 1; i >= 0; i--) {
      const hit = hits[i],
        elapsed = elapsedOf(hit)
      if (posed.has(hit.target) || elapsed < (hit.blocked || hit.dodged ? -45 : 0)) continue
      const contact = contacts.find((g) => g.at === atOf(hit))
      const receiver = contact?.targets.find((t) => t.target === hit.target)
      if (!receiver || !contact) continue
      const fatal = !hit.hpAfter,
        actor = actors[hit.target]
      const pause = reduced || modern ? 0 : receiver.hitPauseMs,
        ink = reduced ? 0 : receiver.inkMs
      posed.add(hit.target)
      if (hit.dodged && elapsed < 130) actor.dodge(elapsed, reduced)
      else if (hit.damage && elapsed >= 0 && (elapsed < receiver.windowMs || fatal)) {
        actor.hit(elapsed, fatal, reduced, pause, {
          ...receiver,
          realtime:
            modern && stageBox && receiver.impact
              ? {
                  tier: tier08(hit.damage),
                  age: watch.age(contact.at, now),
                  stopMs: contact.realtime?.stopMs,
                  style,
                  final: contact.final,
                  width: stageBox.width,
                  unit: actor.unit(),
                  fixed: ['stand', 'speaker', 'lastBell', 'gradCamera', 'gradBanner'].includes(actor.kind),
                  room: roomFor(actor, hit.target, stageBox),
                }
              : undefined,
          style,
          final: contact.final,
          windowMs: fatal ? 140 : receiver.windowMs,
        })
      } else if (hit.blocked && elapsed < 134) actor.brace(elapsed, reduced, reduced ? 0 : contact.hold, ink)
    }
    if (modern && id !== 'BA01' && contactPoint && elapsedOf(active) === 0)
      contactPoint = actors[active.target].hurt()
    if (
      action.type === 'CARD_PLAYED' ||
      (action.type === 'ENEMY_ACTED' && !action.cancelled && id !== 'fall')
    ) {
      const reach = active
        ? source.kind === 'taxi'
          ? actors[active.target].guard()
          : (contactPoint ?? targetOf(active))
        : undefined
      if (reach && id !== 'follow' && source.kind === 'scooter' && !active.blocked && !active.dodged) {
        const palm = actors[active.target].guard()
        reach.x += (palm.x - reach.x) * 0.64
      }
      // The whip runs from the handles to the receiver. Closing the whole
      // distance with the wrist collapses the loop inside the enemy sprite.
      if (
        reach &&
        drawCard &&
        style === 'melee' &&
        !['BA01', 'BA03', 'SC08', 'TE15', 'PE05', 'PE15', 'PE04'].includes(id)
      ) {
        const gap = (id === 'PE09' ? 154 : id === 'PE01' || id === 'PE17' ? 98 : 58) * source.unit()
        reach.x -= Math.min(gap, Math.max(0, reach.x - source.emit().x) * 0.68)
      }
      if (reach && active.dodged) reach.y -= stage.clientHeight * 0.15
      // Hold a single advancing pose through a burst, and restart recovery
      // only after the final contact in the current (possibly interrupted) cut.
      const burst = contacts.length ? contacts.at(-1)!.at - cut.start - impact : 0
      const pause = reduced ? 0 : (contacts.at(-1)?.hold ?? 0)
      const pose = (time: number) => {
        const dt = time - impact
        // Milk's second kick and both releases fit its original 410 ms clip.
        const poseTime =
          id === 'milkKick' && burst && dt > burst
            ? impact +
              ((dt - burst) * (cut.end - cut.start - impact)) / (cut.end - cut.start - impact - burst)
            : time - Math.min(burst, Math.max(0, dt))
        const held = contacts.findLast((g) => g.at <= cut.start + time)?.hold ?? 0
        const pulse =
          !reduced && dt > 0 && dt < burst
            ? Math.sin(Math.PI * clamp(((dt % gap) - held) / (gap - held))) ** 2
            : 0
        source.attack(
          poseTime,
          impact,
          cut.end - cut.start - burst,
          pause,
          reduced,
          id,
          reach,
          pulse,
          style,
          modern,
          flight,
        )
      }
      // A skipped RAF or a direct seek into a flight still launches from
      // the pose at release. Keep that origin in unshaken screen coordinates.
      if (
        !reduced &&
        (source.elite ||
          source.reworkedTeacher ||
          (drawCard && style !== 'melee') ||
          style === 'shot' ||
          style === 'arc' ||
          style === 'wave' ||
          (source.kind === 'gradeHead' && style === 'area'))
      ) {
        for (const g of contacts) {
          if (ms < g.at - flight || launches.has(g.at)) continue
          pose(g.at - cut.start - flight)
          const pos =
            id === 'EN03' || id === 'EN06'
              ? source.guard()
              : source.emit(!drawCard && (g.strikes[0].hit === 2 || id === 'follow'))
          launches.set(g.at, shift(pos, -dx, -dy))
        }
      }
      pose(t)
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
      if (action.type === 'CARD_PLAYED' && !drawCard) {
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
        if (t < impact * 0.74 && id.startsWith('SC') && id !== 'SC05' && !id.includes('_'))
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
      if (!drawCard && id === 'TE_EN') paint.fusion('roof', pad, target, progress, reduced)
      if (id === 'nextBlock' && before.played.some((uid) => before.cards[uid]?.id === 'TE_EN'))
        paint.fusion('restore', pad, pad, progress, reduced)
      if (!drawCard && action.type === 'CARD_PLAYED') {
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
      if (!drawCard && id === 'PE08') paint.prop(id, device, age, reduced)
      if (!drawCard && ['PE04', 'PE07', 'PE08'].includes(id) && age < 55 && before.student.momentum)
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
    if (
      !drawCard &&
      !source.elite &&
      !first &&
      cut.stroke &&
      !(action.type === 'ENEMY_ACTED' && action.cancelled)
    ) {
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
    if (modern && style === 'melee' && source.kind === 'student' && age < 0 && !reduced)
      paint.dash08(source.foot(), t / impact, source.unit())
    if (modern && !reduced && action.type === 'ENEMY_ACTED' && !action.cancelled) {
      for (const [i, row] of contacts.entries()) {
        const hit = row.strikes.find(
          (h) => h.raw > h.disrupted && !h.dodged && (h.damage > 0 || h.blocked > 0),
        )
        if (!hit) continue
        const dt = ms - row.at
        const length = i ? Math.min(gap * 0.52, flight) : impact
        if (dt < -length || (i + 1 < contacts.length && ms >= contacts[i + 1].at)) continue
        const receiver = row.targets.find((q) => q.target === hit.target)!
        const age = watch.age(row.at, now)
        const tier = tier08(hit.damage)
        const phase =
          dt < 0
            ? dt / Math.max(1, length)
            : phase081(tier, age, row.realtime?.stopMs ?? tier.stopMs, dt / Math.max(1, receiver.windowMs))
        if (phase >= 1 || (phase >= 0 && !facultyD(source.id))) continue
        // An early guard can break before a later beat of the same action.
        const anchor = plane.get(hit.target)!
        const to = hit.damage ? anchor.centre : anchor.guard
        const unit = Math.max(0.38, Math.min(1.28, source.unit()))
        const body = approachD(
          source.id,
          id,
          style,
          phase,
          receiver.impact?.level ?? 0,
          (to.x - hand.x) / unit,
          (to.y - hand.y) / unit,
          i,
          clamp((-dt - flight) / Math.max(1, length * 0.12)),
        )
        if (body)
          paint.illustration(
            hand,
            unit,
            {
              'data-actor-d': source.id,
              'data-move-d': id,
              'data-beat-d': i,
              'data-stage-d': phase < 0 ? 'tell' : hit.damage ? 'impact' : 'guard',
            },
            body,
          )
      }
    }
    if (drawCard && (!modern || !reduced)) {
      const start = action.type === 'TRIGGERED' ? (scrapOrigins.get(action.uid ?? '') ?? device) : hand
      const unit = Math.max(0.44, Math.min(1, source.unit()))
      drawCard(
        ms,
        skin === 'girl',
        cheap,
        reduced,
        unit,
        start,
        guard,
        (at) => {
          const pos = launches.get(at)
          return pos ? shift(pos, dx, dy) : undefined
        },
        (name, h) => (h ? targetOf(h) : actors[name].hurt()),
        (name) => actors[name].foot(),
        paint.illustration,
      )
    }
    for (const cue of gradeCues.get(cut) ?? []) {
      const art = drawGrade09(cue, ms, reduced, cheap)
      if (art)
        paint.illustration(
          cue.hit ? targetOf(cue.hit) : actors.student.guard(),
          Math.max(0.56, Math.min(1, actors.student.unit())),
          { 'data-grade09': cue.grade, 'data-activation09': cue.id },
          art,
        )
    }
    if (
      before.ruleset !== 'run-0.9.3' &&
      before.ruleset !== 'run-0.9.4' &&
      !reduced &&
      first &&
      age >= 0 &&
      age < 115 &&
      (id === 'HI18' || id === 'SO17')
    ) {
      const from = actors[first.target].hurt()
      const p = clamp(age / 115)
      for (const entry of cut.entries) {
        if (entry.target === first.target || !actors[entry.target]) continue
        if (
          id === 'HI18'
            ? entry.type !== 'ADVANCED' || entry.effect !== 'POISON'
            : entry.type !== 'OPENING_CHANGED' || entry.after <= entry.before
        )
          continue
        const dest = actors[entry.target].note()
        paint.illustration(
          new DOMPoint(
            from.x + (dest.x - from.x) * p,
            from.y + (dest.y - from.y) * p - 22 * Math.sin(p * Math.PI),
          ),
          ratio,
          { 'data-transfer076': entry.target },
          sparkTrail(id, p),
        )
      }
    }
    for (const hit of hits) {
      const actor = actors[hit.target]
      const target = targetOf(hit)
      const elapsed = elapsedOf(hit)
      if (
        (before.ruleset === 'run-0.9.3' || before.ruleset === 'run-0.9.4') &&
        !reduced &&
        hit.cause === 'poison' &&
        elapsed >= 0 &&
        elapsed < 160
      )
        paint.illustration(target, actor.unit(), { 'data-decline093': hit.target }, ripple093(elapsed / 160))
      if (modern && reduced && elapsed >= 0) {
        paint.number(target, fixedLabels[hits.indexOf(hit)], hit, elapsed, true, undefined, true)
        continue
      }
      if (!drawCard && action.type === 'TRIGGERED') {
        const cause = action.cause
        if (cause === 'poison' || cause === 'resonance') {
          // These contacts originate inside the receiving actor.
          if (!reduced && cause === 'resonance' && elapsed < 0)
            paint.rings(target, 1 + elapsed / impact, true)
        } else if (main === 'reel') {
          if (!reduced) paint.preset('reel', source.guard(), target, 1 + elapsed / impact, material)
        } else if (cause === 'burn') {
          if (!reduced && action.cardId === 'SC20' && elapsed >= 0 && elapsed < 90)
            paint.illustration(
              actor.hurt(),
              actor.unit(),
              { 'data-settle076': hit.target },
              sparkTrail('SC20', elapsed / 90),
            )
          paint.scorch(actor.foot(), hit.target, elapsed, reduced)
        } else if (cause === 'machine' || cause === 'scrap' || cause === 'relic') {
          const home =
            cause === 'relic'
              ? (center(`[data-relic="${action.relicId}"]`) ?? center('[data-testid=relic-list]'))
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
      } else if (!drawCard && !reduced && hit.raw > hit.disrupted) {
        const row = contacts.find((g) => g.at === atOf(hit))
        if (row && row.strikes.find((h) => h.raw > h.disrupted) === hit && elapsed >= -flight) {
          const move =
            id === 'land' && before.enemies.find((e) => e.instanceId === action.source)?.landing === 6
              ? 'landWeak'
              : id
          const pos = launches.get(row.at)
          const points = row.strikes
            .filter((h) => h.raw > h.disrupted)
            .map((h) => {
              const p = targetOf(h)
              return h.dodged ? shift(p, 0, -stage.clientHeight * 0.15) : p
            })
          const fixed = source.id === 'math' && !hit.dodged ? plane.get(hit.target) : undefined
          const to =
            points.length === 1
              ? fixed
                ? hit.blocked
                  ? fixed.guard
                  : fixed.centre
                : points[0]
              : new DOMPoint(
                  points.reduce((n, p) => n + p.x, 0) / points.length,
                  points.reduce((n, p) => n + p.y, 0) / points.length,
                )
          const from = pos
            ? shift(pos, dx, dy)
            : source.emit(id === 'follow' || (style !== 'melee' && hit.hit === 2))
          const thrown =
            source.elite && action.type === 'ENEMY_ACTED'
              ? source.elite.travel(paint, from, to, source.unit(), elapsed, flight, hit.hit)
              : paint.travel(
                  {
                    floor: style === 'area' ? actor.foot() : undefined,
                    id,
                    move,
                    style,
                    from,
                    to,
                    material,
                    elapsed,
                    duration: flight,
                    hit: hit.hit,
                    spend: cut.spentParts || (action.type === 'CARD_PLAYED' ? (action.spend ?? 0) : 0),
                    girl: skin === 'girl',
                    main,
                    actor: source.id,
                  },
                  row.final && !hit.dodged,
                  source.unit(),
                )
          if (source.kind === 'pe' && (thrown || (id === 'spike' && elapsed < 85))) source.serve()
        }
      }
      if (elapsed < 0) continue
      const row = contacts.find((g) => g.at === atOf(hit))
      const feedback = reduced ? undefined : row?.targets.find((q) => q.target === hit.target)?.impact
      if (hit.reduced) paint.festival('ring071', actor.guard(), elapsed, reduced)
      if (before.festival && hit.blocked && !hit.damage && !hit.dodged && !hit.reduced)
        paint.festival('seal06', actor.guard(), elapsed, reduced)
      if (!hit.hpAfter && !reduced) paint.exit(actor.hurt(), actor.kind, actor.exit, elapsed, actor.unit())
      if (hit.damage && hit.cause !== 'burn') {
        const hurt = actor.hurt()
        if (cut.stroke === 'resonance07' && !reduced) paint.rings(hurt, elapsed / 390, false)
        if (!drawCard && cut.stroke) paint.festival(cut.stroke, hurt, elapsed, reduced)
        if (!drawCard && action.type === 'CARD_PLAYED' && feedback && hit.raw > hit.disrupted) {
          paint.strike(id, hit.target, style, material, hurt, elapsed, feedback, skin === 'girl')
        } else if (
          !drawCard &&
          !cut.stroke &&
          !(modern && action.type === 'ENEMY_ACTED' && facultyD(source.id))
        )
          paint.splash(
            hurt,
            material,
            hit.target,
            elapsed,
            feedback ? feedback.level >= 3 : heavy,
            reduced,
            actor.unit(),
            id,
          )
        if (modern && feedback && row) {
          const tier = tier08(hit.damage)
          const impactAge = watch.age(row.at, now)
          const span = row.targets.find((q) => q.target === hit.target)?.windowMs ?? 135
          const phase = phase081(
            tier,
            impactAge,
            row.realtime?.stopMs ?? tier.stopMs,
            elapsed / Math.max(1, span),
          )
          if (phase < 1) {
            const origin = plane.get(hit.target)!
            const unit = Math.max(0.38, Math.min(1.24, actor.unit()))
            const isBoss = action.type === 'ENEMY_ACTED' && facultyD(source.id)
            const marks = isBoss
              ? ''
              : contactD(style, id, phase, feedback.level, hit.hit - 1, row.final, hit.target === 'student')
            if (marks)
              paint.illustration(
                style === 'area' || style === 'arc' ? origin.foot : origin.centre,
                unit,
                {
                  'data-force-d': style,
                  'data-receiver-d': hit.target,
                  'data-finisher-d': Number(row.final),
                },
                marks,
              )
            const pen = id === 'BA01' && hit === active && contactPoint
            if (pen && phase < 0.44) paint.pen081(hand, pen, skin === 'girl', phase, source.unit())
            paint.punch08(
              pen || origin.centre,
              actor.foot(),
              phase,
              feedback.level,
              Math.min(tier.chips, row.realtime?.chips ?? tier.chips),
              row.final,
              hit,
            )
          }
        } else if (feedback && row?.final && feedback.level >= 3)
          paint.wake(actor.foot(), elapsed, feedback, hit.target === 'student', actor.unit())
        if (!drawCard && id === 'TE04') paint.prop(id, hurt, elapsed, reduced)
      }
      if (!drawCard && id === 'EN05' && block && !reduced)
        paint.thread(target, guard, clamp(elapsed / 100), '#298cd9')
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
        const label = fixedLabels[hits.indexOf(hit)] ?? actor.label(hit.hit)
        if (feedback && hit.hpAfter > 0 && !inward(hit)) {
          const side = hit.target === 'student' ? -1 : 1
          label.x +=
            side *
            Math.min(
              feedback.push * (modern ? stage.clientWidth / 940 : actor.unit()) * 0.86,
              stage.clientWidth * 0.06,
            )
        }
        if (modern && feedback && feedback.level >= 3)
          label.y -= Math.min(stage.clientHeight * 0.23, actor.unit() * 70)
        if (cut.split) label.x -= stage.clientWidth * 0.12
        paint.number(target, label, hit, elapsed, reduced, feedback, modern)
      }
    }
    drawReactions(ms, reduced)
    paint.finish()
  }
  return {
    duration,
    pace: modern
      ? tempo08(cuts, duration)
      : isAscentRuleset(before.ruleset)
        ? attackPace(cuts, duration)
        : undefined,
    render,
    dispose() {
      clear()
      if (room && impulse) respondProps(room)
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
  onSkip?: () => void,
) {
  const physical = haptics073()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let current = options
  let animation: ReturnType<typeof scene> | undefined
  let pace: ReturnType<typeof attackPace> | undefined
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
    playSfx(cue.key, prefix + cue.id, cue.scale, cue.breakGuard, cue.timbre)
  }
  function finish(cancel = false) {
    if (stopped) return
    stopped = true
    document.removeEventListener('visibilitychange', visibility)
    cancelAnimationFrame(handle)
    try {
      reducedMotion.removeEventListener('change', accessibility)
      window.removeEventListener('blur', physical.stop)
      physical.stop()
      animation?.dispose()
      if (cancel) {
        stopSfx()
        stopRelics(stage)
        onSkip?.()
      }
      onFrame(after)
    } finally {
      resolve()
    }
  }
  function skip() {
    finish(true)
  }
  function accessibility() {
    if (current.reduced || reducedMotion.matches || !current.haptics) {
      physical.stop()
      if (current.reduced || reducedMotion.matches) stopRelics(stage)
    }
  }
  function visibility() {
    if (document.hidden) skip()
  }
  function tick(now: number) {
    if (stopped) return
    try {
      const time = Math.max(previous, now)
      // A long first layout on a tablet must not consume the whole wind-up.
      const delta = time - previous
      elapsed +=
        (pace &&
        before.ruleset !== runRuleset08 &&
        before.ruleset !== runRuleset09 &&
        before.ruleset !== 'run-0.9.1' &&
        before.ruleset !== 'run-0.9.2' &&
        before.ruleset !== 'run-0.9.3' &&
        before.ruleset !== 'run-0.9.4'
          ? Math.min(delta, 50)
          : delta) * current.speed
      previous = time
      if (!current.speed || !animation || !stage.isConnected || document.hidden) return skip()
      animation.render(
        pace ? pace.frameAt(elapsed) : Math.min(elapsed, animation.duration),
        reducedMotion.matches ? { ...current, reduced: true } : current,
        time,
      )
      if (elapsed >= (pace?.duration ?? animation.duration)) return finish()
      handle = requestAnimationFrame(tick)
    } catch (error) {
      console.warn('전투 연출 중단', error)
      skip()
    }
  }
  if (document.hidden || !stage.isConnected) skip()
  else if (!options.speed) {
    if (
      before.ruleset === runRuleset08 ||
      before.ruleset === runRuleset09 ||
      before.ruleset === 'run-0.9.1' ||
      before.ruleset === 'run-0.9.2' ||
      before.ruleset === 'run-0.9.3' ||
      before.ruleset === 'run-0.9.4'
    )
      skip()
    else
      try {
        const cues = storyboard(before, events).cues
        const main =
          cues.find((c) =>
            ['guard.full', 'guard.partial', 'hit.hp', 'evade', 'status.burn'].includes(c.key),
          ) ??
          cues.find((c) => !c.key.startsWith('launch.')) ??
          cues[0]
        if (main) play(main)
      } finally {
        finish()
      }
  } else {
    try {
      animation = scene(stage, before, events, onFrame, play, after, physical.send)
      window.addEventListener('blur', physical.stop)
      reducedMotion.addEventListener('change', accessibility)
      document.addEventListener('visibilitychange', visibility)
      if (
        !current.reduced &&
        !reducedMotion.matches &&
        animation.pace &&
        animation.pace.duration > animation.duration
      )
        pace = animation.pace
      previous = performance.now()
      tick(previous)
    } catch (error) {
      console.warn('전투 연출 초기화 실패', error)
      skip()
    }
  }
  return {
    done,
    extraMs: pace && animation ? pace.duration - animation.duration : 0,
    skip,
    setOptions(value: MotionOptions) {
      current = value
      accessibility()
      if (!value.speed) skip()
    },
  }
}
