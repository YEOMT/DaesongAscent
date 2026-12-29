import { successors091 } from './gifts091'
import { is091 } from './types'
import { is04, type Run03, type PageRun, type RunCommand } from './types'
import { addCard, canCraft, fusionId, linkAvailable, pairKey, normal, validDeck } from './term'

export function refreshLink(s: Run03) {
  s.activeLink = !s.linkDisabled && linkAvailable(s) ? fusionId(s)! : false
}

export const mayUpgrade = (s: Run03 | PageRun, uid: string) =>
  s.deck.some((c) => c.uid === uid && normal(c) && !c.upgrade)
export const mayRemove = (s: Run03 | PageRun, uid: string) =>
  (!is091(s) || successors091(s, uid)?.length !== 0) &&
  s.deck.some((c) => c.uid === uid && !c.temporary && c.type !== 'fusion') &&
  validDeck(
    s.deck.filter((c) => c.uid !== uid),
    s.ruleset,
  )
export const editPossible = (s: Run03 | PageRun) =>
  s.deck.some((c) => mayUpgrade(s, c.uid) || mayRemove(s, c.uid))

// A removed automatic reward merely expires. A paid or chosen reservation
// returns to the first outstanding step, never to the service that spent it.
export function checkReservation(s: Run03, to: 'MAP' | 'MAINTENANCE' | 'SCHOOL') {
  if (is04(s) && s.companionUid && !s.deck.some((c) => c.uid === s.companionUid)) delete s.companionUid
  if (!s.reservedUid || s.deck.some((c) => c.uid === s.reservedUid)) return
  if (is04(s) && s.companionUid && s.reservation === 'reward') {
    s.reservedUid = s.companionUid
    delete s.companionUid
    return
  }
  s.reservedUid = null
  if (s.reservation === 'lunch' || s.reservation === 'event') {
    s.reselectFrom = s.reservation
    s.reselectTo = to
    s.phase = 'RESELECT'
  }
  delete s.reservation
}

export function edit(s: Run03, c: RunCommand) {
  if (!('visitId' in c) || c.visitId !== s.visitId) return false
  if (s.phase === 'RESELECT') {
    if (c.kind === 'RESERVE') {
      if (!s.deck.some((x) => x.uid === c.uid && !x.temporary && x.type !== 'pollution')) return false
      s.reservedUid = c.uid
      s.reservation = s.reselectFrom
    } else if (c.kind !== 'PASS') return false
    s.phase = s.reselectTo!
    delete s.reselectFrom
    delete s.reselectTo
    return true
  }
  const study = s.period === 17 || s.period === 37
  const project = s.phase === 'PROJECT'
  if (project ? s.projectUsed : s.phase !== 'MAINTENANCE' || s.studyUsed || !study) return false
  switch (c.kind) {
    case 'DEFER':
      if (!project || study) return false
      s.phase = 'MAP'
      return true
    case 'PASS':
      if (project) return false
      break
    case 'CRAFT':
      if (!project || !canCraft(s)) return false
      addCard(s, fusionId(s)!, 'project')
      s.madePairs.push(pairKey(s))
      break
    case 'FALLBACK':
      if (!project || editPossible(s)) return false
      s.hp = Math.min(80, s.hp + 8)
      break
    case 'UPGRADE':
      if (!mayUpgrade(s, c.uid)) return false
      s.deck = s.deck.map((x) => (x.uid === c.uid ? { ...x, upgrade: 1 } : x))
      break
    case 'REMOVE': {
      if (!mayRemove(s, c.uid)) return false
      const chosen = s.deck.find((x) => x.uid === c.uid)!
      const group = study && chosen.id === 'BLANK' && chosen.groupId
      s.deck = s.deck.filter((x) => x.uid !== c.uid && !(group && x.id === 'BLANK' && x.groupId === group))
      break
    }
    default:
      return false
  }
  if (project) s.projectUsed = true
  else s.studyUsed = true
  s.phase = study && project ? 'MAINTENANCE' : 'MAP'
  checkReservation(s, s.phase)
  return true
}
