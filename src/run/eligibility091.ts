import { catalog094, exhaust094 } from '../content/cards094'
import { effectiveCard } from '../content'
import { catalog093, exhaust093, regular093 } from '../content/cards093'
import { regular092, row092, exhaust092 } from '../content/cards092'
import type { RunCard } from '../core'
import { row09, regular09, exhaust09, paint09 } from '../content/cards09'
import unlocks from '../data091/unlocks091.json'
import { supply092, availability } from './eligibility09'
import { type Run091, type Subject07 } from './types'

// The acquisition table, not the numeric order of relics, assigns each course.
const normal = new Map<string, Subject07 | undefined>()
for (const [gate, ids] of Object.entries(unlocks.normal)) {
  const subject = gate.endsWith('.relic') ? (gate.slice(0, 2) as Subject07) : undefined
  for (const id of ids) normal.set(id, subject)
}
normal.set('R77', 'SO')
for (const id of ['R78', 'R79', 'R80']) normal.set(id, undefined)
export const normal091 = (id: string) => normal.has(id)
export const relicSubject091 = (id: string) => normal.get(id)
export const revision091 = (s: Run091) =>
  s.ruleset === 'run-0.9.4'
    ? ('094' as const)
    : s.ruleset === 'run-0.9.3'
      ? ('093' as const)
      : s.ruleset === 'run-0.9.2'
export const face091 = (c: RunCard, modern: boolean | '093' | '094' = false) =>
  modern === '094' && (catalog094[c.id] || c.type === 'fusion' || c.type === 'basic')
    ? effectiveCard(c.id, c.upgrade, undefined, 'run-0.9.4')
    : modern === '093' && c.type === 'fusion'
      ? effectiveCard(c.id, c.upgrade, undefined, 'run-0.9.3')
      : modern === '093' && catalog093[c.id]
        ? regular093(c.id, c.upgrade)
        : modern && row092[c.id]
          ? regular092(c.id, c.upgrade)
          : row09[c.id]
            ? regular09(c.id, c.upgrade)
            : {
                kind: c.id === 'BA02' ? 'BLOCK' : 'ATTACK',
                target: 'one',
                cost: c.id === 'BA03' ? 1 : 2,
              }
export const replayable091 = (c: RunCard, modern: boolean | '093' | '094' = false) =>
  !c.temporary &&
  !(modern === '094' ? exhaust094 : modern === '093' ? exhaust093 : modern ? exhaust092 : exhaust09)(c.id) &&
  (modern === '094'
    ? catalog094[c.id]
    : modern === '093'
      ? catalog093[c.id]
      : modern
        ? (row092[c.id] ?? row09[c.id])
        : row09[c.id]
  )?.rarity !== '전설' &&
  face091(c, modern).target !== 'all' &&
  ['ATTACK', 'BLOCK'].includes(face091(c, modern).kind)
export const original091 = (c: RunCard) =>
  c.type === 'subject' && !c.temporary && !c.copiedFrom && !!row09[c.id]
const heatSpends = ['SC02', 'SC07', 'SC10', 'SC12', 'SC14', 'SC17', 'SC19', 'SC20']
const partsInstall = ['TE02', 'TE03', 'TE04', 'TE06', 'TE08', 'TE12', 'TE14']
const costlyHeat: Record<string, number> = { SC12: 3, SC07: 2, SC19: 2 }
// A chip bought with two other chips cannot increase the balance. Only
// independent discounts count towards the two possible R70 receipts.
function marketReady092(
  live: RunCard[],
  basics: RunCard[],
  paid: (card: RunCard) => number,
  rel: (...ids: string[]) => boolean,
) {
  if (new Set(basics.map((c) => c.id)).size < 2 || !basics.some((c) => paid(c) > 0)) return false
  // The market can be played again after shuffling. Auction is exhausted.
  if (live.some((c) => c.id === 'SO01')) return true
  const auction = live.reduce((n, c) => n + (c.id === 'SO10' ? 2 + c.upgrade : 0), 0)
  const coin = Number(rel('R46'))
  if (auction + coin >= 3) return true
  if (!rel('R70') || auction + coin + 2 < 3) return false
  const costly = live.filter((c) => paid(c) >= 2)
  let receipts = 0
  for (const source of live) {
    const canDiscount = costly.some((target) => {
      if (target === source) return false
      switch (source.id) {
        case 'SO02':
          return !!source.upgrade && target.type === 'basic'
        case 'SO13':
          return target.type === 'subject'
        case 'SO14':
        case 'HO20':
          return true
        case 'SO15':
          return target.subject !== 'SO'
        case 'SC17':
          return target.subject === 'SC'
        case 'MA17':
          return face091(target, true).kind === 'ATTACK' && face091(target, true).cost === 3
        case 'HO15':
          return target.type === 'basic'
        case 'HO03':
        case 'HO18':
          return !!source.upgrade
        default:
          return false
      }
    })
    if (!canDiscount) continue
    receipts += source.id === 'SO14' || !exhaust092(source.id) ? 2 : 1
    if (auction + coin + Math.min(2, receipts) >= 3) return true
  }
  return false
}
const extra: Record<string, number> = {
  KO01: 1,
  KO02: 1,
  KO03: 2,
  KO08: 1,
  KO09: 1,
  KO10: 1,
  KO11: 1,
  KO12: 6,
  KO13: 3,
  KO14: 3,
  KO17: 2,
  KO19: 3,
  KO20: 2,
  TE16: 1,
  MU12: 1,
  MU13: 1,
  SO01: 1,
  SO04: 2,
  SO08: 2,
  SO14: 2,
  SO18: 2,
  HO11: 3,
  HO14: 1,
  HO19: 2,
  ET01: 2,
  ET08: 1,
  ET14: 2,
  ET16: 1,
  ET18: 2,
}
export function capabilities091(s: Run091) {
  const fresh = !!revision091(s),
    revised = s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
  const { d, ready } = availability(s, s.deck)
  const live = d.live.filter((c) => c.type === 'basic' || (revised && c.type === 'fusion') || ready(c.id))
  const has = (...ids: string[]) => live.some((c) => ids.includes(c.id))
  const rel = (...ids: string[]) => ids.some((id) => s.relics.includes(id))
  const paid = (c: RunCard) => {
    const cost = face091(c, revision091(s)).cost
    if (revised && c.id === 'PE08') return 1
    if (c.type === 'fusion') return cost
    if (c.type === 'basic') return cost + Number(rel('B11'))
    if (s.ruleset === 'run-0.9.4') {
      if (rel('B13')) return cost <= 1 ? 3 : cost === 2 ? 2 : 1
      if (rel('B14') && live.filter((x) => x.id === c.id).length > 1) return cost + 1
      return cost
    }
    if (rel('B13')) {
      const original = (revised ? catalog093[c.id] : fresh ? (row092[c.id] ?? row09[c.id]) : row09[c.id]).cost
      return Math.max(0, 3 - original + cost - original)
    }
    if (rel('B14')) return live.filter((x) => x.id === c.id).length === 1 ? 0 : cost + 1
    return cost
  }
  // Highest legal charge on a physical play. The fourth card, repeated course
  // and tax are conditional, so never add their costs to every card in a hand.
  const possible094 = (c: RunCard) => {
    if (c.id === 'PE08') return 7
    const previous = live.filter((other) => other !== c)
    const tax = previous.some((other) => other.id === 'SO12')
    const same = !!c.subject && rel('B17') && previous.some((other) => other.subject === c.subject)
    const fourth =
      rel('B10') &&
      previous.length >= 3 &&
      previous
        .map(paid)
        .sort((a, b) => a - b)
        .slice(0, 3)
        .reduce((a, b) => a + b, 0) <= 4
    return paid(c) + Number(tax) + Number(same) + Number(fourth)
  }
  const pay = (...cs: RunCard[]) => new Set(cs).size === cs.length && cs.reduce((n, c) => n + paid(c), 0) <= 7
  const canUse = (n: number, last?: RunCard) => {
    const cheap = live
      .filter((c) => c !== last)
      .sort((a, b) => paid(a) - paid(b))
      .slice(0, n - Number(!!last))
    if (last) cheap.push(last)
    return cheap.length === n && pay(...cheap)
  }
  const attacks = live.filter((c) =>
      revised ? d.directCards.includes(c) : face091(c, revision091(s)).kind === 'ATTACK',
    ),
    singles = attacks.filter((c) => face091(c, revision091(s)).target === 'one')
  const basics = live.filter((c) => c.type === 'basic')
  const subjects = live.filter((c) => c.type === 'subject')
  const originals = subjects.filter(original091)
  const canPair = (a: RunCard[], b: RunCard[]) => a.some((x) => b.some((y) => pay(x, y)))
  const heat = fresh
    ? d.capacity
    : has('SC01', 'SC04', 'SC05', 'SC11', 'SC13')
      ? 5
      : Math.min(
          5,
          live.filter((c) => c.id === 'SC03').reduce((n, c) => n + 2 + c.upgrade, 0) +
            Number(rel('R10')) +
            Number(has('SC06') && d.pay),
        )
  const heatCost = live.some(
    (c) =>
      heatSpends.includes(c.id) && (!revised || c.id !== 'SC14' || d.pen) && heat >= (costlyHeat[c.id] ?? 1),
  )
  const poison = d.poison || (!revised && rel('R62') && heatCost)
  const erase =
    poison && (revised ? has('HI04', 'HI06', 'HI18', 'HI19', 'HI20') : has('HI04', 'HI14', 'HI18'))
  const paints = live.filter((c) => paint09.has(c.id))
  const marked = (cs: RunCard[]) =>
    paints.some((paint) =>
      cs.some((c) => {
        const hit = attacks.includes(c)
        if (!pay(paint, c)) return false
        if (paint.id === 'AR01') return hit && c.subject !== 'AR'
        if (paint.id === 'AR11') return hit
        if (paint.id === 'AR02') return singles.includes(c) || (c.subject === 'HI' && poison)
        return c.type === 'basic' && (paint.id !== 'AR15' || paid(c) > 0)
      }),
    )
  const discounts =
    has(
      'MA03',
      'MA12',
      'MA17',
      'PE13',
      'KO13',
      'KO14',
      'SO02',
      'SO05',
      ...(fresh ? ['SO08', 'SO13', 'SO14', 'SO15', 'SO17'] : ['SO06', 'SO16', 'SO19', 'SO20']),
      'HO03',
      'HO18',
      'HO20',
    ) || rel('R55', 'R70', 'B20', 'B22', 'B07')
  // A mathematical hit needs its own expression, not just an arbitrary ladder in the deck.
  const math = (discount: boolean, read = false) =>
    attacks.some((c) => {
      if (
        c.subject !== 'MA' ||
        (discount && ((s.ruleset === 'run-0.9.4' ? possible094(c) < 2 : paid(c) <= 0) || !discounts))
      )
        return false
      const prev = live.filter((x) => x !== c)
      const cost = (x: RunCard) =>
        s.ruleset === 'run-0.9.4'
          ? face091(x, '094').cost
          : ((revised
              ? catalog093[x.id]
              : s.ruleset === 'run-0.9.2'
                ? (row092[x.id] ?? row09[x.id])
                : row09[x.id]
            )?.cost ?? face091(x, revision091(s)).cost)
      const one = (ok: (n: number) => boolean) => prev.some((x) => ok(cost(x)) && pay(x, c))
      const two = (ok: (x: number, y: number) => boolean) =>
        prev.some((x) => prev.some((y) => y !== x && ok(cost(x), cost(y)) && pay(x, y, c)))
      switch (c.id) {
        case 'MA01':
          return two((x, y) => x === 0 && y === 1)
        case 'MA02':
        case 'MA13':
          return one((n) => n === 1)
        case 'MA05':
        case 'MA18':
          return two((x, y) => x === y)
        case 'MA06':
          return !read && discounts && prev.some((x) => paid(x) > 0)
        case 'MA07':
          return two((x, y) => x !== y)
        case 'MA11':
          return two((x, y) => x % 2 === 1 && y % 2 === 0)
        case 'MA14':
          return !read && prev.some((x) => x.subject === 'MA' && pay(x, c))
        case 'MA16':
          return two((x, y) => x + y === 3 && x !== y)
        case 'MA19':
          return one((n) => n > 0)
        case 'MA20':
          return two((x, y) => x + y > 0)
        default:
          return false
      }
    })
  const price = live.filter((c) => !(revised && c.id === 'PE08') && paid(c) > 0)
  const handDraw = live
    .map((c) => {
      if (revised) {
        if (c.id === 'KO19') return 0
        if (c.id === 'KO05' || c.id === 'HI01') return 1
        if (c.id === 'KO14') return 3 + c.upgrade
      }
      if (c.id === 'KO16')
        return live.some((other) => other !== c && face091(other, revision091(s)).cost >= 2) ? 2 : 0
      if (c.id === 'KO03') return (basics.length ? 2 : 1) + c.upgrade
      if (c.id === 'HO11') return has('HO19') ? 3 : 2
      if (fresh && c.subject === 'SO' && ['SO08', 'SO14', 'SO18'].includes(c.id))
        return Number(c.id === 'SO14')
      const bonus = ['KO11', 'KO17', 'TE16', 'ET01', 'ET08', 'ET18', 'SO01', 'SO04', 'HO19'].includes(c.id)
        ? c.upgrade
        : 0
      return (extra[c.id] ?? 0) + bonus
    })
    .reduce((a, b) => a + b, 0)
  const draws =
    handDraw +
    Number(rel('R20') && basics.length > 0) +
    Number(rel('R03') && heatCost) +
    Number(rel('R15') && d.discard && basics.length > 0) +
    2 * Number(rel('R24')) +
    Number(rel('R06') && s.stage > 1) +
    Number(rel('R57') && subjects.some((c) => c.subject === 'MU')) +
    2 * Number(rel('R14') && d.modified) +
    Number(
      rel('R18') && attacks.length > 0 && live.some((c) => face091(c, revision091(s)).kind === 'BLOCK'),
    ) +
    (fresh ? Number(rel('R47') && has('SO02', 'SO14')) : 2 * Number(rel('R47') && d.trade)) +
    2 * Number(rel('B21') && live.length >= 2)
  const thirdDraw = draws >= 3 || (draws >= 2 && rel('R25'))
  const spendTrade = fresh
    ? has('SO04') || basics.some((c) => (s.ruleset === 'run-0.9.4' ? possible094(c) > 1 : paid(c) > 0))
    : has('SO04', 'SO09', 'SO11', 'SO12', 'SO13', 'SO16', 'SO17', 'SO18', 'SO19', 'SO20')
  const twoTrades = fresh
    ? marketReady092(live, basics, paid, rel)
    : (has('SO13', 'SO18', 'SO20') || (has('SO12') && basics.length >= 2) || has('SO19')) &&
      (has('SO10', 'SO12') ||
        has('SO05', 'SO07', 'SO08') ||
        live.filter((c) => ['SO01', 'SO15'].includes(c.id)).length >= 2)
  return {
    d,
    live,
    has,
    rel,
    paid,
    possible094,
    pay,
    canUse,
    attacks,
    singles,
    basics,
    subjects,
    originals,
    canPair,
    heat,
    heatCost,
    poison,
    erase,
    paints,
    marked,
    discounts,
    math,
    price,
    draws,
    thirdDraw,
    spendTrade,
    twoTrades,
  }
}

export function relicEligible091(s: Run091, id: string) {
  if (!normal091(id) || s.relics.includes(id) || !s.unlockedRelicIds.includes(id)) return false
  const k = relicSubject091(id)
  if (k && !s.enrolled.includes(k)) return false
  const {
    d,
    live,
    has,
    rel,
    paid,
    possible094,
    pay,
    canUse,
    attacks,
    singles,
    basics,
    subjects,
    canPair,
    heat,
    heatCost,
    poison,
    erase,
    paints,
    marked,
    discounts,
    math,
    price,
    draws,
    thirdDraw,
    spendTrade,
  } = capabilities091(s)
  if (s.ruleset === 'run-0.9.4') {
    switch (id) {
      case 'R78':
        return s.floor >= 10
      case 'R79':
        return s.floor >= 10 && live.some((c) => possible094(c) >= 3)
      case 'R80':
        return s.floor >= 30
      case 'R16':
        return subjects.some(
          (c) =>
            c.subject === 'PE' &&
            c.id !== 'PE08' &&
            c.id !== 'PE05' &&
            face091(c, '094').cost >= 2 &&
            possible094(c) >= 2,
        )
      case 'R44':
        return d.promise && basics.some((c) => possible094(c) > 1)
      case 'R55':
        return !!basics.length && subjects.some((c) => c.id !== 'PE08' && possible094(c) > 1)
      case 'R57':
        return subjects.some((c) => c.subject === 'MU') && basics.some((c) => possible094(c) > 1)
      case 'R58':
        return !!paints.length && basics.some((c) => possible094(c) > 1)
      case 'R70':
        return (
          spendTrade &&
          live.some((target) => {
            if (target.id === 'PE08' || possible094(target) < 3) return false
            if ((s.majorRelic === 'SP_KO' && thirdDraw) || (s.majorRelic === 'SP_MA' && math(false)))
              return true
            return live.some((source) => {
              if (source === target) return false
              switch (source.id) {
                case 'HO_MA':
                case 'HO20':
                  return true
                case 'HO03':
                case 'SO14':
                  return !!source.upgrade
                case 'SO13':
                  return target.type === 'subject' && basics.length >= 2
                case 'SO19':
                  return d.discard
                case 'MU19':
                  return target.type === 'subject' && target.subject !== 'MU'
                case 'MA12':
                  return !!source.upgrade && target.subject === 'MA' && attacks.includes(target)
                default:
                  return false
              }
            })
          })
        )
      case 'R76':
        return (
          (live.some((c) => paid(c) === 0) ||
            has('ET14', 'SO18') ||
            (rel('B14') &&
              subjects.some(
                (c) => c.id !== 'PE08' && subjects.filter((other) => other.id === c.id).length === 1,
              )) ||
            (has('PE03') && has('PE05'))) &&
          live.some((c) => possible094(c) >= 2)
        )
    }
  } else if (['R78', 'R79', 'R80'].includes(id)) return false
  const attack = attacks.length > 0,
    basic = basics.length > 0
  const change = () =>
    s.stage > 1 && subjects.some((c) => subjects.some((y) => y.subject !== c.subject && pay(c, y)))
  if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
    switch (id) {
      case 'R16':
        return price.some((c) => c.subject === 'PE')
      case 'R17':
        return attacks.some((c) => paid(c) > 0)
      case 'R66':
        return attack
      case 'R09':
        return has('EN04', 'EN08', 'EN20', 'PE12')
      case 'R37':
      case 'R38':
        return poison
      case 'R39':
      case 'R67':
        return erase
      case 'R60':
        return attack && (d.counter || (has('EN11') && has('EN04', 'EN08', 'PE12')))
    }
  }
  if (revision091(s)) {
    switch (id) {
      case 'R02':
        return heat > 0
      case 'R10': {
        const warmed = supply092(d.live, true)
        return d.live.some(
          (c) =>
            heatSpends.includes(c.id) &&
            warmed >= (costlyHeat[c.id] ?? 1) &&
            d.live.some(
              (other) =>
                other !== c &&
                other.subject === 'SC' &&
                !heatSpends.includes(other.id) &&
                other.id !== 'SC06',
            ),
        )
      }
      case 'R12':
        return (
          s.hp > 6 &&
          attacks.some((c) => c.subject === 'SC') &&
          (has('SC01', 'SC04', 'SC05', 'SC11', 'SC13') || heat >= 3)
        )
      case 'R46':
        return d.trade
      case 'R47':
        return has('SO02', 'SO14')
      case 'R70':
        return (
          spendTrade &&
          live.some((c) => paid(c) >= 2) &&
          (has('SO15', 'SO13', 'SO14', 'HO15', 'MA17', 'SC17', 'HO20') ||
            (basics.length >= 2 && d.trade) ||
            live.some((c) => c.id === 'SO02' && !!c.upgrade))
        )
      case 'R77':
        return basic && has('SO03', 'SO17', 'SO20')
    }
  }
  const trade = d.trade || (rel('R70') && has('SO06', 'SO16', 'SO19', 'SO20', 'HO15'))
  switch (id) {
    case 'R01':
      return d.guard || rel('R19')
    case 'R02':
      return d.pay
    case 'R03':
    case 'R11':
    case 'R62':
      return heatCost
    case 'R04':
      return d.parts && has(...partsInstall)
    case 'R06':
      return change()
    case 'R07':
      return d.direct && has('EN03', 'EN06', 'EN18')
    case 'R09':
      return has('EN04', 'EN08', 'EN20')
    case 'R10':
      return d.has(...heatSpends)
    case 'R12':
      return (
        d.pay &&
        s.hp > 6 &&
        d.has(...heatSpends) &&
        (has('SC01', 'SC02', 'SC04', 'SC05', 'SC08', 'SC09', 'SC11', 'SC12', 'SC13', 'SC19', 'SC20') ||
          live
            .filter((c) => ['SC03', 'SC14', 'SC16', 'SC18'].includes(c.id))
            .reduce((n, c) => n + ({ SC03: 2, SC14: 2, SC16: 3, SC18: 4 }[c.id] ?? 0), 0) >= 6)
      )
    case 'R13':
      return d.has(...partsInstall, 'TE15', 'TE18', 'TE20')
    case 'R14':
      return d.modified
    case 'R15':
    case 'R26':
      return basic && (d.discard || has('MA09'))
    case 'R16':
      return d.has('PE02', 'PE04', 'PE08', 'PE13', 'PE14', 'PE17', 'PE18', 'PE20')
    case 'R17':
    case 'R22':
    case 'R66':
      return attack
    case 'R18':
      return canPair(
        live.filter((c) => face091(c, revision091(s)).kind === 'BLOCK'),
        attacks,
      )
    case 'R19':
    case 'R21':
    case 'R24':
      return true
    case 'R20':
      return basic
    case 'R23':
      return price.length > 0
    case 'R25':
      return draws >= 2
    case 'R27':
      return draws > 0
    case 'R28':
      return attack
    case 'R29':
      return canUse(2)
    case 'R61':
      return math(false, true)
    case 'R31':
      return math(false)
    case 'R32':
      return basic && math(false, true)
    case 'R33':
      return math(true)
    case 'R35':
      return marked(basics)
    case 'R36':
      return marked(live)
    case 'R37':
    case 'R38':
      return poison
    case 'R39':
      return erase
    case 'R40':
    case 'R41':
    case 'R42':
      return d.lunch
    case 'R43':
      return d.promise
    case 'R44':
      return d.promise && basics.some((c) => paid(c) > 0)
    case 'R45':
      return d.trust && has('ET13', 'ET14')
    case 'R46':
      return trade
    case 'R47':
      return trade && spendTrade
    case 'R48':
      return (
        s.stage > 1 &&
        subjects.some((a) =>
          subjects.some(
            (b) => a.subject !== b.subject && subjects.some((c) => c.subject === a.subject && pay(a, b, c)),
          ),
        )
      )
    case 'R55':
      return basic && subjects.some((c) => paid(c) > 0)
    case 'R56':
      return d.direct
    case 'R57':
      return subjects.some((c) => c.subject === 'MU') && basics.some((c) => paid(c) > 0)
    case 'R58':
      return paints.length > 0 && basics.some((c) => paid(c) > 0)
    case 'R59':
      return thirdDraw && attack
    case 'R60':
      return (d.counter || (has('EN11') && has('EN04', 'EN08'))) && attack
    case 'R63':
      return d.installed && basic
    case 'R64':
      return marked(singles.filter((c) => replayable091(c, revision091(s))))
    case 'R65':
      return (
        s.stage > 1 &&
        basic &&
        canPair(
          singles.filter((c) => c.subject && c.subject !== 'MU' && replayable091(c, revision091(s))),
          basics,
        )
      )
    case 'R67':
      return erase || (poison && has('HI10', 'HI11'))
    case 'R68':
      return basic && has('HO02', 'HO04', 'HO08', 'HO09', 'HO13', 'HO14', 'HO16')
    case 'R69':
      return attack && has('ET01', 'ET02', 'ET03', 'ET07', 'ET08', 'ET09', 'ET11', 'ET15', 'ET19', 'ET20')
    case 'R70':
      return (
        spendTrade &&
        (has('SO06', 'SO16', 'SO19', 'SO20', 'HO15', 'MA17', 'SC17', 'HO20') ||
          (discounts && rel('R55', 'B07', 'B20', 'B22'))) &&
        live.some((c) => paid(c) >= 2)
      )
    case 'R71':
      return (
        (math(false) &&
          has('MA01', 'MA05', 'MA06', 'MA07', 'MA11', 'MA13', 'MA14', 'MA16', 'MA18', 'MA19', 'MA20')) ||
        has('SC01', 'SC08', 'SC12', 'SC19', 'PE03', 'PE06', 'PE15', 'PE19') ||
        (d.momentum && has('PE04', 'PE08', 'PE14', 'PE17', 'PE18', 'PE20')) ||
        (d.direct && has('EN03', 'EN06', 'EN18')) ||
        (attack && has('PE02', 'TE15', 'AR03', 'AR12')) ||
        (attack && rel('R59', 'R68', 'B06', 'B09', 'B17', 'B23'))
      )
    case 'R72':
      return s.floor < 99 && !rel('B09') && canPair(singles, singles)
    case 'R73':
      return s.floor < 99 && has('BA03')
    case 'R74':
      return canUse(5)
    case 'R75':
      return basic
    case 'R76':
      return (
        (live.some((c) => paid(c) === 0) || (discounts && live.some((c) => paid(c) === 1))) &&
        live.some((c) => paid(c) >= 2)
      )
    default:
      return false
  }
}
export function internReady091(s: Run091, k: Subject07) {
  if (!s.enrolled.includes(k)) return false
  const { d, has, canUse, thirdDraw, math, heat, erase, marked, basics, twoTrades, subjects } =
    capabilities091(s)
  switch (k) {
    case 'KO':
      return thirdDraw
    case 'MA':
      return math(false)
    case 'EN':
      return (
        d.direct &&
        has('EN03', 'EN06', 'EN18') &&
        (has('BA02', 'EN07', 'EN02') || d.live.filter((c) => c.id === 'EN09' || c.id === 'KO02').length >= 2)
      )
    case 'SC':
      return (revision091(s) || d.pay) && heat >= 3 && has('SC10', 'SC12', 'SC20')
    case 'TE':
      return d.installed
    case 'AR':
      return marked(basics)
    case 'MU':
      return canUse(2) && subjects.some((c) => c.subject === 'MU')
    case 'PE': {
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') {
        const { attacks, live, rel } = capabilities091(s)
        const bonus = (id: string, base: number, up: number) =>
          live.filter((c) => c.id === id).reduce((n, c) => n + base + c.upgrade * up, 0)
        const power = bonus('PE11', 2, 1) + bonus('PE07', 1, 0)
        return attacks.some((c) => {
          if (c.subject !== 'PE') return false
          const u = c.upgrade
          const base: Record<string, number> = {
            PE01: Math.floor((80 * (20 + 5 * u)) / 100),
            PE02: Math.floor((80 * (25 + 5 * u)) / 100),
            PE04: 20 + u * 5,
            PE06: 6 + 3 * u,
            PE08: 26,
            PE09: 9 + 3 * u,
            PE10: 14 + 4 * u,
            PE14: 12 + 4 * u,
            PE16: 17 + 4 * u,
            PE18: 22,
            PE19: 28,
            PE20: 44,
          }
          const hit =
            (base[c.id] ?? 0) +
            power * (c.id === 'PE14' ? 3 : 1) +
            bonus('PE05', 6, 3) +
            bonus('PE03', 3, 0) +
            Number(rel('B09')) * 20 +
            Number(rel('R59') && thirdDraw) * 8
          return hit + (rel('R66') ? Math.min(8, Math.floor(hit * 0.3)) : 0) >= 20
        })
      }
      return d.momentum && has('PE04', 'PE08', 'PE20')
    }
    case 'HI':
      if (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') return erase
      return erase && has('HI01', 'HI02', 'HI03', 'HI07', 'HI16', 'HI05')
    case 'HO':
      return d.lunch
    case 'ET':
      return d.promise
    case 'SO':
      return twoTrades
  }
}
