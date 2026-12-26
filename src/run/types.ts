import type { CombatEvent, CombatState, Command, EnemyId, Move, RunCard } from '../core'
import type { Decision } from '../curriculum'

export const periods = [1, 4, 7, 10, 13, 17, 20] as const
export const subjects = ['EN', 'SC', 'TE', 'PE'] as const
export type Subject = (typeof subjects)[number]
export const rulesA = 'run-0.2-a.1'
export const rulesB = 'run-0.2-b.1'
export const rulesC = 'run-0.2-c.1'
export const isB = (state: { ruleset: string }) => state.ruleset === rulesB
export const isC = (state: { ruleset: string }) => state.ruleset === rulesC
export const isCourseRun = (state: { ruleset: string }) => isB(state) || isC(state)
export type RunRuleset = typeof rulesA | typeof rulesB | typeof rulesC
export type Period = (typeof periods)[number]
export type Route = 'NOISE' | 'BROADCAST' | 'GRADING' | 'CAMPUS' | 'STREET'
export type RegularEncounters = { four: 'RUSH' | 'M02' | 'M05' | 'M07'; elite: 'BROADCAST' | 'GRADING' }
export type RunPhase =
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
  | { kind: 'REGISTER'; subject: Subject; course?: 'afterSchool' }
  | { kind: 'PICK_STARTER'; id: string; tutorial: boolean }
  // Accepted on the original A/A.1 and single-step B saves.
  | { kind: 'ENROLL'; tutorial: boolean; subject?: never; starterId?: never; course?: 'afterSchool' }
  | { kind: 'ENROLL'; tutorial: boolean; subject: Subject; starterId: string; course?: never }
  | { kind: 'COMBAT'; command: Command }
  | { kind: 'REWARD'; offerId: string; card: string | null }
  | { kind: 'ROUTE'; route: Route }
  | { kind: 'UPGRADE' | 'REMOVE' | 'COPY' | 'RESERVE'; uid: string }
  | { kind: 'READY' | 'DEFER' | 'LEAVE' | 'HEAL' | 'EXAM' | 'FALLBACK' | 'SKIP_BONUS' }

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
