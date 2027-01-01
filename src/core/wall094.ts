import { wall094, wallRows } from '../content/wall094'
import type { CombatState, Enemy } from './types'

export function setupWall094(s: CombatState, e: Enemy, i: number) {
  const id = s.config.encounter
  if (!wall094(id)) return
  e.intent = 'wall094'
  e.hp = e.maxHp = Number(wallRows[id].hp.split('+')[i])
  if (id === 'CURTAIN94') e.block = 12
  if (id === 'ROPE94' || id === 'CAM94') e.roundHp094 = e.hp
}
export function wallAction094(s: CombatState, e: Enemy) {
  const odd = s.turn % 2 === 1
  switch (s.config.encounter) {
    case 'SHOE94':
      return { name: odd ? '반송' : '실내화 짝', hits: odd ? [12] : [6, 6] }
    case 'MIC94':
      return e.id === 'speaker'
        ? { name: '복창', hits: s.enemies[1]?.hp ? [6] : [] }
        : { name: '방송', hits: odd ? [9] : [12] }
    case 'PRINT94':
      return {
        name: e.index ? '중복 인쇄' : '한 부 인쇄',
        hits: s.turn === 1 ? [8] : e.index ? [7, 7, 7] : [11],
      }
    case 'ROPE94':
      return { name: e.index === -1 ? '줄에 걸림' : '2단 뛰기', hits: Array<number>(2 + e.index).fill(8) }
    case 'HOMEROOM94':
      return { name: '전달 사항', hits: [10 + 4 * e.index] }
    case 'ERASER94':
      return {
        name: odd ? '분필 가루' : '박수',
        hits: odd ? Array<number>(Math.max(1, 3 - (e.tally ?? 0))).fill(6) : [13],
      }
    case 'CURTAIN94':
      return {
        name: odd ? '말아 올리기' : '무대 전환',
        hits: odd ? [e.block ? 22 : 8] : [8, 8],
        block: odd ? 0 : 12,
      }
    case 'CAM94':
      return { name: odd ? '찰칵' : '재촬영', hits: odd ? [6, 6, 6] : [e.index ? 12 : 24] }
  }
}
export function advanceWall094(s: CombatState, e: Enemy) {
  const lost = (e.roundHp094 ?? e.hp) - e.hp
  switch (s.config.encounter) {
    case 'PRINT94': {
      const ids = s.played.map((uid) => s.cards[uid]?.id).filter(Boolean)
      e.index = Number(new Set(ids).size < ids.length)
      break
    }
    case 'ROPE94':
      e.index = lost >= 20 ? -1 : (e.index + 1) % 3
      e.roundHp094 = e.hp
      break
    case 'HOMEROOM94':
      e.index = s.student.energy > 0 ? 0 : Math.min(4, e.index + 1)
      break
    case 'ERASER94':
      delete e.tally
      break
    case 'CAM94':
      e.index = Number(s.turn % 2 === 1 && lost >= 25)
      e.roundHp094 = e.hp
      break
  }
}
