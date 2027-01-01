import type { ReactNode } from 'react'
import { isProfileRun, type Device } from '../../run'
import { selectSlot, type Seat } from '../../run/device'
import { Icon, Export, subjects, label } from '../common'
import { mintURL } from '../mintCassette/integration/assets'
import { Cassette08 } from './Study08'
import './home08.css'

interface Props {
  device?: Device
  gear: ReactNode
  choose: (seat: Seat) => void
  resume: () => void
  start: () => void
  learn: () => void
  research: () => void
  retry: () => void
}
export function Home08({ device: d, gear, choose, resume, start, learn, research, retry }: Props) {
  const study = d?.profile.study
  const state = d?.slot.state
  const off = d?.unavailable
  return (
    <main className="mint-home home08">
      <section className="mint-entry">
        <img className="mint-title-art" src={mintURL('rooms/title.png')} alt="" fetchPriority="high" />
        <header className="lobby-tools">
          <span>{label}</span>
          {gear}
        </header>
        <div className="entry-copy">
          <div className="signature">
            <Cassette08 cover={study?.cover} width={51} /> DAESONG ASCENT
          </div>
          <h1>대송등반</h1>
          <p>100층의 전설</p>
          <div className="desk08">
            {off ? (
              <div role="alert" data-testid="profile-error">
                <p>{d.profileError || '이 기기에서 저장소를 열 수 없습니다. 기존 기록은 보존됩니다.'}</p>
                <button onClick={retry}>다시 시도</button>
              </div>
            ) : (
              <>
                <div className="slots08" aria-label="등반 저장 자리">
                  {([1, 2] as const).map((n) => {
                    const saved = d && selectSlot(d, n).slot
                    const r = saved?.state
                    return (
                      <button
                        key={n}
                        data-testid={'slot-' + n}
                        aria-pressed={(d?.seat ?? 1) === n}
                        disabled={!d}
                        onClick={() => choose(n)}
                      >
                        <b>저장 {n}</b>
                        <span>
                          {!d
                            ? '불러오는 중'
                            : saved?.error
                              ? '복구 필요'
                              : r
                                ? (r.phase === 'RESULT'
                                    ? '결과'
                                    : isProfileRun(r)
                                      ? r.enrolled.map((k) => subjects[k]).join(' · ') || '수강 전'
                                      : '이전 등반') +
                                  ' · ' +
                                  r.period +
                                  '층'
                                : '빈 자리'}
                        </span>
                      </button>
                    )
                  })}
                </div>
                {d?.slot.error && (
                  <div role="alert" data-testid="run-error">
                    {d.slot.error} {d.slot.raw != null && <Export run data={d.slot.raw} original />}
                  </div>
                )}
                <div className="go08">
                  {state && (
                    <button data-testid="resume-run" className="primary" onClick={resume}>
                      <Icon name="play" />
                      {state.phase === 'RESULT' ? '결과 보기' : '이어하기'}
                    </button>
                  )}
                  <button
                    data-testid="new-run"
                    className={state ? '' : 'primary'}
                    disabled={!d}
                    onClick={start}
                  >
                    {(state && state.phase !== 'RESULT') || d?.slot.error ? '새 등반' : '수강신청'}{' '}
                    <Icon name="right" />
                  </button>
                </div>
                <div className="books08">
                  <button data-testid="learning" disabled={!study} onClick={learn}>
                    학습 <small>학습 포인트 {study?.lp ?? 0}</small>
                  </button>
                  <button data-testid="gallery" disabled={!study} onClick={research}>
                    연구 도감 <small>{study?.rp ?? 0} RP</small>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
