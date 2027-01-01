import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BackupError, openBackup, seats, type Snapshot, type Verified } from '../run/backup'
import { selectSlot, type Device, type Seat } from '../run/device'
import { applyManagement, canAbandon, downloadData, ReadAgain, snapshot } from '../run/manage'
import { Changed, RecoveryRequired, staleMessage } from '../run/storage'
import { isPageRun, isProfileRun, type RunState } from '../run/types'
import { downloadJSON, Export, Icon, subjects } from '../ui/common'

export type ManagementProps = { device?: Device; stale: boolean; allowAbandon: boolean }
type Panel = 'menu' | 'abandon' | 'first' | 'final' | 'import'
type Job = 'read' | 'check' | 'export' | 'commit'
function describe(s: RunState | null) {
  if (!s) return '빈 자리'
  const title =
    s.phase === 'RESULT'
      ? '결과'
      : isProfileRun(s)
        ? s.enrolled.map((x) => subjects[x]).join(' · ') || '수강 전'
        : '이전 등반'
  return title + ' · ' + (isPageRun(s) ? s.floor : s.period) + '층'
}
function summary(d: Device, n: Seat) {
  const slot = selectSlot(d, n).slot
  return d.unavailable || slot.error ? '복구 필요' : describe(slot.state)
}
function Compare({ device: d, file }: { device: Device; file: Verified }) {
  const study = d.profile.study
  const { data, runs } = file
  return (
    <>
      <div className="data-time">
        {new Date(data.exportedAt).toLocaleString('ko-KR')} · v{data.gameVersion}
      </div>
      <table aria-label="현재 기록과 백업 비교">
        <thead>
          <tr>
            <td />
            <th>현재</th>
            <th>백업</th>
          </tr>
        </thead>
        <tbody>
          {seats.map((n) => (
            <tr key={n} className={summary(d, n) !== '빈 자리' && !runs[n] ? 'data-loss' : ''}>
              <th>저장 {n}</th>
              <td>{summary(d, n)}</td>
              <td>{describe(runs[n])}</td>
            </tr>
          ))}
          <tr>
            <th>학습 포인트</th>
            <td>{study?.lp ?? '—'}</td>
            <td>{data.profile.study.lp}</td>
          </tr>
          <tr>
            <th>연구 도감</th>
            <td>{study ? study.discoveries.length + '개' : '—'}</td>
            <td>{data.profile.study.discoveries.length}개</td>
          </tr>
        </tbody>
      </table>
      <p>저장 1·2와 학습, 도감, 설정이 교체됩니다.</p>
    </>
  )
}

function startHome() {
  // A new document invalidates pending input, media timelines and all old
  // callbacks, and reads the committed preferences through the normal boot.
  if (location.search) location.replace(location.pathname + location.hash)
  else location.reload()
}

export function useManagement({ device: d, stale, allowAbandon }: ManagementProps, close: () => void) {
  const [panel, show] = useState<Panel>()
  const [job, busy] = useState<Job>()
  const [problem, fail] = useState('')
  const [restart, requireRestart] = useState('')
  const [message, notify] = useState('')
  const [before, remember] = useState<Snapshot>()
  const [file, preview] = useState<Verified>()
  const [armed, arm] = useState(false)
  const [saveOriginal, offerOriginal] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const running = useRef<AbortController | null>(null)
  const returnTo = useRef('data-management')
  const historyOpen = useRef(false)
  const blocking = job === 'commit'
  const inFlow = !!panel && (panel !== 'menu' || job === 'check')
  const outdated = restart || (stale ? staleMessage : '')
  const seat = d?.seat ?? 1
  const current = d?.slot.state
  const damaged = !!(d?.unavailable || d?.slot.error || d?.other?.slot.error || saveOriginal)
  const abandon = !!(
    allowAbandon &&
    d &&
    !d.unavailable &&
    !d.slot.error &&
    before &&
    canAbandon(before, seat, current)
  )

  function begin(task: Job) {
    running.current?.abort()
    const request = new AbortController()
    running.current = request
    busy(task)
    fail('')
    notify('')
    return request.signal
  }
  function finish(signal: AbortSignal) {
    if (signal.aborted) return
    running.current = null
    busy(undefined)
  }
  function resetTask() {
    running.current?.abort()
    running.current = null
    busy(undefined)
    fail('')
    notify('')
    preview(undefined)
    arm(false)
  }
  async function read() {
    if (!d) return
    const signal = begin('read')
    try {
      const raw = await snapshot(d)
      if (!signal.aborted) remember(raw)
    } catch (error) {
      if (!signal.aborted) {
        if (error instanceof Changed) requireRestart(staleMessage)
        else fail('저장소를 열 수 없습니다. 다시 시도해 주세요.')
      }
    } finally {
      finish(signal)
    }
  }
  function open() {
    returnTo.current = 'data-management'
    show('menu')
    remember(undefined)
    void read()
  }
  function confirm(step: Panel, id: string) {
    if (running.current || outdated || !before) return
    returnTo.current = id
    resetTask()
    show(step)
  }
  function back() {
    if (blocking) return
    resetTask()
    if (!panel) close()
    else if (inFlow || job === 'export') show('menu')
    else show(undefined)
  }
  const onBack = useRef(back)
  useLayoutEffect(() => {
    onBack.current = back
  })
  useEffect(() => () => running.current?.abort(), [])
  useEffect(() => {
    if (!inFlow) return
    // Device back cancels the whole confirmation sequence, including step two.
    try {
      history.pushState({ dataConfirmation: true }, '')
      historyOpen.current = true
    } catch {
      /* file context */
    }
    function pop() {
      historyOpen.current = false
      onBack.current()
    }
    window.addEventListener('popstate', pop)
    return () => {
      window.removeEventListener('popstate', pop)
      if (historyOpen.current && history.state?.dataConfirmation) history.back()
      historyOpen.current = false
    }
  }, [inFlow])
  const checking = job === 'check'
  useLayoutEffect(() => {
    if (!panel) {
      document.querySelector<HTMLElement>('[data-testid="data-management"]')?.focus()
      return
    }
    const dialog = body.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
    const target =
      cancel.current ??
      body.current?.querySelector<HTMLElement>('[data-testid="' + returnTo.current + '"]') ??
      body.current?.querySelector<HTMLElement>('button')
    target?.focus({ preventScroll: !!cancel.current })
    if (panel === 'final') {
      const timer = setTimeout(() => arm(true), 400)
      return () => clearTimeout(timer)
    }
  }, [panel, checking, outdated])
  async function download() {
    if (running.current) return
    const signal = begin('export')
    try {
      const result = await downloadData(signal)
      if (signal.aborted) return
      downloadJSON(result.source, result.filename)
      notify('백업 다운로드를 요청했습니다.')
    } catch (error) {
      if (signal.aborted) return
      if (error instanceof Changed) requireRestart(staleMessage)
      else {
        offerOriginal(true)
        fail('백업을 내보내지 못했습니다. 기록과 다운로드 권한을 확인해 주세요.')
      }
    } finally {
      finish(signal)
    }
  }
  async function choose(selected?: File) {
    if (!selected || blocking) return
    returnTo.current = 'data-import'
    preview(undefined)
    show('menu')
    const signal = begin('check')
    try {
      const checked = await openBackup(selected, signal)
      if (signal.aborted) return
      preview(checked)
      show('import')
    } catch (error) {
      if (!signal.aborted)
        fail(error instanceof BackupError ? error.message : '백업 파일을 확인할 수 없습니다.')
    } finally {
      finish(signal)
    }
  }
  async function commit() {
    if (running.current || !before || outdated || !d) return
    const update =
      panel === 'final' && armed
        ? { kind: 'reset' as const }
        : panel === 'abandon' && abandon && current
          ? { kind: 'abandon' as const, seat, state: current }
          : panel === 'import' && file
            ? { kind: 'import' as const, file }
            : null
    if (!update) return
    const signal = begin('commit')
    try {
      await applyManagement(before, update)
      startHome()
    } catch (error) {
      if (error instanceof Changed || error instanceof RecoveryRequired || error instanceof ReadAgain)
        requireRestart(error.message)
      else fail('저장하지 못했습니다. 기존 기록은 유지됩니다.')
      finish(signal)
    }
  }
  if (!panel || !d) return { open, back, body: null, title: '설정' }
  const title =
    outdated || checking
      ? '데이터 관리'
      : {
          menu: '데이터 관리',
          abandon: '저장 ' + seat + '의 등반을 포기할까요?',
          first: '전체 초기화할까요?',
          final: '정말 모두 지울까요?',
          import: '이 백업으로 바꿀까요?',
        }[panel]
  const cancelAction = (
    <button type="button" ref={cancel} disabled={blocking} onClick={back}>
      취소
    </button>
  )
  const original = damaged && before && (
    <button
      type="button"
      disabled={!!job}
      onClick={() => {
        try {
          downloadJSON(JSON.stringify(before), 'DaesongAscent_Original.json')
        } catch {
          fail('원본을 저장하지 못했습니다.')
        }
      }}
    >
      현재 원본 파일 저장
    </button>
  )
  const bodyContent = (
    <div
      ref={body}
      className="data-manager"
      data-panel={panel}
      onClickCapture={(event) => {
        // The second click at the old Next position can land on Cancel.
        if (panel === 'final' && event.detail > 1) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
      }}
    >
      {outdated ? (
        <>
          <p role="alert">{outdated}</p>
          <button onClick={startHome}>다시 읽기</button>
        </>
      ) : checking ? (
        <>
          <p role="status">백업을 확인하고 있습니다.</p>
          {cancelAction}
        </>
      ) : (
        <>
          {panel === 'menu' && (
            <>
              <button type="button" className="data-back" onClick={back}>
                <Icon name="left" />
                뒤로
              </button>
              <div className="data-slots">
                {seats.map((n) => (
                  <div key={n} aria-current={seat === n} data-testid={'data-slot-' + n}>
                    <b>저장 {n}</b>
                    <span>{summary(d, n)}</span>
                  </div>
                ))}
              </div>
              <button
                data-testid="data-abandon"
                disabled={!!job || !abandon}
                onClick={() => confirm('abandon', 'data-abandon')}
              >
                <Icon name="home" />
                등반 포기
              </button>
              <button
                data-testid="data-export"
                disabled={!!job || !before || d.unavailable}
                onClick={download}
              >
                <Icon name="save" />
                저장 데이터 내보내기
              </button>
              <button
                data-testid="data-import"
                disabled={!!job || !before}
                onClick={() => input.current?.click()}
              >
                <Icon name="retry" />
                저장 데이터 불러오기
              </button>
              {original}
              {d.slot.error && d.slot.raw && <Export data={d.slot.raw} run original />}
              <div className="data-divider" />
              <button
                data-testid="data-reset"
                className="data-reset"
                disabled={!!job || !before}
                onClick={() => confirm('first', 'data-reset')}
              >
                <Icon name="close" />
                전체 초기화
              </button>
              {!before && !job && <button onClick={read}>다시 시도</button>}
            </>
          )}
          {panel === 'abandon' && (
            <>
              <p>아직 정산하지 않은 학습 포인트는 사라집니다.</p>
              <div className="data-actions">
                {cancelAction}
                <button type="button" className="data-delete" disabled={!!job || !abandon} onClick={commit}>
                  등반 포기
                </button>
              </div>
            </>
          )}
          {panel === 'first' && (
            <>
              <p>저장 1·2, 학습, 도감, 설정이 모두 삭제됩니다.</p>
              {original}
              <div className="data-actions">
                {cancelAction}
                <button disabled={!!job || d.unavailable} onClick={download}>
                  내보내기
                </button>
                <button className="primary" disabled={!!job} onClick={() => confirm('final', 'data-reset')}>
                  다음
                </button>
              </div>
            </>
          )}
          {panel === 'final' && (
            <>
              <p>백업 파일이 없으면 되돌릴 수 없습니다.</p>
              <div className="data-actions">
                <button
                  type="button"
                  className="data-delete"
                  disabled={!armed || !!job}
                  onClick={(event) => {
                    if (event.detail <= 1) void commit()
                  }}
                >
                  모두 지우기
                </button>
                {cancelAction}
              </div>
            </>
          )}
          {panel === 'import' && file && (
            <>
              <Compare file={file} device={d} />
              {original}
              <div className="data-actions">
                {cancelAction}
                <button disabled={!!job || d.unavailable} onClick={download}>
                  현재 기록 내보내기
                </button>
                <button className="primary" disabled={!!job} onClick={commit}>
                  불러오기
                </button>
              </div>
            </>
          )}
          {problem && <p role="alert">{problem}</p>}
          {job && (
            <p role="status">
              {job === 'commit' ? '저장 중…' : job === 'read' ? '읽는 중…' : '백업 확인 중…'}
            </p>
          )}
          {message && <p role="status">{message}</p>}
        </>
      )}
      <input
        ref={input}
        data-testid="backup-file"
        type="file"
        hidden
        accept=".json,application/json"
        onChange={(e) => {
          const selected = e.target.files?.[0]
          e.target.value = ''
          void choose(selected)
        }}
      />
    </div>
  )
  return { title, body: bodyContent, open, back: panel === 'menu' && !job ? close : back }
}
