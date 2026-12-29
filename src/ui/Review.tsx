import { useState } from 'react'
import { CardCopy } from './CardCopy'
import { createReview, effectiveCard, isAscentRuleset, runRuleset07, type RunCard } from '../core'
import { activeBindings091 } from '../run/gifts091'
import { is091, is07, isTermRun, isProfileRun, isPageRun, type RunState } from '../run'
import { cardUI, cardName, targetName } from './catalog041'
import { Card041 } from './Card041'
import type { SettingsProps } from '../app/preferences'
import { createRecord } from '../persistence'
import { Battle } from './Battle'
import { CardArt } from './CardArt'

// Classroom previews have no combat state. Show the physical card's
// printed cost for this ruleset, never a spent or discounted battle cost.
export function PrintedCard({ card, ruleset }: { card: RunCard; ruleset: string }) {
  const subject = cardUI[card.id]?.subject ?? (isAscentRuleset(ruleset) ? '상태 카드' : '오염')
  const c = effectiveCard(card.id, card.upgrade, undefined, ruleset)
  return (
    <span className="printed-card">
      {subject} · {card.upgrade ? '강화 · ' : ''}
      {card.type === 'pollution' && ['CRAMP', 'BLANK'].includes(card.id) ? '사용 불가' : '정신력 ' + c.cost}
    </span>
  )
}

// Miniature portraits are decorative. Read the same information in the row.
export function CardMeta({ card }: { card: RunCard }) {
  const info = cardUI[card.id]
  if (!info) return null
  const cost = effectiveCard(card.id, card.upgrade, undefined, runRuleset07).cost
  return (
    <span className="sr">
      {' '}
      · {info.rarity} · {card.upgrade ? '강화 · ' : ''}
      {info.subject} · {info.role} · {targetName(info.target)} · 정신력 {cost}
    </span>
  )
}

// Instance identity belongs to the command and option value, never the display name.
export function copyLabel(_deck: RunCard[], card: RunCard, ruleset?: string) {
  return cardName(card.id, ruleset, card.upgrade)
}

// Both selections use physical cards. Review never holds a reference to the run's save callback.
export function Pair({ run, start }: { run: RunState; start: (a: string, b?: string) => void }) {
  const deck = run.deck.filter((c) => !c.temporary)
  const last =
    [...deck].reverse().find((c) => typeof c.source === 'number' && c.type !== 'pollution') ??
    deck.find((c) => !c.id.startsWith('BA')) ??
    deck[0]
  const [first, pick] = useState(last.uid)
  const [second, pair] = useState('')
  const select = (other: boolean) => (
    <label>
      {other ? '두 번째 카드' : '먼저 꺼낼 카드'}
      <select
        data-testid={other ? 'pair-card' : 'first-card'}
        value={other ? second : first}
        onChange={(e) => {
          if (other) pair(e.target.value)
          else {
            pick(e.target.value)
            if (second === e.target.value) pair('')
          }
        }}
      >
        {other && <option value="">고르지 않기 · 기본기부터 채우기</option>}
        {deck.map((c) => (
          <option key={c.uid} value={c.uid} disabled={other && c.uid === first}>
            {copyLabel(deck, c, run.ruleset)}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <section className="review-picker">
      <div className={isProfileRun(run) ? 'review041' : 'review-pair'}>
        {[first, second].map((uid, i) => {
          const item = deck.find((c) => c.uid === uid)
          return (
            <div key={i}>
              {item ? (
                isProfileRun(run) && cardUI[item.id] ? (
                  <span className="mini041">
                    <Card041 {...item} size="mini" ruleset={run.ruleset} />
                    <CardMeta card={item} />
                  </span>
                ) : (
                  <CardArt ruleset={run.ruleset} id={item.id} upgrade={item.upgrade} />
                )
              ) : (
                <b>?</b>
              )}
              {select(i === 1)}
              {item && (
                <div>
                  <PrintedCard card={item} ruleset={run.ruleset} />
                  <CardCopy id={item.id} upgrade={item.upgrade} ruleset={run.ruleset} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p>체력 80으로 교과서와 두 턴만 연습해요. 등반 기록과 예약은 그대로예요.</p>
      <button
        data-mint-button="primary"
        data-testid="start-review"
        className="primary"
        onClick={() => start(first, second || undefined)}
      >
        복습 시작
      </button>
    </section>
  )
}
export function Review({
  run,
  selection,
  preferences,
  back,
}: {
  run: RunState
  selection: [string, string?]
  preferences: SettingsProps
  back: () => void
}) {
  function fresh() {
    const subject = isPageRun(run) ? run.currentTeacher! : run.subject!
    const state = createReview(
      subject,
      run.deck.filter((c) => !c.temporary),
      selection[0],
      selection[1],
      isTermRun(run) || isPageRun(run)
        ? {
            ruleset: run.ruleset,
            enrolled: [...run.enrolled],
            link: run.activeLink,
            relics: [...run.relics],
            ...(is091(run) ? { cash091: run.won, bindings091: activeBindings091(run) } : {}),
            ...(is07(run) && run.majorRelic ? { major: run.major, majorRelic: run.majorRelic } : {}),
          }
        : undefined,
    )
    return {
      ...createRecord({
        deck: subject === 'SC' || subject === 'TE' || subject === 'PE' ? subject : 'EN',
        encounter: 'BOOK',
        seed: state.config.seed,
      }),
      state,
      ruleset: state.ruleset,
    }
  }
  const [record, save] = useState(fresh)
  const [attempt, restart] = useState(0)
  return (
    <Battle
      origin={run}
      key={attempt}
      {...preferences}
      record={record}
      save={save}
      review
      home={back}
      gear={null}
      retry={() => {
        save(fresh())
        restart(attempt + 1)
      }}
    />
  )
}
