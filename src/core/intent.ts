import { disruption, enemies } from '../content'
import type { CombatState, Enemy, Move } from './types'

export const isRush = (move: Move | null) => move === 'rush' || move === 'weakRush'

const labels: Record<Move, string> = {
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
  if (move === 'echo') {
    const raw = rush && rush.intent ? attackValues(rush, rush.intent)[0] : 0
    base = [Math.floor(Math.max(0, raw - (rush?.disrupted ? disruption : 0)) / 2)]
  }
  const hits = base.map((n, i) => Math.max(0, n - (i === 0 && e.disrupted ? disruption : 0)))
  const value = move ? enemies[e.id].moves[move] : undefined
  const block = value && typeof value === 'object' && 'block' in value ? value.block : 0
  return { hits, base, block, cancelled: move === 'echo' && (!rush || rush.fallen) }
}

export function intentInfo(s: CombatState, e: Enemy) {
  const { hits, block, cancelled } = plan(s, e)
  const move = e.intent
  let label = move ? labels[move] : '전투 불능'
  if (move === 'charge') {
    label += ' 0 → 돌진 ' + attackValues(e, e.disrupted ? 'weakRush' : 'rush')[0]
  } else if (move === 'echo') {
    label = cancelled ? '복제 취소 0' : `돌진에 맞으면 추가 ${hits[0]}`
  } else if (block) label += ' · 방어 ' + block
  else if (move) {
    const amount = hits.length === 2 && hits[0] === hits[1] ? hits[0] + '×2' : hits.join('+')
    label += ' ' + (amount || '0')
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
