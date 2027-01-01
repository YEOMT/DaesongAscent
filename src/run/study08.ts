import { activeRelics094, gifts094 } from '../content/relics094'
import { snapshot094, steps094 } from './unlock08'
import learning from '../data08/learning.json'
import layout from '../data08/layout.json'
import pool from '../data08/pool.json'
import research from '../data08/research.json'
import { free092, newTransfer092, type Transfer092, snapshot091, steps091 } from './unlock08'
import unlocks from '../data091/unlocks091.json'
import { activeRelics091, gifts091 } from '../content/relics091'
import { activeRelics092 } from '../content/relics092'

export type Study08 = {
  version?: '0.9.2'
  transfer092?: Transfer092
  firstExam094?: (1 | 2)[]
  lp: number
  owned: string[]
  rp: number
  discoveries: string[]
  pending: string[]
  claimed: string[]
  cover: string
}
export type StudyAction08 = { kind: 'BUY' | 'CLAIM' | 'EQUIP'; id: string }
export type LearningEntry08 = {
  floor: number
  type: 'clear' | 'elite' | 'boss' | 'riskPaid' | 'once094:firstExam'
}

export function blankStudy08(): Study08 {
  return {
    lp: 0,
    owned: [...learning.autoUnlock],
    rp: 0,
    discoveries: [],
    pending: [],
    claimed: [],
    cover: research.defaultCover.id,
  }
}

export function blankStudy092(): Study08 {
  return { ...blankStudy08(), version: '0.9.2', transfer092: newTransfer092(), owned: [...free092] }
}

// Input is the ledger from the replay, never a claimed run total.
export function due08(log: readonly LearningEntry08[]) {
  const rules = learning.settlement
  const credits = { milestones: 0, elite: 0, event: 0, boss: 0 }
  const counted = new Set<string>()
  const elites = [0, 0, 0, 0, 0],
    events = [0, 0, 0, 0, 0]
  const bosses: Record<number, number> = rules.boss
  for (const { floor, type } of log) {
    if (!Number.isInteger(floor) || floor < 1 || floor > 100) throw Error('층 오류')
    const key = floor + '/' + type
    if (counted.has(key)) continue
    counted.add(key)
    const stage = Math.floor((floor - 1) / 20)
    switch (type) {
      case 'once094:firstExam':
        if (floor !== 20) throw Error('최초 시험 층 오류')
        credits.milestones++
        break
      case 'clear':
        if (rules.milestones[stage].includes(floor)) credits.milestones += rules.milestoneReward
        break
      case 'boss':
        if (!bosses[floor]) throw Error('시험 층 오류')
        credits.boss += bosses[floor]
        break
      case 'elite':
        if (++elites[stage] > 3) throw Error('위험 전투 수 오류')
        credits.elite += rules.elite
        break
      case 'riskPaid':
        if (++events[stage] <= rules.eventCapPerStage) credits.event += rules.riskEvent
        break
      default:
        throw Error('유효하지 않은 학습 기록')
    }
  }
  return { ...credits, total: credits.milestones + credits.boss + credits.elite + credits.event }
}

export const nodes08 = new Map(steps091.map((n) => [n.id, n]))
export const nodes092 = new Map(steps094.map((n) => [n.id, n]))
export function parent092(id: string) {
  if (id === 'SO') return 'mind'
  return nodes092.get(id)?.parent ?? parent08(id)
}
export function parent08(id: string) {
  const edges: Record<string, string> = layout.visualParents
  return nodes08.get(id)?.parent ?? (Object.hasOwn(edges, id) ? edges[id] : null)
}
export function route08(s: Study08, id: string) {
  const nodes = s.transfer092 ? nodes092 : nodes08
  if (!nodes.has(id)) throw Error('존재하지 않는 학습 단계입니다.')
  const path: string[] = []
  for (let p: string | null = id; p; p = s.transfer092 ? parent092(p) : parent08(p)) {
    path.unshift(p)
    if (s.transfer092 && s.owned.includes(p)) break
  }
  const remaining = path.filter((p) => !s.owned.includes(p))
  const cost = remaining.reduce((sum, p) => sum + nodes.get(p)!.lp, 0)
  return { path, remaining, cost, first: remaining[0] }
}

const ids = new Map([
  ...Object.keys(pool.cards).map((id) => [id, research.key + '/card/' + id] as const),
  ...[...activeRelics094, ...Object.keys(unlocks.legacyReplacement)].map(
    (id) => [id, research.key + '/relic/' + id] as const,
  ),
])
const raw = new Map([...ids].map(([id, key]) => [key, id]))
const legacyIds = new Set([...Object.keys(pool.cards), ...Object.keys(pool.relics)])
const acquiredOnly = new Set([...pool.baseCards, ...unlocks.discoverOnAcquire, ...gifts094])
export const capacity094 = Object.keys(pool.cards).length + activeRelics094.length
export const capacity092 = Object.keys(pool.cards).length + activeRelics092.length
export const capacity091 = Object.keys(pool.cards).length + activeRelics091.length

// Archives retain the exact discovery. Only the score groups an old relic and its successor.
const families = new Map(
  Object.entries(unlocks.legacyReplacement).map(([old, current]) => [ids.get(old)!, ids.get(current)!]),
)
const score = (known: Iterable<string>) => new Set(Array.from(known, (key) => families.get(key) ?? key)).size

function rights08(s: Study08) {
  const rights = s.transfer092 ? snapshot094(s.owned, s.transfer092) : snapshot091(s.owned)
  const legacy = Object.entries(unlocks.legacyReplacement)
    .filter(([, next]) => rights.relics.includes(next))
    .map(([old]) => old)
  return new Set([
    ...pool.baseCards,
    ...rights.cards,
    ...rights.fusions,
    ...rights.relics,
    ...legacy,
    ...(s.transfer092 ? gifts094 : gifts091),
    ...pool.eventRelics,
    ...rights.subjects.map((k) => 'SP_' + k),
  ])
}

// Return only public prototype IDs, including for direct detail lookups.
export function visible08(s: Study08) {
  const rights = rights08(s)
  const visible = new Set<string>()
  for (const key of s.discoveries) {
    const id = raw.get(key)
    if (id && rights.has(id)) visible.add(id)
  }
  return visible
}

function uniqueList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    Array.from(value).every((v) => typeof v === 'string') &&
    new Set(value).size === value.length
  )
}
function eligible(s: Study08, id: string) {
  return research.milestones.some((m) => m.id === id && m.at <= s.rp)
}
function hasCover(s: Study08, id: string) {
  return id === research.defaultCover.id || s.claimed.includes(id)
}

export function validateStudy08(s: Study08) {
  if (
    s &&
    (Object.hasOwn(s, 'version') || Object.hasOwn(s, 'transfer092')) &&
    (s.version !== '0.9.2' || !s.transfer092)
  )
    throw Error('학습 이관 기록 오류')
  if (!s || !Number.isSafeInteger(s.lp) || s.lp < 0 || !uniqueList(s.owned)) throw Error('학습 기록 오류')
  if (
    !uniqueList(s.discoveries) ||
    !uniqueList(s.pending) ||
    s.rp !== score(s.discoveries) ||
    s.rp > (s.transfer092 ? capacity094 : capacity091)
  )
    throw Error('발견 기록 오류')
  if (
    s.firstExam094 !== undefined &&
    (!Array.isArray(s.firstExam094) ||
      s.firstExam094.some((v) => v !== 1 && v !== 2) ||
      new Set(s.firstExam094).size !== s.firstExam094.length)
  )
    throw Error('최초 시험 기록 오류')
  const rights = rights08(s)
  if (
    s.discoveries.some((key) => !rights.has(raw.get(key) ?? '')) ||
    s.pending.some((key) => !legacyIds.has(raw.get(key) ?? '') || rights.has(raw.get(key)!))
  )
    throw Error('발견 권리 오류')
  if (!uniqueList(s.claimed) || s.claimed.some((id) => !eligible(s, id)) || !hasCover(s, s.cover))
    throw Error('표지 수령 기록 오류')
}

// Keep unconfirmed candidates and the legacy "read" marker out of both ledgers.
// Only the legacy importer may defer verified encounters until rights are gained.
function record08(s: Study08, items: readonly string[], acquired: boolean, legacy: boolean): Study08 {
  const rights = rights08(s)
  const known = new Set(s.discoveries)
  const pending = new Set(s.pending)
  for (const id of items) {
    const key = ids.get(id)
    if (!key || known.has(key) || (!acquired && acquiredOnly.has(id))) continue
    if (rights.has(id)) {
      known.add(key)
      pending.delete(key)
    } else if (legacy && legacyIds.has(id)) pending.add(key)
  }
  if (known.size === s.discoveries.length && pending.size === s.pending.length) return s
  return { ...s, discoveries: [...known], pending: [...pending], rp: score(known) }
}
export function discover08(s: Study08, items: readonly string[], acquired = false) {
  return record08(s, items, acquired, false)
}
export function migrate08(s: Study08, verifiedIds: readonly string[]) {
  return record08(s, verifiedIds, true, true)
}

// Only a complete, authenticated legacy ledger enters this transition.
// The device layer writes the matching migration receipt in the same transaction.
export function migrateStudy092(old: Study08): Study08 {
  validateStudy08(old)
  if (old.transfer092) return old
  const existing = new Set(old.owned)
  const transfer092: Transfer092 = {
    origin: 'legacy',
    pe: true,
    ho: existing.has('HO'),
    so19: existing.has('SO.rare'),
    refund: existing.has('SO') ? 28 : 0,
  }
  const lp = old.lp + transfer092.refund
  if (!Number.isSafeInteger(lp)) throw Error('학습 포인트 한도 초과')
  const initial: Study08 = { ...old, version: '0.9.2', transfer092, lp, owned: [...existing.add('SO')] }
  const result = migrate08(
    initial,
    old.pending.map((k) => raw.get(k)!),
  )
  validateStudy08(result)
  return result
}

// Commit the returned value together with the profile revision. No in-place,
// optimistic mutations of the purchase list or the cosmetic inventory.
export function applyStudy08(s: Study08, action: StudyAction08): Study08 {
  validateStudy08(s)
  const { kind, id } = action
  switch (kind) {
    case 'BUY': {
      const n = (s.transfer092 ? nodes092 : nodes08).get(id)
      if (!n?.parent || s.owned.includes(id) || !s.owned.includes(n.parent) || s.lp < n.lp)
        throw Error('이 단계를 학습할 수 없습니다.')
      const next = { ...s, owned: [...s.owned, id], lp: s.lp - n.lp }
      return migrate08(
        next,
        s.pending.map((key) => raw.get(key)!),
      )
    }
    case 'CLAIM':
      if (!eligible(s, id) || hasCover(s, id)) throw Error('이 표지는 받을 수 없습니다.')
      return { ...s, claimed: [...s.claimed, id], cover: id }
    case 'EQUIP':
      if (!hasCover(s, id)) throw Error('보관 중인 표지를 선택하세요.')
      return s.cover === id ? s : { ...s, cover: id }
    default:
      throw Error('유효하지 않은 학습 명령')
  }
}
