import { RelicArt } from './SchoolArt'
import { authored, separate } from './Effects'
import { advancedLabel, hasSubject } from '../core'
import advanced from '../../docs/brief/v0.3/data/advanced.json'
import { isVisitorMove, type VisitorMove } from '../content/visitors'
import { amounts } from '../core/intent'
import { isCourseRuleset, cards, comeback, pressure, enemies } from '../core'
import { intentCopy } from './IntentCopy'
import { Effect, part, tone, type Line, speech } from './Effects'
import { help } from './Help'
import statuses from '../../docs/brief/v0.2-b/data/status-guide.json'
import { type Enemy, type CombatState } from '../core'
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
        <span data-block-icon="" data-surface="dark" data-tone="guard" className="block" data-spent={spent}>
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
  extra: string | Line = '',
  target = 'student',
  text?: string,
) {
  const guide = statuses.find((g) => g.key === key)!
  const effect = tone(key)
  const copy =
    key === 'opening'
      ? {
          title: '빈틈 · ' + (value === 2 ? '다음 턴까지' : '이번 턴'),
          icon,
          text: [part('hit', '직접 공격 피해 +50%')],
          detail: '',
        }
      : key === 'heat' && value === '3 / 3'
        ? {
            title: '과열 위험',
            icon,
            text: ['이대로 끝내면 ', part('resource', '열 소멸'), ' · 다음 ', part('flow', '정신력 −1')],
            detail: '',
          }
        : { title: guide.nameKo + ' ' + value, icon, text: text ?? guide.explainKo, detail: extra }
  return (
    <button
      type="button"
      key={key}
      className="status"
      data-resource={key}
      aria-label={
        copy.title +
        ' · ' +
        (typeof copy.text === 'string' ? copy.text : speech(copy.text)) +
        ' ' +
        (typeof extra === 'string' ? extra : speech(extra))
      }
      {...help(target + '-' + key, { ...copy, titleTone: effect })}
      data-opening={key === 'opening' ? target : undefined}
    >
      <span data-surface="dark" data-tone={effect}>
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
      {...help((e?.instanceId ?? 'student') + '-guard', {
        title: '방어 ' + value,
        titleTone: 'guard',
        icon: 'guard',
        text,
      })}
    />
  )
}
function CurrentEffects({ s }: { s: CombatState }) {
  const a = s.advanced
  if (!a) return null
  const relics = s.runConfig?.relics ?? []
  const link = a.link
  const relicHelp: Line = relics.flatMap((id) => [
    advancedLabel(id) + ' ' + (a.usedRelics.includes(id) ? '0/1' : '1/1') + ' · ',
    ...authored(advanced.relics[id as keyof typeof advanced.relics]),
    ' ',
  ])
  const linkHelp = link ? authored(advanced.pairs[link as keyof typeof advanced.pairs].link) : []
  const timing: Line = []
  if (a.nextGuard) timing.push(part('guard', '다음 턴 방어 +' + a.nextGuard))
  if (a.bonusDraw) timing.push(part('flow', '다음 턴 ' + a.bonusDraw + '장 추가 뽑기'))
  if (a.valve) timing.push(part('guard', '면제 대신 지불 시 다음 턴 방어 +' + a.valve))
  if (a.spring) timing.push(part('hit', '완전 방어 시 최대 ' + a.spring.amount + ' 반격'))
  if (a.refund) timing.push(part('heal', '모두 막으면 체력 ' + a.refund + ' 환급'))
  if (a.reduce) timing.push(part('guard', '한 타 최대 ' + a.reduce + ' 감소'))
  if (a.upgradeDraw) timing.push(part('flow', '다음 기본기·과목 카드 임시 강화'))
  if (a.feintBonus) timing.push(part('hit', a.feintUntil + '턴까지 다음 직접 공격 +' + a.feintBonus))
  if (a.directBonus) timing.push(part('hit', '이번 턴 직접 공격 +' + a.directBonus))
  if (s.turn === 1 && s.runConfig?.effects?.energy2)
    timing.push(part('flow', '다음 턴 정신력 −' + Math.abs(s.runConfig.effects.energy2)))
  if (!link && !relics.length && !timing.length) return null
  return (
    <div className="current-effects">
      {link && (
        <button
          className="status"
          type="button"
          data-link={link}
          aria-label={advancedLabel(link) + ' ' + (a.linkUsed ? '0/1' : '1/1') + ', ' + speech(linkHelp)}
          {...help('active-link', {
            title: advancedLabel(link) + ' ' + (a.linkUsed ? '0/1' : '1/1'),
            text: linkHelp,
          })}
        >
          <span data-surface="dark">
            <svg viewBox="0 0 26 24" fill="none" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
              <path d="M13 15Q9 11 14 6L17 3Q25 1 23 10l-4 4" stroke="#ffcf4f" />
              <path d="M13 9q4 4-1 9l-3 3Q1 23 3 14l4-4" stroke="#8edfff" />
            </svg>
            {a.linkUsed ? '0/1' : '1/1'}
          </span>
        </button>
      )}
      {!!relics.length && (
        <button
          type="button"
          className="status"
          data-relics=""
          aria-label={'유물 ' + speech(relicHelp)}
          {...help('relics', { title: '유물 · 전투마다 한 번', text: relicHelp })}
        >
          <span data-surface="dark">
            {relics.map((id) => (
              <RelicArt key={id} id={id} used={a.usedRelics.includes(id)} />
            ))}
            {relics.filter((id) => !a.usedRelics.includes(id)).length}/{relics.length}
          </span>
        </button>
      )}
      {!!timing.length && (
        <button
          type="button"
          className="status"
          data-delayed=""
          aria-label={'대기 중 ' + speech(separate(timing))}
          {...help('pending', { title: '대기 중', text: separate(timing) })}
        >
          <span data-surface="dark">
            <Glyph icon="reserve_guard" />
            {timing.length}
          </span>
        </button>
      )}
    </div>
  )
}

export function Resources({ s }: { s: CombatState }) {
  const p = s.student,
    b = isCourseRuleset(s.ruleset)
  const named = (key: string) => Object.values(s.cards).some((c) => c.id === key)
  const reserved = s.enemies.find((e) => e.instanceId === p.reserve?.target)
  return (
    <div className="resources">
      <CurrentEffects s={s} />
      {!!p.dodge && status('dodge', p.dodge)}
      {!!p.parts && status('parts', p.parts + ' / 4')}
      {!!p.heat &&
        status(
          'heat',
          p.heat + ' / 3',
          'heat',
          '',
          'student',
          '체력을 지불하면 열이 오른다. 열 3으로 끝내면 과열된다.',
        )}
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
              titleTone: 'control',
              text: name + ' · 턴이 끝나면 버림 더미로 돌아가요.',
              icon: 'confiscated',
            })}
          >
            <span data-surface="dark" data-tone="control">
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
          p.nextBlock
            ? ['다음 턴 ', part('guard', '방어 ' + p.nextBlock)]
            : ['다음 ', part('pay', '체력 지불'), ' 대기'],
        )}
      {p.chair &&
        status('device', p.chair.stages, 'device', [
          part('guard', '방어 ' + p.chair.amount),
          ' · 남은 적 단계 ' + p.chair.stages,
        ])}
      {p.launcher && status('launcher', p.launcher.amount, 'counter')}
      {b &&
        hasSubject(s, 'PE') &&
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
      {(e.application || e.applicationNext) && (
        <button
          className="status"
          type="button"
          data-application={e.application ? 'now' : 'next'}
          {...help(id + '-application', {
            title: e.application ? '응용' : '다음 주기 응용',
            text:
              e.id === 'teacher'
                ? '첫 카드가 공격이면 기록을 돌려준다.'
                : e.id === 'science'
                  ? '첫 두 공격의 원형이 같으면 둘째 눈금이 잠긴다.'
                  : e.id === 'technology'
                    ? ['지지대 내구 14 · 철거 시 ', part('hit', '12 피해')]
                    : ['스파이크 ', part('hit', '9×2 피해', '9씩 2회 피해'), ' · 두 타의 손실을 합산'],
          })}
        >
          <span data-surface="dark">{e.application ? '★ 응용' : '☆ 다음'}</span>
        </button>
      )}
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
        status(
          'beaker',
          e.lockedBeaker ? '잠김 ' + e.beaker : e.beaker,
          'beaker',
          e.application && e.stamps?.length === 1 ? '같은 카드를 또 쓰면 둘째 칸 잠김' : '학생 열과 별개',
          id,
        )}
      {modern &&
        e.id === 'teacher' &&
        e.intent === 'return' &&
        status(
          'note',
          e.note ?? 0,
          e.application ? 'slot1' : 'slot2',
          e.revision === undefined
            ? e.application
              ? '첫 카드를 공격으로'
              : '두 번째 카드를 공격으로'
            : e.revision
              ? '반환 성공'
              : '반환 실패',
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
  const view = next?.hp && preview ? preview : s
  const shown = view === s ? e : next!
  const projected = view === s && m !== 'powder' ? undefined : counts
  const { p, h, warning, effects, label, cancelled } = intentCopy(view, shown, projected)
  const n = amounts(p.hits)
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
      data-cancelled={cancelled || undefined}
      data-surface="dark"
      data-weak={m === 'charge' && p.next <= 10}
      data-testid={'intent-' + e.instanceId}
      aria-label={label}
      {...help(e.instanceId + '-intent', {
        title: h.title,
        action: h.action,
        effect: effects,
        typeLabel: h.badge,
        text: warning,
        icon,
      })}
    >
      {m === 'return' && !b ? (
        <>
          <Glyph icon="return" />
          <Effect kind="resource">{e.note ?? 0}</Effect>
        </>
      ) : (
        <>
          <span className="now">
            <Glyph icon={icon} />
            <span className="intent-value" key={n + '-' + p.block + '-' + p.next}>
              {m === 'charge' || m === 'meter' ? (
                <>
                  <sup>다음</sup>
                  <Effect kind="hit">{p.next}</Effect>
                </>
              ) : cancelled ? (
                <Effect kind="quiet">취소</Effect>
              ) : p.hits.some((x) => x > 0) ? (
                <Effect kind="hit">{n}</Effect>
              ) : p.block ? (
                <Effect kind="guard">{p.block}</Effect>
              ) : null}
            </span>
            {!!p.hits.length && !!p.block && (
              <span className="next-block">
                <Glyph icon="outline" />
                <Effect kind="guard">{p.block}</Effect>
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
                  data-used={(p.progress ?? 0) >= i}
                  data-alert={i === 3 && (p.progress ?? 0) === 2}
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
