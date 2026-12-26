// Run from the A checkout: node --import tsx ../brief02b/tools/measure-a.mjs
// Uses actual command, shuffle, battle, school choices and state replay.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const load = (path) => import(pathToFileURL(resolve(path)).href)
const { createRun, advanceRun, exportRun, replayRun } = await load('src/run/index.ts')
const { playOptions, validate, runRuleset } = await load('src/core/index.ts')
const { choose } = await load('scripts/simulate.ts')
assert.equal(runRuleset, 'run-0.2-a.1', 'Use a v0.2-A checkout')
const n = 1000
function next(r, route, policy) {
  switch (r.phase) {
    case 'ENROLL':
      return { kind: 'ENROLL', tutorial: false }
    case 'BATTLE': {
      const b = r.battle
      let command = { kind: 'END_TURN', rev: b.rev }
      if (policy === 'starter') command = choose(b)
      else {
        const pool = playOptions(b).filter((c) => !validate(b, c))
        const ids =
          policy === 'penOnly'
            ? ['BA01']
            : policy === 'attack'
              ? ['BA01', 'BA03']
              : ['BA01', 'BA03', 'BA02']
        for (const id of ids) {
          const elig = pool.filter((c) => b.cards[c.uid].id === id)
          if (elig.length) {
            command = elig.find((c) => b.cards[c.uid].upgrade === 1) ?? elig[0]
            break
          }
        }
      }
      return { kind: 'COMBAT', command }
    }
    case 'ROUTE':
      return { kind: 'ROUTE', route }
    case 'REWARD':
      return { kind: 'REWARD', offerId: r.offer.id, card: null }
    case 'BONUS':
    case 'STUDY':
      return r.maintenance === 'used'
        ? { kind: 'EXAM' }
        : { kind: 'UPGRADE', uid: r.deck.find((c) => c.id === 'BA01' && !c.upgrade).uid }
    case 'EARLY':
      return { kind: 'DEFER' }
    case 'COUNSEL':
      return { kind: 'LEAVE' }
    case 'LUNCH':
      return { kind: 'HEAL' }
    default:
      throw Error(r.phase)
  }
}
const rows = []
for (const route of ['NOISE', 'BROADCAST'])
  for (const policy of ['penOnly', 'attack', 'dump', 'starter']) {
    let won = 0,
      entry = 0,
      reach = 0,
      exit = 0,
      worst = 80,
      peak20 = 0,
      firstLoss = null
    for (let seed = 0; seed < n; seed++) {
      let r = createRun(seed, 'testA')
      let peak = 0
      while (r.phase !== 'RESULT') {
        if (r.rev > 900) throw Error('timeout')
        const action = next(r, route, policy)
        const a = advanceRun(r, action)
        if (!a.ok) throw Error(a.error + ' ' + r.rev)
        if (action.kind === 'COMBAT' && action.command.kind === 'END_TURN')
          peak = Math.max(peak, r.hp - a.state.hp)
        if (a.state.period === 20 && r.phase !== 'BATTLE' && a.state.phase === 'BATTLE') {
          entry += a.state.hp
          reach++
        }
        r = a.state
      }
      assert(r.deck.length === 8 && r.rewards.every((x) => x.chosen === null))
      if (policy !== 'starter')
        assert.equal(
          r.commands.some(
            (c) =>
              c.kind === 'COMBAT' &&
              c.command.kind === 'PLAY' &&
              c.command.uid === r.deck.find((x) => x.id === 'EN06').uid,
          ),
          false,
        )
      if (r.result.won) won++
      else if (!firstLoss) firstLoss = { seed, period: r.period }
      if (peak >= 20) peak20++
      worst = Math.min(worst, r.hp)
      exit += r.hp
      if (seed % 100 === 0) assert.deepEqual(replayRun(exportRun(r)), r)
    }
    rows.push({
      route,
      policy,
      n,
      won,
      reach,
      meanExamEntry: reach ? entry / reach : null,
      meanExitDeathsZero: exit / n,
      worst,
      peak20,
      firstLoss,
    })
  }
console.log(
  JSON.stringify(
    {
      runRuleset,
      n,
      scope: 'A English. No rewards. Heal. Upgrade BA01 once (NOISE) or twice (BROADCAST).',
      rows,
    },
    null,
    2,
  ),
)
