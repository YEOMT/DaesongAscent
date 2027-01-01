import { relics094 } from '../content/relics094'
import { newEvent094, candidates094, fewer094, scene094 } from './events094'
import { relics093 } from '../content/relics093'
import { tier092 } from './reward06'
import { relics092 } from '../content/relics092'
import { is091 } from './types'
import { relics091 } from '../content/relics091'
import { isRiskEvent08, riskScene08 } from './events08'
import scenes07 from '../data07/event-scenes.json'
import { isStory071, publicScene071 } from './events071'
import { graduationEvent, choose07, settle07, eligible07 } from './events07'
import scenes06 from '../data06/event-scenes.json'
import { choose06, settle06, festivalEvent, eligible06 } from './events06'
import scenes from '../data05/event-scenes.json'
import outcomes from '../data05/event-outcomes.json'
import { cards, effectiveCard, type RunCard } from '../core'
import { relics07 } from '../content/catalog07'
import { canReserve } from './economy'
import { mayRemove, mayUpgrade } from './project'
import { roll05, sample05, reachable05, guaranteedBattle } from './map05'
import { drawRelics05, relicPool05, availableCards05, legendary05 } from './pool05'
import { expose, relics04 } from './profile'
import { addCard } from './term'
import {
  isFestivalRun,
  is07,
  isStoryRun,
  is08,
  type EventId07,
  type PageRun,
  type Room05,
  type EventId05,
  type EventId06,
} from './types'

export function publicEvent05(s: PageRun) {
  const room = s.room
  if (s.phase !== 'SCHOOL' || room?.kind !== 'event' || room.step !== 'choose' || !room.eventId) return null
  if (newEvent094(room.eventId)) return s.ruleset === 'run-0.9.4' ? scene094(room.eventId) : null
  if (isRiskEvent08(room.eventId)) return is08(s) ? riskScene08(s, room.eventId) : null
  if (isStory071(room.eventId)) return isStoryRun(s) ? publicScene071(s) : null
  return structuredClone(
    graduationEvent(room.eventId)
      ? scenes07[room.eventId]
      : festivalEvent(room.eventId)
        ? scenes06[room.eventId]
        : scenes[room.eventId],
  )
}
const basic = (s: PageRun, c: RunCard) => c.type === 'basic' && mayRemove(s, c.uid)
const attack = (s: PageRun, c: RunCard) =>
  mayUpgrade(s, c.uid) &&
  ['ATTACK', 'BY_MODE'].includes(effectiveCard(c.id, c.upgrade, undefined, s.ruleset).kind)
const original = (c: RunCard) => !c.temporary && !c.copiedFrom && c.type === 'subject'
const previousCards = (s: PageRun) => availableCards05(s, s.enrolled.slice(0, s.stage === 4 ? 3 : -1))
const hasReservation = (s: PageRun) =>
  !!(
    s.reservedUid ||
    s.companionUid ||
    s.eventUid ||
    s.bossUid ||
    (isFestivalRun(s) && s.reservedUids.length)
  )
const thirdEvents = new Set(['E31', 'E32', 'E33', 'E34', 'E35', 'E36'])
function eligible(s: PageRun, id: EventId05, spending: boolean) {
  if (
    is08(s) &&
    (id === 'E01' ||
      (id === 'E08' && s.risk08?.eventId === 'E100') ||
      (s.ruleset !== 'run-0.9.4' &&
        ['E14', 'E36'].includes(id) &&
        s.unlock08.energy + (s.pendingEffects.energy ?? 0) >= 8))
  )
    return false
  if (thirdEvents.has(id) && s.stage < 3) return false
  if (s.ruleset === 'run-0.9.4') {
    if (id === 'E07' && (s.hp <= 4 || !fewer094(s))) return false
    if (id === 'E31' && s.won < 150) return false
    if (id === 'E34' && (s.hp <= 6 || !fewer094(s))) return false
  }
  const upgrades = () => s.deck.some((c) => mayUpgrade(s, c.uid))
  switch (id) {
    case 'E01':
      return s.hp < 80 && reachable05(s, 'lunch') && upgrades()
    case 'E06':
      return spending && s.hp > 5
    case 'E07':
      return spending && availableCards05(s).length > 0
    case 'E08':
      return (
        s.won >= 400 &&
        !hasReservation(s) &&
        s.deck.some((c) => basic(s, c)) &&
        s.deck.some((c) => attack(s, c))
      )
    case 'E10':
      return s.won >= 250 && !s.pendingEffects.dodge
    case 'E11':
      return (
        s.enrolled.length >= 2 &&
        s.hp > 12 &&
        (!is07(s) || s.ruleset === 'run-0.9.4' || spending) &&
        upgrades() &&
        availableCards05(s).length >= 2
      )
    case 'E12':
      return (
        (s.ruleset === 'run-0.9.4' || spending) &&
        s.enrolled.length >= 2 &&
        s.deck.filter(original).length >= 3
      )
    case 'E14':
      return spending && s.hp > 6 && relicPool05(s).length > 0
    case 'E31':
      return spending && s.hp > 7 && s.hp < 80 && relicPool05(s).length > 0
    case 'E32':
      return spending && s.hp < 80
    case 'E33':
      return (
        (s.ruleset === 'run-0.9.4' || spending) &&
        s.won >= 400 &&
        upgrades() &&
        availableCards05(s).some((id) =>
          s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
            ? tier092(s, id) === '전설'
            : legendary05(id),
        )
      )
    case 'E34':
      return spending && previousCards(s).length >= 2
    case 'E35':
      return s.won >= 400 && s.deck.some((c) => basic(s, c)) && s.deck.some(original)
    case 'E36':
      return s.hp > 4 && !hasReservation(s) && guaranteedBattle(s) && s.deck.some((c) => canReserve(s, c.uid))
  }
}
export function candidates05(s: PageRun) {
  const spending = reachable05(s, 'shop')
  const valid = (Object.keys(scenes) as EventId05[]).filter(
    (id) => !s.seenEvents.includes(id) && eligible(s, id, spending),
  )
  const additional = is07(s)
    ? (Object.keys(scenes07) as EventId07[]).filter(
        (id) => !s.seenEvents.includes(id) && eligible07(s, id, spending),
      )
    : []
  const single = s.ruleset === 'run-0.9.4' ? candidates094(s) : []
  if (isFestivalRun(s) && s.stage === 4) {
    const extra = (Object.keys(scenes06) as EventId06[]).filter(
      (id) => !s.seenEvents.includes(id) && eligible06(s, id, spending),
    )
    if (!isStoryRun(s) && extra.length && !s.seenEvents.some(festivalEvent)) return extra
    return [...valid, ...extra, ...additional, ...single]
  }
  if (!isStoryRun(s) && s.stage === 3 && !s.seenEvents.some((k) => thirdEvents.has(k))) {
    const fresh = valid.filter((id) => thirdEvents.has(id))
    if (fresh.length) return fresh
  }
  return [...valid, ...additional, ...single]
}
function taskFor(id: EventId05, a: boolean, branch: number): Room05['task'] {
  if (id === 'E08') return a ? 'REMOVE' : 'UPGRADE'
  if (id === 'E35') return a ? 'REMOVE' : 'COPY'
  if ((id === 'E11' && a && branch === 1) || (id === 'E33' && !a && branch === 1)) return 'UPGRADE'
  if (id === 'E12' && a && branch !== 2) return 'COPY'
  if (id === 'E36' && !a) return 'RESERVE'
}
function legalTargets(s: PageRun, room: Room05) {
  return s.deck.filter((c) => {
    switch (room.task) {
      case 'REMOVE':
        return basic(s, c)
      case 'UPGRADE':
        return room.eventId === 'E08' ? attack(s, c) : mayUpgrade(s, c.uid)
      case 'COPY':
        return original(c)
      case 'RESERVE':
        return canReserve(s, c.uid)
      default:
        return false
    }
  })
}
export function choose05(s: PageRun, room: Room05, choice: 'A' | 'B') {
  const id = room.eventId
  if (id && (isStory071(id) || isRiskEvent08(id) || newEvent094(id))) return false
  if (id && graduationEvent(id)) return is07(s) && choose07(s, room, id, choice)
  if (id && festivalEvent(id)) return isFestivalRun(s) && choose06(s, room, id, choice)
  if (!id || room.step !== 'choose' || room.choice || !eligible(s, id, reachable05(s, 'shop'))) return false
  const draw = roll05(s, 'event/' + id + '/' + choice, 0, 100)
  let cutoff = 0
  const branch = outcomes[id][choice].findIndex((o) => draw < (cutoff += o.weight))
  if (branch < 0) throw Error('사건 결과 누락')
  if (s.ruleset === 'run-0.9.4') room.drawSeed = draw
  room.choice = choice
  room.outcomeId = branch
  room.paid = false
  const task = taskFor(id, choice === 'A', branch)
  if (task) {
    room.task = task
    room.targets = legalTargets(s, room).map((c) => c.uid)
    room.step = 'target'
    return !!room.targets.length
  }
  if ((id === 'E11' && choice === 'A' && branch === 0) || (id === 'E34' && choice === 'B')) {
    room.stock = sample05(s, 'award', id === 'E11' ? availableCards05(s) : previousCards(s), 2)
    if (room.stock.length !== 2) return false
    expose(s, room.stock)
    room.step = 'award'
    return true
  }
  return settleEvent(s, room)
}
export function settleEvent(s: PageRun, r: Room05, targetUid?: string, award?: string) {
  const id = r.eventId,
    choice = r.choice,
    branch = r.outcomeId
  if (id && (isStory071(id) || isRiskEvent08(id) || newEvent094(id))) return false
  if (id && graduationEvent(id)) return is07(s) && !award && settle07(s, r, id, targetUid)
  if (id && festivalEvent(id)) return isFestivalRun(s) && settle06(s, r, id, targetUid, award)
  if (!id || r.paid !== false || branch === undefined || (choice !== 'A' && choice !== 'B')) return false
  if (!eligible(s, id, reachable05(s, 'shop'))) return false
  const card = targetUid ? legalTargets(s, r).find((x) => x.uid === targetUid) : undefined
  if (r.step === 'target') {
    if (!card || !r.targets.includes(card.uid)) return false
    r.targetUid = card.uid
  } else if (r.step === 'award') {
    if (!award || !r.stock.includes(award)) return false
  } else if (r.step !== 'choose' || targetUid || award || r.task) return false
  const a = choice === 'A',
    hp = s.hp,
    cash = s.won,
    items: string[] = []
  const gain = (n: number) => {
    s.hp = Math.min(80, s.hp + n)
  }
  const block = (n: number) => {
    s.pendingEffects.block = (s.pendingEffects.block ?? 0) + n
    items.push('방어 +' + n)
  }
  const energy = (n: number) => {
    s.pendingEffects.energy = (s.pendingEffects.energy ?? 0) + n
    items.push('정신력 ' + (n > 0 ? '+' : '−') + Math.abs(n))
  }
  const awardCard = (k: string, upgrade: 0 | 1 = 1) => {
    addCard(s, k, id, upgrade)
    expose(s, [k])
    items.push(cards[k].name + (upgrade ? ' +' : ''))
  }
  const status = (k: 'MED' | 'CRAMP' | 'BURNT' | 'BLANK', n = 1) => {
    for (let j = 0; j < n; j++)
      addCard(s, k, id, 0, k === 'BLANK' ? { groupId: s.visitId } : k === 'BURNT' ? {} : { temporary: true })
    items.push(cards[k].name + ' ' + n + '장')
  }
  const priorRelic =
    is091(s) && !branch && ((id === 'E14' && a) || (id === 'E31' && !a)) ? drawRelics05(s, 1)[0] : undefined
  const grantRelic = () => {
    const key = priorRelic ?? drawRelics05(s, 1)[0]
    s.relics.push(key)
    expose(s, [key])
    items.push(
      is091(s)
        ? (s.ruleset === 'run-0.9.4'
            ? relics094
            : s.ruleset === 'run-0.9.3'
              ? relics093
              : s.ruleset === 'run-0.9.2'
                ? relics092
                : relics091)[key].name
        : (relics04.find((r) => r.id === key)?.name ?? relics07[key].name),
    )
  }
  const remove = () => {
    s.won -= 400
    s.deck = s.deck.filter((c) => c.uid !== card!.uid)
    items.push(cards[card!.id].name + ' 제거')
  }
  const upgrade = () => {
    card!.upgrade = 1
    items.push(cards[card!.id].name + ' 강화')
  }
  const copy = (n: number, up: 0 | 1) => {
    for (let i = 0; i < n; i++) addCard(s, card!.id, id, up, { copiedFrom: card!.uid })
    items.push(cards[card!.id].name + (up ? ' +' : '') + ' 복사본 ' + n + '장')
  }
  const reserve = () => {
    // E08 reserves the next actual opening. A late choice can therefore
    // share 98's one explicit slot with lunch or the final study period.
    if (s.stage === 5 && !reachable05(s, 'battle') && !reachable05(s, 'elite')) s.bossUid = card!.uid
    else s.eventUid = card!.uid
    items.push(cards[card!.id].name + ' · 시작 손패')
  }
  const final = s.ruleset === 'run-0.9.4'
  const smaller = () => {
    if (s.ruleset !== 'run-0.9.4') return
    s.pendingEffects.hand = (s.pendingEffects.hand ?? 0) - 1
    items.push('다음 전투 첫 손 −1장')
  }
  const leave = final && (a ? id === 'E33' : ['E11', 'E12', 'E14'].includes(id))
  if (leave) items.push('변화 없음')
  else
    switch (id) {
      case 'E01':
        if (a) {
          gain(15)
          status('MED')
        } else {
          s.pendingEffects.lunch = true
          items.push('다음 급식 · 강화 1회')
        }
        break
      case 'E06':
        if (a) {
          gain(-5)
          s.won += 650
        } else block(8)
        break
      case 'E07':
        if (final) {
          if (a) gain(-4)
          else smaller()
        }
        if (a) s.won += 700
        else awardCard(sample05(s, 'award', availableCards05(s), 1)[0])
        break
      case 'E08':
        if (a) remove()
        else {
          upgrade()
          reserve()
          energy(-1)
        }
        break
      case 'E10':
        if (a) {
          s.won -= 250
          s.pendingEffects.dodge = true
          items.push('회피 1')
        } else {
          block(5)
          s.pendingEffects.energy2 = (s.pendingEffects.energy2 ?? 0) - 1
          items.push('두 번째 턴 정신력 −1')
        }
        break
      case 'E11':
        if (!a) {
          gain(6)
          s.won += 200
        } else {
          gain(-12)
          if (branch === 0) awardCard(award!)
          else if (branch === 1) upgrade()
          else status('BURNT')
        }
        break
      case 'E12':
        if (!a) s.won += 300
        else if (branch === 2) status('BLANK', 3)
        else if (!branch) copy(2, 1)
        else copy(1, 0)
        break
      case 'E14':
        if (!a) energy(1)
        else {
          gain(-6)
          if (!branch) grantRelic()
          else if (branch === 1) s.won += 450
          else status('CRAMP')
        }
        break
      case 'E31':
        if (a) {
          if (final) s.won -= 150
          gain(6)
        } else {
          gain(-7)
          if (!branch) grantRelic()
          else s.won += 500
        }
        break
      case 'E32':
        if (a) s.won += 600
        else {
          gain(14)
          status('MED')
        }
        break
      case 'E33':
        if (a) s.won += 300
        else {
          s.won -= 400
          if (!branch)
            awardCard(
              sample05(
                s,
                'legendary',
                availableCards05(s).filter((id) =>
                  s.ruleset === 'run-0.9.2' || s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
                    ? tier092(s, id) === '전설'
                    : legendary05(id),
                ),
                1,
              )[0],
              0,
            )
          else if (branch === 1) upgrade()
          else status('BLANK', 2)
        }
        break
      case 'E34':
        if (final) {
          if (a) smaller()
          else gain(-6)
        }
        if (a) s.won += final ? 500 : 800
        else awardCard(award!)
        break
      case 'E35':
        if (a) remove()
        else if (!branch) copy(1, 1)
        else {
          copy(1, 0)
          status('BURNT')
        }
        break
      case 'E36':
        if (a) block(6)
        else {
          gain(-4)
          reserve()
          if (!final) energy(1)
        }
        break
    }
  const delta = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n)
  if (s.won !== cash) items.unshift(delta(s.won - cash) + '원')
  if (s.hp !== hp) items.unshift('체력 ' + delta(s.hp - hp))
  r.result = items.join(' · ')
  r.line = leave ? '발걸음을 돌렸다.' : outcomes[id][choice][branch].after
  r.paid = true
  r.step = 'receipt'
  s.eventHistory.push({ id, choice, outcomeId: branch, line: r.line, result: r.result, visitId: r.visitId })
  return true
}
