import { play, type Trial } from './run'
import type { Subject } from '../../src/run'

function compare(starter: string, seed: number, kind: Trial['kind'], route: Trial['route']) {
  const hand: Record<string, string> = {}
  const actions: Record<string, string[]> = {}
  const { s, m } = play(
    { subject: starter.slice(0, 2) as Subject, starter, kind, route },
    seed,
    (state, action) => {
      if (action.kind !== 'COMBAT') return
      const b = state.battle!,
        p = state.period
      const key = p + '.' + b.turn
      const names = b.hand.map((uid) => b.cards[uid].id)
      if (!hand[key]) hand[key] = names.join(' ')
      const c = action.command
      if (c.kind === 'END_TURN' || c.kind === 'EXCHANGE') return
      const id = b.cards[c.uid].id
      const arg = c.kind === 'HOLD' ? '보류' : (c.mode ?? c.spend)
      const target = c.kind === 'PLAY' && c.targetUid ? ' → ' + b.cards[c.targetUid].id : ''
      ;(actions[key] ??= []).push(id + (arg === undefined ? '' : '(' + arg + target + ')'))
    },
  )
  return {
    starter,
    seed,
    kind,
    route: s.route,
    hp: s.hp,
    turns: s.stats.turns,
    first: s.rewards.map((x) => x.chosen ?? '거절').join(' '),
    m,
    hand,
    actions,
  }
}

export function paired() {
  const output = [
    '# 재검 시드의 손패와 실제 순서',
    '',
    '아래 판들은 본 분석의 같은 시드를 다시 실행한 사례다. 최초 2턴에 첫 보상을 쓰지 않고 이긴 판, 기술 과목의 보상 선택 및 탐색 예산이 달라진 판, 체육 시험의 조기 승리를 따로 볼 수 있다. 통계 분모에 다시 넣지 않았다. 첫 손에는 턴 중 추가한 카드가 빠져 있으므로 실제 사용 목록에 다른 카드가 보일 수 있다.',
    '',
  ]
  function show(
    starter: string,
    seed: number,
    kind: Trial['kind'],
    route: Trial['route'],
    periods: number[],
  ) {
    const d = compare(starter, seed, kind, route)
    output.push(
      '## ' + [starter, '시드 ' + seed, kind, d.route].join(' · '),
      '',
      '수령 ' +
        d.first +
        ' · 종료 HP ' +
        d.hp +
        ' · 총 ' +
        d.turns +
        '턴 · 피해 ' +
        (d.m.totals.damage ?? 0) +
        ' · 지불 ' +
        (d.m.totals.paid ?? 0) +
        ' · 회복 ' +
        (d.m.totals.healed ?? 0),
      '',
      '| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |',
      '|---|---|---|',
    )
    for (const [k, hand] of Object.entries(d.hand))
      if (periods.includes(Number(k.split('.')[0])))
        output.push('| ' + k + ' | ' + hand + ' | ' + (d.actions[k]?.join(' → ') ?? '바로 턴 종료') + ' |')
    output.push('')
  }
  for (const id of ['EN06', 'TE01', 'TE02', 'TE03']) show(id, id === 'TE01' ? 10 : 1, 'live', 'NOISE', [4])
  for (const k of ['selective', 'decline', 'tech32', 'tech160'] as const)
    show('TE01', 0, k, 'BROADCAST', [4, 20])
  for (const k of ['selective', 'decline'] as const) show('SC05', 0, k, 'BROADCAST', [4, 20])
  show('PE06', 0, 'live', 'NOISE', [20])
  return output.join('\n')
}
