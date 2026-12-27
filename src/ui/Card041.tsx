import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { effectiveCard, isAscentRuleset, cost06, runRuleset07, type CombatState } from '../core'
import { CardPicture, frameUrl } from './Art041'
import { authored, EffectText, speech, type Line } from './Effects'
import { Glyph, glyphPath } from './Glyph'
import { cardUI, cardName, upgradeName, targetName, colors041 } from './catalog041'
import { live041 } from './live041'
import type { Aim } from './gesture'
import './card041.css'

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
  const state = upgradeName(physical.id, physical.upgrade, physical.temporaryUpgrade)
  const { id, processed, held, exhaust } = physical
  const base = s.festival ? cost06(s, uid).base : live.cost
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
    cardName(id, s.ruleset, !!state) + ' · ' + cardUI[id].rarity + ' · ' + live.role + ' · ' + live.target
  const summary = live.rows.flatMap((line, i) => (i ? [' · ', ...line] : line))
  const detail = [...flags, live.context].filter(Boolean).join(' · ')
  const label = [title, cardUI[id].subject, '정신력 ' + live.cost, speech(summary), detail]
    .filter(Boolean)
    .join(', ')
  return {
    ...live,
    base,
    active: !isAscentRuleset(s.ruleset) && live.active,
    state,
    processed,
    held,
    exhaust,
    mark,
    title,
    summary,
    detail,
    label,
  }
}
function Results({ rows, active }: { rows: Line[]; active?: boolean }) {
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
        const width = i ? (length > 19 ? 'lng' : '') : length > 14 ? 'lng' : length > 8 ? 'med' : ''
        return (
          <span
            key={i}
            ref={!i ? result : undefined}
            className={(i ? 'minor ' : 'mainline ') + width}
            data-current={(!i && active) || undefined}
          >
            <EffectText parts={parts} />
          </span>
        )
      })}
    </>
  )
}

export function Card041({
  id,
  upgrade = 0,
  size = 'full',
  live,
}: {
  id: string
  upgrade?: number | boolean
  size?: 'full' | 'tile' | 'mini' | 'hand'
  live?: ReturnType<typeof handView>
}) {
  const row = cardUI[id]
  const up = live?.state ?? upgradeName(id, Number(upgrade))
  const grade = row.rarity
  const [first, second = ''] = id.includes('_') ? id.split('_') : [id.slice(0, 2)]
  const mini = size === 'mini'
  const cost = live?.cost ?? effectiveCard(id, up ? 1 : 0, undefined, runRuleset07).cost
  const compact = size === 'tile' || size === 'hand'
  const lines = compact ? (up ? row.plusHand : row.hand) : up ? row.plusFace : row.face
  const rows = live?.rows ?? (lines ?? row.face).filter(Boolean).map(authored)
  const role = live?.role ?? row.role
  const dest = live?.target ?? targetName(row.target)
  const name = cardName(id, runRuleset07)
  const label = [
    cardName(id, runRuleset07, !!up),
    grade,
    '정신력 ' + cost,
    role,
    row.subject,
    dest,
    ...rows.map(speech),
  ].join(' · ')
  const style = {
    ...colors041,
    '--frameArt': 'url("' + frameUrl(grade) + '")',
    '--gradeTone': 'var(--band)',
  } as CSSProperties
  return (
    <span
      className={'card041' + (compact ? ' compact041' : '')}
      data-size={size}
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
        {!mini && (
          <span className="price041">
            {cost}
            {live && live.base !== cost && <s data-base-cost={live.base}>{live.base}</s>}
          </span>
        )}
        <span className="sheet041">
          <span className="ill">
            <CardPicture id={id} upgrade={up ? 1 : 0} lazy={mini} />
            {live?.mark && (
              <span className={live.mark === 'redLine' ? 'red-mark' : 'lost-page'}>
                <Glyph icon={live.mark} />
              </span>
            )}
            {!!live?.processed && (
              <span className="mod">
                <Glyph icon="process" />
                가공 +{live.processed}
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
              <span className={'cname' + (name.length >= 9 ? ' small' : '')}>
                {name}
                {up && !name.endsWith('+') && <i>+</i>}
              </span>
              <span className="sub041">
                <span>{row.subject}</span> · {dest}
              </span>
              <span className={live ? 'result041 effects' : 'result041'}>
                <Results rows={rows} active={live?.active} />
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
