import { relicRoll094 } from './weights094'
import { row093 } from '../content/cards093'
import { row092 } from '../content/cards092'
import { is091 } from './types'
import { normal091, relicSubject091 } from './eligibility091'
import rules071 from '../data071/rarity071.json'
import { roll05, sample05 } from './map05'
import { build05, older05, partner05, pool05, relicPool05 } from './pool05'
import { expose } from './profile'
import { olderFourth, tier092 } from './reward06'
import { is09, type Run09 } from './types'
import { promote09, weights09 } from './loot09'
import type { Offer, Room05, RunStory, Subject07 } from './types'
type Source = keyof typeof rules071.weights
type Slot = string | string[] | { fixed: string }
type Candidate = {
  id: string
  subject: string
  rarity: string
  build?: string
  unlocked?: boolean
  type?: string
  temporary?: boolean
  copiedFrom?: string
}
type Request = {
  rev09?: { state: Run09; bonus: () => number }
  source: Source
  slots: Slot[]
  pool: Candidate[]
  rolls: number[]
  picks: number[]
  guaranteeRoll?: number
  rareDrought?: number
  legendaryMiss?: number
  priority?: string[]
  previous?: string[]
  held?: string[]
  fallbackSubjects?: string[]
}

// Adapted from the kit's reference/loot071. Only this pure part sees raw rolls.
function checkLoot071(x: unknown, msg: string): asserts x {
  if (!x) throw new RangeError(msg)
}
function validRoll071(n: number) {
  checkLoot071(Number.isInteger(n) && n >= 0 && n < 10000, 'loot roll')
  return n
}
function index071(n: number, length: number) {
  return Math.floor((validRoll071(n) * length) / 10000)
}

export function weights071(source: Source, legendaryMiss = 0) {
  const cfg = rules071.legendary
  checkLoot071(Object.hasOwn(rules071.weights, source), 'loot source')
  checkLoot071(Number.isSafeInteger(legendaryMiss) && legendaryMiss >= 0, 'legendaryMiss')
  const w = rules071.weights[source].slice()
  const extra =
    source === 'shop'
      ? 0
      : Math.min(
          cfg.capPercentPoints,
          Math.max(0, legendaryMiss - cfg.firstMissCount + 1) * cfg.stepPercentPoints,
        )
  w[0] -= extra
  w[3] += extra
  return w
}

export function grade071(source: Source, legendaryMiss: number, roll: number, guaranteed = false) {
  let r = validRoll071(roll)
  const weights = weights071(source, legendaryMiss)
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i] * 100
    if (r < 0) return rules071.tiers[guaranteed && source !== 'shop' && i < 2 ? 2 : i]
  }
  throw new Error('loot total')
}

// slots: course code, array of codes for a mixed shop slot, or {fixed: id}.
// pool: adapter-approved, unlocked and playable single-course card prototypes.
// Every roll input belongs to a specific stream and slot in the original order.
// Host saves the result and updates counters ONCE on first display, before skip.
export function offer071({
  rev09,
  source,
  slots,
  pool,
  rolls,
  picks,
  guaranteeRoll = 0,
  rareDrought = 0,
  legendaryMiss = 0,
  priority = [],
  previous = [],
  held = [],
  fallbackSubjects = [],
}: Request) {
  weights071(source, legendaryMiss)
  checkLoot071(Number.isSafeInteger(rareDrought) && rareDrought >= 0, 'rareDrought')
  checkLoot071(
    Array.isArray(slots) &&
      slots.length > 0 &&
      slots.length <= 3 &&
      rolls?.length === slots.length &&
      picks?.length === slots.length,
    'loot slots',
  )
  validRoll071(guaranteeRoll)
  for (const n of [...rolls, ...picks]) validRoll071(n)
  const tiers = rules071.tiers
  const byId = new Map<string, Candidate>()
  for (const c of pool) {
    checkLoot071(
      c &&
        typeof c.id === 'string' &&
        c.id &&
        typeof c.subject === 'string' &&
        c.subject &&
        tiers.includes(c.rarity) &&
        !byId.has(c.id) &&
        c.unlocked !== false &&
        (!c.type || c.type === 'subject') &&
        !c.temporary &&
        !c.copiedFrom,
      'invalid loot pool',
    )
    byId.set(c.id, c)
  }
  const fixed = slots.map((x) => (typeof x === 'object' && !Array.isArray(x) ? x.fixed : null))
  const used = new Set<string>()
  const codes = slots.map((x) => {
    if (typeof x === 'object' && !Array.isArray(x)) {
      checkLoot071(byId.has(x.fixed) && !used.has(x.fixed), 'invalid fixed slot')
      used.add(x.fixed)
      return []
    }
    const courses = Array.isArray(x) ? x : [x]
    checkLoot071(courses.length && courses.every((c) => typeof c === 'string' && c), 'invalid course')
    return courses
  })
  const combat = source !== 'shop' && !used.size
  const ordered = [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const available = (group: string[]) => ordered.filter((c) => group.includes(c.subject) && !used.has(c.id))
  const primary = codes.map(available)
  const rareSlots = primary.flatMap((group, i) => (group.some((c) => c.rarity === tiers[2]) ? [i] : []))
  const canLegend = primary.some((group) => group.some((c) => c.rarity === tiers[3]))
  const guaranteeIndex =
    !rev09 && combat && rareDrought >= rules071.rare.maxCount && rareSlots.length
      ? rareSlots[index071(guaranteeRoll, rareSlots.length)]
      : -1
  const misses = combat ? legendaryMiss : 0
  const sampled = slots.map((_, i) => {
    if (fixed[i] != null) return null
    if (!rev09) return grade071(source, misses, rolls[i])
    const w = weights09(
      source,
      i,
      combat ? rareDrought : 0,
      misses,
      rareSlots.includes(i),
      primary[i].some((c) => c.rarity === tiers[3]),
    )
    let roll = rolls[i]
    return tiers[w.findIndex((weight) => (roll -= weight) < 0)]
  })
  let priorityUsed = false
  const cards: string[] = []
  const actual = []
  for (let i = 0; i < slots.length; i++) {
    const reserved = fixed[i]
    let card = reserved ? byId.get(reserved) : undefined
    if (!card) {
      const forced = i === guaranteeIndex && available(codes[i]).some((c) => c.rarity === tiers[2])
      const desired = forced ? Math.max(2, tiers.indexOf(sampled[i]!)) : tiers.indexOf(sampled[i]!)
      let options: Candidate[] = []
      const groups = [codes[i], ...fallbackSubjects.filter((k) => !codes[i].includes(k)).map((k) => [k])]
      for (const group of groups) {
        const left = available(group)
        for (const idx of rules071.fallback[desired]) {
          options = left.filter((c) => c.rarity === tiers[idx])
          if (options.length) break
        }
        if (options.length) break
      }
      if (options.length) {
        const prefer = (fn: (c: Candidate) => boolean) => {
          const subset = options.filter(fn)
          if (subset.length) options = subset
        }
        const fresh = !priorityUsed && priority.find((id) => options.some((c) => c.id === id))
        if (fresh) prefer((c) => c.id === fresh)
        const first = byId.get(cards[0])
        if (i === 1 && first?.build && source !== 'shop' && options.every((c) => c.subject === first.subject))
          prefer((c) => !!c.build && c.build !== first.build)
        prefer((c) => !held.includes(c.id))
        prefer((c) => !previous.includes(c.id))
        card = options[index071(picks[i], options.length)]
      }
    }
    if (card) {
      used.add(card.id)
      if (priority.includes(card.id)) priorityUsed = true
    }
    cards.push(card?.id ?? 'VOUCHER-' + i)
    actual.push(card?.rarity ?? null)
  }
  let trialRoll094: number | undefined
  const trial09 =
    rev09 && combat && source === 'elite'
      ? promote09(rev09.state, cards, actual, () => (trialRoll094 = rev09.bonus()))
      : undefined
  const shownLegend = actual.includes(tiers[3])
  const shownRare = shownLegend || actual.includes(tiers[2])
  const next = (n: number, shown: boolean, possible: boolean, cap: number) =>
    !combat ? n : shown ? 0 : possible ? Math.min(cap, n + 1) : n
  return {
    cards,
    tiers: actual,
    sampled,
    ...(trial09 ? { trial09 } : {}),
    ...(rev09?.state.ruleset === 'run-0.9.4' && trialRoll094 !== undefined ? { trialRoll094 } : {}),
    guaranteeIndex,
    rareDrought: next(rareDrought, shownRare, rareSlots.length > 0, rev09 ? 7 : rules071.rare.maxCount),
    legendaryMiss: next(legendaryMiss, shownLegend, canLegend, rev09 ? 11 : rules071.legendary.maxCount),
  }
}

function draw(s: RunStory, source: Source, slots: Slot[], key: string) {
  const roll = (stream: string, i: number) => roll05(s, '071/' + key + '/' + stream, i, 10000)
  const pool = s.enrolled.flatMap((subject) =>
    pool05(s, subject).map((id) => ({
      id,
      subject,
      rarity: tier092(s, id),
      build:
        (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && row093[id]
          ? row093[id].track
          : (s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
              row092[id]
            ? row092[id].track
            : build05(id),
    })),
  )
  const proposal = offer071({
    rev09: is09(s) ? { state: s, bonus: () => roll05(s, '090/elite10/' + key, 0, 10000) } : undefined,
    source,
    slots,
    pool,
    rolls: slots.map((_, i) => roll('grade', i)),
    picks: slots.map((_, i) => roll('candidate', i)),
    guaranteeRoll: is09(s) ? 0 : roll('guarantee', 0),
    rareDrought: s.rareDrought,
    legendaryMiss: s.legendaryMiss,
    priority: s.remainingPriority,
    previous: s.rewards.at(-1)?.cards,
    held: s.deck.filter((c) => !c.temporary && !c.copiedFrom).map((c) => c.baseId ?? c.id),
    fallbackSubjects: s.stage === 5 ? s.enrolled : [],
  })
  s.rareDrought = proposal.rareDrought
  s.legendaryMiss = proposal.legendaryMiss
  return proposal
}

function combatSlots(s: RunStory): Slot[] {
  if (s.stage === 5) {
    const rest = s.enrolled.filter((k) => k !== s.major)
    const secondary = rest[s.primaryCursor]
    s.primaryCursor = (s.primaryCursor + 1) % rest.length
    s.olderOffers.push(secondary)
    return [s.major!, s.major!, secondary]
  }
  if (s.stage === 4) return [...s.teachers, olderFourth(s) ?? s.enrolled[s.olderCursor]]
  const current = s.currentTeacher!
  const other = s.stage === 1 ? current : (older05(s) ?? s.enrolled[0])
  if (s.stage !== 1) s.olderOffers.push(other)
  const slots: Slot[] = [current, current, other]
  if (!s.rewards.some((r) => r.period > (s.stage - 1) * 20)) {
    const pool = pool05(s, current)
    const partner = partner05(s)
    const fallback =
      s.remainingPriority.find((id) => pool.includes(id)) ?? sample05(s, '071/opening', pool, 1)[0]
    const opening = partner && pool.includes(partner) ? partner : fallback
    if (opening) slots[0] = { fixed: opening }
  }
  return slots
}

export function reward071(s: RunStory, elite: boolean): Offer {
  const source = elite ? 'elite' : 'normal'
  const key = s.visitId + '-' + source
  if (s.offer?.key === key) return s.offer
  let slots = combatSlots(s)
  if (is091(s) && s.relics.includes('B08') && slots.length === 3) {
    const first = s.stage === 4 ? s.teacherCursor091++ % 2 : 0
    slots = [slots[first], slots[2]]
  }
  const proposal = draw(s, source, slots, key)
  const order = sample05(
    s,
    '071/' + key + '/display',
    slots.map((_, i) => i),
    slots.length,
  )
  const offer = {
    key,
    id: key,
    period: s.floor,
    cards: order.map((i) => proposal.cards[i]),
    tiers: order.map((i) => proposal.tiers[i]),
    ...(proposal.trial09 ? { trial09: proposal.trial09 } : {}),
    ...(proposal.trialRoll094 !== undefined ? { trialRoll094: proposal.trialRoll094 } : {}),
  }
  if (is09(s)) s.offer = offer
  return offer
}

export function shop071(s: RunStory, r: Room05) {
  const key = s.visitId + '-shop'
  if (r.key === key) return
  const first = s.stage === 5 ? s.major! : s.stage === 4 ? s.teachers : s.currentTeacher!
  const { cards, tiers } = draw(s, 'shop', [first, s.enrolled], key)
  expose(s, cards)
  r.key = key
  r.tiers = tiers
  r.stock = [...cards, 'bread', 'removal']
  r.sold.push(...cards.filter((id) => id.startsWith('VOUCHER-')))
}

type Relic = { id: string; subject?: Subject07; relevant: boolean }
// relicPool05 has already checked ownership, unlock, enrollment and trigger feasibility.
const subjects: Subject07[] = ['EN', 'SC', 'TE', 'PE', 'KO', 'MU', 'MA', 'AR', 'HI', 'HO', 'ET', 'SO']
function relicSubject(id: string) {
  const n = Number(id.slice(1))
  return n >= 7 && n <= 18
    ? subjects[Math.floor((n - 7) / 3)]
    : n >= 25
      ? subjects[4 + Math.floor((n - 25) / 3)]
      : undefined
}
export function eliteRelics071(
  pool: Relic[],
  previous: string[],
  held: string[],
  rolls: [number, number],
  modern = false,
) {
  let left = pool
    .filter(
      (r) => (modern ? normal091(r.id) : /^R(0[1-9]|[1-3][0-9]|4[0-8])$/.test(r.id)) && !held.includes(r.id),
    )
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const picked: Relic[] = []
  for (const roll of rolls) {
    if (!left.length) break
    let options = left
    const prefer = (f: (row: Relic) => boolean) => {
      const matching = options.filter(f)
      if (matching.length) options = matching
    }
    prefer((row) => !previous.includes(row.id))
    if (!picked.length) prefer((row) => row.relevant)
    else if (picked[0].subject) prefer((row) => !!row.subject && row.subject !== picked[0].subject)
    const winner = options.some((x) => ['R78', 'R79', 'R80'].includes(x.id))
      ? relicRoll094(
          options,
          (r) => r.id,
          (n) => index071(roll, n),
        )
      : options[index071(roll, options.length)]
    picked.push(winner)
    left = left.filter((row) => row.id !== winner.id)
  }
  return picked.map((row) => row.id)
}
export function elite071(s: RunStory) {
  const rows = relicPool05(s).map((id) => {
    const subject = is091(s) ? relicSubject091(id) : relicSubject(id)
    return { id, subject, relevant: !!subject && (subject === s.major || s.enrolled.includes(subject)) }
  })
  const roll = (i: number) => roll05(s, '071/' + s.visitId + '/elite-relic', i, 10000)
  const shown = eliteRelics071(rows, s.previousElite, s.relics, [roll(0), roll(1)], is091(s))
  s.previousElite = [...shown]
  return shown
}
