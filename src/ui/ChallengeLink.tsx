import { useState } from 'react'
import type { BattleConfig } from '../core'
import { challengeURL } from '../app/challenge'

export function ChallengeLink({ config }: { config: BattleConfig }) {
  const link = challengeURL(window.location.href, config)
  const [result, setResult] = useState<'copied' | 'manual'>()
  if (!link) return null
  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }
  return (
    <div className="challenge-link">
      <button data-testid="challenge-link" onClick={() => copy(link)}>
        도전 링크 복사
      </button>
      <small role="status">
        {result === 'copied' ? '복사했어요. ' : ''}
        {result === 'manual'
          ? '아래 주소를 직접 복사하세요.'
          : '시작 조건만 공유하고 전투 기록은 보내지 않아요.'}
      </small>
      {result === 'manual' && (
        <input
          aria-label="도전 링크"
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          onClick={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  )
}
