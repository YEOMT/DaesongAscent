import { canHistory093, historyCard093, endHistory093 } from './history093'
import { ordinaryProc091 } from './ordinary091'
import { basic09, row09 } from '../content/cards09'
import { actorOrder06 } from './exam06'
import { fact09 } from './exam09'
import { plan, responsePower09 } from './intent'
import { face09, physical09, validSharing094, type Actions09 } from './lesson09'
import type { CombatState, Enemy } from './types'

const promises = new Set(['ET01', 'ET02', 'ET03', 'ET07', 'ET08', 'ET09', 'ET11', 'ET15', 'ET19', 'ET20'])
const trustCost: Record<string, number> = { ET04: 1, ET05: 1, ET06: 1, ET10: 1, ET13: 2, ET14: 3, ET17: 1 }
const others = (s: CombatState, e?: Enemy) => s.enemies.filter((v) => v.hp > 0 && v !== e)
const records = (e?: Enemy) => e?.timeline?.filter((n) => n > 0) ?? []
const realSubject = (s: CombatState, uid: string) => {
  const id = s.cards[uid]?.id
  return row09[id] && physical09(s, uid) ? id.slice(0, 2) : ''
}
function voteOptions(s: CombatState, uid: string) {
  const subjects = s.hand
    .filter((u) => u !== uid)
    .map((u) => realSubject(s, u))
    .filter(Boolean)
  return [...new Set(subjects.filter((x) => subjects.indexOf(x) !== subjects.lastIndexOf(x)))]
}
function firstAttack(s: CombatState, e?: Enemy) {
  const order = e ? [e] : actorOrder06(s)
  for (const actor of order) {
    if (!actor.hp || !actor.intent) continue
    const n = plan(s, actor)
      .hits.map((x, i) => responsePower09(s, actor, i + 1, x))
      .find((x) => x > 0)
    if (n) return n
  }
  return 0
}
function attackPlayed(s: CombatState, start: number) {
  return s.played
    .slice(start)
    .some((uid, i) => (s.festival?.roles[start + i] ?? (s.cards[uid] && face09(s, uid).kind)) === 'ATTACK')
}
const transferable = (s: CombatState) => Math.max(0, s.student.block - (s.exam09?.pending?.reserve ?? 0))

export function canRespond09(s: CombatState, id: string, e?: Enemy, uid = '') {
  const l = s.lesson09!,
    d = s.dawn!,
    p = s.student,
    log = records(e),
    poison = e?.poison ?? 0
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && id.startsWith('HI'))
    return canHistory093(s, id, e)
  if (promises.has(id) && d.promise) return false
  if (d.trust < (trustCost[id] ?? 0)) return false
  switch (id) {
    case 'EN02':
      return p.amplifiable > 0
    case 'EN03':
    case 'EN06':
      return p.block > 0
    case 'EN07':
      return firstAttack(s) > (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4' ? 0 : p.block)
    case 'EN11':
      return (s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4') || !l.bank.waiting093
    case 'EN12':
      return s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4' || l.lastBlock >= 2
    case 'EN14':
      return transferable(s) > 0
    case 'EN18':
      return p.block >= 2
    case 'HI04':
    case 'HI09':
    case 'HI10':
      return log.length > 0
    case 'HI05':
      return others(s, e).length === 0 || poison > 0
    case 'HI06':
      return others(s).some((v) => v.poison)
    case 'HI08':
    case 'HI12':
      return poison > 0
    case 'HI11':
    case 'HI18':
      return log.length > 0 && others(s, e).length > 0
    case 'HI13':
      return others(s).length > 1 && others(s).some((v) => v.poison)
    case 'HI14':
      return log.length === 2
    case 'HI17':
      return (log.at(-1) ?? 0) > poison
    case 'HI19':
      return poison >= 3 && log.length > 0
    case 'ET02':
      return !s.played.length
    case 'ET04': {
      const basics = s.hand.filter((u) => basic09(s.cards[u].id) && physical09(s, u))
      return basics.length >= 2 && validSharing094(s, basics, uid)
    }
    case 'ET05':
      return !!e && firstAttack(s, e) > 0
    case 'ET09':
      return voteOptions(s, uid).length > 0
    case 'ET13':
      return p.block >= 2
    case 'ET18':
      return l.bank.kept === s.turn - 1
    case 'ET20':
      return !attackPlayed(s, 0)
    default:
      return true
  }
}

function write(e: Enemy, log: number[]) {
  e.timeline = [log.at(-2) ?? 0, log.at(-1) ?? 0]
}
function changePoison(a: Actions09, e: Enemy, delta: number) {
  if (delta > 0) return a.poison(e, delta)
  e.poison = Math.max(0, (e.poison ?? 0) + delta)
  a.marker('POISON', e.poison, e.instanceId)
}
function historyCard(a: Actions09, id: string, target?: Enemy) {
  const { s, uid } = a,
    { bank } = s.lesson09!
  const e = target!,
    key = e?.instanceId,
    log = records(e),
    newest = log.at(-1) ?? 0
  const other = others(s, e)[0]
  const poison = (v: Enemy, n: number) => {
    if (n > 0 && v.hp) {
      changePoison(a, v, n)
      a.paintPoison(v, n)
    }
  }
  const erased = (amount = 0) => {
    if (
      (s.ruleset !== 'run-0.9.1' &&
        s.ruleset !== 'run-0.9.2' &&
        s.ruleset !== 'run-0.9.3' &&
        s.ruleset !== 'run-0.9.4') ||
      s.phase === 'WON' ||
      s.phase === 'LOST'
    )
      return
    if (amount > 0 && s.hand.length < 9 && (s.draw.length || s.discard.length) && ordinaryProc091(a, 'R39'))
      a.draw(1)
    if (!e.hp) return
    if (ordinaryProc091(a, 'R67')) bank['echo091/' + key] = 1
    if (amount >= 2 && ordinaryProc091(a, 'SP_HI')) {
      e.poison = (e.poison || 0) + Math.min(4, Math.floor(amount / 2))
      a.marker('POISON', e.poison, key)
    }
  }
  const replay = (v: Enemy, n: number, times = 1) => {
    for (let i = 0; i < times && v.hp; i++) a.auto(v, n, 'poison', uid)
  }
  switch (id) {
    case 'HI01':
      poison(e, 3)
      bank['double' + key] = 1
      break
    case 'HI02':
      poison(e, 3)
      if (other) poison(other, 2)
      break
    case 'HI03':
      poison(e, 5)
      break
    case 'HI04':
      write(e, log.slice(0, -1))
      replay(e, newest)
      erased(newest)
      break
    case 'HI05':
      if (other) poison(other, Math.min(e.poison!, 5))
      else poison(e, 2)
      break
    case 'HI06':
      for (const v of others(s)) if (v.poison) bank['extra' + v.instanceId] = 1
      break
    case 'HI07':
      poison(e, 2)
      bank['record' + key] = (bank['record' + key] ?? 0) + (a.s.lesson09!.turn['up/HI07'] ? 3 : 2)
      break
    case 'HI08':
      bank['preserve' + key] = (bank['preserve' + key] ?? 0) + 2
      break
    case 'HI09':
      write(e, [newest, newest])
      break
    case 'HI10':
    case 'HI11':
      write(e, log.slice(1))
      poison(id === 'HI10' ? e : other, Math.floor(log[0] / 2))
      erased()
      break
    case 'HI12':
      bank['capsule' + key] = (bank['capsule' + key] ?? 0) + Math.min(12, e.poison!)
      break
    case 'HI13': {
      const most = others(s).reduce((x, y) => ((x.poison ?? 0) >= (y.poison ?? 0) ? x : y))
      for (const v of others(s, most)) poison(v, Math.min(10, most.poison!))
      break
    }
    case 'HI14':
      write(e, [])
      replay(e, log[0], 2)
      replay(e, log[1], 3)
      erased(Math.max(log[0], log[1]))
      break
    case 'HI15':
      for (const v of others(s)) poison(v, a.s.lesson09!.turn['up/HI15'] ? 2 : 1)
      break
    case 'HI16':
      poison(e, bank.natural === s.turn - 1 ? 6 : 1)
      break
    case 'HI17':
      poison(e, Math.min(8, newest - (e.poison ?? 0)))
      break
    case 'HI18':
      write(e, log.slice(0, -1))
      replay(e, newest)
      replay(other, newest)
      erased(newest)
      break
    case 'HI19':
      changePoison(a, e, -3)
      if (s.hand.length < 9 && (s.draw.length || s.discard.length) && a.relic('R39')) a.draw(2)
      if (a.relic('SP_HI')) changePoison(a, e, 1)
      replay(e, newest, 2)
      break
    case 'HI20':
      bank.HI20 = s.turn + 2
      break
  }
}

// All replays bypass this function. Recording, decay and the exam therefore
// see exactly one natural tick per enemy, including when HI20 is active.
export function poison09(a: Actions09) {
  if (a.s.ruleset === 'run-0.9.3' || a.s.ruleset === 'run-0.9.4') return endHistory093(a)
  const { s } = a,
    bank = s.lesson09!.bank
  for (const e of s.enemies) {
    const n = e.poison ?? 0,
      key = e.instanceId
    if (!e.hp || !n) continue
    const echo = bank['echo091/' + key]
    delete bank['echo091/' + key]
    const before = e.hp
    a.auto(e, n, 'poison')
    const loss = before - e.hp
    if (loss > 0) {
      bank.natural = s.turn
      const entry = loss + (bank['record' + key] ?? 0)
      write(e, bank['double' + key] ? [entry, entry] : [...records(e), entry])
      delete bank['double' + key]
      delete bank['record' + key]
    }
    if (bank['preserve' + key]) bank['preserve' + key]--
    else changePoison(a, e, -1)
    if (echo && e.hp && loss > 0) a.auto(e, Math.min(5, loss), 'poison')
    const repeats = (bank['extra' + key] ?? 0) + (bank.HI20 >= s.turn ? 2 : 0)
    delete bank['extra' + key]
    for (let i = 0; i < repeats && e.hp && loss; i++) a.auto(e, loss, 'poison')
    if (s.phase === 'WON' || s.phase === 'LOST') return
  }
}

function pledge(a: Actions09, id: string) {
  const { s } = a,
    d = s.dawn!
  d.promise = { id, index: s.played.length, bonus: d.paidHealth ?? 0 }
  a.marker('PROMISE', 1)
  if (id === 'ET09') a.choose('ET09', voteOptions(s, a.uid))
}

export function close09(a: Actions09) {
  const { s } = a,
    l = s.lesson09!,
    d = s.dawn!,
    promise = d.promise
  if (!promise || promise.kept || promise.broken) return
  const { id, index } = promise
  const after = s.played.slice(index),
    subjects = after.map((u) => realSubject(s, u)).filter(Boolean)
  const kept = (() => {
    switch (id) {
      case 'ET01':
        return after.length === 1
      case 'ET02':
        if (l.v094)
          return (
            index === 1 &&
            after.length > 0 &&
            after.every((u) => basic09(s.cards[u]?.id)) &&
            after.some((u) => physical09(s, u))
          )
        return index === 1 && !subjects.length && after.some((u) => basic09(s.cards[u]?.id))
      case 'ET03':
        return !attackPlayed(s, index)
      case 'ET07':
        return (d.paidHealth ?? 0) === promise.bonus && s.student.energy >= 1
      case 'ET08':
        return s.student.energy >= 2
      case 'ET09':
        return subjects.filter((x) => x === l.vote).length >= 2
      case 'ET11':
        if (l.v094) return !l.turn.highAfterPromise094
        return l.expression.slice(index + (l.turn.carriedTerm091 ?? 0)).every((cost) => cost < 2)
      case 'ET15':
        return after.length === 0
      case 'ET19':
        return after.length === 2 && new Set(subjects).size === 2
      case 'ET20':
        return !attackPlayed(s, 0)
      default:
        return false
    }
  })()
  promise.kept = kept
  promise.broken = !kept
  delete l.vote
  a.marker('PROMISE', kept ? 2 : 0)
  if (!kept) {
    l.bank.broken = s.turn
    if (id === 'ET07') a.nextDraw(-1)
    return
  }
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && s.enemies.some((e) => e.hp && e.poison))
    l.turn.historyAtPromise093 = 1
  l.bank.kept = s.turn
  fact09(s, 'promiseTurns')
  a.trust(
    id === 'ET15' && l.turn['up/ET15'] ? 2 : ['ET02', 'ET08', 'ET09', 'ET19', 'ET20'].includes(id) ? 2 : 1,
  )
  if (l.v094) {
    const u = l.turn['up/' + id] || 0
    l.bank.ethics094 = 1
    if (id === 'ET01') {
      a.block(4, false)
      a.nextDraw(2 + u)
    }
    if (id === 'ET02') a.block(4 + 5 * u, false)
    if (id === 'ET03') {
      a.block(4, false)
      l.turn.ET03 = 12 + 4 * u
    }
    if (id === 'ET07') a.block(7 + 4 * u, false)
    if (id === 'ET08') {
      a.block(12, false)
      a.nextDraw(1 + u)
    }
    if (id === 'ET09') a.nextDraw(2 + u)
    if (id === 'ET11') a.delay(12 + 5 * u)
    if (id === 'ET15') a.block(11, false)
    if (id === 'ET19') a.delay(15 + 6 * u)
    if (id === 'ET20') l.bank.oath = 4 + u
    return
  }
  if (id === 'ET01') a.nextDraw(l.turn['up/ET01'] ? 3 : 2)
  if (id === 'ET03') l.turn.ET03 = 8
  if (id === 'ET08') a.nextDraw(l.turn['up/ET08'] ? 2 : 1)
  if (id === 'ET11') a.nextEnergy(2)
  if (id === 'ET19') a.delay(8)
  if (id === 'ET20') l.bank.oath = 4
}

export function begin09(a: Actions09) {
  const { s } = a,
    l = s.lesson09!
  delete s.dawn!.promise
  if (l.v094 && l.bank.ethics094) {
    l.turn.ethics094 = 1
    delete l.bank.ethics094
  }
  if (l.bank.oath) {
    l.turn.oath = l.bank.oath
    delete l.bank.oath
  }
  for (const e of others(s)) {
    const key = 'capsule' + e.instanceId
    if (!l.bank[key]) continue
    changePoison(a, e, l.bank[key])
    delete l.bank[key]
  }
}

export function respondCard09(a: Actions09, id: string, e?: Enemy) {
  const { s } = a,
    l = s.lesson09!,
    t = l.turn,
    p = s.student,
    block = p.block,
    wall = l.v094,
    revised = s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4',
    up = s.cards[a.uid]?.upgrade || 0
  if (id.startsWith('HI'))
    return s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
      ? historyCard093(a, id, e)
      : historyCard(a, id, e)
  if (promises.has(id)) return pledge(a, id)
  if (trustCost[id]) {
    a.trust(-trustCost[id])
    fact09(s, 'spentAfterKept')
  }
  const add = (key: string, n = 1) => {
    t[key] = (t[key] ?? 0) + n
  }
  switch (id) {
    case 'EN02':
      a.block(wall ? Math.min(22 + 8 * up, p.amplifiable) : p.amplifiable, false)
      a.change('amplifiable', 0)
      break
    case 'EN03':
    case 'EN06':
    case 'EN18': {
      const paid =
        id === 'EN03'
          ? block
          : id === 'EN06'
            ? Math.min(wall ? 14 + 6 * up : t['up/EN06'] ? 15 : 12, block)
            : Math.floor(block / 2)
      a.spendBlock(paid)
      a.hit(
        Math.floor(
          paid * (wall ? (id === 'EN06' ? 1.5 : id === 'EN03' ? 2 + up : 3 + up) : id === 'EN06' ? 1 : 2),
        ),
        e,
      )
      if (
        paid > 0 &&
        (s.ruleset === 'run-0.9.1' ||
          s.ruleset === 'run-0.9.2' ||
          s.ruleset === 'run-0.9.3' ||
          s.ruleset === 'run-0.9.4')
      ) {
        const refund = ordinaryProc091(a, 'R07') ? 5 : 0
        if (refund) a.block(refund, false)
        if (paid >= 8 && ordinaryProc091(a, 'SP_EN')) a.delay(Math.min(8, paid - refund))
      }
      break
    }
    case 'EN05':
      add('EN05' + e!.instanceId, revised ? 8 + 3 * up : 7)
      break
    case 'EN07':
      a.block(revised ? Math.min(12 + 4 * up, firstAttack(s)) : Math.min(9, firstAttack(s) - block))
      break
    case 'EN09':
      a.block(wall ? 11 + 4 * up : 7)
      break
    case 'EN12':
      a.block((wall ? 6 + 3 * up : revised ? 4 + 2 * up : 0) + Math.min(8, Math.floor(l.lastBlock / 2)))
      break
    case 'EN11':
      if (revised) {
        l.bank.waiting093 = (wall ? 14 : 10) + 4 * up
        l.waitingUid093 = a.uid
      } else add(id)
      break
    case 'EN14': {
      const carry = Math.min(t['up/EN14'] ? (wall ? 8 : 7) : 5, transferable(s))
      a.spendBlock(carry)
      a.delay(carry)
      break
    }
    case 'EN17':
      a.delay(wall ? 16 + 5 * up : 10)
      break
    case 'ET04':
      if (wall && up) a.block(5)
      a.choose(
        id,
        s.hand.filter((u) => basic09(s.cards[u].id) && physical09(s, u)),
        2,
        2,
      )
      break
    case 'ET05':
      a.block(Math.min(t['up/ET05'] ? 15 : 12, firstAttack(s, e)))
      break
    case 'ET06':
      if (wall) a.block(6 + 4 * up)
      l.bank.oath = Math.max(2, l.bank.oath ?? 0)
      break
    case 'ET10':
      if (wall && up) a.block(6)
      t['half' + e!.instanceId] = 1
      break
    case 'ET12':
      if (p.energy >= 3) {
        a.trust(2)
        a.block(t['up/ET12'] ? 13 : 10)
      }
      t.ET12 = 1
      break
    case 'ET13':
      for (const v of others(s)) if (v.hp) a.hit(wall ? block + 8 * up : Math.floor(block / 2), v)
      break
    case 'ET14':
      a.draw(wall ? 2 + up : 2)
      t.ET14 = wall ? 2 : 3
      break
    case 'ET16':
      if (l.bank.broken === s.turn - 1) {
        a.trust(1)
        if (wall) a.block(10 + 5 * up)
      } else a.draw(wall ? 2 : 1)
      break
    case 'ET17':
      add('peace' + e!.instanceId, wall ? 16 + 6 * up : 10)
      add('ET17', wall ? 6 : 10)
      break
    case 'ET18':
      a.trust(2)
      a.draw(t['up/ET18'] ? 3 : 2)
      break
    default:
      if (wall && ['EN01', 'EN04', 'EN08', 'EN10', 'EN13', 'EN15', 'EN16', 'EN19', 'EN20'].includes(id)) {
        const power: Record<string, number> = {
          EN01: 6 + 3 * up,
          EN04: 8 + 4 * up,
          EN08: 3 + up,
          EN10: 18 + 6 * up,
          EN13: 6 + 2 * up,
          EN15: 7 + 2 * up,
          EN16: 10 + 4 * up,
          EN19: 12 + 5 * up,
          EN20: 30 + 10 * up,
        }
        if (['EN08', 'EN19', 'EN20'].includes(id)) t[id] = Math.max(t[id] || 0, power[id])
        else if (id === 'EN10' || id === 'EN16') {
          add(id)
          add(id + 'plus', up)
        } else add(id, power[id])
      } else add(id)
  }
}

export function beforeHit09(a: Actions09, e: Enemy, index: number, total: number, raw: number) {
  const { s } = a,
    t = s.lesson09!.turn
  if (raw <= 0) return 0
  const nth = (t.incoming = (t.incoming ?? 0) + 1)
  const first = nth === 1,
    last = nth === total,
    one = first && last
  const guard = 'EN05' + e.instanceId
  if (t[guard]) {
    a.block(t[guard], false)
    delete t[guard]
  }
  const wall = s.lesson09!.v094
  if (t.EN15 && (first || last)) a.block((wall ? 1 : 4) * t.EN15, false)
  if (t.EN04 && first && !one) a.block((wall ? 1 : 4) * t.EN04, false)
  const evade = (t.EN04 && one) || (t.EN08 && nth >= 2 && nth <= (wall ? t.EN08 : 3))
  if (!s.student.dodge && evade) a.change('dodge', 1)
  else if (!s.student.dodge && t.EN20 && nth <= 2) {
    a.change('dodge', 1)
    t.muted = 1
  }
  if (s.student.dodge) return 0
  const reduction = raw - responsePower09(s, e, index, raw)
  return Math.min(raw, reduction + (first ? (t.ET03 ?? 0) : 0))
}

export function afterHit09(
  a: Actions09,
  e: Enemy,
  _index: number,
  raw: number,
  blocked: number,
  dodged: boolean,
  damage: number,
) {
  const { s } = a,
    t = s.lesson09!.turn
  const wall = s.lesson09!.v094
  if (!e.hp || !s.student.hp || raw <= 0) return
  const counter = (id: string, n: number) => {
    if (!n || !e.hp) return
    const uid = (id === 'EN11' && s.lesson09?.waitingUid093) || s.played.find((u) => s.cards[u]?.id === id)
    a.auto(e, n, 'counter', uid)
    fact09(s, 'counter')
    if (t.EN19) {
      const cap = wall ? t.EN19 : 12
      delete t.EN19
      for (let i = 0; i < 2 && e.hp; i++) a.auto(e, Math.min(cap, n), 'counter', uid)
    }
  }
  if (dodged) {
    if (t.muted) counter('EN20', Math.min(wall ? t.EN20 : 30, raw * 2))
    delete t.muted
    const l = s.lesson09!
    if (l.bank.waiting093) {
      counter('EN11', l.bank.waiting093)
      delete l.bank.waiting093
      delete l.waitingUid093
    }
    if (t.EN11) counter('EN11', 10 * t.EN11)
    delete t.EN11
    return
  }
  if (blocked <= 0 || damage > 0) return
  const full = (t.full = (t.full ?? 0) + 1)
  if (t.EN01 && t.incoming === 1) counter('EN01', (wall ? 1 : 6) * t.EN01)
  if (t.EN10 && full === 1) {
    if (wall) {
      for (let i = 0; i < t.EN10 && e.hp; i++)
        counter('EN10', Math.min(i < (t.EN10plus || 0) ? 24 : 18, raw + 4))
    } else counter('EN10', Math.min(18, raw) * t.EN10)
  }
  if (t.EN13 && full <= 3) counter('EN13', (wall ? 1 : 3) * t.EN13)
  if (t.EN16 && full <= 2) {
    if (wall) {
      for (let i = 0; i < t.EN16 && e.hp; i++) counter('EN16', Math.min(i < (t.EN16plus || 0) ? 14 : 10, raw))
    } else counter('EN16', Math.min(10, raw) * t.EN16)
  }
}
