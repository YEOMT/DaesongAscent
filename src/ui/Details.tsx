import type { Aim } from './gesture'
import terms from './v072/terms072.json'
import {
  isCourseRuleset,
  actionName,
  amounts,
  regularNames,
  advancedStatus,
  isBuildRuleset,
  isAscentRuleset,
  type Subject,
} from '../core'
import { Effect, EffectText, resolved, strike, tone } from './Effects'
import { intentCopy, following } from './IntentCopy'
import { useState } from 'react'
import { Card041 } from './Card041'
import { CardArt } from './CardArt'
import { cardUI, cardName, relicName, displayCopy } from './catalog041'
import { battleCard, enemies, type CombatEvent, type CombatState } from '../core'
import { exportJSON, type BattleRecord } from '../persistence'
import { ChallengeLink } from './ChallengeLink'
import { exportRun, type RunState } from '../run'
import { CardInfo, Exam } from './CardInfo'
import { label, deckNames, Export, Icon, Modal, Patterns } from './common'
import { labels as moves } from '../core/intent'
import { isVisitorId } from '../content/visitors'
export { moves }
const resources = {
  forcedComeback: '작전 시간',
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
function recordedHits(events: readonly CombatEvent[], from: number) {
  const hits: number[] = []
  for (const e of events.slice(from + 1)) {
    if (e.type === 'ENEMY_ACTED' || e.type === 'TURN_CHANGED') break
    if (e.type === 'DAMAGE' && e.target === 'student' && e.move) hits.push(e.raw)
  }
  return hits
}
export function lastBlow(events: readonly CombatEvent[]) {
  const fatal = events.findLast(
    (e) => e.type === 'RESOURCE_CHANGED' && e.source === 'overheat' && e.resource === 'hp' && e.after === 0,
  )
  if (fatal?.type === 'RESOURCE_CHANGED') return ' · 잔열로 체력 −' + fatal.before
  const index = events.findLastIndex((e) => e.type === 'ENEMY_ACTED')
  if (index < 0) return ''
  const hits = recordedHits(events, index)
  return hits.length ? ' · ' + amounts(hits) + ' 피해' : ''
}
function logLine(e: CombatEvent, state: CombatState, events: readonly CombatEvent[], index: number) {
  const modern = isCourseRuleset(state.ruleset)
  const name = (id: string) =>
    id === 'student'
      ? '학생'
      : enemies[
          state.enemies.find((x) => x.instanceId === id)?.id ??
            (state.config.encounter === 'M02' && id === 'e1' ? 'candy' : 'stand')
        ].name
  const named = (uid: string, up = !!state.cards[uid].upgrade) =>
    cardName(state.cards[uid].id, state.ruleset, up)
  switch (e.type) {
    case 'CARD_MOVED':
      if (e.to === 'confiscated' || e.from === 'confiscated')
        return (
          <>
            {named(e.uid)} ·{' '}
            {e.to === 'confiscated' ? (
              <Effect kind="control">압수 1턴</Effect>
            ) : (
              <Effect kind="flow">버림 더미로 반환</Effect>
            )}
          </>
        )
      break
    case 'RED_LINE':
      return named(e.uid) + (e.active ? ' · 빨간 줄' : ' · 빨간 줄 해제')
    case 'SPLIT':
      return '두 조각으로 분열 · 초과 피해 ' + e.overkill
    case 'DUST':
      return e.status === 'cancelled' ? '먼지 취소' : e.status === 'applied' ? '이번 뽑기 −1' : '먼지 예약'
    case 'OPENING_CHANGED':
      return (
        <>
          {name(e.target)}{' '}
          <Effect kind="debuff">
            빈틈 {e.before} → {e.after}턴
          </Effect>
        </>
      )
    case 'REVISION':
      return '기록 ' + e.amount + (e.success ? ' 반환 성공' : ' 반환 실패')
    case 'HELD':
      return named(e.uid) + (e.active ? ' 보류' : ' 보류 종료')
    case 'PROCESSED':
      return named(e.uid) + ' 가공 +' + e.amount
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
    case 'ADVANCED':
      if (state.festival && ['CROSS', 'SERIES', 'PAINT', 'DISCOUNT', 'SHEETS', 'ECHO'].includes(e.effect)) {
        if (e.effect === 'CROSS') return '시험지에 취소선'
        if (e.effect === 'PAINT') return '밑색 변경'
        if (e.effect === 'ECHO') return e.amount ? '연결' : '연결 끊김'
        return (e.effect === 'SERIES' ? '수열 ' : e.effect === 'SHEETS' ? '종이 ' : '할인 ') + (e.amount ?? 0)
      }
      return (
        <b>
          {relicName(e.effect, state.ruleset)}
          {e.amount !== undefined && ' · ' + e.amount}
        </b>
      )
    case 'CARD_PLAYED':
      return (
        <b>
          {named(e.uid, isBuildRuleset(state.ruleset) && !!e.upgrade)}
          {!isBuildRuleset(state.ruleset) && e.upgrade ? '+' : ''} →{' '}
          {e.targetUid ? named(e.targetUid) : e.target === 'all' ? '모든 적' : name(e.target)}
          {e.waive && <Effect kind="pay"> · 체력 면제</Effect>}
          {e.mode === 'attack'
            ? ' · 공격'
            : e.mode === 'evade'
              ? ' · 한 타 감소'
              : e.mode === 'boost'
                ? ' · 추가 피해'
                : e.mode === 'heal'
                  ? ' · 회복'
                  : ''}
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
          {e.spend !== undefined && (
            <Effect kind="resource">
              {' '}
              · {e.cardId.startsWith('SC') ? '열' : '부품'} {e.spend} 소비
            </Effect>
          )}
        </b>
      )
    case 'NOTE_CHANGED':
      return e.cycle + '주기 · 기록 ' + e.before + ' → ' + e.after
    case 'PREPARED':
      return cardName(e.cardId, state.ruleset) + ' 준비 · ' + e.amount
    case 'TRIGGERED':
      if (e.cause === 'poison')
        return (
          <Effect kind="dot">
            {state.ruleset === 'run-0.9.3' || state.ruleset === 'run-0.9.4' ? '쇠퇴' : '독'}
          </Effect>
        )
      if (e.cause === 'resonance') return '마지막 종 · 공명'
      return e.cause === 'return'
        ? e.cycle + '주기 · 기록 반환'
        : e.cause === 'counter'
          ? (e.cardId ? cardName(e.cardId, state.ruleset) : '빈칸 추론') + ' · 반격'
          : e.cardId
            ? cardName(e.cardId, state.ruleset) + ' · 자동 발동'
            : cardName('EN08', state.ruleset) + ' · 예약 발동'
    case 'DAMAGE':
      return (
        <span>
          {e.cause === 'poison' && (
            <Effect kind="dot">
              {state.ruleset === 'run-0.9.3' || state.ruleset === 'run-0.9.4' ? '쇠퇴 ' : '독 '}
            </Effect>
          )}
          {e.cause === 'resonance' && '공명 · '}
          {e.cause === 'burn' && <Effect kind="dot">화상 </Effect>}
          {e.cause === 'scrap' && '직접 버리기 · '}
          {e.relicId && relicName(e.relicId, state.ruleset) + ' · '}
          {e.cause === 'machine' && cardName('TE12', state.ruleset) + ' · '}
          {name(e.target)} {e.hit}타 ·{' '}
          <Effect kind={e.cause === 'burn' || e.cause === 'poison' ? 'dot' : e.raw ? 'hit' : 'quiet'}>
            원피해 {e.raw}
          </Effect>
          {e.bonus !== 0 && (
            <>
              {' '}
              ({e.base}+{e.bonus})
            </>
          )}
          {e.condition > 1 && (
            <>
              {' '}
              · <Effect kind="hit">조건 ×{e.condition}</Effect>
            </>
          )}
          {e.multiplier > 1 && (
            <>
              {' '}
              · <Effect kind="hit">펌핑 ×{e.multiplier}</Effect>
            </>
          )}
          {e.opening && e.opening > 1 ? (
            <>
              <Effect kind="debuff"> 빈틈</Effect> {e.beforeOpening} → {e.raw}
            </>
          ) : null}
          {!modern && e.disrupted > 0 && <Effect kind="debuff"> 방해 −{e.disrupted}</Effect>}
          {' · '}
          <EffectText parts={resolved(e)} />
          {e.overkill > 0 && <> · 초과 {e.overkill}</>} · 체력 {e.hpBefore} → {e.hpAfter}
        </span>
      )
    case 'ACTOR_DEFEATED':
      return <b>{name(e.target)} 전투 불능</b>
    case 'BATTLE_ENDED':
      return <b>{e.phase === 'WON' ? '승리' : '패배'}</b>
    case 'ENEMY_ACTED': {
      const hits = recordedHits(events, index)
      return (
        <b>
          {name(e.source)}
          {!state.festival && ' · 「' + actionName(state.ruleset, e.move) + '」'}
          {e.cancelled ? (
            ' 취소'
          ) : hits.length ? (
            <>
              {' · '}
              <EffectText parts={[strike(hits)]} />
            </>
          ) : null}
        </b>
      )
    }
    case 'INTENT_CHANGED':
      if (state.festival) return null
      return (
        name(e.target) +
        ' · ' +
        (e.after ? '「' + actionName(state.ruleset, e.after) + '」' : '행동 종료') +
        (e.disrupted ? ' 방해됨' : '')
      )
    case 'BLOCK_GAINED':
      return (
        <>
          {name(e.target)} <Effect kind="guard">방어 +{e.amount}</Effect>
        </>
      )
    case 'SHUFFLE':
      return e.count + '장 다시 섞기'
    case 'DRAW':
      return named(e.uid) + ' 뽑기'
    case 'TURN_CHANGED':
      return <h3>{e.after}턴</h3>
    case 'RESOURCE_CHANGED': {
      const delta = Number(e.after) - Number(e.before)
      const kind =
        e.resource === 'hp'
          ? delta > 0
            ? 'heal'
            : 'pay'
          : e.resource === 'block' || e.resource === 'nextBlock'
            ? 'guard'
            : tone(e.resource)
      return (
        <>
          {name(e.target)}{' '}
          <Effect kind={kind}>
            {e.source === 'overheat' ? '과열 · ' : e.source === 'cooling' ? '자연 냉각 · ' : ''}
            {resources[e.resource]}{' '}
            {e.resource === 'hp'
              ? Math.abs(delta) + (delta > 0 ? ' 회복' : e.source === 'overheat' ? ' 손실' : ' 지불')
              : ''}{' '}
            {Number(e.before)} → {Number(e.after)}
          </Effect>
        </>
      )
    }
  }
}
function Piles({ s, initial }: { s: CombatState; initial: 'draw' | 'discard' }) {
  const names = { ...terms.zones, deck: '전체 카드' }
  type Name = keyof typeof names
  const [current, set] = useState<Name>(initial)
  return (
    <>
      <div className="row wrap">
        {(Object.keys(names) as Name[]).map((k) => (
          <button key={k} aria-pressed={current === k} onClick={() => set(k)}>
            {names[k]} {k === 'deck' ? Object.keys(s.cards).length : s[k].length}
          </button>
        ))}
      </div>
      <p>
        {current === 'draw'
          ? '이름순 · 뽑는 순서와 달라요'
          : current === 'deck'
            ? '이번 전투에서 생긴 임시 카드도 포함해요.'
            : '첫 장부터 실제 순서대로 표시합니다.'}
      </p>
      {s.confiscated?.map((uid) => (
        <p key={uid}>{cardName(s.cards[uid].id, s.ruleset, s.cards[uid].upgrade)} · 압수 1턴</p>
      ))}
      <ul className="list">
        {(current === 'deck'
          ? Object.keys(s.cards)
          : current === 'draw'
            ? [...s.draw].sort((a, b) =>
                cardName(s.cards[a].id, s.ruleset).localeCompare(cardName(s.cards[b].id, s.ruleset), 'ko'),
              )
            : s[current]
        ).map((uid) => {
          const { id, upgrade, temporaryUpgrade, processed } = s.cards[uid]
          return (
            <li key={uid}>
              <details>
                <summary>
                  <span className="pile041">
                    {isBuildRuleset(s.ruleset) && cardUI[id] ? (
                      <Card041
                        id={id}
                        uid={uid}
                        ruleset={s.ruleset}
                        upgrade={upgrade}
                        processed={processed}
                        temporaryUpgrade={temporaryUpgrade}
                        size="mini"
                      />
                    ) : (
                      <CardArt id={id} upgrade={upgrade} ruleset={s.ruleset} />
                    )}
                  </span>
                  {cardName(id, s.ruleset, !!(upgrade || temporaryUpgrade))} ·{' '}
                  {cardUI[id]?.subject ?? (isAscentRuleset(s.ruleset) ? '상태 카드' : '오염')} · 정신력{' '}
                  {battleCard(s, uid).cost}
                  {s.cards[uid].processed
                    ? ' · 가공' + (isBuildRuleset(s.ruleset) ? ' +' + s.cards[uid].processed : '')
                    : ''}
                  {s.enemies.some((e) => e.id === 'paper' && e.marked === uid) ? ' · 빨간 줄' : ''}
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
export type Detail = 'piles' | 'discard' | 'log' | 'enemy' | { uid: string }
export function Details({
  kind,
  aim,
  review,
  s,
  record,
  run,
  close,
}: {
  review?: boolean
  aim?: Aim
  kind: Detail
  s: CombatState
  record?: BattleRecord
  run?: RunState
  close: () => void
}) {
  if (typeof kind !== 'string') {
    const { id, upgrade, temporaryUpgrade } = s.cards[kind.uid]
    return (
      <Modal title={cardName(id, s.ruleset, !!(upgrade || temporaryUpgrade))} close={close}>
        <CardInfo id={id} upgrade={upgrade} uid={kind.uid} s={s} aim={aim} />
      </Modal>
    )
  }
  if (kind === 'enemy' && isAscentRuleset(s.ruleset)) return null
  const titles = { piles: '카드 더미', discard: '카드 더미', log: '전투 기록', enemy: '적의 행동 순서' }
  return (
    <Modal title={titles[kind]} close={close}>
      {kind === 'enemy' ? (
        <>
          {advancedStatus(s).length > 0 && (
            <section>
              <h3>이번 전투 효과</h3>
              {advancedStatus(s).map((line) => (
                <p key={line}>{isBuildRuleset(s.ruleset) ? displayCopy(line) : line}</p>
              ))}
            </section>
          )}
          {s.enemies
            .filter((e) => e.hp)
            .map((e) => {
              const { h, p, effects, warning } = intentCopy(s, e)
              const next = following(s, p)
              return (
                <section key={e.instanceId}>
                  <h3>{enemies[e.id].name}</h3>

                  <p>
                    이번 행동 <b>「{h.action}」</b> <EffectText parts={effects} />
                  </p>
                  {warning.length > 0 && (
                    <p>
                      <EffectText parts={warning} />
                    </p>
                  )}
                  {next.length > 0 && (
                    <p>
                      <EffectText parts={next} />
                    </p>
                  )}
                  {(h.text || h.detail) && (
                    <p>
                      {h.text} {h.detail}
                    </p>
                  )}
                </section>
              )
            })}
          {s.config.encounter === 'EXAM' ? (
            <Exam
              advanced={s.runConfig?.period === 40}
              course={isCourseRuleset(s.ruleset) ? (s.config.deck as Subject) : undefined}
            />
          ) : !isCourseRuleset(s.ruleset) ||
            s.config.encounter in regularNames ||
            s.config.encounter === 'BOOK' ||
            isVisitorId(s.enemies[0].id) ? (
            <Patterns encounter={s.config.encounter} compact />
          ) : s.config.encounter === 'NOISE' ? (
            <p>
              {moves.noise} 6 피해 → {moves.burst} 6×2 피해 → {moves.loud} 16 피해
            </p>
          ) : (
            <p>
              가속 → 돌진 20 또는 10 피해 → {moves.follow} 8 피해. 가속 중 체력을{' '}
              {s.config.encounter === 'BROADCAST'
                ? '18 깎으면 돌진이 약해집니다. 잡음 대신 돌진 피해가 통할 때만 절반 위력으로 복제합니다.'
                : '14 깎으면 돌진이 약해집니다.'}{' '}
              돌진을 막거나 피하면 뒤꿈치 찍기가 취소됩니다.
            </p>
          )}
        </>
      ) : kind === 'piles' || kind === 'discard' ? (
        <Piles key={kind} s={s} initial={kind === 'discard' ? 'discard' : 'draw'} />
      ) : (
        <>
          <h3>
            {s.enemies.map((e) => enemies[e.id].name).join(' · ')} · {s.turn}턴
          </h3>
          <details className="preferences072">
            <summary data-testid="battle-meta">기록 상세</summary>
            <p>
              {label} · {deckNames[s.config.deck]} 덱 · 시드 {run?.seed ?? s.config.seed} · {s.rev}회 행동
            </p>
            {record && !review && <Export data={exportJSON(record)} />}
            {run && <Export data={exportRun(run)} run />}
          </details>
          {record && !review && <ChallengeLink config={record.config} />}
          <div className="history">
            <h3>1턴</h3>
            {(record?.events ?? run?.events ?? []).map((e, i, events) => {
              const line = logLine(e, s, events, i)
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
          {record.state.enemies.map((e) => enemies[e.id].name).join(' · ')} · {record.state.turn}턴
          {!won && <Effect kind="hit">{lastBlow(record.events)}</Effect>}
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
          {record.config.lab ? '같은 조건으로 재도전' : '새 전투'}
        </button>
        <div className="row">
          <button data-testid="home" onClick={home}>
            전투 연습실로
          </button>
          <button data-testid="log" onClick={log}>
            전투 기록
          </button>
        </div>
      </section>
    </div>
  )
}
