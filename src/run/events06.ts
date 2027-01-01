import outcomes from '../data06/event-outcomes.json'
import { cards, type RunCard } from '../core'
import { addCard, validDeck } from './term'
import { reserved06 } from './festival'
import { pool05 } from './pool05'
import { expose } from './profile'
import { mayRemove, mayUpgrade } from './project'
import { guaranteedBattle, reachable05, roll05 } from './map05'
import { tier092, refreshable, pastChoices } from './reward06'
import type { FestivalRun, EventId06, Room05 } from './types'

export const festivalEvent = (id: string): id is EventId06 => Object.hasOwn(outcomes, id)

function futureNormal(s: FestivalRun) {
  let avoid = [s.currentNode]
  for (const row of s.graph.slice(s.local - 1, 19)) {
    avoid = row.filter((n) => avoid.includes(n.id) && n.kind !== 'battle').flatMap((n) => n.next)
    if (!avoid.length) return true
  }
  return false
}

function regular(s: FestivalRun, c: RunCard) {
  return c.type === 'subject' && !!c.subject && s.enrolled.some((k) => k === c.subject) && !c.temporary
}
function printStock(s: FestivalRun) {
  return s.deck.filter(
    (c) =>
      regular(s, c) &&
      !c.copiedFrom &&
      !c.upgrade &&
      tier092(s, c.id) === '일반' &&
      !reserved06(s, c.uid) &&
      !('processed' in c),
  )
}
function replacements(s: FestivalRun, a: RunCard, b: RunCard) {
  if (a.id === b.id || a.uid === b.uid) return []
  const deck = s.deck.filter((c) => c.uid !== a.uid && c.uid !== b.uid)
  const choices = (c: RunCard) =>
    pool05(s, c.subject!, deck).filter(
      (id) => id !== a.id && id !== b.id && tier092(s, id) === tier092(s, c.id),
    )
  const second = choices(b)
  const pairs: { first: string; second: string }[] = []
  for (const first of choices(a))
    for (const next of second) {
      if (first === next) continue
      const changed = [...deck, { ...a, id: first, baseId: first }, { ...b, id: next, baseId: next }]
      if (validDeck(changed, s.ruleset)) pairs.push({ first, second: next })
    }
  return pairs
}
function printer(s: FestivalRun, first?: string) {
  const candidates = printStock(s)
  const chosen = first ? candidates.find((c) => c.uid === first) : undefined
  if (first && !chosen) return []
  return candidates.filter((c) =>
    chosen ? replacements(s, chosen, c).length > 0 : candidates.some((b) => replacements(s, c, b).length > 0),
  )
}

function targets(s: FestivalRun, id: EventId06, first?: string) {
  if (id === 'E13') return printer(s, first)
  if (id === 'E24') return s.deck.filter((c) => regular(s, c) && mayUpgrade(s, c.uid))
  if (id === 'E30') return s.deck.filter((c) => mayUpgrade(s, c.uid))
  if (id === 'E37') return s.deck.filter((c) => mayRemove(s, c.uid))
  return []
}

export function eligible06(s: FestivalRun, id: EventId06, spending = reachable05(s, 'shop')) {
  if (s.stage !== 4) return false
  switch (id) {
    case 'E13':
      return spending && printer(s).length >= 2
    case 'E18':
      if (s.ruleset === 'run-0.9.4') return spending && s.won >= 400
      return spending && s.won >= 400 && s.deck.filter((c) => regular(s, c)).length >= 4
    case 'E24':
      return (
        (s.enrolled.includes('TE') || s.enrolled.includes('AR')) &&
        targets(s, id).length > 0 &&
        s.deck.length > 5 &&
        !s.pendingEffects.exchange &&
        (!s.bossUid || guaranteedBattle(s)) &&
        s.deck.filter((c) => reserved06(s, c.uid) || c.temporary).length < 5
      )
    case 'E29':
      return (
        s.enrolled.includes('MA') &&
        s.won >= 350 &&
        futureNormal(s) &&
        pastChoices(s).length > 0 &&
        refreshable(s)
      )
    case 'E30':
      return spending && s.hp >= 5 && futureNormal(s) && targets(s, id).length > 0
    case 'E37':
      return (
        (s.ruleset !== 'run-0.9.4' || (s.pendingEffects.hand ?? 0) <= 2) &&
        s.local < 20 &&
        targets(s, id).length > 0
      )
  }
}
export function branch06(id: EventId06, option: 'A' | 'B', draw: number) {
  if (!Number.isInteger(draw) || draw < 0 || draw >= 100) throw Error('잘못된 사건 추첨 범위')
  let sum = 0
  const i = outcomes[id][option].findIndex((v) => draw < (sum += v.weight))
  if (i < 0) throw Error('사건 결과 누락')
  return i
}
export function choose06(s: FestivalRun, r: Room05, id: EventId06, option: 'A' | 'B') {
  if (r.choice || r.step !== 'choose' || !eligible06(s, id)) return false
  r.choice = option
  r.paid = false
  r.drawSeed = roll05(s, 'event/' + id + '/' + option, 0, 2 ** 32)
  // E13 records the two ordered UIDs before resolving the branch.
  if (id !== 'E13' || option !== 'A')
    r.outcomeId = branch06(id, option, Math.floor((r.drawSeed * 100) / 2 ** 32))
  if (option === 'A' && id === 'E29') {
    r.step = 'award'
    r.stock = pastChoices(s)
    expose(s, r.stock)
    return true
  }
  if ((option === 'A' && ['E13', 'E24', 'E30'].includes(id)) || (option === 'B' && id === 'E37')) {
    r.task = id === 'E13' ? 'PICK' : id === 'E37' ? 'REMOVE' : 'UPGRADE'
    r.step = 'target'
    r.targets = targets(s, id).map((c) => c.uid)
    r.selected = []
    return !!r.targets.length
  }
  return settle06(s, r, id)
}

export function settle06(s: FestivalRun, r: Room05, id: EventId06, targetUid?: string, award?: string) {
  const choice = r.choice
  if (
    r.visitId !== s.visitId ||
    r.eventId !== id ||
    r.paid !== false ||
    (choice !== 'A' && choice !== 'B') ||
    !eligible06(s, id)
  )
    return false
  let selected: RunCard | undefined
  if (r.step === 'target') {
    if (!targetUid || !r.targets.includes(targetUid) || !r.selected) return false
    selected = targets(s, id, r.selected[0]).find((c) => c.uid === targetUid)
    if (!selected) return false
    r.selected.push(targetUid)
    if (id === 'E13' && r.selected.length === 1) {
      r.targets = printer(s, targetUid).map((c) => c.uid)
      return !!r.targets.length
    }
    if (id === 'E13') {
      if (r.selected.length !== 2 || r.drawSeed === undefined) return false
      r.outcomeId = branch06(id, choice, Math.floor((r.drawSeed * 100) / 2 ** 32))
    }
  } else if (r.step === 'award') {
    if (!award || id !== 'E29' || !r.stock.includes(award) || !pastChoices(s).includes(award)) return false
  } else if (r.step !== 'choose' || targetUid || award || r.task) return false
  const branch = r.outcomeId
  if (branch === undefined) return false
  const hp = s.hp,
    won = s.won,
    items: string[] = [],
    a = choice === 'A'
  const upgrade = (c: RunCard) => {
    c.upgrade = 1
    items.push(cards[c.id].name + ' 강화')
  }
  switch (id) {
    case 'E13': {
      if (!a) {
        s.won += 450
        break
      }
      const first = s.deck.find((c) => c.uid === r.selected![0])!,
        second = selected!
      if (branch !== 2) {
        upgrade(first)
        if (!branch) upgrade(second)
      } else {
        const pairs = replacements(s, first, second)
        if (!pairs.length) return false
        const pair = pairs[roll05(s, 'print', 0, pairs.length)]
        const replace = (c: RunCard, id: string) => {
          items.push(cards[c.id].name + ' → ' + cards[id].name)
          c.id = c.baseId = id
        }
        replace(first, pair.first)
        replace(second, pair.second)
        expose(s, [pair.first, pair.second])
      }
      break
    }
    case 'E18':
      s.won += a ? [2000, 250, -400][branch] : s.ruleset === 'run-0.9.4' ? 50 : 200
      break
    case 'E24':
      if (a) {
        upgrade(selected!)
        s.pendingEffects.enemyBlock = 8
        items.push('다음 전투 · 앞 적 방어 +8')
      } else {
        s.hp = Math.min(80, s.hp + 6)
        s.pendingEffects.exchange = true
        items.push('다음 전투 · 시작 손패 교환 1회')
      }
      break
    case 'E29':
      if (a) {
        s.won -= 350
        addCard(s, award!, id)
        items.push(cards[award!].name)
      } else {
        s.canRefresh = true
        items.push('다음 일반전 · 카드 보상 교체 1회')
      }
      break
    case 'E30':
      if (a) {
        s.hp -= 4
        upgrade(selected!)
      } else if (branch === 0) s.won += 800
      else {
        s.forfeit = true
        items.push('다음 일반전 · 보상금 −250원')
      }
      break
    case 'E37':
      if (a) {
        const e = s.pendingEffects
        if (s.ruleset === 'run-0.9.4') s.pendingEffects.hand = (s.pendingEffects.hand ?? 0) + 2
        else e.energy = (e.energy ?? 0) + 2
        e.energy2 = (e.energy2 ?? 0) - 1
        items.push(
          s.ruleset === 'run-0.9.4'
            ? '첫 손 +2장 · 둘째 턴 정신력 −1'
            : '다음 전투 · 첫 턴 정신력 +2 · 둘째 턴 −1',
        )
      } else {
        s.deck = s.deck.filter((c) => c.uid !== selected!.uid)
        items.push(cards[selected!.id].name + ' 제거')
      }
  }
  const delta = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n)
  if (s.won !== won) items.unshift(delta(s.won - won) + '원')
  if (s.hp !== hp) items.unshift('체력 ' + delta(s.hp - hp))
  r.result = items.join(' · ')
  r.line = outcomes[id][choice][branch].after
  r.paid = true
  r.step = 'receipt'
  s.eventHistory.push({ id, choice, outcomeId: branch, line: r.line, result: r.result, visitId: r.visitId })
  return true
}
