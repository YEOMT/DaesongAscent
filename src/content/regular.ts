import type { EnemyData } from './index'

export const regularSlots = {
  M02: ['candy'],
  M05: ['chalk'],
  M07: ['paper'],
  GRADING: ['paper', 'chalk'],
} as const
export type RegularEncounter = keyof typeof regularSlots
export type RegularId = (typeof regularSlots)[RegularEncounter][number] | 'piece'
export const regularMoves = {
  sticky: '끈끈이 돌진',
  balloon: '풍선 박치기',
  fizz: '톡 쏘기',
  powder: '가루 날리기',
  toss: '분필 던지기',
  redLine: '빨간 줄',
  grade: '채점',
} as const
export type RegularMove = keyof typeof regularMoves
export const regularEnemies = {
  candy: {
    id: 'candy',
    name: '융합된 담라 캔디',
    hp: 24,
    loop: ['sticky', 'balloon'],
    moves: { sticky: [6], balloon: [8] },
  },
  piece: { id: 'piece', name: '담라 캔디 조각', hp: 5, loop: ['fizz'], moves: { fizz: [3] } },
  chalk: {
    id: 'chalk',
    name: '분필가루의 악마',
    hp: 24,
    loop: ['powder', 'toss'],
    moves: { powder: [6], toss: [9] },
  },
  paper: {
    id: 'paper',
    name: '조작된 시험지',
    hp: 29,
    loop: ['redLine', 'grade'],
    moves: { redLine: [6], grade: [8] },
  },
} satisfies Record<RegularId, EnemyData>

export const regularNames = {
  M02: regularEnemies.candy.name,
  M05: regularEnemies.chalk.name,
  M07: regularEnemies.paper.name,
  GRADING: '채점 오류',
} as const satisfies Record<RegularEncounter, string>

export function isRegularEncounter(key: string): key is RegularEncounter {
  return Object.hasOwn(regularSlots, key)
}
