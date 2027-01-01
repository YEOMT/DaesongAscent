import palette from '../../data08/palette.json'
import { is08 } from '../../run'
import { teacherListing } from '../v09/revision'
import { useState } from 'react'
import {
  subjects06,
  subjects07,
  is07,
  replaceable06,
  type Subject07,
  type FestivalRun,
  type DualChoice,
  type DualPicks,
} from '../../run'
import { Portrait } from '../../presentation/Actor'
import { MintIcon } from '../mintCassette/MintIcon'
import { cardName, cardUI } from '../catalog041'
import { subjects, Modal } from '../common'
import { Choice05, Links05, swapLabel, type Actions05 } from './Choices'

export const staff = {
  EN: 'teacher',
  SC: 'science',
  TE: 'technology',
  PE: 'pe',
  KO: 'korean',
  MU: 'music',
  MA: 'math',
  AR: 'art',
  HI: 'history',
  HO: 'homeEc',
  ET: 'ethics',
  SO: 'social',
} as const
type Props = Actions05 & { s: FestivalRun }
export function DualSelect({ s, send, revealTab, expose }: Props & { revealTab?: () => void }) {
  const dual: DualChoice = s.dual!
  const [tab, focus] = useState<Subject07>()
  const [editing, edit] = useState(false)
  const [manage, open] = useState(false)
  const [link, setLink] = useState<string | false>()
  const pair = dual.subjects
  const active = tab && pair.includes(tab) ? tab : pair[0]
  const basics = s.deck.filter((c) => replaceable06(s, c.uid))
  const selected = (k: Subject07) => dual.offers[k]!.find((c) => c.uid === dual.picks[k]?.uid)
  const choosing = pair.length < 2 || editing
  if (choosing)
    return (
      <>
        <h1>
          두 과목 수강 신청 <small>{pair.length} / 2</small>
        </h1>
        <div className="courses05 dual-teachers" data-dawn={is07(s)}>
          {(is08(s) ? s.candidates : is07(s) ? subjects07 : subjects06)
            .filter((k) => !s.enrolled.some((old) => old === k))
            .map((k) => (
              <button
                key={k}
                aria-pressed={pair.includes(k)}
                data-course={k}
                data-testid={'course-' + k}
                aria-disabled={pair.length === 2 && !pair.includes(k)}
                onClick={() => {
                  if (pair.length === 2 && !pair.includes(k)) return
                  if (pair.length === 1 && !pair.includes(k)) {
                    edit(false)
                    focus(undefined)
                  }
                  send({ kind: 'TOGGLE_SUBJECT', subject: k })
                }}
              >
                <Portrait actor={staff[k]} />
                <span>
                  <MintIcon name={k === 'MA' ? 'ma06' : k === 'AR' ? 'ar06' : `Subject.${k}`} />
                  {subjects[k]}
                </span>
              </button>
            ))}
        </div>
        {pair.length === 2 && <button onClick={() => edit(false)}>시작 카드</button>}
      </>
    )
  const picks: DualPicks = {}
  for (const k of pair) if (dual.picks[k]) picks[k] = dual.picks[k]
  const ready =
    pair.every((k) => selected(k)) &&
    (!picks[pair[0]]?.replace || picks[pair[0]]?.replace !== picks[pair[1]]?.replace)
  const currentLink = link ?? s.selectedLink
  return (
    <div className="dual06" data-study={is08(s) || undefined}>
      <div className="dual-head">
        <button
          aria-label="과목 다시 선택"
          onClick={() => {
            edit(true)
            setLink(undefined)
          }}
        >
          과목 변경
        </button>
        <h1>시작 카드</h1>
        <button data-testid="dual-link" onClick={() => open(true)}>
          연계{currentLink ? ' · ' + cardUI[currentLink].subject : ''}
        </button>
      </div>
      <div className="dual-tabs">
        {pair.map((k) => (
          <button
            key={k}
            data-testid={'tab-' + k}
            aria-pressed={active === k}
            data-course={k}
            onClick={() => {
              if (k !== active) revealTab?.()
              if (is08(s)) expose?.({ kind: 'DUAL', id: k })
              focus(k)
            }}
          >
            <Portrait actor={staff[k]} />
            <span>
              {subjects[k]}
              <small>
                {selected(k) ? cardName(selected(k)!.id, s.ruleset, selected(k)!.upgrade) : '선택 전'}
              </small>
            </span>
          </button>
        ))}
      </div>
      {pair.map((k) => {
        const picked = dual.picks[k]
        const other = dual.picks[pair.find((subject) => subject !== k)!]?.replace
        const select = (uid: string, replace?: string) =>
          send({ kind: 'PICK_DUAL', subject: k, uid, ...(replace ? { replace } : {}) })
        return (
          <section
            className="dual-row"
            key={k}
            data-active={k === active}
            aria-label={subjects[k] + ' 시작 카드'}
          >
            {is08(s) && (
              <div className="greeting08">
                <b style={{ backgroundColor: palette[k] }}>{teacherListing(s.ruleset)[k][2]}</b> ·{' '}
                {teacherListing(s.ruleset)[k][3]}
              </div>
            )}
            <div className="dual-summary" data-course={k}>
              <Portrait actor={staff[k]} />
              <b>{subjects[k]}</b>
              {basics.some((c) => c.uid !== other || c.uid === picked?.replace) && (
                <select
                  aria-label={subjects[k] + ' 카드 추가 또는 교체'}
                  data-testid={'replace-' + k}
                  disabled={!picked}
                  value={picked?.replace ?? ''}
                  onChange={(e) => select(picked!.uid, e.target.value)}
                >
                  <option value="">덱에 추가</option>
                  {basics
                    .filter((c) => c.uid !== other || c.uid === picked?.replace)
                    .map((c) => (
                      <option key={c.uid} value={c.uid} disabled={c.uid === other}>
                        {swapLabel(s, c)}
                      </option>
                    ))}
                </select>
              )}
            </div>
            <div className="picks05">
              {dual.offers[k]!.map((c) => (
                <Choice05
                  key={c.uid}
                  s={s}
                  card={c}
                  testId={'starter-' + c.id}
                  selected={picked?.uid === c.uid}
                  label={picked?.uid === c.uid ? '선택됨' : '선택'}
                  select={() => select(c.uid, picked?.replace === other ? undefined : picked?.replace)}
                />
              ))}
            </div>
          </section>
        )
      })}
      <button
        className="primary"
        data-testid="commit-dual"
        disabled={!ready}
        onClick={() => send({ kind: 'COMMIT_DUAL', picks, ...(link === undefined ? {} : { link }) })}
      >
        수강 확정 · 덱 {s.deck.length + 2 - pair.filter((k) => picks[k]?.replace).length}장
      </button>
      {manage && (
        <Modal title="덱 관리" close={() => open(false)}>
          <Links05
            s={s}
            pending
            value={currentLink}
            change={(v) => {
              setLink(v)
              open(false)
            }}
          />
        </Modal>
      )}
    </div>
  )
}
export function DualReward({ s, send }: Props) {
  const offer = s.reward61!
  const count = offer.chosen.length
  return (
    <>
      <h1>
        카드 보상 <small>+{s.cashGain}원</small>
      </h1>
      <div className="picks05 dual-reward">
        {offer.cards.map((c) => {
          const yes = offer.chosen.includes(c.uid)
          return (
            <Choice05
              s={s}
              card={c}
              key={c.uid}
              selected={yes}
              testId={'reward-' + c.id}
              label={yes ? '선택됨' : '선택'}
              select={() => send({ kind: 'TOGGLE_61', uid: c.uid })}
            />
          )
        })}
      </div>
      {s.mode === 'regular' && (
        <p>
          {s.milestones
            .filter((m) => m.period === 61)
            .map((m) => subjects[m.subject] + ' 연구점 +' + m.points)
            .join(' · ')}
        </p>
      )}
      <button
        className="primary"
        data-testid="accept-61"
        onClick={() => send({ kind: 'REWARD_61', offerId: offer.id, chosenUids: offer.chosen })}
      >
        {count ? count + '장 받기' : '건너뛰기'}
      </button>
    </>
  )
}
