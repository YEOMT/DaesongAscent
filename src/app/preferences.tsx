import type { Hero } from '../ui/mintCassette/integration/mint'
import { HeroChoice } from '../ui/mintCassette/Hero'
import { cardName, setDisplayHero } from '../ui/catalog041'
import { defaultAudio, connected, type AudioPrefs } from '../audio/sound'
import { useLayoutEffect, useState } from 'react'
import { Modal } from '../ui/common'
export type Prefs = AudioPrefs & {
  speed: 0 | 1 | 2
  reduced: boolean
  shake: boolean
  effectColors?: boolean
  hero?: Hero
}
const key = 'daesongAscent.prefs.v1'
function read(): Prefs {
  const defaults: Prefs = {
    ...defaultAudio,
    speed: 1,
    hero: 'boy',
    effectColors: true,
    shake: true,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (p && [0, 1, 2].includes(p.speed) && typeof p.shake === 'boolean' && typeof p.reduced === 'boolean')
      return {
        ...defaults,
        speed: p.speed,
        hero: p.hero === 'girl' ? 'girl' : 'boy',
        shake: p.shake,
        effectColors: p.effectColors !== false,
        reduced: p.reduced,
        ...Object.fromEntries(
          Object.entries(defaultAudio)
            .filter(
              ([k, v]) => typeof v === typeof p[k] && (typeof v !== 'number' || (p[k] >= 0 && p[k] <= 1)),
            )
            .map(([k]) => [k, p[k]]),
        ),
      }
  } catch {
    /* Optional settings may be inaccessible. */
  }
  return defaults
}
export function usePrefs() {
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
    try {
      localStorage.setItem(key, JSON.stringify(p))
    } catch {
      /* Memory only. */
    }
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
}: { close: () => void; practice: () => void; ruleset?: string } & SettingsProps) {
  return (
    <Modal title="설정" close={close}>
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
        강타 시 화면 흔들기
        <input
          type="checkbox"
          checked={prefs.shake && !prefs.reduced}
          disabled={prefs.reduced}
          onChange={(e) => change({ ...prefs, shake: e.target.checked })}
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
      <p>
        {connected === 5 ? '원곡 파일 연결' : '원곡 파일 미연결'} · {connected}/5 연결
      </p>
      <h3>조작 방법</h3>
      <p>
        카드를 목표로 끌거나 카드와 대상을 차례로 누르세요. 빠르게 두 번 누르면 대상이 하나일 때 바로 씁니다.
        방어는 학생을, 전체 공격은 적 하나를 누르세요. 빈 곳이나 느린 재탭으로 취소합니다.
      </p>
      <p>
        칩으로 소비량을 정합니다. {cardName('EN06', ruleset)}는 학생을 누르면 방어를 유지하고, 적을 누르면
        방어를 써서 공격합니다. 카드에 1초 머물면 요약이 보입니다. 길게 누른 뒤 한 번 더 탭하거나 우클릭 또는
        I로 상세를 여세요. 의도와 상태는 가리키거나 눌러 보세요.
      </p>
      <button data-testid="practice" className="primary" data-mint-button="primary" onClick={practice}>
        조작 연습
      </button>
      <p>
        숫자 1~9로 카드를 고르고, 방향키나 Tab으로 이동하세요. Enter 또는 Space로 확정하고 Esc로 취소합니다.
      </p>
      <p>
        체력을 모두 잃기 전에 적을 쓰러뜨리세요. 턴이 끝나면 손패를 버리고 적이 왼쪽부터 행동합니다. 방어와
        회피는 이번 적 단계까지만 유지됩니다.
      </p>
    </Modal>
  )
}
