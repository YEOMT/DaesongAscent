import { useLayoutEffect, useRef } from 'react'
import type { CombatState } from '../../core'
import { heatLoss092 } from '../../core/science092'
import { help } from '../Help'
import { Glyph } from '../Glyph'
import './hud092.css'

export function Heat092({ s }: { s: CombatState }) {
  const state = s.lesson09?.science092
  const heat = s.student.heat
  if (
    !state ||
    (!heat && !state.insulation && s.runConfig?.subject !== 'SC' && !s.runConfig?.enrolled?.includes('SC'))
  )
    return null
  const loss = heatLoss092(s)
  const lethal = loss > 0 && loss >= s.student.hp
  const title =
    '열 ' +
    heat +
    '/5 · 과열로 체력 −' +
    loss +
    ' · 단열 ' +
    state.insulation +
    '회' +
    (lethal ? ' · 턴 종료 시 쓰러짐' : '')
  return (
    <button
      type="button"
      className="status heat092"
      data-resource="heat"
      aria-label={title}
      data-warning={heat >= 3 || undefined}
      data-lethal={lethal || undefined}
      {...help('student-heat', {
        title,
        text: '턴이 끝나면 남은 열만큼 체력을 잃고 열이 1 내려갑니다. 단열은 손실을 2 줄입니다.',
      })}
    >
      <span aria-hidden="true">
        <span className="cells092">
          {Array.from({ length: 5 }, (_, i) => (
            <i key={i} data-filled={i < heat || undefined} />
          ))}
        </span>
        <b>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
            <path fill="currentColor" d="M12 21 3 12C-2 6 6-2 12 5 18-2 26 6 21 12Z" />
          </svg>
          −{loss}
        </b>
        {!!state.insulation && (
          <b>
            <Glyph icon="guard" />
            {state.insulation}
          </b>
        )}
        {lethal && <strong>!</strong>}
      </span>
    </button>
  )
}

export function Vote092({ s }: { s: CombatState }) {
  const vote = s.lesson09?.society092?.vote
  if (!vote) return null
  return (
    <span
      role="status"
      className="vote092"
      aria-label={
        '최근 투표 · 공격 ' +
        vote.attack +
        '표, 방어 ' +
        vote.block +
        '표 · ' +
        (vote.winner === 'attack' ? '공격' : '방어') +
        ' 승리'
      }
    >
      <b data-winner={vote.winner === 'attack'}>
        <Glyph icon="attack" />
        {vote.attack}
      </b>
      <b data-winner={vote.winner === 'block'}>
        <Glyph icon="guard" />
        {vote.block}
      </b>
    </span>
  )
}

// Follow the UIDs in the committed hand. The connector is just ink on the
// scrollable lane and never changes play order or intercepts pointer events.
export function Routes092({ s }: { s: CombatState }) {
  const group = useRef<HTMLSpanElement>(null)
  const routes = s.lesson09?.society092?.routes.filter((r) => !r.done)
  useLayoutEffect(() => {
    const root = group.current,
      lane = root?.parentElement
    if (!root || !lane || !routes?.length) return
    const cards = [...lane.querySelectorAll<HTMLElement>('button[data-uid]')]
    const draw = () => {
      routes.forEach((r, i) => {
        const line = root.children[i] as HTMLElement
        const ends = cards.filter((c) => c.dataset.uid === r.a || c.dataset.uid === r.b)
        if (!ends.length) {
          line.hidden = true
          return
        }
        const first = ends[0],
          last = ends[ends.length - 1]
        const from = first.offsetLeft + first.offsetWidth / 2
        const to = last.offsetLeft + last.offsetWidth / 2
        line.style.left = from + 'px'
        line.style.width = to - from + 'px'
        line.style.top = Math.max(4, first.offsetTop - 3) + i * 6 + 'px'
      })
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(lane)
    cards.forEach((c) => observer.observe(c))
    return () => observer.disconnect()
  }, [routes])
  return routes?.length ? (
    <span className="routes092" ref={group} aria-hidden="true">
      {routes.map((r, i) => (
        <i key={i} data-world={r.world || undefined} />
      ))}
    </span>
  ) : null
}
export function routeHint092(s: CombatState, uid: string) {
  const paths = s.lesson09?.society092?.routes.filter((r) => !r.done && (r.a === uid || r.b === uid))
  return paths
    ?.map((r) => (r.world ? '세계 일주' : '환승 할인') + (r.first ? ' · 연결 할인' : ' · 연결됨'))
    .join(' · ')
}
