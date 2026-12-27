import cardsData04 from '../../docs/brief/v0.4/data/cards.json'
import builds04 from '../../docs/brief/v0.4/data/builds.json'
import relics04 from '../../docs/brief/v0.4/data/relics.json'
import unlocks04 from '../../docs/brief/v0.4/data/unlocks.json'
import {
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
    xp: { EN: 0, SC: 0, TE: 0, PE: 0, KO: 0, MU: 0 },
    newlyAvailable: [],
    gallerySeen: [],
  }
}

function ladder(sub: 'KO' | 'MU', relic: string, rare: string) {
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
export function fullXp(xp: XP): XP05 {
  return { EN: xp.EN, SC: xp.SC, TE: xp.TE, PE: xp.PE, KO: xp.KO ?? 0, MU: xp.MU ?? 0 }
}
export function starterOptions05(k: Subject05) {
  return k === 'KO' || k === 'MU' ? [k + '01', k + '02', k + '03'] : starterOptions04(k)
}
export function snapshot05(xp: XP) {
  const base = snapshot(xp)
  const open = ['KO', 'MU'].flatMap((k) => openedAt(xp, k as Subject05))
  return {
    cards: [
      ...base.cards,
      ...['KO', 'MU'].flatMap((k) =>
        Array.from({ length: 14 }, (_, i) => k + String(i + 1).padStart(2, '0')),
      ),
      ...open.filter((id) => !id.startsWith('R')),
    ].sort(),
    relics: [...base.relics, 'R25', 'R28', ...open.filter((id) => id.startsWith('R'))].sort(),
  }
}
export function openedAt(xp: XP, subject: Subject05) {
  return Object.entries(unlocks05[subject]).flatMap(([level, ids]) =>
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
  /^(?:(?:KO|MU)(?:0[1-9]|1[0-9]|20)|R(?:2[5-9]|30))$/.test(id) ||
  Object.hasOwn(cardTable, id) ||
  relics04.some((r) => r.id === id)
const validId = (id: unknown) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id)
const unique = (ids: string[]) =>
  Array.isArray(ids) &&
  ids.every((id) => typeof id === 'string' && knownId(id)) &&
  ids.length === new Set(ids).size
export function validateProfile(p: Profile) {
  if (
    !p ||
    p.schema !== 1 ||
    !validId(p.profileId) ||
    !Number.isSafeInteger(p.rev) ||
    p.rev < 0 ||
    !p.xp ||
    !(
      Object.keys(p.xp).length === 4 ||
      (Object.keys(p.xp).length === 6 &&
        subjects05.every((k) => Number.isInteger(p.xp[k]) && p.xp[k]! >= 0 && p.xp[k]! <= 18))
    ) ||
    !subjects.every((s) => Number.isInteger(p.xp[s]) && p.xp[s] >= 0 && p.xp[s] <= 18) ||
    !unique(p.newlyAvailable) ||
    !unique(p.gallerySeen)
  )
    throw Error('연구 기록을 읽을 수 없습니다.')
  if (
    Object.keys(p.xp).length === 4 &&
    p.gallerySeen.some((id) => !Object.hasOwn(cardTable, id) && !relics04.some((r) => r.id === id))
  )
    throw Error('이전 연구 기록에 없는 항목입니다.')
  const opened = subjects05.flatMap((s) => openedAt(p.xp, s))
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

export function markMilestone(s: Run04 | Run05) {
  const period = s.period
  if (
    (period !== 1 && period !== 20 && period !== 21 && period !== 40 && period !== 41 && period !== 60) ||
    s.mode !== 'regular'
  )
    return
  const subject = s.enrolled[Math.floor((period - 1) / 20)]
  if (!subject || subject !== s.currentTeacher || s.milestones.some((m) => m.period === period))
    throw Error('연구점 정산 교시 오류')
  const previous = s.milestones
    .filter((x) => x.subject === subject)
    .reduce((a, b) => a + b.points, s.previousXp[subject] ?? 0)
  s.milestones = [
    ...s.milestones,
    { period, subject, points: Math.min(18 - previous, period % 20 === 0 ? 2 : 1) },
  ]
}
export function expose(s: Run04 | Run05, ids: readonly string[]) {
  s.remainingPriority = s.remainingPriority.filter((id) => !ids.includes(id))
}
export function runOpened(s: Run04 | Run05) {
  const xp = fullXp(s.previousXp)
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
export function settlement(p: Profile, before: Run04 | Run05, after: Run04 | Run05) {
  if (
    before.mode !== 'regular' ||
    after.mode !== 'regular' ||
    before.profileId !== p.profileId ||
    after.profileId !== p.profileId ||
    before.runId !== after.runId ||
    before.rev + 1 !== after.rev
  )
    throw Error('다른 판에 연구점을 지급할 수 없습니다.')
  const consumed = before.remainingPriority.filter((id) => !after.remainingPriority.includes(id))
  const next = {
    ...p,
    xp: fullXp(p.xp),
    newlyAvailable: p.newlyAvailable.filter((id) => !consumed.includes(id)),
  }
  let milestone: Milestone | undefined
  if (after.milestones.length !== before.milestones.length) {
    milestone = after.milestones.at(-1)!
    const { subject, period, points } = milestone
    if (
      before.phase !== 'BATTLE' ||
      before.period !== period ||
      before.currentTeacher !== subject ||
      points !== Math.min(18 - (p.xp[subject] ?? 0), period % 20 === 0 ? 2 : 1)
    )
      throw Error('승리 기록이 다릅니다.')
    next.xp[subject] += points
    const existing = openedAt(p.xp, subject)
    next.newlyAvailable.push(
      ...openedAt(next.xp, subject)
        .filter((id) => !existing.includes(id))
        .sort(),
    )
  }
  if (milestone || consumed.length) next.rev++
  return { profile: next, milestone }
}
