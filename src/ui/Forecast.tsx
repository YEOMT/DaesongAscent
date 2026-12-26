import {
  cards,
  choices,
  preview,
  type CombatState,
  type Command,
  type PublicForecast,
  type ErrorCode,
} from '../core'
import { Icon } from './common'

export function play(s: CombatState, uid: string, spend: number, target?: string): Command {
  return {
    kind: 'PLAY',
    rev: s.rev,
    uid,
    ...(target ? { target } : {}),
    ...(choices(s, uid).length ? { spend } : {}),
  }
}

const reasons: Record<ErrorCode, string> = {
  CONDITION: '이미 펌핑 상태입니다.',
  PHASE: '지금은 사용할 수 없습니다.',
  STALE: '손패가 바뀌었습니다.',
  NOT_IN_HAND: '손패에 없습니다.',
  TARGET: '살아 있는 적을 선택하세요.',
  CHOICE: '보유한 부품이나 열을 확인하세요.',
  HP_COST: '지불 후 체력이 1 이상 남아야 합니다.',
  ENERGY: '정신력이 부족합니다.',
}
export type Prediction = Extract<PublicForecast, { ok: true }>
export function predict(s: CombatState, uid: string, spend: number) {
  const single = cards[s.cards[uid].id].target === 'one'
  const ids = single ? s.enemies.filter((e) => e.hp > 0).map((e) => e.instanceId) : ['']
  return ids.map((id) => preview(s, play(s, uid, spend, id)))
}
export function hitLabel(p: Prediction, id: string) {
  const hits = p.hits.filter((h) => h.target === id)
  if (!hits.length) return ''
  const loss = hits.reduce((n, h) => n + h.damage, 0)
  const blocked = hits.reduce((n, h) => n + h.blocked, 0)
  const excess = hits.reduce((n, h) => n + h.overkill, 0)
  return '피해 ' + loss + (blocked ? ' · 막음 ' + blocked : '') + (excess ? ' · 과잉 ' + excess : '')
}
function changes(s: CombatState, p: Prediction) {
  const names = {
    hp: '체력',
    block: '방어',
    dodge: '회피',
    parts: '부품',
    heat: '열',
    momentum: '기세',
    primed: '펌핑',
  }
  const out: string[] = []
  for (const key of Object.keys(names) as (keyof typeof names)[]) {
    if (p.student[key] === s.student[key] || (key === 'momentum' && s.config.deck !== 'PE')) continue
    out.push(
      names[key] +
        (key === 'primed'
          ? p.student.primed
            ? ' ×2'
            : ' 소모'
          : ' ' + s.student[key] + '→' + p.student[key]),
    )
  }
  if (p.drawCount) out.push('뽑기 ' + p.drawCount + '장')
  return out.join(' · ')
}
type Props = {
  s: CombatState
  uid: string
  selected: boolean
  spend: number
  setSpend: (n: number) => void
  cancel: () => void
  use: () => void
  forecasts: PublicForecast[]
}
export function Forecast({ s, uid, selected, spend, setSpend, cancel, use, forecasts }: Props) {
  const c = cards[s.cards[uid].id],
    p = forecasts[0]
  const amounts = choices(s, uid)
  const error =
    !p.ok && p.error === 'CONDITION'
      ? c.id === 'EN02'
        ? '증폭할 직접 방어가 없습니다.'
        : c.id === 'EN03'
          ? '방어가 1 이상 필요합니다.'
          : null
      : null
  const one = c.target === 'one'
  const raw = p.ok
    ? p.hits
        .filter((h) => h.target === p.hits[0]?.target)
        .map((h) => h.raw)
        .join('+')
    : ''
  return (
    <div className={'forecast ' + (selected ? 'chosen' : 'hover')} data-testid="forecast" aria-live="polite">
      <div className="readout">
        <b>
          {c.name} · 정신력 {p.ok ? s.student.energy + '→' + p.student.energy : c.cost + ' 필요'}
        </b>{' '}
        <span>{c.text}</span>
        {!p.ok ? (
          <strong className="bad">{error ?? reasons[p.error]}</strong>
        ) : (
          <strong>
            {raw && '원피해 ' + raw + '　'}
            {changes(s, p)}
            {forecasts.length === 1 ? '　종료 시 체력 ' + p.finalHp : ''}
          </strong>
        )}
      </div>
      {selected && (
        <div className="actions">
          {!!amounts.length && (
            <>
              <b>{c.id === 'TE02' ? '부품' : '열'}</b>
              {amounts.map((n) => (
                <button
                  key={n}
                  data-testid={'spend-' + n}
                  aria-label={n + '개 소비'}
                  aria-pressed={n === spend}
                  onClick={() => setSpend(n)}
                >
                  {n}
                </button>
              ))}
            </>
          )}
          {one ? (
            p.ok &&
            !amounts.length && (
              <small className="pick">
                <Icon name="target" size={17} />
                공격할 적을 선택하세요
              </small>
            )
          ) : (
            <button className="primary" data-testid="use" data-drop="use" onClick={use} disabled={!p.ok}>
              {c.target === 'self' ? '사용' : '전체 사용'}
            </button>
          )}
          <button className="cancel" data-testid="cancel" aria-label="선택 취소" onClick={cancel}>
            <Icon name="close" />
            취소
          </button>
        </div>
      )}
    </div>
  )
}
