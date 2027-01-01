import type { ReactNode } from 'react'
import { type CombatState, cost06, runRuleset08 } from '../../core'
import { examNumbers08 } from '../../core/intent'
import { Glyph } from '../Glyph'
import { ExamStrip09 } from './ExamStrip09'

function NextHit({ value }: { value: number }) {
  return (
    <span className="next081">
      다음 <Glyph icon="blade" />
      <b>{value}</b>
    </span>
  )
}

const resultText = (ok?: boolean) => (ok === undefined ? '미정' : ok ? '성공' : '실패')

function ResultMark({ ok }: { ok?: boolean }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 18 18"
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ok !== undefined && (
        <path
          data-result={ok ? 'pass' : 'fail'}
          stroke={ok ? '#9bf6cb' : '#ffad93'}
          d={ok ? 'M2 9l5 5L16 4' : 'M4 4l10 10M4 14L14 4'}
        />
      )}
    </svg>
  )
}

// Reserve the same track on every turn of the first exam. Only the contents change.
export function ExamStrip08({ s, aimUid }: { s: CombatState; aimUid?: string }) {
  if (s.exam09)
    return (
      <ExamStrip09
        current={s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'}
        exam={s.exam09}
        turn={s.turn}
      />
    )
  if (s.ruleset !== runRuleset08 || s.config.encounter !== 'EXAM' || s.runConfig?.period !== 20) return null
  const e = s.enemies[0]
  const numbers = examNumbers08(s)
  const role = e?.recordedKind ? { ATTACK: '공격', BLOCK: '방어', SKILL: '유틸' }[e.recordedKind] : '없음'
  let label = ''
  let content: ReactNode = null
  if (e?.hp)
    switch (e.intent) {
      case 'measure': {
        if (e.subject !== 'MA' || !s.festival) break
        const paid = s.festival.paid
        const cost = aimUid && s.hand.includes(aimUid) ? cost06(s, aimUid).paid : 0
        const n = paid + cost
        const hit = n === 4 ? numbers.pass : numbers.fail
        label = `정신력 지불 ${paid}${cost ? `, 사용 시 ${n}` : ''}, 목표 정확히 4, 다음 공격 위력 ${hit}`
        content = (
          <>
            <span className="meter081" data-over={n > 4 || undefined}>
              <Glyph icon="Icon.bolt" />
              {[1, 2, 3, 4].map((i) => (
                <i key={i} data-cell={i <= paid ? 'on' : i <= n ? 'aim' : 'off'} />
              ))}
              <b>{n}/4</b>
              <ResultMark ok={n < 4 ? undefined : n === 4} />
            </span>
            <NextHit value={hit} />
          </>
        )
        break
      }
      case 'dictation':
        label = `첫 장 역할 ${role}`
        content = (
          <>
            첫 장 <Glyph icon={e.recordedKind?.toLowerCase() ?? 'note'} />
          </>
        )
        break
      case 'edit': {
        const hit = e.edited ? numbers.pass : numbers.fail
        label = `지난 첫 장 ${role}, 첫 장 역할 변경 ${resultText(e.edited)}, 다음 공격 위력 ${hit}${e.edited ? '' : ', 적 방어 8'}`
        content = (
          <>
            <span>첫 장 ≠ {e.recordedKind ? <Glyph icon={e.recordedKind.toLowerCase()} /> : '—'}</span>
            <ResultMark ok={e.edited} />
            <NextHit value={hit} />
            {!e.edited && (
              <span>
                <Glyph icon="guard" />8
              </span>
            )}
          </>
        )
        break
      }
      case 'return': {
        const order = e.application ? '첫 장' : '둘째 장'
        const hit = e.revision ? numbers.writingPass : numbers.writingFail
        label = `${order} 공격 ${resultText(e.revision)}, 다음 공격 위력 ${hit}`
        content = (
          <>
            <span>
              {order} <Glyph icon="attack" />
            </span>
            <ResultMark ok={e.revision} />
            <NextHit value={hit} />
          </>
        )
        break
      }
      case 'switch': {
        const count = 2 - (e.beaker ?? 0)
        label = `서로 다른 공격 종류 ${count}/2, 다음 공격 위력 ${numbers.blast}`
        content = (
          <>
            <span>
              공격 종류 <Glyph icon="beaker" />
              {count}/2
            </span>
            <NextHit value={numbers.blast} />
          </>
        )
        break
      }
      case 'spike':
        label = `체력 손실별 착지 위력, 0이면 0, 1~4면 ${numbers.low}, 5 이상이면 ${numbers.high}`
        content = (
          <>
            <span>피해→착지</span>
            <span>0→0</span>
            <span>1~4→{numbers.low}</span>
            <span>5+→{numbers.high}</span>
          </>
        )
        break
    }
  return (
    <div className="exam-hint08" data-idle={!content || undefined}>
      <span className="sr" role="status" aria-atomic="true">
        {content ? label : ''}
      </span>
      <div className="exam-row081" aria-hidden="true">
        {content}
      </div>
    </div>
  )
}
