import revision from '../../data093/exams093.json'
import { paper094, passed09, type Exam09 } from '../../core/exam09'
import updates from '../../data092/exams092.json'
import exams from '../../data09/exams.json'
import { Glyph } from '../Glyph'
import './exam09.css'

const icons = {
  KO: 'note',
  EN: 'guard06',
  MA: 'ma06',
  SC: 'beaker',
  HI: 'hi07',
  PE: 'momentum',
  TE: 'device',
  AR: 'ar06',
  MU: 'Subject.MU',
  HO: 'ho07',
  SO: 'so07',
  ET: 'et07',
}

function progress(q: Exam09, current?: boolean) {
  const v = (k: keyof Exam09['facts']) => q.facts[k] ?? 0
  switch (q.code) {
    case 'KO':
      return '추가 뽑기 ' + v('draw') + '/2'
    case 'EN':
      return '흡수 ' + v('absorbed') + '/14 또는 반격 ' + v('counter') + '/1'
    case 'MA':
      return '식 완성 ' + v('mathBonus') + '/1'
    case 'SC':
      if (q.science092)
        return (
          '발열 ' +
          Number(v('heatRaised') > 0) +
          '/1 · 냉각 ' +
          Number(v('spentHeat') > 0) +
          '/1 또는 과열 ' +
          v('overheated') +
          '/3'
        )
      return '지불 ' + v('paidLife') + (v('spentHeat') ? '/2' : '/4') + ' · 열 사용 ' + v('spentHeat') + '/1'
    case 'HI':
      return (current ? '쇠퇴 ' : '자연 독 ') + v('poisonTurns') + '/2'
    case 'PE':
      return (current ? '한 타 ' : '단발 ') + v('maxSportsHit') + '/12'
    case 'TE':
      return '장치 또는 가공품 ' + (v('deviceProc') + v('craftedUsed')) + '/1'
    case 'AR':
      return '밑색 ' + v('paintApplied') + '/1 · 기본기 ' + v('realBasics') + '/2'
    case 'MU':
      return '셋째 박자 ' + v('thirdBeatPlayed') + '/2'
    case 'HO':
      return '꺼내 쓰기 또는 회복 후 기본기 ' + Number(passed09(q)) + '/1'
    case 'ET':
      return '약속 ' + v('promiseTurns') + '/2 · 신뢰 사용 ' + v('spentAfterKept') + '/1'
    case 'SO':
      if (q.society092)
        return '사회 적용 ' + Number(v('socialBasic') > 0) + '/1 · 기본기 ' + v('realBasics') + '/2'
      return '거래 ' + Number(!!v('trade')) + '/1 → 기본기 ' + v('basicSinceTrade') + '/2'
  }
}

export function ExamStrip09({ exam: q, turn, current }: { current?: boolean; exam: Exam09; turn: number }) {
  const p = q.pending
  if (q.floor094) {
    const paper = paper094(q.floor094, q.code)
    const fallback = turn >= 7 && !q.backupSpent && !p
    return (
      <div className="exam-hint08 exam09 exam094" role="status" aria-atomic="true">
        <div className="exam-row081" title={paper.condition}>
          <Glyph icon={icons[q.code]} />
          {p ? (
            <>
              <b className="stamp093" data-ok={p.ok}>
                {p.ok ? '통과' : '미달'}
              </b>
              <b>{p.ok ? '뽑기 +1' : '대비 방어 ' + p.reserve}</b>
              <Glyph icon="attack" />
              <b>{p.ok ? '6' : '20×3'}</b>
            </>
          ) : (
            <>
              <b data-ok={passed09(q)}>{progress(q, true)}</b>
              <span>{turn + (3 - (turn % 4))}턴 제출</span>
              {fallback && (
                <span
                  className="answer094"
                  aria-label={
                    '대체 답안 · ' + (q.twoKindsInTurn ? '같은 턴 두 종류 달성' : '같은 턴 두 종류 필요')
                  }
                >
                  {['펜', '교과서', '필통'].map((title, i) => (
                    <i key={title} data-ok={!!((q.cycleMask ?? 0) & (1 << i))} title={title}>
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinejoin="round"
                      >
                        <path
                          d={
                            [
                              'M3 21L4 16L17 3L21 7L8 20ZM14 6L18 10M5 15L9 19',
                              'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
                              'M4 6H20Q22 6 22 9V16Q22 18 20 18H4Q2 18 2 16V9Q2 6 4 6ZM2 11H22M7 11V14',
                            ][i]
                          }
                        />
                      </svg>
                    </i>
                  ))}
                  <i data-ok={q.twoKindsInTurn}>×2</i>
                </span>
              )}
            </>
          )}
        </div>
      </div>
    )
  }
  const course = current && revision.find((e) => e.code === q.code)
  if (course)
    return (
      <div className="exam-hint08 exam09" role="status" aria-atomic="true">
        <div className="exam-row081" title={course.check}>
          {' '}
          <Glyph icon={icons[q.code]} />
          {p ? (
            <>
              <b className="stamp093" data-ok={p.ok}>
                {p.ok ? '통과' : '미달'}
              </b>
              <Glyph icon="attack" />
              <b>{p.ok ? '6' : '20×3'}</b>
            </>
          ) : (
            <b data-ok={passed09(q)}>{progress(q, true)}</b>
          )}
        </div>
      </div>
    )
  const date = turn % 4 === 3 ? '이번 턴 제출' : '제출까지 ' + (3 - (turn % 4)) + '턴'
  const title =
    q.science092 || q.society092 ? updates.find((row) => row.code === q.code)!.line : exams[q.code].line
  const result = p?.ok ? '통과 · 정신력 +1 · 추가 뽑기 1' : '미달 · 대비 방어 ' + (p?.reserve ?? 0)
  return (
    <div className="exam-hint08 exam09" role="status" aria-atomic="true">
      <div className="exam-row081">
        <Glyph icon={icons[q.code]} />
        {p ? (
          <b data-ok={p.ok}>{result}</b>
        ) : (
          <>
            {turn === 1 && <span className="quote09">{title}</span>}
            {turn > 4 && !q.backupSpent && q.threeBasics && <span className="quote09">보충 답안</span>}
            <b data-ok={passed09(q)}>{progress(q, current)}</b>
            <span className="date09">{date}</span>
            <span className="warning09">미달 20×3</span>
          </>
        )}
      </div>
    </div>
  )
}
