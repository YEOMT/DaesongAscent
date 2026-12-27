import { search } from '../scripts/ascent/decide'
import {
  advanceRun,
  start07,
  start071,
  blankProfile,
  is07,
  nextNodes05,
  canUpgrade,
  canRemove,
  partner05,
  type Run07,
  type RunAction,
  type Node05,
  type MajorMethod,
  type Subject07,
  canCraft05,
} from '../src/run'
import type { Command } from '../src/core'

const prefs = [
  'MA_AR',
  'EN12',
  'EN06',
  'MU01',
  'PE05',
  'PE04',
  'MA04',
  'AR01',
  'MA01',
  'AR04',
  'MU04',
  'PE06',
  'PE01',
  'PE07',
  'EN04',
  'EN11',
]

function preferred(s: Run07, score?: (s: Run07, n: Node05) => number) {
  const scores: Record<string, number> = {
    elite: s.stage === 4 ? 100 : -20,
    unknown: 3,
    lunch: 10,
    infirmary: 10,
    help: 3,
    shop: 5,
  }
  const cache = new Map<string, number>()
  function value(n: Node05): number {
    const seen = cache.get(n.id)
    if (seen !== undefined) return seen
    const future = s.graph[n.floor % 20]?.filter((x) => n.next.includes(x.id)).map(value) ?? []
    const points = (score?.(s, n) ?? 0) + (scores[n.kind] ?? 0) + Math.max(0, ...future)
    cache.set(n.id, points)
    return points
  }
  return nextNodes05(s).sort((a, b) => value(b) - value(a))[0]
}

export function profile07() {
  const p = blankProfile('graduation')
  p.xp.MA = 17
  p.xp.AR = 15
  return p
}

// No stage jumps or forced draws. The same accepted commands can be replayed
// from a freshly created run in the browser or in the persistence tests.
export function route07(
  seed: number,
  visit: (s: Run07) => void = () => {},
  method: MajorMethod = 'intern',
  stories?: {
    runId: string
    action?: (s: Run07) => RunAction | undefined
    score?: (s: Run07, n: Node05) => number
  },
) {
  const plan: Subject07[] = ['MU', 'EN', 'PE']
  let s: Run07 = stories
    ? start071(seed, stories.runId, profile07())
    : start07(seed, 'graduation-test', profile07())
  let queue: Command[] = []
  while (s.rev < 1100) {
    visit(s)
    const { stage, visitId, room, phase } = s
    if (phase !== 'BATTLE') queue = []
    const basic = s.deck.find((c) => c.id === 'BA01' && canRemove(s, c.uid))
    const school = { kind: 'SCHOOL', visitId } as const
    let action: RunAction
    switch (phase) {
      case 'ENROLL':
        action = { kind: 'CHOOSE_SUBJECT', subject: plan[stage - 1] }
        break
      case 'STARTER':
        action = {
          kind: 'COMMIT_COURSE',
          id: ['MU01', 'EN06', 'PE05'][stage - 1],
          tutorial: false,
          ...(stage > 1 && basic ? { replaceUid: basic.uid } : {}),
        }
        break
      case 'DUAL_SELECT': {
        const d = s.dual!
        const swap = s.deck.find((c) => c.type === 'basic' && !c.copiedFrom)
        if (!d.subjects.includes('MA')) action = { kind: 'TOGGLE_SUBJECT', subject: 'MA' }
        else if (!d.subjects.includes('AR')) action = { kind: 'TOGGLE_SUBJECT', subject: 'AR' }
        else
          action = {
            kind: 'COMMIT_DUAL',
            picks: {
              MA: { uid: d.offers.MA![0].uid, ...(swap ? { replace: swap.uid } : {}) },
              AR: { uid: d.offers.AR![0].uid },
            },
            link: 'MA_AR',
          }
        break
      }
      case 'REWARD_61':
        action = {
          kind: 'REWARD_61',
          offerId: s.reward61!.id,
          chosenUids: s.reward61!.cards.map((c) => c.uid),
        }
        break
      case 'MAJOR':
        action = { kind: 'MAJOR', subject: 'AR', method, visitId }
        break
      case 'PRIZE':
        action = { kind: 'PRIZE', offerId: s.majorOffer!.id, id: s.majorOffer!.cards[0].id, visitId }
        break
      case 'BELL_RESERVE':
        action = { kind: 'RESERVE', visitId, uid: s.deck.find((c) => c.id === 'MA_AR')!.uid }
        break
      case 'MAP':
        action = { kind: 'ENTER', nodeId: preferred(s, stories?.score).id }
        break
      case 'BATTLE': {
        const battle = s.battle!,
          pending = battle.festival?.pending
        if (pending) {
          queue = []
          const rev = battle.rev
          action = {
            kind: 'COMBAT',
            command:
              pending.kind === 'AR07'
                ? { kind: 'PAINT', color: 'ATTACK', rev }
                : pending.kind === 'HO19' || pending.kind === 'HO20'
                  ? { kind: 'DISCARD', uids: [], rev }
                  : { kind: 'CHOOSE', uid: pending.candidates[0], rev },
          }
          break
        }
        if (!queue.length) queue = [...search(battle, false, 40).commands]
        action = { kind: 'COMBAT', command: queue.shift()! }
        break
      }
      case 'REWARD':
        action = {
          kind: 'REWARD',
          offerId: s.offer!.id,
          card:
            s.local === 1 && s.stage < 4
              ? partner05(s)
              : (prefs.find((id) => s.offer!.cards.includes(id) && !s.deck.some((c) => c.id === id)) ?? null),
        }
        break
      case 'EXAM_GIFT':
      case 'RELIC':
        action = { kind: 'RELIC', visitId, id: s.relicOffer[0] }
        break
      case 'PROJECT':
      case 'MAINTENANCE': {
        const card =
          prefs.map((id) => s.deck.find((c) => c.id === id && canUpgrade(s, c.uid))).find((c) => !!c) ??
          s.deck.find((c) => canUpgrade(s, c.uid))
        if (phase === 'PROJECT' && canCraft05(s, 'MA_AR')) action = { kind: 'CRAFT', visitId, pair: 'MA_AR' }
        else if (phase === 'PROJECT' && s.local < 17) action = { kind: 'DEFER', visitId }
        else if (card) action = { kind: 'UPGRADE', uid: card.uid, visitId }
        else if (basic) action = { kind: 'REMOVE', uid: basic.uid, visitId }
        else action = { kind: 'PASS', visitId }
        break
      }
      case 'SCHOOL': {
        const r = room!
        if (r.step === 'choose' && r.kind === 'help' && r.services.includes('REMOVE') && basic)
          action = { ...school, action: 'REMOVE', uid: basic.uid }
        else if (
          r.step === 'choose' &&
          r.kind === 'shop' &&
          s.won >= 600 &&
          !r.sold.includes('bread') &&
          s.hp < 80
        )
          action = { ...school, action: 'BUY', id: 'bread' }
        else if (r.step === 'choose' && ['lunch', 'infirmary', 'empty'].includes(r.kind) && s.hp < 80)
          action = { ...school, action: 'HEAL' }
        else action = { ...school, action: 'LEAVE' }
        break
      }
      case 'RESULT':
        return s
      default:
        throw Error(phase)
    }
    const step = advanceRun(s, stories?.action?.(s) ?? action)
    if (!step.ok || !is07(step.state))
      throw Error([phase, s.floor, JSON.stringify(action), step.ok ? 'ruleset' : step.error].join(' '))
    s = step.state
  }
  throw Error('Exceeded turn limit')
}
