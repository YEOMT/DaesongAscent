import { Vote092 } from './v09/Hud092'
import { row09 } from '../content/cards09'
import { Trade07, DawnField } from './Dawn'
import type { ReactNode } from 'react'
import {
  runRuleset08,
  type CardRole,
  type CombatState,
  type Enemy,
  type Subject07,
  type Command,
} from '../core'
import visual from '../data06/visual06.json'
import { Glyph } from './Glyph'
import { help } from './Help'
import { term } from './v072/term'
import './mintCassette/festival.css'

const hues = { ATTACK: '빨강', BLOCK: '파랑', SKILL: '노랑' } as const
const geometries = { ATTACK: '삼각형', BLOCK: '사각형', SKILL: '원' } as const
export function Pigment({ value }: { value: CardRole }) {
  return <i className="pigment-chip" data-pigment={value} aria-hidden="true" />
}

/** Sequence and underpaint belong to the hand, not to an examiner. */
export function CourseStrip({ s, children }: { s: CombatState; children: ReactNode }) {
  const f = s.festival
  if (!f) return <>{children}</>
  const enrolled = s.runConfig?.enrolled ?? []
  if (s.lesson09) {
    const l = s.lesson09
    const readings = [
      enrolled.includes('MA') && l.expression.length
        ? '식 ' + l.expression.slice(-3).join(' · ') + (f.saved ? ' / 절약 ' + f.saved : '')
        : '',
      l.paint ? row09[l.paint].name : '',
      enrolled.includes('KO') && l.turn.extra ? '추가 ' + l.turn.extra : '',
      ...l.devices.map((d) => row09[s.cards[d.uid].id]?.name + ' ×' + d.remaining),
      s.dawn?.promise ? row09[s.dawn.promise.id]?.name : '',
    ].filter(Boolean)
    return (
      <div
        className="festival-strip lesson-strip09"
        data-council={(!!l.society092 && (enrolled.includes('SO') || !!s.dawn?.trade)) || undefined}
      >
        {readings.map((v, i) => (
          <span className="series" key={i}>
            {v}
          </span>
        ))}
        <Trade07 s={s} />
        <Vote092 s={s} />
        {children}
      </div>
    )
  }
  const math = enrolled.includes('MA') && (f.length > 0 || f.previous !== undefined || f.saved > 0)
  const art = enrolled.includes('AR') && f.color
  const last = f.length ? f.end : f.previous
  const series =
    '수열 ' +
    f.length +
    '칸' +
    (last !== undefined ? ' · ' + (f.length ? '끝' : '직전') + ' ' + last : '') +
    (f.saved ? ' · 절약 ' + f.saved : '')
  const color = art ? hues[art] + ' ' + geometries[art] + (f.preserve ? ' · 보존 ' + f.preserve : '') : ''
  return (
    <div className="festival-strip">
      {math && (
        <button
          type="button"
          className="series"
          data-resource="series"
          aria-label={series}
          {...help('series', { title: series, text: term('수열') })}
        >
          <Glyph icon="series06" />
          <b>{f.length}</b>
          {last !== undefined && (
            <>
              <span>{f.length ? '끝' : '직전'}</span>
              <b>{last}</b>
            </>
          )}
          {f.saved > 0 && (
            <>
              <span>절약</span>
              <b>{f.saved}</b>
            </>
          )}
        </button>
      )}
      {art && (
        <button
          type="button"
          className="pigment"
          data-resource="pigment"
          aria-label={'밑색 · ' + color}
          {...help('pigment', { title: '밑색 · ' + color, text: term('밑색') })}
        >
          <Glyph icon="pigment06" />
          <Pigment value={art} />
          {f.preserve > 0 && <b>×{f.preserve}</b>}
        </button>
      )}
      <Trade07 s={s} />
      {children}
    </div>
  )
}

const stamps: Record<Subject07, string> = {
  HI: 'hi07',
  HO: 'ho07',
  ET: 'et07',
  SO: 'so07',
  EN: 'book06',
  SC: 'beaker',
  TE: 'device',
  PE: 'momentum',
  KO: 'note',
  MU: 'Subject.MU',
  MA: visual.subjects.MA.shape,
  AR: visual.subjects.AR.shape,
}
const courses: Record<Subject07, string> = {
  HI: '역사',
  HO: '가정',
  ET: '도덕',
  SO: '사회',
  EN: '영어',
  SC: '과학',
  TE: '기술',
  PE: '체육',
  KO: '국어',
  MU: '음악',
  MA: '수학',
  AR: '미술',
}
function Paper({
  subject,
  crossed,
  badge = false,
}: {
  subject: Subject07
  crossed: boolean
  badge?: boolean
}) {
  return (
    <span
      role="img"
      className="exam-sheet"
      data-sheet06={subject}
      data-crossed={crossed}
      aria-label={courses[subject] + ' 시험지' + (crossed ? ' · 취소선' : '')}
    >
      <Glyph icon={crossed ? 'crossed06' : 'paper06'} />
      {badge && <Glyph icon={stamps[subject]} />}
    </span>
  )
}
export function FieldProps({ s }: { s: CombatState }) {
  if (s.dawn && ['DAWN_HALL', 'ADMIN_99'].includes(s.config.encounter)) return <DawnField s={s} />
  if (s.config.encounter === 'FEST_INTRO' && s.festival) {
    const f = s.festival
    return (
      <div className="practice-sheets">
        {f.teachers.map((subject) => (
          <Paper key={subject} subject={subject} crossed={f.practice.includes(subject)} badge />
        ))}
      </div>
    )
  }
  if (
    s.config.encounter === 'FEST_ECHO' &&
    s.enemies.some((e) => e.echo && e.hp) &&
    s.enemies.every((e) => e.hp)
  ) {
    return (
      <svg className="soundwire" aria-hidden="true" viewBox="0 0 180 28">
        <path
          d="M2 13H48L55 8L61 18L69 2L79 26L86 5L96 19L104 9L113 13H178"
          stroke="#212e48"
          strokeWidth="6"
          fill="none"
        />
        <path
          d="M2 13H48L55 8L61 18L69 2L79 26L86 5L96 19L104 9L113 13H178"
          stroke="#9ddebd"
          strokeWidth="3"
          fill="none"
        />
      </svg>
    )
  }
  return null
}
export function ExamPaper({ s, e }: { s: CombatState; e: Enemy }) {
  const exam = s.festival?.exam
  if (!exam || !e.subject || exam.phase === 'solo' || exam.phase === 'grade' || exam.phase === 'done')
    return null
  return <Paper subject={e.subject} crossed={exam.crossed.includes(e.subject)} />
}

/** Props show marks made by committed plays only. There is no answer flag,
 * target value, or prediction for the remainder of the turn. */
export function FacultyMarks({ s, e }: { s: CombatState; e: Enemy }) {
  if (s.exam09) return null
  const f = s.festival,
    subject = ['gradeHead', 'lateSheets', 'lastBell'].includes(e.id) ? s.dawn?.question : e.subject
  if (!f) return null
  if (e.sheets)
    return (
      <span className="status06" data-sheets={e.sheets} role="img" aria-label={'종이 ' + e.sheets + '장'}>
        <Glyph icon="pile06" />
        {e.sheets}
      </span>
    )
  if (e.echo)
    return (
      <span className="status06" role="img" aria-label="연결">
        <Glyph icon="echo06" />
      </span>
    )
  if (!subject || !['prepare', 'question', 'solo', 'measure', 'dawn'].includes(e.intent ?? '')) return null
  const preparing = e.intent === 'prepare'
  const paid = preparing ? 0 : f.paid
  const roles = preparing ? [] : f.roles
  if (subject === 'HI' || subject === 'HO' || subject === 'ET' || subject === 'SO') {
    const marks = subject === 'HI' ? [roles[0], roles.length > 1 ? roles.at(-1) : undefined] : []
    const stock = s.dawn?.stock ?? 0
    return (
      <span className="status06" role="img" data-sketch={subject} aria-label={courses[subject] + ' 기록'}>
        <Glyph icon={stamps[subject]} />
        {subject === 'HI' &&
          marks.map((role, i) =>
            role ? <Glyph icon={role.toLowerCase()} key={i} /> : <i className="blank07" key={i} />,
          )}
        {subject === 'HO' && (
          <>
            <Glyph icon="bento07" />
            {stock > 0 && stock}
          </>
        )}
        {subject === 'ET' && (
          <>
            <Glyph icon="pledge07" />
            {roles.length}
          </>
        )}
        {subject === 'SO' && (
          <svg viewBox="0 0 28 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 3V20M7 20H21M2 6H26M6 6L2 14H10ZM22 6L18 14H26Z" />
          </svg>
        )}
      </span>
    )
  }
  // The first exam has one fixed payment meter. Other exams keep their old marks.
  if (
    subject === 'MA' &&
    s.ruleset === runRuleset08 &&
    s.config.encounter === 'EXAM' &&
    s.runConfig?.period === 20 &&
    e.intent === 'measure'
  )
    return null
  if (subject === 'MA')
    return (
      <span className="status06" role="img" aria-label={'지불 ' + paid} data-ruler={Math.min(5, paid)}>
        <Glyph icon={preparing ? 'question06' : 'ma06'} />
        {[1, 2, 3, 4].slice(0, f.mathTarget094 ?? 4).map((n) => (
          <i key={n} data-filled={paid >= n} />
        ))}
        {f.mathTarget094 === 0 ? <b>보류</b> : paid > (f.mathTarget094 ?? 4) && <b>›</b>}
      </span>
    )
  if (subject === 'AR')
    return (
      <span
        className="status06"
        role="img"
        aria-label={
          '팔레트' + (roles.includes('ATTACK') ? ' · 빨강' : '') + (roles.includes('BLOCK') ? ' · 파랑' : '')
        }
      >
        <Glyph icon={preparing ? 'pigment06' : 'ar06'} />
        {roles.includes('ATTACK') && <Pigment value="ATTACK" />}
        {roles.includes('BLOCK') && <Pigment value="BLOCK" />}
      </span>
    )
  const count = {
    EN: Number(f.afterGuard ?? false),
    KO: Math.min(2, roles.length),
    TE: f.gained,
    MU: roles.length,
    PE: f.lost,
    SC: f.healthPaid ? 2 : Math.min(2, f.contacts),
  }[subject]
  return (
    <span className="status06" role="img" aria-label={courses[subject] + ' 기록 ' + count}>
      <svg
        aria-hidden="true"
        className="exam-sketch"
        viewBox="0 0 48 23"
        data-sketch={subject}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {subject === 'EN' && (
          <>
            <path d="M3 4Q12 1 24 6Q35 1 45 4V20Q34 17 24 21Q14 17 3 20ZM24 6V21" fill="#d3ecff" />
            <path d="M8 8L19 9M29 10L40 8" />
            {!!count && <path d="M7 14L19 15M29 15L41 13" stroke="#be373f" />}
          </>
        )}
        {subject === 'SC' && (
          <>
            <path d="M14 2H34M17 2V11L10 19Q10 21 13 21H35Q39 21 38 19L31 11V2" fill="#b8eedf" />
            {count > 0 && <circle cx="21" cy="15" r="3.3" fill="white" />}
            {count > 1 && <circle cx="26" cy="7" r="2.5" fill="white" />}
          </>
        )}
        {subject === 'TE' && (
          <>
            <path d="M6 2H18L22 5H26L30 2H42V20H30L26 17H22L18 20H6Z" fill="#ffc48b" />
            <path d="M21 4H27V18H21Z" fill={count ? '#4666b1' : 'white'} />
            <path d="M12 7H13M12 15H13M35 7H36M35 15H36" />
          </>
        )}
        {subject === 'PE' && (
          <>
            <path d="M1 13Q6 1 14 18Q16 22 18 17Q21 9 24 9" stroke="#347b76" strokeDasharray="3 4" />
            <circle cx="36" cy="11" r="9" fill="#fcbd66" />
            <path d="M27 11H45M36 2V20M30 5Q36 11 30 17M42 5Q36 11 42 17" />
          </>
        )}
        {subject === 'MU' && (
          <>
            <path d="M2 19L15 3M2 19L7 13" strokeWidth="3" />
            {[1, 2, 3].map((n) => (
              <circle key={n} cx={9 + n * 10} cy="13" r="3.7" fill={n <= count ? '#424062' : '#fff'} />
            ))}
          </>
        )}
        {subject === 'KO' && (
          <>
            <path d="M2 2H46V21H2ZM24 2V21" stroke="#b36067" />
            {roles.slice(0, 2).map((role, n) => (
              <path
                key={n}
                transform={'translate(' + 22 * n + ',0)'}
                strokeWidth="3"
                d={role === 'ATTACK' ? 'M8 17L18 6' : role === 'BLOCK' ? 'M7 13H19' : 'M8 7L17 16'}
              />
            ))}
          </>
        )}
      </svg>
      {(subject === 'TE' || subject === 'PE') && count}
    </span>
  )
}
export function AfterDraw({
  s,
  submit,
  discard,
}: {
  s: CombatState
  submit: (command: Command) => void
  discard: string[]
}) {
  const waiting = s.festival?.pending
  if (!waiting) return null
  if (waiting.kind === 'HO19' || waiting.kind === 'HO20')
    return (
      <div className="chips exchange discard07" role="group" aria-label="버릴 카드 선택">
        <span>
          버리기 {discard.length}/{waiting.max}
        </span>
        <button
          type="button"
          data-testid="discard-submit"
          onClick={() => submit({ kind: 'DISCARD', rev: s.rev, uids: discard })}
        >
          {discard.length ? discard.length + '장 버리기' : '건너뛰기'}
        </button>
      </div>
    )
  if (waiting.kind === 'AR07')
    return (
      <div role="group" className="chips exchange choose-color" aria-label="밑색 선택">
        {(['ATTACK', 'BLOCK', 'SKILL'] as const).map((role) => (
          <button
            type="button"
            key={role}
            data-paint={role}
            onClick={() => submit({ kind: 'PAINT', rev: s.rev, color: role })}
          >
            <Pigment value={role} />
            {hues[role]}
          </button>
        ))}
      </div>
    )
  return (
    <div className="chips exchange" role="status">
      {waiting.kind === 'MA09' || waiting.kind === 'SO08' ? '할인할 카드 한 장' : '버릴 카드 한 장'}
    </div>
  )
}
