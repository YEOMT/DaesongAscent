export type DeckId = 'EN' | 'TE' | 'SC' | 'PE' | 'BRIDGE' | 'LIMIT'
export type EncounterId = 'BOOK' | 'RUSH' | 'NOISE' | 'BROADCAST'
export type LabId = 'WALL' | 'THRESHOLD' | 'PARTS'
export type EnemyId = 'textbook' | 'scooter' | 'speaker'
export type Move =
  | 'read'
  | 'close'
  | 'flip'
  | 'charge'
  | 'rush'
  | 'weakRush'
  | 'fall'
  | 'follow'
  | 'noise'
  | 'echo'
export interface BattleConfig {
  deck: DeckId
  encounter: EncounterId
  seed: number
  lab?: LabId
  hp?: number
}
export type Command =
  | { kind: 'PLAY'; rev: number; uid: string; target?: string; spend?: number }
  | { kind: 'END_TURN'; rev: number }
export type ErrorCode =
  | 'PHASE'
  | 'STALE'
  | 'NOT_IN_HAND'
  | 'TARGET'
  | 'CHOICE'
  | 'ENERGY'
  | 'HP_COST'
  | 'CONDITION'
export type Phase = 'PLAYER' | 'RESOLVING' | 'ENEMY' | 'WON' | 'LOST'
export interface Student {
  hp: number
  maxHp: number
  energy: number
  block: number
  amplifiable: number
  dodge: number
  parts: number
  heat: number
  momentum: number
  primed: boolean
  runDrawUsed: boolean
}
export interface Enemy {
  id: EnemyId
  instanceId: string
  hp: number
  maxHp: number
  block: number
  index: number
  intent: Move | null
  disrupted: boolean
  fallen: boolean
}
export type Pile = 'hand' | 'draw' | 'discard' | 'exhaust' | 'resolving'
export interface CombatState {
  ruleset: string
  schemaVersion: 1
  config: BattleConfig
  rngState: number
  calls: number
  rev: number
  turn: number
  phase: Phase
  student: Student
  enemies: Enemy[]
  cards: Record<string, { id: string; exhaust?: boolean }>
  hand: string[]
  draw: string[]
  discard: string[]
  exhaust: string[]
  resolving: string[]
  played: string[]
}
export interface Strike {
  source: string
  target: string
  move?: Move
  hit: number
  base: number
  bonus: number
  condition: number
  multiplier: number
  raw: number
  disrupted: number
  dodged: boolean
  blocked: number
  damage: number
  overkill: number
  hpBefore: number
  hpAfter: number
  blockBefore: number
  blockAfter: number
}
export type CombatEvent = {
  source: string
  target: string
  uid?: string
  cardId?: string
} & (
  | { type: 'CARD_PLAYED'; uid: string; cardId: string; spend?: number }
  | { type: 'RESOURCE_CHANGED'; resource: keyof Student; before: number | boolean; after: number | boolean }
  | { type: 'BLOCK_GAINED'; amount: number; before: number; after: number }
  | ({ type: 'DAMAGE' } & Strike)
  | { type: 'DODGED'; hit: number; move?: Move }
  | { type: 'DRAW'; uid: string }
  | { type: 'SHUFFLE'; count: number }
  | { type: 'CARD_MOVED'; uid: string; from: Pile; to: Pile }
  | { type: 'INTENT_CHANGED'; before: Move | null; after: Move | null; disrupted: boolean }
  | { type: 'ENEMY_ACTED'; move: Move; cancelled: boolean }
  | { type: 'TURN_CHANGED'; before: number; after: number }
  | { type: 'ACTOR_DEFEATED' }
  | { type: 'BATTLE_ENDED'; phase: 'WON' | 'LOST' }
)
export type Result =
  | { ok: true; state: CombatState; events: readonly CombatEvent[] }
  | { ok: false; state: CombatState; error: ErrorCode; events: readonly [] }
export type PublicForecast =
  | { ok: false; error: ErrorCode }
  | {
      ok: true
      cost: number
      hpCost: number
      student: Student
      enemies: Enemy[]
      dealt: number
      drawCount: number
      hits: Strike[]
      incoming: Strike[]
      loss: number
      finalHp: number
    }
