import { flushSync } from 'react-dom'
import { ReadCard, HandList } from './BattleReadout'
import { RelicRail } from './Indicators'
import { name094 } from '../content/wall094'
import { RelicUse091, useGiftBack091 } from './Gifts091'
import { manual091 } from '../core/gifts091'
import { Selection09 } from './Selection09'
import { ExamStrip08 } from './v08/ExamStrip08'
import { CourseStrip, FieldProps, AfterDraw } from './Festival'
import { isVisitorId } from '../content/visitors'
import { useHero, useHeroLock } from './mintCassette/Hero'
import { MintIcon } from './mintCassette/MintIcon'
import { locationFor } from './mintCassette/location'
import {
  runRuleset08,
  runRuleset09,
  isRegularEncounter,
  isReviewDone,
  isCourseRuleset,
  actionName,
  plan,
  battleCard,
} from '../core'
import { currentLabel, intentCopy } from './IntentCopy'
import { resolved, speech, strike, EffectText } from './Effects'
import { useHelp } from './Help'
import './readability.css'
import './growth.css'
import './battle-choices.css'
import './classroom04.css'
import './v072/battle072.css'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  isBuildRuleset,
  isAscentRuleset,
  enemies,
  projectPlay,
  validate,
  type CombatState,
  type Command,
  type CombatEvent,
} from '../core'
import { advance, type BattleRecord } from '../persistence'
import type { RunState } from '../run'
import { Actor, animateBattle } from '../presentation'
import { speedLabel, type SettingsProps } from '../app/preferences'
import { Icon, Modal } from './common'
import { Classroom } from './Classroom'
import { Details, Result, type Detail } from './Details'
import { cardName, colors041, relicName } from './catalog041'
import { Hand } from './Hand'
import { useDraw073 } from './v073/draws'
import { useHandMotion074 } from './v074/handMotion074'
import { Beats, Intent05, Intent, Resources, Meters, Vital, EnemyStatus, BlockHelp } from './Indicators'
import { Glyph } from './Glyph'
import { useAim } from './useAim'
import { candidates, resolveGesture, type Aim } from './gesture'

type Step = { after: CombatState; events: readonly CombatEvent[]; finish?: () => void }
type Props = SettingsProps & {
  home: () => void
  gear: ReactNode
  origin?: RunState
  opening073?: () => string | undefined
} & (
    | {
        record: BattleRecord
        save: (next: BattleRecord) => void
        retry: () => void
        review?: boolean
        practice?: (skipped: boolean) => void
        run?: never
      }
    | {
        run: RunState
        execute: (cmd: Command) => Promise<Step | undefined>
        record?: never
        practice?: never
        review?: never
      }
  )
function narration(s: CombatState, events: readonly CombatEvent[]) {
  const actor = (id: string) => {
    const foe = s.enemies.find((x) => x.instanceId === id)
    return id === 'student'
      ? '학생'
      : foe
        ? (name094(s.config.encounter, foe.id) ?? enemies[foe.id].name)
        : '적'
  }
  return events
    .map((e) =>
      e.type === 'ADVANCED'
        ? relicName(e.effect, s.ruleset)
        : e.type === 'ENEMY_ACTED'
          ? actor(e.source) +
            (isAscentRuleset(s.ruleset) ? '' : ' ' + actionName(s.ruleset, e.move)) +
            (e.cancelled ? ' 취소' : '')
          : e.type === 'DAMAGE'
            ? actor(e.target) + ' ' + speech(resolved(e))
            : e.type === 'BLOCK_GAINED'
              ? actor(e.target) + ' 방어 ' + e.amount
              : e.type === 'CARD_PLAYED'
                ? cardName(e.cardId, s.ruleset, isBuildRuleset(s.ruleset) && !!e.upgrade)
                : e.type === 'TURN_CHANGED'
                  ? e.after + '턴'
                  : '',
    )
    .filter(Boolean)
    .join(', ')
}
function FirstTip({ tip }: { tip: 'burn' | 'process' }) {
  const [visible, set] = useState(false)
  useEffect(() => {
    const key = 'daesongAscent.seen.' + tip
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, '1')
    } catch {
      return
    }
    set(true)
    const timer = setTimeout(() => set(false), 2400)
    return () => clearTimeout(timer)
  }, [tip])
  return visible ? (
    <span className="first-tip" role="status">
      <Glyph icon={tip} />
      {tip === 'burn' ? '행동 전 화상' : '기본기 가공'}
    </span>
  ) : null
}
export function Battle(props: Props) {
  const { home, gear, record, run, prefs, change, practice } = props
  const [s, display] = useState(record?.state ?? run!.battle!)
  const draws = useDraw073(prefs, props.opening073)
  const [detail, show] = useState<Detail>()
  const [detailAim, remember] = useState<Aim>()
  const [busy, lock] = useState(false)
  const [spoken, speak] = useState('')
  useHeroLock(busy)
  const hero = useHero()
  const [panel, setPanel] = useState<'hand' | 'relics'>()
  const [input, device] = useState('touch')
  const playback = useRef<ReturnType<typeof animateBattle> | null>(null)
  const stage = useRef<HTMLDivElement>(null),
    page = useRef<HTMLElement>(null)
  const oldDead = useRef<string[]>([])
  const gate = useRef({ rev: s.rev, end: -Infinity, busy: false, alive: true })
  const ended = !busy && (props.review ? isReviewDone(s) : s.phase !== 'PLAYER')
  const b = isCourseRuleset(s.ruleset)
  const current = isAscentRuleset(s.ruleset)
  // A changing hint must not resize the field underneath a moving actor.
  const hintFrame = busy && run?.battle ? run.battle : s
  const handMotion = useHandMotion074(run, s, prefs, current && !practice && !props.review)
  const previewIntent = !current && (b || isRegularEncounter(s.config.encounter))
  const help = useHelp(page, s.rev, busy || ended || !!detail, inspect)
  const lesson = practice
    ? b
      ? s.turn > 1 || ended
        ? 'done'
        : undefined
      : ['BA02', 'BA01', 'end', 'done'][s.rev]
    : undefined
  const controls = useAim(
    s,
    page,
    busy || ended || !!detail,
    inspect,
    (cmd) => {
      void submit(cmd)
    },
    lesson,
    help,
    prefs,
  )
  const { previewAim: aim, reset } = controls
  function openHand() {
    help.close()
    setPanel('hand')
  }
  function inspect(uid?: string) {
    // Detail locks input and clears selection. Keep the exact frame the player inspected.
    if (uid) {
      remember(aim)
      page.current
        ?.querySelector<HTMLElement>('.hand [data-uid="' + uid + '"]')
        ?.focus({ preventScroll: true })
    }
    show(uid ? { uid } : 'enemy')
  }
  useEffect(() => {
    const hold = gate.current
    hold.alive = true
    return () => {
      hold.alive = false
      playback.current?.skip()
    }
  }, [])
  const motionOptions = useMemo(
    () => (props.review || practice ? { ...prefs, haptics: false } : prefs),
    [prefs, props.review, practice],
  )
  useEffect(() => {
    playback.current?.setOptions(motionOptions)
  }, [motionOptions])
  useEffect(() => {
    if (practice && lesson === 'done' && !busy) {
      const timer = setTimeout(() => practice(false), 1150)
      return () => clearTimeout(timer)
    }
  }, [practice, lesson, busy])
  const live = candidates(s, aim.uid, aim.mode)
  const exchange = !busy && !!s.advanced?.exchange
  const pending = !!s.festival?.pending || !!s.lesson09?.pending
  const lockTarget = !!s.festival && s.enemies.filter((e) => e.hp).length > 1
  const feint = aim.uid && s.cards[aim.uid].id === 'EN_PE'
  const target = aim.uid ? battleCard(s, aim.uid).target : null
  const pointed = aim.confirmed || aim.over
  const destination =
    target === 'all' ? 'auto' : pointed && live.includes(pointed) ? pointed : live.length === 1 ? live[0] : ''
  const projection = useMemo(() => {
    if (!aim.uid || !destination) return
    const { command } = resolveGesture(s, aim, destination)
    if (!command) return
    const r = projectPlay(s, command)
    return r.ok ? r : undefined
  }, [s, aim, destination])
  const [relic, selectRelic] = useState<string>()
  const reservation = s.gifts091 && Object.keys(s.gifts091.selected).at(-1)
  useGiftBack091(!!(relic || reservation) && !ended && !pending, () => {
    if (relic) selectRelic(undefined)
    else if (reservation) void submit({ kind: 'RELIC_USE', id: reservation, rev: s.rev, uids: [] })
  })
  const examUid = projection ? aim.uid : !aim.uid ? controls.examHover : undefined
  async function submit(command: Command) {
    const g = gate.current
    if (
      !g.alive ||
      g.busy ||
      busy ||
      detail ||
      ended ||
      g.rev !== command.rev ||
      document.querySelector('dialog[open]') ||
      validate(s, command)
    )
      return
    if (lesson && (command.kind === 'PLAY' ? s.cards[command.uid].id : 'end') !== lesson) return
    if (command.kind === 'END_TURN' && prefs.speed === 0 && performance.now() - g.end < 310) return
    handMotion.prepare(page.current)
    help.close()
    g.busy = true
    const endAt = command.kind === 'END_TURN' ? performance.now() : -Infinity
    const hadFocus = page.current?.contains(document.activeElement)
    reset()
    lock(true)
    oldDead.current = s.enemies.filter((e) => !e.hp).map((e) => e.instanceId)
    let step: Step | undefined
    try {
      if (props.run) step = await props.execute(command)
      else {
        const r = advance(props.record, command)
        if (!r.ok) return
        await props.save(r.record)
        step = { after: r.record.state, events: r.events }
      }
      if (!step) {
        handMotion.stop()
        return
      }
      if (!g.alive) {
        // Home was pressed while waiting for the cross-tab lock.
        step.finish?.()
        return
      }
      if (
        practice &&
        firstGuard.current === null &&
        step.events.some((e) => e.type === 'BLOCK_GAINED' && e.target === 'student')
      )
        firstGuard.current = step.after.rev
      g.rev = step.after.rev
      // Guard only consecutive turn ends. An accepted play starts a new input sequence.
      g.end = endAt
      handMotion.begin(step.events)
      const frame = draws.begin(run, s, step.events, display)
      const running = animateBattle(stage.current!, s, step.after, step.events, motionOptions, frame, () => {
        draws.stop()
        handMotion.stop()
      })
      playback.current = running
      const deadline = window.setTimeout(running.skip, (s.dawn ? 8000 : 4000) + running.extraMs)
      try {
        await running.done
      } finally {
        clearTimeout(deadline)
      }
    } catch (error) {
      handMotion.stop()
      console.warn('전투 연출 중단', error)
    } finally {
      playback.current = null
      if (g.alive) {
        g.busy = false
        lock(false)
        if (step) {
          handMotion.commit(step.after, step.events)
          display(step.after)
          speak(narration(s, step.events))
          step.finish?.()
          if (hadFocus)
            requestAnimationFrame(() => {
              if (document.activeElement === document.body)
                page.current
                  ?.querySelector<HTMLElement>(
                    '.choose-color button,.card[data-choosing=true],.card:not(:disabled),[data-testid=end],.result button',
                  )
                  ?.focus({ preventScroll: true })
            })
        }
      }
    }
  }
  function fighter(id: string) {
    const self = id === 'student',
      can = live.includes(id)
    const active = can && (target === 'all' || live.length === 1 || (pointed || controls.chosen) === id)
    return {
      'data-actionable': can,
      'data-aim': active ? 'strong' : can ? 'candidate' : '',
      'data-drop': id,
      'data-testid': id,
      'aria-pressed': !self && lockTarget ? controls.chosen === id : undefined,
      onClick: (e: { detail: number }) => {
        if (aim.uid) controls.target(id, !e.detail)
        else if (!self && lockTarget) controls.chooseEnemy(id)
        else if (!self && current)
          stage.current?.querySelector<HTMLButtonElement>(`[data-testid="intent-${id}"]`)?.click()
        else if (!self) show('enemy')
        else show('piles')
      },
      onPointerEnter: () => controls.over(id),
      onPointerLeave: () => controls.over(''),
      onFocus: () => controls.over(id),
      onBlur: () => controls.over(''),
    }
  }
  const p = s.student
  const loan = hintFrame.turn === 1 ? hintFrame.openingLoan : undefined
  const course = run ?? props.origin
  const place = locationFor(s, course)
  const roomLabel =
    place.place === 'alley'
      ? '골목길'
      : place.place === 'field'
        ? '운동장'
        : place.zone === 1
          ? '복도'
          : place.zone === 2
            ? '음악실'
            : place.zone === 3
              ? '축제 전야'
              : place.zone === 4
                ? '졸업일 새벽'
                : '교실'
  const firstGuard = useRef<number | null>(null)
  const tutorial =
    practice && b && !lesson && s.rev === 0
      ? '칼날을 눌러 보고 방패로 막아 봐.'
      : practice && b && !lesson && p.block > 0 && s.rev === firstGuard.current
        ? '남은 방어는 다음 턴에 사라져.'
        : lesson === 'BA02'
          ? input === 'key'
            ? '방패 · Enter'
            : input === 'mouse'
              ? '칼날 7. 방패를 더블클릭해 봐.'
              : '방패를 고르고 학생을 눌러 봐.'
          : lesson === 'BA01'
            ? input === 'key'
              ? hero === 'girl'
                ? '연필 내려긋기 · Enter'
                : '펜 찌르기 · Enter'
              : hero === 'girl'
                ? '연필 내려긋기를 교과서로 끌어 봐.'
                : '펜을 교과서로 끌어 봐.'
            : lesson === 'end'
              ? '턴을 끝내 봐.'
              : ''
  return (
    <main
      className="battle mint-board"
      data-count={s.enemies.length}
      data-tempo08={
        s.ruleset === runRuleset08 ||
        s.ruleset === runRuleset09 ||
        s.ruleset === 'run-0.9.1' ||
        s.ruleset === 'run-0.9.2' ||
        s.ruleset === 'run-0.9.3' ||
        s.ruleset === 'run-0.9.4' ||
        undefined
      }
      data-gifts={!!s.gifts091 || undefined}
      data-mint-zone={place.zone}
      data-mint-hero={hero}
      data-ascent={current || undefined}
      data-festival={!!s.festival || undefined}
      data-dawn={!!s.dawn || undefined}
      data-v041={isBuildRuleset(s.ruleset) || undefined}
      style={colors041}
      data-busy={busy}
      data-lesson={lesson}
      data-reduced={prefs.reduced}
      ref={page}
      onClickCapture={(e) => {
        if (!s.gifts091 || busy || pending || ended) return
        if (s.lesson09?.society092 && (e.target as Element).closest('[data-resource="trade"]')) {
          e.stopPropagation()
          help.close()
          void submit({ kind: 'TRADE092', rev: s.rev })
          return
        }
        const b = (e.target as Element).closest<HTMLButtonElement>('button[data-relic]')
        const id = b?.dataset.relic
        if (!id || !manual091.includes(id) || b?.getAttribute('aria-disabled') === 'true') return
        e.stopPropagation()
        help.close()
        if (panel === 'relics') flushSync(() => setPanel(undefined))
        if (id === 'B12' || s.gifts091.selected[id])
          void submit({ kind: 'RELIC_USE', rev: s.rev, id, uids: [] })
        else selectRelic(id)
      }}
      onPointerDown={(e) => device(e.pointerType)}
      onKeyDown={() => device('key')}
      onClick={(e) => {
        if (!(e.target as Element).closest('button,dialog')) reset()
      }}
    >
      <span className="sr" role="status">
        {spoken}
      </span>
      {help.layer}
      {panel === 'hand' && <HandList s={s} c={controls} close={() => setPanel(undefined)} />}
      {panel === 'relics' && (
        <Modal title="보유 유물" close={() => setPanel(undefined)}>
          <RelicRail s={s} expanded />
        </Modal>
      )}
      {relic && !busy && s.gifts091 && (
        <RelicUse091 key={relic} id={relic} s={s} submit={submit} close={() => selectRelic(undefined)} />
      )}

      {!current &&
        run &&
        'mode' in run &&
        run.mode === 'regular' &&
        !ended &&
        !busy &&
        !detail &&
        (s.enemies.some((e) => e.hp && e.burn) ? (
          <FirstTip key="burn" tip="burn" />
        ) : aim.uid &&
          ['TE05', 'TE13', 'TE19'].includes(s.cards[aim.uid]?.id) &&
          live.some((t) => s.cards[t]) ? (
          <FirstTip key="process" tip="process" />
        ) : null)}
      {ended && props.review ? (
        <div className="result" data-testid="review-result">
          <Classroom state={s} run={course} />
          <section className="paper">
            <h1>복습 끝!</h1>
            <p>등반의 체력과 덱은 그대로예요.</p>
            <div className="row wrap">
              <button data-testid="again" onClick={props.retry}>
                다시 연습
              </button>
              <button className="primary" data-testid="back-review" onClick={home}>
                돌아가기
              </button>
            </div>
          </section>
        </div>
      ) : ended && record && !props.run && !practice ? (
        <>
          <Classroom state={s} run={course} />
          <Result record={record} retry={props.retry} home={home} log={() => show('log')} />
        </>
      ) : (
        <>
          <header className="top">
            <div data-mint-panel="">
              {props.review ? (
                <button data-testid="exit-review" onClick={home}>
                  <Icon name="left" size={16} />
                  돌아가기
                </button>
              ) : practice ? (
                <button data-testid="skip-practice" onClick={() => practice(true)}>
                  건너뛰기
                </button>
              ) : (
                <button className="square" data-testid="home" onClick={home} aria-label="로비로">
                  <Icon name="home" />
                </button>
              )}
              <strong className="room-label">
                {props.review ? (
                  '복습'
                ) : practice ? (
                  '실습'
                ) : current ? (
                  <>
                    <span>{place.zone + 1}구간</span>
                    {place.period}층
                  </>
                ) : course ? (
                  <>
                    <span>{course.course === 'afterSchool' ? '방과 후' : place.zone + 1 + '구간'}</span>{' '}
                    {place.period}교시
                  </>
                ) : (
                  '전투실'
                )}
                <span>{roomLabel}</span>
              </strong>
            </div>
            <RelicRail
              s={s}
              open={() => {
                help.close()
                setPanel('relics')
              }}
            />
            {!!s.draw.length &&
              s.festival?.exchange &&
              !s.played.length &&
              !busy &&
              !pending &&
              !exchange && (
                <div data-mint-panel="">
                  <button
                    type="button"
                    aria-pressed={controls.swap}
                    data-testid="exchange-open"
                    onClick={controls.openSwap}
                  >
                    교환
                  </button>
                </div>
              )}
            <div className="battle-tools" data-mint-panel="">
              {busy && (
                <button
                  className="square"
                  data-testid="skip"
                  aria-label="연출 건너뛰기"
                  onClick={() => playback.current?.skip()}
                >
                  <Icon name="skip" />
                </button>
              )}
              <button
                className="speed"
                aria-label={'연출 속도 ' + speedLabel[prefs.speed]}
                data-testid="speed"
                onClick={() => change({ ...prefs, speed: prefs.speed === 2 ? 0 : prefs.speed === 1 ? 2 : 1 })}
              >
                {speedLabel[prefs.speed]}
              </button>
              {!practice && (
                <>
                  <button
                    className="square"
                    aria-label="전투 기록"
                    data-testid="log"
                    disabled={busy}
                    onClick={() => {
                      reset()
                      show('log')
                    }}
                  >
                    <Icon name="log" />
                  </button>
                  <div onClickCapture={reset}>{gear}</div>
                </>
              )}
            </div>
          </header>
          <div
            className="field"
            data-visitor={isVisitorId(s.enemies[0].id)}
            data-drop="floor"
            data-duo={s.enemies.length >= 2}
            data-trio={s.enemies.length === 3 || undefined}
          >
            <Classroom state={s} run={course} />
            <div className="stage" ref={stage}>
              <FieldProps s={s} />
              <div
                className="fighter player"
                data-aim={fighter('student')['data-aim']}
                data-selectable={live.includes('student')}
              >
                <Resources s={s} forecast={projection} />
                <BlockHelp s={s} />
                <button
                  className="target"
                  {...fighter('student')}
                  disabled={busy}
                  aria-label={
                    '학생, 체력 ' +
                    p.maxHp +
                    ' 중 ' +
                    p.hp +
                    ', 방어 ' +
                    p.block +
                    ', 정신력 ' +
                    p.energy +
                    (feint
                      ? ', 한 타 감소와 다음 공격 강화'
                      : target === 'student-or-one'
                        ? ', 방어 유지'
                        : '')
                  }
                >
                  <span className="figure">
                    <Actor state={s} id="student" kind="student" />
                  </span>
                  <Vital name="학생" actor={p} spent={projection?.blockSpent} />
                </button>
              </div>
              {!current && s.enemies.some((e) => e.hp && e.intent === 'echo' && !plan(s, e).cancelled) && (
                <div className="echo-link" aria-hidden="true" />
              )}
              {s.enemies.map((e, i) => {
                const id = e.instanceId
                const hits = projection?.hits.filter((h) => h.target === id) ?? []
                const direct = current ? hits.filter((h) => h.direct).map((h) => h.raw) : []
                const estimate = direct.length ? strike(direct) : undefined
                const hidden = !e.hp && (e.id === 'piece' || !busy || oldDead.current.includes(id))
                const name = name094(s.config.encounter, e.id) ?? enemies[e.id].name
                const now = current ? currentLabel(s, e) : undefined
                const label = now?.label ?? intentCopy(s, e).label
                return (
                  <div
                    key={id}
                    className={'fighter foe slot' + i}
                    data-selectable={live.includes(id)}
                    data-aim={fighter(id)['data-aim']}
                    style={{ visibility: hidden ? 'hidden' : undefined }}
                  >
                    {now ? (
                      e.hp > 0 &&
                      !e.sleeping &&
                      e.id !== 'stand' && <Intent05 id={id} now={now} s={s} e={e} />
                    ) : (
                      <Intent
                        s={s}
                        e={e}
                        lit={lesson === 'BA02' || !!(practice && b && s.rev === 0)}
                        counts={previewIntent ? projection : undefined}
                        preview={
                          projection?.enemies && projection.student && previewIntent
                            ? {
                                ...s,
                                student: projection.student,
                                enemies: projection.enemies,
                                advanced: s.advanced
                                  ? { ...s.advanced, machine: projection.machine }
                                  : undefined,
                              }
                            : undefined
                        }
                      />
                    )}
                    <EnemyStatus s={s} e={e} />
                    <BlockHelp s={s} e={e} />
                    <button
                      className="target"
                      {...fighter(id)}
                      disabled={busy || !e.hp}
                      aria-label={
                        name +
                        ', 체력 ' +
                        e.maxHp +
                        ' 중 ' +
                        e.hp +
                        ', 방어 ' +
                        e.block +
                        ', 이번 행동 ' +
                        label +
                        (estimate ? ', 조준 ' + speech([estimate]) : '') +
                        (target === 'student-or-one' ? ', 공격 전환' : '')
                      }
                    >
                      {p.reserve?.target === id && (
                        <span className="marker">
                          <Glyph icon="bookmark" />
                        </span>
                      )}
                      <span className="figure">
                        <Actor key={s.config.encounter + ':' + id} state={s} id={id} kind={e.id} />
                      </span>
                      {estimate && (
                        <span className="estimate072" data-surface="light" aria-hidden="true">
                          <Glyph icon="blade" />
                          <EffectText parts={[estimate]} />
                        </span>
                      )}
                      <Vital
                        name={name}
                        actor={e}
                        loss={hits.reduce((a, b) => a + b.damage, 0)}
                        spent={hits.reduce((a, b) => a + b.blocked, 0)}
                      />
                    </button>
                  </div>
                )
              })}
            </div>
            {practice && b && s.rev === 0 && (
              <svg className="finger" viewBox="0 0 36 40" aria-hidden="true">
                <path
                  d="M13 36L4 21q-2-5 3-4l5 4V5q0-5 5-2v12q4-4 6 1 4-2 5 2l5 2-3 16Z"
                  fill="#ffd88f"
                  stroke="#182644"
                  strokeWidth="2.4"
                />
              </svg>
            )}
            {tutorial && <div className="coach">{tutorial}</div>}
            {lesson === 'BA01' && !prefs.reduced && (
              <svg className="demo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M22 100 Q34 44 70 58" pathLength="1" />
              </svg>
            )}
          </div>
          <div className="health-band">
            <button
              type="button"
              className="turn"
              aria-label={s.turn + '턴 · 손패 ' + s.hand.length + '장 펼치기'}
              data-testid="hand-list"
              disabled={busy}
              onClick={openHand}
            >
              {s.turn}턴
            </button>
          </div>
          <ExamStrip08 s={hintFrame} aimUid={busy || detail || ended ? undefined : examUid} />
          <div className="battle-readout">
            <div className="subject-row">
              <Meters s={s} forecast={projection} />
              <CourseStrip s={s}>
                <Beats s={s} />
              </CourseStrip>
            </div>
            {!busy && !pending && <ReadCard s={s} c={controls} inspect={inspect} />}
          </div>
          <footer className="tray">
            <div className="left-tools">
              <div
                className="energy"
                aria-label={'정신력 ' + p.energy + (loan ? ', 이번 턴 대여 ' + loan : '')}
              >
                <strong>{p.energy}</strong>
                <small>{loan ? '대여 +' + loan : '정신력'}</small>
              </div>
              <button
                data-testid="piles"
                data-pile="discard"
                aria-label={'카드 더미 · 뽑기 ' + s.draw.length + '장, 버림 ' + s.discard.length + '장'}
                disabled={busy}
                onClick={() => {
                  reset()
                  show('piles')
                }}
              >
                <MintIcon name="Preview.draw" size={18} />
                <span>뽑을 카드</span>
                {s.draw.length}
                <span className="mobile-pile">/ {s.discard.length}</span>
              </button>
            </div>
            <button
              className="spread"
              title="손패 펼치기"
              aria-label={'손패 ' + s.hand.length + '장 펼치기'}
              data-testid="hand-spread"
              disabled={busy}
              onClick={openHand}
            >
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <path d="m6 19-4-13 4-1m12 14 4-13-4-1M8 3h8v15H8zM6 21h12" />
              </svg>
              {s.hand.length}
            </button>
            <Hand
              s={s}
              c={controls}
              busy={busy}
              practice={lesson}
              draw={(lane, frame) => {
                handMotion.paint(lane, frame)
                draws.paint(lane, frame)
              }}
            />
            {!busy && s.lesson09?.pending && <Selection09 key={s.rev} s={s} submit={submit} />}
            {!busy && s.festival?.pending && <AfterDraw s={s} submit={submit} discard={controls.discard} />}
            {!busy && controls.swap && (
              <div className="chips exchange" role="group" aria-label="손패 교환">
                <span>교환할 카드 한 장</span>
                <button type="button" onClick={() => void submit({ kind: 'EXCHANGE', rev: s.rev })}>
                  건너뛰기
                </button>
              </div>
            )}
            {exchange && (
              <div className="chips exchange" role="group" aria-label="영어 과학 연계">
                <span role="status">
                  손패 한 장을 눌러 교환
                  <br />
                  <small>새로 뽑고 선택한 카드는 맨 아래로</small>
                </span>
                <button
                  type="button"
                  data-testid="exchange-skip"
                  onClick={() => void submit({ kind: 'EXCHANGE', rev: s.rev })}
                >
                  건너뛰기
                </button>
              </div>
            )}
            <div className="right-tools">
              <button
                data-mint-button="primary"
                data-testid="end"
                className="primary end"
                data-lit={lesson === 'end' || !!(practice && b && s.student.energy < 1)}
                disabled={busy || exchange || pending || controls.swap}
                onClick={(e) => {
                  if (e.detail <= 1) {
                    reset()
                    void submit({ kind: 'END_TURN', rev: s.rev })
                  }
                }}
              >
                턴 종료 <Icon name="next" />
              </button>

              <button
                type="button"
                className="discard-view"
                aria-label={'버린 카드 ' + s.discard.length + '장 보기'}
                disabled={busy}
                onClick={() => {
                  reset()
                  show('discard')
                }}
              >
                <MintIcon name="Preview.discard" size={18} />
                <span>버린 카드</span> {s.discard.length}
              </button>
            </div>
          </footer>
        </>
      )}
      {detail && (
        <Details
          kind={detail}
          aim={detailAim}
          review={props.review}
          s={s}
          record={record}
          run={run}
          close={() => show(undefined)}
        />
      )}
    </main>
  )
}
