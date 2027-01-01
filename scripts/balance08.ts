import { writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import {
  advanceRun,
  is08,
  start08,
  blankProfile,
  canUpgrade,
  nextNodes05,
  canRemove,
  canReserve,
  partner05,
  type Run08,
  type Subject07,
  type Node05,
  type RunAction,
} from '../src/run'
import {
  applyCommand,
  playOptions,
  preview,
  effectiveCard,
  type Command,
  type CombatState,
} from '../src/core'
import { search } from './ascent/decide'
import { choose } from './simulate'
import { blankStudy08, due08 } from '../src/run/study08'
import learning from '../src/data08/learning.json'

export const groups08 = [
  learning.autoUnlock,
  [...learning.autoUnlock, 'm4', 'm5', 'MA.common', 'KO.common', 'EN.common', 'SC.common', 'PE.common'],
  learning.nodes.map((x) => x.id),
]
const tactics = ['attack', 'defend', 'exam'] as const
type Tactic = (typeof tactics)[number]
const targets = [
  'KO01',
  'KO04',
  'EN06',
  'EN04',
  'MA01',
  'PE05',
  'SC04',
  'SC05',
  'AR01',
  'MU01',
  'HI01',
  'SO01',
  'TE02',
  'ET01',
  'HO01',
  'BA01',
  'BA02',
]
const order = (id: string) => (targets.indexOf(id) === -1 ? 999 : targets.indexOf(id))

function decide(b: CombatState, t: Tactic): Command[] {
  const p = b.festival?.pending,
    rev = b.rev
  if (p)
    return [
      p.kind === 'AR07'
        ? { kind: 'PAINT', color: 'ATTACK', rev }
        : p.kind === 'HO19' || p.kind === 'HO20'
          ? { kind: 'DISCARD', uids: [], rev }
          : { kind: 'CHOOSE', uid: p.candidates[0], rev },
    ]
  if (t === 'attack') return [choose(b)]
  if (t === 'exam') {
    if (b.runConfig?.period === 20 && b.turn === 2) {
      const teacher = b.runConfig.subject
      if (teacher === 'MA' && b.festival?.paid === 4) return [{ kind: 'END_TURN', rev }]
      const actions = playOptions(b)
      const exact = actions.find((a) => {
        if (a.kind !== 'PLAY') return false
        const r = applyCommand(b, a)
        if (!r.ok) return false
        if (teacher === 'MA') return r.state.festival?.paid === 4
        const c = b.cards[a.uid]
        const role = effectiveCard(c.id, c.upgrade, undefined, b.ruleset).kind
        if (teacher === 'EN' && b.played.length === 1) return role === 'ATTACK'
        if (teacher === 'SC') return role === 'ATTACK' && !b.played.some((x) => b.cards[x]?.id === c.id)
        return false
      })
      if (exact) return [exact]
    }
    return search(b, false, 21).commands
  }
  let win = -Infinity,
    best: Command = { kind: 'END_TURN', rev }
  for (const c of playOptions(b)) {
    const r = preview(b, c)
    if (!r.ok) continue
    const value = r.dealt - 1.6 * r.loss
    if (value > win) {
      best = c
      win = value
    }
  }
  return [best]
}
export function climb08(seed: number, g: number, t: Tactic, visit?: (s: Run08) => void, via?: number) {
  const p = { ...blankProfile('simulation'), study: { ...blankStudy08(), owned: groups08[g] } }
  let s = start08(seed, 'run-' + seed, p),
    queue: Command[] = []
  const first = s.candidates[0]
  const reach: number[] = []
  let health = 0,
    upgrades = 0
  function act(): RunAction {
    const { phase, visitId } = s
    const school = { kind: 'SCHOOL', visitId } as const
    const improve = s.deck.filter((c) => canUpgrade(s, c.uid)).sort((a, b) => order(a.id) - order(b.id))[0]
    const basic = s.deck.find((c) => c.id === 'BA01' && canRemove(s, c.uid))
    switch (phase) {
      case 'ENROLL':
        return { kind: 'CHOOSE_SUBJECT', subject: s.candidates[0] }
      case 'STARTER':
        return {
          kind: 'COMMIT_COURSE',
          id: [...s.starterChoices!].sort((a, b) => order(a) - order(b))[0],
          tutorial: false,
        }
      case 'BATTLE': {
        const b = s.battle!
        if (!queue.length || b.festival?.pending) queue = decide(b, t)
        return { kind: 'COMBAT', command: queue.shift()! }
      }
      case 'REWARD': {
        const cards = s.offer!.cards,
          partner = partner05(s)
        const card =
          s.local === 1 && s.stage <= 3 && cards.includes(partner)
            ? partner
            : (targets.find((x) => cards.includes(x) && !s.deck.some((c) => c.id === x)) ?? null)
        return { kind: 'REWARD', offerId: s.offer!.id, card }
      }
      case 'RELIC':
      case 'EXAM_GIFT':
        return { kind: 'RELIC', visitId, id: s.relicOffer[0] }
      case 'VOUCHER':
      case 'MAINTENANCE':
        return improve ? { kind: 'UPGRADE', uid: improve.uid, visitId } : { kind: 'PASS', visitId }
      case 'SCHOOL': {
        const r = s.room!
        if (r.step === 'choose') {
          if (r.kind === 'infirmary' && improve && s.hp >= 68)
            return { ...school, action: 'UPGRADE', uid: improve.uid }
          if ((r.kind === 'infirmary' || r.kind === 'lunch') && s.hp < 80)
            return { ...school, action: 'HEAL' }
          if (r.kind === 'shop' && s.won >= 600 && !r.sold.includes('bread') && s.hp < 80)
            return { ...school, action: 'BUY', id: 'bread' }
          if (r.kind === 'help' && basic && r.services.includes('REMOVE'))
            return { ...school, action: 'REMOVE', uid: basic.uid }
        }
        return { ...school, action: 'LEAVE' }
      }
      case 'MAP': {
        const memo = new Map<string, number>()
        const rank = (n: Node05): number => {
          if (memo.has(n.id)) return memo.get(n.id)!
          const value =
            (n.floor === via && n.kind === 'elite'
              ? 100
              : ((
                  { elite: -20, infirmary: 12, lunch: 10, shop: 6, help: 3, unknown: 2 } as Record<
                    string,
                    number
                  >
                )[n.kind] ?? 0)) +
            Math.max(0, ...(s.graph[n.floor % 20]?.filter((x) => n.next.includes(x.id)).map(rank) ?? []))
          memo.set(n.id, value)
          return value
        }
        return { kind: 'ENTER', nodeId: nextNodes05(s).sort((a, b) => rank(b) - rank(a))[0].id }
      }
      case 'DUAL_SELECT': {
        const dual = s.dual!,
          pair = dual.subjects
        if (pair.length < 2) return { kind: 'TOGGLE_SUBJECT', subject: s.candidates[pair.length] }
        return {
          kind: 'COMMIT_DUAL',
          picks: Object.fromEntries(pair.map((k) => [k, { uid: dual.offers[k]![0].uid }])),
        }
      }
      case 'REWARD_61':
        return { kind: 'REWARD_61', offerId: s.reward61!.id, chosenUids: s.reward61!.cards.map((c) => c.uid) }
      case 'MAJOR':
        return { kind: 'MAJOR', subject: s.enrolled[0], method: 'intern', visitId }
      case 'BELL_RESERVE': {
        const card = s.deck.filter((c) => canReserve(s, c.uid)).sort((a, b) => order(a.id) - order(b.id))[0]
        return card ? { kind: 'RESERVE', visitId, uid: card.uid } : { kind: 'LEAVE', visitId }
      }
      default:
        throw Error(phase)
    }
  }
  while (s.rev < 2400) {
    visit?.(s)
    if (s.phase === 'RESULT') {
      const lp = due08(s.ledger).total
      return {
        seed,
        g,
        t,
        first,
        reach,
        health,
        upgrades,
        floor: s.floor,
        won20: s.ledger.some((e) => e.floor === 20 && e.type === 'boss'),
        win: s.result?.won ?? false,
        lp,
        cause:
          s.result && !s.result.won
            ? s.result.source === 'overheat'
              ? 'overheat'
              : s.result.source + '/' + s.result.move
            : '-',
      }
    }
    if (s.phase !== 'BATTLE') queue = []
    else if ([20, 40, 60, 80, 100].includes(s.floor) && !reach.includes(s.floor)) {
      reach.push(s.floor)
      if (s.floor === 20) {
        health = s.hp
        upgrades = s.deck.filter((c) => c.upgrade).length
      }
    }
    const a = act()
    const r = advanceRun(s, a)
    if (!r.ok || !is08(r.state))
      throw Error(JSON.stringify([seed, g, t, s.phase, s.floor, s.rev, a, r.ok ? 'ruleset' : r.error]))
    s = r.state
  }
  throw Error('command limit')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2] ?? 12)
  const results: ReturnType<typeof climb08>[] = []
  const root = 'docs/verification/v0.8.0'
  mkdirSync(root, { recursive: true })
  for (let seed = 1; seed <= n; seed++) {
    for (const g of [0, 1, 2]) for (const t of tactics) results.push(climb08(seed, g, t))
    console.log(
      'seed',
      seed,
      results
        .slice(-9)
        .map((r) => r.floor)
        .join('/'),
    )
  }
  const rows = [
    'group,strategy,seed,teacher,entryHP,upgrades,reach20,win20,reach40,reach60,reach80,reach100,graduated,floor,cause,lp',
  ]
  for (const r of results)
    rows.push(
      [
        r.g,
        r.t,
        r.seed,
        r.first,
        r.health,
        r.upgrades,
        +r.reach.includes(20),
        +r.won20,
        ...[40, 60, 80, 100].map((f) => +r.reach.includes(f)),
        +r.win,
        r.floor,
        r.cause,
        r.lp,
      ].join(','),
    )
  writeFileSync(root + '/balance.csv', rows.join('\n') + '\n')
  const report = [
    '# 자동 등반 비교',
    '',
    '각 학습 상태와 정책에 시드 1~' +
      n +
      '을 동일하게 적용했다. 첫 후보 교과와 공격 카드 위주로 고르고, 공개된 지도에서 보건실과 급식을 우선하고 사건은 지나갔다. attack은 즉시 피해, defend는 예상 손실 감소, exam은 턴별 탐색 및 20층 조건 대응을 우선했다. 중간 학습은 집중 Ⅱ와 최초 다섯 교과 일반 묶음이다. 실제 참가자 통계와 구분한다.',
    '',
    '첫 학습까지의 판 수는 시드 순서대로 잔액이 3점 이상이 된 최초 시점이다. 입장 체력과 강화 수는 20층에 도달한 판만 평균했다. [개별 판과 사인](balance.csv)',
    '',
    '| 학습 | 정책 | 교사 | 판 | 20층 | 승리 | 입장 HP | 강화 | 40층 | 60층 | 80층 | 100층 | 졸업 | 평균 LP | 첫 학습까지 |',
    '|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ]
  for (const g of [0, 1, 2])
    for (const t of tactics) {
      const rr = results.filter((x) => x.g === g && x.t === t)
      for (const k of ['전체', ...new Set(rr.map((r) => r.first))]) {
        const data = k === '전체' ? rr : rr.filter((r) => r.first === (k as Subject07))
        const at = data.filter((r) => r.health)
        let lp = 0
        const first = data.findIndex((r) => (lp += r.lp) >= 3)
        report.push(
          '| ' +
            [
              ['신규', '중간', '최대'][g],
              t,
              k,
              data.length,
              at.length,
              data.filter((r) => r.won20).length,
              ...(['health', 'upgrades'] as const).map((name) =>
                at.length ? (at.reduce((n, r) => n + r[name], 0) / at.length).toFixed(1) : '-',
              ),
              ...[40, 60, 80, 100].map((f) => data.filter((r) => r.reach.includes(f)).length),
              data.filter((r) => r.win).length,
              (data.reduce((n, r) => n + r.lp, 0) / data.length).toFixed(1),
              first < 0 ? '-' : first + 1,
            ].join(' | ') +
            ' |',
        )
      }
    }
  writeFileSync(root + '/balance.md', report.join('\n') + '\n')
}
