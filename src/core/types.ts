import type { VisitorId, VisitorEncounter, VisitorMove } from '../content/visitors'
import type { RegularId, RegularEncounter, RegularMove } from '../content/regular'
export type { RegularId, RegularEncounter, RegularMove } from '../content/regular'
export const subjects05 = ['EN', 'SC', 'TE', 'PE', 'KO', 'MU'] as const
export type Subject = (typeof subjects05)[number]
export const subjects06 = ['KO', 'MA', 'EN', 'SC', 'TE', 'AR', 'MU', 'PE'] as const
export type Subject06 = (typeof subjects06)[number]
export const subjects07 = [...subjects06, 'HI', 'HO', 'ET', 'SO'] as const
export type Subject07 = (typeof subjects07)[number]
export type DawnEncounter =
  | 'DAWN_PAPER'
  | 'DAWN_RALLY'
  | 'DAWN_PHOTO'
  | 'DAWN_HALL'
  | `DAWN_${1 | 2 | 3 | 4 | 5 | 6}`
  | 'HEAD_98'
  | 'ADMIN_99'
  | 'BELL_100'
export interface DawnState {
  lunch: number
  trust: number
  trade: number
  failures: number
  slots: number
  loss: number
  promise?: { id: string; index: number; bonus: number; broken?: boolean; kept?: boolean }
  lastSubject?: Subject07
  lastRole?: CardRole
  priorSubject?: Subject07
  question?: Subject07
  practice: Subject07[]
  charged?: boolean
  cancel?: boolean
  order?: boolean
  radio?: boolean
  flashBroken?: boolean
  open?: boolean
  soloSince?: number
  stock?: number
  transfer: number
  changed?: boolean
  issued?: boolean
  store?: boolean
  refund?: boolean
  filled: string[]
  discards: number
  market?: number
  sales: number
  paidHealth?: number
  device?: string
  reductions: Record<string, number>
  counters: Record<string, { uid: string; amount: number }>
  fullCounter?: string
  delayed?: { id: string; amount: number }
  nextLunch?: number
  nextTrade?: number
  nextDiscount?: number
  math?: boolean
  music?: boolean
  color?: boolean
  flags: string[]
  poisoned: string[]
}

export type FestivalEncounter =
  | 'CAMPUS_TEAM'
  | 'FIELD_TEAM'
  | 'STREET_TEAM'
  | 'FEST_PARADE'
  | 'FEST_INTRO'
  | 'FEST_ECHO'
  | 'FEST_SWEEP'
  | `FEST_${1 | 2 | 3 | 4 | 5 | 6 | 7}`
export interface Exam06 {
  phase: 'first' | 'second' | 'joint' | 'solo' | 'grade' | 'done'
  order: Subject07[]
  crossed: Subject07[]
  solved?: boolean
}
export interface FestivalState {
  mathTarget094?: number
  length: number
  end?: number
  previous?: number
  saved: number
  paid: number
  color?: CardRole
  nextColor?: CardRole
  preserve: number
  discounts: string[]
  tickets: string[]
  exchange?: boolean
  pending?: {
    kind: 'MA09' | 'MA16' | 'AR07' | 'HO03' | 'HO06' | 'HO11' | 'HO19' | 'HO20' | 'SO07' | 'SO08'
    max?: number
    extra?: number
    multiplier?: number
    contacts?: string[]
    uid: string
    candidates: string[]
    base: number
    paid: number
    bookmark?: boolean
  }
  teachers: Subject07[]
  exam?: Exam06
  practice: Subject07[]
  ids?: string[]
  blocks?: number[]
  damages?: number[]
  remaining?: number
  roles: CardRole[]
  gained: number
  contacts: number
  afterGuard?: boolean
  lost: number
  healthPaid?: boolean
  answered?: boolean
  soloSince?: number
}
export type DeckId = Exclude<Subject, 'KO' | 'MU'> | 'BRIDGE' | 'LIMIT'
export type CardRole = 'ATTACK' | 'BLOCK' | 'SKILL'
export interface Manuscript {
  kind: 'ATTACK' | 'BLOCK'
  value: number
  saved?: 'pending' | 'stored'
}
export interface Rest05 {
  energy?: number
  block?: number
  draw?: number
  dodge?: boolean
}
export interface RelicState071 {
  last: number
  plays: number
  used: string[]
}
export type EncounterId =
  | import('../content/wall094').WallEncounter
  | 'MILK071'
  | DawnEncounter
  | FestivalEncounter
  | VisitorEncounter
  | RegularEncounter
  | 'BOOK'
  | 'RUSH'
  | 'NOISE'
  | 'BROADCAST'
export type LabId = 'WALL' | 'THRESHOLD' | 'PARTS'
export type EnemyId =
  | 'milk071'
  | 'history'
  | 'homeEc'
  | 'ethics'
  | 'social'
  | 'lateSheets'
  | 'gradCamera'
  | 'gradBanner'
  | 'gradeHead'
  | 'vice'
  | 'principal'
  | 'lastBell'
  | RegularId
  | VisitorId
  | 'textbook'
  | 'scooter'
  | 'speaker'
  | 'teacher'
  | 'science'
  | 'technology'
  | 'pe'
  | 'math'
  | 'art'
  | 'korean'
  | 'music'
  | 'stand'
export type Move =
  | 'wall094'
  | 'milkStraw'
  | 'milkFold'
  | 'milkKick'
  | RegularMove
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
  | 'burst'
  | 'loud'
  | 'preheat'
  | 'switch'
  | 'explosion'
  | 'assemble'
  | 'weld'
  | 'drop'
  | 'jump'
  | 'spike'
  | 'land'
  | 'dictation'
  | 'edit'
  | 'recital'
  | 'intro'
  | 'lead'
  | 'ensemble'
  | 'dawn'
  | 'festival'
  | 'question'
  | 'joint'
  | 'solo'
  | 'grade'
  | 'prepare'
  | 'measure'
  | 'submit'
export type Mode =
  | 'keep'
  | 'convert'
  | 'free'
  | 'paid'
  | 'store'
  | 'process'
  | 'heal'
  | 'boost'
  | 'attack'
  | 'evade'
export type Device = 'chair' | 'launcher'
export type Cause =
  | 'counter'
  | 'reserve'
  | 'return'
  | 'stand'
  | Device
  | 'burn'
  | 'scrap'
  | 'machine'
  | 'poison'
  | 'resonance'
  | 'relic'
export interface RunCard {
  uid: string
  id: string
  upgrade: 0 | 1
  source?: number | string
  subject?: Subject07
  type?: 'basic' | 'subject' | 'fusion' | 'pollution'
  copiedFrom?: string
  groupId?: string
  temporary?: boolean
  baseId?: string
}
export interface RunBattleConfig {
  cash091?: number
  bindings091?: Partial<Record<string, string[]>>
  openingEnergy?: number
  focus094?: number
  night094?: boolean
  riskBlock?: boolean
  deck: RunCard[]
  encounter: EncounterId | 'EXAM'
  hp: number
  seed: number
  reservedUid?: string
  companionUid?: string
  ruleset?: string
  period?: number
  reservedUids?: string[]
  subject?: Subject07
  enrolled?: Subject07[]
  visitId?: string
  sourceEvent?: 'E83'
  rewardIds?: string[]
  major?: Subject07
  majorRelic?: string
  bellSubjects?: Subject07[]
  link?: string | false
  relics?: string[]
  effects?: {
    block?: number
    dodge?: boolean
    energy?: number
    energy2?: number
    hand?: number
    enemyBlock?: number
    exchange?: boolean
  }
  /** Explicit experimental overrides. Never taken from share links. */
  balance?: { pen: 7 | 8; opening: 1 | 2; elite: 14 | 18; convert?: 6 | 8 }
}
export interface BattleConfig {
  deck: DeckId
  encounter: EncounterId
  seed: number
  lab?: LabId
  hp?: number
}
export type PlayCommand = {
  kind: 'PLAY'
  rev: number
  uid: string
  target?: string
  targetUid?: string
  spend?: number
  mode?: Mode
  repeat091?: boolean
  waive?: boolean
}
export type Command =
  | { kind: 'TRADE092'; rev: number }
  | { kind: 'RELIC_USE'; rev: number; id: string; uids: string[] }
  | { kind: 'DISCARD'; rev: number; uids: string[] }
  | PlayCommand
  | { kind: 'CHOOSE'; rev: number; uid: string }
  | { kind: 'PAINT'; rev: number; color: CardRole }
  | { kind: 'EXCHANGE'; rev: number; uid?: string }
  | { kind: 'HOLD'; rev: number; uid: string }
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
  plays?: number
  attacks?: number
  lastLoss?: number
  report?: number
  nextBlock?: number
  chair?: { uid: string; amount: number; stages: number }
  launcher?: { uid: string; amount: number }
  attackLocked?: boolean
  forcedComeback?: boolean
}
export type Resource = Exclude<keyof Student, 'counter' | 'reserve' | Device>
export interface Enemy {
  subject?: Subject07
  poison?: number
  decline093?: { extra?: string; hold?: number; annals?: number[]; locker?: boolean }
  timeline?: [number, number]
  sheets?: number
  echo?: boolean
  stunned?: boolean
  id: EnemyId
  instanceId: string
  hp: number
  maxHp: number
  block: number
  index: number
  intent: Move | null
  disrupted: boolean
  fallen: boolean
  tally?: number
  roundHp094?: number
  fare?: number
  marked?: string
  dust?: 'pending' | 'cancelled'
  sleeping?: boolean
  note?: number
  openingTurns?: number
  chargeLoss?: number
  threshold?: number
  weak?: boolean
  linked?: string
  revision?: boolean
  beaker?: number
  stamps?: string[]
  durability?: number
  landing?: number
  application?: boolean
  applicationNext?: boolean
  recordedKind?: CardRole
  edited?: boolean
  thirdKind?: CardRole
  lockedBeaker?: boolean
  burn?: { amount: number; turns: number; uid: string }
}
export interface PhysicalCard {
  id: string
  exhaust?: boolean
  upgrade?: 0 | 1
  processed?: number
  held?: boolean
  holdUsed?: boolean
  temporaryUpgrade?: boolean
  discount?: number
  source094?: string
}
export interface AdvancedState {
  manuscript?: Manuscript
  rest?: Rest05
  nextEnergy?: number
  firstHitBonus?: number
  musicBox?: { uid: string; target: string; amount: number }[]
  ensembleCounter?: { uid: string; amount: number }
  scraps?: number
  modified?: boolean
  lastKind?: 'ATTACK' | 'BLOCK' | 'SKILL'
  machine?: { uid: string; amount: number; stages: number }
  fullDraw?: number
  boostCounter?: number
  thorns?: { uid: string; amount: number }
  counterFull?: { uid: string; amount: number }
  dodgeCounter?: { uid: string; amount: number; remaining: number }
  schoolDodge?: boolean
  link?: string
  linkUsed?: boolean
  usedRelics: string[]
  payments: { id: number; amount: number; left: number }[]
  nextGuard?: number
  bonusDraw?: number
  exchange?: boolean
  upgradeDraw?: boolean
  valve?: number
  refund?: number
  reduce?: number
  feintBonus?: number
  feintUntil?: number
  nextBonus?: number
  directBonus?: number
  spring?: { amount: number; uid: string }
  counters: ('spring' | 'counter' | 'launcher' | 'thorns' | 'counterFull' | 'dodgeCounter')[]
}
export type Pile = 'hand' | 'draw' | 'discard' | 'exhaust' | 'resolving' | 'confiscated'
export interface CombatState {
  gifts091?: import('./gifts091').Gifts091
  spent091?: number
  lesson09?: import('./lesson09').Lesson09
  openingLoan?: number
  ruleset: string
  schemaVersion: 1
  config:
    | BattleConfig
    | { deck: Subject07; encounter: 'EXAM' | EncounterId; seed: number; lab?: never; hp?: never }
  runConfig?: RunBattleConfig
  rngState: number
  calls: number
  rev: number
  turn: number
  phase: Phase
  student: Student
  enemies: Enemy[]
  cards: Record<string, PhysicalCard>
  hand: string[]
  draw: string[]
  discard: string[]
  exhaust: string[]
  resolving: string[]
  played: string[]
  confiscated?: string[]
  review?: boolean
  advanced?: AdvancedState
  relics071?: RelicState071
  dawn?: DawnState
  exam09?: import('./exam09').Exam09
  festival?: FestivalState
}
export interface Strike {
  decline093?: 'natural' | 'repeat' | 'relic'
  relicId?: string
  mode?: Mode
  direct?: boolean
  beforeOpening?: number
  openingBonus?: number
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
  opening?: number
  processed?: number
  raw: number
  reduced?: number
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
  eventId?: string
  relicId?: string
  source: string
  target: string
  uid?: string
  cardId?: string
} & (
  | {
      type: 'CARD_PLAYED'
      payment094?: import('./economy094').Price094
      social092?: string[]
      uid: string
      cardId: string
      spend?: number
      mode?: Mode
      upgrade?: 0 | 1
      targetUid?: string
      waive?: boolean
    }
  | { type: 'ADVANCED'; effect: string; amount?: number; before093?: number }
  | { type: 'RESOURCE_CHANGED'; resource: Resource; before: number | boolean; after: number | boolean }
  | { type: 'NOTE_CHANGED'; before: number; after: number; cycle: number }
  | { type: 'TRIGGERED'; cause: Cause; cycle?: number }
  | { type: 'PREPARED'; cause: 'counter' | 'reserve' | Device; uid: string; cardId: string; amount: number }
  | { type: 'DEVICE_CHANGED'; cause: Device; uid: string; before: number; after: number }
  | { type: 'OPENING_CHANGED'; before: number; after: number }
  | { type: 'CHARGE_CHANGED'; before: number; after: number; threshold: number }
  | { type: 'STAND_CHANGED'; before: number; after: number }
  | { type: 'BEAKER_CHANGED'; before: number; after: number }
  | { type: 'REVISION'; success: boolean; amount: number }
  | { type: 'BELL'; amount: number }
  | { type: 'LINK_CANCELLED'; reason: 'defeated' | 'stopped' }
  | { type: 'LANDING'; amount: number }
  | { type: 'PROCESSED'; uid: string; amount: number }
  | { type: 'HELD'; uid: string; active: boolean }
  | { type: 'SPLIT'; pieces: Enemy[]; overkill: number }
  | { type: 'DUST'; status: 'pending' | 'cancelled' | 'applied' }
  | { type: 'RED_LINE'; uid: string; active: boolean }
  | { type: 'BLOCK_GAINED'; immediate093?: true; amount: number; before: number; after: number }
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
