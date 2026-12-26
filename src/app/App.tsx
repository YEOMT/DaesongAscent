import { createPracticeB, createPracticeC } from '../core'
import { isCourseRun, isC, is03, rulesC, rules03 } from '../run'
import { scene } from '../audio/music'
import { useSound } from '../audio/sound'
import { useEffect, useRef, useState } from 'react'
import { createRecord, loadRecord, saveRecord, type BattleRecord } from '../persistence'
import {
  RUN_KEY,
  advanceRun,
  loadRun,
  commitRun,
  newRunId,
  createRun,
  type RunState,
  type RunAction,
} from '../run'
import type { BattleConfig, Command } from '../core'
import { usePrefs, Settings } from './preferences'
import { Lobby } from '../ui/Lobby'
import { Battle } from '../ui/Battle'
import { Classroom } from '../ui/Classroom'
import { Ascent } from '../ui/Ascent'
import { Export, Icon, Modal } from '../ui/common'
import '../ui/ascent.css'

const key = 'daesongAscent.tutorial.v1'
function practiced() {
  try {
    return ['done', 'skipped'].includes(localStorage.getItem(key) ?? '')
  } catch {
    return false
  }
}
function Practice({
  finish,
  modern,
  current,
  preferences,
}: {
  modern: boolean
  current?: boolean
  preferences: ReturnType<typeof usePrefs>
  finish: (skip: boolean) => void
}) {
  const [record, save] = useState(() => {
    const base = createRecord({ deck: 'SC', encounter: 'BOOK', seed: 20261226 })
    return modern ? { ...base, state: current ? createPracticeC() : createPracticeB() } : base
  })
  return (
    <Battle
      {...preferences}
      save={save}
      record={record}
      home={() => finish(true)}
      retry={() => finish(true)}
      gear={null}
      practice={finish}
    />
  )
}
export function App() {
  const [stored, setStored] = useState(loadRecord)
  const [slot, refresh] = useState(loadRun)
  const [view, go] = useState<'lobby' | 'lab' | 'run'>('lobby')
  const [session, setSession] = useState(0)
  const [settings, configure] = useState(false)
  const [rehearse, practice] = useState(false)
  const [stale, halt] = useState(false)
  const [confirm, ask] = useState<BattleConfig>()
  const [seed, propose] = useState<string>()
  const [failedSave, setFailedSave] = useState(false)
  const [issue, warn] = useState('')
  const prefs = usePrefs()
  const record = stored.record,
    run = slot.state
  const latest = useRef(slot),
    pending = useRef(false),
    trained = useRef(practiced())
  useSound(scene(view, rehearse, run), prefs.prefs)
  const inRun = view === 'run'
  function save(next: BattleRecord) {
    setStored({ record: next, unavailable: !saveRecord(next), error: null, raw: null })
  }
  function enter(config?: BattleConfig) {
    if (config) save(createRecord(config))
    ask(undefined)
    setSession((n) => n + 1)
    go('lab')
  }
  function home() {
    refresh(latest.current)
    go('lobby')
    warn('')
  }
  useEffect(() => {
    function external(e: StorageEvent) {
      if (
        (e.key === RUN_KEY || e.key === null) &&
        !latest.current.unavailable &&
        e.newValue !== latest.current.raw
      ) {
        if (inRun || seed !== undefined) halt(true)
        else {
          latest.current = loadRun()
          refresh(latest.current)
        }
      }
    }
    window.addEventListener('storage', external)
    return () => window.removeEventListener('storage', external)
  }, [inRun, seed])
  function reload() {
    const now = loadRun()
    refresh(now)
    latest.current = now
    halt(false)
    propose(undefined)
    warn('')
    configure(false)
    setSession((n) => n + 1)
    go(now.state ? 'run' : 'lobby')
  }
  async function persist(next: RunState) {
    if (pending.current || stale || latest.current !== slot) return
    pending.current = true
    try {
      const saved = await commitRun(slot, next)
      if (!saved) {
        halt(true)
        return
      }
      if (saved.unavailable && !slot.unavailable && slot.raw !== null) {
        setFailedSave(true)
        return
      }
      latest.current = saved
      return () => refresh(latest.current)
    } finally {
      pending.current = false
    }
  }
  async function start(n: number) {
    const done = await persist(createRun(n, newRunId(), rules03))
    if (done) {
      done()
      propose(undefined)
      go('run')
      setSession((x) => x + 1)
    }
  }
  async function step(action: RunAction) {
    if (!run || stale || pending.current || latest.current !== slot) return
    // The separate 20-period after-school course keeps the original v0.2-C rules.
    const initial =
      is03(run) && run.rev === 0 && action.kind === 'REGISTER' && action.course === 'afterSchool'
        ? createRun(run.seed, run.runId, rulesC)
        : run
    const result = advanceRun(initial, action)
    if (!result.ok) {
      warn(result.error)
      return
    }
    const picked =
      action.kind === 'REWARD'
        ? action.card
        : action.kind === 'PICK_STARTER' || action.kind === 'COMMIT_COURSE'
          ? action.id
          : null
    const source = picked && document.querySelector<HTMLElement>('[data-offer="' + picked + '"] .sample-art')
    const destination = document.querySelector<HTMLElement>('[data-testid=run-deck]')
    const finish = await persist(result.state)
    if (!finish) return
    warn('')
    if (
      source &&
      destination &&
      !prefs.prefs.reduced &&
      prefs.prefs.speed &&
      result.state.deck.length === run.deck.length + 1
    ) {
      const from = source.getBoundingClientRect(),
        to = destination.getBoundingClientRect()
      const token = source.cloneNode(true) as HTMLElement
      token.setAttribute('aria-hidden', 'true')
      Object.assign(token.style, {
        position: 'fixed',
        zIndex: '30',
        left: from.left + 'px',
        top: from.top + 'px',
        width: from.width + 'px',
        height: from.height + 'px',
        pointerEvents: 'none',
        borderRadius: '12px',
        background: '#fff1c3',
        border: '3px solid #d89312',
      })
      document.body.append(token)
      const motion = token.animate(
        [
          { transform: 'none' },
          {
            transform:
              'translate(' +
              (to.x + to.width / 2 - from.x - from.width / 2) +
              'px,' +
              (to.y + to.height / 2 - from.y - from.height / 2) +
              'px) scale(.18) rotate(10deg)',
            opacity: 0,
          },
        ],
        { duration: 420 / prefs.prefs.speed, easing: 'ease-in' },
      )
      motion.onfinish = motion.oncancel = () => token.remove()
    }
    if (result.combat) return { after: result.combat, events: result.events, finish }
    finish()
  }
  async function complete(skip: boolean) {
    if (pending.current || stale) return
    await step({ kind: 'READY' })
    if (latest.current.state?.phase !== 'BATTLE') return
    trained.current = true
    try {
      localStorage.setItem(key, skip ? 'skipped' : 'done')
    } catch {
      /* Memory only. */
    }
  }
  const gear = (
    <button className="square" data-testid="settings" aria-label="설정" onClick={() => configure(true)}>
      <Icon name="settings" size={23} />
    </button>
  )
  const actions = (
    <section className="start-run">
      {run && (
        <button data-testid="resume-run" className="primary" onClick={() => go('run')}>
          <Icon name="play" fill="currentColor" />
          {run.phase === 'RESULT'
            ? '결과 보기'
            : run.phase === 'STARTER'
              ? '첫 카드 선택'
              : '이어하기'} · {run.period}교시
        </button>
      )}
      <button data-testid="new-run" className={run ? '' : 'primary'} onClick={() => propose('20261226')}>
        <Icon name="star" fill="#fff1b9" />
        {run ? '새 등반' : '첫 등반'}
        {!run && <small>40교시 · 두 과목 융합</small>} <Icon name="right" />
      </button>
      {slot.error && (
        <div className="alert" data-testid="run-error">
          <p>{slot.error} 등반 원본을 보관하세요.</p>
          <Export run data={slot.raw!} />
        </div>
      )}
    </section>
  )
  const valid = seed !== undefined && /^\d{1,10}$/.test(seed) && Number(seed) <= 4294967295
  return (
    <>
      <div hidden={rehearse}>
        {view === 'lab' && record ? (
          <Battle
            key={session}
            {...prefs}
            record={record}
            gear={gear}
            save={save}
            home={home}
            retry={() => enter(record.config)}
          />
        ) : inRun && run ? (
          run.phase === 'TUTORIAL' ? (
            <Practice
              modern={isCourseRun(run)}
              current={isC(run) || is03(run)}
              preferences={prefs}
              finish={complete}
            />
          ) : run.phase === 'BATTLE' ? (
            <Battle
              key={run.runId + '-' + run.period + '-' + session}
              {...prefs}
              run={run}
              gear={gear}
              home={home}
              execute={(cmd: Command) => step({ kind: 'COMBAT', command: cmd })}
            />
          ) : (
            <Ascent
              key={run.runId + '-' + run.rev}
              {...{ run, gear, home }}
              preferences={prefs}
              onAction={(action) => void step(action)}
              enroll={(starterId?: string, course?: 'afterSchool', replaceUid?: string) => {
                const tutorial = !trained.current && !practiced()
                if (is03(run) && starterId) {
                  void step({
                    kind: 'COMMIT_COURSE',
                    id: starterId,
                    tutorial: run.region === 1 && tutorial,
                    ...(replaceUid ? { replaceUid } : {}),
                  })
                  return
                }
                void step(
                  starterId
                    ? { kind: 'PICK_STARTER', id: starterId, tutorial }
                    : { kind: 'ENROLL', tutorial, ...(course ? { course } : {}) },
                )
              }}
              retry={() => void start(run.seed)}
            />
          )
        ) : (
          <div className="lobby">
            <Classroom />
            <Lobby
              gear={gear}
              ascent={actions}
              start={(config) =>
                stored.error || record?.state.phase === 'PLAYER' ? ask(config) : enter(config)
              }
            >
              {record && (
                <button data-testid="resume" className="resume" onClick={() => enter()}>
                  <Icon name="play" fill="currentColor" />
                  전투실 이어하기{' '}
                  <span>{record.state.phase === 'PLAYER' ? record.state.turn + '턴' : '결과 보기'}</span>
                </button>
              )}
              {stored.error && (
                <div className="alert" data-testid="storage-error">
                  <p>{stored.error} 새 전투를 시작하기 전에 원본을 보관할 수 있습니다.</p>
                  <Export data={stored.raw!} />
                </div>
              )}
            </Lobby>
            {confirm && (
              <Modal title="새 전투를 시작할까요?" close={() => ask(undefined)}>
                <p>{stored.error ? '손상된 저장 원본' : '진행 중인 전투 기록'}을 덮어씁니다.</p>
                <div className="row">
                  <button onClick={() => ask(undefined)}>취소</button>
                  <button className="primary" data-testid="overwrite" onClick={() => enter(confirm)}>
                    덮어쓰기
                  </button>
                </div>
              </Modal>
            )}
            {seed !== undefined && (
              <Modal title="등반 준비 · 두 번째 수강" close={() => propose(undefined)}>
                <p>첫 시험을 통과하면 과목을 하나 더 배워요. 두 과목을 융합하고 40교시 시험에 도전하세요.</p>
                <label htmlFor="run-seed">등반 시드</label>{' '}
                <input
                  id="run-seed"
                  value={seed}
                  inputMode="numeric"
                  onChange={(e) => propose(e.target.value)}
                />
                {!valid && <p>0~4294967295 사이의 정수를 입력하세요.</p>}
                {(run || slot.error) && (
                  <p className="bad">
                    {slot.error ? '손상된 원본' : '기존 등반 기록'}을 덮어씁니다. 전투실 기록은 유지됩니다.
                  </p>
                )}
                <div className="row">
                  <button onClick={() => propose(undefined)}>취소</button>
                  <button
                    disabled={!valid}
                    data-testid="create-run"
                    className="primary"
                    onClick={() => void start(Number(seed))}
                  >
                    {run || slot.error ? '덮어쓰고 수강 신청' : '수강 신청으로'}
                  </button>
                </div>
              </Modal>
            )}
          </div>
        )}
      </div>
      {rehearse && <Practice modern current preferences={prefs} finish={() => practice(false)} />}
      {issue && (
        <div role="alert" className="warning">
          {issue}
        </div>
      )}
      {(inRun ? slot.unavailable : stored.unavailable || (view === 'lobby' && slot.unavailable)) && (
        <div role="status" data-testid="storage-off" className="warning">
          저장 불가 · 창을 닫으면 진행이 사라져요
        </div>
      )}
      {settings && (
        <Settings
          {...prefs}
          close={() => configure(false)}
          practice={() => {
            configure(false)
            practice(true)
          }}
        />
      )}
      {failedSave && (
        <Modal title="등반을 저장하지 못했어요" close={() => setFailedSave(false)}>
          <p>마지막으로 저장한 장면을 유지합니다. 저장 공간을 확보하고 같은 동작을 다시 해 주세요.</p>
          {slot.raw && <Export run data={slot.raw} />}
          <button className="primary" onClick={() => setFailedSave(false)}>
            돌아가기
          </button>
        </Modal>
      )}
      {stale && (
        <Modal title="다른 탭에서 등반이 바뀌었습니다" close={reload}>
          <p data-testid="stale-run">이 탭의 입력을 멈췄습니다. 가장 최근 기록을 불러옵니다.</p>
          <button data-testid="reload-run" className="primary" onClick={reload}>
            최신 기록 불러오기
          </button>
        </Modal>
      )}
    </>
  )
}
