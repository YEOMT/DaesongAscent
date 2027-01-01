import { exhaust094, regular094 } from '../content/cards094'
import { effectiveCard } from '../content'
import { catalog093, exhaust093, row093, regular093 } from '../content/cards093'
import { risk093 } from '../data093/progression093.json'
export const producer093 = new Set([
  'HI01',
  'HI02',
  'HI03',
  'HI07',
  'HI09',
  'HI10',
  'HI11',
  'HI15',
  'HI16',
  'HI18',
])
export const single093 = (id: string) =>
  !['KO04', 'KO16', 'KO19', 'MA18', 'SC13', 'SC19', 'TE02', 'HI_MU', 'PE_MU'].includes(id)
import { row092 } from '../content/cards092'
import catalogue from '../data09/cards.json'
import type { RunCard } from '../core'
import type { Run09, Subject07 } from './types'

const cards: Record<string, (typeof catalogue)[keyof typeof catalogue]> = catalogue
const mixed = new Set(['MU19', 'ET19', 'SO11', 'SO16', 'SO17', 'SO19'])
const multi = new Set(['HI11', 'HI13', 'HI18', 'AR08', 'MU07'])
const basicCosts: Record<string, number> = { BA01: 2, BA02: 2, BA03: 1 }
const health: Record<string, number> = {
  SC01: 6,
  SC02: 3,
  SC03: 2,
  SC04: 3,
  SC05: 2,
  SC08: 4,
  SC09: 2,
  SC11: 2,
  SC12: 10,
  SC13: 4,
  SC14: 2,
  SC16: 3,
  SC18: 4,
  SC19: 3,
  SC20: 6,
}
const pairs = Object.values(catalogue).filter((c) => c.risk)
export function riskPair09(k: Subject07, revised = false) {
  const slots = Object.entries(risk093).filter(([id]) => id.startsWith(k))
  if (revised && slots.length)
    return { high: slots.find(([, r]) => r === '고급')![0], rare: slots.find(([, r]) => r === '희귀')![0] }
  const pick = (grade: string) => pairs.find((c) => c.id.startsWith(k) && c.risk === grade)!.id
  return { high: pick('고급'), rare: pick('희귀') }
}
export const isTrial09 = (c: RunCard) => typeof c.source === 'string' && c.source.startsWith('trial09/')

// Evaluate permanent physical cards, including copies that are still in this
// deck. Never assume that the player took an offered partner or a relic.
const minimumHeat092 = (id: string) =>
  id === 'SC12' ? 3 : id === 'SC07' || id === 'SC19' ? 2 : hasHeatCost(id) ? 1 : 0

// Maximum attainable heat, not heat paid. A single +1 each turn merely
// replaces natural cooling. R10 only fires after a legal first science play.
export function supply092(live: readonly RunCard[], warmer: boolean) {
  let repeat = 0,
    once = 0,
    canStart = false,
    experiment = false
  for (const { id, upgrade } of live) {
    if (!row092[id] || !id.startsWith('SC')) continue
    if (!minimumHeat092(id) && id !== 'SC06') canStart = true
    if (id === 'SC01' || id === 'SC04') repeat++
    if (id === 'SC05' || id === 'SC11' || id === 'SC13') repeat += 2
    if (id === 'SC03') once += 2 + upgrade
    if (id === 'SC16') once += 2
    if (id === 'SC18') once += 3
    if (id === 'SC06') experiment = true
  }
  if (repeat >= 2) return 5
  const high = repeat + once + Number(warmer && canStart)
  return Math.min(5, high + (experiment ? Math.max(0, Math.min(3, high) - 1) + repeat : 0))
}
function sources(
  deck: readonly RunCard[],
  hp: number,
  relics: string[],
  modern = false,
  revised = false,
  latest = false,
) {
  const live = deck.filter(
    (c) =>
      !c.temporary &&
      (c.type === 'subject' || c.type === 'basic' || (revised && c.type === 'fusion')) &&
      hp > ((modern ? row092[c.id]?.hpCost : undefined) ?? health[c.id] ?? 0),
  )
  const ids = new Set(live.map((c) => c.id))
  const has = (...list: string[]) => list.some((id) => ids.has(id))
  const basic = live.filter((c) => c.type === 'basic').length
  const costs = live.map(
    (c) =>
      (latest ? effectiveCard(c.id, c.upgrade, undefined, 'run-0.9.4').cost : undefined) ??
      (revised && c.type === 'fusion' ? effectiveCard(c.id, 0, undefined, 'run-0.9.3').cost : undefined) ??
      (revised && catalog093[c.id] ? regular093(c.id, c.upgrade).cost : undefined) ??
      (modern && row092[c.id] ? (c.upgrade ? row092[c.id].upgradeCost : row092[c.id].cost) : undefined) ??
      cards[c.id]?.cost ??
      basicCosts[c.id],
  )
  const pen = has('BA01', 'BA03')
  const poison = revised
    ? live.some((c) => producer093.has(c.id))
    : has('HI01', 'HI02', 'HI03', 'HI07', 'HI15', 'HI16')
  const capacity = modern ? supply092(live, relics.includes('R10')) : 0
  const heat = modern
    ? capacity > 0
    : has('SC01', 'SC03', 'SC04', 'SC05', 'SC11', 'SC13') || relics.includes('R10')
  const pay = modern
    ? live.some((c) => row092[c.id]?.hpCost && minimumHeat092(c.id) <= capacity)
    : live.some((c) => health[c.id] && (!hasHeatCost(c.id) || heat))
  const momentum =
    !revised &&
    (has('PE01', 'PE05', 'PE09', 'PE11', 'PE12') || (pen && has('PE10')) || relics.includes('R16'))
  const parts =
    has('TE16') ||
    (basic > 0 && has('TE01', 'TE11', 'TE17')) ||
    relics.includes('R13') ||
    (has('TE02') && has('TE07'))
  const installed = has('TE02') || (parts && has('TE03', 'TE04', 'TE06', 'TE08', 'TE12', 'TE14'))
  const modified =
    (basic > 0 && has('TE05', 'TE19')) ||
    (has('BA02') && has('TE13')) ||
    (parts && has('BA01') && has('TE15'))
  const pigment = ['AR01', 'AR02', 'AR03', 'AR09', 'AR11', 'AR15', 'AR16'].filter((id) => ids.has(id)).length
  const lunch = has('HO01', 'HO19')
  const promise = has('ET01', 'ET03', 'ET07', 'ET08', 'ET11', 'ET15', 'ET20') || (basic > 0 && has('ET02'))
  const trust = promise || has('ET12')
  const direct =
    (revised && has('EN12', 'PE03', 'PE07')) ||
    has('BA02', 'KO02', 'KO05', 'KO07', 'MA10', 'EN07', 'EN09', 'ET12') ||
    (momentum && has('PE07'))
  const guard = direct || has('EN04', 'EN05', 'EN15', 'EN17') || (parts && has('TE03', 'TE06'))
  const counter = (guard && has('EN01', 'EN10', 'EN13', 'EN16')) || has('EN20')
  const discard =
    has('KO03', 'KO07', 'KO12', 'KO16', modern ? 'SO07' : 'SO03', 'SO10') ||
    (basic > 0 &&
      has('TE01', 'TE11', 'TE17', 'AR19', 'MU06', 'HO08', 'SO01', 'SO06', modern ? 'SO15' : 'SO07'))
  const mathHit = has('MA01', 'MA02', 'MA05', 'MA06', 'MA11', 'MA13', 'MA14', 'MA16', 'MA19', 'MA20')
  const directCards = revised
    ? live.filter((c) => {
        if (c.type === 'basic') return c.id !== 'BA02'
        if (c.type === 'fusion')
          return ['ATTACK', 'BY_MODE'].includes(effectiveCard(c.id, 0, undefined, 'run-0.9.3').kind)
        if (c.id === 'KO05') return direct
        if (c.id === 'HI14') return poison
        if (c.subject === 'SC' && minimumHeat092(c.id) > capacity) return false
        if (c.subject === 'EN' && !guard) return false
        return (latest ? regular094 : regular093)(c.id, c.upgrade).kind === 'ATTACK'
      })
    : []
  const single = revised
    ? directCards.some(
        (c) =>
          single093(c.id) &&
          (c.type === 'basic' ||
            c.id === 'KO05' ||
            c.id === 'EN_PE' ||
            effectiveCard(c.id, c.upgrade, undefined, 'run-0.9.3').target === 'one'),
      )
    : pen ||
      mathHit ||
      has(
        'KO01',
        'KO16',
        'KO19',
        'PE03',
        'PE06',
        'PE14',
        'PE15',
        'PE17',
        'PE19',
        'SC01',
        'SC04',
        'SC08',
        'SC09',
        'SC11',
      )
  const attack = revised
    ? directCards.length > 0
    : single ||
      has('KO04', 'SC13', 'MA18') ||
      (direct && has('EN03', 'EN06', 'EN18')) ||
      (momentum && has('PE04', 'PE08', 'PE18', 'PE20'))
  const draw =
    has(
      'KO01',
      'KO02',
      'KO03',
      'KO08',
      'KO09',
      'KO10',
      'KO11',
      'KO12',
      'KO13',
      'KO14',
      'KO17',
      ...(revised ? ['KO05', 'HI01'] : ['KO19']),
      'KO20',
      'TE16',
      'MU12',
      'MU13',
      ...(modern ? ['SO01', 'SO04', 'SO14'] : ['SO08']),
    ) ||
    (relics.includes('R20') && basic > 0)
  // Only real courses count towards a transition. A mixed-only card cannot
  // bootstrap the presence of the other course it needs.
  const singles = live.filter(
    (c) => c.type === 'subject' && c.subject && (!mixed.has(c.id) || (modern && c.subject === 'SO')),
  )
  const trade = modern
    ? has('SO10') ||
      (basic > 0 && has('SO01')) ||
      (relics.includes('R70') && has('SO15', 'SC17', 'HO15', 'SO13') && costs.some((c) => c >= 2))
    : has('SO10', 'SO12', 'SO15') || (basic > 0 && has('SO01', 'SO05')) || (basic >= 2 && has('SO07'))
  return {
    live,
    directCards,
    has,
    basic,
    costs,
    pen,
    poison,
    heat,
    capacity,
    pay,
    momentum,
    parts,
    installed,
    modified,
    pigment,
    lunch,
    promise,
    trust,
    direct,
    guard,
    counter,
    discard,
    mathHit,
    single,
    attack,
    draw,
    singles,
    trade,
  }
}
const hasHeatCost = (id: string) => ['SC02', 'SC07', 'SC10', 'SC12', 'SC17', 'SC19', 'SC20'].includes(id)
type Sources = ReturnType<typeof sources>

function possible(s: Run09, id: string, d: Sources) {
  const {
    live,
    has,
    basic,
    costs,
    pen,
    poison,
    heat,
    pay,
    momentum,
    parts,
    installed,
    modified,
    pigment,
    lunch,
    promise,
    trust,
    direct,
    guard,
    counter,
    discard,
    mathHit,
    single,
    attack,
    draw,
  } = d
  if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
    if (id.startsWith('HI')) return producer093.has(id) || (poison && (id !== 'HI13' || s.floor < 99))
    if (id.startsWith('PE')) {
      switch (id) {
        case 'PE03':
          return attack
        case 'PE05':
          return single
        case 'PE13':
        case 'PE15':
          return d.directCards.some((c) => costs[live.indexOf(c)] > 0)
        case 'PE17':
          return d.directCards.some(
            (c) =>
              !c.copiedFrom &&
              !(s.ruleset === 'run-0.9.4' ? exhaust094 : exhaust093)(c.id) &&
              c.id !== 'PE08',
          )
        default:
          return true
      }
    }
    if (id === 'EN11') return has('EN04', 'EN08', 'EN20', 'PE12')
    if (id === 'EN19') return counter || (has('EN11') && has('EN04', 'EN08', 'PE12'))
    if (id === 'MA15') return live.filter((c) => c.id !== 'MA15').length >= 2
    if (id === 'MA17') return d.directCards.some((c) => costs[live.indexOf(c)] === 3)
    if (id === 'KO06') return discard
    if (row093[id]) return true
  }
  if ((s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && row092[id]) {
    if (s.hp <= row092[id].hpCost || minimumHeat092(id) > d.capacity) return false
    const voters = has('SO03', 'SO17', 'SO20')
    switch (id) {
      case 'SC06':
      case 'SC15':
        return heat
      case 'SC14':
        return pen
      case 'SC16':
        return (
          has('SC01', 'SC02', 'SC04', 'SC08', 'SC09', 'SC10', 'SC11', 'SC13', 'SC19', 'SC20') ||
          (heat && has('SC12'))
        )
      case 'SC17':
        return live.some((c, i) => c.subject === 'SC' && costs[i] > 0 && minimumHeat092(c.id) < d.capacity)
      case 'SO02':
        return basic >= 2
      case 'SO04':
        return d.trade
      case 'SO07':
        return basic >= 1 || live.some((c) => c.type === 'subject' && c.subject !== 'SO')
      case 'SO08':
        return live.some(
          (c) =>
            !(s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
              ? (s.ruleset === 'run-0.9.4' ? exhaust094 : exhaust093)(c.id)
              : row092[c.id]?.exhaust) && costs[live.indexOf(c)] > 0,
        )
      case 'SO09':
        return basic >= 2 && live.length >= 3
      case 'SO10':
        return live.length >= 1
      case 'SO12':
        return costs.some((n) => n > 0)
      case 'SO13':
        return basic > 0 && live.some((c, i) => c.type === 'subject' && costs[i] > 0)
      case 'SO14':
        return live.length >= 2
      case 'SO15':
        return (
          basic > 0 &&
          live.some((c, i) => costs[i] > 0 && (c.type === 'basic' ? basic >= 2 : c.subject !== 'SO'))
        )
      case 'SO18':
        return voters && pen && has('BA02')
      case 'SO19':
        return discard
    }
    if (id.startsWith('SO')) return basic > 0
    return true
  }
  if (s.hp <= (health[id] ?? 0) || (hasHeatCost(id) && !heat)) return false
  if (multi.has(id) && s.floor >= 99) return false // 99F has the last pair of enemies
  switch (id) {
    case 'KO06':
    case 'HO09':
      return discard
    case 'KO09':
    case 'PE10':
    case 'MU07':
    case 'AR01':
    case 'AR11':
      return attack
    case 'KO10':
    case 'KO13':
      return live.length >= 3
    case 'KO18':
      return draw
    case 'MA03':
      return costs.includes(2)
    case 'MA08':
      return mathHit
    case 'MA09':
      return has('BA01', 'BA02')
    case 'MA17':
      return has('SC01', 'SC20', 'MA14', 'PE08', 'PE20', 'EN20')
    case 'MA18':
      return costs.length > new Set(costs).size
    case 'EN02':
    case 'EN12':
      return direct
    case 'EN01':
    case 'EN03':
    case 'EN06':
    case 'EN10':
    case 'EN13':
    case 'EN14':
    case 'EN16':
    case 'EN18':
      return guard
    case 'EN11':
      return has('EN04', 'EN08', 'EN20')
    case 'EN19':
      return counter || (has('EN11') && has('EN04', 'EN08'))
    case 'SC06':
      return pay
    case 'SC14':
      return pen
    case 'SC15':
      return heat && live.some((c) => hasHeatCost(c.id) || c.id === 'SC14')
    case 'SC16':
      return (
        has('SC01', 'SC04', 'SC08', 'SC09', 'SC11', 'SC13') ||
        (heat && has('SC02', 'SC10', 'SC12', 'SC19', 'SC20'))
      )
    case 'PE02':
      return momentum && single
    case 'PE04':
    case 'PE07':
    case 'PE13':
    case 'PE18':
    case 'PE20':
      return momentum
    case 'PE16':
      return has('PE04', 'PE15', 'PE20')
    case 'TE04':
      return parts && basic > 0
    case 'TE03':
    case 'TE06':
    case 'TE08':
    case 'TE12':
    case 'TE14':
      return parts
    case 'TE07':
    case 'TE09':
      return installed
    case 'TE10':
      return modified
    case 'TE13':
      return has('BA02')
    case 'TE15':
      return parts && has('BA01')
    case 'TE18':
    case 'TE20':
      return parts && installed
    case 'AR02':
      return single || poison
    case 'AR04':
    case 'AR05':
    case 'AR08':
    case 'AR14':
    case 'MU16':
      return single
    case 'AR06':
      return basic > 0 && pigment > 0
    case 'AR07':
    case 'AR18':
      return has('AR02', 'AR03', 'AR09', 'AR11', 'AR16') && (id === 'AR07' || basic > 0)
    case 'AR12':
      return basic > 0 && pigment >= 3
    case 'AR17':
    case 'AR20':
      return pigment > 0
    case 'MU06':
    case 'MU10':
      return basic >= 2
    case 'MU11':
    case 'MU20':
      return basic > 0 || attack || direct
    case 'HO04':
    case 'HO10':
    case 'HO11':
    case 'HO14':
      return lunch
    case 'HO05':
      return has('HO02', 'HO08', 'HO09', 'HO13', 'HO16') || (lunch && has('HO04', 'HO14'))
    case 'HO06':
      return has('HO03', 'HO18', 'HO20')
    case 'ET04':
      return trust && basic >= 2
    case 'ET06':
      return trust && basic > 0
    case 'ET05':
    case 'ET10':
    case 'ET14':
    case 'ET17':
      return trust
    case 'ET09':
      return d.singles.some((c) => d.singles.some((other) => other !== c && other.subject === c.subject))
    case 'ET13':
      return trust && direct
    case 'ET18':
      return promise
    case 'SO07':
      return basic >= 2
    case 'SO04':
    case 'SO09':
    case 'SO11':
    case 'SO13':
    case 'SO16':
    case 'SO17':
    case 'SO18':
    case 'SO19':
    case 'SO20':
      return d.trade
    case 'MA04':
    case 'TE01':
    case 'TE05':
    case 'TE11':
    case 'TE17':
    case 'TE19':
    case 'AR03':
    case 'AR09':
    case 'AR13':
    case 'AR15':
    case 'AR16':
    case 'AR19':
    case 'MU03':
    case 'MU04':
    case 'MU17':
    case 'HO07':
    case 'HO08':
    case 'HO12':
    case 'HO15':
    case 'HO17':
    case 'ET02':
    case 'SO01':
    case 'SO06':
    case 'SO12':
      return basic > 0
    default:
      return !id.startsWith('HI') || ['HI01', 'HI02', 'HI03', 'HI07', 'HI15', 'HI16'].includes(id) || poison
  }
}

export function availability(s: Run09, deck: RunCard[]) {
  const d = sources(
    deck,
    s.hp,
    s.relics,
    s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4',
    s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4',
    s.ruleset === 'run-0.9.4',
  )
  if (
    (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
    deck.some(
      (c) =>
        c.type === 'fusion' &&
        !c.temporary &&
        (c.id === 'HI_HO' ||
          c.id === 'HI_MA' ||
          (c.id === 'HI_SC' && d.heat) ||
          (c.id === 'HI_TE' && d.parts) ||
          (c.id === 'HI_AR' && d.has('AR01'))),
    )
  )
    d.poison = true
  if (
    s.ruleset === 'run-0.9.1' ||
    s.ruleset === 'run-0.9.2' ||
    s.ruleset === 'run-0.9.3' ||
    s.ruleset === 'run-0.9.4'
  ) {
    if (
      s.relics.includes('R62') &&
      d.heat &&
      d.live.some(
        (c) =>
          (hasHeatCost(c.id) || c.id === 'SC14') &&
          ((s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') ||
            (minimumHeat092(c.id) <= d.capacity && (c.id !== 'SC14' || d.pen))),
      )
    )
      d.poison = true
    if (s.relics.includes('B16')) d.discard = true
  }
  const usable = d.singles.filter((c) => s.enrolled.includes(c.subject!) && possible(s, c.id, d))
  const courses = new Set(usable.map((c) => c.subject))
  const multiple = s.stage > 1 && courses.size >= 2
  if (
    s.ruleset !== 'run-0.9.2' &&
    s.ruleset !== 'run-0.9.3' &&
    s.ruleset !== 'run-0.9.4' &&
    multiple &&
    d.has('SO08', 'SO05')
  )
    d.trade = true
  const ready = (id: string) => {
    if (!Object.hasOwn(cards, id)) return false
    const k = id.slice(0, 2) as Subject07
    if (!s.enrolled.includes(k) || !s.unlock08.subjects.includes(k)) return false
    if (
      mixed.has(id) &&
      !(
        (s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
        k === 'SO'
      ) &&
      (!multiple || !courses.has(k))
    )
      return false
    return possible(s, id, d)
  }
  return { d, multiple, usable, ready }
}
export const ready09 = (s: Run09, id: string, deck = s.deck) => availability(s, deck).ready(id)
export const eligible09 = (s: Run09, id: string, deck = s.deck) =>
  s.unlockedCardIds.includes(id) && ready09(s, id, deck)
export function pool09(s: Run09, k: Subject07, deck = s.deck) {
  const { ready } = availability(s, deck)
  return s.unlockedCardIds.filter((id) => id.startsWith(k) && ready(id))
}
export function trialOffer09(s: Run09, id: string) {
  const o = s.offer
  if (
    s.phase !== 'REWARD' ||
    s.stage !== 1 ||
    s.floor !== 10 ||
    s.encounter !== 'CAMPUS_TEAM' ||
    s.enrolled.length !== 1 ||
    s.currentTeacher !== s.enrolled[0] ||
    s.visitId !== s.runId + '-' + s.currentNode ||
    !s.graph[9].some((n) => n.id === s.currentNode && n.kind === 'elite') ||
    !o ||
    o.key !== s.visitId + '-elite' ||
    o.id !== o.key ||
    o.period !== 10 ||
    o.trial09 !== id ||
    !o.cards.includes(id) ||
    s.unlockedCardIds.includes(id)
  )
    return false
  return (
    Object.values(riskPair09(s.enrolled[0], s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')).includes(
      id,
    ) && ready09(s, id)
  )
}

export function validDeck09(deck: readonly RunCard[], revised = false) {
  return (
    deck.filter((c) => !c.temporary && (c.type === 'subject' || c.type === 'basic')).length >= 5 &&
    hasAttack09(deck, revised)
  )
}

export function hasAttack09(deck: readonly RunCard[], revised = false) {
  if (revised) {
    const d = sources(deck, 80, [], true, true)
    return d.attack || d.poison || d.has('TE02') || d.counter
  }
  const d = sources(deck, 80, [])
  return (
    d.pen ||
    d.has(
      'KO01',
      'KO04',
      'KO16',
      'MA01',
      'MA02',
      'MA05',
      'MA06',
      'MA11',
      'MA13',
      'MA16',
      'MA19',
      'PE03',
      'PE06',
      'PE14',
      'PE15',
      'PE17',
      'PE19',
      'TE02',
      'HI01',
      'HI02',
      'HI03',
      'HI16',
    ) ||
    (d.direct && d.has('KO05')) ||
    (d.guard && d.has('EN01', 'EN10', 'EN13', 'EN16'))
  )
}

const order: Subject07[] = ['EN', 'SC', 'TE', 'PE', 'KO', 'MU', 'MA', 'AR', 'HI', 'HO', 'ET', 'SO']
export function relicEligible09(s: Run09, id: string) {
  const n = Number(id.slice(1))
  const k =
    n >= 7 && n <= 18
      ? order[Math.floor((n - 7) / 3)]
      : n >= 25
        ? order[4 + Math.floor((n - 25) / 3)]
        : undefined
  if (k && !s.enrolled.includes(k)) return false
  const { d, multiple, usable } = availability(s, s.deck)
  const { has, heat, pay, parts, basic, attack, guard, poison, promise, trade } = d
  const spendHeat = heat && d.live.some((c) => hasHeatCost(c.id) || c.id === 'SC14')
  switch (id) {
    case 'R01':
    case 'R08':
      return guard
    case 'R02':
      return pay
    case 'R03':
    case 'R11':
      return spendHeat
    case 'R04':
      return parts && has('TE06', 'TE08', 'TE12', 'TE15', 'TE20')
    case 'R05':
      return d.momentum && has('PE04', 'PE07')
    case 'R06':
    case 'R30':
      return multiple
    case 'R07':
      return guard && has('EN03', 'EN06', 'EN18')
    case 'R09':
      return has('EN04', 'EN08', 'EN20')
    case 'R10':
      return d.live.some((c) => hasHeatCost(c.id) || c.id === 'SC14')
    // Burn, manuscript and consuming poison no longer have producers.
    case 'R12':
    case 'R25':
    case 'R26':
    case 'R27':
    case 'R39':
      return false
    case 'R13':
      return has('TE02', 'TE03', 'TE04', 'TE06', 'TE08', 'TE12', 'TE14', 'TE15', 'TE18', 'TE20')
    case 'R14':
      return d.modified
    case 'R15':
      return d.discard
    case 'R16':
      return has('PE02', 'PE04', 'PE07', 'PE08', 'PE13', 'PE14', 'PE17', 'PE18', 'PE20')
    case 'R17':
    case 'R22':
    case 'R28':
      return attack
    case 'R18':
    case 'R35':
      return guard && attack
    case 'R20':
      return basic > 0
    case 'R31':
    case 'R32':
    case 'R33':
      return d.costs.some(
        (cost) => d.costs.includes(cost + 1) && (id === 'R32' || d.costs.includes(cost + 2)),
      )
    case 'R34':
      return (
        d.live.filter((c) => ['BA02', 'KO02', 'KO05', 'KO07', 'MA10', 'EN07', 'EN09', 'PE07'].includes(c.id))
          .length >= 2
      )
    case 'R36':
      return d.pigment > 0
    case 'R37':
    case 'R38':
      return poison
    case 'R40':
    case 'R41':
      return d.lunch
    case 'R42':
      return d.lunch && has('HO11', 'HO14')
    case 'R43':
    case 'R44':
      return promise
    case 'R45':
      return d.trust && has('ET13', 'ET14')
    case 'R46':
      return trade
    case 'R47':
      return (
        trade &&
        (has('SO04', 'SO09', 'SO12', 'SO13', 'SO18', 'SO20') ||
          (multiple && has('SO11', 'SO16', 'SO17', 'SO19')))
      )
    case 'R48':
      return multiple && usable.some((a) => usable.some((b) => a !== b && a.subject === b.subject))
    case 'SP_SO':
      return (
        s.enrolled.includes('SO') &&
        trade &&
        (has('SO13', 'SO18', 'SO20') || (has('SO12') && basic >= 2) || (multiple && has('SO19')))
      )
    default:
      return ['R19', 'R21', 'R23', 'R24', 'R29'].includes(id)
  }
}
