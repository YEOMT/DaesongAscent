import { selection092, validSelection092 } from './society092'
import { canRepeat091 } from './ordinary091'
import { lock091, validUse091 } from './gifts091'
import { face09, price09, hpCost09, check09, lunchChoices094, validSharing094 } from './lesson09'
import { row09, basic09 } from '../content/cards09'
import { effectiveCard, isCourseRuleset, isBuildRuleset } from '../content'
import { target06, exchangeOptions06 } from './festival06'
import { target05, retainable } from './ascent05'
import { unspent } from '../content/advanced'
import type { CombatState, Command, ErrorCode, Mode, PlayCommand } from './types'

export function battleCard(s: CombatState, uid: string, mode?: Mode) {
  const { id, upgrade } = s.cards[uid]
  const card =
    (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id === 'KO05'
      ? face09(s, uid)
      : effectiveCard(id, upgrade, mode, s.ruleset)
  const resolved = card.ops[0][0] === 'ascent' ? target05(s, uid, card) : card
  if (s.festival) return target06(s, uid, resolved)
  if (resolved !== card) return resolved
  const balance = s.runConfig?.balance
  if (!balance || upgrade) return card
  if (id === 'BA01' && balance.pen === 8) return { ...card, ops: [['hit', 8]] as typeof card.ops }
  if (id === 'BA03' && balance.opening === 2)
    return { ...card, ops: [card.ops[0], ['opening', 2]] as typeof card.ops }
  if (id === 'EN06' && balance.convert === 6 && mode !== 'keep')
    return { ...card, ops: [card.ops[0], ['convert', 5, 6]] as typeof card.ops }
  return card
}

/** The kind of a targeted mode is also what counts for attack order. */
export function cardKind(s: CombatState, uid: string, target?: string, mode?: Mode) {
  const base = battleCard(s, uid, mode)
  if (base.kind !== 'BY_MODE' || !target) return base.kind
  if (target === 'student') return base.id === 'EN06' || base.id === 'KO19' ? 'BLOCK' : 'SKILL'
  return s.enemies.some((e) => e.instanceId === target && e.hp) ? 'ATTACK' : 'BY_MODE'
}

// An empty list means that spend must be absent. [0] requires explicit zero.
export function choices(s: CombatState, uid: string): number[] {
  if (s.lesson09?.v094 && ['HO01', 'HO19'].includes(s.cards[uid].id)) return lunchChoices094(s, uid)
  if (
    s.ruleset !== 'run-0.9.3' &&
    s.ruleset !== 'run-0.9.4' &&
    s.lesson09 &&
    s.cards[uid].id === 'PE14' &&
    !s.student.lastLoss &&
    s.student.momentum
  )
    return [0, 1]
  const [op, , , cap] = battleCard(s, uid).ops[0]
  if (op === 'launch') return [0, 1, 2].slice(0, Math.min(cap, s.student.parts) + 1)
  if (op === 'cool') return s.student.heat ? [0, 1] : [0]
  if (op === 'arch') return s.student.parts ? [0, 1] : [0]
  return []
}

export function canHold(s: CombatState, uid: string) {
  if (!isCourseRuleset(s.ruleset) || s.phase !== 'PLAYER' || !s.hand.includes(uid) || s.cards[uid].holdUsed)
    return false
  const [op, a, cost] = battleCard(s, uid).ops[0]
  if (op === 'machine') return !s.advanced?.machine && s.student.parts < a
  return (op === 'chair' || op === 'launcher') && s.student.parts < cost
}

function canTargetCard(s: CombatState, uid: string, other: string, process: boolean) {
  if (other === uid || !s.hand.includes(other)) return false
  if (s.cards[uid].id === 'MU20') return retainable(s, other)
  const card = s.cards[other]
  return !process || (card.id.startsWith('BA') && !card.processed)
}

export function validate(s: CombatState, c: Command): ErrorCode | undefined {
  if (s.phase !== 'PLAYER' || (s.review && s.turn > 2)) return 'PHASE'
  if (c.rev !== s.rev) return 'STALE'
  const select = s.lesson09?.pending
  if (select?.plan092) {
    if (c.kind !== 'DISCARD' || Object.keys(c).length !== 3 || !Array.isArray(c.uids)) return 'CHOICE'
    if (c.uids.length && select.plan092.play) {
      const checked = validate(
        { ...s, lesson09: { ...s.lesson09!, pending: undefined } },
        { ...select.plan092.play, rev: s.rev },
      )
      if (checked) return checked
    }
    return validSelection092(s, c.uids) ? undefined : 'CHOICE'
  }
  if (select)
    return c.kind === 'DISCARD' &&
      Object.keys(c).length === 3 &&
      Array.isArray(c.uids) &&
      c.uids.length >= select.min &&
      c.uids.length <= select.max &&
      new Set(c.uids).size === c.uids.length &&
      Array.from(c.uids).every((u) => select.candidates.includes(u)) &&
      (select.kind !== 'ET04' || validSharing094(s, c.uids))
      ? undefined
      : 'CHOICE'
  const pending = s.festival?.pending
  if (pending) {
    if (Object.keys(c).length !== 3) return 'CHOICE'
    if (pending.kind === 'HO19' || pending.kind === 'HO20')
      return c.kind === 'DISCARD' &&
        Array.isArray(c.uids) &&
        c.uids.length <= pending.max! &&
        new Set(c.uids).size === c.uids.length &&
        Array.from(c.uids).every((uid) => pending.candidates.includes(uid) && s.hand.includes(uid))
        ? undefined
        : 'CHOICE'
    if (pending.kind === 'AR07')
      return c.kind === 'PAINT' && ['ATTACK', 'BLOCK', 'SKILL'].includes(c.color) ? undefined : 'CHOICE'
    return c.kind === 'CHOOSE' && pending.candidates.includes(c.uid) && s.hand.includes(c.uid)
      ? undefined
      : 'TARGET'
  }
  if (c.kind === 'DISCARD' || c.kind === 'PAINT' || c.kind === 'CHOOSE') return 'PHASE'
  if (s.festival?.exchange && c.kind === 'EXCHANGE') {
    if (!('uid' in c)) return Object.keys(c).length === 2 ? undefined : 'CHOICE'
    return c.uid && Object.keys(c).length === 3 && exchangeOptions06(s).includes(c.uid) ? undefined : 'TARGET'
  }
  if (s.advanced?.exchange) {
    if (c.kind !== 'EXCHANGE') return 'PHASE'
    if (!('uid' in c)) return Object.keys(c).length === 2 ? undefined : 'CHOICE'
    return c.uid && s.hand.includes(c.uid) && Object.keys(c).length === 3 ? undefined : 'TARGET'
  }
  if (c.kind === 'TRADE092')
    return s.lesson09?.society092 && Object.keys(c).length === 2 && selection092(s)?.candidates.length
      ? undefined
      : 'CONDITION'
  if (c.kind === 'RELIC_USE') return validUse091(s, c) ? undefined : 'CONDITION'
  if (c.kind === 'EXCHANGE') return 'PHASE'
  if (c.kind === 'END_TURN') return Object.keys(c).length === 2 ? undefined : 'CHOICE'
  if (!s.hand.includes(c.uid)) return 'NOT_IN_HAND'
  if (c.kind === 'HOLD') return Object.keys(c).length === 3 && canHold(s, c.uid) ? undefined : 'CONDITION'
  if (c.kind !== 'PLAY') return 'CHOICE'
  if (
    isBuildRuleset(s.ruleset) &&
    Object.keys(c).some(
      (k) =>
        !['kind', 'rev', 'uid', 'mode', 'spend', 'target', 'targetUid', 'waive', 'repeat091'].includes(k),
    )
  )
    return 'CHOICE'
  const { id } = s.cards[c.uid]
  if ('repeat091' in c && (!s.gifts091 || c.repeat091 !== true || !canRepeat091(s, c.uid))) return 'CHOICE'
  if (s.gifts091) {
    if (lock091(s, battleCard(s, c.uid, c.mode).kind)) return 'CONDITION'
    const blood = price09(s, c.uid).blood ?? 0
    if (blood > 0) {
      const cost =
        (s.lesson09?.v094 && c.waive ? 0 : hpCost09(s, id)) ??
        (c.waive
          ? 0
          : battleCard(s, c.uid, c.mode).ops.reduce((sum, [op, n]) => sum + (op === 'pay' ? n : 0), 0))
      if (s.student.hp <= blood + cost) return 'HP_COST'
    }
  }
  if (s.lesson09 && (row09[id] || basic09(id))) return check09(s, c)
  if (s.dawn) {
    if (id === 'HI05' && c.target && !s.enemies.some((e) => e.hp && e.instanceId === c.target && e.poison))
      return 'TARGET'
    if (['HO06', 'SO07', 'SO08'].includes(id) && s.festival!.ids!.includes(id)) return 'CONDITION'
    if (['HO06', 'SO07'].includes(id) && s.hand.length < 2) return 'CONDITION'
  }
  if (id === 'KO17' && !s.advanced?.manuscript) return 'CONDITION'
  if (id === 'EN_PE') {
    if (c.mode !== 'attack' && c.mode !== 'evade') return 'CHOICE'
  } else if (id === 'SC_PE' && unspent(s)) {
    if (c.mode !== 'boost' && c.mode !== 'heal') return 'CHOICE'
  } else if (id === 'EN06' || (id === 'KO19' && s.advanced?.manuscript)) {
    if (c.mode !== 'keep' && c.mode !== 'convert') return 'CHOICE'
  } else if (id === 'SC05') {
    if (c.mode !== 'paid' && c.mode !== 'free') return 'CHOICE'
  } else if (id === 'TE05') {
    if (c.mode !== 'store' && c.mode !== 'process') return 'CHOICE'
  } else if ('mode' in c) return 'CHOICE'
  const card = battleCard(s, c.uid, c.mode)
  if (s.advanced?.valve && card.ops.some(([op]) => op === 'pay')) {
    if (typeof c.waive !== 'boolean') return 'CHOICE'
  } else if ('waive' in c) return 'CHOICE'
  if (card.target === 'one') {
    if (!s.enemies.some((e) => e.instanceId === c.target && e.hp > 0)) return 'TARGET'
  } else if ('target' in c) return 'TARGET'
  if (card.target === 'card') {
    if (
      !c.targetUid ||
      !canTargetCard(s, c.uid, c.targetUid, c.mode === 'process' || card.ops.some(([op]) => op === 'freeMod'))
    )
      return 'TARGET'
  } else if ('targetUid' in c) return 'TARGET'
  const valid = choices(s, c.uid)
  if (valid.length ? c.spend === undefined || !valid.includes(c.spend) : 'spend' in c) return 'CHOICE'
  const p = s.student
  if (card.cost > p.energy) return 'ENERGY'
  if (p.attackLocked && card.kind === 'ATTACK') return 'CONDITION'
  for (const [op, a, b] of card.ops) {
    if (op === 'pollution' && !a) return 'CONDITION'
    if (op === 'pay' && !c.waive && p.hp <= a) return 'HP_COST'
    if (
      (op === 'valve' && s.advanced?.valve) ||
      (op === 'spring' && s.advanced?.spring) ||
      (op === 'feint' && (s.advanced?.feintBonus || s.advanced?.reduce)) ||
      (op === 'pay' && id === 'EN_SC' && s.advanced?.refund && !c.waive)
    )
      return 'CONDITION'
    if (
      ((op === 'release' || op === 'guardBurst') && !p.block) ||
      (op === 'machine' && (p.parts < a || s.advanced?.machine)) ||
      (op === 'amplify' && !p.amplifiable) ||
      (op === 'prime' && p.primed) ||
      (op === 'counter' && p.counter) ||
      (op === 'reserve' && p.reserve) ||
      (op === 'report' && (p.report || p.nextBlock)) ||
      (op === 'chill' && p.heat < a) ||
      ((op === 'chair' || op === 'launcher') && (p[op] || p.parts < b))
    )
      return 'CONDITION'
  }
}

// Keep unaffordable candidates for the UI to identify why they are locked.
// Every consumer must run validate or applyCommand before actually playing one.
export function playOptions(s: CombatState, onlyUid?: string): PlayCommand[] {
  const result: PlayCommand[] = []
  if (s.festival?.pending || s.lesson09?.pending) return result
  for (const uid of s.hand) {
    if (onlyUid !== undefined && uid !== onlyUid) continue
    const card = battleCard(s, uid)
    const c: PlayCommand = { kind: 'PLAY', rev: s.rev, uid }
    if (s.lesson09 && (row09[card.id] || basic09(card.id))) {
      if (card.target === 'one') {
        for (const e of s.enemies)
          if (e.hp)
            for (const spend of choices(s, uid).length ? choices(s, uid) : [undefined])
              result.push({ ...c, target: e.instanceId, ...(spend === undefined ? {} : { spend }) })
      } else if (s.lesson09.v094 && (card.id === 'HO01' || card.id === 'HO19')) {
        const opts = lunchChoices094(s, uid)
        if (opts.length) for (const spend of opts) result.push({ ...c, spend })
        else result.push(c)
      } else result.push(c)
      continue
    }
    if (card.target === 'card' || card.target === 'student-or-card') {
      const process = card.target === 'student-or-card'
      if (process) result.push({ ...c, mode: 'store' })
      for (const targetUid of s.hand) {
        if (canTargetCard(s, uid, targetUid, process || card.ops.some(([op]) => op === 'freeMod')))
          result.push(process ? { ...c, targetUid, mode: 'process' } : { ...c, targetUid })
      }
      continue
    }
    if (card.kind === 'BY_MODE') result.push({ ...c, mode: card.id === 'EN_PE' ? 'evade' : 'keep' })
    const spending = choices(s, uid)
    if (card.target === 'one' || card.kind === 'BY_MODE') {
      for (const enemy of s.enemies) {
        if (!enemy.hp) continue
        const target = enemy.instanceId
        if (card.id === 'SC05') result.push({ ...c, target, mode: 'free' }, { ...c, target, mode: 'paid' })
        else if (card.id === 'SC_PE' && unspent(s))
          result.push({ ...c, target, mode: 'heal' }, { ...c, target, mode: 'boost' })
        else if (card.kind === 'BY_MODE')
          result.push({ ...c, target, mode: card.id === 'EN_PE' ? 'attack' : 'convert' })
        else if (spending.length) for (const spend of spending) result.push({ ...c, target, spend })
        else result.push({ ...c, target })
      }
    } else if (spending.length) for (const spend of spending) result.push({ ...c, spend })
    else result.push(c)
  }
  if (s.advanced?.valve)
    return result.flatMap((c) =>
      (s.lesson09?.v094 && hpCost09(s, s.cards[c.uid].id)) ||
      battleCard(s, c.uid, c.mode).ops.some(([op]) => op === 'pay')
        ? [
            { ...c, waive: true },
            { ...c, waive: false },
          ]
        : [c],
    )
  return result
}
