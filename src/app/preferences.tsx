import { useManagement, type ManagementProps } from './Management'
import { readPrefs } from './prefValues'
import { Changed, guardedWrite, localKeys, storageOffline } from '../run/storage'
import terms from '../ui/v072/terms072.json'
import '../ui/v072/readability.css'
import type { Hero } from '../ui/mintCassette/integration/mint'
import { HeroChoice } from '../ui/mintCassette/Hero'
import { cardName, setDisplayHero } from '../ui/catalog041'
import { defaultAudio, connected, type AudioPrefs } from '../audio/sound'
import { useLayoutEffect, useState } from 'react'
import { Icon, Modal } from '../ui/common'
export type Prefs = AudioPrefs & {
  speed: 0 | 1 | 2
  reduced: boolean
  shake: boolean
  propsMotion?: boolean
  haptics?: boolean
  effectColors?: boolean
  hero?: Hero
}
const key = localKeys.prefs
function read(): Prefs {
  const defaults: Prefs = {
    ...defaultAudio,
    speed: 2,
    hero: 'boy',
    effectColors: true,
    shake: true,
    propsMotion: true,
    haptics: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  try {
    if (storageOffline()) return defaults
    const p = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (p) return { ...defaults, ...readPrefs(p, false) }
  } catch {
    /* Optional settings may be inaccessible. */
  }
  return defaults
}
export function usePrefs(onStale?: () => void) {
  const [prefs, set] = useState(() => {
    const initial = read()
    setDisplayHero(initial.hero ?? 'boy')
    return initial
  })
  useLayoutEffect(() => {
    document.body.dataset.reduced = String(prefs.reduced)
    document.documentElement.toggleAttribute('data-no-effect-colors', prefs.effectColors === false)
  }, [prefs.effectColors, prefs.reduced])
  function change(p: Prefs) {
    set(p)
    void guardedWrite(() => localStorage.setItem(key, JSON.stringify(p))).catch((error) => {
      if (error instanceof Changed) onStale?.()
    })
  }
  return { prefs, change }
}
export type SettingsProps = ReturnType<typeof usePrefs>
export const speedLabel = ['즉시', '1×', '2×']
export function Settings({
  prefs,
  change,
  close,
  practice,
  ruleset,
  ...management
}: ManagementProps & { close: () => void; practice: () => void; ruleset?: string } & SettingsProps) {
  const data = useManagement(management, close)
  if (data.body)
    return (
      <Modal title={data.title} close={data.back}>
        {data.body}
      </Modal>
    )
  return (
    <Modal title="설정" close={close}>
      <button
        className="data-entry"
        data-testid="data-management"
        disabled={!management.device}
        onClick={data.open}
      >
        <Icon name="save" /> 데이터 관리 <Icon name="right" />
      </button>
      <h3>학생 외형</h3>
      <HeroChoice />
      <h3>연출 속도</h3>
      <div className="row">
        {([1, 2, 0] as const).map((speed) => (
          <button
            key={speed}
            onClick={() => change({ ...prefs, speed })}
            aria-pressed={prefs.speed === speed}
          >
            {speedLabel[speed]}
          </button>
        ))}
      </div>
      <label className="toggle">
        효과색 표시
        <input
          type="checkbox"
          checked={prefs.effectColors !== false}
          onChange={(e) => change({ ...prefs, effectColors: e.target.checked })}
        />
      </label>
      <label className="toggle">
        모션 줄이기
        <input
          type="checkbox"
          checked={prefs.reduced}
          onChange={(e) => change({ ...prefs, reduced: e.target.checked })}
        />
      </label>
      <label className="toggle">
        타격 시 화면 흔들기
        <input
          type="checkbox"
          checked={prefs.shake && !prefs.reduced}
          disabled={prefs.reduced}
          onChange={(e) => change({ ...prefs, shake: e.target.checked })}
        />
      </label>
      <label className="toggle">
        배경 소품 움직임
        <input
          type="checkbox"
          checked={prefs.propsMotion !== false && !prefs.reduced}
          disabled={prefs.reduced}
          onChange={(e) => change({ ...prefs, propsMotion: e.target.checked })}
        />
      </label>
      <label className="toggle">
        타격 진동{typeof navigator.vibrate !== 'function' && ' (기기 미지원)'}
        <input
          type="checkbox"
          checked={!!prefs.haptics && !prefs.reduced && typeof navigator.vibrate === 'function'}
          disabled={prefs.reduced || typeof navigator.vibrate !== 'function'}
          onChange={(e) => change({ ...prefs, haptics: e.target.checked })}
        />
      </label>
      <h3>소리</h3>
      <label className="toggle">
        전체 음소거
        <input
          type="checkbox"
          checked={prefs.masterMuted}
          onChange={(e) => change({ ...prefs, masterMuted: e.target.checked })}
        />
      </label>
      {(['music', 'sfx'] as const).map((k) => {
        const title = k === 'music' ? '배경음악' : '효과음',
          vol = Math.round(prefs[`${k}Volume`] * 100)
        return (
          <div className="toggle" key={k}>
            <label>
              {title}{' '}
              <input
                type="checkbox"
                checked={prefs[`${k}Enabled`]}
                onChange={(e) => change({ ...prefs, [k + 'Enabled']: e.target.checked })}
              />
            </label>
            <input
              type="range"
              min={0}
              max={100}
              aria-label={title + ' 음량'}
              value={vol}
              onChange={(e) => change({ ...prefs, [k + 'Volume']: Number(e.target.value) / 100 })}
            />
            <output>{vol}%</output>
          </div>
        )
      })}
      <details className="preferences072">
        <summary>음악 설정 · 연결 관리</summary>
        <p>
          {connected === 5 ? '원곡 파일 연결' : '원곡 파일 미연결'} · {connected}/5 연결
        </p>
        <p>원곡이 없는 곳에서는 배경음악 없이 진행해요. 효과음은 따로 조절할 수 있어요.</p>
      </details>
      <button data-testid="practice" className="primary" data-mint-button="primary" onClick={practice}>
        조작 연습
      </button>
      <details className="preferences072">
        <summary>조작법 보기</summary>
        <h4>터치와 마우스</h4>
        <p>
          카드를 끌거나 카드와 대상을 차례로 눌러요. 손패를 좌우로 훑거나 목록을 열어 고를 수도 있어요. 같은
          카드를 다시 탭하거나 빈 곳에 놓으면 취소돼요.
        </p>
        <p>
          방어는 학생을, 전체 공격은 적 하나를 눌러요. 칩으로 소비량을 정해요. {cardName('EN06', ruleset)}는
          학생을 누르면 방어를 유지하고 적을 누르면 방어를 써서 공격해요.
        </p>
        <p>
          손패 위에 1초 머물면 요약이 보여요. 마우스 오른쪽 클릭은 카드 상세를 열고, 더블클릭은 대상이 하나일
          때 바로 사용해요. 적의 행동과 상태는 아이콘을 누르거나 가리켜 확인해요.
        </p>
        <h4>키보드</h4>
        <p>
          숫자 1~9로 카드를 고르고 방향키나 Tab으로 이동해요. Enter 또는 Space로 확정하고 Esc로 취소해요. I로
          카드 상세를 열어요.
        </p>
        <h4>턴 종료</h4>
        <p>손패를 버리고 적이 왼쪽부터 행동해요. 방어와 회피는 이번 적 단계까지만 유지돼요.</p>
      </details>
      <details className="preferences072">
        <summary>전투 용어</summary>
        <dl>
          {terms.glossary.map(({ term, help }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{help}</dd>
            </div>
          ))}
        </dl>
      </details>
    </Modal>
  )
}
