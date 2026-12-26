import { useState } from 'react'
import { cards, enemies, type CombatEvent, type CombatState, type Move } from '../core'
import { exportJSON, type BattleRecord } from '../persistence'
import { ChallengeLink } from './ChallengeLink'
import { DeckList, Export, Icon, Modal, Patterns } from './common'
const moves: Record<Move, string> = {
  read: '읽기',
  flip: '페이지 넘기기',
  close: '표지 덮기',
  charge: '가속',
  rush: '돌진',
  weakRush: '약한 돌진',
  fall: '넘어짐',
  follow: '뒤꿈치',
  echo: '복제',
  noise: '잡음',
}
const resources = {
  hp: '체력',
  energy: '정신력',
  block: '방어',
  amplifiable: '증폭 가능',
  dodge: '회피',
  parts: '부품',
  heat: '열',
  momentum: '기세',
  primed: '펌핑',
  runDrawUsed: '셔틀런 뽑기 사용',
  maxHp: '최대 체력',
}
function logLine(e: CombatEvent, state: CombatState) {
  const name = (id: string) =>
    id === 'student' ? '학생' : enemies[state.enemies.find((x) => x.instanceId === id)!.id].name
  switch (e.type) {
    case 'CARD_PLAYED':
      return (
        <b>
          {cards[e.cardId].name} {e.spend !== undefined ? ' · 소비 ' + e.spend : ''}
        </b>
      )
    case 'DAMAGE':
      return (
        <span>
          {name(e.target)} {e.hit}타 · 원피해 {e.raw} ({e.base}+{e.bonus}) × 조건 {e.condition} × 펌핑{' '}
          {e.multiplier} · 방해 −{e.disrupted} · {e.dodged ? '회피' : '막음 ' + e.blocked} · 실제 {e.damage} ·
          과잉 {e.overkill} · 체력 {e.hpBefore} → {e.hpAfter}
        </span>
      )
    case 'ACTOR_DEFEATED':
      return <b>{name(e.target)} 전투 불능</b>
    case 'BATTLE_ENDED':
      return <b>{e.phase === 'WON' ? '승리' : '패배'}</b>
    case 'ENEMY_ACTED':
      return (
        <b>
          {name(e.source)} · {moves[e.move]}
          {e.cancelled ? ' 취소' : ''}
        </b>
      )
    case 'INTENT_CHANGED':
      return (
        name(e.target) + ' · ' + (e.after ? moves[e.after] : '행동 종료') + (e.disrupted ? ' 방해됨' : '')
      )
    case 'BLOCK_GAINED':
      return name(e.target) + ' 방어 +' + e.amount
    case 'SHUFFLE':
      return e.count + '장 다시 섞기'
    case 'DRAW':
      return cards[state.cards[e.uid].id].name + ' 뽑기'
    case 'TURN_CHANGED':
      return <h3>{e.after}턴</h3>
    case 'RESOURCE_CHANGED':
      return (
        name(e.target) +
        ' ' +
        resources[e.resource] +
        (e.resource === 'hp' ? ' 지불' : '') +
        ' ' +
        Number(e.before) +
        ' → ' +
        Number(e.after)
      )
  }
}
function Piles({ s }: { s: CombatState }) {
  const names = { draw: '뽑기', discard: '버림', exhaust: '소멸', hand: '손패', deck: '덱 원형' }
  type Name = keyof typeof names
  const [current, set] = useState<Name>('draw')
  return (
    <>
      <div className="row wrap">
        {(Object.keys(names) as Name[]).map((k) => (
          <button key={k} aria-pressed={current === k} onClick={() => set(k)}>
            {names[k]} {k !== 'deck' && s[k].length}
          </button>
        ))}
      </div>
      {current === 'deck' ? (
        <DeckList deck={s.config.deck} />
      ) : (
        <>
          <p>
            {current === 'draw'
              ? '이름순으로 표시합니다. 뽑는 순서는 비공개입니다.'
              : '첫 장부터 실제 순서대로 표시합니다.'}
          </p>
          {!s[current].length ? (
            <p>비어 있습니다.</p>
          ) : (
            <ul className="list">
              {(current === 'draw'
                ? [...s.draw].sort((a, b) =>
                    cards[s.cards[a].id].name.localeCompare(cards[s.cards[b].id].name, 'ko'),
                  )
                : s[current]
              ).map((uid) => {
                const card = cards[s.cards[uid].id]
                return (
                  <li key={uid}>
                    <b>{card.name}</b> · 정신력 {card.cost} · {uid}
                    <div>{card.text}</div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </>
  )
}
export type Detail = 'piles' | 'log' | 'enemy'
export function Details({ kind, record, close }: { kind: Detail; record: BattleRecord; close: () => void }) {
  const titles = { piles: '카드 더미', log: '전투 기록', enemy: '적의 행동 순서' }
  return (
    <Modal title={titles[kind]} close={close}>
      {kind === 'enemy' ? (
        <Patterns encounter={record.config.encounter} />
      ) : kind === 'piles' ? (
        <Piles s={record.state} />
      ) : (
        <>
          <p>
            시드 {record.config.seed} · {record.commands.length}회 행동
          </p>
          <ChallengeLink config={record.config} />
          <Export data={exportJSON(record)} />
          <div className="history">
            <h3>1턴</h3>
            {record.events.map((e, i) => {
              const line = logLine(e, record.state)
              return line ? <div key={i}>{line}</div> : null
            })}
          </div>
        </>
      )}
    </Modal>
  )
}
export function Result({
  record,
  retry,
  home,
  log,
}: {
  record: BattleRecord
  retry: () => void
  home: () => void
  log: () => void
}) {
  const won = record.state.phase === 'WON'
  return (
    <div className="result" data-testid="result">
      <section className="paper">
        <Icon name={won ? 'star' : 'retry'} fill={won ? '#ffcd44' : 'none'} size={50} />
        <h1>{won ? '전투 승리' : '전투 패배'}</h1>
        <p>
          {record.state.turn}턴 · 시드 {record.config.seed}
        </p>
        <div className="stats">
          {[
            ['받은 피해', record.stats.damageTaken],
            ['최대 한 타', record.stats.maxHit],
            ['사용 카드', record.stats.cardsPlayed],
          ].map(([k, v]) => (
            <div key={k}>
              {k}
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <button data-testid="retry" className="primary" onClick={retry}>
          <Icon name="retry" />
          같은 조건으로 재도전
        </button>
        <div className="row">
          <button data-testid="home" onClick={home}>
            전투실로
          </button>
          <button data-testid="log" onClick={log}>
            전투 기록
          </button>
        </div>
      </section>
    </div>
  )
}
