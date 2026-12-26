import { useState } from 'react'
import { Modal } from '../ui/common'
export type Prefs = { speed: 0 | 1 | 2; reduced: boolean; shake: boolean }
const key = 'daesongAscent.prefs.v1'
function read(): Prefs {
  const defaults: Prefs = {
    speed: 1,
    shake: true,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (p && [0, 1, 2].includes(p.speed) && typeof p.shake === 'boolean' && typeof p.reduced === 'boolean')
      return p
  } catch {
    /* Optional settings may be inaccessible. */
  }
  return defaults
}
export function usePrefs() {
  const [prefs, set] = useState(read)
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
export function Settings({ prefs, change, close }: { close: () => void } & SettingsProps) {
  return (
    <Modal title="설정" close={close}>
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
      <h3>조작 방법</h3>
      <p>
        손패에서 카드를 고르고 적이나 사용 버튼을 누르세요. 카드에서 목표까지 끌어도 됩니다. 빈 곳이나 같은
        카드를 누르면 선택이 풀립니다.
      </p>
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
