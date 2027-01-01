import { type ReactNode } from 'react'
import type { CombatState, Enemy, Subject07 } from '../core'
import { Glyph } from './Glyph'
import { help } from './Help'
import { term } from './v072/term'
import { cardName } from './catalog041'
import './mintCassette/dawn.css'

type ChipProps = {
  id: string
  icon: string
  title: string
  children?: ReactNode
  text?: string
  broken?: boolean
}
function Marker({ id, icon, title, text, children, broken }: ChipProps) {
  const description = text ?? term(id === 'promise' ? '약속' : title.split(' ')[0])
  return (
    <button
      type="button"
      className="status marker07"
      data-resource={id}
      data-broken={broken || undefined}
      aria-label={[title, description].filter(Boolean).join(', ')}
      {...help(id, { title, text: description })}
    >
      <span data-surface="light">
        <Glyph icon={icon} />
        {children}
      </span>
    </button>
  )
}

export function Student07({ s }: { s: CombatState }) {
  const d = s.dawn
  if (!d) return null
  const oath = d.promise
  const pledged = oath
    ? cardName(oath.id, s.ruleset) + ' · ' + (oath.broken ? '약속 깨짐' : oath.kept ? '약속 지킴' : '약속 중')
    : ''
  return (
    <>
      {(d.lunch > 0 || d.store) && (
        <Marker
          id="lunch"
          icon="bento07"
          text={s.lesson09 ? '최대 3칸. 보관한 정신력은 다음 턴에 돌려받는다.' : undefined}
          title={'도시락 ' + d.lunch + '칸' + (d.store ? ' · 보관 예약' : '')}
        >
          {d.lunch}
          {d.store && <sup>+</sup>}
        </Marker>
      )}
      {d.trust > 0 && (
        <Marker id="trust" icon="trust07" title={'신뢰 ' + d.trust}>
          {d.trust}
        </Marker>
      )}
      {oath && (
        <Marker
          id="promise"
          icon="pledge07"
          title={pledged}
          broken={oath.broken}
          text={s.lesson09 ? '한 번에 하나만 약속한다. 턴을 마칠 때 판정한다.' : undefined}
        />
      )}
    </>
  )
}

export function Trade07({ s }: { s: CombatState }) {
  const d = s.dawn
  if (!d || !d.trade) return null
  return (
    <button
      type="button"
      className="trade07"
      data-resource="trade"
      aria-label={
        '교역권 ' +
        d.trade +
        '장' +
        (s.lesson09?.society092 ? ' · 기본기 할인' + (d.trade === 3 ? ' 또는 장날' : '') : '')
      }
      {...help('trade', {
        title: '교역권 ' + d.trade + '장',
        text: s.lesson09?.society092
          ? '한 장으로 이번 턴 기본기 1 할인. 세 장을 내면 장날에 서로 다른 기본기를 한 장씩 무료로 씁니다.'
          : s.lesson09
            ? '최대 3장. 쓰지 않은 교역권은 다음 턴에도 남는다.'
            : term('교역권'),
      })}
    >
      <Glyph icon="trade07" />
      <b>{d.trade}</b>
    </button>
  )
}

const questionIcons: Record<Subject07, string> = {
  HI: 'hi07',
  HO: 'ho07',
  SO: 'so07',
  ET: 'et07',
  KO: 'note',
  MA: 'ma06',
  MU: 'Subject.MU',
  EN: 'book06',
  PE: 'momentum',
  TE: 'device',
  SC: 'beaker',
  AR: 'ar06',
}
export function Question07({ s, e }: { s: CombatState; e: Enemy }) {
  const subject = s.dawn?.question
  if (!subject || !['lateSheets', 'gradeHead', 'lastBell'].includes(e.id)) return null
  return (
    <span className="exam-sheet" data-question07={subject}>
      <Glyph icon={questionIcons[subject]} />
    </span>
  )
}

export function Record07({ s, e }: { s: CombatState; e: Enemy }) {
  const d = s.dawn
  if (!d) return null
  const current = s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4'
  const [a, b] = e.timeline ?? [0, 0]
  const camera = e.id === 'gradCamera' && !d.soloSince && (s.turn - 1) % 3 === 0
  return (
    <>
      {current && !!e.poison && (
        <Marker
          id="decline"
          icon="hi07"
          title={'쇠퇴 ' + e.poison + (e.decline093?.extra ? ' · 호외' : '')}
          text="내 턴이 끝나면 적이 쇠퇴만큼 피해를 받고, 쇠퇴가 1 줄어듭니다."
        >
          쇠퇴 {e.poison}
          {e.decline093?.extra && <Glyph icon="note" />}
        </Marker>
      )}
      {!current && !!e.poison && (
        <Marker id="poison" icon="venom07" title={'독 ' + e.poison}>
          {e.poison}
        </Marker>
      )}
      {!current && !!(a || b) && (
        <Marker id="timeline" icon="date07" title={'연표 ' + a + ' · ' + b}>
          {a}·{b}
        </Marker>
      )}
      {!!d.counters[e.instanceId] && (
        <Marker id="oath-counter" icon="counter" title={'반격 ' + d.counters[e.instanceId].amount}>
          {d.counters[e.instanceId].amount}
        </Marker>
      )}
      {camera && (
        <Marker
          id="flash"
          icon="photo07"
          title={d.flashBroken ? '충전 끊김' : '충전 중 · 체력 손실 ' + d.loss}
          broken={d.flashBroken}
        >
          {!d.flashBroken && d.loss}
        </Marker>
      )}
      {e.id === 'lastBell' && (
        <Marker
          id="resonance"
          icon="pulse07"
          title={'공명 ' + d.slots + '칸 · 이번 턴 체력 손실 ' + d.loss + (d.cancel ? ' · 반동 취소' : '')}
          broken={d.cancel}
        >
          <span className="bell-loss">
            {d.loss}
            <small>/35</small>
          </span>
        </Marker>
      )}
    </>
  )
}

export function DawnField({ s }: { s: CombatState }) {
  const d = s.dawn
  if (!d || s.enemies.some((e) => !e.hp)) return null
  if (s.config.encounter === 'DAWN_HALL' && d.open)
    return (
      <svg className="soundwire stage-ribbons" viewBox="0 0 180 52" aria-hidden="true">
        {[0, 1].map((i) => (
          <g key={i} transform={'translate(0 ' + i * 15 + ')'}>
            <path d="M2 6Q92 25 178 6" fill="none" stroke="#212e48" strokeWidth="11" />
            <path d="M2 6Q92 25 178 6" fill="none" stroke="#f19481" strokeWidth="6" />
          </g>
        ))}
      </svg>
    )
  if (s.config.encounter !== 'ADMIN_99' || !(d.radio || d.order)) return null
  if (d.radio && (d.loss >= 12 || s.enemies[1]?.stunned)) return null
  return (
    <svg
      className="soundwire instruction-wire"
      role="img"
      aria-label={d.order ? '방송 연결' : '방송 준비'}
      data-order07={d.order ? 'connected' : 'ready'}
      viewBox="0 0 180 44"
    >
      <path d="M1 13Q90 47 179 13" fill="none" stroke="#212e48" strokeWidth="8" />
      <path
        d="M1 13Q90 47 179 13"
        fill="none"
        stroke="#fff2a5"
        strokeWidth="4"
        strokeDasharray={d.order ? undefined : '12 5'}
      />
      <path d="M48 12L29 18L44 32Z" fill="#fff2a5" stroke="#212e48" strokeWidth="3" />
    </svg>
  )
}
