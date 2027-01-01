import { facultyD } from './teacherD'
import { durations, milkMs, motion07, subjectStroke, type Stroke } from './dawn'
import visual from '../data06/visual06.json'
import type { RelicCue } from './relics'
import {
  currentIntent,
  runRuleset08,
  runRuleset09,
  isAscentRuleset,
  subjects06,
  subjects07,
  type Subject07,
  type CombatEvent,
  type CombatState,
  type Strike,
} from '../core'
import { cards073 } from './profiles073'
import { beat073 } from './contact073'
import type { Timbre } from '../audio/impact073'
import type { SoundKey } from '../audio/sound'
import { EXIT } from './rig'

type EventOf<T extends CombatEvent['type']> = Extract<CombatEvent, { type: T }>
type Action = EventOf<'CARD_PLAYED' | 'ENEMY_ACTED' | 'TRIGGERED' | 'BLOCK_GAINED'>
type Hit = EventOf<'DAMAGE'>
export type Cue = {
  at: number
  key: SoundKey
  timbre?: Timbre
  id: string
  scale: number
  breakGuard: boolean
}
export const gap = 90

/** DODGED is a log entry. The matching DAMAGE is the sole source of a
 * physical contact, both for a dodge and for the other three outcomes. */
export function verdict(hit: Strike): SoundKey | undefined {
  if (hit.dodged) return 'evade'
  if (hit.reduced && !hit.damage) return 'clip.close'
  if (hit.blocked) return hit.damage ? 'guard.partial' : 'guard.full'
  if (hit.damage) return hit.cause === 'burn' || hit.cause === 'poison' ? 'status.burn' : 'hit.hp'
}

function launch(action: Action, before: CombatState): SoundKey | undefined {
  if (action.type === 'BLOCK_GAINED') return
  if (action.type === 'TRIGGERED') {
    if (action.cause === 'counter') return 'launch.counter'
    if (action.cause === 'burn' || action.cause === 'poison') return
    if (action.cause === 'resonance') return 'launch.speaker'
    if (action.cause === 'machine') return 'launch.machine'
    if (action.cause === 'scrap') return 'launch.scrap'
    if (action.cause === 'relic') return action.relicId === 'R09' ? 'launch.speaker' : 'launch.cool'
  }
  if (action.type === 'TRIGGERED')
    return ['stand', 'chair', 'launcher'].includes(action.cause) ? 'launch.device' : 'launch.EN'
  if (action.type === 'ENEMY_ACTED') {
    const enemy = before.enemies.find((e) => e.instanceId === action.source)
    if (!enemy) return
    return (
      {
        milk071: action.move === 'milkKick' ? 'launch.PE' : 'launch.pen',
        history: 'launch.paper',
        homeEc: 'launch.case',
        ethics: 'launch.counter',
        social: 'launch.device',
        gradeHead: 'launch.book',
        vice: 'launch.cool',
        principal: 'launch.speaker',
        lastBell: 'launch.speaker',
        lateSheets: 'launch.paper',
        gradCamera: 'launch.device',
        gradBanner: 'launch.book',
        candy: 'launch.candy',
        piece: 'launch.fizz',
        chalk: 'launch.chalk',
        paper: 'launch.paper',
        textbook: 'launch.book',
        scooter: 'launch.scooter',
        speaker: 'launch.speaker',
        teacher: 'launch.teacherEN',
        science: 'launch.teacherSC',
        technology: 'launch.teacherTE',
        pe: 'launch.teacherPE',
        math: 'launch.chalk',
        art: 'launch.SC',
        korean: 'launch.teacherEN',
        music: 'launch.speaker',
        stand: 'launch.device',
        pollock: 'launch.SC',
        cleat: 'launch.cool',
        tornBook: 'launch.book',
        broom: 'launch.case',
        comic: 'launch.EN',
        sign: 'launch.speaker',
        hornet: 'launch.pen',
        senior: 'launch.PE',
        taxi: 'launch.scooter',
        hustler: 'launch.device',
      } as const
    )[enemy.id]
  }
  const id = action.cardId
  if (id === 'BA01') return 'launch.pen'
  if (id === 'BA03') return 'launch.case'
  if ((id === 'SC03' && action.spend) || id === 'SC07') return 'launch.cool'
  return (
    {
      HI: 'launch.paper',
      HO: 'launch.case',
      ET: 'launch.counter',
      SO: 'launch.device',
      MA: 'launch.chalk',
      AR: 'launch.SC',
      KO: 'launch.paper',
      MU: 'launch.speaker',
      EN: 'launch.EN',
      SC: 'launch.SC',
      TE: 'launch.TE',
      PE: 'launch.PE',
    } as Record<string, SoundKey>
  )[id.slice(0, 2)]
}

/** A chair fires before the first incoming attack. Both counters may
 * interrupt a double hit. Resume only if an actual later DAMAGE exists. */
function split(events: readonly CombatEvent[]) {
  const order: CombatEvent[] = []
  let enemy: EventOf<'ENEMY_ACTED'> | undefined
  let interrupted = false
  for (const event of events) {
    if (event.type === 'ENEMY_ACTED') {
      enemy = event
      interrupted = false
    }
    if (
      event.type === 'TRIGGERED' &&
      ['counter', 'launcher', 'chair', 'relic', 'resonance', 'poison'].includes(event.cause)
    ) {
      interrupted = true
      if (event.cause === 'chair' && enemy) {
        // Confirmation of a draw penalty can sit between the action and
        // chair. Keep that status but defer the only wind-up until the hit.
        const at = order.lastIndexOf(enemy)
        if (at >= 0 && order.slice(at + 1).every((e) => e.type === 'DUST')) order.splice(at, 1)
      }
    }
    if (
      interrupted &&
      enemy &&
      ((event.type === 'DAMAGE' && !event.cause && event.source === enemy.source) ||
        (event.type === 'RESOURCE_CHANGED' && event.source === enemy.source && event.target === 'student'))
    ) {
      order.push({ ...enemy })
      interrupted = false
    }
    order.push(event)
  }
  return order
}

// Repeat the original gesture only. The log, counters and the hand still
// consume the single authoritative CARD_PLAYED event.
function socialRepeat(event: CombatEvent, i: number, events: readonly CombatEvent[]) {
  if (!event.uid || !event.cardId || !/^BA0[123]$/.test(event.cardId)) return
  if (event.type !== 'BLOCK_GAINED' && !(event.type === 'TRIGGERED' && event.cause === 'machine')) return
  if (
    event.type === 'BLOCK_GAINED' &&
    !events.slice(0, i).some((e) => e.type === 'BLOCK_GAINED' && e.uid === event.uid)
  )
    return
  return events.find(
    (e): e is EventOf<'CARD_PLAYED'> =>
      e.type === 'CARD_PLAYED' && e.uid === event.uid && !!e.social092?.includes('echo'),
  )
}

function starts(event: CombatEvent, i: number, events: readonly CombatEvent[]): event is Action {
  return (
    event.type === 'CARD_PLAYED' ||
    event.type === 'ENEMY_ACTED' ||
    event.type === 'TRIGGERED' ||
    (event.type === 'BLOCK_GAINED' &&
      (events[i - 1]?.type === 'TURN_CHANGED' || !!socialRepeat(event, i, events)))
  )
}

function cutOf(
  events: readonly CombatEvent[],
  i: number,
  action: Action,
  start: number,
  before: CombatState,
) {
  let last = i + 1
  while (last < events.length && !starts(events[last], last, events)) last++
  const entries = events.slice(i, last)
  const scrap = entries.find((e) => e.type === 'ADVANCED' && e.effect === 'SCRAP')?.uid
  const processed = entries.find((e) => e.type === 'PROCESSED' && e.amount > 0)?.uid
  const brokenLink = entries.find((e) => e.type === 'LINK_CANCELLED')
  const mark = entries.find((e) => e.type === 'RED_LINE' && e.active)?.uid
  const hits = entries.filter((e): e is Hit => e.type === 'DAMAGE')
  const block = entries.find((e) => e.type === 'BLOCK_GAINED')
  const note = entries.find((e) => e.type === 'NOTE_CHANGED' && e.after > 0)
  const heat = entries.find((e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'heat')
  const cost = entries.find(
    (e) => e.type === 'RESOURCE_CHANGED' && e.resource === 'hp' && e.source !== 'overheat',
  )
  const spentParts = entries.reduce(
    (total, e) =>
      total +
      (e.type === 'RESOURCE_CHANGED' && e.resource === 'parts'
        ? Math.max(0, Number(e.before) - Number(e.after))
        : 0),
    0,
  )
  const opening = entries.find((e) => e.type === 'OPENING_CHANGED' && e.after && e.cardId === 'BA03')
  const beaker = entries.find((e) => e.type === 'BEAKER_CHANGED' && e.before > e.after && e.cardId)
  const stand = entries.find((e) => e.type === 'STAND_CHANGED')
  const split = entries.find((e) => e.type === 'SPLIT')
  const dust = entries.findLast((e) => e.type === 'DUST' && e.status !== 'applied')
  const id =
    action.type === 'CARD_PLAYED'
      ? action.cardId
      : action.type === 'ENEMY_ACTED'
        ? action.move
        : action.type === 'TRIGGERED'
          ? action.cause
          : 'nextBlock'
  const firstHit = hits[0]?.hit ?? 1
  const actor =
    action.type === 'ENEMY_ACTED' &&
    isAscentRuleset(before.ruleset) &&
    before.enemies.find((e) => e.instanceId === action.source)
  const heavy = actor
    ? firstHit === 1 && !!hits.length && currentIntent(before, actor).heavy
    : hits.some(
        (e) =>
          e.raw > 0 &&
          (e.raw >= 25 ||
            e.condition > 1 ||
            id === 'rush' ||
            id === 'speed' ||
            id === 'spike' ||
            id === 'weakRush' ||
            (e.raw >= 20 && ['writing', 'explosion', 'drop', 'land'].includes(id))),
      )
  const timing =
    actor && firstHit === 1
      ? actor.id === 'math'
        ? visual.subjects.MA
        : actor.id === 'art'
          ? visual.subjects.AR
          : undefined
      : undefined
  const motion = actor ? motion07(actor.id) : undefined
  const first = firstHit === 1 ? motion : undefined
  const impact = first?.contactMs ?? timing?.contactMs ?? (heavy ? 190 : 105)
  const anticipation = first?.windupEndMs ?? timing?.anticipationMs ?? (heavy ? 90 : 55)
  const stroke: Stroke | undefined =
    id === 'milkFold'
      ? 'ring071'
      : id === 'milkStraw'
        ? 'pop071'
        : motion
          ? (motion.fx as Stroke)
          : id === 'poison'
            ? 'poison07'
            : id === 'resonance'
              ? 'resonance07'
              : (action.type === 'CARD_PLAYED' && subjectStroke(id)) ||
                (timing?.fx === 'chalk06' || timing?.fx === 'paint06'
                  ? timing.fx
                  : action.type === 'CARD_PLAYED'
                    ? id.includes('AR')
                      ? 'paint06'
                      : id.includes('MA')
                        ? 'chalk06'
                        : undefined
                    : undefined)
  const hold = before.festival
    ? Math.max(
        stroke ? durations[stroke] : 0,
        hits.some((h) => h.blocked && !h.damage) ? visual.fxDurationMs.seal06 : 0,
      )
    : 0
  const spacing = id === 'milkKick' ? milkMs.secondKick : gap
  const offset = (h: Hit) => (beat073({ id, hits }, h) - firstHit) * spacing
  const delay = Math.max(0, ...hits.map(offset))
  // Effects granted after a combo (e.g. R05) cannot play on its first beat.
  const preceding = block && entries.slice(0, entries.indexOf(block)).findLast((e) => e.type === 'DAMAGE')
  const guardAt = preceding
    ? impact + offset(preceding)
    : action.type === 'CARD_PLAYED' && action.mode === 'convert'
      ? 20
      : impact
  const duration =
    action.type === 'ENEMY_ACTED' && action.cancelled
      ? actor && actor.id === 'lastBell'
        ? durations.cancel07
        : 180
      : Math.max(
          (first?.recoverMs ?? timing?.returnMs ?? (heavy ? 520 : 240)) + (id === 'milkKick' ? 0 : delay),
          impact + delay + hold,
          ...hits
            .filter((h) => h.hpAfter === 0)
            .map(
              (h) =>
                impact +
                offset(h) +
                (before.enemies.find((e) => e.instanceId === h.target)?.id === 'milk071' ? milkMs.hurt : 45) +
                (motion07(before.enemies.find((e) => e.instanceId === h.target)?.id ?? '')?.exitMs ?? EXIT),
            ),
        )
  // A counter can split one enemy action into several cuts. Only the last
  // real contact may move the camera. A cancelled follow-up has no contact.
  const later =
    action.type === 'ENEMY_ACTED' &&
    events
      .slice(last)
      .some((e) => e.type === 'DAMAGE' && e.source === action.source && e.move === action.move)
  const shake =
    id !== 'burn' &&
    !later &&
    hits.some((h) => h.damage >= 15) &&
    hits.some((h) => h.damage > 0 && offset(h) === delay)
  return {
    action,
    entries,
    scrap,
    processed,
    brokenLink,
    mark,
    refund: entries.some((e) => e.type === 'ADVANCED' && e.effect === 'REFUND'),
    waived: entries.some((e) => e.type === 'ADVANCED' && e.effect === 'WAIVE'),
    id,
    split,
    dust: dust?.type === 'DUST' ? dust : undefined,
    start,
    end: start + duration,
    impact,
    anticipation,
    spacing,
    stroke,
    heavy,
    hits,
    firstHit,
    lastPart: !later,
    timing08:
      before.ruleset === runRuleset08 ||
      before.ruleset === runRuleset09 ||
      before.ruleset === 'run-0.9.1' ||
      before.ruleset === 'run-0.9.2' ||
      before.ruleset === 'run-0.9.3' ||
      before.ruleset === 'run-0.9.4',
    ...(before.lesson09 ? { lesson09: true } : {}),
    ...(actor ? { actingKind: actor.id } : {}),
    spentParts,
    shakeAt: shake ? delay : -Infinity,
    heat: heat?.type === 'RESOURCE_CHANGED' ? Number(heat.after) - Number(heat.before) : 0,
    cost: cost?.type === 'RESOURCE_CHANGED' ? Number(cost.before) - Number(cost.after) : 0,
    opening: opening?.target,
    note: note?.type === 'NOTE_CHANGED' ? note.after : undefined,
    beaker: beaker?.target,
    stand: stand?.type === 'STAND_CHANGED' ? stand : undefined,
    block,
    guardAt,
  }
}
export type Cut = ReturnType<typeof cutOf>

/** Schedule display snapshots and sound from already confirmed events only.
 * The clock can seek ahead without re-running combat or consuming RNG. */
export function storyboard(before: CombatState, input: readonly CombatEvent[], committed?: CombatState) {
  // Choice cards have one paid PLAY and a later confirmation. Anchor the
  // motion to the resolved damage / guard, without displaying a second play.
  const pending = before.festival?.pending
  const waiting = committed?.festival?.pending
  const deferred = before.lesson09?.pending?.kind === 'KO16' ? before.lesson09.source : undefined
  const resolved = deferred && input.find((e) => e.type === 'DAMAGE' && e.uid === deferred)
  const resume: EventOf<'CARD_PLAYED'> | undefined =
    deferred && resolved
      ? {
          type: 'CARD_PLAYED',
          source: 'student',
          uid: deferred,
          cardId: 'KO16',
          target: resolved.target,
        }
      : pending && ['HO06', 'SO07', 'HO19', 'HO20'].includes(pending.kind)
        ? {
            type: 'CARD_PLAYED',
            source: 'student',
            uid: pending.uid,
            cardId: pending.kind,
            target: pending.kind === 'HO20' ? 'all' : 'student',
          }
        : undefined
  const events = split(resume ? [resume, ...input] : input)
  const cuts: Cut[] = []
  const reactions: {
    kind: Stroke
    target: string
    start: number
    sheet?: Subject07
  }[] = []
  function reaction(
    kind: (typeof reactions)[number]['kind'],
    target: string,
    start: number,
    sheet?: Subject07,
  ) {
    reactions.push({ kind, target, start, sheet })
    duration = Math.max(duration, start + durations[kind])
  }
  const cues: Cue[] = []
  const activations: RelicCue[] = []
  const sparks = new Set<string>()
  const transfers: { uid: string; start: number; end: number; release: boolean }[] = []
  const display = structuredClone(before)
  const frames = new Map<number, CombatState>()
  let overheat092: number | undefined
  let cut: Cut | undefined
  let duration = 0,
    at = 0,
    earliestFrame = 0,
    nextHit = 1
  // A partial strike already contains both a shield and an HP layer.
  // Simultaneous targets may need distinct visual responses, not stacked
  // copies of those same two sounds.
  const played = new Set<string>()
  const simultaneous = (event: Hit) => {
    const c = cut
    if (!c) return []
    const beat = beat073(c, event)
    return c.hits.filter((h) => beat073(c, h) === beat)
  }
  const cue = (event: CombatEvent, key: SoundKey, at: number, scale = 0.85, breakGuard = false) => {
    const signature = [event.source, at, key].join('/')
    if (played.has(signature)) return
    played.add(signature)
    let timbre: Timbre | undefined
    if (cut && key.startsWith('launch.') && cut.action.type === 'CARD_PLAYED' && cut.hits.length) {
      if (cards073[cut.id] === 'melee') timbre = 'swing'
      else if (cut.id === 'SC05' || cut.id === 'AR04') timbre = 'shoot'
    }
    if (cut && (key === 'hit.hp' || key === 'guard.partial') && event.type === 'DAMAGE') {
      if (cut.timing08) {
        const loss = event.damage
        const last =
          cut.lastPart && beat073(cut, event) === Math.max(...cut.hits.map((h) => beat073(cut!, h)))
        const seal =
          facultyD(cut.actingKind ?? '') &&
          last &&
          loss > 0 &&
          (cut.heavy || cut.hits.length > 1 || loss >= 9)
        timbre = loss >= 25 ? 'crush' : loss >= 15 ? 'heavy08' : seal ? 'stampD' : 'pencil'
      } else if (cut.heavy || simultaneous(event).some((h) => h.damage && (!h.hpAfter || h.damage >= 15)))
        timbre = 'heavy'
      else if (cut.id === 'SC05' || cut.id === 'AR04') timbre = 'spark'
    }
    const id = [
      before.rev + 1,
      input.indexOf(event),
      event.source,
      event.target,
      'hit' in event ? event.hit : 0,
      key,
    ].join('/')
    cues.push({ at, key, id, scale, breakGuard, ...(timbre ? { timbre } : {}) })
  }
  for (const [i, event] of events.entries()) {
    const actor =
      event.target === 'student'
        ? display.student
        : display.enemies.find((e) => e.instanceId === event.target)
    const enemy = actor && 'instanceId' in actor ? actor : undefined
    if (
      event.type === 'CARD_PLAYED' &&
      ((waiting?.uid === event.uid && ['HO06', 'SO07', 'HO19', 'HO20'].includes(event.cardId)) ||
        (event.cardId === 'KO16' &&
          committed?.lesson09?.pending?.kind === 'KO16' &&
          committed.lesson09.source === event.uid))
    )
      continue
    if (starts(event, i, events)) {
      at = duration
      const gesture = socialRepeat(event, i, events) ?? event
      cut = cutOf(events, i, gesture, at, before)
      duration = cut.end
      cuts.push(cut)
      nextHit = cut.firstHit
      const key = launch(gesture, before)
      if (
        key &&
        (event.type !== 'ENEMY_ACTED' || (!event.cancelled && cut.hits.some((h) => h.raw > h.disrupted)))
      ) {
        cue(cut.hits[0] ?? event, key, at + cut.anticipation)
        const repeats = new Set<number>([cut.firstHit])
        for (const hit of cut.hits) {
          const beat = beat073(cut, hit)
          if (repeats.has(beat)) continue
          repeats.add(beat)
          cue(hit, key, at + cut.impact + (beat - cut.firstHit) * cut.spacing - 36)
        }
      }
      if (event.type === 'CARD_PLAYED' && event !== resume) {
        display.played.push(event.uid)
        if (display.student.plays !== undefined) display.student.plays++
        if (display.student.attacks !== undefined && cut.hits.length) display.student.attacks++
      }
    }
    const impact = cut ? cut.start + cut.impact : at
    switch (event.type) {
      case 'ADVANCED':
        if (display.dawn) {
          const d = display.dawn
          const time = Math.max(at, impact)
          if (event.effect === 'SLOT' && event.amount !== undefined) {
            at = time
            d.slots = event.amount % 3
          }
          if (event.effect === 'ORDER') {
            at = time
            if (!event.amount && d.order) reaction('cancel07', event.target, at)
            d.order = !!event.amount
          }
          if (event.amount !== undefined) {
            if (event.effect === 'LUNCH') d.lunch = event.amount
            if (event.effect === 'TRADE') d.trade = event.amount
            if (event.effect === 'TRUST') d.trust = event.amount
            if (event.effect === 'PROMISE' && d.promise) {
              d.promise.kept = event.amount === 2
              d.promise.broken = event.amount === 0
            }
            if (event.effect === 'PROMISE' && event.amount === 1) d.promise = committed?.dawn?.promise
          }
          if (event.effect === 'POISON' && enemy) {
            at = time
            enemy.poison = event.amount
            if (cut?.id !== 'poison' && cut?.id !== 'HI15' && event.amount)
              reaction('poison07', event.target, at)
          }
        }
        if (display.festival && committed?.festival) {
          if (event.effect === 'CROSS' && event.amount !== undefined) {
            // A mark is confirmed only after the last qualifying action. Keep
            // both current papers mounted until the stroke has completed.
            reaction(
              'mark06',
              event.target,
              Math.max(at, impact),
              (display.dawn ? subjects07 : subjects06)[event.amount],
            )
          } else if (event.effect === 'ECHO' && enemy) {
            enemy.echo = !!event.amount
            reaction('echo06', event.target, Math.max(at, impact))
          } else if (event.effect === 'SHEETS' && enemy) {
            if ((enemy.sheets ?? 0) > (event.amount ?? 0))
              reaction('paper06', event.target, Math.max(at, impact))
            enemy.sheets = event.amount
          } else if (event.effect === 'PAINT' && !cut && before.festival?.pending?.kind === 'AR07') {
            reaction('paint06', 'student', at)
          }
        }
        if (display.advanced) {
          // Only a resolved step can update grade marks and saved manuscripts.
          // No hover simulation or second evaluation of course rules.
          if (committed && isAscentRuleset(committed.ruleset)) {
            if (['WRITE', 'STORE', 'ERASE'].includes(event.effect)) {
              at = impact
              display.advanced.manuscript = committed.advanced?.manuscript
            }
            if (event.effect === 'REST') display.advanced.rest = committed.advanced?.rest
            if (event.effect === 'GRADE' && enemy) {
              const done = committed.enemies.find((e) => e.instanceId === enemy.instanceId)
              enemy.edited = done?.edited
              enemy.recordedKind = done?.recordedKind
              enemy.thirdKind = done?.thirdKind
            }
          }
          if (event.effect === 'BURN' && enemy && event.amount && event.uid) {
            at = impact
            enemy.burn = { amount: event.amount, uid: event.uid, turns: 2 }
          }
          if (event.effect === 'MACHINE' && display.advanced.machine) {
            if (event.amount) display.advanced.machine.stages = event.amount
            else delete display.advanced.machine
          }
          if (event.effect === 'SCRAP') display.advanced.scraps = event.amount
          if (event.effect === display.advanced.link) display.advanced.linkUsed = true
          if (
            (display.runConfig?.relics?.includes(event.effect) ||
              display.runConfig?.majorRelic === event.effect) &&
            !display.advanced.usedRelics.includes(event.effect)
          ) {
            const id = event.effect
            if (id === 'R54' && cut) at = impact + (nextHit - cut.firstHit) * cut.spacing
            display.advanced.usedRelics.push(id)
            if (id === 'R09' || id === 'R11' || id === 'R22') sparks.add(id)
            activations.push({ id, at, icon: true, target: sparks.has(id) ? undefined : 'student' })
          }
        }
        break
      case 'SPLIT':
        // The body owns its exit pose until the two live targets replace it.
        // Carry is part of the original hit and never gets a second contact.
        cue(event, 'split.pop', at + 145)
        at = duration
        earliestFrame = at
        display.enemies = display.enemies.flatMap((e) =>
          e.instanceId === event.target ? structuredClone(event.pieces) : [e],
        )
        break
      case 'DUST': {
        const chalk = display.enemies.find((e) => e.instanceId === event.source)
        if (chalk) {
          if (event.status === 'applied') delete chalk.dust
          else chalk.dust = event.status
        }
        break
      }
      case 'RED_LINE': {
        const paper = display.enemies.find((e) => e.instanceId === event.source)
        if (paper) {
          if (event.active) paper.marked = event.uid
          else delete paper.marked
        }
        break
      }
      case 'OPENING_CHANGED':
        if (enemy) enemy.openingTurns = event.after
        if (event.after > 0 && event.cardId === 'BA03') cue(event, 'status.opening', at)
        break
      case 'CHARGE_CHANGED':
        if (enemy) {
          enemy.chargeLoss = event.after
          enemy.weak = event.after >= event.threshold
        }
        break
      case 'LANDING':
        if (enemy) enemy.landing = event.amount
        break
      case 'REVISION':
        if (enemy) enemy.revision = event.success
        break
      case 'BEAKER_CHANGED':
        if (enemy) {
          enemy.beaker = event.after
          if (event.cardId) enemy.stamps = [...(enemy.stamps ?? []), event.cardId]
        }
        break
      case 'PROCESSED':
        if (event.amount > 0) at = impact
        display.cards[event.uid].processed = event.amount
        break
      case 'HELD':
        display.cards[event.uid].held = event.active
        break
      case 'DEVICE_CHANGED':
        if (!event.after) delete display.student[event.cause]
        else if (event.cause === 'chair' && display.student.chair) display.student.chair.stages = event.after
        break
      case 'STAND_CHANGED':
        if (event.after && !enemy)
          display.enemies.push({
            id: 'stand',
            instanceId: event.target,
            hp: event.after,
            maxHp: event.after,
            block: 0,
            index: 0,
            intent: null,
            fallen: false,
            disrupted: false,
          })
        break
      case 'NOTE_CHANGED':
        if (cut?.action.type === 'CARD_PLAYED' && !event.after) at = cut.end
        if (enemy) enemy.note = event.after
        break
      case 'PREPARED':
        if (cut && event.amount > 0) at = impact
        if (event.cause === 'counter' && display.advanced && event.cardId !== 'EN07') {
          const a = display.advanced
          const pending = { uid: event.uid, amount: event.amount }
          if (event.cardId === 'EN10') a.thorns = pending
          if (event.cardId === 'EN16') a.counterFull = pending
          if (event.cardId === 'EN20')
            a.dodgeCounter = { ...pending, remaining: a.dodgeCounter?.remaining ?? 2 }
          if (event.cardId === 'TE_PE') {
            if (event.amount) a.spring = pending
            else delete a.spring
          }
          break
        }
        if (!event.amount) delete display.student[event.cause]
        else if (event.cause === 'reserve')
          display.student.reserve = { uid: event.uid, target: event.target, cap: event.amount }
        else if (event.cause === 'chair')
          display.student.chair = { uid: event.uid, amount: event.amount, stages: 2 }
        else display.student[event.cause] = { uid: event.uid, amount: event.amount }
        break
      case 'RESOURCE_CHANGED':
        // Residual heat is a separate HP event before enemies act. It cannot
        // inherit a previous card's contact, camera, hit pause or sound.
        if (event.source === 'overheat' && event.resource === 'hp') {
          cut = undefined
          at = earliestFrame = overheat092 = duration
          duration += 180
        }
        if (cut && event.source !== 'student' && event.target === 'student')
          at = impact + (nextHit - cut.firstHit) * cut.spacing
        if (cut?.action.type === 'CARD_PLAYED') {
          if (cut.action.mode === 'convert' && event.resource === 'block') at = cut.start + 55
          if (
            (event.resource === 'primed' && event.after) ||
            event.resource === 'momentum' ||
            event.resource === 'parts'
          )
            at = impact
        }
        if (actor) Object.assign(actor, { [event.resource]: event.after })
        break
      case 'BLOCK_GAINED':
        if (cut) at = Math.max(earliestFrame, cut.start + cut.guardAt)
        if (event.amount > 0) cue(event, 'guard.gain', at)
        if (actor) actor.block = event.after
        break
      case 'DAMAGE': {
        const beat = cut ? beat073(cut, event) : event.hit
        if (cut) at = impact + (beat - cut.firstHit) * cut.spacing
        earliestFrame = Math.max(earliestFrame, at)
        nextHit = beat + 1
        if (display.exam09?.pending && event.source === display.exam09.teacher && event.move === 'grade')
          display.exam09.shownHits = event.hit
        if (actor) {
          actor.hp = event.hpAfter
          actor.block = event.blockAfter
        }
        if (display.dawn && enemy && event.damage && event.cause !== 'resonance') {
          const d = display.dawn
          if (enemy.id === 'lastBell') d.loss += event.damage
          if (enemy.id === 'principal' && d.radio) {
            if (d.loss < 12 && d.loss + event.damage >= 12) reaction('cancel07', event.target, at)
            d.loss += event.damage
          }
          if (enemy.id === 'gradCamera' && !d.soloSince && display.turn % 3 === 1) {
            if (d.loss < 14 && d.loss + event.damage >= 14) reaction('cancel07', event.target, at)
            d.loss += event.damage
            if (d.loss >= 14) d.flashBroken = true
          }
        }
        if (display.dawn && event.cause === 'resonance') {
          display.dawn.slots = 0
          display.dawn.cancel = true
        }
        if (enemy?.burn && event.cause === 'burn') {
          if (!enemy.hp || event.cardId === 'SC20' || enemy.burn.turns <= 1) delete enemy.burn
          else enemy.burn.turns--
        }
        if (display.advanced && event.cause === 'counter') {
          const a = display.advanced
          if (event.cardId === 'EN20' && a.dodgeCounter && !--a.dodgeCounter.remaining) delete a.dodgeCounter
          if (event.cardId === 'EN16') delete a.counterFull
        }
        if (enemy && !enemy.hp) enemy.intent = null
        if (event.move === 'rush' || event.move === 'weakRush') {
          const scooter = display.enemies.find((e) => e.instanceId === event.source)
          if (scooter) scooter.fallen = !event.damage
        }
        if (event.relicId && sparks.has(event.relicId))
          activations.push({ at, id: event.relicId, icon: false, target: event.target })
        if (event.direct && sparks.delete('R22'))
          activations.push({ at, id: 'R22', icon: false, target: event.target })
        const key = verdict(event)
        const group = simultaneous(event)
        const scale = group.some((h) => h.target !== event.target) ? 0.62 : cut?.heavy ? 1 : 0.85
        const combined =
          (key === 'guard.full' || key === 'hit.hp') && group.some((h) => verdict(h) === 'guard.partial')
        if (cut?.timing08) {
          const strongest = group.reduce(
            (a, b) => (b.damage > a.damage || (!a.damage && !verdict(a)) ? b : a),
            group[0],
          )
          if (key && event === strongest)
            cue(event, key, at, Math.min(1, 0.65 + event.damage * 0.015), !event.blockAfter)
        } else if (key && !combined) cue(event, key, at, scale, !event.blockAfter)
        if (!event.hpAfter && event.damage && enemy?.id !== 'candy') cue(event, 'ko', at + 45, scale)
        break
      }
      case 'INTENT_CHANGED':
        if (!event.cardId) at = duration
        if (enemy) {
          enemy.intent = event.after
          enemy.disrupted = event.disrupted
        }
        break
      case 'CARD_MOVED': {
        if (event.to === 'hand' && cut?.action.type === 'CARD_PLAYED') at = Math.max(at, impact)
        if (event.to === 'confiscated' || event.from === 'confiscated') {
          const release = event.from === 'confiscated'
          display.confiscated ??= []
          at = duration
          duration += 180
          transfers.push({ uid: event.uid, start: at, end: duration, release })
          cue(event, release ? 'clip.open' : 'clip.close', release ? at : duration - 28)
        }
        const pile = display[event.from]!,
          index = pile.indexOf(event.uid)
        if (index >= 0) pile.splice(index, 1)
        display[event.to]!.push(event.uid)
        break
      }
      case 'TURN_CHANGED':
        at = duration
        display.turn = event.after
        display.played = []
        if (committed && isAscentRuleset(committed.ruleset)) {
          display.student.attacks = 0
          display.advanced = committed.advanced
          if (committed.festival) display.festival = committed.festival
          if (committed.dawn) display.dawn = structuredClone(committed.dawn)
          if (committed.lesson09) display.lesson09 = structuredClone(committed.lesson09)
          if (committed.exam09) display.exam09 = structuredClone(committed.exam09)
        }
        if (display.student.plays !== undefined) display.student.plays = 0
        break
      default:
        continue
    }
    // A cumulative snapshot already includes every previous HP change.
    // Never write that state over an earlier contact or a pre-split roster.
    frames.set(Math.max(earliestFrame, at), structuredClone(display))
  }
  if (before.gifts091 && committed?.gifts091) {
    const first = cuts.find((c) => c.hits.length) ?? cuts[0]
    const at = first ? first.start + first.impact : 0
    const fired = Object.entries(committed.gifts091.last)
      .filter(([, rev]) => rev === committed.rev)
      .map(([id]) => id)
    const sound = fired.some((id) => !before.gifts091?.counts[id])
    if (sound && input.length) cue(input[0], 'clip.open', at, 0.45)
    for (const id of fired)
      if (!activations.some((a) => a.id === id && a.icon)) activations.push({ id, at, icon: true })
  }
  return {
    cuts,
    overheat092,
    reactions,
    duration,
    transfers,
    activations: activations.sort((a, b) => a.at - b.at),
    cues: cues.sort((a, b) => a.at - b.at),
    frames: [...frames.entries()].sort(([a], [b]) => a - b),
  }
}
