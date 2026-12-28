import { sample } from '../docs/brief/v0.7.6/tools/fixtures.mjs'
import {
  applyCommand,
  createRunBattle,
  runRuleset071,
  runRuleset08,
  playOptions,
  validate,
  type CombatState,
} from '../src/core'

export type Case076 = {
  tempo08?: boolean
  id: string
  up?: 0 | 1
  hero?: 'boy' | 'girl'
  fixture?:
    | 'full'
    | 'empty'
    | 'early'
    | 'block'
    | 'partial'
    | 'discard'
    | 'turn'
    | 'refund'
    | 'lost'
    | 'break'
    | 'skip'
    | 'evade'
    | 'disrupt'
  duo?: boolean
  color?: 'ATTACK' | 'BLOCK' | 'SKILL'
  beat?: 1 | 2 | 3
  spend?: number
  discard?: number
  trade?: number
  mode?: 'paid' | 'free' | 'heal' | 'boost'
  target?: string
  speed?: 0 | 1 | 2
  reduced?: boolean
  low?: boolean
  loss?: number
  trust?: number
  heat?: number
  paid?: number
  parts?: number
}

// The kit uses the same mutable initial state for every candidate command.
// Keep the state *before* the command, even when the sample has a pending choice.
export function prepare076(spec: Case076) {
  const { id, up = 0, fixture = 'full', duo = false } = spec
  let s!: CombatState
  const rich = fixture !== 'empty' && fixture !== 'lost'
  const picked = sample(
    {
      runRuleset071,
      applyCommand,
      playOptions,
      createRunBattle(config) {
        s = createRunBattle(spec.tempo08 ? { ...config, ruleset: runRuleset08 } : config)
        return s
      },
    },
    id,
    up,
    rich,
    duo,
  )
  const [enemy] = s.enemies
  for (const e of s.enemies) {
    e.hp = e.maxHp = 180
    e.block = 0
  }
  const f = s.festival!,
    d = s.dawn!,
    a = s.advanced!
  if (rich) {
    // The kit alone does not arm previous-card, rhythm or poison-history branches.
    s.cards.u7.id = 'AR02'
    s.played = ['u6', 'u7'].slice(0, (spec.beat ?? 3) - 1)
    s.student.heat = spec.heat ?? 3
    s.student.parts = spec.parts ?? 3
    d.trust = spec.trust ?? 3
    d.trade = spec.trade ?? 2
    f.roles = ['ATTACK', 'BLOCK']
    f.previous = 1
    f.length = 3
    f.saved = 2
    a.lastKind = 'BLOCK'
    a.scraps = 2
    if (id === 'ET_SC') d.promise = { id: 'ET03', index: 1, bonus: 1 }
    if (id === 'SC_PE') a.payments = [{ id: 1, amount: 6, left: 6 }]
    if (id === 'HO_SC') d.lunch = 1
    if (id === 'SO_PE') s.student.momentum = 0
    if (id === 'AR_KO' && spec.color === 'BLOCK') a.manuscript = { kind: 'BLOCK', value: 8 }
    if (id === 'KO05') a.manuscript = { kind: 'BLOCK', value: 8 }
    if (id === 'EN11') s.student.dodge = 1
    if (id === 'TE18') a.machine = { uid: 'u4', amount: 3, stages: 1 }
    enemy.timeline = [2, 4]
    enemy.poison = 5
  }
  if (spec.color) f.color = spec.color
  if (spec.paid !== undefined) s.student.block = spec.paid
  if (spec.loss !== undefined) enemy.block = 25 - spec.loss
  if (fixture === 'evade' || fixture === 'disrupt') {
    s.student.block = s.student.amplifiable = 0
    s.student.dodge = fixture === 'evade' ? 1 : 0
    enemy.disrupted = fixture === 'disrupt'
  }
  if (fixture === 'early') enemy.hp = 1
  if (fixture === 'block') enemy.block = 100
  if (fixture === 'partial') enemy.block = 1
  if (fixture === 'refund') s.student.block = 80
  if (fixture === 'discard') s.cards.u1.id = 'TE14'
  if (fixture === 'turn') {
    delete enemy.burn
    enemy.poison = 0
  }
  if (fixture === 'lost' && id === 'TE_MU') {
    s.student.parts = 2
    enemy.hp = 1
  }
  const legal = playOptions(s, 'u0').filter((p) => !validate(s, p))
  const selected = legal.find(
    (p) =>
      p.target === (spec.target ?? picked?.play.target) &&
      (spec.spend === undefined || p.spend === spec.spend) &&
      (spec.mode === undefined || p.mode === spec.mode),
  )
  const cmd =
    spec.spend !== undefined || spec.mode || spec.target
      ? selected
      : (legal.find(
          (p) =>
            p.target === picked?.play.target &&
            p.spend === picked?.play.spend &&
            p.mode === picked?.play.mode,
        ) ?? legal[0])
  if (!cmd && legal.length) throw Error('조건과 맞는 명령이 없음 ' + JSON.stringify({ spec, legal }))
  return { s, cmd }
}
