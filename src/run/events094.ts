import events from '../data094/events094.json'
import { cards } from '../core'
import { mayUpgrade } from './project'
import { canCopy, canReserve } from './economy'
import { roll05 } from './map05'
import { addCard } from './term'
import type { Run094, EventId094, Room05 } from './types'
import type { SchoolAction } from './school'

const singles = ['E101', 'E102', 'E103'] as const
export const newEvent094 = (id: string): id is EventId094 => ['E101', 'E102', 'E103', 'E104'].includes(id)
const scenes: Record<EventId094, [string, string, string]> = {
  E101: ['교실이 조용하다. 칠판에 자습이라고 쓰여 있다.', 'E11-A', 'E06-B'],
  E102: ['칼라 복사 버튼 옆에 시간표가 놓여 있다.', 'E12-A', 'E36-B'],
  E103: ['누군가 체육복을 흔들며 달려온다.', 'E71-B', 'E14-A'],
  E104: ['불이 켜진 자습실에서 마지막 종이 울린다.', 'E37-A', 'E06-B'],
}
export function scene094(id: EventId094) {
  const [line, left, right] = scenes[id]
  return {
    id,
    title: events.find((r) => r.id === id)!.title,
    line,
    options: { A: { label: '선택', icon: left }, B: { label: '선택', icon: right } },
  }
}
function copyable(s: Run094) {
  return s.deck.filter(
    (c) =>
      c.type === 'subject' &&
      c.subject &&
      s.enrolled.includes(c.subject) &&
      !c.temporary &&
      canCopy(s, c.uid),
  )
}
export function fewer094(s: Run094) {
  const n = 4 + (s.pendingEffects.hand ?? 0)
  const reserved = new Set([s.reservedUid, s.companionUid, s.eventUid, ...s.reservedUids].filter(Boolean))
  const penalty = Number(s.deck.some((c) => ['MED', 'CRAMP'].includes(c.id)))
  return n >= Math.max(1, Math.max(reserved.size, Number(!!s.bossUid)) + penalty)
}
function valid(s: Run094, id: EventId094) {
  switch (id) {
    case 'E101':
      return s.deck.some((c) => mayUpgrade(s, c.uid))
    case 'E102':
      return (
        s.won >= 300 &&
        !s.eventUid &&
        !s.reservedUid &&
        !s.companionUid &&
        !s.reservedUids.length &&
        !s.bossUid &&
        fewer094(s) &&
        copyable(s).length > 0 &&
        s.deck.some((c) => canReserve(s, c.uid))
      )
    case 'E103':
      return s.hp >= 4 && (s.pendingEffects.block ?? 0) <= 10
    case 'E104':
      return !s.night094 && s.floor >= 41 && s.floor <= 79 && s.hp >= 13 && s.won >= 800
  }
}
export function candidates094(s: Run094) {
  return s.stage > 4 ? [] : singles.filter((id) => !s.seenEvents.includes(id) && valid(s, id))
}
// Called only for a committed, unreserved single scene. A miss is also final.
export function night094(s: Run094) {
  if (s.nightChecked094 || !valid(s, 'E104')) return false
  s.nightChecked094 = true
  return roll05(s, 'event094/night', 0, 100) < 3
}
export function event094(
  s: Run094,
  r: Room05,
  id: EventId094,
  a: SchoolAction,
): 'fight' | 'done' | 'stay' | false {
  const only = (arg?: string) =>
    Object.keys(a).every(
      (k) => k === arg || ['action', 'kind', 'visitId', 'runId', 'rev', 'phase'].includes(k),
    )
  if (a.action === 'LEAVE' && only() && (r.step === 'receipt' || r.step === 'choose')) return 'done'
  if (r.paid || !valid(s, id) || s.eventHistory.some((e) => e.visitId === r.visitId)) return false
  const finish = (line: string, result = '변화 없음', fight = false) => {
    r.paid = true
    r.step = 'receipt'
    r.line = line
    r.result = result
    r.receipts.push(r.visitId + '-' + id)
    s.eventHistory.push({ id, visitId: r.visitId, choice: r.choice!, outcomeId: r.outcomeId!, line, result })
    return fight ? ('fight' as const) : ('stay' as const)
  }
  if (r.step === 'target') {
    if (a.action !== 'TARGET' || !a.uid || !only('uid') || !r.targets.includes(a.uid)) return false
    const c = s.deck.find((c) => c.uid === a.uid)
    if (!c) return false
    r.targetUid = c.uid
    if (id === 'E101' && r.task === 'UPGRADE' && mayUpgrade(s, c.uid)) {
      c.upgrade = 1
      return finish('한 문제를 더 풀었다.', cards[c.id].name + ' 강화')
    }
    if (id === 'E102' && r.task === 'COPY' && copyable(s).includes(c)) {
      addCard(s, c.id, id, c.upgrade, { copiedFrom: c.uid })
      return finish('선명하게 두 장이 나왔다.', cards[c.id].name + ' 복사')
    }
    if (id === 'E102' && r.task === 'RESERVE' && canReserve(s, c.uid)) {
      s.won -= 300
      s.eventUid = c.uid
      s.reserveNext094 = true
      return finish('내일 시간표를 맨 위에 꽂았다.', '−300원 · ' + cards[c.id].name + ' 첫 손 예약')
    }
    return false
  }
  if (r.step !== 'choose' || r.choice || !only() || (a.action !== 'A' && a.action !== 'B')) return false
  const first = a.action === 'A'
  const n = roll05(s, 'event/' + id + '/' + a.action, 0, 100)
  r.drawSeed = n
  r.choice = a.action
  r.outcomeId = 0
  r.paid = false
  switch (id) {
    case 'E101':
      if (!first) return finish('복도 끝에서 종이 울렸다.')
      if (n < 50) {
        r.step = 'target'
        r.task = 'UPGRADE'
        r.targets = s.deck.filter((c) => mayUpgrade(s, c.uid)).map((c) => c.uid)
        return 'stay'
      }
      if (n < 80 || !r.canFight) {
        r.outcomeId = 1
        return finish('옆 반이었다.')
      }
      r.outcomeId = 2
      return finish('담임 선생님이 문을 열었다.', '일반 전투', true)
    case 'E102':
      if (!first || n < 40) {
        r.step = 'target'
        r.task = first ? 'COPY' : 'RESERVE'
        r.targets = (first ? copyable(s) : s.deck.filter((c) => canReserve(s, c.uid))).map((c) => c.uid)
        return 'stay'
      }
      if (n < 75) {
        r.outcomeId = 1
        return finish('흑백 시간표만 나왔다.')
      }
      r.outcomeId = 2
      s.pendingEffects.hand = (s.pendingEffects.hand ?? 0) - 1
      return finish('용지가 걸렸다.', '다음 전투 첫 손 −1장')
    case 'E103': {
      if (first && n >= 80) {
        r.outcomeId = 2
        s.pendingEffects.energy = (s.pendingEffects.energy ?? 0) - 1
        return finish('수업 도중 반납했다.', '다음 전투 첫 턴 정신력 −1')
      }
      if (first && n >= 45) {
        r.outcomeId = 1
        return finish('바지만 두 벌이었다.')
      }
      const block = first ? 14 : 8
      if (!first) s.hp -= 3
      s.pendingEffects.block = (s.pendingEffects.block ?? 0) + block
      return finish(
        first ? '반장 체육복이 딱 맞는다.' : '뛰어가서 빌려왔다.',
        (first ? '' : '체력 −3 · ') + '시작 방어 +' + block,
      )
    }
    case 'E104':
      if (!first) return finish('교문을 나섰다.')
      s.won -= 800
      s.hp -= 12
      s.night094 = true
      return finish('밤 늦게까지 책을 펼쳤다.', '체력 −12 · −800원 · 매 전투 첫 턴 정신력 +1')
  }
}
