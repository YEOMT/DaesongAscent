import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { enemyData, type CombatState, type Command } from '../core'
import { face09, price09, validSharing094 } from '../core/lesson09'
import { row094, description094 } from '../content/cards094'
import { row093 } from '../content/cards093'
import { row092 } from '../content/cards092'
import { Glyph } from './Glyph'
import { row09 } from '../content/cards09'
import './selection09.css'
const actions: Record<string, string> = {
  KO08: '맨 위에 뽑을 순서대로',
  KO13: '뽑을 더미 아래로',
  KO13b: '이번 턴 할인',
  KO14: '이번 턴 할인',
  KO20: '피해를 줄 상대',
  SO03b: '손으로 가져오기',
  SO06b: '이번 턴 할인',
  AR18b: '기본기 가져오기',
  MU06b: '기본기 가져오기',
  SO07b: '기본기 가져오기',
  SO11b: '다른 교과',
  SO20b: '다른 교과',
  ET09: '약속할 교과',
}
const labels: Record<string, string> = {
  draw: '2장 뽑기',
  echo: '기본기 한 번 더',
  KO: '국어',
  MA: '수학',
  EN: '영어',
  SC: '과학',
  PE: '체육',
  AR: '미술',
  TE: '기술',
  HO: '가정',
  HI: '역사',
  MU: '음악',
  ET: '도덕',
  SO: '사회',
}
export function Selection09({ s, submit }: { s: CombatState; submit: (c: Command) => void }) {
  const [chosen, set] = useState<string[]>([])
  const { kind, candidates, min, max, plan092 } = s.lesson09!.pending!
  if (plan092) return <SocietyChoice s={s} submit={submit} />
  const id = kind.slice(0, 4)
  const wall = s.lesson09!.v094
  const row = wall ? row094[id] : s.ruleset === 'run-0.9.3' ? (row093[id] ?? row09[id]) : row09[id]
  const plus = s.lesson09!.turn['up/' + id] || 0
  function pick(u: string) {
    if (max === 1 && min === 1) {
      send([u])
      return
    }
    set(chosen.includes(u) ? chosen.filter((v) => v !== u) : chosen.length < max ? [...chosen, u] : chosen)
  }
  function send(uids: string[]) {
    submit({ kind: 'DISCARD', rev: s.rev, uids })
  }
  return createPortal(
    <div className="choice09" role="dialog" aria-modal="true" aria-labelledby="ask09">
      <section>
        <h2 id="ask09">
          {row.name}
          {wall && plus ? '+' : ''} {kind.endsWith('aim') && <small> · 작동 대상</small>}
          {actions[kind] && <small> · {actions[kind]}</small>}
        </h2>
        <p>{wall ? description094(id, plus) : row.effect}</p>
        <div>
          {candidates.map((u, i) => {
            const card = s.cards[u] && face09(s, u),
              enemy = s.enemies.find((v) => v.instanceId === u),
              order = chosen.indexOf(u) + 1
            return (
              <button key={u} data-choice={u} autoFocus={!i} aria-pressed={!!order} onClick={() => pick(u)}>
                {order > 0 && <b>{order} · </b>}
                {card
                  ? card.name + (s.cards[u].upgrade ? '+' : '')
                  : (labels[u] ??
                    (enemy ? enemyData(enemy.id, s.ruleset, s.config.encounter).name + ' · ' + enemy.hp : u))}
                {card && (
                  <small>
                    {card.variableCost ?? (wall && s.hand.includes(u) ? price09(s, u).paid : card.cost)}{' '}
                    정신력{s.cards[u].processed || (wall && s.lesson09!.marks[u]) ? ' · 가공' : ''}
                    {s.hand.includes(u) ? ' · 손 ' + (s.hand.indexOf(u) + 1) : ''}
                  </small>
                )}
              </button>
            )
          })}
        </div>
        {(max !== 1 || min !== 1) && (
          <button
            className="primary"
            disabled={chosen.length < min || (kind === 'ET04' && !validSharing094(s, chosen))}
            onClick={() => send(chosen)}
          >
            선택 완료 {chosen.length} / {max}
          </button>
        )}
      </section>
    </div>,
    document.body,
  )
}

const steps092: Record<string, string> = {
  PE13: '할인할 공격',
  PE15: '보관할 공격',
  PE17: '되찾을 공격',
  KO06: '고쳐 쓸 카드',
  sell: '버릴 기본기',
  replace: '바꿀 기본기',
  chip: '한 장 할인 또는 장날',
  market: '종류마다 한 장씩 무료',
  arm: '반장 완장 · 한 표 보태기',
  tie: '동률 · 이길 쪽',
  majority: '할인할 기본기',
  minority: '무료로 쓸 기본기',
  barter: '교역권 한 장 사용',
  find: '가져올 기본기',
  end: '놓을 자리',
  opposite: '반대쪽 기본기',
  drop: '버릴 카드',
  take: '가져올 카드',
  auction: '버릴 카드',
  recover: '가져올 기본기',
  align: '기본기를 모을 쪽',
  center: '중앙에서 할인할 카드',
  discount: '할인할 카드',
}
const action092: Record<string, string> = {
  attack: '공격',
  block: '방어',
  pass: '넘기기',
  market: '장날 · 3장',
  left: '왼쪽',
  right: '오른쪽',
  echo: '기본기 한 번 더',
}
function SocietyChoice({ s, submit }: { s: CombatState; submit: (c: Command) => void }) {
  const { kind, candidates, min, max, plan092 } = s.lesson09!.pending!
  const { step, play, tally, choices } = plan092!
  const [selected, mark] = useState<string[]>([])
  const root = useRef<HTMLDivElement>(null)
  const wall = s.lesson09!.v094
  const name =
    kind === 'VOTE092'
      ? '국민투표'
      : kind === 'TRADE092'
        ? '교역권 ' + s.dawn!.trade + '장'
        : (wall ? row094[kind] : s.ruleset === 'run-0.9.3' ? (row093[kind] ?? row092[kind]) : row092[kind])
            .name
  const up = play ? s.cards[play.uid]?.upgrade : 0
  useEffect(() => {
    const first = root.current?.querySelector<HTMLButtonElement>('button')
    first?.focus({ preventScroll: true })
    return () => {
      requestAnimationFrame(() => {
        if (document.querySelector('.choice09')) return
        const nodes = document.querySelectorAll<HTMLElement>('.hand [data-uid]')
        const source = play
          ? [...nodes].find((el) => el.dataset.uid === play.uid)
          : document.querySelector<HTMLElement>('[data-resource="trade"]')
        ;(source ?? document.querySelector<HTMLElement>('[data-testid="end"]'))?.focus({
          preventScroll: true,
        })
      })
    }
  }, [play])
  const send = (uids: string[]) => submit({ kind: 'DISCARD', rev: s.rev, uids })
  const choose = (u: string) => {
    if (max === 1) send([u])
    else
      mark(
        selected.includes(u)
          ? selected.filter((x) => x !== u)
          : selected.length < max
            ? [...selected, u]
            : selected,
      )
  }
  return createPortal(
    <div
      className="choice09 civic092"
      role="dialog"
      aria-modal="true"
      aria-labelledby="civic092"
      ref={root}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') {
          e.preventDefault()
          send([])
        }
        if (e.key === 'Tab') {
          const items = root.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
          if (document.activeElement === (e.shiftKey ? items[0] : items[items.length - 1])) {
            e.preventDefault()
            items[e.shiftKey ? items.length - 1 : 0]?.focus()
          }
        }
      }}
    >
      <section>
        <h2 id="civic092">{name}</h2>
        <p>
          {s.ruleset === 'run-0.9.4' && step === 'market'
            ? '장날 · 다른 기본기 두 종류 −1, 첫 피해·방어 +5'
            : steps092[step]}{' '}
          {tally && (
            <span className="count092" aria-label={'공격 ' + tally.attack + '표, 방어 ' + tally.block + '표'}>
              <Glyph icon="attack" />
              {tally.attack} <Glyph icon="guard" />
              {tally.block}
            </span>
          )}
        </p>
        {choices.some((x) => s.cards[x]) && (
          <p className="prior092">
            {choices
              .filter((x) => s.cards[x])
              .map((x) => face09(s, x).name)
              .join(' · ')}
          </p>
        )}
        <div>
          {candidates.map((u) => {
            const card = s.cards[u] ? face09(s, u) : undefined
            return (
              <button key={u} data-choice={u} aria-pressed={selected.includes(u)} onClick={() => choose(u)}>
                {u === 'attack' || u === 'block' ? <Glyph icon={u === 'block' ? 'guard' : 'attack'} /> : null}
                {card
                  ? card.name + (s.cards[u].upgrade ? '+' : '')
                  : u === 'draw'
                    ? (up ? 3 : 2) + Number(!!wall) + '장 뽑기'
                    : wall && u === 'echo' && up
                      ? '기본기 두 번 더'
                      : action092[u]}
                {card && (
                  <small>
                    정신력{' '}
                    {card.variableCost ?? (wall && s.hand.includes(u) ? price09(s, u).paid : card.cost)}
                    {s.cards[u].processed ? ' · 가공' : ''}
                  </small>
                )}
              </button>
            )
          })}
        </div>
        <footer>
          <button onClick={() => send([])}>취소</button>
          {max > 1 && (
            <button className="primary" disabled={selected.length < min} onClick={() => send(selected)}>
              선택 완료 {selected.length}/{max}
            </button>
          )}
        </footer>
      </section>
    </div>,
    document.body,
  )
}
