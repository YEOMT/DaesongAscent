import { is091 } from './types'
import { cards, type RunCard } from '../core'
import type { Run03, PageRun, Room05, MapNode, Subject } from './types'
import { is04 } from './types'
import { pool04, relicsFor04 } from './pool04'
import { expose, relics04 } from './profile'
import { roll, reachable } from './map'
import { addCard, validDeck } from './term'
import { canUpgrade, canRemove, canCopy, canReserve, relicPool } from './index'
import data from '../../docs/brief/v0.3/data/content.json'
import wording from '../../docs/brief/v0.3/data/advanced.json'

export type EventId = keyof typeof wording.events
type Service = 'COPY' | 'REMOVE' | 'TRANSFORM'
type Location = 'event' | 'help' | 'lunch' | 'infirmary' | 'empty' | 'shop'
export type SchoolRoom = {
  kind: Location
  step: 'choose' | 'receipt' | 'award' | 'extra'
  visitId: string
  eventId?: EventId
  services: Service[]
  stock: string[]
  sold: string[]
  targets: string[]
  offers: Record<string, string[]>
  relic?: string
  roll?: number
  result?: string
  targetUid?: string
  choice?: string
  receipts: string[]
}
export type SchoolAction = {
  kind: 'SCHOOL'
  visitId: string
  successor091?: string
  action:
    | Service
    | 'LEAVE'
    | 'A'
    | 'B'
    | 'HEAL'
    | 'BLOCK'
    | 'RESERVE'
    | 'CLEAN'
    | 'BUY'
    | 'AWARD'
    | 'EXTRA'
    | 'TARGET'
    | 'UPGRADE'
    | 'CANCEL'
  uid?: string
  id?: string
}
export const removalCost = (s: Run03 | PageRun) => 1200 + s.shopRemovals * 400
const pool = (s: Run03, subject: Subject) =>
  is04(s) ? pool04(s, subject) : Array.from({ length: 8 }, (_, i) => subject + '0' + (i + 1))
function sample(s: Run03, stream: string, values: string[], count: number) {
  const ids = values.slice(),
    result: string[] = []
  for (let i = 0; i < count && ids.length; i++) result.push(ids.splice(roll(s, stream, i, ids.length), 1)[0])
  return result
}
const original = (c: RunCard) => !c.temporary && !c.copiedFrom && c.type === 'subject'
const isAttack = (s: Run03, c: RunCard) =>
  canUpgrade(s, c.uid) && (cards[c.id].kind === 'ATTACK' || c.id === 'EN06')
const removableBasic = (s: Run03, c: RunCard) => c.type === 'basic' && canRemove(s, c.uid)
function conversions(s: Run03, c: RunCard) {
  if (!c.subject || c.type !== 'subject' || c.temporary) return []
  const candidates = is04(s)
    ? pool04(
        s,
        c.subject as Subject,
        s.deck.filter((x) => x.uid !== c.uid),
      )
    : pool(s, c.subject as Subject)
  return candidates.filter(
    (id) =>
      id !== c.id &&
      validDeck(
        s.deck.map((x) => (x.uid === c.uid ? { ...x, id, baseId: id } : x)),
        s.ruleset,
      ),
  )
}
function services(s: Run03) {
  const choices: Service[] = []
  if (s.deck.some((c) => canRemove(s, c.uid))) choices.push('REMOVE')
  if (s.deck.some((c) => canCopy(s, c.uid))) choices.push('COPY')
  if (s.deck.some((c) => conversions(s, c).length >= 2)) choices.push('TRANSFORM')
  return choices
}
function extras(s: Run03, id: EventId, from: string) {
  switch (id) {
    case 'E01':
      return s.hp < 80 && reachable(s, 'lunch', from) && s.deck.some((c) => canUpgrade(s, c.uid))
    case 'E06':
      return s.hp > 5
    case 'E07':
      return s.enrolled.length > 0
    case 'E08':
      return (
        s.won >= 400 &&
        !s.reservedUid &&
        s.deck.some((c) => removableBasic(s, c)) &&
        s.deck.some((c) => isAttack(s, c))
      )
    case 'E10':
      return s.won >= 250
    case 'E11':
      return s.enrolled.length === 2 && s.hp > 12 && s.deck.some((c) => canUpgrade(s, c.uid))
    case 'E12':
      return s.deck.filter(original).length >= 3 && (reachable(s, 'help', from) || reachable(s, 'shop', from))
    case 'E14':
      return s.hp > 6 && relicPool(s).length > 0
  }
}
function candidates(s: Run03, from: string) {
  return data.events
    .filter(
      (e) => e.regions.includes(s.region) && !s.seenEvents.includes(e.id) && extras(s, e.id as EventId, from),
    )
    .map((e) => e.id as EventId)
    .sort()
}
export function schoolEligibility(s: Run03, n: MapNode) {
  return {
    event: candidates(s, n.id).length > 0,
    help: services(s).length >= 2,
    shop: s.won >= 700 || (s.won >= 600 && s.hp < 80),
  }
}
export function openSchool(s: Run03, kind: Location): SchoolRoom {
  const r: SchoolRoom = {
    kind,
    step: 'choose',
    visitId: s.visitId,
    stock: [],
    sold: [],
    targets: [],
    services: [],
    offers: {},
    receipts: [],
  }
  switch (kind) {
    case 'event': {
      const valid = candidates(s, s.currentNode)
      if (!valid.length) throw Error('선택 가능한 사건이 없습니다.')
      const id = valid[roll(s, 'event', 0, valid.length)]
      r.eventId = id
      s.seenEvents.push(id)
      if (id === 'E07')
        r.stock = sample(
          s,
          'book',
          s.enrolled.flatMap((k) => pool(s, k)),
          1,
        )
      if (id === 'E11') r.stock = s.enrolled.map((k) => sample(s, 'lab' + k, pool(s, k), 1)[0])
      if (id === 'E14') {
        r.relic = is04(s) ? relicsFor04(s, 1)[0] : sample(s, 'rope', relicPool(s), 1)[0]
        if (is04(s)) expose(s, [r.relic])
      }
      r.targets = s.deck
        .filter((c) =>
          id === 'E08'
            ? removableBasic(s, c) || isAttack(s, c)
            : id === 'E11'
              ? canUpgrade(s, c.uid)
              : id === 'E12'
                ? original(c)
                : false,
        )
        .map((c) => c.uid)
      break
    }
    case 'shop': {
      const first = sample(s, 'shop', pool(s, s.currentTeacher!), 1)[0]
      const second = sample(
        s,
        'shop-plus',
        pool(s, s.enrolled[0]).filter((id) => id !== first),
        1,
      )[0]
      r.stock = [first, second, 'bread', 'removal']
      break
    }
    case 'help': {
      const choices = services(s)
      r.services = sample(s, 'help', choices, 2) as Service[]
      if (r.services.includes('TRANSFORM'))
        for (const c of s.deck) {
          const list = conversions(s, c)
          if (list.length >= 2) r.offers[c.uid] = sample(s, 'change' + c.uid, list, 2)
        }
      break
    }
    case 'lunch':
      if (s.pendingEffects.lunch) {
        delete s.pendingEffects.lunch
        if (s.deck.some((c) => canUpgrade(s, c.uid))) r.step = 'extra'
        else {
          s.hp = Math.min(80, s.hp + 4)
          r.result = '도시락 · 강화 대신 체력 4 회복'
        }
      }
  }
  return r
}
export function eventTargets(s: Run03, r: SchoolRoom, choice: 'A' | 'B') {
  const id = r.eventId
  return s.deck.filter(
    (c) =>
      r.targets.includes(c.uid) &&
      (id === 'E08'
        ? choice === 'A'
          ? removableBasic(s, c)
          : isAttack(s, c)
        : choice === 'A' && (id === 'E11' ? canUpgrade(s, c.uid) : id === 'E12' && original(c))),
  )
}
export function needsTarget(id: EventId, choice: 'A' | 'B') {
  return id === 'E08' || (choice === 'A' && (id === 'E11' || id === 'E12'))
}
export function itemPrice(s: Run03 | PageRun, r: SchoolRoom | Room05, id: string) {
  if (!r.stock.includes(id)) return Infinity
  const base = id === 'bread' ? 600 : id === 'removal' ? removalCost(s) : id === r.stock[0] ? 700 : 900
  return is091(s) && s.relics.includes('B01') ? base * 2 : base
}
const heal = (s: Run03, n: number) => {
  s.hp = Math.min(80, s.hp + n)
}
const grantBlock = (s: Run03, n: number) => {
  s.pendingEffects.block = (s.pendingEffects.block ?? 0) + n
}
function grantEnergy(s: Run03, n: number) {
  s.pendingEffects.energy = (s.pendingEffects.energy ?? 0) + n
}
function outcome(s: Run03, r: SchoolRoom, choice: 'A' | 'B', card?: RunCard) {
  const id = r.eventId!
  const opt = data.events.find((e) => e.id === id)!.choices[choice === 'A' ? 0 : 1]
  if (s.hp <= opt.payHp || s.won < opt.payWon || !extras(s, id, s.currentNode)) return false
  if (needsTarget(id, choice) ? !card || !eventTargets(s, r, choice).includes(card) : !!card) return false
  if (id === 'E14' && (!r.relic || !relicPool(s).includes(r.relic))) return false
  if (card) r.targetUid = card.uid
  r.choice = choice
  s.hp -= opt.payHp
  s.won -= opt.payWon
  const random = opt.outcomes.length > 1
  if (random) r.roll = roll(s, 'event:' + id, 1, 100)
  let endpoint = 0
  const branch = opt.outcomes.findIndex((o) => (r.roll ?? 0) < (endpoint += o.p))
  if (branch < 0) throw Error('사건 확률 누락')
  r.result = opt.outcomes[branch].effect
  r.step = 'receipt'
  const a = choice === 'A'
  switch (id) {
    case 'E01':
      if (a) {
        heal(s, 15)
        addCard(s, 'MED', id, 0, { temporary: true })
      } else s.pendingEffects.lunch = true
      break
    case 'E06':
      if (a) s.won += 650
      else grantBlock(s, 8)
      break
    case 'E07':
      if (a) s.won += 700
      else {
        addCard(s, r.stock[0], id, 1)
        r.result = cards[r.stock[0]].name + ' + 획득'
      }
      break
    case 'E08':
      if (a) s.deck = s.deck.filter((c) => c.uid !== card!.uid)
      else {
        card!.upgrade = 1
        s.reservation = 'event'
        s.reservedUid = card!.uid
        grantEnergy(s, -1)
      }
      r.result = cards[card!.id].name + (a ? ' 제거' : ' 강화 · 다음 첫 손 예약 · 정신력 −1')
      break
    case 'E10':
      if (a) s.pendingEffects.dodge = true
      else {
        grantBlock(s, 5)
        s.pendingEffects.energy2 = (s.pendingEffects.energy2 ?? 0) - 1
      }
      break
    case 'E11':
      if (!a) {
        heal(s, 6)
        s.won += 200
      } else if (branch === 0) r.step = 'award'
      else if (branch === 1) {
        card!.upgrade = 1
        r.result = cards[card!.id].name + ' 강화'
      } else addCard(s, 'BURNT', id)
      break
    case 'E12':
      if (!a) s.won += 300
      else if (branch === 2) for (let i = 0; i < 3; i++) addCard(s, 'BLANK', id, 0, { groupId: s.visitId })
      else
        for (let i = 0; i < (branch === 0 ? 2 : 1); i++)
          addCard(s, card!.id, id, branch === 0 ? 1 : 0, { copiedFrom: card!.uid })
      break
    case 'E14':
      if (!a) grantEnergy(s, 1)
      else if (branch === 0) {
        s.relics.push(r.relic!)
        r.result = (is04(s) ? relics04 : data.relics).find((v) => v.id === r.relic)!.name + ' 획득'
      } else if (branch === 1) s.won += 450
      else addCard(s, 'CRAMP', id, 0, { temporary: true })
  }
  return true
}
type Step = 'stay' | 'done' | 'reselect' | false
export function schoolStep(s: Run03, a: SchoolAction): Step {
  const r = s.room
  if (!r || s.phase !== 'SCHOOL' || r.visitId !== s.visitId || a.visitId !== s.visitId || !a.action)
    return false
  const card = s.deck.find((c) => c.uid === a.uid)
  if (('uid' in a && !card) || ('id' in a && typeof a.id !== 'string')) return false
  const only = (...names: string[]) =>
    Object.keys(a).every((k) => ['kind', 'visitId', 'runId', 'rev', 'phase', 'action', ...names].includes(k))
  const finish = (message: string): Step => {
    r.result = message
    r.step = 'receipt'
    return 'stay'
  }
  if (
    a.action === 'LEAVE' &&
    only() &&
    (r.step === 'receipt' || (r.step === 'choose' && (r.kind === 'shop' || r.kind === 'help')))
  )
    return 'done'
  if (r.step === 'receipt') return false
  if (r.step === 'award') {
    if (a.action !== 'AWARD' || !only('id') || !a.id || !r.stock.includes(a.id)) return false
    addCard(s, a.id, r.eventId!, 1)
    return finish(cards[a.id].name + ' + 획득')
  }
  if (r.step === 'extra') {
    if (a.action !== 'EXTRA' || !only('uid') || !card || !canUpgrade(s, card.uid)) return false
    card.upgrade = 1
    r.result = '도시락 · ' + cards[card.id].name + ' 강화'
    r.step = 'choose'
    return 'stay'
  }
  if (r.kind === 'event') {
    if (!only('uid') || (a.action !== 'A' && a.action !== 'B') || !r.eventId) return false
    return outcome(s, r, a.action, card) ? 'stay' : false
  }
  if (r.kind === 'shop') {
    if (!only('id', 'uid') || a.action !== 'BUY' || !a.id || !r.stock.includes(a.id) || r.sold.includes(a.id))
      return false
    const price = itemPrice(s, r, a.id)
    if (price > s.won || Boolean(card) !== (a.id === 'removal')) return false
    if (a.id === 'bread') {
      if (s.hp >= 80) return false
      heal(s, 12)
      r.result = '빵 · 체력 12 회복'
    } else if (a.id === 'removal') {
      if (!card || !canRemove(s, card.uid)) return false
      s.deck = s.deck.filter((c) => c.uid !== card.uid)
      s.shopRemovals++
      r.result = cards[card.id].name + ' 제거'
    } else {
      const plus = a.id === r.stock[1]
      addCard(s, a.id, 'shop', plus ? 1 : 0)
      r.result = cards[a.id].name + (plus ? ' +' : '') + ' 구입'
    }
    s.won -= price
    r.sold.push(a.id)
    r.receipts.push(a.id)
    r.result += ' · −' + price + '원'
    return card && card.uid === s.reservedUid ? 'reselect' : 'stay'
  }
  if (r.kind === 'help') {
    if (!card || !r.services.some((v) => v === a.action)) return false
    if (
      a.action === 'TRANSFORM' &&
      only('uid', 'id') &&
      a.id &&
      r.offers[card.uid]?.includes(a.id) &&
      conversions(s, card).includes(a.id)
    ) {
      const before = cards[card.id].name
      card.id = card.baseId = a.id
      return finish(before + ' → ' + cards[card.id].name + (card.upgrade ? ' +' : ''))
    }
    if (!only('uid')) return false
    if (a.action === 'COPY' && canCopy(s, card.uid)) {
      addCard(s, card.id, 'help', card.upgrade, { copiedFrom: card.uid })
      return finish(cards[card.id].name + ' 사본 한 장 획득')
    }
    if (a.action === 'REMOVE' && canRemove(s, card.uid)) {
      s.deck = s.deck.filter((c) => c.uid !== card.uid)
      finish(cards[card.id].name + ' 제거')
      return card.uid === s.reservedUid ? 'reselect' : 'stay'
    }
    return false
  }
  if (r.kind === 'lunch') {
    if (
      a.action === 'RESERVE' &&
      only('uid') &&
      card &&
      canReserve(s, card.uid) &&
      s.reservation !== 'reward'
    ) {
      s.reservedUid = card.uid
      s.reservation = 'lunch'
      return finish(cards[card.id].name + ' · 시험 첫 손 예약')
    }
    if (a.action === 'HEAL' && only()) {
      const before = s.hp
      heal(s, 12)
      return finish(before === s.hp ? '체력이 가득 찼어요.' : '체력 ' + (s.hp - before) + ' 회복')
    }
    return false
  }
  const medical = r.kind === 'infirmary'
  const contaminated = (c: RunCard) => !c.temporary && c.type === 'pollution'
  if (medical && a.action === 'CLEAN' && only('uid') && card && contaminated(card)) {
    s.deck = s.deck.filter((c) => c.uid !== card.uid)
    return finish(cards[card.id].name + ' 제거')
  }
  if (a.action === 'HEAL' && only() && s.hp < 80) {
    const before = s.hp
    heal(s, medical ? 16 : 4)
    return finish('체력 ' + (s.hp - before) + ' 회복')
  }
  if (a.action === 'BLOCK' && only() && (!medical || (s.hp === 80 && !s.deck.some(contaminated)))) {
    grantBlock(s, 5)
    return finish('다음 전투 첫 턴 방어 +5')
  }
  return false
}
