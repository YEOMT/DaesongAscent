import { validateStudy08 } from './study08'
import { progress08 } from './progress08'
import stories from '../data071/relics071.json'
import cardsData04 from '../../docs/brief/v0.4/data/cards.json'
import builds04 from '../../docs/brief/v0.4/data/builds.json'
import relics04 from '../../docs/brief/v0.4/data/relics.json'
import unlocks04 from '../../docs/brief/v0.4/data/unlocks.json'
import {
  isFestivalRun,
  is08,
  is07,
  is071,
  subjects07,
  type Run07,
  type Subject07,
  type XP07,
  subjects06,
  type Run06,
  type Subject06,
  type XP06,
  rules04,
  subjects05,
  type Run05,
  type Subject05,
  type XP05,
  subjects,
  type Profile,
  type Run03,
  type Run04,
  type RunMode,
  type Subject,
  type XP,
  type Milestone,
} from './types'

export { cardsData04, builds04, relics04, unlocks04 }
export const cardTable = Object.fromEntries(cardsData04.map((c) => [c.id, c]))
export const starterOptions04 = (subject: Subject) =>
  builds04.filter((b) => b.id.startsWith(subject)).map((b) => b.starter)

export function blankProfile(profileId: string): Profile {
  return {
    schema: 1,
    profileId,
    rev: 0,
    xp: { EN: 0, SC: 0, TE: 0, PE: 0, KO: 0, MU: 0, MA: 0, AR: 0, HI: 0, HO: 0, ET: 0, SO: 0 },
    graduated: [],
    graduations: 0,
    newlyAvailable: [],
    gallerySeen: [],
  }
}

function ladder(sub: Exclude<Subject07, Subject>, relic: string, rare: string) {
  return {
    2: [sub + '15', sub + '16'],
    4: [relic],
    7: [sub + '17', sub + '18'],
    10: [sub + '19'],
    14: [rare],
    18: [sub + '20'],
  }
}
export const unlocks05 = { ...unlocks04, KO: ladder('KO', 'R26', 'R27'), MU: ladder('MU', 'R29', 'R30') }
export const unlocks06 = { ...unlocks05, MA: ladder('MA', 'R32', 'R33'), AR: ladder('AR', 'R35', 'R36') }
export const unlocks07 = {
  ...unlocks06,
  HI: ladder('HI', 'R38', 'R39'),
  HO: ladder('HO', 'R41', 'R42'),
  ET: ladder('ET', 'R44', 'R45'),
  SO: ladder('SO', 'R47', 'R48'),
}
export function fullXp07(xp: XP): XP07 {
  return { ...fullXp06(xp), HI: xp.HI ?? 0, HO: xp.HO ?? 0, ET: xp.ET ?? 0, SO: xp.SO ?? 0 }
}
export function starterOptions07(k: Subject07) {
  return k === 'HI' || k === 'HO' || k === 'ET' || k === 'SO'
    ? [k + '01', k + '02', k + '03']
    : starterOptions06(k)
}
export function fullXp06(xp: XP): XP06 {
  return { ...fullXp(xp), MA: xp.MA ?? 0, AR: xp.AR ?? 0 }
}
export function starterOptions06(k: Subject06) {
  return k === 'MA' || k === 'AR' ? [k + '01', k + '02', k + '03'] : starterOptions05(k)
}
export function fullXp(xp: XP): XP05 {
  return { EN: xp.EN, SC: xp.SC, TE: xp.TE, PE: xp.PE, KO: xp.KO ?? 0, MU: xp.MU ?? 0 }
}
export function starterOptions05(k: Subject05) {
  return k === 'KO' || k === 'MU' ? [k + '01', k + '02', k + '03'] : starterOptions04(k)
}
function extendSnapshot(
  base: ReturnType<typeof snapshot>,
  xp: XP,
  added: Subject07[],
  initialRelics: string[],
) {
  const open = added.flatMap((k) => openedAt(xp, k))
  return {
    cards: [
      ...base.cards,
      ...added.flatMap((k) => Array.from({ length: 14 }, (_, i) => k + String(i + 1).padStart(2, '0'))),
      ...open.filter((id) => !id.startsWith('R')),
    ].sort(),
    relics: [...base.relics, ...initialRelics, ...open.filter((id) => id.startsWith('R'))].sort(),
  }
}
export function snapshot05(xp: XP) {
  return extendSnapshot(snapshot(xp), xp, ['KO', 'MU'], ['R25', 'R28'])
}
export function snapshot06(xp: XP) {
  return extendSnapshot(snapshot05(xp), xp, ['MA', 'AR'], ['R31', 'R34'])
}
export function snapshot07(xp: XP) {
  return extendSnapshot(snapshot06(xp), xp, ['HI', 'HO', 'ET', 'SO'], ['R37', 'R40', 'R43', 'R46'])
}
export function openedAt(xp: XP, subject: Subject07) {
  return Object.entries(unlocks07[subject]).flatMap(([level, ids]) =>
    (xp[subject] ?? 0) >= Number(level) ? ids : [],
  )
}
export function snapshot(xp: XP) {
  const ids = subjects.flatMap((s) => openedAt(xp, s))
  return {
    cards: cardsData04
      .filter((c) => !c.level || ids.includes(c.id))
      .map((c) => c.id)
      .sort(),
    relics: relics04
      .filter((r) => !r.level || ids.includes(r.id))
      .map((c) => c.id)
      .sort(),
  }
}
export const knownId = (id: string) =>
  /^(?:(?:KO|MU|MA|AR|HI|HO|ET|SO)(?:0[1-9]|1[0-9]|20)|R(?:2[5-9]|3[0-9]|4[0-8]))$/.test(id) ||
  Object.hasOwn(cardTable, id) ||
  relics04.some((r) => r.id === id)
const validId = (id: unknown) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id)
const storyRelic = (id: string) => stories.some((r) => r.id === id)
const unique = (ids: string[], discoveries = false) =>
  Array.isArray(ids) &&
  ids.every((id) => typeof id === 'string' && (knownId(id) || (discoveries && storyRelic(id)))) &&
  ids.length === new Set(ids).size
export function validateProfile(p: Profile) {
  if (p?.study !== undefined) validateStudy08(p.study)
  const count = Object.keys(p?.xp ?? {}).length
  const keys = count === 4 ? subjects : count === 6 ? subjects05 : count === 8 ? subjects06 : subjects07
  if (
    !p ||
    p.schema !== 1 ||
    !validId(p.profileId) ||
    !Number.isSafeInteger(p.rev) ||
    p.rev < 0 ||
    !p.xp ||
    keys.length !== count ||
    !keys.every(
      (k) => Object.hasOwn(p.xp, k) && Number.isInteger(p.xp[k]) && p.xp[k]! >= 0 && p.xp[k]! <= 18,
    ) ||
    !unique(p.newlyAvailable) ||
    !unique(p.gallerySeen, count === 12) ||
    ((p.graduated !== undefined || p.graduations !== undefined) &&
      (!Array.isArray(p.graduated) ||
        !Number.isSafeInteger(p.graduations) ||
        p.graduations! < p.graduated.length ||
        !!p.graduations !== !!p.graduated.length ||
        (count < 12 && p.graduations !== 0) ||
        p.graduated.length !== new Set(p.graduated).size ||
        p.graduated.some((k) => !subjects07.includes(k))))
  )
    throw Error('연구 기록을 읽을 수 없습니다.')
  if (
    count < 12 &&
    p.gallerySeen.some(
      (id) =>
        /^(HI|HO|ET|SO|R3[7-9]|R4)/.test(id) ||
        (count < 8 && /^(MA|AR|R3[1-6])/.test(id)) ||
        (count === 4 && !Object.hasOwn(cardTable, id) && !relics04.some((r) => r.id === id)),
    )
  )
    throw Error('이전 연구 기록에 없는 항목입니다.')
  const opened = keys.flatMap((s) => openedAt(p.xp, s))
  if (!p.newlyAvailable.every((id) => opened.includes(id))) throw Error('잠긴 카드가 노출 대기 중입니다.')
}

export function initial04(s: Run03, p: Profile, mode: RunMode): Run04 {
  validateProfile(p)
  if (!['regular', 'guest', 'practice'].includes(mode)) throw Error('등반 모드가 올바르지 않습니다.')
  const catalog = snapshot(p.xp)
  const legacyPriority = p.newlyAvailable.filter(
    (id) => catalog.cards.includes(id) || catalog.relics.includes(id),
  )
  return {
    ...s,
    ruleset: rules04,
    catalogVersion: '04.1',
    mode,
    profileId: p.profileId,
    previousXp: { EN: p.xp.EN, SC: p.xp.SC, TE: p.xp.TE, PE: p.xp.PE },
    unlockedCardIds: catalog.cards,
    unlockedRelicIds: catalog.relics,
    priorityIds: legacyPriority,
    remainingPriority: [...legacyPriority],
    milestones: [],
  }
}

type ProfileRun = Run04 | Run05 | Run06 | Run07

function awardSubjects(s: ProfileRun): Subject07[] {
  const start = Math.floor((s.period - 1) / 20)
  const expected = s.enrolled.slice(start, start + (start === 3 ? 2 : 1))
  const teachers = isFestivalRun(s) ? s.teachers : [s.currentTeacher]
  if (
    expected.length !== (start === 3 ? 2 : 1) ||
    new Set(expected).size !== expected.length ||
    teachers.length !== expected.length ||
    expected.some((k, i) => teachers[i] !== k) ||
    s.milestones.some((m) => m.period === s.period)
  )
    throw Error('연구점 정산 교시 오류')
  return expected
}

function checkpoint(s: ProfileRun): s is ProfileRun & { period: Milestone['period'] } {
  return (
    [1, 20, 21, 40, 41, 60, 61, 80].includes(s.period) &&
    s.period <= (isFestivalRun(s) ? 80 : s.ruleset === rules04 ? 40 : 60)
  )
}
function grant(period: number, previous: number) {
  return Math.min(18 - previous, period % 20 === 0 ? 2 : 1)
}

export function markMilestone(s: ProfileRun) {
  if (is08(s) || !checkpoint(s) || s.mode !== 'regular') return
  const { period } = s
  const xp = fullXp07(s.previousXp)
  for (const m of s.milestones) xp[m.subject] += m.points
  const added = awardSubjects(s).map((subject) => ({ period, subject, points: grant(period, xp[subject]) }))
  s.milestones = [...s.milestones, ...added]
}
export function expose(s: ProfileRun, ids: readonly string[]) {
  s.remainingPriority = s.remainingPriority.filter((id) => !ids.includes(id))
}
export function runOpened(s: ProfileRun) {
  const xp = fullXp07(s.previousXp)
  const ids: string[] = []
  for (const m of s.milestones) {
    const before = openedAt(xp, m.subject)
    xp[m.subject] += m.points
    ids.push(
      ...openedAt(xp, m.subject)
        .filter((x) => !before.includes(x))
        .sort(),
    )
  }
  return ids
}

// This reducer only computes the proposed profile and receipt. Committing it
// requires an authoritative run transition inside the device transaction.
export function settlement(p: Profile, before: ProfileRun, after: ProfileRun) {
  if (
    before.mode !== 'regular' ||
    after.mode !== 'regular' ||
    before.profileId !== p.profileId ||
    after.profileId !== p.profileId ||
    before.runId !== after.runId ||
    before.ruleset !== after.ruleset ||
    before.rev + 1 !== after.rev
  )
    throw Error('다른 판에 연구점을 지급할 수 없습니다.')
  if (is08(before) && is08(after)) return progress08(p, before, after)
  const consumed = before.remainingPriority.filter((id) => !after.remainingPriority.includes(id))
  const next = {
    ...p,
    xp: fullXp07(p.xp),
    newlyAvailable: p.newlyAvailable.filter((id) => !consumed.includes(id)),
  }
  // Discovery reveals an illustration only. It grants no future unlock or priority.
  const discovered = is071(after)
    ? after.relics.filter(
        (id) => storyRelic(id) && !before.relics.includes(id) && !p.gallerySeen.includes(id),
      )
    : []
  if (discovered.length) next.gallerySeen = [...p.gallerySeen, ...discovered]
  const milestones = after.milestones.slice(before.milestones.length)
  const won =
    before.phase === 'BATTLE' &&
    before.battle &&
    after.commands.at(-1)?.kind === 'COMBAT' &&
    after.phase !== 'BATTLE' &&
    (after.phase !== 'RESULT' || after.result?.won === true)
  const expected = won && checkpoint(before) ? awardSubjects(before) : []
  if (
    milestones.length !== expected.length ||
    before.milestones.some((m, i) => {
      const row = after.milestones[i]
      return !row || row.subject !== m.subject || row.period !== m.period || row.points !== m.points
    })
  )
    throw Error('승리 기록이 다릅니다.')
  for (const [i, { subject, period, points }] of milestones.entries()) {
    if (period !== before.period || subject !== expected[i] || points !== grant(period, next.xp[subject]))
      throw Error('승리 기록이 다릅니다.')
    next.xp[subject] += points
    const existing = openedAt(p.xp, subject)
    next.newlyAvailable.push(
      ...openedAt(next.xp, subject)
        .filter((id) => !existing.includes(id))
        .sort(),
    )
  }
  const graduation =
    is07(after) && after.graduated && won && before.period === 100 && after.phase === 'RESULT'
      ? after.major
      : undefined
  if (graduation) {
    next.graduations = (p.graduations ?? 0) + 1
    next.graduated = [...new Set([...(p.graduated ?? []), graduation])]
  }
  if (milestones.length || consumed.length || graduation || discovered.length) next.rev++
  return { profile: next, milestones, graduation }
}
