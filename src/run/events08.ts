import { cards } from '../core'
import { settlement } from '../data08/learning.json'
import { canCopy } from './economy'
import { reserved06 } from './festival'
import { guaranteedNormal08 } from './map08'
import { availableCards05, pool05 } from './pool05'
import { mayUpgrade } from './project'
import { strictRarity } from './reward06'
import { addCard, validDeck } from './term'
import type { SchoolAction } from './school'
import type { EventId08, Ledger08, Run08, Room05 } from './types'

const ids: EventId08[] = ['E97', 'E98', 'E99', 'E100']
export const isRiskEvent08 = (id: string): id is EventId08 => ids.some((key) => id === key)
const stageOf = (floor: number) => Math.floor((floor - 1) / 20)
function canEarn(s: Run08, floor = s.floor) {
  return (
    s.ledger.filter((row) => row.type === 'riskPaid' && stageOf(row.floor) === stageOf(floor)).length <
    settlement.eventCapPerStage
  )
}
// Combat commands share most of the prior run until a fight ends. Reassign
// the ledger instead of mutating any array owned by the previous state.
export function record08(s: Run08, type: Ledger08['type'], floor = s.floor, eventId?: EventId08) {
  if (s.ledger.some((x) => x.floor === floor && x.type === type)) return
  if (type === 'clear' && !settlement.milestones[stageOf(floor)].includes(floor)) return
  if (type === 'riskPaid' && (!eventId || !canEarn(s, floor))) return
  s.ledger = [...s.ledger, { type, floor, ...(eventId ? { eventId } : {}) }]
}

// The risk and its price are intentionally public, as is the point cap.
// Reuse inventory art for the four choices, never the hidden story outcome.
export function riskScene08(s: Run08, id: EventId08) {
  const point = canEarn(s) ? ' · 학습 +1' : ' · 이번 구간 사건 점수 상한'
  const scene = (title: string, line: string, a: string, b: string, iconA: string, iconB: string) => ({
    id,
    title,
    line,
    options: { A: { icon: iconA, label: a }, B: { icon: iconB, label: b } },
  })
  switch (id) {
    case 'E97':
      return scene(
        '야간 실습실',
        '불이 꺼진 실습실에서 마지막 장비가 돌아간다.',
        '체력 6 소모 · 카드 하나 강화' + point,
        '다음 일반 전투 적 모두 방어 +5 · 승리 시 교과 카드 선택' + point,
        'E08-B',
        'E11-A',
      )
    case 'E98':
      return scene(
        '매점의 마지막 도시락',
        '계산대 옆에 도시락 하나가 남았다.',
        '400원 지불 · 체력 +' + Math.min(10, 80 - s.hp),
        '500원 받기 · 다음 전투 첫 손에 임시 오염' + point,
        'E01-A',
        'E32-A',
      )
    case 'E99':
      return scene(
        '고장 난 복사기',
        '복사기에 걸린 종이를 꺼내자 빈 종이가 딸려 나온다.',
        '카드 하나 복사 · 오염 1장 추가' + point,
        '300원 지불 · 기본기를 이번 교과 일반 카드로 교체',
        'E12-A',
        'E35-A',
      )
    case 'E100':
      return scene(
        '시험 감독 대타',
        '“다음 시간까지 잠깐만 도와줄래?”',
        '다음 일반 전투 첫 턴 정신력 −1' + (canEarn(s) ? ' · 승리 시 학습 +1' : point),
        '돌아가기',
        'E06-A',
        'E06-B',
      )
  }
}
function common(s: Run08) {
  const subjects = s.stage === 5 ? [s.major!] : s.teachers
  return subjects.flatMap((k) => pool05(s, k)).filter((id) => strictRarity(id) === '일반')
}
function swaps(s: Run08, uid: string) {
  const old = s.deck.find((c) => c.uid === uid)
  if (!old || old.type !== 'basic' || old.copiedFrom || old.temporary || reserved06(s, uid)) return []
  const remaining = s.deck.filter((c) => c.uid !== uid)
  return common(s).filter((id) => {
    const subject = s.enrolled.find((k) => id.startsWith(k))
    return (
      !!subject &&
      pool05(s, subject, remaining).includes(id) &&
      validDeck([...remaining, { ...old, subject, id, baseId: id, type: 'subject', upgrade: 0 }], s.ruleset)
    )
  })
}
const swapTargets = (s: Run08) => s.deck.filter((c) => swaps(s, c.uid).length)
function acceptsDebt(s: Run08) {
  const forced = new Set([s.reservedUid, s.companionUid, s.eventUid, ...s.reservedUids].filter(Boolean)).size
  return (
    !s.deck.some((c) => c.id === 'MED' || c.id === 'CRAMP') && forced + 1 <= 5 + (s.pendingEffects.hand ?? 0)
  )
}
function eligible(s: Run08, id: EventId08) {
  if (s.risk08 || s.floor >= 97) return false
  switch (id) {
    case 'E97':
      return (
        s.hp > 6 &&
        s.deck.some((c) => mayUpgrade(s, c.uid)) &&
        guaranteedNormal08(s) &&
        !s.pendingEffects.enemyBlock &&
        availableCards05(s).length > 0
      )
    case 'E98':
      return s.won >= 400 && s.hp < 80 && acceptsDebt(s) && guaranteedNormal08(s)
    case 'E99':
      return s.won >= 300 && s.deck.some((c) => canCopy(s, c.uid)) && swapTargets(s).length > 0
    case 'E100':
      return guaranteedNormal08(s) && !s.pendingEffects.energy
  }
}
export function riskCandidates08(s: Run08) {
  return ids.filter((id) => !s.seenEvents.includes(id) && eligible(s, id))
}
export function riskStep08(s: Run08, r: Room05, id: EventId08, a: SchoolAction): 'stay' | 'done' | false {
  const only = (arg?: string) =>
    Object.keys(a).every(
      (k) => k === arg || ['action', 'kind', 'visitId', 'runId', 'rev', 'phase'].includes(k),
    )
  if (a.action === 'LEAVE' && only() && (r.step === 'receipt' || r.step === 'choose')) return 'done'
  if (r.paid || !eligible(s, id) || s.eventHistory.some((e) => e.visitId === r.visitId)) return false
  if (a.action === 'CANCEL' && only() && (r.step === 'target' || r.step === 'award')) {
    r.step = 'choose'
    r.targets = []
    r.stock = []
    delete r.choice
    delete r.task
    delete r.targetUid
    return 'stay'
  }
  const finish = (result: string): 'stay' => {
    r.paid = true
    r.step = 'receipt'
    r.result = result
    r.line = riskScene08(s, id).line
    r.receipts.push(r.visitId + '-' + id)
    s.eventHistory.push({ id, choice: r.choice!, outcomeId: 0, visitId: r.visitId, line: r.line, result })
    return 'stay'
  }
  const point = canEarn(s) ? ' · 학습 +1' : ''
  if (r.step === 'choose') {
    if (!only() || r.choice || (a.action !== 'A' && a.action !== 'B')) return false
    r.choice = a.action
    const first = r.choice === 'A'
    if ((id === 'E97' && first) || id === 'E99') {
      const targets =
        id === 'E97'
          ? s.deck.filter((c) => mayUpgrade(s, c.uid))
          : first
            ? s.deck.filter((c) => canCopy(s, c.uid))
            : swapTargets(s)
      r.task = id === 'E97' ? 'UPGRADE' : first ? 'COPY' : 'PICK'
      r.targets = targets.map((c) => c.uid)
      r.step = 'target'
      return r.targets.length ? 'stay' : false
    }
    if (id === 'E98' && first) {
      const gain = Math.min(80 - s.hp, 10)
      s.won -= 400
      s.hp += gain
      return finish('−400원 · 체력 +' + gain)
    }
    if (id === 'E100' && !first) return finish('시험 감독을 사양했다.')
    s.risk08 = { eventId: id, floor: s.floor }
    if (id === 'E98') {
      addCard(s, 'MED', id, 0, { temporary: true })
      s.won += 500
      return finish('+500원 · 다음 전투 첫 손에 임시 오염' + point)
    }
    return finish(
      id === 'E97'
        ? '다음 일반 전투 적 모두 방어 +5 · 승리 시 교과 카드 선택' + point
        : '다음 일반 전투 첫 턴 정신력 −1' + (point ? ' · 승리 시 학습 +1' : ' · 이번 구간 사건 점수 상한'),
    )
  }
  if (r.step === 'target' && a.action === 'TARGET' && a.uid && only('uid') && r.targets.includes(a.uid)) {
    const card = s.deck.find((c) => c.uid === a.uid)
    if (!card) return false
    r.targetUid = card.uid
    if (id === 'E99' && r.choice === 'B') {
      r.stock = swaps(s, card.uid)
      r.step = 'award'
      return r.stock.length ? 'stay' : false
    }
    if (r.choice !== 'A') return false
    if (id === 'E97' && mayUpgrade(s, card.uid)) {
      s.hp -= 6
      card.upgrade = 1
      record08(s, 'riskPaid', s.floor, id)
      return finish(cards[card.id].name + ' 강화 · 체력 −6' + point)
    }
    if (id === 'E99' && canCopy(s, card.uid)) {
      addCard(s, card.id, id, card.upgrade, { copiedFrom: card.uid })
      addCard(s, 'BLANK', id, 0, { groupId: r.visitId })
      record08(s, 'riskPaid', s.floor, id)
      return finish(cards[card.id].name + ' 복사 · 오염 1장' + point)
    }
  }
  if (
    r.step === 'award' &&
    id === 'E99' &&
    r.choice === 'B' &&
    a.action === 'AWARD' &&
    only('id') &&
    a.id &&
    r.targetUid &&
    r.stock.includes(a.id) &&
    swaps(s, r.targetUid).includes(a.id)
  ) {
    s.won -= 300
    s.deck = s.deck.filter((c) => c.uid !== r.targetUid)
    addCard(s, a.id, id)
    return finish('−300원 · ' + cards[a.id].name + ' 교체')
  }
  return false
}
