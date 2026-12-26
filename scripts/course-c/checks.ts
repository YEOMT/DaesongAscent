import { applyCommand, createRunBattle, playOptions, type Command, type RunCard } from '../../src/core'
import { createRun, rewardFor, rulesB, rulesC, periodSeed, type RunState } from '../../src/run'

function deck(ids: string[]): RunCard[] {
  return ids.map((id, i) => ({
    id,
    uid: 'r' + String(i + 1).padStart(3, '0'),
    upgrade: 0,
    source: i === 8 ? 1 : 'starter',
  }))
}
const cards = deck(['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03', 'SC03', 'SC02'])

export function fixedDeck(ruleset: typeof rulesB | typeof rulesC) {
  const overlap = [0, 0, 0, 0]
  const count = { starter: 0, reward: 0, both: 0, neither: 0 }
  for (let seed = 0; seed < 1000; seed++) {
    const s: RunState = {
      ...createRun(seed, 'check', ruleset),
      subject: 'SC',
      starterId: 'SC03',
      deck: cards.slice(0, -1),
    }
    const first = rewardFor(seed, 1, s).cards
    if (!first.includes('SC02')) throw Error('비교 경로가 첫 제안에 없습니다.')
    s.deck = cards
    s.rewards = [{ id: '1', period: 1, cards: first, chosen: 'SC02' }]
    const a = rewardFor(seed, 4, s).cards
    s.rewards.push({ id: '4', period: 4, cards: a, chosen: null })
    const b = rewardFor(seed, 7, s).cards
    overlap[a.filter((id) => b.includes(id)).length]++
    const battle = createRunBattle({
      deck: cards,
      subject: 'SC',
      ruleset,
      period: 4,
      encounter: 'RUSH',
      hp: 80,
      seed: periodSeed(seed, 4, 'combat'),
      ...(ruleset === rulesC ? { reservedUid: 'r009' } : {}),
    })
    const starter = battle.hand.includes('r008'),
      reward = battle.hand.includes('r009')
    if (battle.student.heat || battle.draw.length !== 4 || new Set(battle.hand).size !== 5)
      throw Error('첫 손 불변식')
    if (starter) count.starter++
    if (reward) count.reward++
    if (starter && reward) count.both++
    if (!starter && !reward) count.neither++
  }
  return { overlap, ...count }
}

export function payment(ruleset: typeof rulesB | typeof rulesC, start: number, card: 'SC04' | 'SC05') {
  let b = createRunBattle({
    deck: deck(['SC04', 'SC05', 'SC08', 'BA01', 'BA02']),
    ruleset,
    subject: 'SC',
    period: 4,
    encounter: 'RUSH',
    seed: 3,
    hp: 80,
  })
  b.student.heat = start
  const hand = b.hand.join()
  const intent = b.enemies[0].intent
  const play = (id: string) => {
    const uid = b.hand.find((u) => b.cards[u].id === id)!
    const move: Command | undefined = playOptions(b, uid).find((c) => id !== 'SC05' || c.mode === 'paid')
    if (!move) throw Error('고정 카드 카드 선택 실패 ' + id)
    const next = applyCommand(b, move)
    if (!next.ok) throw Error(next.error)
    b = next.state
  }
  play(card)
  const heat = b.student.heat
  play('SC08')
  return {
    hand,
    intent,
    start,
    card,
    heat,
    hp: b.student.hp,
    enemy: b.enemies[0].hp,
    energy: b.student.energy,
  }
}
