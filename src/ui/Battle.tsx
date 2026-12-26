import { useState, useRef, useEffect, useCallback, type ReactNode } from 'react'
import { cards, enemies, intentInfo, preview, type CombatState, type Command } from '../core'
import { advance, type BattleRecord } from '../persistence'
import { Actor, animateBattle } from '../presentation'
import { speedLabel, type SettingsProps } from '../app/preferences'
import { Icon, label, deckNames } from './common'
import { Classroom } from './Classroom'
import { Details, Result, type Detail } from './Details'
import { Forecast, hitLabel, play, predict } from './Forecast'
import { Hand } from './Hand'

type Props = SettingsProps & {
  record: BattleRecord
  save: (next: BattleRecord) => void
  home: () => void
  retry: () => void
  gear: ReactNode
}
function Vital({ name, actor }: { name: string; actor: { hp: number; maxHp: number; block: number } }) {
  return (
    <span className="vital">
      <b>{name}</b>
      <span className="life">
        <i style={{ width: (actor.hp / actor.maxHp) * 100 + '%' }} />
        <strong>
          <Icon name="heart" size={14} fill="#ff6252" />
          {actor.hp} / {actor.maxHp}
        </strong>
      </span>
      {!!actor.block && (
        <span className="block">
          <Icon name="shield" size={16} fill="#368dd4" />
          {actor.block}
        </span>
      )}
    </span>
  )
}
function Resources({ s }: { s: CombatState }) {
  const p = s.student,
    d = s.config.deck
  return (
    <span className="resources">
      {!!p.dodge && <span>회피 {p.dodge}</span>}
      {d === 'TE' && <span>부품 {p.parts}/4</span>}
      {(d === 'SC' || d === 'LIMIT') && (
        <span>{p.heat === 3 ? '과열 · 다음 정신력 −1' : '열 ' + p.heat + '/3'}</span>
      )}
      {d === 'PE' && <span>기세 {p.momentum}/3</span>}
      {p.primed && <span>펌핑 ×2</span>}
      {(d === 'PE' || d === 'LIMIT') && p.hp * 2 <= p.maxHp && <span>스파이크 ×2</span>}
    </span>
  )
}

export function Battle({ record, save, home, retry, gear, prefs, change }: Props) {
  const [s, display] = useState(record.state)
  const [selected, setSelected] = useState('')
  const [hovered, hover] = useState('')
  const [spend, setSpend] = useState(0)
  const [detail, show] = useState<Detail>()
  const [busy, lock] = useState(false)
  const playback = useRef<ReturnType<typeof animateBattle> | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLElement>(null)
  const oldDead = useRef<string[]>([])
  const last = useRef({ rev: s.rev, end: -Infinity })
  const select = useCallback((uid: string) => {
    setSelected(uid)
    hover('')
    setSpend(0)
  }, [])
  useEffect(
    () => () => {
      playback.current?.skip()
    },
    [],
  )
  useEffect(() => {
    playback.current?.setOptions(prefs)
  }, [prefs])
  const ended = !busy && (s.phase === 'WON' || s.phase === 'LOST')
  const uid = !busy && !detail && s.hand.includes(selected || hovered) ? selected || hovered : ''
  const card = uid ? cards[s.cards[uid].id] : null
  const forecasts = uid ? predict(s, uid, spend) : []
  const single = card?.target === 'one'
  const next = busy || ended ? null : preview(s, { kind: 'END_TURN', rev: s.rev })
  function submit(command: Command) {
    if (playback.current || busy || detail || ended || command.rev !== last.current.rev) return
    if (
      command.kind === 'END_TURN' &&
      prefs.speed === 0 &&
      matchMedia('(pointer:coarse)').matches &&
      performance.now() - last.current.end < 270
    )
      return
    const result = advance(record, command)
    if (!result.ok) return
    last.current.rev = result.record.state.rev
    if (command.kind === 'END_TURN') last.current.end = performance.now()
    oldDead.current = s.enemies.filter((e) => !e.hp).map((e) => e.instanceId)
    select('')
    lock(true)
    save(result.record)
    const after = result.record.state
    const running = animateBattle(stage.current!, s, after, result.events, prefs, display)
    playback.current = running
    // Recover if the browser suspends animation frames without reporting visibility.
    const deadline = window.setTimeout(running.skip, 2000)
    void running.done.finally(() => {
      clearTimeout(deadline)
      if (playback.current !== running) return
      playback.current = null
      lock(false)
      display(after)
    })
  }
  function drop(id: string, where: string) {
    const def = cards[s.cards[id].id]
    if (def.target === 'one' && where.startsWith('e')) submit(play(s, id, selected === id ? spend : 0, where))
    else if (def.target !== 'one' && where === 'use') submit(play(s, id, selected === id ? spend : 0))
    select('')
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.key === 'Escape') select('')
      if (!ended && !busy && /^[1-9]$/.test(e.key)) {
        const id = s.hand[Number(e.key) - 1]
        if (!id) return
        select(id === selected ? '' : id)
        requestAnimationFrame(() =>
          page.current
            ?.querySelector<HTMLElement>(
              '[data-actionable=true]:not(:disabled),[data-testid=use]:not(:disabled)',
            )
            ?.focus(),
        )
      }
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
        e.preventDefault()
        const controls = Array.from(
          page.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [],
        ).filter((x) => x.getClientRects().length)
        const i = controls.indexOf(document.activeElement as HTMLElement)
        controls[
          (i + controls.length + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1)) % controls.length
        ]?.focus()
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [s, ended, busy, selected, select])
  const duo = s.enemies.length === 2
  return (
    <main
      className="battle"
      data-busy={busy}
      ref={page}
      onClick={(e) => {
        if (!(e.target as Element).closest('button,.forecast,dialog')) select('')
      }}
    >
      {ended ? (
        <>
          <Classroom />
          <Result {...{ record, retry, home }} log={() => show('log')} />
        </>
      ) : (
        <>
          <header className="top">
            <div>
              <button className="square" data-testid="home" onClick={home} aria-label="전투실로">
                <Icon name="home" />
              </button>
              <span className="brand">{label}</span>
            </div>
            <div>
              <strong className="turn">{s.turn}턴</strong>
              <span className="seedtext">시드 {s.config.seed}</span>
            </div>
            <div>
              <button
                className="speed"
                title="연출 속도 바꾸기"
                aria-label={'연출 속도 ' + speedLabel[prefs.speed]}
                data-testid="speed"
                onClick={() => change({ ...prefs, speed: prefs.speed === 2 ? 0 : prefs.speed === 1 ? 2 : 1 })}
              >
                {speedLabel[prefs.speed]}
              </button>
              <button
                className="square"
                aria-label="전투 기록"
                data-testid="log"
                disabled={busy}
                onClick={() => {
                  select('')
                  show('log')
                }}
              >
                <Icon name="log" />
              </button>
              {gear}
            </div>
          </header>
          <div className="field" data-duo={duo}>
            <Classroom />
            <div className="danger" role="status">
              {busy ? (
                <button data-testid="skip" onClick={() => playback.current?.skip()}>
                  <Icon name="skip" />
                  건너뛰기
                </button>
              ) : (
                next?.ok && (
                  <span>
                    <Icon name="time" size={18} />턴 종료 시{' '}
                    <b>{next.loss ? '피해 ' + next.loss : '피해 없음'}</b> · 체력 {next.finalHp}
                  </span>
                )
              )}
            </div>
            <div className="stage" ref={stage}>
              <div className="fighter player" data-drop="use">
                <div className="figure">
                  <Actor id="student" kind="student" />
                </div>
                <div className="intent">
                  <Resources s={s} />
                </div>
                <Vital name="학생" actor={s.student} />
              </div>
              {s.enemies.map((e, i) => {
                const id = e.instanceId
                const index = s.enemies.filter((x) => x.hp > 0).indexOf(e)
                const p = forecasts[single ? index : 0]
                const can = !!(p?.ok && single && selected && e.hp > 0)
                const damage = p?.ok ? hitLabel(p, id) : ''
                const hidden = !e.hp && (!busy || oldDead.current.includes(id))
                const intent = intentInfo(s, e)
                return (
                  <button
                    className={'fighter foe slot' + i}
                    data-actionable={can}
                    data-drop={id}
                    data-testid={id}
                    key={id}
                    disabled={busy || !e.hp}
                    style={{ visibility: hidden ? 'hidden' : undefined }}
                    onClick={() => {
                      if (can) submit(play(s, uid, spend, id))
                      else if (!selected) {
                        select('')
                        show('enemy')
                      }
                    }}
                  >
                    <span className="intent">
                      {damage && p?.ok && (
                        <span className="hit-preview">
                          {damage}
                          {single && duo && <small>종료 시 체력 {p.finalHp}</small>}
                        </span>
                      )}
                      <span className={intent.block ? 'defend' : intent.hits.length ? 'attack' : 'wait'}>
                        <Icon
                          name={intent.block ? 'shield' : intent.hits.length ? 'blades' : 'time'}
                          size={18}
                        />
                        {intent.label}
                      </span>
                    </span>
                    <span className="figure">
                      <Actor id={id} kind={e.id} />
                    </span>
                    <Vital name={enemies[e.id].name} actor={e} />
                  </button>
                )
              })}
            </div>
            <div className="decision">
              {uid && (
                <Forecast
                  {...{ uid, s, spend, setSpend, forecasts }}
                  selected={!!selected}
                  cancel={() => select('')}
                  use={() => submit(play(s, uid, spend))}
                />
              )}
            </div>
          </div>
          <footer className="tray">
            <div className="left-tools">
              <div className="energy">
                <span>
                  <Icon name="bolt" size={30} fill="#ffcf3f" />
                  <strong>{s.student.energy}</strong>
                </span>
                정신력
              </div>
              <button
                data-testid="piles"
                aria-label={'카드 더미 · 뽑기 ' + s.draw.length + '장, 버림 ' + s.discard.length + '장'}
                title="뽑기 / 버림"
                disabled={busy}
                onClick={() => {
                  select('')
                  show('piles')
                }}
              >
                <Icon name="cards" />
                <span>
                  더미{' '}
                  <small>
                    {s.draw.length} / {s.discard.length}
                  </small>
                </span>
              </button>
            </div>
            <Hand {...{ state: s, selected, select, hover, drop, busy }} />
            <div className="right-tools">
              <span className="deckname">{deckNames[s.config.deck]} 덱</span>
              <button
                data-testid="end"
                className="primary end"
                disabled={busy}
                onClick={(e) => {
                  if (e.detail > 1) return
                  select('')
                  submit({ kind: 'END_TURN', rev: s.rev })
                }}
              >
                턴 종료 <Icon name="next" />
              </button>
            </div>
          </footer>
        </>
      )}
      {detail && <Details kind={detail} record={record} close={() => show(undefined)} />}
    </main>
  )
}
