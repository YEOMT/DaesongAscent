import { isVisitorMove, type VisitorMove } from '../content/visitors'
import { amounts } from '../core/intent'
import { isCourseRuleset, cards, intentHelp, comeback, pressure, enemies } from '../core'
import { help } from './Help'
import statuses from '../../docs/brief/v0.2-b/data/status-guide.json'
import { type Enemy, type CombatState, plan } from '../core'
import { Glyph } from './Glyph'
import { Icon } from './common'

export function Vital({
  actor,
  loss = 0,
  spent = 0,
}: {
  actor: { hp: number; maxHp: number; block: number }
  loss?: number
  spent?: number
}) {
  return (
    <span className="vital">
      <span className="life">
        <i style={{ width: (actor.hp / actor.maxHp) * 100 + '%' }}>
          {loss > 0 && <em data-loss={loss} style={{ width: (loss / actor.hp) * 100 + '%' }} />}
        </i>
        <strong>
          <span data-hp-heart="">
            <Icon name="heart" size={15} fill="#ff6550" />
          </span>
          {actor.hp}/{actor.maxHp}
        </strong>
      </span>
      {actor.block > 0 && (
        <span data-block-icon="" className="block" data-spent={spent}>
          <Glyph icon="guard" />
          {actor.block}
          {!!spent && <em style={{ width: Math.min(1, spent / actor.block) * 100 + '%' }} />}
        </span>
      )}
    </span>
  )
}

function status(
  key: string,
  value: number | string,
  icon = key,
  extra = '',
  target = 'student',
  text?: string,
) {
  const guide = statuses.find((g) => g.key === key)!
  const copy =
    key === 'opening'
      ? {
          title: '빈틈 · ' + (value === 2 ? '다음 턴까지' : '이번 턴'),
          icon,
          text: '직접 공격 +50%',
          detail: '',
        }
      : key === 'heat' && value === '3 / 3'
        ? { title: '과열 위험', icon, text: '이대로 끝내면 열 소멸 · 다음 정신력 −1', detail: '' }
        : { title: guide.nameKo + ' ' + value, icon, text: text ?? guide.explainKo, detail: extra }
  return (
    <button
      type="button"
      key={key}
      className="status"
      data-resource={key}
      aria-label={copy.title + ' · ' + copy.text + ' ' + extra}
      {...help(target + '-' + key, copy)}
      data-opening={key === 'opening' ? target : undefined}
    >
      <span>
        <Glyph icon={icon} />
        {value}
        {key === 'heat' && value === '3 / 3' && <b className="hot">!</b>}
      </span>
    </button>
  )
}
export function BlockHelp({ s, e }: { s: CombatState; e?: Enemy }) {
  const value = (e ?? s.student).block
  if (!value) return null
  const text = '받는 피해를 막아요.'
  return (
    <button
      className="guard-zone"
      type="button"
      aria-label={'방어 ' + value + ' · ' + text}
      {...help((e?.instanceId ?? 'student') + '-guard', { title: '방어 ' + value, icon: 'guard', text })}
    />
  )
}
export function Resources({ s }: { s: CombatState }) {
  const p = s.student,
    b = isCourseRuleset(s.ruleset)
  const named = (key: string) => Object.values(s.cards).some((c) => c.id === key)
  const reserved = s.enemies.find((e) => e.instanceId === p.reserve?.target)
  return (
    <div className="resources">
      {!!p.dodge && status('dodge', p.dodge)}
      {!!p.parts && status('parts', p.parts + ' / 4')}
      {!!p.heat && status('heat', p.heat + ' / 3', 'heat', p.heat === 3 ? '과열 위험 · 다음 정신력 4' : '')}
      {s.confiscated?.map((uid) => {
        const name = cards[s.cards[uid].id].name
        return (
          <button
            className="status"
            key={uid}
            data-confiscated={uid}
            aria-label={name + ' 압수 1턴'}
            {...help('confiscated-' + uid, {
              title: '압수 1턴',
              text: name + ' · 턴이 끝나면 버림 더미로 돌아가요.',
              icon: 'confiscated',
            })}
          >
            <span>
              <Glyph icon="confiscated" />
              압수 1턴
            </span>
          </button>
        )
      })}
      {!!p.momentum && (b || named('PE04')) && status('momentum', p.momentum + ' / 3')}
      {p.primed && status('prime', '×2')}
      {!!p.amplifiable && named('EN02') && status('amplify', p.amplifiable)}
      {p.counter && status('counter', p.counter.amount)}
      {p.reserve && status('reserve', p.reserve.cap, 'reserve', reserved ? enemies[reserved.id].name : '')}
      {!!(p.report || p.nextBlock) &&
        status(
          'insurance',
          p.nextBlock || '…',
          'reserve_guard',
          p.nextBlock ? '다음 턴 방어 ' + p.nextBlock : '다음 체력 지불 대기',
        )}
      {p.chair &&
        status(
          'device',
          p.chair.stages,
          'device',
          '방어 ' + p.chair.amount + ' · 남은 적 단계 ' + p.chair.stages,
        )}
      {p.launcher && status('launcher', p.launcher.amount, 'counter')}
      {b &&
        s.config.deck === 'PE' &&
        comeback(p) &&
        status(
          'comeback',
          '역전',
          'comeback',
          p.hp * 2 <= p.maxHp ? '체력 절반 이하' : '직전 손실 ' + p.lastLoss,
        )}
      {p.attackLocked && status('finish', '')}
    </div>
  )
}
export function EnemyStatus({ s, e }: { s: CombatState; e: Enemy }) {
  const id = e.instanceId
  const modern = isCourseRuleset(s.ruleset)
  return (
    <div className="enemy-status">
      {e.id === 'candy' && (
        <button
          className="status"
          type="button"
          aria-label="분열 · 쓰러지면 두 조각"
          {...help(id + '-split', {
            title: '분열',
            icon: 'split',
            text: '쓰러지면 두 조각 · 초과 피해는 왼쪽부터',
          })}
        >
          <span>
            <Glyph icon="split" />
            ×2
          </span>
        </button>
      )}
      {!!e.openingTurns &&
        status(
          'opening',
          e.openingTurns,
          'opening',
          (e.openingTurns === 2 ? '다음 턴까지' : '이번 턴까지') + ' · 반격과 예약은 제외',
          id,
        )}
      {modern &&
        e.id === 'science' &&
        e.beaker !== undefined &&
        status('beaker', e.beaker, 'beaker', '학생 열과 별개', id)}
      {modern &&
        e.id === 'teacher' &&
        e.intent === 'return' &&
        status(
          'note',
          e.note ?? 0,
          'slot2',
          e.revision === undefined ? '두 번째 카드를 공격으로' : e.revision ? '반환 성공' : '반환 실패',
          id,
        )}
      {modern &&
        s.config.encounter === 'EXAM' &&
        e.id !== 'stand' &&
        !!pressure(s.turn) &&
        status('deadline', '+' + pressure(s.turn), 'pressure', '첫 타 가산', id)}
    </div>
  )
}
const visitorGlyph: Partial<Record<VisitorMove, string>> = {
  crust: 'crust',
  simmer: 'crust',
  splash: 'studs',
  slide: 'studs',
  shred: 'shred',
  rebind: 'shred',
  sweep: 'sweep',
  dust: 'sweep',
  bookmark: 'lost',
  spoiler: 'lost',
  pledge: 'saveEnergy',
  rally: 'useEnergy',
  buzz: 'sting',
  sting: 'sting',
  mirror: 'mirror',
  freestyle: 'prime',
  meter: 'meter',
  speed: 'rush',
  skid: 'rush',
  cushion: 'cue',
  chalk: 'cue',
}
export function Intent({
  s,
  e,
  lit,
  preview,
  counts,
}: {
  s: CombatState
  e: Enemy
  lit: boolean
  preview?: CombatState
  counts?: { handCount?: number; playedCount?: number }
}) {
  const m = e.intent
  const b = isCourseRuleset(s.ruleset)
  if (e.sleeping || (!m && e.id !== 'stand')) return null
  const next = preview?.enemies.find((x) => x.instanceId === e.instanceId)
  const view = b && next?.hp && preview ? preview : s
  const shown = view === s ? e : next!
  const projected = view === s ? undefined : counts
  const h = intentHelp(view, shown, projected)
  const p = plan(view, shown, projected)
  const n = amounts(p.hits)
  const name = enemies[e.id].name
  const icon =
    m === 'redLine'
      ? 'redLine'
      : m === 'powder'
        ? 'dust'
        : m === 'echo'
          ? 'echo'
          : p.cancelled
            ? 'broken'
            : isVisitorMove(m)
              ? (visitorGlyph[m] ?? 'blade')
              : m === 'charge'
                ? 'charge'
                : m === 'fall'
                  ? 'fall'
                  : p.block && !p.hits.length
                    ? 'outline'
                    : m === 'noise'
                      ? 'noise'
                      : m === 'rush' || m === 'weakRush'
                        ? 'rush'
                        : e.id === 'stand'
                          ? 'device'
                          : 'blade'
  return (
    <button
      type="button"
      className="intent"
      data-lit={lit}
      data-note={e.note}
      data-move={m ?? 'stand'}
      data-danger={h.danger}
      data-cancelled={p.cancelled || undefined}
      data-weak={m === 'charge' && p.next <= 10}
      data-testid={'intent-' + e.instanceId}
      aria-label={[name, h.badge, h.action, h.effect, h.warning, h.nextHelp].filter(Boolean).join(' · ')}
      {...help(e.instanceId + '-intent', {
        title: h.title,
        action: h.action,
        effect: h.effect,
        typeLabel: h.badge,
        text: h.warning,
        nextHelp: h.nextHelp,
        icon,
      })}
    >
      {m === 'return' && !b ? (
        <>
          <Glyph icon="return" />
          {e.note ?? 0}
        </>
      ) : (
        <>
          <span className="now">
            <Glyph icon={icon} />
            {m === 'charge' || m === 'meter' ? (
              <>
                <sup>›</sup>
                {p.next}
              </>
            ) : p.cancelled || m === 'fall' ? null : p.hits.length ? (
              n
            ) : (
              p.block || null
            )}
            {!!p.hits.length && !!p.block && (
              <span className="next-block">
                <Glyph icon="outline" />
                {p.block}
              </span>
            )}
            {m === 'example' && <Glyph icon="note" />}
          </span>
          {b && m === 'charge' && (
            <span className="gauge" data-met={(shown.chargeLoss ?? 0) >= (shown.threshold ?? 14)}>
              {shown.chargeLoss ?? 0}/{shown.threshold ?? 14}
            </span>
          )}
          {m === 'powder' && (
            <span className="powder-meter" data-dust={shown.dust} aria-hidden="true">
              {[1, 2, 3].map((i) => (
                <i
                  key={i}
                  data-dust-slot={i === 3 ? '' : undefined}
                  data-used={(projected?.playedCount ?? view.student.plays ?? 0) >= i}
                  data-alert={i === 3 && (projected?.playedCount ?? view.student.plays) === 2}
                >
                  {i === 3 &&
                  ((view.config.encounter === 'GRADING' &&
                    view.enemies.some((x) => x.id === 'paper' && x.marked)) ||
                    shown.dust === 'cancelled') ? (
                    <Glyph icon="redLine" />
                  ) : null}
                </i>
              ))}
            </span>
          )}
        </>
      )}
    </button>
  )
}
