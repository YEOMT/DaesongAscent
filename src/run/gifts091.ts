import { catalog094, exhaust094 } from '../content/cards094'
import extras094 from '../data094/relics094.json'
import rules094 from '../data094/rules094.json'
import { starters094 } from './unlock08'
import { catalog093, exhaust093 } from '../content/cards093'
import { starters093 } from './unlock08'
import { catalog092, exhaust092 } from '../content/cards092'
import type { RunCard } from '../core'
import builds from '../data091/bossBuilds.json'
import relics from '../data091/relics091.json'
import { row09, exhaust09 } from '../content/cards09'
import { is091, type RunState, type Run091, type Gift091, type RunCommand, type RunAction } from './types'
import { candidates08, makePage08 } from './map08'
import { starters08, starters092 } from './unlock08'
import { validDeck09, hasAttack09, pool09 } from './eligibility09'
import { revision091, capabilities091, face091, original091, replayable091 } from './eligibility091'
import { majorOptions } from './major07'
import { addCard } from './term'

// Port of boss/gifts.cjs. Selection and ordering have independent, reproducible streams.
const originalIds = builds.map((b) => b.id)
const added = extras094.filter((r) => r.kind === '보스')
const ids = [...originalIds, ...added.map((r) => r.id)]
const reshuffle094 = new Set([
  'KO01',
  'KO02',
  'KO05',
  'KO09',
  'KO11',
  'KO13',
  'SO01',
  'SO13',
  'HI01',
  'MU08',
  'TE07',
  'TE10',
  'TE18',
])
const family = new Map(relics.filter((r) => r.kind === '보스').map((r) => [r.id, r.gate]))
for (const r of added) family.set(r.id, r.gate)
const exclusions = [ids.filter((id) => family.get(id) === '정신력'), ['B14', 'B15'], ['B07', 'B22', 'B24']]
const designation = ['B07', 'B22', 'B24']
function index091(key: string) {
  let x = 2166136261
  for (let i = 0; i < key.length; i++) x = Math.imul(x ^ key.charCodeAt(i), 16777619)
  return (n: number) => {
    const limit = 4294967296 - (4294967296 % n)
    let value
    do {
      x = (x + 0x6d2b79f5) | 0
      let v = Math.imul(x ^ (x >>> 15), 1 | x)
      v ^= v + Math.imul(v ^ (v >>> 7), 61 | v)
      value = (v ^ (v >>> 14)) >>> 0
    } while (value >= limit)
    return value % n
  }
}
const revised = new Set(ids.slice(12))
const triples = ids.flatMap((a, i) =>
  ids.slice(i + 1).flatMap((b, j) => ids.slice(i + j + 2).map((c) => [a, b, c])),
)
export function options091(eligible: readonly string[]) {
  const open = new Set(eligible)
  const groups = new Set(eligible.map((id) => family.get(id))).size
  const requireNew = eligible.some((id) => revised.has(id))
  return triples.filter(
    (group) =>
      group.every((id) => open.has(id)) &&
      new Set(group.map((id) => family.get(id))).size === groups &&
      (!requireNew || group.some((id) => revised.has(id))),
  )
}
export function drawGifts091(key: string, eligible: string[]) {
  let result = eligible.slice()
  if (eligible.length > 3) {
    const options = options091(eligible)
    result = options[index091(key + '/pick')(options.length)].slice()
  }
  const roll = index091(key + '/display')
  for (let i = result.length - 1; i > 0; i--) {
    const j = roll(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function giftCount091(s: Run091, id: string) {
  switch (id) {
    case 'B07':
    case 'B15':
      return 1
    case 'B08':
      return 2
    case 'B22':
      return s.floor === 20 ? 1 : 2
    case 'B24':
      return 3
    default:
      return 0
  }
}
const pinned = (s: Run091, uid: string) =>
  [s.reservedUid, s.companionUid, s.eventUid, s.bossUid, ...s.reservedUids].includes(uid)
function validPin(s: Run091, id: string, c: RunCard) {
  return (
    original091(c) &&
    (id !== 'B07' ||
      ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && c.id === 'PE08') ||
      (!(
        s.ruleset === 'run-0.9.4'
          ? exhaust094
          : s.ruleset === 'run-0.9.3'
            ? exhaust093
            : s.ruleset === 'run-0.9.2'
              ? exhaust092
              : exhaust09
      )(c.id) &&
        (s.ruleset === 'run-0.9.4'
          ? catalog094
          : s.ruleset === 'run-0.9.3'
            ? catalog093
            : s.ruleset === 'run-0.9.2'
              ? catalog092
              : row09)[c.id].rarity !== '전설'))
  )
}
function pinSet(s: Run091, id: string, cards: RunCard[]) {
  if (cards.some((c) => !validPin(s, id, c) || !s.enrolled.includes(c.subject!))) return false
  if (new Set(cards.map((c) => c.subject)).size !== cards.length) return false
  if (
    id === 'B24' &&
    (cards.filter(
      (c) =>
        (s.ruleset === 'run-0.9.4'
          ? catalog094
          : s.ruleset === 'run-0.9.3'
            ? catalog093
            : s.ruleset === 'run-0.9.2'
              ? catalog092
              : row09)[c.id].rarity === '전설',
    ).length > 1 ||
      (s.relics.includes('B23') &&
        cards.length === 3 &&
        cards.every((c) => face091(c, revision091(s)).kind === 'ATTACK')))
  )
    return false
  return true
}
function openMajor(s: Run091) {
  return s.enrolled.some((subject) => {
    const options = majorOptions(s, subject)
    return options.intern || options.edit || options.contest
  })
}
function canRemoveTwo(s: Run091, selected: RunCard[]) {
  if (!selected.every((c) => c.type === 'basic' && !c.temporary && !pinned(s, c.uid))) return false
  const deck = s.deck.filter((c) => !selected.includes(c))
  return (
    validDeck09(deck, s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') &&
    (s.floor !== 80 || openMajor({ ...s, deck }))
  )
}
function validTargets(s: Run091, id: string, selected: RunCard[]) {
  if (id === 'B08') return canRemoveTwo(s, selected)
  if (id === 'B15')
    return selected.every(
      (c) =>
        original091(c) &&
        (((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && c.id === 'KO19') ||
          replayable091(c, revision091(s))) &&
        capabilities091(s).live.includes(c),
    )
  return pinSet(s, id, selected)
}

// Do not let a first pick open a dead end for the mandatory second/third pick.
function canComplete(s: Run091, id: string, selected: RunCard[], remaining: RunCard[]): boolean {
  if (!validTargets(s, id, selected)) return false
  if (selected.length === giftCount091(s, id)) return true
  return remaining.some((card, i) => canComplete(s, id, [...selected, card], remaining.slice(i + 1)))
}
function byUid(s: Run091, uids: string[]) {
  return uids.flatMap((uid) => s.deck.find((c) => c.uid === uid) ?? [])
}
export function giftTargets091(s: Run091, id: string, selected: string[] = []): RunCard[] {
  if (selected.length >= giftCount091(s, id) || new Set(selected).size !== selected.length) return []
  const current = byUid(s, selected)
  if (current.length !== selected.length) return []
  const available = s.deck.filter((c) => !current.includes(c))
  return available.filter((c) =>
    canComplete(
      s,
      id,
      [...current, c],
      available.filter((other) => other !== c),
    ),
  )
}
export function giftReady091(s: Run091, id: string, uids: string[] = []) {
  if (
    !(s.ruleset === 'run-0.9.4' ? ids : originalIds).includes(id) ||
    !Array.isArray(uids) ||
    giftCount091(s, id) !== uids.length ||
    new Set(uids).size !== uids.length
  )
    return false
  const selected = byUid(s, uids)
  return selected.length === uids.length && (!selected.length || validTargets(s, id, selected))
}

function eligibleGifts(s: Run091) {
  const { attacks, singles, subjects, originals, live, price, canUse, paid, basics, pay } = capabilities091(s)
  const names = subjects.map((c) => c.id)
  const next = s.stage + 1
  const future = makePage08(s.seed, next).flat()
  const nextCourses = candidates08(s.seed, next, s.unlock08.subjects, s.enrolled)
  const partners =
    s.floor !== 20 ||
    nextCourses.every((k) =>
      (s.ruleset === 'run-0.9.4'
        ? starters094
        : s.ruleset === 'run-0.9.3'
          ? starters093
          : s.ruleset === 'run-0.9.2'
            ? starters092
            : starters08)(k).some((id) => s.unlockedCardIds.includes(id)),
    )
  const pairable =
    s.floor === 20
      ? !!subjects.length && partners
      : subjects.some((a) => subjects.some((b) => a.subject !== b.subject && pay(a, b)))
  const allNames = s.deck.filter((c) => c.type === 'subject' && !c.temporary).map((c) => c.id)
  const held = new Set(s.relics)
  const unavailable = new Set(held)
  const latest = s.ruleset === 'run-0.9.4'
  for (const group of latest
    ? [rules094.energy.mutuallyExclusiveBossGifts, ...exclusions.slice(1)]
    : exclusions)
    if (group.some((id) => held.has(id))) for (const id of group) unavailable.add(id)
  if (s.floor === 80 && !openMajor(s)) return []
  return (latest ? ids : originalIds).filter((id) => {
    if (unavailable.has(id)) return false
    switch (id) {
      case 'B25':
        return (
          s.floor === 60 &&
          subjects.filter((c) => !c.temporary && reshuffle094.has(c.id) && !exhaust094(c.id)).length >= 2
        )
      case 'B26':
      case 'B27':
        return s.floor === 20 || s.floor === 40
      case 'B01':
        return future.some((n) => n.kind === 'shop')
      case 'B02':
      case 'B03':
      case 'B04':
        return true
      case 'B05':
        return s.floor < 80 || future.some((n) => n.kind === 'infirmary')
      case 'B06':
        return attacks.some((c) => !c.copiedFrom)
      case 'B07':
      case 'B08':
      case 'B15':
      case 'B24':
        return canComplete(s, id, [], s.deck)
      case 'B09':
        return singles.length > 0
      case 'B10':
        return live.some((c) => replayable091(c, revision091(s)) && canUse(3, c))
      case 'B11':
        return basics.length > 0
      case 'B12':
        return s.won >= 60 || future.some((n) => n.kind === 'battle')
      case 'B13':
        if (latest) return subjects.filter((c) => face091(c, '094').cost >= 3).length >= 2
        return (
          subjects.filter(
            (c) =>
              (s.ruleset === 'run-0.9.3' ? catalog093 : s.ruleset === 'run-0.9.2' ? catalog092 : row09)[c.id]
                .cost >= 2,
          ).length >= 2
        )
      case 'B14':
        return subjects.some(
          (c) =>
            ((s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') || c.id !== 'PE08') &&
            paid(c) > 0 &&
            allNames.filter((x) => x === c.id).length === 1,
        )
      case 'B16':
        return live.length >= 2 && price.length > 0
      case 'B17':
        return pairable
      case 'B18':
        return price.length > 0
      case 'B19': {
        // Explore the next real course possibilities without spending a map draw.
        const pool = new Set(s.enrolled.flatMap((k) => pool09(s, k)))
        for (const k of nextCourses) for (const id of s.unlockedCardIds) if (id.startsWith(k)) pool.add(id)
        return [...pool].filter((id) => !names.includes(id) && !allNames.includes(id)).length >= 3
      }
      case 'B20':
        return originals.some(
          (c) =>
            price.includes(c) ||
            ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && c.id === 'PE08'),
        )
      case 'B21':
        return live.some(
          (c) =>
            !(
              s.ruleset === 'run-0.9.4'
                ? exhaust094
                : s.ruleset === 'run-0.9.3'
                  ? exhaust093
                  : s.ruleset === 'run-0.9.2'
                    ? exhaust092
                    : exhaust09
            )(c.id) &&
            !pinned(s, c.uid) &&
            !designation.some((k) => s.bindings091[k]?.includes(c.uid)) &&
            validDeck09AfterExhaust(s, c),
        )
      case 'B22':
        return partners && canComplete(s, id, [], s.deck)
      case 'B23':
        return (
          attacks.length > 0 &&
          live.some((c) => face091(c, revision091(s)).kind !== 'ATTACK') &&
          !s.bindings091.B24?.every((uid) => attacks.some((c) => c.uid === uid))
        )
      default:
        return false
    }
  })
}
function validDeck09AfterExhaust(s: Run091, c: RunCard) {
  // The five-card minimum applies to permanent editing. Combat exhaustion
  // requires an attack source, even when the original list had only five cards.
  const remaining = s.deck.filter((x) => x !== c)
  return hasAttack09(remaining, s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4')
}
export function createGift091(s: Run091): Gift091 {
  const key = JSON.stringify(['091/examGift/B', s.seat091, s.runId, s.seed, s.floor])
  const eligible = eligibleGifts(s)
  return { key, floor: s.floor, eligible, ids: drawGifts091(key, eligible), done: false }
}
export function openGift091(s: Run091) {
  if (![20, 40, 60, 80].includes(s.floor)) throw Error('시험 선물을 받을 수 없는 층입니다.')
  const last = s.gifts091.at(-1)
  if (last && last.floor === s.floor) return last
  if (last && !last.done) throw Error('이전 시험의 선물이 미정산 상태입니다.')
  const gift = createGift091(s)
  s.gifts091 = [...s.gifts091, gift]
  s.relicOffer = gift.ids.slice()
  s.phase = 'EXAM_GIFT'
  return gift
}
export function settleGift091(s: Run091, key: string, id: string | null, uids: string[] = []) {
  const p = s.gifts091.at(-1)
  if (
    !p ||
    p.done ||
    s.phase !== 'EXAM_GIFT' ||
    p.key !== key ||
    p.floor !== s.floor ||
    !Array.isArray(uids) ||
    (id === null ? uids.length : !p.ids.includes(id) || !giftReady091(s, id, uids))
  )
    return false
  // Recheck state, never consuming an RNG stream or replacing the stored offer.
  if (
    JSON.stringify(p) !== JSON.stringify(createGift091(s)) ||
    JSON.stringify(p.ids) !== JSON.stringify(s.relicOffer)
  )
    return false
  if (id) {
    if (id === 'B01') s.won -= Math.floor(s.won / 2)
    if (id === 'B08') s.deck = s.deck.filter((c) => !uids.includes(c.uid))
    if (id === 'B15') {
      const original = byUid(s, uids)[0]
      addCard(s, original.id, 'B15', original.upgrade, { copiedFrom: original.uid })
    }
    if (designation.includes(id)) s.bindings091[id] = [...uids]
    if (id === 'B19')
      s.bindings091.B19 = [
        ...new Set(s.deck.filter((c) => c.type === 'subject' && !c.temporary).map((c) => c.id)),
      ]
    s.relics = [...s.relics, id]
  } else if (!p.ids.length) {
    s.won += 300
    s.cashGain += 300
  }
  p.choice = id
  p.uids = [...uids]
  p.done = true
  s.relicOffer = []
  return true
}
export function mustTake091(s: RunState) {
  return (
    is091(s) &&
    s.phase === 'REWARD' &&
    s.relics.includes('B19') &&
    !s.extraReward08 &&
    (s.resolvedUnknown ?? s.graph[s.local - 1]?.find((n) => n.id === s.currentNode)?.kind) === 'battle' &&
    !!s.offer?.cards.some((id) => s.unlockedCardIds.includes(id) && s.enrolled.some((k) => id.startsWith(k)))
  )
}

function binding(s: Run091, uid: string) {
  return designation.find((id) => s.bindings091[id]?.includes(uid))
}
export function successors091(s: Run091, uid: string) {
  const id = binding(s, uid)
  if (!id) return
  const pinned = s.bindings091[id]!
  return s.deck.filter(
    (c) =>
      c.uid !== uid &&
      pinSet(s, id, [
        ...byUid(
          s,
          pinned.filter((u) => u !== uid),
        ),
        c,
      ]),
  )
}
export function replacement091(s: RunState, action: RunAction) {
  if (!is091(s)) return
  if (action.kind === 'REMOVE') return successors091(s, action.uid)
  if (action.kind === 'SCHOOL') {
    const remove =
      action.action === 'REMOVE' ||
      (action.action === 'BUY' && action.id === 'removal') ||
      (action.action === 'TARGET' && s.room?.task === 'REMOVE')
    if (remove && action.uid) return successors091(s, action.uid)
    if (action.action === 'AWARD' && s.room?.eventId === 'E99' && s.room.targetUid)
      return successors091(s, s.room.targetUid)
  }
}
// A mandatory event can change a physical card in place. Keep the original
// binding for repair, but neither apply its benefit nor charge its price.
function invalidBinding(s: Run091, id: string) {
  const pinned = s.bindings091[id]
  if (!pinned) return
  const selected = byUid(s, pinned)
  if (selected.length === pinned.length && pinSet(s, id, selected)) return
  return (
    pinned.find((uid) => !selected.some((c) => c.uid === uid && validPin(s, id, c))) ??
    pinned.find((uid) => !!successors091(s, uid)?.length) ??
    pinned[0]
  )
}
export function activeBindings091(s: Run091) {
  const bindings = { ...s.bindings091 }
  for (const id of designation) if (invalidBinding(s, id)) delete bindings[id]
  return bindings
}
export function transformAllowed091(s: RunState, card: RunCard, next: string) {
  if (!is091(s)) return true
  const id = binding(s, card.uid)
  if (!id) return true
  const deck = s.deck.map((c) => (c.uid === card.uid ? { ...c, id: next, baseId: next } : c))
  return !invalidBinding({ ...s, deck }, id)
}
export function editPins091(s: Run091, previous: Run091, cmd: RunCommand) {
  const replacement = 'successor091' in cmd ? cmd.successor091 : undefined
  let replaced = false
  for (const id of designation) {
    const pinned = previous.bindings091[id]
    if (!pinned) continue
    const uid = pinned.find(
      (key) => previous.deck.some((c) => c.uid === key) && !s.deck.some((c) => c.uid === key),
    )
    if (!uid) continue
    const choices = replacement091(previous, cmd)
    if (choices) {
      if (!replacement || !choices.some((c) => c.uid === replacement)) return false
      s.bindings091[id] = pinned.map((key) => (key === uid ? replacement : key))
      replaced = true
    }
  }
  if (!replaced && replacement !== undefined) return false
  if (s.phase === 'SCHOOL' || s.phase === 'MAP' || s.phase === 'MAINTENANCE') {
    for (const id of designation) {
      const uid = invalidBinding(s, id)
      if (!uid || !successors091(s, uid)?.length) continue
      s.repair091 = { id, uid }
      s.reselectTo = s.phase
      s.phase = 'RESELECT'
      break
    }
  }
  return true
}
