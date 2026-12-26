import type { CombatEvent, CombatState, Command, EnemyId, Move, RunCard, EncounterId } from '../core'
import type { Decision } from '../curriculum'
import type { SchoolRoom, SchoolAction } from './school'

export const periods = [1, 4, 7, 10, 13, 17, 20] as const
export const subjects = ['EN', 'SC', 'TE', 'PE'] as const
export type Subject = (typeof subjects)[number]
export const rulesA = 'run-0.2-a.1'
export const rulesB = 'run-0.2-b.1'
export const rulesC = 'run-0.2-c.1'
export const rules03 = 'run-0.3.0'
export const rules04 = 'run-0.4.0'
export const is03 = (state: RunState): state is Run03 & { ruleset: typeof rules03 } =>
  state.ruleset === rules03
export const is04 = (state: RunState): state is Run04 => state.ruleset === rules04
export const isTermRun = (state: RunState): state is Run03 => is03(state) || is04(state)
export const isB = (state: { ruleset: string }) => state.ruleset === rulesB
export const isC = (state: { ruleset: string }) => state.ruleset === rulesC
export const isCourseRun = (state: { ruleset: string }) =>
  isB(state) || isC(state) || state.ruleset === rules03 || state.ruleset === rules04
export type RunRuleset = typeof rulesA | typeof rulesB | typeof rulesC | typeof rules03 | typeof rules04
export type Period = (typeof periods)[number] | 21 | 24 | 27 | 30 | 33 | 37 | 40
export type Route = 'NOISE' | 'BROADCAST' | 'GRADING' | 'CAMPUS' | 'STREET'
export type RegularEncounters = { four: 'RUSH' | 'M02' | 'M05' | 'M07'; elite: 'BROADCAST' | 'GRADING' }
export type RunPhase =
  | 'EXAM_GIFT'
  | 'VOUCHER'
  | 'MAP'
  | 'PROJECT'
  | 'MAINTENANCE'
  | 'RELIC'
  | 'SCHOOL'
  | 'ENROLL'
  | 'STARTER'
  | 'TUTORIAL'
  | 'BATTLE'
  | 'REWARD'
  | 'ROUTE'
  | 'BONUS'
  | 'EARLY'
  | 'COUNSEL'
  | 'LUNCH'
  | 'STUDY'
  | 'RESELECT'
  | 'RESULT'

export type RunAction =
  | SchoolAction
  | { kind: 'CHOOSE_SUBJECT'; subject: Subject }
  | { kind: 'COMMIT_COURSE'; id: string; replaceUid?: string; tutorial: boolean }
  | { kind: 'ENTER'; nodeId: string }
  | { kind: 'LINK'; enabled: boolean }
  | { kind: 'RELIC'; id: string | null; visitId: string }
  | { kind: 'CRAFT' | 'PASS'; visitId: string }
  | { kind: 'REGISTER'; subject: Subject; course?: 'afterSchool' }
  | { kind: 'PICK_STARTER'; id: string; tutorial: boolean }
  // Accepted on the original A/A.1 and single-step B saves.
  | { kind: 'ENROLL'; tutorial: boolean; subject?: never; starterId?: never; course?: 'afterSchool' }
  | { kind: 'ENROLL'; tutorial: boolean; subject: Subject; starterId: string; course?: never }
  | { kind: 'COMBAT'; command: Command }
  | { kind: 'REWARD'; offerId: string; card: string | null }
  | { kind: 'ROUTE'; route: Route }
  | { kind: 'UPGRADE' | 'REMOVE' | 'COPY' | 'RESERVE'; uid: string; visitId?: string }
  | { kind: 'READY' | 'DEFER' | 'LEAVE' | 'HEAL' | 'EXAM' | 'FALLBACK' | 'SKIP_BONUS'; visitId?: string }

export type RunCommand = RunAction & { runId: string; rev: number; phase: RunPhase }
export type Offer = { id: string; period: Period; cards: string[] }
export type RunState = {
  schemaVersion: 1
  course?: 'afterSchool'
  ruleset: string
  runId: string
  seed: number
  rev: number
  period: Period
  phase: RunPhase
  decisions: Decision[]
  subject?: Subject
  starterId?: string
  starterChoices?: string[]
  tutorial?: boolean
  encounters?: RegularEncounters
  hp: number
  deck: RunCard[]
  nextUid: number
  reservedUid: string | null
  route: Route | null
  bonus: 'none' | 'pending' | 'used' | 'impossible'
  maintenance: 'available' | 'used'
  offer: Offer | null
  rewards: (Offer & { chosen: string | null })[]
  rewardRng: { state: number; calls: number }
  battle: CombatState | null
  events: CombatEvent[]
  commands: RunCommand[]
  result: { won: true } | { won: false; source: EnemyId; move: Move } | null
  stats: { battles: number; turns: number; damageTaken: number; cardsPlayed: number; maxHit: number }
}

export type RunStep =
  | { ok: true; state: RunState; events: readonly CombatEvent[]; combat?: CombatState }
  | { ok: false; state: RunState; error: string; events: readonly [] }

export type MapKind =
  | 'intro'
  | 'battle'
  | 'elite'
  | 'exam'
  | 'unknown'
  | 'help'
  | 'lunch'
  | 'infirmary'
  | 'shop'
  | 'study'
export type MapNode = {
  id: string
  kind: MapKind
  time: Period
  next: string[]
  encounter?: EncounterId | 'EXAM'
  questionBattle?: EncounterId
}
export type UnknownKind = 'event' | 'help' | 'shop' | 'empty' | 'battle'
export type Run03 = RunState & {
  room?: SchoolRoom
  ruleset: typeof rules03 | typeof rules04
  region: 1 | 2
  enrolled: Subject[]
  currentTeacher?: Subject
  starterBySubject: Partial<Record<Subject, string>>
  pendingCourse?: Subject
  graphVersion: 1
  graph: MapNode[][]
  previousGraph?: MapNode[][]
  currentNode: string
  visitId: string
  path: string[]
  seenEvents: string[]
  seenEncounters: EncounterId[]
  diagnostic?: string
  won: number
  shopRemovals: number
  reservation?: 'starter' | 'reward' | 'event' | 'lunch'
  activeLink: string | false
  linkDisabled: boolean
  madePairs: string[]
  relics: string[]
  relicOffer: string[]
  projectUsed: boolean
  studyUsed: boolean
  reselectTo?: 'SCHOOL' | 'MAP' | 'MAINTENANCE'
  reselectFrom?: 'event' | 'lunch'
  pendingEffects: { block?: number; energy?: number; energy2?: number; dodge?: boolean; lunch?: boolean }
  lastUnknown?: UnknownKind
  resolvedUnknown?: UnknownKind
  emptyRooms: number
  streak: number
}

export type XP = Record<Subject, number>
export type Profile = {
  schema: 1
  profileId: string
  rev: number
  xp: XP
  newlyAvailable: string[]
  gallerySeen: string[]
}
export type RunMode = 'regular' | 'practice' | 'guest'
export type Milestone = { period: 1 | 20 | 21 | 40; subject: Subject; points: number }
export type Run04 = Run03 & {
  ruleset: typeof rules04
  mode: RunMode
  profileId: string
  catalogVersion: '04.1'
  previousXp: XP
  unlockedCardIds: string[]
  unlockedRelicIds: string[]
  priorityIds: string[]
  remainingPriority: string[]
  starterUid?: string
  companionUid?: string
  milestones: Milestone[]
}
