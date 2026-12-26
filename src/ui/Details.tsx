import { runRulesetB, intentHelp, type Subject } from '../core'
import { useState } from 'react'
import { cards, enemies, intentInfo, type CombatEvent, type CombatState, type Move } from '../core'
import { exportJSON, type BattleRecord } from '../persistence'
import { ChallengeLink } from './ChallengeLink'
import { exportRun, type RunState } from '../run'
import { CardInfo, Exam } from './CardInfo'
import { label, deckNames, Export, Icon, Modal, Patterns } from './common'
export const moves: Record<Move, string> = {
  read: '읽기',
  flip: '페이지 넘기기',
  close: '표지 덮기',
  charge: '가속',
  rush: '돌진',
  weakRush: '약한 돌진',
  fall: '넘어짐',
  follow: '뒤꿈치',
  echo: '복제',
  example: '예문',
  return: '고쳐쓰기',
  writing: '영작',
  noise: '잡음',
  burst: '울림',
  loud: '과출력',
  preheat: '예열',
  switch: '종류 바꾸기',
  explosion: '폭발',
  assemble: '조립',
  weld: '용접',
  drop: '낙하',
  jump: '도움닫기',
  spike: '스파이크',
  land: '착지',
}
const resources = {
  plays: '직접 사용',
  attacks: '공격 횟수',
  lastLoss: '직전 손실',
  report: '재실험 준비',
  nextBlock: '예약 방어',
  attackLocked: '공격 종료',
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
  const modern = state.ruleset === runRulesetB
  const name = (id: string) =>
    id === 'student' ? '학생' : enemies[state.enemies.find((x) => x.instanceId === id)?.id ?? 'stand'].name
  switch (e.type) {
    case 'OPENING_CHANGED':
      return name(e.target) + ' 빈틈 ' + e.before + ' → ' + e.after + '턴'
    case 'REVISION':
      return '기록 ' + e.amount + (e.success ? ' 반환 성공' : ' 반환 실패')
    case 'HELD':
      return cards[state.cards[e.uid].id].name + (e.active ? ' 보류' : ' 보류 종료')
    case 'PROCESSED':
      return cards[state.cards[e.uid].id].name + ' 가공 +' + e.amount
    case 'BELL':
      return '시간 압박 +' + e.amount
    case 'LINK_CANCELLED':
      return '복제 취소 · ' + (e.reason === 'stopped' ? '돌진 차단' : '원본 쓰러짐')
    case 'LANDING':
      return e.amount ? '착지 ' + e.amount : '착지 취소'
    case 'STAND_CHANGED':
      return '지지대 내구 ' + e.before + ' → ' + e.after
    case 'DEVICE_CHANGED':
      return '장치 ' + e.before + ' → ' + e.after
    case 'BEAKER_CHANGED':
      return '교사 비커 ' + e.before + ' → ' + e.after
    case 'CHARGE_CHANGED':
      return '가속 ' + e.after + '/' + e.threshold
    case 'CARD_PLAYED':
      return (
        <b>
          {cards[e.cardId].name}
          {e.upgrade ? '+' : ''}
          {e.mode === 'convert' ? ' · 공격 전환' : e.mode === 'keep' ? ' · 방어 유지' : ''}{' '}
          {e.mode === 'paid'
            ? '지불'
            : e.mode === 'free'
              ? '무료'
              : e.mode === 'process'
                ? '가공'
                : e.mode === 'store'
                  ? '저장'
                  : ''}
          {e.targetUid && ' · ' + cards[state.cards[e.targetUid].id].name}
          {e.spend !== undefined ? ' · 소비 ' + e.spend : ''}
        </b>
      )
    case 'NOTE_CHANGED':
      return e.cycle + '주기 · 기록 ' + e.before + ' → ' + e.after
    case 'PREPARED':
      return cards[e.cardId].name + ' 준비 · ' + e.amount
    case 'TRIGGERED':
      return e.cause === 'return'
        ? e.cycle + '주기 · 기록 반환'
        : e.cause === 'counter'
          ? '빈칸 추론 · 반격'
          : e.cardId
            ? cards[e.cardId].name + ' · 자동 발동'
            : '시험 범위 밖 숙어 · 예약 발동'
    case 'DAMAGE':
      return (
        <span>
          {name(e.target)} {e.hit}타 · 원피해 {e.raw} ({e.base}+{e.bonus}) × 조건 {e.condition} × 펌핑{' '}
          {e.multiplier} ·{' '}
          {modern
            ? e.direct
              ? '빈틈 전 ' + e.beforeOpening + ' → ' + e.raw
              : '자동 또는 적 행동'
            : '방해 −' + e.disrupted}{' '}
          · {e.dodged ? '회피' : '막음 ' + e.blocked} · 실제 {e.damage} · 과잉 {e.overkill} · 체력{' '}
          {e.hpBefore} → {e.hpAfter}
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
      <p>
        {current === 'draw'
          ? '이름순으로 표시합니다. 뽑는 순서는 비공개입니다.'
          : current === 'deck'
            ? '전투 시작 시 구성입니다.'
            : '첫 장부터 실제 순서대로 표시합니다.'}
      </p>
      <ul className="list">
        {(current === 'deck'
          ? Object.keys(s.cards)
          : current === 'draw'
            ? [...s.draw].sort((a, b) =>
                cards[s.cards[a].id].name.localeCompare(cards[s.cards[b].id].name, 'ko'),
              )
            : s[current]
        ).map((uid) => {
          const { id, upgrade } = s.cards[uid]
          return (
            <li key={uid}>
              <details>
                <summary>
                  {cards[id].name}
                  {upgrade ? '+' : ''} · {uid}
                </summary>
                <CardInfo {...{ id, s, uid, upgrade }} />
              </details>
            </li>
          )
        })}
        {current !== 'deck' && !s[current].length && <li>비어 있습니다.</li>}
      </ul>
    </>
  )
}
export type Detail = 'piles' | 'log' | 'enemy' | { uid: string }
export function Details({
  kind,
  s,
  record,
  run,
  close,
}: {
  kind: Detail
  s: CombatState
  record?: BattleRecord
  run?: RunState
  close: () => void
}) {
  if (typeof kind !== 'string') {
    const { id, upgrade } = s.cards[kind.uid]
    return (
      <Modal title={cards[id].name + (upgrade ? ' +' : '')} close={close}>
        <CardInfo id={id} upgrade={upgrade} uid={kind.uid} s={s} />
      </Modal>
    )
  }
  const titles = { piles: '카드 더미', log: '전투 기록', enemy: '적의 행동 순서' }
  return (
    <Modal title={titles[kind]} close={close}>
      {kind === 'enemy' ? (
        <>
          {s.enemies
            .filter((e) => e.hp)
            .map((e) => (
              <p key={e.instanceId}>
                <b>{enemies[e.id].name}</b> · 이번 행동 {intentInfo(s, e).label}
              </p>
            ))}
          {s.ruleset === runRulesetB ? (
            <>
              {s.enemies
                .filter((e) => e.hp)
                .map((e) => {
                  const h = intentHelp(s, e)
                  return (
                    <p key={e.instanceId}>
                      {h.text} {h.detail}
                    </p>
                  )
                })}
              {s.config.encounter === 'EXAM' ? (
                <Exam course={s.config.deck as Subject} />
              ) : (
                <p>
                  {s.config.encounter === 'BOOK'
                    ? '읽기 7 → 방어 10 → 페이지 넘기기 4×2. 방어를 챙기거나 표지 덮기 전에 공격하세요.'
                    : s.config.encounter === 'NOISE'
                      ? '잡음 6 → 울림 6×2 → 과출력 16. 회피는 한 타만 막아요. 방어나 선제공격도 준비하세요.'
                      : '가속 → 돌진 20 또는 10 → 뒤꿈치 8. 가속 중 체력을 ' +
                        (s.config.encounter === 'BROADCAST'
                          ? '18 깎으면 돌진이 약해집니다. 잡음 5 대신 돌진 피해가 통할 때만 절반 위력으로 복제합니다.'
                          : '14 깎으면 돌진이 약해집니다.') +
                        ' 돌진을 막거나 피하면 뒤꿈치가 취소됩니다.'}
                </p>
              )}
            </>
          ) : s.config.encounter === 'EXAM' ? (
            <Exam />
          ) : (
            <Patterns encounter={s.config.encounter} />
          )}
        </>
      ) : kind === 'piles' ? (
        <Piles s={s} />
      ) : (
        <>
          <p>
            {label} · {deckNames[s.config.deck]} 덱 · 시드 {run?.seed ?? s.config.seed} · {s.rev}회 행동
          </p>
          <p>학생 / {s.enemies.map((e) => enemies[e.id].name).join(' · ')}</p>
          {record && (
            <>
              <ChallengeLink config={record.config} />
              <Export data={exportJSON(record)} />
            </>
          )}
          {run && <Export data={exportRun(run)} run />}
          <div className="history">
            <h3>1턴</h3>
            {(record?.events ?? run?.events ?? []).map((e, i) => {
              const line = logLine(e, s)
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
