import { relics094 } from '../content/relics094'
import { relics093 } from '../content/relics093'
import { relics092 } from '../content/relics092'
import { is091 } from './types'
import { relics091 } from '../content/relics091'
import outcomes from '../data07/event-outcomes.json'
import { cards, type RunCard } from '../core'
import { relics07 } from '../content/catalog07'
import { reserved06 } from './festival'
import { reachable05, roll05 } from './map05'
import { pool05, relicPool05, drawRelics05 } from './pool05'
import { expose } from './profile'
import { mayRemove, mayUpgrade } from './project'
import { tier092 } from './reward06'
import { addCard, validDeck } from './term'
import type { Run07, Room05, EventId07 } from './types'

type Choice = 'A' | 'B'
export const graduationEvent = (id: string): id is EventId07 => Object.hasOwn(outcomes, id)
const original = (c: RunCard) => c.type === 'subject' && !c.temporary && !c.copiedFrom
const basic = (s: Run07) => s.deck.filter((c) => c.type === 'basic' && mayUpgrade(s, c.uid))
const majorPool = (s: Run07, rarity: string) =>
  s.major ? pool05(s, s.major).filter((id) => tier092(s, id) === rarity) : []
function replacements(s: Run07, c: RunCard) {
  if (!original(c) || !c.subject || reserved06(s, c.uid) || 'processed' in c) return []
  const deck = s.deck.filter((x) => x.uid !== c.uid)
  return pool05(s, c.subject, deck).filter(
    (id) =>
      id !== (c.baseId ?? c.id) &&
      tier092(s, id) === tier092(s, c.id) &&
      validDeck([...deck, { ...c, id, baseId: id }], s.ruleset),
  )
}
function targets(s: Run07, id: EventId07, option: Choice) {
  switch (id) {
    case 'E52':
      return s.deck.filter((c) => c.type === 'pollution')
    case 'E54':
      return s.deck.filter(original)
    case 'E55':
      return s.deck.filter((c) =>
        option === 'A'
          ? c.type === 'subject' && c.subject === s.major && mayUpgrade(s, c.uid)
          : c.type === 'basic' && !reserved06(s, c.uid) && mayRemove(s, c.uid),
      )
    case 'E58':
      return s.deck.filter((c) => replacements(s, c).length > 0)
    default:
      return []
  }
}
function canDrawLess(s: Run07) {
  const pending = s.deck.filter((c) => ['MED', 'CRAMP'].includes(c.id)).length > 0 ? 1 : 0
  const regular =
    s.reservedUids.length + Number(!!s.eventUid) + Number(!!s.reservedUid) + Number(!!s.companionUid)
  return 5 + (s.pendingEffects.hand ?? 0) > Math.max(regular, Number(!!s.bossUid), 1) + pending
}
export function eligible07(s: Run07, id: EventId07, spending = reachable05(s, 'shop')) {
  if (s.floor >= 97 || s.local >= 20) return false
  switch (id) {
    case 'E51':
      return spending && basic(s).length > 0 && canDrawLess(s)
    case 'E52':
      return spending && s.hp >= 7 && targets(s, id, 'B').length > 0 && relicPool05(s).length > 0
    case 'E53':
      return s.hp < 80 && 5 + (s.pendingEffects.hand ?? 0) < 9
    case 'E54':
      return (s.ruleset === 'run-0.9.4' || spending) && targets(s, id, 'B').length > 0
    case 'E55':
      return s.stage === 5 && s.won >= 400 && targets(s, id, 'A').length > 0 && targets(s, id, 'B').length > 0
    case 'E56':
      return s.stage === 5 && s.hp >= 6 && majorPool(s, '희귀').length > 0
    case 'E57':
      return s.stage === 5 && (s.ruleset === 'run-0.9.4' || spending) && majorPool(s, '전설').length > 0
    case 'E58':
      return s.stage === 5 && s.hp < 80 && targets(s, id, 'A').length > 0
  }
}

export function branch07(id: EventId07, option: Choice, draw: number) {
  if (!Number.isInteger(draw) || draw < 0 || draw >= 100) throw Error('잘못된 사건 추첨 범위')
  let sum = 0
  const i = outcomes[id][option].findIndex((o) => draw < (sum += o.weight))
  if (i < 0) throw Error('사건 결과 누락')
  return i
}

function targetTask(id: EventId07, option: Choice, branch: number): Room05['task'] {
  if (id === 'E52' && option === 'B') return 'REMOVE'
  if (id === 'E54' && option === 'B' && branch === 0) return 'COPY'
  if (id === 'E55') return option === 'A' ? 'UPGRADE' : 'REMOVE'
  if (id === 'E58' && option === 'A') return 'PICK'
}
export function choose07(s: Run07, r: Room05, id: EventId07, choice: Choice) {
  if (r.visitId !== s.visitId || r.step !== 'choose' || r.choice || !eligible07(s, id)) return false
  r.choice = choice
  r.paid = false
  r.drawSeed = roll05(s, 'event/' + id + '/' + choice, 0, 100)
  r.outcomeId = branch07(id, choice, r.drawSeed)
  const task = targetTask(id, choice, r.outcomeId)
  if (!task) return settle07(s, r, id)
  r.step = 'target'
  r.targets = targets(s, id, choice).map((c) => c.uid)
  r.task = task
  return !!r.targets.length
}

export function settle07(s: Run07, r: Room05, id: EventId07, uid?: string) {
  const choice = r.choice,
    branch = r.outcomeId
  if (
    r.visitId !== s.visitId ||
    r.eventId !== id ||
    r.paid !== false ||
    (choice !== 'A' && choice !== 'B') ||
    branch === undefined ||
    r.drawSeed === undefined ||
    branch !== branch07(id, choice, r.drawSeed) ||
    !eligible07(s, id)
  )
    return false
  const task = targetTask(id, choice, branch)
  const target = task && uid ? targets(s, id, choice).find((c) => c.uid === uid) : undefined
  if (task) {
    if (r.step !== 'target' || task !== r.task || !target || !r.targets.includes(target.uid)) return false
    r.targetUid = target.uid
  } else if (r.step !== 'choose' || uid || r.task) return false
  const before = s.hp,
    money = s.won,
    a = choice === 'A',
    items: string[] = []
  const pick = <T>(rows: T[]) => rows[roll05(s, 'event/' + id + '/item', 0, rows.length)]
  const heal = (n: number) => {
    s.hp = Math.min(80, s.hp + n)
  }
  const blank = () => {
    addCard(s, 'BLANK', id, 0, { groupId: s.visitId })
    items.push(cards.BLANK.name + ' 1장')
  }
  const receive = (rarity: '희귀' | '전설') => {
    const card = pick(majorPool(s, rarity))
    addCard(s, card, id)
    expose(s, [card])
    items.push(cards[card].name + ' 획득')
  }
  const upgrade = (c: RunCard) => {
    c.upgrade = 1
    items.push(cards[c.id].name + ' 강화')
  }
  const remove = (c: RunCard) => {
    s.deck = s.deck.filter((x) => x.uid !== c.uid)
    items.push(cards[c.id].name + ' 제거')
  }
  const hand = (n: number) => {
    s.pendingEffects.hand = (s.pendingEffects.hand ?? 0) + n
    items.push('다음 전투 · 첫 손 ' + (n > 0 ? '+1' : '−1') + '장')
  }
  switch (id) {
    case 'E51':
      if (a) upgrade(pick(basic(s)))
      else {
        s.won += 500
        hand(-1)
      }
      break
    case 'E52':
      if (a) {
        const before = is091(s) && branch === 0 ? drawRelics05(s, 1)[0] : undefined
        s.hp -= 6
        if (branch === 0) {
          const relic = before ?? drawRelics05(s, 1)[0]
          s.relics.push(relic)
          expose(s, [relic])
          items.push(
            (is091(s)
              ? (s.ruleset === 'run-0.9.4'
                  ? relics094
                  : s.ruleset === 'run-0.9.3'
                    ? relics093
                    : s.ruleset === 'run-0.9.2'
                      ? relics092
                      : relics091)[relic].name
              : relics07[relic].name) + ' 획득',
          )
        } else s.won += 250
      } else remove(target!)
      break
    case 'E53':
      heal(a ? 10 : 4)
      if (!a) hand(1)
      break
    case 'E54':
      if (a && s.ruleset === 'run-0.9.4') items.push('변화 없음')
      else if (a) s.won += 300
      else if (branch === 0) {
        addCard(s, target!.id, id, target!.upgrade, { copiedFrom: target!.uid })
        items.push(cards[target!.id].name + (target!.upgrade ? ' +' : '') + ' 사본 1장')
      } else blank()
      break
    case 'E55':
      if (a) upgrade(target!)
      else {
        s.won -= 400
        remove(target!)
      }
      break
    case 'E56':
      if (a) {
        s.hp -= 5
        receive('희귀')
      } else {
        s.pendingEffects.block = (s.pendingEffects.block ?? 0) + 8
        items.push('다음 전투 · 첫 턴 방어 +8')
      }
      break
    case 'E57':
      if (a && s.ruleset === 'run-0.9.4') items.push('변화 없음')
      else if (a) s.won += 450
      else if (branch === 0) receive('전설')
      else blank()
      break
    case 'E58':
      if (a) {
        const card = target!,
          next = pick(replacements(s, card))
        items.push(cards[card.id].name + ' → ' + cards[next].name)
        card.id = card.baseId = next
        expose(s, [next])
      } else heal(6)
      break
  }
  const delta = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n)
  if (s.won !== money) items.unshift(delta(s.won - money) + '원')
  if (s.hp !== before) items.unshift('체력 ' + delta(s.hp - before))
  r.result = items.join(' · ')
  r.line =
    s.ruleset === 'run-0.9.4' && a && (id === 'E54' || id === 'E57')
      ? '걸음을 옮겼다.'
      : outcomes[id][choice][branch].after
  r.paid = true
  r.step = 'receipt'
  s.eventHistory.push({ id, choice, outcomeId: branch, line: r.line, result: r.result, visitId: r.visitId })
  return true
}
