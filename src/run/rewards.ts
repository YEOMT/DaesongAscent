import drafts from '../../docs/brief/v0.2-b/data/drafts.json'
import { isB, isC, is04, isCourseRun, type Period, type RunState, type Subject } from './types'
import { supports04 } from './pool04'
import { cardTable } from './profile'
import { offer } from './offers'
export { drafts }

// These work with the seven common cards alone and never repeat the first win offer.
const thirdStarter: Record<Subject, string> = { EN: 'EN08', SC: 'SC08', TE: 'TE03', PE: 'PE04' }
export function starterOptions(subject: Subject): string[] {
  return [...drafts[subject].starters, thirdStarter[subject]]
}

// Distinct streams for each period and purpose. The uint32 avalanche
// finalizer prevents consecutive run seeds producing correlated offers.
export function periodSeed(seed: number, period: Period, stream: 'combat' | 'reward') {
  let x = seed ^ Math.imul(period, 0x9e3779b9) ^ (stream === 'combat' ? 0x434f4d42 : 0x52455744)
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}

const heat = ['SC01', 'SC04', 'SC05']
const parts = ['TE01', 'TE04', 'TE05']
const supplies = (owned: Set<string>, sources: string[]) => sources.filter((id) => owned.has(id)).length
function eligible(id: string, owned: Set<string>) {
  switch (id) {
    case 'SC06':
    case 'SC07':
      return supplies(owned, heat) > 0
    case 'TE06':
    case 'TE08':
      return owned.has('TE07') || supplies(owned, parts) >= 2
    default:
      return true
  }
}

// Keep the draft testable without drawing every seed. The first pair is
// deterministic. Every item of third is one equally eligible outcome.
export function draftPools(subject: Subject, starter: string, first: string | null, ids: string[]) {
  const { paths } = drafts[subject]
  const owned = new Set(ids)
  // If the first reward did not steer the deck, favor a line that already uses the starter.
  const primary =
    paths.find((path) => path[1] === first) ?? paths.find((path) => path.includes(starter)) ?? paths[0]
  const other = paths.find((path) => path !== primary)!
  const pool = Array.from({ length: 8 }, (_, i) => subject + '0' + (i + 1)).filter((id) =>
    eligible(id, owned),
  )
  const fresh = pool.filter((id) => !owned.has(id))
  const forced =
    subject === 'SC' && !supplies(owned, heat)
      ? ['SC04', 'SC05']
      : subject === 'TE' && !owned.has('TE07') && !supplies(owned, parts)
        ? ['TE04', 'TE05']
        : []
  const a = [...forced, ...primary.slice(1), ...fresh].find((id) => fresh.includes(id))!
  const b = [...other.slice(1), ...fresh].find((id) => id !== a && fresh.includes(id))!
  const rest = fresh.filter((id) => id !== a && id !== b)
  return { pair: [a, b], third: rest.length ? rest : pool.filter((id) => id !== a && id !== b) }
}

// Explain dependencies without vetoing the user's edit. Count distinct
// producers for drafting, and copies when removing the last physical one.
export function removalWarnings(s: RunState, uid: string): string[] {
  if (!isCourseRun(s)) return []
  if (is04(s)) {
    const next = { ...s, deck: s.deck.filter((c) => c.uid !== uid) }
    const ids = new Set(next.deck.map((c) => c.id))
    return [...ids].filter((id) => {
      const condition = id === 'TE05' ? 'basic' : cardTable[id]?.recommendWith
      return condition && supports04(s, condition) && !supports04(next, condition)
    })
  }
  const before = new Set(s.deck.map((c) => c.id))
  const after = new Set(s.deck.filter((c) => c.uid !== uid).map((c) => c.id))
  return [...after].filter((id) => {
    if (eligible(id, before) && !eligible(id, after)) return true
    if (id === 'SC02' || id === 'SC03' || id === 'SC08')
      return supplies(before, heat) > 0 && !supplies(after, heat)
    if (id === 'TE02' || id === 'TE03')
      return (
        (before.has('TE07') || supplies(before, parts) > 0) && !after.has('TE07') && !supplies(after, parts)
      )
    if (id === 'TE06' || id === 'TE08')
      return !!supplies(before, parts) && !supplies(after, parts) && !after.has('TE07')
    return false
  })
}

export function rewardFor(seed: number, period: 1 | 4 | 7, state?: RunState) {
  const rng = { state: periodSeed(seed, period, 'reward'), calls: 0 }
  if (state && isC(state)) {
    if (
      !state.subject ||
      state.subject === 'MA' ||
      state.subject === 'AR' ||
      state.subject === 'KO' ||
      state.subject === 'MU' ||
      !state.starterId
    )
      throw new Error('수강 전에는 보상을 받을 수 없습니다.')
    return {
      cards: offer({
        subject: state.subject,
        starter: state.starterId,
        owned: state.deck.map((c) => c.id),
        previous: state.rewards.at(-1)?.cards,
        seed,
        period,
      }),
      rng,
    }
  }
  if (state && isB(state)) {
    const { subject, starterId } = state
    if (
      !subject ||
      subject === 'MA' ||
      subject === 'AR' ||
      subject === 'KO' ||
      subject === 'MU' ||
      !starterId
    )
      throw new Error('수강 전에는 보상을 받을 수 없습니다.')
    if (period === 1) return { cards: [...drafts[subject].first], rng }
    const { pair, third } = draftPools(
      subject,
      starterId,
      state.rewards[0].chosen,
      state.deck.map((c) => c.id),
    )
    const limit = Math.floor(2 ** 32 / third.length) * third.length
    do {
      rng.state = (Math.imul(1664525, rng.state) + 1013904223) >>> 0
      rng.calls++
    } while (rng.state >= limit)
    const cards = [...pair, third[Math.floor(rng.state / (limit / third.length))]]
    // One of six fixed permutations. Display order never consumes reward RNG.
    const permutation = periodSeed(seed ^ 0x56494557, period, 'reward') % 6
    const start = permutation % 3
    const direction = permutation < 3 ? 1 : 2
    return { cards: cards.map((_, i) => cards[(start + direction * i) % 3]), rng }
  }
  if (period === 1) return { cards: ['EN03', 'EN07', 'EN01'], rng }
  const pool = ['EN01', 'EN02', 'EN03', 'EN04', 'EN05', 'EN06', 'EN07', 'EN08']
  // Reject the short tail so every eligible slot has exactly equal weight.
  function take() {
    const limit = Math.floor(2 ** 32 / pool.length) * pool.length
    do {
      rng.state = (Math.imul(1664525, rng.state) + 1013904223) >>> 0
      rng.calls++
    } while (rng.state >= limit)
    return pool.splice(Math.floor(rng.state / (limit / pool.length)), 1)[0]
  }
  const cards = [take(), take()]
  pool.push('BA01', 'BA02', 'BA03')
  cards.push(take())
  return { cards, rng }
}
