import data from '../data07/encounters07.json'
import type { CombatState, Enemy, Move } from './types'

export function scripted07(s: CombatState) {
  return ['DAWN_PAPER', 'DAWN_HALL', 'DAWN_PHOTO', 'HEAD_98', 'ADMIN_99', 'BELL_100'].includes(
    s.config.encounter,
  )
}
export function initDawn07(s: CombatState) {
  s.dawn = {
    lunch: 0,
    trust: 0,
    trade: 0,
    slots: 0,
    loss: 0,
    failures: 0,
    practice: [],
    transfer: 0,
    filled: [],
    discards: 0,
    sales: 0,
    reductions: {},
    counters: {},
    flags: [],
    poisoned: [],
  }
  Object.assign(s.festival!, { ids: [], blocks: [], damages: [] })
  beginDawn07(s)
}
export function beginDawn07(s: CombatState) {
  const d = s.dawn!,
    config = s.runConfig!,
    phase = (s.turn - 1) % 3
  const major = config.major ?? config.subject!
  const pair = config.bellSubjects ?? [config.enrolled?.find((id) => id !== major) ?? major, major]
  d.loss = 0
  delete d.charged
  delete d.question
  switch (config.encounter) {
    case 'DAWN_PAPER':
      d.question = pair[(s.turn - 1) % 2]
      break
    case 'DAWN_HALL':
      d.open = !d.soloSince && phase !== 2
      break
    case 'HEAD_98':
      if (!phase) d.question = major
      break
    case 'ADMIN_99':
      d.radio = !phase && !!s.enemies[0].hp
      break
    case 'BELL_100':
      if (phase !== 2) d.question = phase === 0 ? pair[0] : major
      break
    case 'EXAM':
      if (!s.exam09 && config.subject === 'HO' && config.period !== 80 && !phase) d.stock = 2
      break
  }
}
// Only the next turn may switch an elite to its solo pattern. The order
// for this turn is committed, except for removal of a defeated source.
export function intent07(s: CombatState, e: Enemy, move: Move | null, turn: number) {
  const d = s.dawn!,
    t = (turn - 1) % 3,
    solo = d.soloSince ? (turn - d.soloSince) % 2 : undefined
  const [photo, hall] = data.elites,
    [head, admin, bell] = data.final
  const make = (hits: number[], block = 0) => ({ hits, block })
  if (s.config.encounter === 'EXAM' && !s.festival?.exam) {
    const k = data.single.floor.indexOf(s.runConfig!.period!),
      pass = s.festival!.answered
    switch (e.subject) {
      case 'HI': {
        const a = data.single.HI
        return move === 'prepare'
          ? make([a.first[k]])
          : move === 'measure'
            ? make([], a.secondBlock[k])
            : make((pass ? a.passHits : a.failHits)[k])
      }
      case 'HO': {
        const a = data.single.HO
        return move === 'prepare'
          ? make([])
          : move === 'measure'
            ? make([a.second[k]])
            : make([a.base[k] + (d.stock ?? 2) * a.stockHit[k]])
      }
      case 'ET': {
        const a = data.single.ET
        return move === 'prepare'
          ? make([a.first[k]])
          : move === 'measure'
            ? make([])
            : make([(pass ? a.passHit : a.failHit)[k]])
      }
      case 'SO': {
        const a = data.single.SO
        return move === 'prepare'
          ? make([], a.firstBlock[k])
          : move === 'measure'
            ? make([a.second[k]])
            : make([(pass ? a.passHit : a.failHit)[k]])
      }
    }
  }
  switch (s.config.encounter) {
    case 'DAWN_PAPER':
      return make([data.intro.turns[t]])
    case 'DAWN_PHOTO': {
      const camera = e.id === 'gradCamera'
      if (solo !== undefined) return make((camera ? photo.cameraSolo : photo.bookSolo)![solo])
      return make(camera ? (t === 1 && d.flashBroken ? photo.broken! : photo.camera![t]) : photo.book![t])
    }
    case 'DAWN_HALL': {
      const broom = e.id === 'broom'
      if (solo !== undefined) return make((broom ? hall.broomSolo : hall.bannerSolo)![solo])
      return make((broom ? hall.broom : hall.banner)![t])
    }
    case 'HEAD_98':
      return t === 0
        ? make([head.ask!])
        : t === 1
          ? make([], head.block)
          : make([
              d.failures ? Math.min(head.max!, head.base! + d.failures * head.perFailure!) : head.success!,
            ])
    case 'ADMIN_99':
      if (e.id === 'vice')
        return make(
          t === 1 && d.order && s.enemies[1].hp
            ? [admin.vice![1][0] + admin.orderFirstBonus!, admin.vice![1][1]]
            : admin.vice![t],
        )
      return make(!t && !d.radio ? [admin.soloOrderHit!] : admin.principal![t], t === 1 ? admin.block : 0)
    case 'BELL_100':
      return make(bell.hits![t])
  }
}
