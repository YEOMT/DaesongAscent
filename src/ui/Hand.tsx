import { Routes092, routeHint092 } from './v09/Hud092'
import { Badge, Card041, handView } from './Card041'
import { pairs } from '../content/advanced'
import { frameUrl } from './Art041'
import { cardName, cardUI } from './catalog041'
import { help } from './Help'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  isBuildRuleset,
  isAscentRuleset,
  processPreview,
  scrapPreview,
  cardKind,
  isAdvancedRuleset,
  choiceInfo,
  cardFace,
  battleCard,
  type CombatState,
  type FaceEffect,
} from '../core'
import { authored, Effect, speech, tone } from './Effects'
import { liveEffects } from './CardCopy'
import { CardArt } from './CardArt'
import { Glyph, symbolText } from './Glyph'
import type { Controls } from './useAim'
import type { HandDraw073 } from './v073/draws'
import { handTargets, resolveGesture } from './gesture'

import { Kind, kindLabel } from './Kind'
import { tilt074 } from './v074/input074'
import './v074/input074.css'
import { handLayout } from './handLayout'
import './mintHand.css'

// Animate a change on the same physical card, never a draw or a rerender.
function Value({ value }: { value: string }) {
  const holder = useRef<HTMLElement>(null)
  const prev = useRef(value)
  useLayoutEffect(() => {
    const el = holder.current!
    const before = prev.current
    prev.current = value
    const magnitudes = (v: string) =>
      v
        .split(/[×~+]/)
        .filter(Boolean)
        .map((t) => Number(t.replace('−', '-')))
    const old = magnitudes(before)
    const delta = magnitudes(value)
      .map((n, i) => n - (old[i] ?? 1))
      .find((n) => n !== 0)
    if (before === value || !delta) return
    el.dataset.delta = delta > 0 ? 'up' : 'down'
    if (!el.closest('[data-reduced="true"]') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], 120)
    const timer = setTimeout(() => delete el.dataset.delta, 680)
    return () => {
      clearTimeout(timer)
      delete el.dataset.delta
    }
  }, [value])
  return (
    <b className="live-value" ref={holder}>
      {value}
    </b>
  )
}
// Only the lane's border box and physical hand order affect card positions.
function useHandLane(order: string) {
  const hand = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const lane = hand.current!
    const cards = lane.querySelectorAll<HTMLElement>('button.card[data-uid]')
    const layout = () => {
      const boxes = handLayout(lane.clientWidth, lane.clientHeight, cards.length)
      boxes.forEach(({ w, h, left, top, hit, tilt }, i) => {
        const node = cards[i]
        node.dataset.edge = hit < w * 0.96 ? 'true' : 'false'
        node.dataset.thin = hit < 48 ? 'true' : 'false'
        node.dataset.low = h < 145 ? 'true' : 'false'
        node.style.setProperty('--fan-w', w + 'px')
        node.style.setProperty('--fan-h', h + 'px')
        node.style.setProperty('--cell', hit + 'px')
        node.style.setProperty('--tilt', tilt + 'deg')
        node.style.left = left + 'px'
        node.style.top = top + 'px'
      })
    }
    layout()
    const resize = new ResizeObserver(layout)
    resize.observe(lane, { box: 'border-box' })
    return () => resize.disconnect()
  }, [order])
  return hand
}

const symbols = { ATTACK: 'attack', BLOCK: 'block', BY_MODE: 'choice', SKILL: 'skill' }
function Edge({
  kind,
  effects,
  enhanced,
}: {
  kind: keyof typeof symbols
  effects?: readonly FaceEffect[]
  enhanced: boolean
}) {
  const primary = effects?.find(
    (e) =>
      !e.muted &&
      (kind === 'ATTACK'
        ? e.hits074?.length || e.icon === 'blade' || e.icon === 'eruption'
        : kind === 'BLOCK'
          ? e.block074 || e.icon === 'guard'
          : false),
  )
  const hits = primary?.hits074
  const value =
    hits && hits.length > 1 && hits.every((v) => v === hits[0]) ? hits[0] + '×' + hits.length : primary?.value
  return (
    <span
      className="edge-amount"
      aria-hidden="true"
      data-tone={kind === 'ATTACK' ? 'hit' : kind === 'BLOCK' ? 'guard' : 'ink'}
    >
      <Glyph icon={symbols[kind]} />
      {value && <b data-wide={value.length > 3}>{value}</b>}
      {enhanced && <i>+</i>}
    </span>
  )
}

export function Hand({
  s,
  c,
  busy,
  practice,
  draw,
}: {
  s: CombatState
  c: Controls
  busy: boolean
  practice?: string
  draw?: HandDraw073
}) {
  const { aim, opts, problem, ghost } = c
  const targets = handTargets(s, aim.uid)
  const { previewAim } = c
  const exchanging = !busy && !!s.advanced?.exchange
  const picking = !busy ? c.picking : undefined
  const [left, anchor] = useState(0)
  const hand = useHandLane(s.hand.join('/'))
  useLayoutEffect(() => {
    if (hand.current) draw?.(hand.current, s)
  }, [draw, s])
  const floating = problem?.uid || aim.uid
  useLayoutEffect(() => {
    const panel = hand.current!
    const el = panel.querySelector<HTMLElement>('[data-uid="' + floating + '"]')
    if (!el) return
    const align = () => {
      const r = el.getBoundingClientRect()
      anchor(Math.max(100, Math.min(innerWidth - 100, r.x + r.width / 2)))
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(panel)
    return () => observer.disconnect()
  }, [floating, s.hand])
  const modern = isBuildRuleset(s.ruleset)
  const branch = !modern && aim.uid && s.cards[aim.uid].id === 'EN06' ? cardFace(s, aim.uid).effects : null
  const dragged =
    ghost && modern && cardUI[s.cards[ghost.uid].id] ? handView(s, ghost.uid, previewAim) : undefined
  const drop = ghost && resolveGesture(s, aim, aim.over ?? '', c.chosen)
  const valid = !!(drop?.command || drop?.aim.confirmed)
  return (
    <>
      <div className="hand lane072" ref={hand} data-motion074={c.motion || undefined}>
        {s.lesson09?.society092 && <Routes092 s={s} />}
        {s.hand.map((uid, i) => {
          const selected = aim.uid === uid
          const instance = s.cards[uid]
          if (modern && cardUI[instance.id]) {
            const view = dragged && ghost?.uid === uid ? dragged : handView(s, uid, previewAim)
            const choosing = picking?.includes(uid)
            const actionable = choosing ?? (exchanging || targets.includes(uid))
            const cue = exchanging || (c.swap && choosing) ? '교환' : ''
            return (
              <button
                type="button"
                key={uid}
                className="card"
                {...c.bind(uid)}
                {...help('card-' + uid, {
                  title: view.title,
                  text: view.summary,
                  detail: cue || view.detail,
                })}
                data-triggered={(!isAscentRuleset(s.ruleset) && view.active) || undefined}
                data-choosing={choosing}
                data-actionable={actionable}
                data-processed={instance.processed}
                data-held={instance.held}
                data-testid={'card-' + i}
                data-uid={uid}
                data-peek={c.peekUid === uid || undefined}
                data-id={instance.id}
                data-red-line={view.mark === 'redLine' || undefined}
                data-bookmark={view.mark === 'lost' || undefined}
                data-subject={instance.id.slice(0, 2)}
                data-lit={instance.id === practice}
                data-poor={!actionable && !!view.reason}
                aria-label={[view.label, cue, routeHint092(s, uid)].filter(Boolean).join(', ')}
                aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
                aria-description={speech(authored(view.print.detail))}
                aria-pressed={selected || c.discard.includes(uid)}
                data-discard07={c.discard.includes(uid) || undefined}
                disabled={busy}
              >
                <span className="slide074">
                  <span className="lift074">
                    <span className="fan-face">
                      <Card041 id={instance.id} size="hand" live={view} />
                      <Edge kind={view.kind} effects={view.amounts} enhanced={!!instance.upgrade} />
                    </span>
                  </span>
                </span>
              </button>
            )
          }
          const living = s.enemies.filter((enemy) => enemy.hp)
          const previewTarget =
            living.length === 1
              ? living[0]
              : selected
                ? living.find((enemy) => enemy.instanceId === (aim.confirmed || aim.over))
                : undefined
          const next = cardFace(
            s,
            uid,
            selected ? aim.spend : undefined,
            selected ? aim.confirmed || aim.over : undefined,
            selected ? aim.mode : undefined,
            selected ? aim.waive : undefined,
          )
          const kind = cardKind(
            s,
            uid,
            selected ? aim.confirmed || aim.over : undefined,
            selected ? aim.mode : undefined,
          )
          const { card, effects, locked, summary: short, context } = next
          const actionId = s.cards[aim.uid]?.id
          const scrap =
            targets.includes(uid) && ['TE07', 'TE11'].includes(actionId) ? scrapPreview(s, uid) : undefined
          const process =
            targets.includes(uid) && ['TE05', 'TE13', 'TE19'].includes(actionId)
              ? processPreview(s, aim.uid, uid, previewTarget?.instanceId)
              : undefined
          const live = liveEffects(s, card, effects)
          const marked = s.enemies.some((e) => e.id === 'paper' && e.hp && e.marked === uid)
          const bookmarked = !marked && s.enemies.some((e) => e.hp && e.marked === uid)
          const up = !!s.cards[uid].upgrade
          const name = cardName(card.id, s.ruleset, up)
          const grade = cardUI[card.id]?.rarity
          const active = card.id === practice
          const summary =
            speech(live) ||
            effects
              .map((e) => symbolText(e.icon) + ' ' + e.value + (e.muted ? ' 조건 미충족' : ''))
              .join(', ')
          const constraint = exchanging
            ? '눌러서 교환'
            : locked === 'ENERGY'
              ? '정신력 부족'
              : locked === 'HP_COST'
                ? '체력 부족'
                : locked
                  ? '조건 미충족'
                  : ''
          const blocked = isAdvancedRuleset(s.ruleset) && locked && !exchanging && !targets.includes(uid)
          const reason =
            locked === 'CONDITION' || locked === 'TARGET' || locked === 'CHOICE'
              ? context || constraint
              : constraint
          const triggered = next.active
          const scrapHint = scrap?.damage
            ? '버리면 모두에게 ' + scrap.damage + ' 피해'
            : scrap?.block
              ? '버리면 방어 ' + scrap.block
              : ''
          return (
            <button
              key={uid}
              {...c.bind(uid)}
              {...help('card-' + uid, {
                title: name + ' · ' + kindLabel[kind],
                text: blocked ? reason : scrapHint || (live.length ? live : short || card.text),
                detail: blocked
                  ? ''
                  : [
                      marked
                        ? isAscentRuleset(s.ruleset)
                          ? '빨간 줄'
                          : '빨간 줄 · 남기면 다음 턴 압수'
                        : '',
                      constraint,
                      context,
                    ]
                      .filter(Boolean)
                      .join(' · '),
              })}
              data-triggered={triggered || undefined}
              data-choosing={picking?.includes(uid)}
              data-actionable={picking?.includes(uid) ?? (exchanging || targets.includes(uid))}
              data-processed={s.cards[uid].processed}
              data-boosted={!!previewTarget?.openingTurns && previewTarget.id !== 'stand'}
              data-held={s.cards[uid].held}
              type="button"
              className="card"
              data-testid={'card-' + i}
              data-uid={uid}
              data-peek={c.peekUid === uid || undefined}
              data-red-line={marked || undefined}
              data-bookmark={bookmarked || undefined}
              data-id={card.id}
              data-grade={grade}
              data-subject={pairs[card.id]?.subjects[0] ?? card.id.slice(0, 2)}
              data-partner={pairs[card.id]?.subjects[1]}
              data-lit={active}
              data-poor={!exchanging && !!locked && !targets.includes(uid)}
              aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
              aria-label={
                name +
                (marked
                  ? isAscentRuleset(s.ruleset)
                    ? ' 빨간 줄'
                    : ' 빨간 줄 · 남기면 다음 턴 압수'
                  : bookmarked
                    ? ' 책갈피'
                    : '') +
                (s.cards[uid].temporaryUpgrade ? ' 임시 강화' : up ? ' 강화' : '') +
                ', 정신력 ' +
                card.cost +
                ', ' +
                kindLabel[kind] +
                ', ' +
                (blocked ? reason : scrapHint || summary) +
                (process
                  ? ', 가공 후 ' +
                    (process.damage ? process.damage + ' 피해' : '방어 ' + process.block) +
                    ', 부품 ' +
                    process.parts +
                    '개 남음'
                  : '') +
                (isAdvancedRuleset(s.ruleset) ? '' : ' ' + constraint + '. ' + card.text)
              }
              aria-pressed={selected}
              disabled={busy}
            >
              <span className="slide074">
                <span className="lift074">
                  <span className="fan-face">
                    <span
                      className="face"
                      style={{ '--mint-frame': 'url("' + frameUrl(grade ?? '일반') + '")' } as CSSProperties}
                    >
                      <span className="mint-grade">
                        {grade && <Badge name={'Grade.' + grade} />}
                        {grade ?? '오염'}
                      </span>
                      <span className="art">
                        <CardArt id={card.id} ruleset={s.ruleset} upgrade={s.cards[uid].upgrade} />
                        {marked && (
                          <span className="red-mark" aria-hidden="true">
                            <Glyph icon="redLine" />
                          </span>
                        )}
                        {bookmarked && (
                          <span className="lost-page" aria-hidden="true">
                            <Glyph icon="lost" />
                          </span>
                        )}
                      </span>
                      <Kind kind={kind} />
                      {triggered && (
                        <span className="bonus-active" aria-hidden="true">
                          <Glyph icon="chain" />
                        </span>
                      )}
                      <span className="cost">{card.cost}</span>
                      <strong style={name.length >= 10 ? { fontSize: 'min(17px, 9.1cqw)' } : undefined}>
                        {name}
                      </strong>
                      <span className="marks">
                        {!!s.cards[uid].processed && (
                          <span>
                            <Glyph icon="process" />+{s.cards[uid].processed}
                          </span>
                        )}
                        {s.cards[uid].held && <Glyph icon="hold" />}
                        {['TE06', 'TE08', 'TE12'].includes(card.id) ? (
                          <span className="effect-caption" data-tone="flow">
                            소멸
                          </span>
                        ) : (
                          s.cards[uid].exhaust && <Glyph icon="exhaust" />
                        )}
                        {locked && !exchanging && !targets.includes(uid) && <Glyph icon="lock" />}
                      </span>
                      <span
                        className="effects"
                        data-long={effects.reduce((a, b) => a + b.value.length, 0) > 4}
                      >
                        {blocked ? (
                          <span className="requirement">{reason}</span>
                        ) : scrapHint ? (
                          <span className="scrap-result" data-tone={scrap!.damage ? 'hit' : 'guard'}>
                            {scrapHint}
                          </span>
                        ) : process ? (
                          <>
                            <span data-tone={process.damage ? 'hit' : 'guard'} data-effect="processed">
                              <Glyph icon={process.damage ? 'blade' : 'guard'} />
                              {process.damage || process.block}
                            </span>
                            {actionId === 'TE05' && (
                              <span data-tone="resource">
                                <Glyph icon="parts" />
                                {process.parts}
                              </span>
                            )}
                          </>
                        ) : (
                          effects.map(({ icon, value, muted, cost, damage, tone: color, spent }, index) => (
                            <span
                              key={icon + index}
                              data-muted={muted}
                              data-effect={icon}
                              data-tone={
                                muted
                                  ? 'quiet'
                                  : (color ??
                                    (icon === 'comeback'
                                      ? card.id === 'PE06'
                                        ? 'guard'
                                        : 'hit'
                                      : tone(icon)))
                              }
                            >
                              <Glyph icon={icon} empty={muted} />
                              {cost !== undefined ? (
                                <>
                                  <Effect kind={muted ? 'quiet' : 'guard'}>−{cost}</Effect>→{damage}
                                </>
                              ) : icon === 'finish' ? (
                                '공격 종료'
                              ) : muted && value === '+0' ? (
                                '상한'
                              ) : (
                                <Value value={value} />
                              )}
                              {icon === 'release' && !!spent && (
                                <Effect kind="guard">
                                  <Glyph icon="guard" />−{spent}
                                </Effect>
                              )}
                            </span>
                          ))
                        )}
                      </span>
                    </span>
                    <Edge kind={kind} effects={effects} enhanced={up} />
                  </span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {c.branches.length > 0 && (
        <div
          className="chips combat-modes"
          role="group"
          aria-label="효과 선택"
          style={{ left: `clamp(min(47vw, 180px), ${left}px, 100vw - min(47vw, 180px))` }}
        >
          {c.branches.map((q) => {
            const key = q.waive === true ? 'waive' : q.waive === false ? 'paid' : q.mode
            const card = battleCard(s, aim.uid)
            const heal =
              q.mode === 'heal'
                ? Math.min(
                    card.ops[0][2],
                    s.advanced!.payments.reduce((n, p) => n + p.left, 0),
                  )
                : 0
            return (
              <button
                type="button"
                key={key}
                data-testid={key}
                aria-label={q.label}
                onClick={(e) => c.branch(q, !e.detail)}
              >
                {q.mode === 'evade' ? (
                  <>
                    <Effect kind="guard">한 타 −{card.ops[1][1]}</Effect>
                    <Effect kind="hit">다음 공격 +{card.ops[1][2]}</Effect>
                  </>
                ) : (
                  <>
                    {q.waive === true ? (
                      <Effect kind="pay">지불 면제</Effect>
                    ) : q.waive === false ? (
                      <Effect kind="pay">체력 −{q.hpCost}</Effect>
                    ) : q.mode === 'free' ? (
                      <span>무료</span>
                    ) : null}
                    <Effect kind="hit">{q.damage} 피해</Effect>
                    {heal > 0 && <Effect kind="heal">체력 {heal} 회복</Effect>}
                    {q.heatGain > 0 && <Effect kind="resource">열 +{q.heatGain}</Effect>}
                    {q.waive === false && <Effect kind="guard">다음 턴 방어 +{s.advanced?.valve}</Effect>}
                  </>
                )}
              </button>
            )
          })}
        </div>
      )}
      {(opts.length > 0 || c.pay) && (
        <div
          className="chips amounts"
          style={{ left: `clamp(min(45vw, 150px), ${left}px, 100vw - min(45vw, 150px))` }}
        >
          {(c.pay ? (['free', 'paid'] as const) : opts).map((option) => {
            const n = typeof option === 'number' ? option : undefined
            const mode = typeof option === 'string' ? option : undefined
            const q = choiceInfo(s, aim.uid, n, mode, previewAim.confirmed || previewAim.over)
            return (
              <button
                key={option}
                data-testid={mode ?? 'spend-' + n}
                aria-label={q.label}
                disabled={!q.legal}
                onClick={(e) => (mode ? c.pay?.(mode, !e.detail) : c.choose(n!, !e.detail))}
              >
                {n !== undefined ? (
                  <span data-tone="resource">
                    <Glyph
                      icon={
                        s.lesson09?.v094 && s.cards[aim.uid].id.startsWith('HO')
                          ? 'Room.lunch'
                          : s.lesson09 && s.cards[aim.uid].id === 'PE14'
                            ? 'momentum'
                            : s.cards[aim.uid].id.startsWith('TE')
                              ? 'parts'
                              : 'heat'
                      }
                    />
                    {n === 0
                      ? '사용 안 함'
                      : n + (s.lesson09?.v094 && s.cards[aim.uid].id.startsWith('HO') ? ' 보관' : ' 사용')}
                  </span>
                ) : mode === 'paid' ? (
                  <span data-tone="pay">
                    <Glyph icon="hp_cost" />−{q.hpCost}
                  </span>
                ) : (
                  <span>무료</span>
                )}
                <span>
                  <Effect kind={q.damage ? 'hit' : 'guard'}>{q.effect}</Effect>
                  {q.heatGain > 0 && (
                    <Effect kind="resource">
                      <Glyph icon="heat" />+{q.heatGain}
                    </Effect>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      )}
      {c.hold && (
        <div className="chips" style={{ left }}>
          <button data-testid="hold" onClick={c.hold}>
            <Glyph icon="hold" />한 턴 보류
          </button>
        </div>
      )}
      {branch && (
        <div className="branch" style={{ left }}>
          <span data-tone="guard">
            <Glyph icon="guard" />+{branch[0].value}
          </span>
          <svg width="24" height="25" aria-hidden="true">
            <path d="M12 25V12L2 3M12 12 22 3" fill="none" stroke="currentColor" strokeWidth="3" />
          </svg>
          <span>
            <Glyph icon="convert" />
            <Effect kind="guard">−{branch[1].cost}</Effect>→<Effect kind="hit">{branch[1].damage}</Effect>
          </span>
        </div>
      )}
      {problem && (
        <span className="hint" style={{ left }} role="status">
          {problem.text}
        </span>
      )}
      {ghost && (
        <>
          <svg className="line" aria-hidden="true">
            <path
              d={
                'M' +
                ghost.from +
                ' ' +
                (ghost.top - 15) +
                ' Q' +
                (ghost.from + ghost.x) / 2 +
                ' ' +
                (ghost.y - 140) +
                ' ' +
                ghost.x +
                ' ' +
                ghost.y
              }
              stroke={valid ? '#397479' : '#212e48'}
              fill="none"
              strokeWidth="5"
              strokeDasharray="9 7"
            />
          </svg>
          <div
            aria-hidden="true"
            className="ghost"
            inert
            data-valid={valid}
            style={
              {
                left: ghost.x,
                top: ghost.y,
                '--tilt074': (c.motion ? tilt074(ghost.x - ghost.from) : 0) + 'deg',
              } as CSSProperties
            }
          >
            {dragged ? (
              <Card041 id={s.cards[ghost.uid].id} size="hand" live={dragged} />
            ) : (
              <CardArt id={s.cards[ghost.uid].id} ruleset={s.ruleset} upgrade={s.cards[ghost.uid].upgrade} />
            )}
          </div>
        </>
      )}
    </>
  )
}
