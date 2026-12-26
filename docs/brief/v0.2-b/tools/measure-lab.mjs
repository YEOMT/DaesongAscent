// From the game checkout: node --import tsx ../brief02b/tools/measure-lab.mjs
// Standalone diagnostics. Imports the real game. Writes JSON to stdout only.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const local = (path) => import(pathToFileURL(resolve(path)).href)
const { createBattle, decks, encounters, applyCommand, preview, playOptions, ruleset } =
  await local('src/core/index.ts')
const { choose } = await local('scripts/simulate.ts')
const presets = ['EN', 'TE', 'SC', 'PE', 'BRIDGE', 'LIMIT']
const fights = ['BOOK', 'RUSH', 'NOISE', 'BROADCAST']
const seeds = 1000
assert.equal(ruleset, 'lab-0.1.0')
for (const deck of presets) {
  assert.deepEqual(
    decks[deck].map((id) => (id.startsWith('BA') ? id : '_')),
    ['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03', '_', '_', '_', '_'],
  )
}
for (const id of fights) assert.ok(encounters[id])

// BA-only version of the game's one-step policy. Preserve hand order on exact ties.
function basic(s) {
  let command = { kind: 'END_TURN', rev: s.rev },
    dealt = -1,
    loss = Infinity
  for (const option of playOptions(s)) {
    if (!s.cards[option.uid].id.startsWith('BA')) continue
    const p = preview(s, option)
    if (!p.ok) continue
    if (p.dealt > dealt || (p.dealt === dealt && p.loss < loss)) {
      command = option
      dealt = p.dealt
      loss = p.loss
    }
  }
  return command
}

// Deliberately ignore intent, defense, target vulnerability and forecasts.
// First affordable allowed card, first living enemy, end if none.
function rush(s, allowDisrupt) {
  for (const option of playOptions(s)) {
    const id = s.cards[option.uid].id
    if (id !== 'BA01' && !(allowDisrupt && id === 'BA03')) continue
    if (applyCommand(s, option).ok) return option
  }
  return { kind: 'END_TURN', rev: s.rev }
}

function runBattle(config, policy) {
  let s = createBattle(config)
  assert.equal(s.student.hp, 80)
  let incoming = 0,
    cost = 0,
    peak = 0,
    lowHP = false,
    anySubject = false,
    passive = false
  let nPhases = 0,
    nBigPhases = 0,
    spikeLowHP = false,
    peakTurn = 0
  while (s.phase === 'PLAYER') {
    assert.ok(s.turn <= 100 && s.rev < 1000, 'Unexpected loop: ' + JSON.stringify(config))
    const command = policy(s)
    if (command.kind === 'PLAY') {
      const id = s.cards[command.uid].id
      if (!id.startsWith('BA')) anySubject = true
      if (id === 'EN02') passive = true
      if (id === 'PE03' && s.student.hp <= 40) spikeLowHP = true
    }
    const result = applyCommand(s, command)
    assert.ok(result.ok, 'Rejected: ' + JSON.stringify({ config, command }))
    const delta = s.student.hp - result.state.student.hp
    if (command.kind === 'END_TURN') {
      const damage = result.events
        .filter((e) => e.type === 'DAMAGE' && e.target === 'student')
        .reduce((sum, e) => sum + e.damage, 0)
      assert.equal(delta, damage)
      incoming += damage
      nPhases++
      if (damage >= 20) nBigPhases++
      if (damage > peak) {
        peak = damage
        peakTurn = s.turn
      }
    } else {
      cost += delta
    }
    s = result.state
    if (s.student.hp <= 40) lowHP = true
  }
  assert.ok(s.phase === 'WON' || s.phase === 'LOST')
  assert.equal(incoming + cost, 80 - s.student.hp)
  return {
    won: s.phase === 'WON',
    turns: s.turn,
    incoming,
    cost,
    peak,
    peakTurn,
    nPhases,
    nBigPhases,
    lowHP,
    anySubject,
    passive,
    spikeLowHP,
  }
}

const round = (n) => Number(n.toFixed(6))
function summarize(rows) {
  const n = rows.length
  const count = (fn) => rows.filter(fn).length
  const sum = (key) => rows.reduce((x, r) => x + Number(r[key]), 0)
  const peak = Math.max(...rows.map((r) => r.peak))
  const witness = rows.find((r) => r.peak === peak)
  const nBig = count((r) => r.peak >= 20)
  const spentHP = rows.map((r) => r.incoming + r.cost).sort((a, b) => a - b)
  return {
    battles: n,
    wins: sum('won'),
    meanTurns: round(sum('turns') / n),
    meanHpLost: round((sum('incoming') + sum('cost')) / n),
    meanIncoming: round(sum('incoming') / n),
    meanHpCost: round(sum('cost') / n),
    p95HpLost: spentHP[Math.ceil(n * 0.95) - 1],
    maxHpLost: spentHP[n - 1],
    battlesHpAtMost40: sum('lowHP'),
    maxEnemyPhaseDamage: peak,
    exampleMaxPhase: peak
      ? { deck: witness.deck, encounter: witness.encounter, seed: witness.seed, turn: witness.peakTurn }
      : null,
    battlesWithPhaseAtLeast20: nBig,
    fractionBattlesWithPhaseAtLeast20: round(nBig / n),
    enemyPhases: sum('nPhases'),
    phasesAtLeast20: sum('nBigPhases'),
    battlesUsingSubject: sum('anySubject'),
    battlesUsingEN02: sum('passive'),
    battlesUsingPE03AtLowHp: sum('spikeLowHP'),
  }
}
const policies = [
  [
    'basic',
    basic,
    'BA01~03만 허용. 즉시 실피해 최대, 동률 시 이번 적 행동에서 잃을 체력 최소, 동률 시 앞 후보.',
  ],
  ['all', choose, 'scripts/simulate.ts의 choose. 모든 카드 허용, 기본기 정책과 같은 우선순위.'],
  [
    'attackOnly',
    (s) => rush(s, true),
    '방어·예측 없이 왼쪽부터 쓸 수 있는 BA01과 BA03만 사용. 항상 첫 생존 적을 지목하므로 필통의 교란은 우연히 발동 가능.',
  ],
  ['penOnly', (s) => rush(s, false), '방어·교란·예측 없이 BA01만 첫 생존 적에게 사용. 극단 대조군.'],
]
const report = {
  ruleset,
  seedRange: [0, seeds - 1],
  presets,
  encounters: fights,
  scope:
    '전투실에서 매번 체력 80, 11장으로 단일 전투를 시작한다. 사용 불가한 카드도 뽑고 버린다. 체력 이월, 보상, 교사 시험은 없다.',
  definitions:
    'meanHpLost는 적에게 잃은 체력과 카드 비용의 합이다. Phase는 실제 END_TURN 한 건이며 중첩 타격을 합산한다. fractionBattlesWithPhaseAtLeast20 분모는 전투 수다. p95는 nearest-rank다.',
  policies: {},
}
for (const [key, policy, description] of policies) {
  const rows = []
  for (const encounter of fights) {
    for (let seed = 0; seed < seeds; seed++) {
      let reference
      for (const deck of presets) {
        const config = { deck, encounter, seed }
        const result = runBattle(config, policy)
        if (key !== 'all') {
          assert.equal(result.anySubject, false)
          if (reference)
            assert.deepEqual(
              result,
              reference,
              'Divergent restricted results: ' + JSON.stringify(config),
            )
          reference = result
        }
        rows.push({ ...config, ...result })
      }
    }
  }
  const selected = key === 'all' ? rows : rows.filter((r) => r.deck === presets[0])
  const entry = { description, allSix: summarize(rows) }
  if (key !== 'all') entry.onePerSeedEncounter = summarize(selected)
  else
    entry.byDeck = Object.fromEntries(
      presets.map((d) => [d, summarize(rows.filter((r) => r.deck === d))]),
    )
  entry.byEncounter = Object.fromEntries(
    fights.map((e) => [e, summarize(selected.filter((r) => r.encounter === e))]),
  )
  report.policies[key] = entry
}

// Concrete equal-cost choice on the same opening. Do not count these extra
// two-turn examples as additional full battles in the aggregates.
const config813 = { deck: 'EN', encounter: 'BROADCAST', seed: 813 }
const cases813 = []
for (const [pair, expected] of [
  [
    ['BA01', 'BA01'],
    [56, 15, 24],
  ],
  [
    ['BA02', 'BA02'],
    [80, 33, 24],
  ],
  [
    ['BA01', 'EN04'],
    [80, 24, 24],
  ],
]) {
  let s = createBattle(config813)
  const play = (card) => {
    const cmd =
      card === 'END'
        ? { kind: 'END_TURN', rev: s.rev }
        : {
            kind: 'PLAY',
            rev: s.rev,
            uid: s.hand.find((uid) => s.cards[uid].id === card),
            ...(card === 'BA01' ? { target: 'e1' } : {}),
          }
    const res = applyCommand(s, cmd)
    assert.ok(res.ok)
    s = res.state
  }
  const hp = () => [s.student.hp, ...s.enemies.map((e) => e.hp)]
  ;['BA01', 'BA02', 'END'].forEach(play)
  assert.deepEqual(hp(), [80, 33, 24])
  assert.deepEqual(
    s.hand.map((u) => s.cards[u].id),
    ['BA02', 'BA01', 'EN04', 'BA02', 'BA01'],
  )
  pair.forEach(play)
  assert.equal(s.student.energy, 1)
  play('END')
  assert.deepEqual(hp(), expected)
  cases813.push({ turnTwo: pair, hpAfterTurnTwo: hp() })
}
report.example813 = { config: config813, turnOne: ['BA01', 'BA02'], attackTarget: 'e1', cases: cases813 }
console.log(JSON.stringify(report, null, 2))
