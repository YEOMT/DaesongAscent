import { basic09, row09 } from '../content/cards09'
import { draw, move, rollIndex09 } from './setup'
import { attachDiscount094, canDiscount094 } from './economy094'
import { face09, picks09, physical09, price09, type Action09, type Selection09 } from './lesson09'
import type { CombatEvent, CombatState, PlayCommand, Subject07 } from './types'

type Side = 'attack' | 'block'
type Vote = { attack: number; block: number; winner: Side; loser: Side }
type Route = {
  a: string
  b: string
  world: boolean
  off: number
  first?: string
  done?: boolean
  bonus?: number
}
export interface Society092 {
  routes: Route[]
  vote?: Vote
  world?: boolean
  invisible?: boolean
  worldDiscount094?: number
  returnDiscount094?: number
  mandate?: boolean
  waiting?: string
  echoSide?: Side
  answers?: string[]
}
export interface Plan092 {
  play?: PlayCommand
  step: string
  choices: string[]
  tally?: { attack: number; block: number }
}
export const physicalSelection093 = (id: string) => ['PE13', 'PE15', 'PE17', 'KO06'].includes(id)
export const societyCard092 = (id: string) => /^SO\d\d$/.test(id)
const side = (s: CombatState, u: string): Side => (s.cards[u].id === 'BA02' ? 'block' : 'attack')
const real = (s: CombatState, u: string) =>
  physical09(s, u) && !!s.runConfig!.deck.find((c) => c.uid === u && !c.temporary)
const basic = (s: CombatState, u: string) => basic09(s.cards[u].id) && real(s, u)
const payable = (s: CombatState, u: string) => {
  if (s.ruleset === 'run-0.9.4') return canDiscount094(s, u)
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && s.cards[u].id === 'PE08') return false
  const price = price09(s, u)
  return price.blood ? (price.due ?? 0) > 0 : price.paid > 0
}
const off = (s: CombatState, u: string, n: number, source = 'SO') => {
  if (s.ruleset === 'run-0.9.4') return attachDiscount094(s, u, n, source)
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && s.cards[u].id === 'PE08') return
  const t = s.lesson09!.turn
  t['off092/' + u] = (t['off092/' + u] ?? 0) + n
}
function boost(s: CombatState, uid: string, amount: number) {
  const key = 'marketBonus094/' + uid
  const t = s.lesson09!.turn
  t[key] = (t[key] ?? 0) + amount
}
const available = (s: CombatState, u: string) =>
  !!row09[s.cards[u].id] &&
  real(s, u) &&
  s.cards[u].id.slice(0, 2) !== 'SO' &&
  (!s.runConfig?.enrolled || s.runConfig.enrolled.includes(s.cards[u].id.slice(0, 2) as Subject07))
const arm = (s: CombatState) => s.runConfig?.relics?.includes('R77') && !s.gifts091!.counts.R77
const sides: Side[] = ['attack', 'block']
function ballot(s: CombatState, list: string[], choices: string[]) {
  const attack = list.filter((u) => side(s, u) === 'attack').length
  const tally = { attack, block: list.length - attack }
  const extra = arm(s)
  if (extra && !choices.length)
    return { step: 'arm', candidates: [...sides.filter((k) => tally[k]), 'pass'], tally }
  const add = choices[0]
  if (extra && (add === 'attack' || add === 'block')) tally[add]++
  const tie = tally.attack === tally.block
  const decision = choices[Number(extra)]
  if (tie && !decision) return { step: 'tie', candidates: sides, tally }
  const winner: Side = tie ? (decision as Side) : tally.attack > tally.block ? 'attack' : 'block'
  const vote: Vote = { ...tally, winner, loser: winner === 'attack' ? 'block' : 'attack' }
  return { vote, used: Number(extra) + Number(tie) }
}
function regroup(s: CombatState, hand: string[], left: boolean) {
  const ba = hand.filter((u) => basic(s, u))
  const rest = hand.filter((u) => !basic(s, u))
  const order = left ? [...ba, ...rest] : [...rest, ...ba]
  const subjects = order.filter(
    (u) =>
      row09[s.cards[u].id] &&
      real(s, u) &&
      (s.ruleset !== 'run-0.9.4' || canDiscount094(s, u, Math.min(ba.length, 2))),
  )
  const distance = (u: string) => Math.abs(2 * order.indexOf(u) - order.length + 1)
  const center = Math.min(...subjects.map(distance))
  return {
    order,
    opts: subjects.filter((u) => distance(u) === center && (s.ruleset === 'run-0.9.4' || payable(s, u))),
  }
}

// Every unconfirmed command holds only the original play and previous choices.
// The card, hand, turn counters, payment and random stream are still untouched.
export function selection092(
  s: CombatState,
  play?: PlayCommand,
  choices: string[] = [],
): Selection09 | undefined {
  const l = s.lesson09!,
    society = l.society092!
  const uid = play?.uid,
    id = uid ? s.cards[uid].id : 'TRADE092'
  const hand = s.hand.filter((u) => u !== uid),
    realHand = hand.filter((u) => real(s, u))
  const ba = realHand.filter((u) => basic09(s.cards[u].id))
  const base = (from: string[]) => from.filter((u) => basic(s, u))
  const other = (u: string) => available(s, u)
  const [a, b] = choices
  const wall = s.ruleset === 'run-0.9.4'
  const ask = (step: string, candidates: string[], max = 1, tally?: Plan092['tally']): Selection09 => ({
    kind: basic09(id) ? 'VOTE092' : id,
    candidates,
    min: 1,
    max: Math.min(candidates.length, max),
    plan092: {
      ...(play ? { play: { ...play } } : {}),
      step,
      choices: [...choices],
      ...(tally ? { tally } : {}),
    },
  })
  const reject = () => ask('none', [])
  if ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && uid && physicalSelection093(id)) {
    const candidates = picks09(s, id, uid) ?? []
    if (!a) return ask(id, candidates)
    return candidates.includes(a) ? undefined : reject()
  }
  switch (id) {
    case 'TRADE092': {
      const charge = s.dawn!.trade
      const kinds = [...new Set(ba.map((u) => s.cards[u].id))]
      const targets = ba.filter((u) => payable(s, u))
      if (!charge || !targets.length) return reject()
      if (!a) return ask('chip', charge === 3 && kinds.length >= 2 ? ['market', ...targets] : targets)
      if (a === 'market') {
        if (wall) {
          if (choices.length === 3) return
          const eligible = ba.filter((u) => {
            const other = b ? [b] : ba
            return other.some(
              (x) => s.cards[x].id !== s.cards[u].id && (targets.includes(u) || targets.includes(x)),
            )
          })
          return ask('market', eligible)
        }
        const need = kinds[choices.length - 1]
        if (!need) return
        const paid = choices.slice(1).some((u) => targets.includes(u))
        const options = ba.filter(
          (u) =>
            s.cards[u].id === need &&
            (paid ||
              targets.includes(u) ||
              targets.some((v) => kinds.slice(choices.length).includes(s.cards[v].id))),
        )
        return ask('market', options)
      }
      return
    }
    case 'SO01':
      if (l.turn['market/' + uid]) return reject()
      return !a ? ask('sell', ba) : undefined
    case 'SO02':
      return ba.length >= 2 ? undefined : reject()
    case 'SO03':
    case 'SO17':
    case 'BA01':
    case 'BA02':
    case 'BA03': {
      const referendum = basic09(id)
      if (referendum && (!society.mandate || l.turn.basic092 || !basic(s, uid!))) return
      const voters = referendum ? base(s.hand) : ba
      if (!voters.length) return reject()
      const result = ballot(s, voters, choices)
      if (!result.vote) return ask(result.step, result.candidates, 1, result.tally)
      const { vote, used } = result
      if (id === 'SO17' && choices.length === used) {
        const picks = voters.filter((u) => side(s, u) === vote.winner)
        return ask('majority', picks, wall ? 2 : vote[vote.winner], {
          attack: vote.attack,
          block: vote.block,
        })
      }
      return
    }
    case 'SO04': {
      if (!s.dawn!.trade) return reject()
      if (a) return
      const actions: string[] = []
      if (!s.gifts091?.used.B16 && (s.draw.length || s.discard.length)) actions.push('draw')
      if (ba.length) actions.push('echo')
      return ask('barter', actions)
    }
    case 'SO05':
      return !a ? ask('find', base(s.draw)) : !b ? ask('end', ['left', 'right']) : undefined
    case 'SO06': {
      if (!a) return ask('replace', ba)
      const opposite = base(s.draw).filter((u) => side(s, u) !== side(s, a))
      if (!b && opposite.length) return ask('opposite', opposite)
      return
    }
    case 'SO07': {
      const pool = s.draw.filter(other),
        opts = pool.length ? pool : base(s.draw)
      if (!opts.length) return reject()
      if (!a) return ask('drop', realHand)
      if (!b) {
        const space =
          9 -
          hand.length +
          1 -
          Number(basic(s, a) && !!s.runConfig?.relics?.includes('R26') && !s.gifts091?.counts.R26)
        return ask('take', opts, Math.min(space, pool.length ? 1 : 2))
      }
      return
    }
    case 'SO08':
      return l.turn.scale092 ? reject() : undefined
    case 'SO09':
      return ba.length >= 2 && hand.indexOf(ba.at(-1)!) - hand.indexOf(ba[0]) >= 2 ? undefined : reject()
    case 'SO10': {
      if (!wall && s.dawn!.trade === 3) return reject()
      const top = Math.max(...realHand.map((u) => face09(s, u).cost))
      return !a
        ? ask(
            'auction',
            realHand.filter((u) => face09(s, u).cost === top),
          )
        : undefined
    }
    case 'SO11':
      return !a ? ask('recover', base(s.discard)) : undefined
    case 'SO13': {
      if (!ba.length) return reject()
      if (!a)
        return ask(
          'align',
          ['left', 'right'].filter((dir) => wall || regroup(s, hand, dir === 'left').opts.length),
        )
      const { opts } = regroup(s, hand, a === 'left')
      if (!b && opts.length > 1) return ask('center', opts)
      return
    }
    case 'SO14':
      return society.world ? reject() : undefined
    case 'SO15': {
      const targets = realHand.filter((u) => (basic(s, u) || other(u)) && payable(s, u))
      if (!a)
        return ask(
          'drop',
          ba.filter((u) => targets.some((v) => v !== u)),
        )
      if (!b)
        return ask(
          'discount',
          targets.filter((u) => u !== a),
        )
      return
    }
    case 'SO16':
      return base(s.draw).length ? undefined : reject()
    case 'SO18':
      return !a
        ? ask(
            'minority',
            ba.filter(
              (u) =>
                side(s, u) === society.vote?.loser && (!wall || (!l.turn.ET14 && !l.turn['free092/' + u])),
            ),
            s.cards[uid!].upgrade ? 3 : 2,
          )
        : undefined
    case 'SO19':
      return society.invisible ? reject() : undefined
    case 'SO20':
      if (society.mandate) return reject()
      if (wall && uid && s.cards[uid].upgrade && !a && base(s.draw).length) return ask('find', base(s.draw))
      return
  }
}

export function validSelection092(s: CombatState, uids: string[]) {
  const plan = s.lesson09?.pending?.plan092
  if (!plan || (s.ruleset !== 'run-0.9.2' && s.ruleset !== 'run-0.9.3' && s.ruleset !== 'run-0.9.4'))
    return false
  if (!uids.length) return true
  if (plan.play && !s.hand.includes(plan.play.uid)) return false
  const next = selection092(s, plan.play, plan.choices)
  return (
    !!next &&
    next.plan092!.step === plan.step &&
    uids.length >= next.min &&
    uids.length <= next.max &&
    new Set(uids).size === uids.length &&
    Array.from(uids).every((u) => next.candidates.includes(u))
  )
}

export function spendTrade092(s: CombatState, answers: string[], credit: (n: number) => void) {
  if (answers[0] === 'market') {
    credit(-3)
    for (const uid of answers.slice(1)) {
      if (s.ruleset === 'run-0.9.4') {
        off(s, uid, 1, 'SO.market')
        boost(s, uid, 5)
      } else s.lesson09!.turn['free092/' + uid] = 1
    }
  } else {
    credit(-1)
    off(s, answers[0], 1)
  }
}

export function routeReady092(s: CombatState) {
  const v = s.lesson09?.society092
  if (!v?.world || s.lesson09!.turn.world092 || s.phase !== 'PLAYER') return
  const list = s.hand.filter((u) => real(s, u))
  if (list.length < 2) return
  v.routes.push({ a: list[0], b: list.at(-1)!, world: true, off: v.worldDiscount094 ?? 2 })
  s.lesson09!.turn.world092 = 1
}

export function startSocietyTurn092(s: CombatState, events: CombatEvent[]) {
  const { society092: v, turn: t, bank: k } = s.lesson09!
  if (!v) return
  v.routes = []
  delete v.echoSide
  if (s.ruleset === 'run-0.9.4') delete v.vote
  if (k.tax092) {
    t.tax092 = k.tax092
    t.exempt092 = k.exempt092 ?? 0
    delete k.tax092
    delete k.exempt092
  }
  if (v.waiting) {
    const uid = v.waiting,
      index = s.exhaust.indexOf(uid)
    delete v.waiting
    if (index >= 0) {
      if (s.hand.length < 9) {
        move(s, events, 'exhaust', 'hand', index)
        if (s.ruleset === 'run-0.9.4') off(s, uid, v.returnDiscount094 ?? 2, 'SO19')
        else t['free092/' + uid] = 1
      } else move(s, events, 'exhaust', 'discard', index)
    }
  }
}

export function reserveDiscard092(s: CombatState, events: CombatEvent[], uids: string[]) {
  const l = s.lesson09!,
    v = l.society092
  if (!v?.invisible || v.waiting) return
  const uid = uids.find((u) => real(s, u) && s.discard.includes(u))
  if (!uid) return
  move(s, events, 'discard', 'exhaust', s.discard.indexOf(uid))
  v.waiting = uid
}

/** Count the physical card before it leaves the hand. All references are
 * instance IDs, including the two endpoints of an already completed route. */
export function beginSocietyPlay092(
  s: CombatState,
  uid: string,
  answers: string[],
  relic: (id: string) => boolean,
  marker: (key: string, n: number) => void,
) {
  const id = s.cards[uid].id
  const l = s.lesson09!,
    v = l.society092!,
    t = l.turn
  const proof: string[] = []
  const wall = s.ruleset === 'run-0.9.4'
  const ba = basic(s, uid)
  const dividers = s.hand.filter((u) => basic(s, u))
  if (
    societyCard092(id) ||
    ((s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && physicalSelection093(id))
  )
    v.answers = answers
  if (!real(s, uid)) return proof
  if ((id === 'SO03' || id === 'SO17' || (v.mandate && ba && !t.basic092)) && dividers.length) {
    const outcome = ballot(s, dividers, answers)
    if (!outcome.vote) throw Error('미확정 사회 투표')
    v.vote = outcome.vote
    if (arm(s)) relic('R77')
    marker('VOTE_ATTACK', v.vote.attack)
    marker('VOTE_BLOCK', v.vote.block)
    marker('VOTE_WIN', v.vote.winner === 'attack' ? 1 : 2)
    if (ba) v.echoSide = v.vote.winner
    else if (id === 'SO03') {
      const key = 'president/' + v.vote.winner
      t[key] = wall
        ? Math.max(t[key] ?? 0, s.cards[uid].upgrade ? 12 : 8)
        : (t[key] ?? 0) + (s.cards[uid].upgrade ? 8 : 5)
    } else
      for (const u of answers.slice(outcome.used)) {
        off(s, u, 1, 'SO17')
        if (wall) boost(s, u, s.cards[uid].upgrade ? 6 : 4)
      }
  }
  if (ba) {
    const camp = side(s, uid)
    t.basic092 = 1
    if (t['found092/' + uid]) proof.push('search')
    const price = price09(s, uid)
    if (price.social092) proof.push('discount')
    const boost = 'president/' + camp
    if (t[boost] || t.continent092 || t['marketBonus094/' + uid]) {
      t.socialBonus = (t[boost] || 0) + (t.continent092 || 0) + (t['marketBonus094/' + uid] || 0)
      delete t[boost]
      delete t.continent092
      proof.push('boost')
    }
    if (v.echoSide === camp) {
      t.socialEcho = (t.socialEcho ?? 0) + 1
      delete v.echoSide
    }
    if (t.barter092) {
      t.socialEcho = (t.socialEcho ?? 0) + t.barter092
      delete t.barter092
    }
    if (t['repeat094/' + uid]) t.socialEcho = (t.socialEcho ?? 0) + 1
    if (t.socialEcho) proof.push('echo')
  }
  if (t.scale092 && id !== 'SO08') {
    if (!wall) t['scale/' + id] = 1
    else if (!t['scaled094/' + id]) {
      if (t['scale/' + id]) {
        delete t['scale/' + id]
        t['scaled094/' + id] = 1
        t.scaleDraw094 = 1
        if (!--t.scale092) for (const key of Object.keys(t)) if (key.startsWith('scale/')) delete t[key]
      } else t['scale/' + id] = 1
    }
  }
  for (const route of v.routes) {
    if (route.done || !(route.a === uid || route.b === uid)) continue
    if (!route.first) {
      route.first = uid
      const target = uid === route.a ? route.b : route.a
      off(s, target, route.off, route.world ? 'SO14' : 'SO02')
      if (route.bonus) boost(s, target, route.bonus)
      // SO02 merely arms the far endpoint. Until it is played, the promised
      // discount/bonus cannot be counted as an exam contribution.
      if (ba && (!wall || (route.world && !s.gifts091!.used.B16 && (s.draw.length || s.discard.length))))
        proof.push('route')
      if (route.world) t.worldDraw = 1
    } else if (route.first !== uid) {
      route.done = true
      t.passport = 1
    }
  }
  return proof
}
export function afterSocietyPlay092(a: Action09) {
  const { s } = a,
    t = s.lesson09!.turn
  if (s.phase === 'WON' || s.phase === 'LOST') return
  const extra = () => (s.ruleset === 'run-0.9.4' ? draw(s, a.events, 1) : a.draw(1))
  if (t.scaleDraw094) {
    delete t.scaleDraw094
    extra()
  }
  if (t.worldDraw) {
    delete t.worldDraw
    extra()
  }
  if (t.passport) {
    delete t.passport
    if (s.hand.length < 9 && !s.gifts091!.used.B16 && (s.draw.length || s.discard.length) && a.relic('R47'))
      extra()
  }
}

export function playSociety092(a: Action09, discard: (uid: string) => void) {
  const { s, uid } = a
  const { turn: t, bank: k, society092 } = s.lesson09!,
    v = society092!
  const picks = v.answers ?? []
  delete v.answers
  const [u, b] = picks
  const id = s.cards[uid].id,
    up = s.cards[uid].upgrade ?? 0
  const list = s.hand.filter((x) => basic(s, x))
  const wall = s.ruleset === 'run-0.9.4'
  const take = (x: string, pile: 'draw' | 'discard' = 'draw') => {
    const index = s[pile].indexOf(x)
    if (index < 0 || s.hand.length >= 9) return false
    move(s, a.events, pile, 'hand', index)
    if (basic(s, x)) t['found092/' + x] = 1
    return true
  }
  switch (id) {
    case 'SO01':
      t['market/' + uid] = 1
      discard(u)
      a.credit(1)
      a.draw(1 + up)
      break
    case 'SO02':
      v.routes.push({
        a: list[0],
        b: list.at(-1)!,
        world: false,
        off: wall ? 1 : 1 + up,
        ...(wall ? { bonus: 4 + 3 * up } : {}),
      })
      break
    case 'SO03':
    case 'SO17':
      break // Fixed by the pre-payment ballot, while all electors are still in hand.
    case 'SO04':
      a.credit(-1)
      if (u === 'draw') a.draw((wall ? 3 : 2) + up)
      else t.barter092 = (t.barter092 ?? 0) + 1 + (wall ? up : 0)
      break
    case 'SO05':
      if (take(u)) {
        if (b === 'left') s.hand.unshift(s.hand.pop()!)
        off(s, u, 1, 'SO05')
        if (wall) boost(s, u, 5 + 3 * up)
      }
      break
    case 'SO06': {
      discard(u)
      if (b) take(b)
      const got = b ?? a.draw(1)[0]
      if (got && up) off(s, got, 1, 'SO06')
      break
    }
    case 'SO07':
      discard(u)
      for (const x of picks.slice(1)) take(x)
      if (wall && up) a.draw(1)
      break
    case 'SO08':
      t.scale092 = wall ? 2 + up : 1
      break
    case 'SO09':
      t.continent092 =
        (t.continent092 ?? 0) +
        (wall ? 5 + up : 3) * Math.min(4, s.hand.indexOf(list.at(-1)!) - s.hand.indexOf(list[0]) - 1)
      break
    case 'SO10':
      discard(u)
      a.credit(2 + up)
      if (wall) a.draw(1)
      break
    case 'SO11':
      if (take(u, 'discard')) {
        if (wall) {
          off(s, u, 1, 'SO11')
          t['repeat094/' + u] = 1
          if (up && !s.cards[u].upgrade)
            s.cards = { ...s.cards, [u]: { ...s.cards[u], upgrade: 1, temporaryUpgrade: true } }
        } else t['free092/' + u] = 1
      }
      break
    case 'SO12':
      a.change('energy', Math.min(7, s.student.energy + 3))
      k.tax092 = wall ? 1 : (k.tax092 ?? 0) + 1
      k.exempt092 = wall ? Math.min(k.exempt092 ?? 1, up) : (k.exempt092 ?? 0) + up
      break
    case 'SO13': {
      const { order, opts } = regroup(s, s.hand, u === 'left')
      s.hand = order
      const picked = b ?? opts[0]
      if (picked) off(s, picked, wall ? Math.min(2, list.length) : list.length, 'SO13')
      if (wall) a.draw(1 + up)
      break
    }
    case 'SO14':
      v.world = true
      if (wall) v.worldDiscount094 = 1 + up
      break
    case 'SO15':
      discard(u)
      off(s, b, wall ? 1 : 2, 'SO15')
      if (wall && up) a.draw(1)
      break
    case 'SO16': {
      const pool = s.draw.filter((x) => basic(s, x))
      for (let n = 0; n < 2 && pool.length && s.hand.length < 9; n++) {
        const i = rollIndex09(s, pool.length)
        const picked = pool.splice(i, 1)[0]
        if (take(picked) && wall) boost(s, picked, 3 + 2 * up)
      }
      break
    }
    case 'SO18':
      for (const x of picks) t['free092/' + x] = 1
      break
    case 'SO19':
      v.invisible = true
      if (wall) v.returnDiscount094 = 2 + up
      break
    case 'SO20':
      v.mandate = true
      if (wall && up && u) take(u)
      break
    default:
      throw Error('미등록 사회 카드')
  }
}
