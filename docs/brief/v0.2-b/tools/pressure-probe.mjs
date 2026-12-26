// Small counterfactual, NOT the game. Only three basic cards are playable.
// From package root: node tools/pressure-probe.mjs > data/probe-results.json
import fs from 'node:fs'
import assert from 'node:assert/strict'
const p = JSON.parse(fs.readFileSync(new URL('../data/pressure.json', import.meta.url)))
const { hp: full, energy, draw, heal } = p.student
const bRules = new Set(Object.values(p.B))
const opening = p.B.opening
const C = { P: 2, U: 2, D: 2, F: 1, G: 1, X: Infinity },
  power = { P: p.B.pen[0], U: p.B.pen[1], D: 8, F: opening.hit[0], G: opening.hit[1] }
function mix(seed, period) {
  let x = (seed + Math.imul(period, 0x9e3779b9)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  return (x ^ (x >>> 13)) >>> 0
}
function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; --i) {
    r.x = (Math.imul(1664525, r.x) + 1013904223) >>> 0
    const j = Math.floor(((i + 1) * r.x) / 4294967296)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
// Each pair is card and target index. Enumerate all affordable BA prefixes, no draw.
const cache = new Map()
function options(hand, n) {
  const key = hand.slice().sort().join('') + n
  if (cache.has(key)) return cache.get(key)
  const out = []
  function visit(rest, ap, plist) {
    out.push(plist)
    for (const card of new Set(rest)) {
      if (C[card] > ap) continue
      for (let i = 0; i < (card === 'D' ? 1 : n); i++)
        visit(rest.replace(card, ''), ap - C[card], plist.concat(card + i))
    }
  }
  visit(key.slice(0, -1), energy, [])
  cache.set(key, out)
  return out
}
function initial(d) {
  return { a: d.hp, b: d.partner ?? 0, openA: 0, openB: 0, guard: 0, memo: 0, weak: false, fall: false, third: 0, extra: 0 }
}
function act(k, d, w, seq, t) {
  const s = { ...w }, isB = bRules.has(d)
  let ap = energy,
    shield = 0,
    loss = 0,
    dealt = 0,
    hitA = false,
    hitB = false,
    returned = false
  let spent = 0
  for (const [i, pair] of seq.entries()) {
    const c = pair[0],
      b = pair[1] === '1'
    if (!s.a && !s.b) return
    if ((ap -= C[c]) < 0) return
    if (c === 'D') {
      shield += power.D
      continue
    }
    if ((b && !s.b) || (!b && !s.a)) return
    const vulnerable = isB && (b ? k !== 'TE' && s.openB : s.openA)
    let dmg = vulnerable ? Math.floor(power[c] * opening.numerator / opening.denominator) : power[c]
    if (!b) {
      let blocked = Math.min(s.guard, dmg)
      s.guard -= blocked
      dmg -= blocked
    }
    const delta = Math.min(dmg, b ? s.b : s.a)
    if (b) s.b -= delta
    else s.a -= delta
    if (k === 'TE' && b && !s.b) {
      const bonus = Math.min(s.a, d.recoil)
      s.a -= bonus
      dealt += bonus
    }
    if (c === 'F' || c === 'G') {
      if (isB) {
        const duration = c === 'F' ? opening.turns : opening.upgradedTurns
        if (b && k !== 'TE' && s.b) s.openB = Math.max(s.openB, duration)
        if (!b && s.a) s.openA = Math.max(s.openA, duration)
      } else if (b) hitB = true
      else hitA = true
    }
    if (!b || k !== 'TE') dealt += delta
    if (k === 'TE' && !s.a) s.b = 0
    if (k === 'EN' && t === 1 && !returned && (d.return === 'firstAttack' || i === 1)) {
      let extra = Math.min(s.memo, s.a)
      returned = true
      dealt += extra
      s.a -= extra
    }
  }
  const strike = (x) => {
    const amount = Math.max(x, 0)
    const used = Math.min(shield, amount)
    shield -= used
    loss += amount - used
    spent += used
  }
  const hits = (values) =>
    values.forEach((v, i) => strike(Math.min(v, p.B.late.cap) - (i === 0 && hitA ? 4 : 0)))
  s.guard = 0
  let setup = 0
  if (s.a || s.b) {
    if (k === 'book') {
      if (t === 0) hits([d.open])
      if (t === 1) s.guard = d.guard
      if (t === 2) hits([d.flip, d.flip])
    } else if (k === 'safe') hits(d.hits[t])
    else if (k === 'rush' || k === 'elite') {
      if (s.a) {
        if (t === 0) {
          s.weak = isB ? w.a - s.a >= d.chargeHpLoss : hitA
          if (s.weak) setup += 5
        }
        if (t === 1) {
          const amount = Math.max(0, (s.weak ? d.weak : d.rush) - (hitA ? 4 : 0))
          strike(amount)
          s.fall = loss === 0
          if (s.fall) setup += 3
          if (s.b && !s.fall) strike(Math.min(d.echoCap, Math.floor(amount / 2)) - (hitB ? 4 : 0))
        }
        if (t === 2 && !s.fall) hits([d.follow])
      }
      if (s.b && t !== 1) strike(d.noise - (hitB ? 4 : 0))
      // Charge was followed by a rush forecast: killing the scooter on that rush cancels echo.
      if (s.b && t === 1 && !w.a) strike(d.noise - (hitB ? 4 : 0))
    } else if (t === 0) {
      hits([d.first + s.extra])
      if (k === 'EN') {
        s.memo = Math.min(8, spent)
        setup += s.memo * 0.4
      }
      if (k === 'TE') s.b = d.stand
    } else if (t === 1) {
      hits(d.second.map((val, i) => (i ? val : val + s.extra)))
      if (k === 'EN') s.third = d.third + (returned ? (d.discount ? -s.memo : 0) : s.memo)
      if (k === 'SC')
        s.third =
          d.third +
          Math.max(
            0,
            d.heat -
              new Set(seq.filter((v) => v[0] !== 'D').map((v) => (v[0] === 'U' ? 'P' : v[0] === 'G' ? 'F' : v[0]))).size,
          ) *
            d.perHeat
      if (k === 'TE') {
        s.third = d.broken + s.b
        s.b = 0
      }
      if (k === 'PE') s.third = !loss ? 0 : loss <= d.maxGraze ? d.soft : d.third
      setup += (d.third - s.third) * 0.72
    } else {
      if (s.third) hits([s.third + s.extra])
      s.b = 0
      s.third = 0
      s.memo = 0
    }
  }
  // Includes the current student phase. No carryover from defeated targets.
  s.openA = s.a ? Math.max(0, s.openA - 1) : 0
  s.openB = s.b ? Math.max(0, s.openB - 1) : 0
  return { s, loss, dealt, setup }
}
function pick(style, hand, k, d, s, t, hp) {
  if (style !== 'read') {
    let seq = [],
      ap = energy
    const order = style === 'openingFirst' ? 'FUPDX' : 'UPFDX'
    for (const c of hand.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b))) {
      if (C[c] > ap || (c === 'D' && style === 'attack')) continue
      let before = act(k, d, s, seq, t)
      if (!before.s.a && !before.s.b) break
      seq.push(c + (before.s.a || c === 'D' ? 0 : 1))
      ap -= C[c]
    }
    return act(k, d, s, seq, t)
  }
  let best,
    score = -Infinity
  for (const seq of options(hand, s.b ? 2 : 1)) {
    const x = act(k, d, s, seq, t)
    if (!x) continue
    let v = x.dealt - 1.12 * x.loss + x.setup - (x.loss >= hp ? 1000 : 0)
    if (!x.s.a && !x.s.b) v += 1000
    if (v > score) {
      score = v
      best = x
    }
  }
  return best
}
function fight(style, deck, k, d, seed, period, hp) {
  let s = initial(d),
    peak = 0
  const rng = { x: mix(seed, period) }
  const bag = deck.split(''),
    discard = [],
    reserved = []
  if (period === 1 && bag.includes('X')) reserved.push(bag.splice(bag.indexOf('X'), 1)[0])
  shuffle(bag, rng)
  for (let turn = 1; turn <= 60; turn++) {
    const hand = reserved.splice(0)
    while (hand.length < draw) {
      if (!bag.length) bag.push(...shuffle(discard.splice(0), rng))
      hand.push(bag.shift())
    }
    s.extra =
      period === 20 && d !== p.A.EN ? (turn >= 10 ? p.B.late.turn10 : turn >= 7 ? p.B.late.turn7 : 0) : 0
    const x = pick(style, hand, k, d, s, (turn - 1) % 3, hp)
    // Canonical discard order deliberately holds later hands fixed across policies.
    discard.push(...hand)
    s = x.s
    peak = Math.max(peak, Math.min(hp, x.loss))
    hp = Math.max(0, hp - x.loss)
    if (!hp || (!s.a && !s.b)) return { hp, peak, turn }
  }
  throw Error('timeout ' + [style, deck, k, seed])
}
function series(v, subject, route, style, tag, seed) {
  const rules = p[v === 'A' ? 'A' : 'B']
  ;[power.P, power.U] = v === 'P8' ? [8, 10] : v === 'P9' ? [9, 10] : rules.pen
  power.D = rules.block
  let hp = full,
    peak = 0,
    deck = 'PPPDDDF' + (tag === '8' ? 'X' : '')
  for (const [k, period] of [
    ['book', 1],
    ['rush', 4],
    [route, 7],
    [subject, 20],
  ]) {
    if (period === 20) {
      hp = Math.min(hp + heal, full)
      deck = deck.replace('P', 'U')
      if (route === 'elite') deck = deck.replace('P', 'U')
    }
    const start = hp
    const r = fight(style, deck, k, rules[k], seed, period, hp)
    hp = r.hp
    peak = Math.max(peak, r.peak)
    if (!hp || period === 20)
      return { hp, peak, enter: period === 20 ? start : 0, turn: period === 20 ? r.turn : 0 }
  }
}
function checks() {
  const { EN, SC, TE, PE, elite } = p.B
  const en = { ...initial(EN), memo: 8 }
  for (const [seq, total, third] of [
    [['P0', 'D0'], 7, 32],
    [['D0', 'P0'], 15, 16],
  ]) {
    const r = act('EN', EN, en, seq, 1)
    assert.equal(r.dealt, total)
    assert.equal(r.s.third, third)
  }
  for (let i = 0; i < 3; i++)
    assert.equal(act('SC', SC, initial(SC), ['P0', 'F0'].slice(0, i), 1).s.third, 30 - i * 8)
  for (const [seq, third] of [
    [[], 25],
    [['P1'], 18],
    [['P1', 'F1'], 14],
  ])
    assert.equal(act('TE', TE, { ...initial(TE), b: 11 }, seq, 1).s.third, third)
  for (const [seq, third] of [
    [[], 18],
    [['D0', 'D0'], 6],
    [['D0', 'D0', 'F0'], 6],
  ])
    assert.equal(act('PE', PE, initial(PE), seq, 1).s.third, third)
  assert.equal(act('TE', TE, { ...initial(TE), b: 11 }, ['P1', 'F1'], 1).dealt, 8)
  assert.equal(act('SC', SC, initial(SC), ['U0', 'P0'], 1).s.third, 22)
  assert.equal(act('EN', EN, { ...initial(EN), third: 32, extra: 10 }, [], 2).loss, 32)
  for (const [seq, loss] of [
    [[], 30],
    [['D0', 'D0'], 14],
    [['D0', 'D0', 'F0'], 14],
  ])
    assert.equal(act('elite', elite, initial(elite), seq, 1).loss, loss)
  const charge = (seq) => act('elite', elite, initial(elite), seq, 0)
  const rush = (w, seq) => act('elite', elite, w, seq, 1)
  const early = act('rush', p.B.rush, initial(p.B.rush), ['F0', 'P0'], 0)
  const late = act('rush', p.B.rush, initial(p.B.rush), ['P0', 'F0'], 0)
  assert.equal(early.dealt, 14)
  assert.equal(early.s.weak, true)
  assert.equal(early.s.openA, 0)
  assert.equal(late.dealt, 11)
  assert.equal(late.s.weak, false)
  assert.equal(charge(['F0', 'P0', 'P0']).dealt, 24)
  assert.equal(charge(['P0', 'P0', 'F0']).dealt, 18)
  assert.equal(charge(['P0', 'P0', 'F0']).s.weak, true)
  assert.equal(charge(['P0', 'P0']).s.weak, false)
  assert.equal(charge(['P0', 'U0']).s.weak, false)
  assert.equal(charge(['F0', 'P0']).s.weak, false)
  assert.equal(charge(['F1', 'P0']).s.weak, false)
  const upgraded = charge(['G0', 'P0', 'P0'])
  assert.equal(upgraded.dealt, 24)
  assert.equal(upgraded.s.openA, 1)
  assert.equal(charge(['G0', 'F0']).s.openA, 1)
  assert.equal(rush(charge(['F0', 'P0', 'P0']).s, ['P0']).dealt, 7)
  assert.equal(rush(upgraded.s, ['P0']).dealt, 10)
  assert.equal(rush(upgraded.s, ['P0']).s.openA, 0)
  assert.equal(rush(upgraded.s, ['G0']).dealt, 6)
  assert.equal(rush(upgraded.s, ['G0']).s.openA, 1)
  assert.equal(rush(upgraded.s, ['D0']).loss, 7)
  assert.equal(rush(upgraded.s, ['D0', 'D0']).loss, 0)
  assert.equal(rush(charge(['P0', 'P0']).s, ['D0', 'D0']).loss, 14)
  assert.equal(rush(charge(['G1', 'P1']).s, ['P1', 'P0']).dealt, 17)
  const defended = act('book', p.B.book, { ...initial(p.B.book), guard: 10 }, ['F0', 'P0'], 2)
  assert.equal(defended.dealt, 4)
  assert.equal(defended.loss, 8)
  assert.equal(act('EN', EN, en, ['F0', 'P0'], 1).dealt, 22)
  assert.equal(act('TE', TE, { ...initial(TE), b: 11, openA: 1 }, ['F1', 'P1'], 1).dealt, 8)
  assert.equal(act('TE', TE, { ...initial(TE), b: 11 }, ['F1'], 1).s.b, 0)
  assert.equal(act('TE', TE, { ...initial(TE), b: 11 }, ['F1', 'F1'], 1).s.third, 17)
  assert.equal(act('elite', elite, { ...initial(elite), a: 7 }, ['P0'], 1).loss, 0)
  assert.equal(act('elite', p.A.elite, initial(p.A.elite), ['F0'], 0).s.weak, true)
}
checks()
// Dedicated comparison for the discarded variant: two turns, both thresholds 14.
const prior = process.argv.includes('--prior-opening')
if (prior) {
  opening.turns = 2
  p.B.elite.chargeHpLoss = 14
}
const rows = [],
  openingFirst = [],
  n = Number(process.argv[2] || 1000)
const mean = (x) => (x.length ? Number((x.reduce((a, b) => a + b, 0) / x.length).toFixed(2)) : null)
for (const [v, subs] of [['A', ['EN']], ...['B', 'P8', 'P9'].map((v) => [v, ['EN', 'SC', 'TE', 'PE']])])
  for (const subject of subs)
    for (const route of ['safe', 'elite'])
      for (const slots of ['8', '7'])
        for (const style of ['attack', 'dump', 'read', 'openingFirst']) {
          if (prior && style !== 'openingFirst') continue
          if (style === 'openingFirst' && (slots !== '8' || v !== 'B')) continue
          if (v.startsWith('P') && (slots === '7' || style !== 'dump')) continue
          const results = Array.from({ length: n }, (_, seed) =>
            series(v, subject, route, style, slots, seed),
          )
          const exams = results.filter((r) => r.enter)
          const group = style === 'openingFirst' ? openingFirst : rows
          group.push({
            v,
            subject,
            route,
            slots: +slots,
            style,
            n,
            wins: results.filter((r) => r.hp).length,
            reachesExam: exams.length,
            avgExamEntry: mean(exams.map((r) => r.enter)),
            avgExamTurns: mean(exams.map((r) => r.turn)),
            avgFinalHpDeathsZero: mean(results.map((r) => r.hp)),
            peak20: results.filter((r) => r.peak >= 20).length,
          })
        }
console.log(
  JSON.stringify(
    {
      scope:
        prior
          ? 'Discarded variant: B opening 2, charge 14/14. Only openingFirst. BA-only probe, NOT the game.'
          : 'BA-only design probe R2, B opening 1 (+1: 2) and charge thresholds 14/18, no subject cards played. NOT the game. Pen upgrades only. P8 and P9 only vary unupgraded pen from B. Fixed canonical hand order on discard.',
      n,
      rows,
      openingFirst,
    },
    null,
    2,
  ),
)
