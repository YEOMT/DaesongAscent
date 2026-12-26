import { useState } from 'react'
import { createRecord, loadRecord, saveRecord, type BattleRecord } from '../persistence'
import type { BattleConfig } from '../core'
import { usePrefs, Settings } from './preferences'
import { Lobby } from '../ui/Lobby'
import { Battle } from '../ui/Battle'
import { Classroom } from '../ui/Classroom'
import { Export, Icon, Modal } from '../ui/common'

export function App() {
  const [stored, setStored] = useState(loadRecord)
  const [session, setSession] = useState(0)
  const [active, setActive] = useState(false)
  const [settings, setSettings] = useState(false)
  const [confirm, ask] = useState<BattleConfig>()
  const preferences = usePrefs()
  const record = stored.record
  function save(next: BattleRecord) {
    const ok = saveRecord(next)
    setStored({ record: next, unavailable: !ok, error: null, raw: null })
  }
  function enter(config?: BattleConfig) {
    if (config) save(createRecord(config))
    ask(undefined)
    setSession((x) => x + 1)
    setActive(true)
  }
  const gear = (
    <button className="square" data-testid="settings" aria-label="설정" onClick={() => setSettings(true)}>
      <Icon name="settings" size={23} />
    </button>
  )
  return (
    <>
      {active && record ? (
        <Battle
          key={session}
          {...{ ...preferences, record, gear, save }}
          home={() => setActive(false)}
          retry={() => enter(record.config)}
        />
      ) : (
        <div className="lobby">
          <Classroom />
          <Lobby
            gear={gear}
            start={(config) =>
              stored.error || record?.state.phase === 'PLAYER' ? ask(config) : enter(config)
            }
          >
            {record && (
              <button data-testid="resume" className="resume" onClick={() => enter()}>
                <Icon name="play" fill="currentColor" />
                이어하기{' '}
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
        </div>
      )}
      {stored.unavailable && (
        <div role="status" data-testid="storage-off" className="warning">
          저장 불가 · 창을 닫으면 진행이 사라져요
        </div>
      )}
      {settings && <Settings {...preferences} close={() => setSettings(false)} />}
    </>
  )
}
