import { useEffect, useRef, useState, type CSSProperties } from 'react'
import pool from '../../data08/pool.json'
import research from '../../data08/research.json'
import { gifts091 } from '../../content/relics091'
import { activeRelics092 } from '../../content/relics092'
import { relics093 as relics092 } from '../../content/relics093'
import update from '../../data093/progression093.json'
import progression from '../../data092/progression092.json'
import unlocks from '../../data091/unlocks091.json'
import { capacity092, visible08, type Study08 } from '../../run/study08'
import { Decoration08, cardView } from '../Card041'
import { CardInfo } from '../CardInfo'
import { CardPicture, RelicPicture } from '../Art041'
import { Rich } from '../Effects'
import { cardUI, cardName, relicName, relicView, penAliases, colors041 } from '../catalog041'
import { Modal } from '../common'
import {
  Cassette08,
  Symbol08,
  courseName08,
  hue08,
  courses08,
  covers08,
  useExit08,
  type StudyProps08,
} from './StudyArt08'

const rules = 'run-0.9.3'
type Course = (typeof courses08)[number]
const courseIds = (key: Course) => {
  if (key in update.pool) return Object.values(update.pool[key as keyof typeof update.pool]).flat()
  if (key === 'SO' || key === 'SC') return Object.values(progression.pool[key]).flat()
  const s = pool.subjects[key]
  return [...s.base, ...s.common, ...s.advanced, ...s.rare, ...s.legendary]
}
const groups = {
  cards: courses08.flatMap(courseIds),
  basics: pool.baseCards,
  fusions: pool.fusions.map((f) => f.id),
  relics: activeRelics092,
}
type Page = keyof typeof groups
const names = { cards: '교과 카드', basics: '기본기', fusions: '융합', relics: '유물' }
function filterRelics(key: string) {
  if (key === 'all') return groups.relics
  if (key === 'event') return pool.eventRelics
  if (key === 'boss') return gifts091
  if (key === 'base') return activeRelics092.filter((id) => relics092[id].subject === '공통')
  const packs: Record<string, string[]> = unlocks.normal
  return [...(key === 'SO' ? progression.soRelic : packs[key + '.relic']), 'SP_' + key]
}
const isRelic = (id: string) => Object.hasOwn(relics092, id)
const title = (id: string) => (isRelic(id) ? relicName(id, rules) : cardName(id, rules))
function Prototype08({ id, show }: { id: string; show: () => void }) {
  const relic = isRelic(id)
  const [a, b] = id.split('_')
  const course = relic ? courses08.find((k) => courseName08(k) === relics092[id].subject) : a.slice(0, 2)
  const color = hue08(course ?? 'BA')
  const background = b && !relic ? 'linear-gradient(122deg,' + color + ' 50%,' + hue08(b) + ' 50%)' : color
  const grade = relic ? undefined : cardView({ id, ruleset: rules }).row.rarity
  const label = relic
    ? title(id) + ' · ' + relics092[id].subject + ' 유물'
    : cardView({ id, ruleset: rules }).label
  return (
    <button type="button" aria-label={label} onClick={show} data-grade={grade}>
      <span className="illustration08" style={{ background }}>
        {relic ? <RelicPicture id={id} lazy /> : <CardPicture id={id} ruleset={rules} lazy />}
        {grade && <Decoration08 grade={grade} />}
      </span>
      <b>{title(id)}</b>
    </button>
  )
}
const normalize = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s!?,.]/g, '')
function matches(id: string, term: string) {
  return [
    title(id),
    (relicView(id, rules) ?? cardUI[id])?.legacyName,
    ...(id === 'BA01' ? penAliases : []),
  ].some((s) => s && normalize(s).includes(term))
}
function Info({ study, id, close }: { study: Study08; id: string; close: () => void }) {
  if (!visible08(study).has(id)) return null
  return (
    <Modal title={title(id)} close={close}>
      {isRelic(id) ? (
        <div className="relicDetail08">
          <RelicPicture id={id} />
          <b>
            {relics092[id].subject} · {relics092[id].limit}
          </b>
          <Rich text={relicView(id, rules).effectText} />
        </div>
      ) : (
        <CardInfo id={id} ruleset={rules} lore />
      )}
    </Modal>
  )
}

function Covers({ study, close, send, busy, issue }: StudyProps08) {
  return (
    <Modal title="표지 보관함" close={close}>
      <div className="covers08">
        {issue && <span role="alert">{issue}</span>}
        <span>{study.rp} RP · 표지를 받아도 연구 포인트는 그대로예요.</span>
        {covers08.map((c) => {
          const active = study.cover === c.id,
            owned = !c.at || study.claimed.includes(c.id),
            locked = study.rp < c.at
          return (
            <div key={c.id} data-active={active}>
              <Cassette08 cover={c.id} width={64} />
              <span>
                <b>{c.name}</b>
                <small>{c.at ? c.at + ' RP' : '기본'}</small>
              </span>
              <button
                data-testid={'cover-' + c.id}
                disabled={busy || active || locked}
                onClick={() => void send({ kind: owned ? 'EQUIP' : 'CLAIM', id: c.id })}
              >
                {active ? '사용 중' : locked ? '잠김' : owned ? '적용' : '받기'}
              </button>
            </div>
          )
        })}
      </div>
    </Modal>
  )
}

function Progress({ study, reduced }: Pick<StudyProps08, 'study' | 'reduced'>) {
  const { rp, claimed } = study
  // A discovery normally happens in a run, before this screen is mounted.
  // A pending reward therefore also signals a threshold on entry.
  const previous = useRef(research.milestones.some((m) => m.at <= rp && !claimed.includes(m.id)) ? 0 : rp)
  const meter = useRef<HTMLDivElement>(null)
  const next = research.milestones.find((m) => m.at > rp)
  const max = next?.at ?? capacity092,
    fill = (100 * rp) / max + '%'
  useEffect(() => {
    const reached = research.milestones.some((m) => m.at > previous.current && m.at <= rp)
    previous.current = rp
    if (!reached || reduced || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = meter.current?.animate?.(
      [{ width: '100%', offset: 0 }, { width: '100%', offset: 0.5 }, { width: fill }],
      { duration: 550, easing: 'ease-out' },
    )
    return () => animation?.cancel()
  }, [rp, fill, reduced])
  return (
    <div className="researchMeter08">
      <div>
        <strong>연구 포인트</strong>
        <strong data-testid="research-rp">
          {rp} / {max} RP
        </strong>
      </div>
      <div
        className="track08"
        role="progressbar"
        aria-label="다음 연구 보상까지"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={rp}
      >
        <div style={{ width: fill }} ref={meter} />
      </div>
      <div>
        <span>{next ? '다음 표지 · ' + next.name : '모든 표지 달성'}</span>
        <b>{next ? max - rp + ' RP 남음' : '완료'}</b>
      </div>
    </div>
  )
}
export function Research08(props: StudyProps08) {
  const { study, close, busy, send, reduced } = props
  useExit08(close)
  const known = visible08(study)
  const opened = courses08.filter((k) => study.owned.includes(k))
  const [subject, setSubject] = useState<Course>(
    () => opened.find((k) => courseIds(k).some((id) => known.has(id))) ?? opened[0],
  )
  const [page, setPage] = useState<Page>('cards')
  const [query, setQuery] = useState('')
  const [relic, setRelic] = useState('all')
  const [modal, setModal] = useState('')
  const skin = covers08.find((c) => c.id === study.cover) ?? covers08[0]
  const available = research.milestones.filter((c) => c.at <= study.rp && !study.claimed.includes(c.id))
  const course = opened.includes(subject) ? subject : opened[0]
  const filters = [
    ['all', '전체'],
    ['base', '공용'],
    ['event', '사건'],
    ['boss', '시험'],
    ...opened.map((k) => [k, courseName08(k)]),
  ]
  const category = filters.find(([key]) => key === relic) ?? filters[0]
  const cat =
    page === 'cards'
      ? courseName08(course)
      : page === 'relics'
        ? category[0] === 'boss'
          ? '시험 선물'
          : category[1] + ' 유물'
        : names[page]
  const ids =
    page === 'cards' ? courseIds(course) : page === 'relics' ? filterRelics(category[0]) : groups[page]
  const exposed = ids.filter((id) => known.has(id))
  const term = normalize(query)
  const results = term ? exposed.filter((id) => matches(id, term)) : exposed
  return (
    <section
      className="research08"
      aria-label="연구 도감"
      data-reduced={!!reduced}
      style={
        {
          ...colors041,
          '--cover': skin.main,
          '--cover-edge': skin.accent,
          '--cover-ink': skin.ink,
        } as CSSProperties
      }
    >
      <div className="book08">
        <div className="bookHead08">
          <div className="bookTitle08">
            <button aria-label="연구 도감 닫기" data-testid="research-close" onClick={close}>
              <Symbol08 name="back" />
            </button>
            <Cassette08 cover={skin.id} width={92} />
            <div>
              <h1>연구 도감</h1>
              <b aria-live="polite">{skin.name}</b>
            </div>
          </div>
          <Progress study={study} reduced={reduced} />
          <div className="bookActions08">
            {available.length > 0 && (
              <button
                data-testid="research-claim"
                disabled={busy}
                onClick={() => void send({ kind: 'CLAIM', id: available[0].id })}
              >
                보상 받기 <b>{available.length}</b>
              </button>
            )}
            <button data-testid="research-covers" onClick={() => setModal('covers')}>
              표지 보관함
            </button>
          </div>
        </div>
        <div className="bookBody08">
          <div className="bookTabs08" role="group" aria-label="도감 분류">
            {(Object.keys(groups) as Page[]).map((key) => (
              <button
                key={key}
                aria-pressed={page === key}
                data-testid={'research-' + key}
                onClick={() => {
                  setPage(key)
                  setQuery('')
                }}
              >
                {names[key]}{' '}
                <small>
                  {groups[key].filter((id) => known.has(id)).length}/{groups[key].length}
                </small>
              </button>
            ))}
          </div>
          <div className="bookDesk08">
            {page === 'cards' && (
              <aside className="bookSide08">
                <div>
                  <b>과목별 수집</b>{' '}
                  <span>
                    {opened.length} / {courses08.length}
                  </span>
                </div>
                <div className="courseList08">
                  {opened.map((k) => {
                    const count = courseIds(k).filter((id) => known.has(id)).length
                    return (
                      <button
                        key={k}
                        data-testid={'research-' + k}
                        aria-pressed={course === k}
                        onClick={() => {
                          setSubject(k)
                          setQuery('')
                        }}
                      >
                        <span style={{ background: hue08(k) }}>
                          <Symbol08 name={k} size={23} />
                        </span>
                        <div>
                          <b>{courseName08(k)}</b>
                          <small>{count === 20 ? '수집 완료' : count + '/20'}</small>
                        </div>
                        <div className="collection08" aria-hidden="true">
                          <div style={{ width: count * 5 + '%', background: hue08(k) }} />
                        </div>
                      </button>
                    )
                  })}
                  {Array.from({ length: courses08.length - opened.length }, (_, i) => (
                    <div key={i} role="img" aria-label="미개방 과목">
                      ?
                    </div>
                  ))}
                </div>
              </aside>
            )}
            <div className="bookShelf08">
              <div className="shelfTitle08">
                <div>
                  <strong>
                    {cat} · {exposed.length} / {ids.length}
                  </strong>
                  <div className="collection08" aria-hidden="true">
                    <div style={{ width: (100 * exposed.length) / ids.length + '%' }} />
                  </div>
                  {exposed.length === ids.length && <b>수집 완료</b>}
                </div>
                <label>
                  <Symbol08 name="search" size={20} />
                  <input
                    type="search"
                    data-testid="research-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="발견한 이름 검색"
                    aria-label="선택한 분류에서 발견한 이름 검색"
                  />
                </label>
              </div>
              {page === 'relics' && (
                <div className="filters08">
                  {filters.map(([key, label]) => (
                    <button
                      key={key}
                      aria-pressed={category[0] === key}
                      onClick={() => {
                        setRelic(key)
                        setQuery('')
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <div className="entries08" data-testid="research-list">
                {results.map((id) => (
                  <Prototype08 key={id} id={id} show={() => setModal(id)} />
                ))}
                {!term &&
                  Array.from({ length: ids.length - exposed.length }, (_, i) => (
                    <div className="back08" role="img" aria-label="미발견" key={i}>
                      ?
                    </div>
                  ))}
              </div>
              {term && !results.length && <p>이 분류에서 발견한 이름 중에 검색 결과가 없어요.</p>}
              <p>처음 발견한 카드와 유물은 1 RP를 얻어요. 교체된 유물은 이전 기록과 점수를 공유해요.</p>
            </div>
          </div>
        </div>
      </div>
      {modal === 'covers' ? (
        <Covers {...props} close={() => setModal('')} />
      ) : (
        modal && <Info id={modal} study={study} close={() => setModal('')} />
      )}
    </section>
  )
}
