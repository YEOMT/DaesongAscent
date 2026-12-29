// Shared deterministic Rev C and Rev B test policy.
import {
  advanceRun,
  is09,
  blankProfile,
  canUpgrade,
  nextNodes05,
  partner05,
  type Run09,
  type Subject07,
  type RunAction,
} from '../src/run'
import { blankStudy08 } from '../src/run/study08'
import { strictRarity } from '../src/run/reward06'
import { applyCommand, playOptions, validate, type Command, type CombatState } from '../src/core'
import { passed09 } from '../src/core/exam09'
import learning from '../src/data08/learning.json'
type Policy = 'left' | 'turn'
type Route = 'easy' | 'elite' | 'same' | 'mixed'
const hp = (s: CombatState) => s.enemies.reduce((sum, e) => sum + e.hp, 0)
const finish = (s: CombatState): Command => ({ kind: 'END_TURN', rev: s.rev })
function pending(s: CombatState): Command | undefined {
  const p = s.lesson09?.pending
  if (p) return { kind: 'DISCARD', rev: s.rev, uids: p.candidates.slice(0, p.max) }
}
function play(s: CombatState, c: Command) {
  const invalid = validate(s, c)
  if (invalid) throw Error(JSON.stringify([invalid, c, s.lesson09?.pending]))
  const step = applyCommand(s, c)
  if (!step.ok) throw Error(JSON.stringify([step.error, c, s.lesson09?.pending]))
  return step.state
}
// Bounded search, one turn only. Stop at the first draw so unknown cards
// are not used to choose a preceding action. Keep the best legal prefix.
function turn(start: CombatState, policy: Policy): Command[] {
  const choice = pending(start)
  if (choice) return [choice]
  if (policy === 'left') return [playOptions(start).find((c) => !validate(start, c)) ?? finish(start)]
  let best = -Infinity,
    path: Command[] = [],
    left = 14
  const q = [{ s: start, seq: [] as Command[] }]
  for (const { s, seq } of q) {
    const seen = new Set<string>()
    const moves = playOptions(s).filter((c) => {
      const card = s.cards[c.uid]
      const key = [card.id, card.upgrade, card.processed, c.target, c.spend].join('/')
      if (seen.has(key) || validate(s, c)) return false
      seen.add(key)
      return true
    })
    for (const c of [finish(s), ...moves]) {
      if (left-- === 0) return path
      if (seq.length && c.kind === 'END_TURN') continue // scored at the parent
      let n = play(s, c)
      const next = [...seq, c]
      // A chained discard and a discount can also queue three separate KO20 targets.
      // Resolve every mandatory selection before evaluating the end of this turn.
      for (let p = pending(n); p; p = pending(n)) {
        if (next.length > 32) throw Error('choice cycle ' + JSON.stringify(n.lesson09?.pending))
        n = play(n, p)
        next.push(p)
      }
      const done = n.turn !== start.turn || n.phase !== 'PLAYER'
      const result = done ? n : play(n, finish(n))
      const draws = !done && n.hand.some((uid) => !start.hand.includes(uid))
      const qn = n.exam09,
        met = qn && passed09(qn)
      const score =
        (result.phase === 'WON' ? 1000 : result.phase === 'LOST' ? -1000 : 0) +
        hp(start) -
        hp(result) +
        1.25 * (result.student.hp - start.student.hp) +
        (met ? 12 : 0) +
        (result.exam09?.pending?.ok ? 20 : 0) +
        (draws ? 3 + 2 * n.student.energy : 0) +
        (n.student.parts + n.student.momentum + n.student.heat) * 0.6 +
        next.length * 0.05
      if (score > best) {
        path = next
        best = score
      }
      if (!draws && !done && next.length < 9) q.push({ s: n, seq: next })
    }
  }
  return path
}
function profile(first: Subject07, full: boolean) {
  const owned = new Set(learning.autoUnlock)
  let id: string | null = first
  while (id && !owned.has(id)) {
    owned.add(id)
    id = learning.nodes.find((n) => n.id === id)!.parent
  }
  return {
    ...blankProfile('sim09'),
    study: { ...blankStudy08(), owned: full ? learning.nodes.map((n) => n.id) : [...owned] },
  }
}
function act(s: Run09, action: RunAction) {
  if (action.kind === 'COMBAT' && s.battle) {
    const invalid = validate(s.battle, action.command)
    if (invalid)
      throw Error(JSON.stringify([invalid, s.seed, s.floor, s.starterId, action, s.battle.lesson09?.pending]))
  }
  const step = advanceRun(s, action)
  if (!step.ok || !is09(step.state))
    throw Error(
      JSON.stringify([
        s.seed,
        s.floor,
        s.phase,
        s.enrolled,
        s.starterId,
        s.battle?.turn,
        action,
        step.ok ? 'ruleset' : step.error,
      ]),
    )
  return step.state
}
function enroll(s: Run09, k: Subject07, id: string) {
  s = act(s, { kind: 'CHOOSE_SUBJECT', subject: k })
  s = act(s, { kind: 'COMMIT_COURSE', id, tutorial: false })
  if (s.phase === 'RELIC') s = act(s, { kind: 'RELIC', visitId: s.visitId, id: s.relicOffer[0] })
  return s
}
const preference = [
  'KO01',
  'KO04',
  'MA01',
  'EN10',
  'EN06',
  'SC04',
  'SC08',
  'PE06',
  'PE19',
  'TE02',
  'AR03',
  'AR13',
  'MU03',
  'MU11',
  'HI03',
  'HI01',
  'HO02',
  'HO08',
  'ET06',
  'SO02',
  'SO06',
]
function award(s: Run09) {
  const offer = s.offer!
  const partner = partner05(s)
  if (s.local === 1 && offer.cards.includes(partner)) return partner
  const values: Record<string, number> = { 전설: 5, 희귀: 3, 고급: 1, 일반: 0 }
  const value = (id: string) =>
    values[strictRarity(id)] + (preference.includes(id) ? 3 : 0) + (s.deck.some((c) => c.id === id) ? 0 : 1)
  const id = offer.cards.filter((id) => !id.startsWith('VOUCHER-')).sort((a, b) => value(b) - value(a))[0]
  return id && value(id) >= Math.max(2, s.deck.length - 10) ? id : null
}
function path(s: Run09, route: Route): RunAction {
  const { phase, visitId } = s
  const school = { kind: 'SCHOOL', visitId } as const
  const improve = () =>
    s.deck
      .filter((c) => canUpgrade(s, c.uid))
      .sort((a, b) => Number(b.id === 'BA01') - Number(a.id === 'BA01'))[0]
  switch (phase) {
    case 'REWARD':
      return { kind: 'REWARD', offerId: s.offer!.id, card: award(s) }
    case 'RELIC':
    case 'EXAM_GIFT':
      return { kind: 'RELIC', visitId, id: s.relicOffer[0] }
    case 'VOUCHER':
    case 'MAINTENANCE': {
      const card = improve()
      return card ? { kind: 'UPGRADE', uid: card.uid, visitId } : { kind: 'PASS', visitId }
    }
    case 'SCHOOL': {
      const r = s.room!
      if (r.step === 'choose') {
        if ((r.kind === 'infirmary' || r.kind === 'lunch') && s.hp < 80) return { ...school, action: 'HEAL' }
        const card = improve()
        if (r.kind === 'infirmary' && card) return { ...school, action: 'UPGRADE', uid: card.uid }
        if (r.kind === 'shop' && s.won >= 600 && !r.sold.includes('bread') && s.hp < 80)
          return { ...school, action: 'BUY', id: 'bread' }
      }
      return { ...school, action: 'LEAVE' }
    }
    case 'MAP': {
      const rank: Record<string, number> = {
        elite: s.floor === 9 && route === 'elite' ? 100 : -20,
        infirmary: 12,
        lunch: 10,
        shop: 6,
        help: 3,
        unknown: 2,
      }
      const node = nextNodes05(s).sort((a, b) => (rank[b.kind] ?? 0) - (rank[a.kind] ?? 0))[0]
      if (s.floor === 9 && node.kind !== (route === 'elite' ? 'elite' : 'battle')) throw Error('10F route')
      return { kind: 'ENTER', nodeId: node.id }
    }
    default:
      throw Error(phase)
  }
}

export { act, turn, enroll, profile, path }
