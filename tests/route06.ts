import { search } from '../scripts/ascent/decide'
import {
  advanceRun,
  start06,
  blankProfile,
  is06,
  nextNodes05,
  canUpgrade,
  canRemove,
  partner05,
  type Run06,
  type RunAction,
  type Node05,
  type Subject06,
  canCraft05,
} from '../src/run/index'
import type { Command } from '../src/core'
const prefs = [
  'MA_AR',
  'EN12',
  'EN06',
  'TE01',
  'TE02',
  'PE05',
  'PE04',
  'MA04',
  'AR01',
  'MA01',
  'AR04',
  'TE04',
  'TE14',
  'PE06',
  'PE01',
  'PE07',
  'EN04',
  'EN11',
]
function take(s: Run06, action: RunAction) {
  const step = advanceRun(s, action)
  if (!step.ok || !is06(step.state))
    throw Error([s.phase, s.floor, JSON.stringify(action), step.ok ? 'ruleset' : step.error].join(' '))
  return step.state
}
function preferred(s: Run06) {
  const scores: Record<string, number> = {
    elite: s.stage === 4 ? 100 : -25,
    unknown: s.stage === 4 ? 12 : 3,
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
    const points = (scores[n.kind] ?? 0) + Math.max(0, ...future)
    cache.set(n.id, points)
    return points
  }
  return nextNodes05(s).sort((a, b) => value(b) - value(a))[0]
}
// Isolated test route: use only real commands and keep the profile out of the product.
export function profile06() {
  const p = blankProfile('festival')
  p.xp.MA = 17
  p.xp.AR = 15
  return p
}
export function route06(seed: number, visit: (s: Run06) => void = () => {}) {
  const subjects: Subject06[] = ['EN', 'TE', 'PE']
  let s = start06(seed, 'festival-test', profile06())
  let queue: Command[] = []
  while (s.rev < 700) {
    visit(s)
    const { stage, visitId, room, phase } = s
    let action: RunAction
    const sub = subjects[stage - 1]
    const basic = s.deck.find((c) => c.id === 'BA01' && canRemove(s, c.uid))
    const school = { kind: 'SCHOOL', visitId } as const
    switch (phase) {
      case 'ENROLL':
        action = { kind: 'CHOOSE_SUBJECT', subject: sub }
        break

      case 'STARTER':
        action = {
          kind: 'COMMIT_COURSE',
          id: sub === 'TE' ? 'TE02' : sub === 'EN' ? 'EN06' : 'PE05',
          tutorial: false,
          ...(s.stage > 1 && basic ? { replaceUid: basic.uid } : {}),
        }
        break
      case 'DUAL_SELECT': {
        const d = s.dual!
        const swap = s.deck.find((c) => c.type === 'basic' && !c.copiedFrom)
        if (!d.subjects.includes('AR')) action = { kind: 'TOGGLE_SUBJECT', subject: 'AR' }
        else if (!d.subjects.includes('MA')) action = { kind: 'TOGGLE_SUBJECT', subject: 'MA' }
        else if (!d.picks.MA)
          action = {
            kind: 'PICK_DUAL',
            uid: d.offers.MA![0].uid,
            subject: 'MA',
            ...(swap ? { replace: swap.uid } : {}),
          }
        else if (!d.picks.AR) action = { kind: 'PICK_DUAL', uid: d.offers.AR![0].uid, subject: 'AR' }
        else action = { kind: 'COMMIT_DUAL', picks: d.picks, link: 'MA_AR' }
        break
      }
      case 'REWARD_61': {
        queue = []
        const offer = s.reward61!
        const card = offer.cards.find((c) => !offer.chosen.includes(c.uid))
        action = card
          ? { kind: 'TOGGLE_61', uid: card.uid }
          : { kind: 'REWARD_61', offerId: offer.id, chosenUids: offer.chosen }
        break
      }
      case 'MAP':
        action = { kind: 'ENTER', nodeId: preferred(s).id }
        break
      case 'BATTLE': {
        const b = s.battle!,
          pending = b.festival?.pending
        if (pending) {
          queue = []
          action = {
            kind: 'COMBAT',
            command:
              pending.kind === 'AR07'
                ? { kind: 'PAINT', color: 'ATTACK', rev: b.rev }
                : { kind: 'CHOOSE', uid: pending.candidates[0], rev: b.rev },
          }
          break
        }
        if (!queue.length) queue = [...search(s.battle!, false, 40).commands]
        action = { kind: 'COMBAT', command: queue.shift()! }
        break
      }
      case 'REWARD':
        queue = []
        action = s.reroll
          ? { kind: 'REROLL', offerId: s.offer!.id }
          : {
              kind: 'REWARD',
              offerId: s.offer!.id,
              card:
                s.local === 1
                  ? partner05(s)
                  : (prefs.find((id) => s.offer!.cards.includes(id) && !s.deck.some((c) => c.id === id)) ??
                    null),
            }
        break
      case 'EXAM_GIFT':
      case 'RELIC':
        queue = []
        action = { kind: 'RELIC', visitId, id: s.relicOffer[0] }
        break
      case 'PROJECT':
      case 'MAINTENANCE': {
        const card =
          prefs.map((id) => s.deck.find((c) => c.id === id && canUpgrade(s, c.uid))).find((x) => !!x) ??
          s.deck.find((c) => canUpgrade(s, c.uid))
        action =
          phase === 'PROJECT' && canCraft05(s, 'MA_AR')
            ? { kind: 'CRAFT', visitId, pair: 'MA_AR' }
            : phase === 'PROJECT' && s.local < 10
              ? { kind: 'DEFER', visitId }
              : card
                ? { kind: 'UPGRADE', visitId, uid: card.uid }
                : { kind: 'PASS', visitId }
        break
      }
      case 'SCHOOL': {
        const r = room!
        if (r.step === 'choose' && r.kind === 'event' && ['E13', 'E37'].includes(r.eventId!))
          action = { ...school, action: 'A' }
        else if (r.step === 'choose' && r.kind === 'event' && r.eventId === 'E29')
          action = { ...school, action: 'B' }
        else if (r.step === 'extra')
          action = { ...school, action: 'EXTRA', uid: s.deck.find((c) => canUpgrade(s, c.uid))!.uid }
        else if (r.step === 'target') action = { ...school, action: 'TARGET', uid: r.targets[0] }
        else if (r.step === 'award') action = { ...school, action: 'AWARD', id: r.stock[0] }
        else if (r.step === 'choose' && r.kind === 'event' && r.eventId === 'E08')
          action = { ...school, action: 'B' }
        else if (r.step === 'choose' && r.kind === 'event' && r.eventId === 'E35')
          action = { ...school, action: 'B' }
        else if (r.step === 'choose' && r.kind === 'event' && r.eventId === 'E11')
          action = { ...school, action: 'A' }
        else if (r.step === 'choose' && r.kind === 'help' && r.services.includes('REMOVE') && basic)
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
    s = take(s, action)
  }
  throw Error('Exceeded turn limit')
}
