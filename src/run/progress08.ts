import { isTrial09 } from './eligibility09'
import { blankStudy092, blankStudy08, discover08, due08, migrate08 } from './study08'
import { is092, is091, is07, isProfileRun, type Profile, type Run08, type RunState } from './types'

function acquired(s: RunState) {
  const ids =
    isProfileRun(s) && s.enrolled.length
      ? s.deck.filter((c) => !c.temporary && !c.copiedFrom && !isTrial09(c)).map((c) => c.id)
      : []
  if (isProfileRun(s)) ids.push(...s.relics)
  if (is07(s) && s.majorRelic) ids.push(s.majorRelic)
  return ids
}

// No XP, gallery "read" flag, generated room inventory or hidden alternatives
// count as a discovery. Only an actual run reconstructed from its log qualifies.
export function migrateRun08(profile: Profile, s?: RunState) {
  const seen = profile.gallerySeen.filter((id) => /^R(?:49|5[0-4])$/.test(id))
  if (s && isProfileRun(s) && s.mode === 'regular' && s.profileId === profile.profileId) {
    seen.push(...acquired(s), ...s.rewards.flatMap((r) => r.cards.filter((id) => id !== r.trial09)))
    if (s.phase === 'STARTER') seen.push(...(s.starterChoices ?? []))
    if (s.phase === 'REWARD') seen.push(...(s.offer?.cards.filter((id) => id !== s.offer?.trial09) ?? []))
    if (s.phase === 'RELIC' || (s.phase === 'EXAM_GIFT' && !is091(s))) seen.push(...s.relicOffer)
  }
  return migrate08(blankStudy08(), seen)
}

function presented(s: Run08): string[] {
  switch (s.phase) {
    case 'STARTER':
      return s.starterChoices ?? []
    case 'REWARD':
      return s.offer?.cards.filter((id) => id !== s.offer?.trial09) ?? []
    case 'EXAM_GIFT':
      return is091(s) ? [] : s.relicOffer
    case 'RELIC':
      return s.relicOffer
    case 'PRIZE':
      return s.majorOffer?.cards.map((c) => c.id) ?? []
    case 'REWARD_61':
      return s.reward61?.cards.map((c) => c.id) ?? []
    case 'DUAL_SELECT':
      return s.dual?.subjects.length === 2 ? (s.dual.offers[s.dual.subjects[0]]?.map((c) => c.id) ?? []) : []
    case 'SCHOOL': {
      const r = s.room!
      if (r.step === 'award' || (r.kind === 'shop' && r.step === 'choose'))
        return [...r.stock, ...(r.relic ? [r.relic] : [])]
      return []
    }
    default:
      return []
  }
}

export function progress08(profile: Profile, before: Run08, s: Run08) {
  if (
    before.mode !== 'regular' ||
    s.mode !== 'regular' ||
    s.profileId !== profile.profileId ||
    before.profileId !== profile.profileId ||
    before.runId !== s.runId ||
    before.rev + 1 !== s.rev ||
    before.phase === 'RESULT'
  )
    throw Error('해당 판의 기록이 아닙니다.')
  const old = profile.study ?? (is092(s) ? blankStudy092() : blankStudy08())
  let seen = discover08(discover08(old, acquired(s), true), presented(s))
  if (
    is091(s) &&
    s.floor >= 20 &&
    (s.floor > 20 || s.battle || s.phase === 'RESULT') &&
    !seen.firstExam094?.includes(s.seat091)
  ) {
    seen = { ...seen, firstExam094: [...(seen.firstExam094 ?? []), s.seat091] }
  }
  const ended = s.phase === 'RESULT' && !!s.result
  const total = ended ? due08(s.ledger).total : 0
  if (!Number.isSafeInteger(seen.lp + total)) throw Error('학습 포인트 한도 초과')
  const graduation = ended && s.graduated ? s.major : undefined
  const next = { ...profile, study: total ? { ...seen, lp: seen.lp + total } : seen }
  if (ended || seen !== old) next.rev++
  if (graduation) {
    next.graduated = [...new Set([...(profile.graduated ?? []), graduation])]
    next.graduations = (profile.graduations ?? 0) + 1
  }
  return { profile: next, milestones: [], graduation }
}
