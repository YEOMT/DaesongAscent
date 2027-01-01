import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import palette08 from '../data08/palette.json'
import './v08/cards08.css'
import { runRuleset08, runRuleset09, isAscentRuleset, cost06, type CombatState } from '../core'
import { CardPicture, frameUrl } from './Art041'
import { authored, EffectText, Rich, Effect, speech, type Line } from './Effects'
import { Glyph, glyphPath } from './Glyph'
import { cardName, cardView, colors041, type CardIdentity } from './catalog041'
export { cardView } from './catalog041'
import { live041 } from './live041'
import type { Aim } from './gesture'
import './card041.css'
import { frame074 } from './v074/frame074'

export function Badge({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={glyphPath(name)} />
    </svg>
  )
}

export function handView(s: CombatState, uid: string, aim: Aim) {
  const physical = s.cards[uid]
  const live = live041(s, uid, aim)
  const print = cardView({ ...physical, uid, ruleset: s.ruleset })
  const { state, row } = print
  const { processed, held } = physical
  const exhaust = physical.exhaust || live.exhaust074
  const base = print.cost === 'X' ? live.cost : s.festival ? cost06(s, uid).base : live.cost
  const enemy = s.enemies.find((e) => e.hp && e.marked === uid)
  const mark = enemy?.id === 'paper' ? 'redLine' : enemy ? 'lost' : undefined
  const flags = [
    base !== live.cost ? '기본 비용 ' + base : '',
    mark === 'redLine'
      ? isAscentRuleset(s.ruleset)
        ? '빨간 줄'
        : '빨간 줄 · 남기면 다음 턴 압수'
      : mark
        ? '책갈피'
        : '',
    held ? '보류' : '',
    exhaust ? '소멸' : '',
    processed ? '가공 +' + processed : '',
    state === '임시' ? '임시 강화' : state,
  ]
  const title =
    (s.ruleset === runRuleset08 ||
    s.ruleset === runRuleset09 ||
    s.ruleset === 'run-0.9.1' ||
    s.ruleset === 'run-0.9.2' ||
    s.ruleset === 'run-0.9.3' ||
    s.ruleset === 'run-0.9.4'
      ? row.subject + ' · '
      : '') +
    print.name +
    ' · ' +
    row.rarity +
    ' · ' +
    live.role +
    ' · ' +
    live.target
  const summary = live.rows.flatMap((line, i) => (i ? [' · ', ...line] : line))
  const notes = [
    ...flags.filter(
      (flag) => !live.rows.some((row) => row.some((p) => typeof p !== 'string' && p.text === flag)),
    ),
    live.badge,
    live.context,
  ]
    .filter(Boolean)
    .join(' · ')
  const rule = authored(print.detail)
  const detail: Line = rule.length ? [...(notes ? [notes + ' · '] : []), ...rule] : [notes].filter(Boolean)
  const label = [
    title,
    s.ruleset === runRuleset08 ||
    s.ruleset === runRuleset09 ||
    s.ruleset === 'run-0.9.1' ||
    s.ruleset === 'run-0.9.2' ||
    s.ruleset === 'run-0.9.3' ||
    s.ruleset === 'run-0.9.4'
      ? ''
      : row.subject,
    '정신력 ' + live.cost,
    speech(summary),
    notes,
  ]
    .filter(Boolean)
    .join(', ')
  return {
    ...live,
    print,
    uid,
    ruleset: s.ruleset,
    base,
    active: !isAscentRuleset(s.ruleset) && live.active,
    state,
    processed,
    held,
    exhaust,
    mark,
    title: isAscentRuleset(s.ruleset) ? title + ' · 정신력 ' + live.cost : title,
    summary,
    detail,
    label,
  }
}
function Results({ rows, active, hand }: { rows: Line[]; active?: boolean; hand?: boolean }) {
  const result = useRef<HTMLSpanElement>(null)
  const value = rows.map(speech).join(' ')
  const previous = useRef(value)
  useLayoutEffect(() => {
    const node = result.current
    const changed = previous.current !== value
    previous.current = value
    if (
      !node ||
      !changed ||
      node.closest('[data-mint074]') ||
      node.closest('[data-reduced="true"]') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const animation = node.animate([{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 120)
    return () => animation.cancel()
  }, [value])
  return (
    <>
      {rows.map((parts, i) => {
        const length = parts.map((p) => (typeof p === 'string' ? p : p.text)).join('').length
        const width = i
          ? length > (hand ? 12 : 19)
            ? 'lng'
            : ''
          : length > 14
            ? 'lng'
            : length > 8
              ? 'med'
              : ''
        return (
          <span
            key={i}
            ref={!i ? result : undefined}
            className={(i ? 'minor ' : 'mainline ') + width}
            data-current={(!i && active) || undefined}
          >
            <EffectText
              parts={parts}
              icons={
                hand
                  ? !i &&
                    length <= 7 &&
                    parts.length === 1 &&
                    typeof parts[0] !== 'string' &&
                    ['hit', 'guard'].includes(parts[0].tone)
                  : length <= 7
              }
            />
          </span>
        )
      })}
    </>
  )
}

export function CardSummary(props: CardIdentity) {
  const view = cardView(props)
  return (
    <span data-surface="light" data-card-summary={view.id} data-instance={view.uid}>
      <b>{view.name}</b> ·{' '}
      {(view.ruleset === runRuleset08 ||
        view.ruleset === runRuleset09 ||
        view.ruleset === 'run-0.9.1' ||
        view.ruleset === 'run-0.9.2' ||
        view.ruleset === 'run-0.9.3' ||
        view.ruleset === 'run-0.9.4') &&
        view.row.subject + ' · ' + view.row.rarity + ' · '}
      <Effect kind="flow">정신력 {view.cost}</Effect> · {view.role} · {view.target}
      {view.state === '임시' && ' · 임시 강화'}
      {!!view.processed && ' · 가공 +' + view.processed}
      <br />
      <Rich text={view.detail} />
    </span>
  )
}

const rolePaths08: Record<string, string> = {
  공격: 'M6 15 17 3l4-1-1 5L9 18M3 12l9 9M6 18l-4 4m11-11 5-6',
  방어: 'M12 2 3 5v6q0 6 9 11 9-5 9-11V5zM12 6v11',
  유틸: 'M14 3a6 6 0 0 0-6 8L2 17q-2 5 4 5l6-7a6 6 0 0 0 8-7l-4 4-4-4 4-5Z',
  선택: 'M12 22v-7L4 7M12 15l8-8M4 12V5h7m2 0h7v7',
}

export function Decoration08({ grade }: { grade: string }) {
  if (grade === '일반') return null
  const foil = grade === '전설'
  return (
    <svg
      className="crest08"
      viewBox="0 0 54 28"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      fill="#fffef9"
    >
      {foil ? (
        <>
          <path d="M3 21q10-1 12-8C12 3 26 9 28 5h24v18H28z" fill="#ffe092" />
          <circle cx="39" cy="14" r="12" fill="#fff1af" />
          {[0, 90, 180, 270].map((deg) => (
            <circle
              key={deg}
              cx="39"
              cy="8"
              r="2.5"
              fill="currentColor"
              transform={'rotate(' + deg + ' 39 14)'}
            />
          ))}
        </>
      ) : grade === '융합' ? (
        <path d="M23 2l12 12-12 12-12-12zm16 0 12 12-12 12-12-12Z" />
      ) : (
        Array.from({ length: grade === '희귀' ? 3 : 2 }, (_, i) => (
          <path
            key={i}
            d={grade === '희귀' ? 'M0 -8 4 -3 7 -2 3 2 0 7 -3 2 -7 -2 -4 -3Z' : 'M0 -7 6 0 0 7 -6 0Z'}
            transform={'translate(' + (45 - i * 16) + ' ' + (i === 1 && grade === '희귀' ? 17 : 10) + ')'}
          />
        ))
      )}
    </svg>
  )
}

export function Card041({
  size = 'full',
  live,
  ...identity
}: CardIdentity & {
  size?: 'full' | 'tile' | 'mini' | 'hand'
  live?: ReturnType<typeof handView>
}) {
  const { id } = identity
  const view = live?.print ?? cardView(identity)
  const { row, state: up, processed, ruleset } = view
  const grade = row.rarity
  const [first, second = ''] = id.includes('_') ? id.split('_') : [id.slice(0, 2)]
  const mini = size === 'mini'
  const cost = view.cost === 'X' ? 'X' : (live?.cost ?? view.cost)
  const compact = size === 'tile' || size === 'hand'
  const rows = live?.rows ?? (compact ? view.hand : view.face).map(authored)
  const dense =
    !mini &&
    rows.reduce(
      (count, line) => count + line.reduce((n, p) => n + (typeof p === 'string' ? p : p.text).length, 0),
      0,
    ) > 25
  const role = live?.role ?? view.role
  const dest = live?.target ?? view.target
  const name = cardName(id, ruleset)
  const label = live?.label ?? view.label
  const newHand = !!live && size === 'hand' && isAscentRuleset(live.ruleset)
  if (
    (ruleset === runRuleset08 ||
      ruleset === runRuleset09 ||
      ruleset === 'run-0.9.1' ||
      ruleset === 'run-0.9.2' ||
      ruleset === 'run-0.9.3' ||
      ruleset === 'run-0.9.4') &&
    !mini
  ) {
    const colors: Readonly<Record<string, string>> = palette08
    const icon =
      (ruleset !== runRuleset09 &&
        ruleset !== 'run-0.9.1' &&
        ruleset !== 'run-0.9.2' &&
        ruleset !== 'run-0.9.3' &&
        ruleset !== 'run-0.9.4' &&
        (id === 'EN06' || id === 'KO19')) ||
      id === 'EN_PE' ||
      role.includes('·')
        ? '선택'
        : role === '공격' || role === '방어'
          ? role
          : '유틸'
    const style = {
      ...colors041,
      '--a08': colors[first] ?? palette08.BA,
      '--b08': colors[second] ?? colors[first] ?? palette08.BA,
    } as CSSProperties
    return (
      <span
        className="card041 page08"
        role={live ? undefined : 'img'}
        data-grade={grade}
        data-card08={id}
        data-up={up}
        data-subject={first}
        data-partner={second}
        data-mint074={newHand ? 'page08' : undefined}
        data-locked074={live?.reason ? true : undefined}
        data-instance={view.uid}
        data-surface="light"
        data-size={size}
        aria-hidden={live ? true : undefined}
        aria-label={live ? undefined : label}
        style={style}
      >
        <span className="cost08">{cost}</span>
        <span className="art08">
          <CardPicture id={id} ruleset={ruleset} upgrade={up ? 1 : 0} />
          <Decoration08 grade={grade} />
          {live?.exhaust && !speech(live.summary).includes('소멸') && <span className="exhaust08">소멸</span>}
          {live?.mark && (
            <span className="mark08">
              <Glyph icon={live.mark} />
            </span>
          )}
        </span>
        <span className="name08">
          <svg
            data-role08={icon}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          >
            <path d={rolePaths08[icon]} />
          </svg>
          {view.name}
        </span>
        {live ? (
          <span className="copy08">
            {live.rows.map((parts, i) => (
              <span key={i} className="row08">
                <EffectText parts={parts} icons={false} />
              </span>
            ))}
            {live.badge && <span className="flag08">{live.badge}</span>}

            {live.held && <span className="flag08">보류</span>}
            {!!processed && <span className="flag08">가공 +{processed}</span>}
          </span>
        ) : (
          <span className="copy08">
            <Rich text={view.detail} />
          </span>
        )}
      </span>
    )
  }
  const portrait = !mini && size !== 'hand' && isAscentRuleset(ruleset)
  const art074 = newHand || portrait ? frame074(grade) : undefined
  const skin074 = art074 ? 'frame' : newHand && grade === '융합' ? 'dual' : undefined
  const style = {
    ...art074,
    ...colors041,
    '--frameArt': 'url("' + frameUrl(grade) + '")',
    '--gradeTone': 'var(--band)',
  } as CSSProperties
  return (
    <span
      className={'card041' + (compact ? ' compact041' : '')}
      data-surface="light"
      data-size={size}
      data-dense={(!newHand && dense) || undefined}
      data-instance={view.uid}
      data-mint074={skin074}
      data-copy074={newHand ? 'short' : undefined}
      data-locked074={newHand && live.reason ? true : undefined}
      data-up={up}
      data-grade={grade}
      data-subject={first}
      data-partner={second}
      style={style}
      role={live || mini ? undefined : 'img'}
      aria-label={live || mini ? undefined : label}
      aria-hidden={!!live || mini || undefined}
    >
      <span className="frame" aria-hidden="true">
        <span className="grade">
          <Badge name={'Grade.' + grade} />
          {grade}
        </span>
        {!mini && <span className="price041">{cost}</span>}
        <span className="sheet041">
          <span className="ill">
            <CardPicture id={id} ruleset={ruleset} upgrade={up ? 1 : 0} lazy={mini} />
            {live?.mark && (
              <span className={live.mark === 'redLine' ? 'red-mark' : 'lost-page'}>
                <Glyph icon={live.mark} />
              </span>
            )}
            {newHand && live.badge && <span className="badge074">{live.badge}</span>}
            {!!processed && (
              <span className="mod">
                <Glyph icon="process" />
                가공 +{processed}
              </span>
            )}
          </span>
          {!mini && (
            <>
              <span className="role" data-role={role} data-kind={live?.kind}>
                {role === '공격·유틸' ? (
                  <>
                    <Badge name="Role.공격" />
                    <Badge name="Role.유틸" />
                  </>
                ) : (
                  <Badge name={'Role.' + role} />
                )}
                {role}
              </span>
              <span
                className={'cname' + (view.name.length >= 9 ? ' small' : '')}
                data-long={view.name.length >= 11 || undefined}
              >
                {name}
                {up && !name.endsWith('+') && <i>+</i>}
              </span>
              <span className="sub041">
                <span className="subject072">{row.subject} · </span>
                {dest}
              </span>
              <span className={live ? 'result041 effects' : 'result041'}>
                <Results rows={rows} hand={newHand} active={live?.active} />
              </span>
            </>
          )}
        </span>
        {live && (
          <span className="flags041">
            {live.reason && <Glyph icon="lock" />}
            {live.held && <Glyph icon="hold" />}
            {live.exhaust && <Glyph icon="exhaust" />}
          </span>
        )}
      </span>
    </span>
  )
}
