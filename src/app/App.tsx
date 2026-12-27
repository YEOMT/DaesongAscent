import { useStoryInput } from '../ui/v072/useStoryInput'
import { useRunCards073 } from '../ui/v073/runCards'
import { playStory071 } from '../ui/v071/Story071'
import { watchHelpPointer } from '../ui/Help'
import { openingRelics } from '../presentation/relics'
import { createPracticeB, createPracticeC, runRuleset04 } from '../core'
import {
  isCourseRun,
  isC,
  isTermRun,
  isPageRun,
  isProfileRun,
  rulesC,
  runOpened,
  unlocks07,
  blankProfile,
  start071,
  samePractice,
  applyRun,
  type Device,
  type RunSlot,
} from '../run'
import { Gallery, itemName } from '../ui/Gallery'
import { scene } from '../audio/music'
import { useSound } from '../audio/sound'
import { useEffect, useRef, useState } from 'react'
import { createRecord, loadRecord, saveRecord, type BattleRecord } from '../persistence'
import {
  RUN_KEY,
  advanceRun,
  loadDevice,
  commitDevice,
  observeDevice,
  markSeen,
  newRunId,
  createRun,
  type RunState,
  type RunAction,
} from '../run'
import type { BattleConfig, Command } from '../core'
import { usePrefs, Settings } from './preferences'
import { Lobby } from '../ui/Lobby'
import { Battle } from '../ui/Battle'
import { HeroProvider } from '../ui/mintCassette/Hero'
import { Ascent } from '../ui/Ascent'
import { Ascent05 } from '../ui/v05/Ascent05'
import { Export, Icon, Modal, subjects } from '../ui/common'
import '../ui/ascent.css'

const key = 'daesongAscent.tutorial.v1'
function freshSeed(previous: number) {
  const next = crypto.getRandomValues(new Uint32Array(1))[0]
  return next === previous ? (next + 1) >>> 0 : next
}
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
  useEffect(watchHelpPointer, [])
  const [stored, setStored] = useState(loadRecord)
  const [slot, refresh] = useState<RunSlot>({ raw: null, state: null, error: null, unavailable: false })
  const [device, show] = useState<Device>()
  const disk = useRef<Device | undefined>(undefined)
  const [sessionOnly, temporary] = useState(false)
  const [gallery, browse] = useState(false)
  const [notice, notify] = useState('')
  const [failedSave, setFailedSave] = useState<RunState>()
  const [afterSchool, confirmCourse] = useState<{ action: RunAction; raw: string }>()
  const permittedLegacy = useRef<string | null>(null)
  const profile = device?.profile
  const existing = device?.slot.state || device?.slot.error
  const [view, go] = useState<'lobby' | 'lab' | 'run'>('lobby')
  const [session, setSession] = useState(0)
  const [settings, configure] = useState(false)
  const [rehearse, practice] = useState(false)
  const [stale, halt] = useState(false)
  const [confirm, ask] = useState<BattleConfig>()
  const [seedOpen, toggleSeed] = useState(false)
  const [seed, propose] = useState<string>()
  const [issue, warn] = useState('')
  const prefs = usePrefs()
  const record = stored.record,
    run = slot.state
  const latest = useRef(slot),
    pending = useRef(false),
    trained = useRef(practiced())
  useSound(scene(view, rehearse, run), prefs.prefs)
  const inRun = view === 'run'
  const cards073 = useRunCards073(inRun && !rehearse && !stale ? run : null, session, prefs.prefs)
  useStoryInput(run, inRun)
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
  function install(next: Device) {
    disk.current = next
    show(next)
    refresh(next.slot)
    latest.current = next.slot
    temporary(false)
  }
  useEffect(() => {
    let alive = true
    void loadDevice().then((d) => {
      if (alive) install(d)
    })
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => {
    let alive = true
    function changed() {
      if (!disk.current) return
      if (!sessionOnly && (inRun || seed !== undefined || gallery || pending.current)) halt(true)
      else
        void loadDevice().then((d) => {
          if (!alive) return
          if (sessionOnly) {
            disk.current = d
            show(d)
          } else install(d)
        })
    }
    function external(e: StorageEvent) {
      if (
        (e.key === RUN_KEY || e.key === null) &&
        disk.current?.active?.raw == null &&
        e.newValue !== disk.current?.slot.raw
      )
        changed()
    }
    window.addEventListener('storage', external)
    const stop = observeDevice(changed)
    return () => {
      alive = false
      stop()
      window.removeEventListener('storage', external)
    }
  }, [inRun, seed, gallery, sessionOnly])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => notify(''), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])
  async function reload() {
    const now = await loadDevice()
    install(now)
    halt(false)
    propose(undefined)
    setFailedSave(undefined)
    confirmCourse(undefined)
    permittedLegacy.current = null
    warn('')
    configure(false)
    browse(false)
    setSession((n) => n + 1)
    go(now.slot.state ? 'run' : 'lobby')
  }
  async function seen(id: string) {
    const d = disk.current
    if (!d || d.unavailable || pending.current || stale) return
    pending.current = true
    try {
      const updated = await markSeen(d, id)
      if (!updated) {
        halt(true)
        return
      }
      disk.current = updated
      show(updated)
    } catch {
      warn('도감 읽음 표시를 저장하지 못했어요.')
    } finally {
      pending.current = false
    }
  }
  function memory(next: RunState, unavailable = false) {
    let state = next
    if (isProfileRun(next) && next.mode === 'regular') {
      state = samePractice(next, next.runId)
      for (const cmd of next.commands) {
        const step = applyRun(state, cmd)
        if (!step.ok) throw Error('연습 기록을 재현할 수 없습니다.')
        state = step.state
      }
    }
    latest.current = { raw: null, state, error: null, unavailable }
    temporary(true)
    return () => refresh(latest.current)
  }
  async function persist(next: RunState) {
    if (pending.current || stale || latest.current !== slot || !disk.current) return
    pending.current = true
    try {
      if ((sessionOnly && next.rev > 0) || (isProfileRun(next) && next.mode !== 'regular'))
        return memory(next, slot.unavailable || disk.current.unavailable)
      const saved = await commitDevice(disk.current, next, permittedLegacy.current)
      if (!saved) {
        halt(true)
        return
      }
      if (saved.slot.unavailable && !slot.unavailable && slot.raw !== null) {
        setFailedSave(next)
        return
      }
      disk.current = saved
      latest.current = saved.slot
      return () => {
        temporary(false)
        show(saved)
        refresh(latest.current)
        if (
          run &&
          isProfileRun(run) &&
          isProfileRun(next) &&
          next.mode === 'regular' &&
          run.runId === next.runId &&
          !isPageRun(next) &&
          next.milestones.length > run.milestones.length
        ) {
          const milestone = next.milestones.at(-1)!
          const subject = subjects[milestone.subject]
          const ids = runOpened(next).slice(runOpened(run).length, runOpened(run).length + 2)
          const names = ids.map(itemName)
          const total = saved.profile.xp[milestone.subject] ?? 0
          const threshold = Object.keys(unlocks07[milestone.subject])
            .map(Number)
            .find((level) => level > total)
          const first = Object.values(saved.profile.xp).reduce((n, a) => n + a, 0) === 1
          const detail = names.length
            ? '다음 등반부터 ' + names.join(' · ')
            : first
              ? '1점 더 모으면 다음 판에 새 카드가 나와요'
              : threshold
                ? '다음 해금까지 ' + (threshold - total) + '점'
                : '연구 완료'
          if (milestone.points) notify(subject + ' +' + milestone.points + ' · ' + detail)
        }
      }
    } catch {
      setFailedSave(next)
    } finally {
      pending.current = false
    }
  }
  function enterRun(done: () => void) {
    done()
    propose(undefined)
    setFailedSave(undefined)
    go('run')
    setSession((x) => x + 1)
  }
  async function start(n: number, guest = false) {
    if (!profile) return
    const done = await persist(
      start071(n, newRunId(), guest ? blankProfile(newRunId()) : profile, guest ? 'guest' : 'regular'),
    )
    if (done) enterRun(done)
  }
  async function retrySave(next: RunState) {
    if (disk.current?.unavailable) {
      const fresh = await loadDevice()
      if (fresh.unavailable) return
      install(fresh)
      setFailedSave(undefined)
      propose(String(next.seed))
      go('lobby')
      return
    }
    const done = await persist(next)
    if (done) enterRun(done)
  }
  async function step(action: RunAction, confirmed?: string) {
    if (!run || stale || failedSave || pending.current || latest.current !== slot) return
    if (
      isProfileRun(run) &&
      !sessionOnly &&
      run.rev === 0 &&
      action.kind === 'REGISTER' &&
      action.course === 'afterSchool'
    ) {
      permittedLegacy.current = confirmed ?? null
      if (confirmed === undefined) {
        try {
          const raw = localStorage.getItem(RUN_KEY)
          if (raw !== null) {
            confirmCourse({ action, raw })
            return
          }
        } catch {
          /* The locked transfer will offer memory play if storage is unavailable. */
        }
      }
    }
    // The separate 20-period after-school course keeps the original v0.2-C rules.
    const initial =
      (isTermRun(run) || isPageRun(run)) &&
      run.rev === 0 &&
      action.kind === 'REGISTER' &&
      action.course === 'afterSchool'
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
    const publishCards =
      isPageRun(initial) && isPageRun(result.state)
        ? cards073.prepare(initial, result.state, action)
        : undefined
    // The historical course screens still use the original transfer.
    const source =
      !isPageRun(initial) &&
      picked &&
      document.querySelector<HTMLElement>('[data-offer="' + picked + '"] .sample-art')
    const destination = source && document.querySelector<HTMLElement>('[data-testid=run-deck]')
    const saved = await persist(result.state)
    if (!saved) return
    const finish = () => {
      publishCards?.()
      saved()
    }
    playStory071(run, result.state, action, prefs.prefs)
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
    if (initial.phase !== 'BATTLE' && result.state.phase === 'BATTLE' && result.state.battle)
      openingRelics(result.state.battle, prefs.prefs)
  }
  async function complete(skip: boolean) {
    if (pending.current || stale) return
    await step({ kind: 'READY' })
    if (latest.current.state?.phase !== 'BATTLE') return
    trained.current = true
    if (sessionOnly) return
    try {
      localStorage.setItem(key, skip ? 'skipped' : 'done')
    } catch {
      /* Memory only. */
    }
  }
  const gear = (
    <button
      className="square"
      data-testid="settings"
      data-mint-button="standard"
      aria-label="설정"
      onClick={() => configure(true)}
    >
      <Icon name="settings" size={23} />
    </button>
  )
  const actions = (
    <section className="start-run">
      {run && (
        <button
          data-testid="resume-run"
          data-mint-button="primary"
          className="primary"
          onClick={() => go('run')}
        >
          <Icon name="play" fill="currentColor" />
          {run.phase === 'RESULT'
            ? '결과 보기'
            : run.phase === 'STARTER'
              ? '시작 카드 선택'
              : '이어하기'} · {run.period}
          {isPageRun(run) ? '층' : '교시'}
        </button>
      )}
      {sessionOnly && device?.slot.state && (
        <button
          data-testid="return-regular"
          onClick={() => {
            install(device)
            go('run')
          }}
        >
          저장된 등반으로
        </button>
      )}
      <button
        disabled={!device}
        data-testid="new-run"
        data-mint-button={run ? 'standard' : 'primary'}
        className={run ? '' : 'primary'}
        onClick={() => {
          toggleSeed(false)
          propose(String(freshSeed(run?.seed ?? 0)))
        }}
      >
        <Icon name="play" />
        {run ? '새 등반' : '첫 등반'}
        <Icon name="right" />
      </button>
      <button
        data-testid="gallery"
        disabled={!profile || !!device?.profileError}
        onClick={() => browse(true)}
      >
        <Icon name="cards" size={19} /> 연구 도감
      </button>
      {device?.profileError && (
        <p role="alert" data-testid="profile-error">
          {device.profileError} 손님 연습만 가능합니다.
        </p>
      )}
      {slot.error && (
        <div className="alert" data-testid="run-error">
          <p>{slot.error} 등반 원본을 보관하세요.</p>
          <Export run data={slot.raw!} original />
        </div>
      )}
    </section>
  )
  const valid = seed !== undefined && /^\d{1,10}$/.test(seed) && Number(seed) <= 4294967295
  return (
    <HeroProvider {...prefs}>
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
              current={isC(run) || isTermRun(run) || isPageRun(run)}
              preferences={prefs}
              finish={complete}
            />
          ) : run.phase === 'BATTLE' ? (
            <Battle
              key={run.runId + '-' + run.period + '-' + session}
              {...prefs}
              run={run}
              opening073={() => cards073.opening(run)}
              gear={gear}
              home={home}
              execute={(cmd: Command) => step({ kind: 'COMBAT', command: cmd })}
            />
          ) : isPageRun(run) ? (
            <Ascent05
              key={
                run.runId +
                '-' +
                (run.phase === 'MAP'
                  ? 'map' + run.floor
                  : run.phase === 'DUAL_SELECT' || run.phase === 'REWARD_61'
                    ? run.phase
                    : run.rev)
              }
              {...{ run, gear, home }}
              revealTab={() => cards073.tab(run, prefs.prefs)}
              profile={profile!}
              preferences={prefs}
              send={(action) => void step(action)}
              practice={() => enterRun(memory(samePractice(run, newRunId())))}
              retry={() => {
                const n = freshSeed(run.seed)
                if (sessionOnly && existing) {
                  go('lobby')
                  propose(String(n))
                } else void start(n)
              }}
            />
          ) : (
            <Ascent
              key={run.runId + '-' + run.rev}
              {...{ run, gear, home }}
              profile={profile!}
              practice={isProfileRun(run) ? () => enterRun(memory(samePractice(run, newRunId()))) : undefined}
              preferences={prefs}
              onAction={(action) => void step(action)}
              enroll={(starterId?: string, course?: 'afterSchool', replaceUid?: string) => {
                const tutorial = !trained.current && !practiced()
                if (isTermRun(run) && starterId) {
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
              retry={() => {
                const seed = isProfileRun(run) ? freshSeed(run.seed) : run.seed
                if (sessionOnly && existing) {
                  go('lobby')
                  propose(String(seed))
                } else void start(seed)
              }}
            />
          )
        ) : (
          <div className="lobby">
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
                  <Export data={stored.raw!} original />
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
              <Modal title="등반 준비" close={() => propose(undefined)}>
                <details
                  className="preferences072"
                  open={seedOpen || !valid}
                  onToggle={(e) => {
                    if (!valid) e.currentTarget.open = true
                    toggleSeed(e.currentTarget.open)
                  }}
                >
                  <summary data-testid="advanced-seed">고급 설정</summary>
                  <label htmlFor="run-seed">시드</label>{' '}
                  <input
                    id="run-seed"
                    inputMode="numeric"
                    value={seed}
                    aria-invalid={!valid}
                    aria-describedby="seed-range"
                    onChange={(e) => propose(e.target.value)}
                  />
                  <p id="seed-range" role={valid ? undefined : 'alert'} className={valid ? '' : 'bad'}>
                    {valid ? '0~4294967295 사이의 정수' : '0~4294967295 사이의 정수를 입력하세요.'}
                  </p>
                </details>
                {existing && (
                  <p className="bad">
                    {device?.slot.error
                      ? '새 등반을 시작하면 손상된 등반 원본을 덮어써요.'
                      : '진행 중인 등반이 사라져요.'}{' '}
                    연구점과 전투 연습실 기록은 남아요.
                  </p>
                )}
                <div className="row">
                  <button onClick={() => propose(undefined)}>취소</button>
                  <button
                    data-testid="guest-run"
                    disabled={!valid}
                    onClick={() => void start(Number(seed), true)}
                  >
                    손님 연습 · 저장 안 함
                  </button>
                  <button
                    disabled={!valid || !!device?.profileError}
                    data-testid="create-run"
                    className="primary"
                    onClick={() => void start(Number(seed))}
                  >
                    {run || existing ? '덮어쓰고 수강 신청' : '수강 신청으로'}
                  </button>
                </div>
              </Modal>
            )}
          </div>
        )}
      </div>
      {rehearse && <Practice modern current preferences={prefs} finish={() => practice(false)} />}
      {gallery && profile && (
        <Gallery profile={profile} markSeen={(id: string) => void seen(id)} close={() => browse(false)} />
      )}
      {afterSchool && (
        <Modal title="방과 후 코스로 바꿀까요?" close={() => confirmCourse(undefined)}>
          <p>
            현재 수강 신청과 이전 등반 저장을 새 방과 후 기록으로 바꿉니다. 연구점은 그대로 유지되고 방과 후
            코스에서는 연구점을 쌓지 않아요.
          </p>
          <div className="row">
            <button onClick={() => confirmCourse(undefined)}>취소</button>
            <button
              className="primary"
              data-testid="confirm-after"
              onClick={() => {
                confirmCourse(undefined)
                void step(afterSchool.action, afterSchool.raw)
              }}
            >
              바꾸고 시작
            </button>
          </div>
        </Modal>
      )}
      {notice && inRun && (
        <div
          role="status"
          data-testid="research-notice"
          className="warning"
          style={{ color: '#234035', background: '#e4fbd0', maxWidth: '92vw' }}
        >
          {notice}
        </div>
      )}
      {issue && (
        <div role="alert" className="warning">
          {issue}
        </div>
      )}
      {(inRun
        ? slot.unavailable
        : stored.unavailable || (view === 'lobby' && (slot.unavailable || device?.unavailable))) && (
        <div role="status" data-testid="storage-off" className="warning">
          저장 불가 · 창을 닫으면 진행이 사라져요
        </div>
      )}
      {settings && (
        <Settings
          ruleset={inRun ? run?.ruleset : view === 'lab' ? record?.state.ruleset : runRuleset04}
          {...prefs}
          close={() => configure(false)}
          practice={() => {
            configure(false)
            practice(true)
          }}
        />
      )}
      {failedSave && (
        <Modal title="저장 안 됨" close={() => setFailedSave(undefined)}>
          <p>
            저장 권한이나 공간을 확인한 뒤 다시 시도하세요. 마지막 저장 기록은 유지됩니다. 연습은 진행과
            연구점을 저장하지 않습니다.
          </p>
          {slot.raw && <Export run data={slot.raw} />}
          <div className="row">
            <button onClick={() => setFailedSave(undefined)}>돌아가기</button>
            <button data-testid="memory-run" onClick={() => enterRun(memory(failedSave, true))}>
              저장 없이 연습
            </button>
            <button className="primary" data-testid="retry-save" onClick={() => void retrySave(failedSave)}>
              다시 저장
            </button>
          </div>
        </Modal>
      )}
      {stale && (
        <Modal title="다른 탭에서 등반이 바뀌었습니다" close={reload}>
          <p data-testid="stale-run">다른 탭에서 진행한 기록이 있어요. 최신 기록을 불러온 뒤 이어가세요.</p>
          <button data-testid="reload-run" className="primary" onClick={reload}>
            최신 기록 불러오기
          </button>
        </Modal>
      )}
    </HeroProvider>
  )
}
