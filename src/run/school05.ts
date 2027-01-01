import { newEvent094, event094, night094 } from './events094'
import { transformAllowed091 } from './gifts091'
import { is091 } from './types'
import { isRiskEvent08, riskCandidates08, riskStep08 } from './events08'
import { cards, type RunCard } from '../core'
import rules071 from '../data071/event-rules.json'
import { addCard, validDeck } from './term'
import { itemPrice, type SchoolAction } from './school'
import { canCopy, canReserve } from './economy'
import { roll05, sample05, allowQuestionFight } from './map05'
import { pool05, availableCards05 } from './pool05'
import { mayRemove, mayUpgrade } from './project'
import { expose } from './profile'
import { choose05, settleEvent, candidates05 } from './events05'
import { is08, isStoryRun, type PageRun, type Room05, type UnknownKind } from './types'
import { arrive071, isStory071, prospective071, storyStep071 } from './events071'
import { shop071 } from './loot071'
export { publicEvent05 } from './events05'

function replacements(s: PageRun, c: RunCard) {
  if (!c.subject || c.type !== 'subject' || c.temporary) return []
  return pool05(
    s,
    c.subject,
    s.deck.filter((x) => x.uid !== c.uid),
  ).filter(
    (id) =>
      id !== c.id &&
      transformAllowed091(s, c, id) &&
      validDeck(
        s.deck.map((x) => (x.uid === c.uid ? { ...x, id, baseId: id } : x)),
        s.ruleset,
      ),
  )
}
function services(s: PageRun) {
  const possible: Room05['services'] = []
  if (s.deck.some((c) => mayRemove(s, c.uid))) possible.push('REMOVE')
  if (s.deck.some((c) => canCopy(s, c.uid))) possible.push('COPY')
  if (s.deck.some((c) => replacements(s, c).length >= 2)) possible.push('TRANSFORM')
  return possible.filter((action) => !s.usedServices.includes(action))
}

const questionBattle = (s: PageRun) =>
  s.lastUnknown !== 'battle' && allowQuestionFight(s.graph, s.currentNode, s.resolvedPath, s.questionFight)
export function unknownWeights05(s: PageRun) {
  const weights: Partial<Record<UnknownKind, number>> = is08(s)
    ? { event: 75, battle: 25 }
    : isStoryRun(s)
      ? { ...rules071.unknown }
      : { event: 55, battle: 25, help: 15, shop: 5 }
  if (is08(s) && s.resolvedPath.at(-1) === 'event') delete weights.event
  if (s.lastUnknown && s.lastUnknown !== 'event') delete weights[s.lastUnknown]
  if (!questionBattle(s)) delete weights.battle
  if (
    isStoryRun(s)
      ? s.floor >= 97 ||
        !prospective071(
          s,
          !!weights.battle,
          is08(s) ? [...candidates05(s), ...riskCandidates08(s)] : candidates05(s),
        )
      : !candidates05(s).length
  )
    delete weights.event
  if (weights.help && !services(s).length) delete weights.help
  if (s.won < 700 && (s.won < 600 || s.hp === 80)) delete weights.shop
  if (!Object.keys(weights).length) {
    if (s.stage === 5 && !isStoryRun(s)) weights.help = 1
    else weights.empty = 1
  }
  return weights
}
export function resolveUnknown05(s: PageRun): UnknownKind {
  const weights = unknownWeights05(s)
  let roll = roll05(
    s,
    'unknown',
    0,
    Object.values(weights).reduce((sum, n) => sum + n, 0),
  )
  for (const [kind, n] of Object.entries(weights)) {
    if (roll < n) return kind as UnknownKind
    roll -= n
  }
  throw Error('물음표 추첨 범위 오류')
}

export function openSchool05(s: PageRun, kind: Room05['kind']) {
  const r: Room05 = {
    kind,
    visitId: s.visitId,
    step: 'choose',
    stock: [],
    sold: [],
    offers: {},
    targets: [],
    services: [],
    receipts: [],
  }
  switch (kind) {
    case 'event': {
      const canFight = isStoryRun(s) && questionBattle(s)
      let id = isStoryRun(s)
        ? prospective071(
            s,
            canFight,
            is08(s) ? [...candidates05(s), ...riskCandidates08(s)] : candidates05(s),
          )
        : sample05(s, 'scene', candidates05(s), 1)[0]
      if (!id) throw Error('유효한 사건이 없습니다.')
      if (s.ruleset === 'run-0.9.4') {
        const single = isStory071(id) ? rules071.stories[id].kind === 'single' : !isRiskEvent08(id)
        if (single && night094(s)) id = 'E104'
        if (newEvent094(id)) r.canFight = canFight
      }
      if (isStoryRun(s) && isStory071(id)) {
        arrive071(s, r, id, canFight)
        break
      }
      r.eventId = id
      s.seenEvents.push(id)
      break
    }
    case 'help':
      r.services = sample05(s, 'help', services(s), 2)
      if (r.services.includes('TRANSFORM'))
        for (const c of s.deck) {
          const ids = replacements(s, c)
          if (ids.length >= 2) r.offers[c.uid] = sample05(s, 'swap/' + c.uid, ids, 2)
        }
      break
    case 'shop': {
      if (isStoryRun(s)) {
        shop071(s, r)
        break
      }
      const pool = availableCards05(s)
      const fresh = s.remainingPriority.find((id) => pool.includes(id))
      const first =
        fresh ?? sample05(s, 'shop', pool05(s, s.stage === 5 ? s.major! : s.currentTeacher!), 1)[0]
      const second = sample05(
        s,
        'shop+',
        pool.filter((x) => x !== first),
        1,
      )[0]
      r.stock = [first, second, 'bread', 'removal']
      expose(s, [first, second])
      break
    }
    case 'lunch':
      if (s.pendingEffects.lunch) {
        delete s.pendingEffects.lunch
        if (s.deck.some((c) => mayUpgrade(s, c.uid))) r.step = 'extra'
        else {
          const before = s.hp
          s.hp = Math.min(s.hp + 4, 80)
          if (s.hp > before) r.result = '체력 +' + (s.hp - before)
        }
      }
  }
  return r
}
export function schoolStep05(s: PageRun, a: SchoolAction): 'done' | 'stay' | 'fight' | false {
  const r = s.room
  if (!r || s.phase !== 'SCHOOL' || r.visitId !== a.visitId || s.visitId !== a.visitId) return false
  if (s.ruleset === 'run-0.9.4' && r.kind === 'event' && r.eventId && newEvent094(r.eventId))
    return event094(s, r, r.eventId, a)
  if (is08(s) && r.kind === 'event' && r.eventId && isRiskEvent08(r.eventId))
    return riskStep08(s, r, r.eventId, a)
  if (isStoryRun(s) && r.kind === 'event' && r.eventId && isStory071(r.eventId))
    return storyStep071(s, r, r.eventId, a)
  const only = (...args: string[]) =>
    Object.keys(a).every((k) => ['action', 'kind', 'phase', 'runId', 'rev', 'visitId', ...args].includes(k))
  const card = s.deck.find((c) => c.uid === a.uid)
  const finish = (message: string): 'stay' => {
    r.result = message
    r.step = 'receipt'
    return 'stay'
  }
  if (a.action === 'LEAVE' && only() && (r.step === 'choose' || r.step === 'receipt')) return 'done'
  if (r.step === 'receipt') return false
  if (is08(s)) {
    if (r.kind === 'empty' || (r.kind === 'help' && !r.services.length)) return false
    if (
      r.kind === 'infirmary' &&
      r.step === 'choose' &&
      a.action === 'UPGRADE' &&
      only('uid') &&
      card &&
      mayUpgrade(s, card.uid)
    ) {
      card.upgrade = 1
      r.targetUid = card.uid
      return finish(cards[card.id].name + ' 강화')
    }
    if (a.action === 'CLEAN' || a.action === 'BLOCK' || a.action === 'EXTRA') return false
  }
  if (r.step === 'target')
    return a.action === 'TARGET' && only('uid') && !!card && settleEvent(s, r, card.uid) ? 'stay' : false
  if (r.step === 'award')
    return a.action === 'AWARD' &&
      only('id') &&
      typeof a.id === 'string' &&
      settleEvent(s, r, undefined, a.id)
      ? 'stay'
      : false
  if (r.step === 'extra') {
    if (a.action === 'LEAVE' && only()) {
      r.step = 'choose'
      return 'stay'
    }
    if (a.action !== 'EXTRA' || !only('uid') || !card || !mayUpgrade(s, card.uid)) return false
    card.upgrade = 1
    r.step = 'choose'
    r.result = cards[card.id].name + ' 강화'
    return 'stay'
  }
  if (r.kind === 'event')
    return (a.action === 'A' || a.action === 'B') && only() && choose05(s, r, a.action) ? 'stay' : false
  const heal = (n: number) => {
    const before = s.hp
    s.hp = Math.min(80, s.hp + n)
    return '체력 +' + (s.hp - before)
  }
  if (r.kind === 'shop') {
    if (
      a.action !== 'BUY' ||
      !a.id ||
      !r.stock.includes(a.id) ||
      r.sold.includes(a.id) ||
      !(a.id === 'removal' ? only('uid', 'id') : only('id'))
    )
      return false
    const price = itemPrice(s, r, a.id)
    if (price > s.won) return false
    if (a.id === 'bread') {
      if (s.hp >= 80) return false
      r.result = '빵 · ' + heal(12)
    } else if (a.id === 'removal') {
      if (!card || !mayRemove(s, card.uid)) return false
      s.deck = s.deck.filter((c) => c.uid !== card.uid)
      s.shopRemovals++
      r.result = cards[card.id].name + ' 제거'
    } else {
      if (!availableCards05(s).includes(a.id)) return false
      const plus = a.id === r.stock[1]
      addCard(s, a.id, 'shop', plus ? 1 : 0)
      r.result = cards[a.id].name + (plus ? ' +' : '')
    }
    s.won -= price
    r.sold.push(a.id)
    r.receipts.push(a.id)
    r.result += ' · −' + price + '원'
    return 'stay'
  }
  if (r.kind === 'help' && r.services.length) {
    const op = a.action
    if (
      !card ||
      (op !== 'REMOVE' && op !== 'COPY' && op !== 'TRANSFORM') ||
      !r.services.includes(op) ||
      s.usedServices.includes(op)
    )
      return false
    s.usedServices.push(op)
    if (
      op === 'TRANSFORM' &&
      only('uid', 'id') &&
      a.id &&
      r.offers[card.uid]?.includes(a.id) &&
      replacements(s, card).includes(a.id)
    ) {
      const before = cards[card.id].name
      card.id = card.baseId = a.id
      expose(s, r.offers[card.uid])
      return finish(before + ' → ' + cards[card.id].name)
    }
    if (!only('uid')) return false
    if (op === 'COPY' && canCopy(s, card.uid)) {
      addCard(s, card.id, 'help', card.upgrade, { copiedFrom: card.uid })
      return finish(cards[card.id].name + ' 복사')
    }
    if (op === 'REMOVE' && mayRemove(s, card.uid)) {
      s.deck = s.deck.filter((c) => c.uid !== card.uid)
      return finish(cards[card.id].name + ' 제거')
    }
    return false
  }
  if (r.kind === 'lunch') {
    if (a.action === 'RESERVE' && only('uid') && card && canReserve(s, card.uid)) {
      s.bossUid = card.uid
      return finish(cards[card.id].name + ' · 보스 시작 손패')
    }
    return a.action === 'HEAL' && only() && s.hp < 80 ? finish(heal(8)) : false
  }
  const medical = r.kind === 'infirmary'
  if (medical && a.action === 'CLEAN' && only('uid') && card && card.type === 'pollution') {
    s.deck = s.deck.filter((c) => c.uid !== card.uid)
    return finish(cards[card.id].name + ' 제거')
  }
  if (a.action === 'HEAL' && (medical || !is08(s)) && only() && s.hp < 80)
    return finish(heal(medical ? (is091(s) && s.relics.includes('B05') ? 6 : 12) : 4))
  if (a.action === 'BLOCK' && only() && !medical) {
    s.pendingEffects.block = (s.pendingEffects.block ?? 0) + 5
    return finish('방어 +5')
  }
  return false
}
