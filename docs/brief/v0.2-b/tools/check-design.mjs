// Static check and executable reward reference. No project dependencies.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const data = (n) => JSON.parse(readFileSync(new URL('../data/' + n + '.json', import.meta.url), 'utf8'))
const cards = data('cards'),
  drafts = data('drafts'),
  pressure = data('pressure'),
  results = data('probe-results')
const ids = cards.map((c) => c.id)
const codes = Object.keys(drafts)
assert.equal(cards.length, 35)
assert.equal(new Set(ids).size, 35)
assert.equal(new Set(cards.map((c) => c.name)).size, 35)
for (const c of cards) assert(c.baseKo && c.upgradeKo && c.decisionKo && Number.isInteger(c.cost))
const setOf = (code) => ids.filter((id) => id.startsWith(code))
assert.equal(setOf('BA').length, 3)
function allowed(id, owned) {
  if (id === 'SC06' || id === 'SC07') return owned.some((x) => ['SC01', 'SC04', 'SC05'].includes(x))
  if (id === 'TE06' || id === 'TE08')
    return (
      owned.includes('TE07') || owned.filter((x) => ['TE01', 'TE04', 'TE05'].includes(x)).length >= 2
    )
  return true
}
// Enumerate every legal third slot, not a random number generator.
function offers(code, starter, taken) {
  const d = drafts[code],
    tier = taken.length
  if (!tier) return [d.first]
  const owned = [starter, ...taken.filter(Boolean)]
  const path = d.paths.find((x) => x[1] === taken[0]) ?? d.paths.find((x) => x[0] === starter)
  const all = setOf(code).filter((id) => allowed(id, owned))
  const fresh = all.filter((id) => !owned.includes(id))
  const preferred =
    code === 'TE' && !owned.some((x) => ['TE01', 'TE04', 'TE05', 'TE07'].includes(x))
      ? ['TE04', 'TE05']
      : code === 'SC' && !owned.some((x) => ['SC01', 'SC04', 'SC05'].includes(x))
        ? ['SC04', 'SC05']
        : []
  const a = [...preferred, ...path.slice(1), ...fresh].find((x) => fresh.includes(x))
  const alt = d.paths.find((x) => x !== path)
  const b = [...alt.slice(1), ...fresh].find((x) => x !== a && fresh.includes(x))
  assert.ok(a && b, 'missing first or second')
  let rest = fresh.filter((x) => x !== a && x !== b)
  if (!rest.length) rest = all.filter((x) => x !== a && x !== b)
  assert.ok(rest.length)
  return rest.map((x) => [a, b, x])
}
for (const code of codes) {
  const d = drafts[code]
  assert.equal(setOf(code).length, 8)
  assert.equal(new Set(d.starters).size, 2)
  assert.equal(d.paths.length, 2)
  for (const path of d.paths) {
    assert.equal(path.length, 4)
    assert.ok(d.starters.includes(path[0]))
    for (let j = 1; j <= 3; j++)
      assert(
        offers(code, path[0], path.slice(1, j)).every((o) => o.includes(path[j])),
        path.join('/'),
      )
  }
  let leaves = 0
  let seen = new Set(d.starters)
  function walk(starter, taken) {
    if (taken.length === 3) {
      leaves++
      return
    }
    for (const offer of offers(code, starter, taken)) {
      assert.equal(offer.length, 3)
      assert.equal(new Set(offer).size, 3)
      for (const id of offer) {
        assert.ok(setOf(code).includes(id) && allowed(id, [starter, ...taken]))
        if (taken.length === 0) assert.notEqual(starter, id)
        seen.add(id)
      }
      for (const x of [...offer, null]) walk(starter, taken.concat(x))
    }
  }
  for (const starter of d.starters) walk(starter, [])
  assert.equal(seen.size, 8)
  console.log(code, leaves, 'draft branches including skips, both reference routes available')
}
assert.equal(pressure.B.elite.echoCap, 10)
assert.equal(pressure.B.TE.broken + pressure.B.TE.stand, pressure.B.TE.third)
const report = data('lab-baseline')
assert.equal(report.policies.penOnly.onePerSeedEncounter.wins, 4000)
assert.equal(report.policies.basic.onePerSeedEncounter.wins, 4000)
assert.equal(report.policies.all.byDeck.EN.battlesUsingEN02, 59)
assert.equal(report.policies.all.byDeck.PE.battlesHpAtMost40, 0)
assert.equal(results.n, 1000)
assert.equal(results.rows.length, 76)
for (const [v, style, slots, safe, elite] of [
  ['B', 'dump', 8, 113, 26],
  ['P8', 'dump', 8, 840, 142],
  ['P9', 'dump', 8, 2015, 682],
  ['B', 'attack', 8, 0, 0],
  ['B', 'read', 8, 3988, 3665],
  ['B', 'read', 7, 3999, 3861],
  ['B', 'dump', 7, 175, 37],
  ['A', 'dump', 8, 1000, 1000],
]) {
  const totals = ['safe', 'elite'].map((r) =>
    results.rows
      .filter((x) => x.v === v && x.route === r && x.slots === slots && x.style === style)
      .reduce((a, b) => a + b.wins, 0),
  )
  assert.deepEqual(totals, [safe, elite])
}
console.log(
  '35 unique cards. 8 routes. Static design and recorded aggregates consistent. No game build tested.',
)
const aRuns=data('a-baseline')
const rewardStudy=data('a-reward-study')
assert.equal(aRuns.runRuleset,'run-0.2-a.1')
assert.equal(aRuns.rows.length,8)
assert.deepEqual(aRuns.rows.map(x=>x.won),[1000,1000,1000,1000,553,1000,1000,1000])
assert.equal(rewardStudy.errors,0)
assert.equal(rewardStudy.attempts,6600)
assert.ok(rewardStudy.rows.every(row=>row.greedy.wins===1000&&row.combo.wins===100))
assert.equal(rewardStudy.rows[0].greedy.keep,3)
assert.equal(rewardStudy.rows[0].greedy.convert,5860)
console.log('A measurements match recorded counts.')

assert.equal(results.openingFirst.length,8)
assert.deepEqual(['safe','elite'].map(r=>results.openingFirst.filter(x=>x.route===r).reduce((a,b)=>a+b.wins,0)),[2939,1689])
assert.deepEqual([pressure.B.rush.chargeHpLoss,pressure.B.elite.chargeHpLoss],[14,18])
assert.deepEqual(pressure.B.opening.hit,[4,4])
assert.deepEqual([pressure.B.opening.turns,pressure.B.opening.upgradedTurns],[1,2])
console.log('R2 opening, charge and opening-first policy match.')
