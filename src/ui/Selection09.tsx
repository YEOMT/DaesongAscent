import { useState } from 'react'
import { createPortal } from 'react-dom'
import { enemyData, type CombatState, type Command } from '../core'
import { face09 } from '../core/lesson09'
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
  const { kind, candidates, min, max } = s.lesson09!.pending!
  const id = kind.slice(0, 4)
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
          {row09[id].name} {kind.endsWith('aim') && <small> · 작동 대상</small>}
          {actions[kind] && <small> · {actions[kind]}</small>}
        </h2>
        <p>{row09[id].effect}</p>
        <div>
          {candidates.map((u, i) => {
            const card = s.cards[u] && face09(s, u),
              enemy = s.enemies.find((v) => v.instanceId === u),
              order = chosen.indexOf(u) + 1
            return (
              <button key={u} autoFocus={!i} aria-pressed={!!order} onClick={() => pick(u)}>
                {order > 0 && <b>{order} · </b>}
                {card
                  ? card.name + (s.cards[u].upgrade ? '+' : '')
                  : (labels[u] ??
                    (enemy ? enemyData(enemy.id, s.ruleset, s.config.encounter).name + ' · ' + enemy.hp : u))}
                {card && (
                  <small>
                    {card.cost} 정신력{s.cards[u].processed ? ' · 가공' : ''}
                    {s.hand.includes(u) ? ' · 손 ' + (s.hand.indexOf(u) + 1) : ''}
                  </small>
                )}
              </button>
            )
          })}
        </div>
        {(max !== 1 || min !== 1) && (
          <button className="primary" disabled={chosen.length < min} onClick={() => send(chosen)}>
            선택 완료 {chosen.length} / {max}
          </button>
        )}
      </section>
    </div>,
    document.body,
  )
}
