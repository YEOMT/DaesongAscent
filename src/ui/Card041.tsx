import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { effectiveCard, runRuleset04, type CombatState } from '../core'
import { pairs } from '../content/advanced'
import { CardPicture, frameUrl } from './Art041'
import { authored, EffectText, speech, type Line } from './Effects'
import { Glyph } from './Glyph'
import { cardUI, cardName, upgradeName, targetName, colors041 } from './catalog041'
import { live041 } from './live041'
import type { Aim } from './gesture'
import rarity from './v041/data/rarity.json'
import './card041.css'

const gradePath: Record<string, string> = {
  일반: 'M13 10 20 3 27 10 20 17Z',
  고급: 'M4 10 11 3 18 10 11 17ZM22 10 29 3 36 10 29 17Z',
  희귀: 'M0 10 6 4 12 10 6 16ZM12 10 20 0 28 10 20 20ZM28 10 34 4 40 10 34 16Z',
  전설: 'M3 3 13 9 20 0 27 9 37 3 33 16H7ZM7 18H33V20H7Z',
  융합: 'M0 10 10 0 20 10 10 20ZM20 10 30 0 40 10 30 20Z',
}
const rolePath: Record<string, string> = {
  공격: 'M3 17 7 21M6 14 10 18M5 20 9 16M8 13 18 3 22 2 21 7 11 16Z',
  방어: 'M12 2 21 5V11Q21 18 12 22Q3 18 3 11V5ZM12 7V17M7 12H17',
  유틸: 'M14 4Q9 6 11 12L3 19 6 22 14 14Q20 15 22 9L17 10 14 7Z',
  '공격·방어': 'M3 4 12 2 21 4 20 14 12 22 4 14ZM7 16 17 6M13 6H17V10',
}

export function handView(s: CombatState, uid: string, aim: Aim) {
  const physical = s.cards[uid]
  const live = live041(s, uid, aim)
  const state = upgradeName(physical.id, physical.upgrade, physical.temporaryUpgrade)
  const { id, processed, held, exhaust } = physical
  const enemy = s.enemies.find((e) => e.hp && e.marked === uid)
  const mark = enemy?.id === 'paper' ? 'redLine' : enemy ? 'lost' : undefined
  const flags = [
    mark === 'redLine' ? '빨간 줄 · 남기면 다음 턴 압수' : mark ? '책갈피' : '',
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
  return { ...live, state, processed, held, exhaust, mark, title, summary, detail, label }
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
  const [first, second = ''] = pairs[id]?.subjects ?? [id.slice(0, 2)]
  const mini = size === 'mini'
  const cost = live?.cost ?? effectiveCard(id, up ? 1 : 0, undefined, runRuleset04).cost
  const compact = size === 'tile' || size === 'hand'
  const lines = compact ? (up ? row.plusHand : row.hand) : up ? row.plusFace : row.face
  const rows = live?.rows ?? (lines ?? row.face).filter(Boolean).map(authored)
  const role = live?.role ?? row.role
  const dest = live?.target ?? targetName(row.target)
  const name = cardName(id, runRuleset04)
  const label = [
    cardName(id, runRuleset04, !!up),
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
    '--gradeTone': rarity[grade as keyof typeof rarity].tone,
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
          <svg viewBox="0 0 40 20">
            <path d={gradePath[grade]} />
          </svg>
          {grade}
        </span>
        {!mini && <span className="price041">{cost}</span>}
        <span className="sheet041">
          <span className="ill">
            <CardPicture id={id} />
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
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={rolePath[role] ?? rolePath['유틸']} />
                </svg>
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
