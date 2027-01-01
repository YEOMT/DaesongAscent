import type { CombatEvent, CombatState, Command, EnemyId, Move, RunCard, EncounterId } from '../core'
import type { Decision } from '../curriculum'
import type { SchoolRoom, SchoolAction } from './school'

export const periods = [1, 4, 7, 10, 13, 17, 20] as const
export const subjects = ['EN', 'SC', 'TE', 'PE'] as const
export type Subject = (typeof subjects)[number]
export const isClassicSubject = (subject: unknown): subject is Subject =>
  subjects.some((key) => key === subject)
export const rulesA = 'run-0.2-a.1'
export const rulesB = 'run-0.2-b.1'
export const rulesC = 'run-0.2-c.1'
export const subjects05 = [...subjects, 'KO', 'MU'] as const
export type Subject05 = (typeof subjects05)[number]
export const subjects06 = ['KO', 'MA', 'EN', 'SC', 'TE', 'AR', 'MU', 'PE'] as const
export type Subject06 = (typeof subjects06)[number]
export const rules06 = 'run-0.6.0'
export const is06 = (s: RunState): s is Run06 => s.ruleset === rules06
export const subjects07 = [...subjects06, 'HI', 'HO', 'ET', 'SO'] as const
export type Subject07 = (typeof subjects07)[number]
export const rules07 = 'run-0.7.0'
export const rules071 = 'run-0.7.1'
export const rules08 = 'run-0.8.0'
export const rules09 = 'run-0.9.0'
export const rules091 = 'run-0.9.1'
export const rules094 = 'run-0.9.4'
export const is094 = (s: RunState): s is Run094 => s.ruleset === rules094
export const rules093 = 'run-0.9.3'
export const is093 = (s: RunState): s is Run093 => s.ruleset === rules093
export const rules092 = 'run-0.9.2'
export const is092 = (s: RunState): s is Run092 => s.ruleset === rules092 || is093(s) || is094(s)
export const is091 = (s: RunState): s is Run091 => s.ruleset === rules091 || is092(s)
export const is09 = (s: RunState): s is Run09 => s.ruleset === rules09 || is091(s)
export const is08 = (s: RunState): s is Run08 => s.ruleset === rules08 || is09(s)
export const is071 = (s: RunState): s is Run071 => s.ruleset === rules071
export const isStoryRun = (s: RunState): s is RunStory => is071(s) || is08(s)
export const is07 = (s: RunState): s is Run07 => s.ruleset === rules07 || isStoryRun(s)
export type FestivalRun = Run06 | Run07
export const isFestivalRun = (s: RunState): s is FestivalRun => is06(s) || is07(s)
export type PageRun = Run05 | FestivalRun
export const isPageRun = (s: RunState): s is PageRun => is05(s) || isFestivalRun(s)
export const rules05 = 'run-0.5.0'
export const is05 = (s: RunState): s is Run05 => s.ruleset === rules05
export const isProfileRun = (s: RunState): s is Run04 | PageRun => is04(s) || isPageRun(s)
export const rules03 = 'run-0.3.0'
export const rules04 = 'run-0.4.0'
export const is03 = (state: RunState): state is Run03 & { ruleset: typeof rules03 } =>
  state.ruleset === rules03
export const is04 = (state: RunState): state is Run04 => state.ruleset === rules04
export const isTermRun = (state: RunState): state is Run03 => is03(state) || is04(state)
export const isB = (state: { ruleset: string }) => state.ruleset === rulesB
export const isC = (state: { ruleset: string }) => state.ruleset === rulesC
export const isCourseRun = (state: { ruleset: string }) =>
  isB(state) ||
  isC(state) ||
  state.ruleset === rules03 ||
  state.ruleset === rules04 ||
  state.ruleset === rules05 ||
  state.ruleset === rules06 ||
  state.ruleset === rules07 ||
  state.ruleset === rules071 ||
  state.ruleset === rules08 ||
  state.ruleset === rules09 ||
  state.ruleset === rules091 ||
  state.ruleset === rules092 ||
  state.ruleset === rules093 ||
  state.ruleset === rules094
export type RunRuleset =
  | typeof rulesA
  | typeof rulesB
  | typeof rulesC
  | typeof rules03
  | typeof rules04
  | typeof rules05
  | typeof rules06
  | typeof rules07
  | typeof rules071
  | typeof rules08
  | typeof rules09
  | typeof rules091
  | typeof rules092
  | typeof rules093
  | typeof rules094
export type Period = (typeof periods)[number] | 21 | 24 | 27 | 30 | 33 | 37 | 40
export type Route = 'NOISE' | 'BROADCAST' | 'GRADING' | 'CAMPUS' | 'STREET'
export type RegularEncounters = { four: 'RUSH' | 'M02' | 'M05' | 'M07'; elite: 'BROADCAST' | 'GRADING' }
export type RunPhase =
  | 'MAJOR'
  | 'PRIZE'
  | 'BELL_RESERVE'
  | 'DUAL_SELECT'
  | 'REWARD_61'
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

export type DualPick = { uid: string; replace?: string }
export type DualPicks = Partial<Record<Subject07, DualPick>>
export type DualChoice<K extends Subject07 = Subject07> = {
  subjects: K[]
  offers: Partial<Record<K, RunCard[]>>
  picks: DualPicks
}
export type Reward61 = { id: string; cards: RunCard[]; chosen: string[] }
export type MajorMethod = 'intern' | 'edit' | 'contest'
export type MajorOffer = {
  id: string
  roll: number
  rarity: '전설' | '희귀'
  newUid: string
  cards: Omit<RunCard, 'uid'>[]
}
export type RunAction =
  | { kind: 'BACK_COURSE' }
  | { kind: 'MAJOR'; visitId: string; subject: Subject07; method: MajorMethod }
  | { kind: 'PRIZE'; visitId: string; offerId: string; id: string }
  | { kind: 'TOGGLE_SUBJECT'; subject: Subject07 }
  | { kind: 'PICK_DUAL'; subject: Subject07; uid: string; replace?: string }
  | { kind: 'COMMIT_DUAL'; picks: DualPicks; link?: string | false }
  | { kind: 'TOGGLE_61'; uid: string }
  | { kind: 'REWARD_61'; offerId: string; chosenUids: string[] }
  | { kind: 'REROLL'; offerId: string }
  | SchoolAction
  | { kind: 'CHOOSE_SUBJECT'; subject: Subject07 }
  | { kind: 'COMMIT_COURSE'; id: string; replaceUid?: string; tutorial: boolean; link?: string | false }
  | { kind: 'ENTER'; nodeId: string }
  | { kind: 'LINK'; enabled: boolean; pair?: never }
  | { kind: 'LINK'; pair: string | false; enabled?: never }
  | { kind: 'RELIC'; id: string | null; visitId: string; giftKey?: string; uids?: string[] }
  | { kind: 'CRAFT' | 'PASS'; visitId: string; pair?: string }
  | { kind: 'REGISTER'; subject: Subject; course?: 'afterSchool' }
  | { kind: 'PICK_STARTER'; id: string; tutorial: boolean }
  // Accepted on the original A/A.1 and single-step B saves.
  | { kind: 'ENROLL'; tutorial: boolean; subject?: never; starterId?: never; course?: 'afterSchool' }
  | { kind: 'ENROLL'; tutorial: boolean; subject: Subject; starterId: string; course?: never }
  | { kind: 'COMBAT'; command: Command }
  | { kind: 'REWARD'; offerId: string; card: string | null }
  | { kind: 'ROUTE'; route: Route }
  | { kind: 'UPGRADE' | 'REMOVE' | 'COPY' | 'RESERVE'; uid: string; visitId?: string; successor091?: string }
  | { kind: 'READY' | 'DEFER' | 'LEAVE' | 'HEAL' | 'EXAM' | 'FALLBACK' | 'SKIP_BONUS'; visitId?: string }

export type RunCommand = RunAction & { runId: string; rev: number; phase: RunPhase }
export type Offer = {
  id: string
  period: number
  cards: string[]
  key?: string
  tiers?: (string | null)[]
  trial09?: string
  trialRoll094?: number
}
export type RunState = {
  schemaVersion: 1
  course?: 'afterSchool'
  ruleset: string
  runId: string
  seed: number
  rev: number
  period: number
  phase: RunPhase
  decisions: Decision[]
  subject?: Subject07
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
  result:
    | { won: true }
    | { won: false; source: EnemyId; move: Move }
    | { won: false; source: 'overheat' }
    | null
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
  subject?: Subject
  period: Period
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

export type XP = Record<Subject, number> & Partial<Record<Exclude<Subject07, Subject>, number>>
export type XP07 = Record<Subject07, number>
export type XP06 = Record<Subject06, number>
export type XP05 = Record<Subject05, number>
export type Profile = {
  study?: import('./study08').Study08
  studyNotice?: boolean
  schema: 1
  profileId: string
  rev: number
  xp: XP
  newlyAvailable: string[]
  gallerySeen: string[]
  graduated?: Subject07[]
  graduations?: number
}
export type RunMode = 'regular' | 'practice' | 'guest'
export type Milestone = { period: 1 | 20 | 21 | 40 | 41 | 60 | 61 | 80; subject: Subject07; points: number }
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
export type Node05 = {
  subject?: Subject07
  id: string
  floor: number
  x: number
  kind: MapKind
  next: string[]
}
export type EventId05 = keyof typeof import('../data05/event-scenes.json')
export type EventId06 = keyof typeof import('../data06/event-scenes.json')
export type EventId07 = keyof typeof import('../data07/event-scenes.json')
export type EventId071 = keyof typeof import('../data071/event-scenes.json')
export type EventId08 = 'E97' | 'E98' | 'E99' | 'E100'
export type EventId094 = 'E101' | 'E102' | 'E103' | 'E104'
export type SceneId = EventId094 | EventId05 | EventId06 | EventId07 | EventId071 | EventId08
export type Room05 = Omit<SchoolRoom, 'step' | 'eventId'> & {
  step: SchoolRoom['step'] | 'target'
  eventId?: SceneId
  key?: string
  offerId?: string
  tiers?: (string | null)[]
  canFight?: boolean
  flags?: string[]
  gain?: {
    hp?: number
    won?: number
    focus?: number
    hand?: number
    block?: number
    relic?: string
    card?: string
    item?: string
  }
  selected?: string[]
  drawSeed?: number
  line?: string
  task?: 'PICK' | 'REMOVE' | 'UPGRADE' | 'COPY' | 'RESERVE'
  outcomeId?: number
  paid?: boolean
}
export type Stage05 = 1 | 2 | 3
type PageBase<K extends Subject07, Stage extends number> = RunState &
  Pick<
    Run04,
    | 'mode'
    | 'profileId'
    | 'unlockedCardIds'
    | 'unlockedRelicIds'
    | 'priorityIds'
    | 'remainingPriority'
    | 'starterUid'
    | 'companionUid'
    | 'milestones'
    | 'currentNode'
    | 'visitId'
    | 'path'
    | 'seenEvents'
    | 'seenEncounters'
    | 'won'
    | 'shopRemovals'
    | 'activeLink'
    | 'madePairs'
    | 'relics'
    | 'relicOffer'
    | 'projectUsed'
    | 'studyUsed'
    | 'reselectTo'
    | 'reselectFrom'
    | 'pendingEffects'
    | 'lastUnknown'
    | 'resolvedUnknown'
    | 'emptyRooms'
  > & {
    subject?: K
    graph: Node05[][]
    previousGraphs: Node05[][][]
    floor: number
    local: number
    stage: Stage
    room?: Room05
    roomComplete: boolean
    completed: { nodeId: string; kind: string; floor: number }[]
    resolvedPath: string[]
    questionFight: boolean
    encounter?: EncounterId | 'EXAM'
    enrolled: K[]
    currentTeacher?: K
    pendingCourse?: K
    starterBySubject: Partial<Record<K, string>>
    cashGain: number
    selectedLink: string | false
    bossUid?: string
    eventUid?: string
    usedServices: Room05['services']
    olderOffers: K[]
    prioritized: K[]
    eventHistory: {
      id: SceneId
      choice: string
      outcomeId: number
      line: string
      result: string
      visitId: string
    }[]
  }
export type Run05 = PageBase<Subject05, Stage05> & {
  ruleset: typeof rules05
  catalogVersion: '05.1'
  previousXp: XP05
  graphVersion: 2
}
type FestivalBase<K extends Subject07, Stage extends number> = PageBase<K, Stage> & {
  teachers: K[]
  dual?: DualChoice<K>
  reward61?: Reward61
  specialRewards?: Reward61
  reservedUids: string[]
  olderCursor: number
  rareDrought: number
  normalOffer?: { cards: string[]; chosen: string | null }
  pendingEffects: { enemyBlock?: number; exchange?: boolean }
  reroll?: boolean
  canRefresh?: boolean
  forfeit?: boolean
}
export type Run06 = FestivalBase<Subject06, Stage05 | 4> & {
  ruleset: typeof rules06
  catalogVersion: '06.1'
  previousXp: XP06
  graphVersion: 3
}
type DawnBase = FestivalBase<Subject07, Stage05 | 4 | 5> & {
  previousXp: XP07
  graphVersion: 4
  major?: Subject07
  majorMethod?: MajorMethod
  majorRelic?: string | null
  majorOffer?: MajorOffer
  majorReceipt?: MajorOffer & { chosen: string }
  bellSubjects?: Subject07[]
  primaryCursor: number
  lastPlayed?: { uid: string; id: string; upgrade: 0 | 1 }
  graduated?: true
  pendingEffects: { hand?: number }
}
export type Run070 = DawnBase & {
  ruleset: typeof rules07
  catalogVersion: '07.1'
}
export type Run071 = DawnBase & {
  ruleset: typeof rules071
  catalogVersion: '07.2'
  legendaryMiss: number
  previousElite: string[]
  released071?: 'reservedUid' | 'companionUid' | number
  started: boolean
  hidden: boolean
  thread: { chain: string; stage: number; next: EventId071; flags: string[] } | null
  lastWinTurn: number
}
export type Ledger08 = {
  floor: number
  type: 'clear' | 'elite' | 'riskPaid' | 'boss' | 'once094:firstExam'
  eventId?: EventId08
}
type LearningRun = Omit<Run071, 'ruleset' | 'catalogVersion' | 'graphVersion'> & {
  graphVersion: 5
  learned: string[]
  unlock08: import('./unlock08').Snapshot08
  ledger: Ledger08[]
  candidates: Subject07[]
  startRelic08?: true
  risk08?: { eventId: Exclude<EventId08, 'E99'>; floor: number }
  extraReward08?: true
}
export type Gift091 = {
  key: string
  floor: number
  eligible: string[]
  ids: string[]
  done: boolean
  choice?: string | null
  uids?: string[]
}
type GiftRun = LearningRun & {
  seat091: 1 | 2
  gifts091: Gift091[]
  repair091?: { id: string; uid: string }
  bindings091: Partial<Record<string, string[]>>
  teacherCursor091: number
}
export type Run094 = GiftRun & {
  ruleset: typeof rules094
  catalogVersion: '09.5'
  night094?: boolean
  firstExamDue094: boolean
  nightChecked094?: boolean
  reserveNext094?: boolean
  transfer092: import('./unlock08').Transfer092
  focus094: number
}
export type Run093 = GiftRun & {
  ruleset: typeof rules093
  catalogVersion: '09.4'
  transfer092: import('./unlock08').Transfer092
}
export type Run092 =
  | Run093
  | Run094
  | (GiftRun & {
      ruleset: typeof rules092
      catalogVersion: '09.3'
      transfer092: import('./unlock08').Transfer092
    })
export type Run091 = (GiftRun & { ruleset: typeof rules091; catalogVersion: '09.2' }) | Run092
export type Run09 = (LearningRun & { ruleset: typeof rules09; catalogVersion: '09.1' }) | Run091
export type Run08 = (LearningRun & { ruleset: typeof rules08; catalogVersion: '08.1' }) | Run09
export type RunStory = Run071 | Run08
export type Run07 = Run070 | RunStory
