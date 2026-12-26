import { isVisitorMove, moveNames } from '../content/visitors'
import { visitorPlan } from './visitors'
import { disruption, enemies } from '../content'
import type { CombatState, Enemy, Move } from './types'

export const isRush = (move: Move | null) => move === 'rush' || move === 'weakRush'

export const labels: Record<Move, string> = {
  ...moveNames,
  read: '읽기',
  close: '표지 덮기',
  flip: '페이지 넘기기',
  charge: '가속',
  rush: '돌진',
  weakRush: '약한 돌진',
  follow: '뒤꿈치',
  fall: '넘어짐',
  noise: '잡음',
  echo: '돌진 복제',
  example: '예문',
  return: '고쳐쓰기',
  writing: '영작',
}

function attackValues(e: Enemy, move: Move): number[] {
  const attack = enemies[e.id].moves[move]
  return Array.isArray(attack) ? attack : []
}

// Echo snapshots the disrupted rush, not the amount that reached the student.
export function plan(s: CombatState, e: Enemy) {
  const move = e.intent
  const rush = s.enemies.find((x) => x.hp > 0 && isRush(x.intent))
  let base = move ? attackValues(e, move) : []
  if (move === 'writing') base = [base[0] + (e.note ?? 0)]
  if (move === 'echo') {
    const raw = rush && rush.intent ? attackValues(rush, rush.intent)[0] : 0
    base = [Math.floor(Math.max(0, raw - (rush?.disrupted ? disruption : 0)) / 2)]
  }
  const visitor = isVisitorMove(move) ? visitorPlan(s, e, move, base) : undefined
  if (visitor) base = visitor.base
  const hits = base.map((n, i) => Math.max(0, n - (i === 0 && e.disrupted ? disruption : 0)))
  const value = move ? enemies[e.id].moves[move] : undefined
  const block = visitor?.block ?? (value && typeof value === 'object' && 'block' in value ? value.block : 0)
  const next =
    visitor?.next ?? (move === 'charge' ? attackValues(e, e.disrupted ? 'weakRush' : 'rush')[0] : 0)
  const cancelled = visitor?.cancelled ?? (move === 'echo' && (!rush || rush.fallen))
  return { hits: cancelled ? [] : hits, base, block, cancelled, next }
}

export function threatens(s: CombatState, e: Enemy) {
  return plan(s, e).hits.some((n) => n > 0)
}

export function canDisrupt(s: CombatState, e: Enemy) {
  return !e.disrupted && (e.intent === 'charge' || (plan(s, e).hits[0] ?? 0) > 0)
}

export function intentInfo(s: CombatState, e: Enemy) {
  const { hits, block, cancelled, next } = plan(s, e)
  const move = e.intent
  let label = move ? labels[move] : '전투 불능'
  if (move === 'meter') label += ' → 과속 돌진 ' + next
  else if (move === 'slide' && cancelled) label += ' 취소'
  else if (move === 'charge') {
    label += ' → 돌진 ' + next
  } else if (move === 'return') {
    label += ' · 기록 ' + (e.note ?? 0)
  } else if (move === 'echo') {
    label = cancelled ? '복제 취소' : `돌진에 맞으면 추가 ${hits[0]}`
  } else if (block && !hits.length) label += ' · 방어 ' + block
  else if (hits.length) {
    const amount =
      hits.length > 1 && hits.every((n) => n === hits[0]) ? hits[0] + '×' + hits.length : hits.join('+')
    label += ' ' + (amount || '0') + (block ? ' · 방어 ' + block : '')
  }
  return { label, hits, block }
}

export function nextMove(s: CombatState, e: Enemy): Move {
  const loop = enemies[e.id].loop
  const key = loop[(e.index + 1) % loop.length]
  if (key === 'listen') {
    return s.enemies.some((x) => x.hp > 0 && isRush(x.intent)) ? 'echo' : 'noise'
  }
  if (key === 'rush' && e.disrupted) return 'weakRush'
  if (key === 'follow' && e.fallen) return 'fall'
  return key
}
