// node --import tsx scripts/late094.ts <number of KO openings> [first seed] [fixed run ID]
// Entirely legal runs first. Test-only milestone skipping is isolated below.
import {
  advanceRun,
  blankProfile,
  canRemove,
  canUpgrade,
  canReselect071,
  exportRun,
  giftCount091,
  giftTargets091,
  is094,
  majorOptions,
  mustTake091,
  nextNodes05,
  replayRun,
  replaceable06,
  start094,
  type Run094,
  type RunAction,
  type DualPicks,
} from '../src/run'
import { itemPrice } from '../src/run/school'
import { steps094 } from '../src/run/unlock08'
import { blankStudy092 } from '../src/run/study08'
import { victory05 } from '../src/run/advance05'
import { playOptions, validate } from '../src/core'
import { turn094 } from './policy094'

const profile = {
  ...blankProfile('late094'),
  study: { ...blankStudy092(), owned: steps094.map((n) => n.id) },
}
const checkpoints = [20, 40, 60, 80, 98, 99, 100]
const order = ['KO', 'HO', 'AR', 'EN', 'MA', 'HI', 'MU', 'PE', 'SC', 'ET', 'SO', 'TE']
const keep = [
  'KO01',
  'KO02',
  'KO05',
  'KO20',
  'HO02',
  'HO08',
  'KO04',
  'AR01',
  'AR03',
  'EN06',
  'MU03',
  'MA01',
  'HI01',
  'SC04',
  'PE06',
  'ET01',
  'SO01',
  'TE02',
]
function priority(list: string[], id: string) {
  return list.includes(id) ? list.length - list.indexOf(id) : 0
}
function best<T extends string>(list: string[], xs: T[]) {
  return [...xs].sort((a, b) => priority(list, b) - priority(list, a))[0]
}
function act(s: Run094, a: RunAction) {
  const next = advanceRun(s, a)
  if (!next.ok || !is094(next.state))
    throw Error(
      JSON.stringify([
        s.seed,
        s.floor,
        s.phase,
        s.room?.kind,
        s.room?.step,
        a,
        next.ok ? 'ruleset' : next.error,
      ]),
    )
  return next.state
}
export function room(s: Run094): Run094 {
  const { phase, visitId } = s
  const basics = s.deck.filter((c) => replaceable06(s, c.uid)).sort((a, b) => a.upgrade - b.upgrade)
  const compress = s.deck.some((c) => c.id === 'KO02') && (s.floor <= 60 || s.relics.includes('B25'))
  const strength = (id: string) =>
    priority(keep, id) + (id === 'BA01' ? 16 : id === 'BA02' ? 7 : id === s.starterId && s.stage > 1 ? 12 : 0)
  const removable = s.deck
    .filter((c) => canRemove(s, c.uid))
    .sort((a, b) => strength(a.id) - strength(b.id))[0]
  const improve = s.deck
    .filter((c) => canUpgrade(s, c.uid))
    .sort((a, b) => strength(b.id) - strength(a.id))[0]
  switch (phase) {
    case 'ENROLL':
      return act(s, { kind: 'CHOOSE_SUBJECT', subject: best(order, s.candidates) })
    case 'STARTER': {
      const id = best(keep, s.starterChoices!)
      return act(s, {
        kind: 'COMMIT_COURSE',
        id,
        tutorial: false,
        ...(s.stage > 1 && basics.length ? { replaceUid: basics[0].uid } : {}),
      })
    }
    case 'DUAL_SELECT': {
      const picks: DualPicks = {}
      for (const k of [...s.candidates].sort((a, b) => priority(order, b) - priority(order, a)).slice(0, 2)) {
        s = act(s, { kind: 'TOGGLE_SUBJECT', subject: k })
        const c = [...s.dual!.offers[k]!].sort((a, b) => strength(b.id) - strength(a.id))[0]
        const replace = basics.shift()?.uid
        picks[k] = { uid: c.uid, ...(replace ? { replace } : {}) }
      }
      return act(s, { kind: 'COMMIT_DUAL', picks })
    }
    case 'RELIC':
      return act(s, { kind: 'RELIC', visitId, id: best(['R78', 'R79', 'R80', 'R01'], s.relicOffer) ?? null })
    case 'EXAM_GIFT': {
      // Decline gifts with incompatible costs and do not reroll any choices.
      const id = ['B25', 'B08', 'B15', 'B05', 'B09', 'B17'].find((i) => s.relicOffer.includes(i)) ?? null
      const uids: string[] = []
      while (id && uids.length < giftCount091(s, id)) {
        const options = giftTargets091(s, id, uids)
        uids.push(
          options.sort((a, b) => (id === 'B08' ? a.upgrade - b.upgrade : strength(b.id) - strength(a.id)))[0]
            .uid,
        )
      }
      return act(s, { kind: 'RELIC', visitId, id, uids, giftKey: s.gifts091.at(-1)!.key })
    }
    case 'MAP': {
      const ranks: Record<string, number> = {
        elite: -20,
        infirmary: 8,
        lunch: 7,
        help: 5,
        shop: s.won >= 600 ? 9 : 4,
        unknown: 2,
      }
      const node = nextNodes05(s).sort((a, b) => (ranks[b.kind] ?? 0) - (ranks[a.kind] ?? 0))[0]
      return act(s, { kind: 'ENTER', nodeId: node.id })
    }
    case 'SCHOOL': {
      const r = s.room!,
        school = { kind: 'SCHOOL', visitId } as const
      if (r.step === 'choose') {
        if (r.kind === 'shop') {
          const affordable = (id: string) =>
            r.stock.includes(id) && !r.sold.includes(id) && s.won >= itemPrice(s, r, id)
          if (!compress && affordable('KO02')) return act(s, { ...school, action: 'BUY', id: 'KO02' })
          if (s.hp <= 68 && affordable('bread')) return act(s, { ...school, action: 'BUY', id: 'bread' })
          if (compress && removable && affordable('removal'))
            return act(s, { ...school, action: 'BUY', id: 'removal', uid: removable.uid })
        }
        if (r.kind === 'help' && r.services.includes('REMOVE') && compress && removable)
          return act(s, { ...school, action: 'REMOVE', uid: removable.uid })
        if ((r.kind === 'infirmary' || r.kind === 'lunch') && s.hp <= (r.kind === 'lunch' ? 79 : 68))
          return act(s, { ...school, action: 'HEAL' })
        if (r.kind === 'infirmary' && improve)
          return act(s, { ...school, action: 'UPGRADE', uid: improve.uid })
      }
      return act(s, { ...school, action: 'LEAVE' })
    }
    case 'REWARD': {
      const offer = s.offer!
      const ordinary = offer.cards.filter((id) => !id.startsWith('VOUCHER-'))
      const needs = keep.slice(0, 8).filter((id) => !s.deck.some((c) => c.id === id))
      const card =
        needs.find(
          (id) => ordinary.includes(id) && (!compress || id === 'HO02' || (id === 'KO04' && s.stage === 1)),
        ) ?? (mustTake091(s) ? ordinary[0] : null)
      return act(s, { kind: 'REWARD', card, offerId: offer.id })
    }
    case 'REWARD_61':
      return act(s, { kind: 'REWARD_61', offerId: s.reward61!.id, chosenUids: [] })
    case 'RESELECT': {
      const target = s.deck.find((c) => canReselect071(s, c.uid))
      return act(s, target ? { kind: 'RESERVE', visitId, uid: target.uid } : { kind: 'PASS', visitId })
    }
    case 'VOUCHER':
    case 'MAINTENANCE': {
      if (
        phase === 'MAINTENANCE' &&
        compress &&
        removable &&
        (!improve || !['KO01', 'KO02'].includes(improve.id))
      )
        return act(s, { kind: 'REMOVE', visitId, uid: removable.uid })
      return act(s, improve ? { kind: 'UPGRADE', uid: improve.uid, visitId } : { kind: 'PASS', visitId })
    }
    case 'MAJOR': {
      const subject =
        s.enrolled.find((k) => majorOptions(s, k).intern) ?? s.enrolled.find((k) => majorOptions(s, k).edit)!
      return act(s, {
        kind: 'MAJOR',
        visitId,
        subject,
        method: majorOptions(s, subject).intern ? 'intern' : 'edit',
      })
    }
    case 'BELL_RESERVE':
      return act(s, { kind: 'LEAVE', visitId })
    default:
      throw Error('Unhandled phase ' + phase)
  }
}
function fight(s: Run094) {
  const entry = s.hp,
    size = s.deck.length,
    floor = s.floor
  let turn = 0,
    refills = 0
  while (s.phase === 'BATTLE') {
    const b = s.battle!
    turn = b.turn
    if (turn > 65 || b.rev > 1200) throw Error(JSON.stringify([s.seed, s.floor, turn, b.rev]))
    // Pick each draw card in turn. No automatic play, no use of hidden order.
    const shuffle =
      s.relics.includes('B25') && b.draw.length <= 1 && !b.lesson09?.pending
        ? playOptions(b).find((c) => ['KO01', 'KO02', 'KO05'].includes(b.cards[c.uid].id) && !validate(b, c))
        : undefined
    const commands = shuffle
      ? [shuffle]
      : turn094(b, checkpoints.includes(floor) ? 80 : 18, s.enrolled.includes('HI'))
    if (!commands.length) throw Error('empty turn')
    for (const command of commands) {
      const mark = s.battle!.gifts091?.cassette094
      s = act(s, { kind: 'COMBAT', command })
      if (mark === 1 && s.battle?.gifts091?.cassette094 === 0) refills++
      if (s.phase !== 'BATTLE') break
    }
  }
  return {
    s,
    report: { floor, size, entry, turn, hp: s.hp, won: s.phase !== 'RESULT' || !!s.result?.won, refills },
  }
}
function normal(start: Run094) {
  let s = start,
    refills = 0
  const reached = [],
    removals = [],
    tapes = []
  while (s.phase !== 'RESULT') {
    if (s.phase === 'BATTLE') {
      const result = fight(s)
      s = result.s
      if (checkpoints.includes(result.report.floor)) reached.push(result.report)
      if (result.report.refills) tapes.push(result.report)
      refills += result.report.refills
    } else {
      const before = s
      s = room(s)
      for (const c of before.deck)
        if (!s.deck.some((d) => d.uid === c.uid)) removals.push([before.floor, c.id, before.phase])
    }
  }
  if (s.relics.includes('B25') || s.result?.won) {
    const bytes = exportRun(s)
    if (exportRun(replayRun(bytes)) !== bytes) throw Error('replay ' + s.seed)
  }
  console.log(
    JSON.stringify({
      mode: process.argv[4] ? 'targeted' : 'natural',
      seed: s.seed,
      floor: s.floor,
      won: s.result?.won,
      subjects: s.enrolled,
      deck: s.deck.map((c) => c.id + (c.upgrade ? '+' : '')),
      reached,
      gifts: s.gifts091.map((g) => [g.floor, g.choice]),
      eligible: s.gifts091.find((g) => g.floor === 60)?.eligible.includes('B25'),
      refills,
      ...(process.argv[4] ? { giftsDetail: s.gifts091 } : {}),
      ...(s.relics.includes('B25') ? { removals, tapes } : {}),
    }),
  )
}

// This second probe deliberately skips rooms. Each checkpoint uses an
// independent state with the actual generated enemy and legal combat commands.
function fixed(start: Run094) {
  let s = start
  const results = []
  for (const floor of checkpoints) {
    while (s.phase !== 'BATTLE' && s.phase !== 'MAP') s = room(s)
    let node = s.graph[s.local - 1].find((n) => n.id === s.currentNode)!
    s.battle = null
    s.phase = 'MAP'
    s.roomComplete = true
    s.resolvedPath[s.local - 1] = node.kind
    while (s.floor < floor - 1) {
      node = s.graph[s.local].find((n) => node.next.includes(n.id))!
      s.path.push(node.id)
      s.currentNode = node.id
      s.resolvedPath.push(node.kind)
      s.local++
      s.floor = s.period = node.floor
    }
    s.hp = 80
    s = room(s)
    if (s.floor !== floor || s.phase !== 'BATTLE') throw Error('wrong encounter ' + floor)
    results.push(fight(structuredClone(s)).report)
    victory05(s)
  }
  console.log(JSON.stringify({ mode: 'fixed', seed: s.seed, subjects: s.enrolled, results }))
}

const count = process.argv[1]?.endsWith('late094.ts') ? Number(process.argv[2] ?? 1) : 0
for (let i = 0, seed = Number(process.argv[3] ?? 1); i < count; seed++) {
  const s = start094(seed, process.argv[4] ?? 'late' + seed, profile)
  if (!s.candidates.includes('KO')) continue
  if (!i && !process.argv[4]) fixed(structuredClone(s))
  normal(s)
  i++
}
