import type { VisitorId, VisitorEncounter, VisitorMove } from '../content/visitors'
export type DeckId = 'EN' | 'TE' | 'SC' | 'PE' | 'BRIDGE' | 'LIMIT'
export type EncounterId = VisitorEncounter | 'BOOK' | 'RUSH' | 'NOISE' | 'BROADCAST'
export type LabId = 'WALL' | 'THRESHOLD' | 'PARTS'
export type EnemyId = VisitorId | 'textbook' | 'scooter' | 'speaker' | 'teacher'
export type Move =
  | VisitorMove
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
  | 'example'
  | 'return'
  | 'writing'
export type Mode = 'keep' | 'convert'
export type Cause = 'counter' | 'reserve' | 'return'
export interface RunCard {
  uid: string
  id: string
  upgrade: 0 | 1
}
export interface RunBattleConfig {
  deck: RunCard[]
  encounter: EncounterId | 'EXAM'
  hp: number
  seed: number
  reservedUid?: string
}
export interface BattleConfig {
  deck: DeckId
  encounter: EncounterId
  seed: number
  lab?: LabId
  hp?: number
}
export type Command =
  | { kind: 'PLAY'; rev: number; uid: string; target?: string; spend?: number; mode?: Mode }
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
  counter?: { uid: string; amount: number }
  reserve?: { uid: string; target: string; cap: number }
}
export type Resource = Exclude<keyof Student, 'counter' | 'reserve'>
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
  note?: number
  tally?: number
  fare?: number
  marked?: string
}
export type Pile = 'hand' | 'draw' | 'discard' | 'exhaust' | 'resolving'
export interface CombatState {
  ruleset: string
  schemaVersion: 1
  config: BattleConfig | { deck: 'EN'; encounter: 'EXAM'; seed: number; lab?: never; hp?: never }
  runConfig?: RunBattleConfig
  rngState: number
  calls: number
  rev: number
  turn: number
  phase: Phase
  student: Student
  enemies: Enemy[]
  cards: Record<string, { id: string; exhaust?: boolean; upgrade?: 0 | 1 }>
  hand: string[]
  draw: string[]
  discard: string[]
  exhaust: string[]
  resolving: string[]
  played: string[]
}
export interface Strike {
  cause?: Cause
  cycle?: number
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
  | { type: 'CARD_PLAYED'; uid: string; cardId: string; spend?: number; mode?: Mode; upgrade?: 0 | 1 }
  | { type: 'RESOURCE_CHANGED'; resource: Resource; before: number | boolean; after: number | boolean }
  | { type: 'NOTE_CHANGED'; before: number; after: number; cycle: number }
  | { type: 'TRIGGERED'; cause: Cause; cycle?: number }
  | { type: 'PREPARED'; cause: 'counter' | 'reserve'; uid: string; cardId: string; amount: number }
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
