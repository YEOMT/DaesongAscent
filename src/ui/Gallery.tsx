import { useEffect, useRef, useState } from 'react'
import { cards, relics04, runRuleset04, type Subject } from '../core'
import { builds04, cardsData04, subjects as courses, unlocks04, type Profile, type Run04 } from '../run'
import { subjects, Modal, Icon } from './common'
import { RoomArt } from './SchoolArt'
import { MintIcon } from './mintCassette/MintIcon'
import { Glyph } from './Glyph'
import { Card041 } from './Card041'
import {
  penAliases,
  buildUI,
  cardUI,
  relicUI,
  cardName,
  relicName,
  colors041,
  targetName,
} from './catalog041'
import { RelicPicture } from './Art041'
import { CardCopy } from './CardCopy'
import { CardInfo } from './CardInfo'
import { Rich } from './Effects'
import './gallery.css'
import './outside041.css'

export function itemName(id: string) {
  return relics04[id] ? relicName(id, runRuleset04) : cardName(id, runRuleset04)
}
const searchKey = (name: string) =>
  name
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s!?,.]/g, '')
// Basics are searchable, but are not unlocks or a research subject.
const basics = ['BA01', 'BA02', 'BA03'].map((id) => ({ id, subject: '기본', level: 0 }))
const catalog = [...cardsData04, ...Object.values(relics04), ...basics]
const searchIndex = new Map(
  catalog.map(({ id }) => [
    id,
    [itemName(id), (relicUI[id] ?? cardUI[id]).legacyName, ...(id === 'BA01' ? penAliases : [])].map(
      searchKey,
    ),
  ]),
)
function nextUnlock(subject: Subject, points: number) {
  const next = Object.entries(unlocks04[subject]).find(([level]) => Number(level) > points)
  return next
    ? next[1].map(itemName).join(' · ') + '까지 ' + (Number(next[0]) - points) + '점'
    : '모든 연구 완료'
}
export function Research({ subject, xp, gain }: { subject: Subject; xp: number; gain?: number }) {
  return (
    <div className="research" data-course={subject}>
      <div>
        <b>
          {subjects[subject]} 연구점 {xp} / 18
        </b>
        {gain !== undefined && <strong>이번 판 +{gain}</strong>}
      </div>
      <progress max={18} value={xp} aria-label={subjects[subject] + ' 연구점'} />
      <small>{nextUnlock(subject, xp)}</small>
    </div>
  )
}

// A browser's lazy loading threshold may exceed an entire subject list.
// Observe the scrollable dialog itself and prepare only one neighbouring row.
function useShelf(rows: { id: string }[]) {
  const shelf = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(new Set<string>())
  const order = rows.map((row) => row.id).join(',')
  useEffect(() => {
    const list = shelf.current
    if (!list || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (changes) => {
        setReady((old) => {
          const next = new Set(old)
          for (const change of changes) {
            const id = (change.target as HTMLElement).dataset.entry!
            if (change.isIntersecting) next.add(id)
            else next.delete(id)
          }
          return next
        })
      },
      { root: list.closest('dialog'), rootMargin: '112px 0px' },
    )
    list.querySelectorAll('[data-entry]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [order])
  return { shelf, ready: (id: string) => typeof IntersectionObserver === 'undefined' || ready.has(id) }
}
function Illustration({ id, ready = true }: { id: string; ready?: boolean }) {
  return (
    <span className={relics04[id] ? 'legend041' : 'mini041'}>
      {ready && (relics04[id] ? <RelicPicture id={id} lazy /> : <Card041 id={id} size="mini" upgrade={0} />)}
    </span>
  )
}
export function TermReport({ s, profile, opened }: { s: Run04; profile: Profile; opened: string[] }) {
  if (s.mode !== 'regular') return <p>연습 · 연구점 0점</p>
  return (
    <section className="term-report" data-testid="research-result">
      {s.enrolled.map((subject) => (
        <Research
          key={subject}
          subject={subject}
          xp={profile.xp[subject]}
          gain={s.milestones.filter((m) => m.subject === subject).reduce((sum, m) => sum + m.points, 0)}
        />
      ))}
      {opened.length > 0 && (
        <div className="unlocks">
          <strong>다음 등반부터</strong>
          {opened.map((id) => (
            <span key={id}>
              <Illustration id={id} />
              {itemName(id)}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

export function Recommendations({ s }: { s: Run04 }) {
  const owned = new Set(s.deck.map((c) => c.id))
  const builds = builds04.filter((b) => s.enrolled.some((subject) => b.id.startsWith(subject)))
  const score = (b: (typeof builds)[number]) =>
    Number(owned.has(b.starter)) * 2 + Number(owned.has(b.partner)) + Number(owned.has(b.third))
  if (!builds.length) return null
  return (
    <details className="build-book">
      <summary>추천 조합 · {builds.length}가지</summary>
      {builds
        .sort((a, b) => score(b) - score(a))
        .map(({ id }) => buildUI[id])
        .map((b) => (
          <details key={b.id}>
            <summary>
              {b.subject} · {b.name}
              <small>{b.question}</small>
            </summary>
            <div className="build-pair">
              {[b.starter, b.partner, b.third, b.relic].map((id) => (
                <span key={id}>
                  <Illustration id={id} />
                  {itemName(id)}
                  {(owned.has(id) || s.relics.includes(id)) && <b>보유</b>}
                </span>
              ))}
            </div>
            <p>{b.play}</p>
            <p>{b.hold}</p>
          </details>
        ))}
    </details>
  )
}

export function Gallery({
  profile,
  markSeen,
  close,
}: {
  profile: Profile
  markSeen: (id: string) => void
  close: () => void
}) {
  const [subject, select] = useState<Subject>('EN')
  const [legends, showLegends] = useState(false)
  const [inspect, pick] = useState('')
  const [unread, onlyNew] = useState(false)
  const [query, search] = useState('')
  const term = searchKey(query)
  const entries = term
    ? catalog.filter((c) => searchIndex.get(c.id)!.some((name) => name.includes(term)))
    : legends
      ? Object.values(relics04)
      : cardsData04.filter((c) => c.id.startsWith(subject))
  const points = (title: string) => profile.xp[courses.find((s) => subjects[s] === title) ?? subject]
  const newItem = ({ level, id, subject }: { level: number; id: string; subject: string }) =>
    level > 0 && points(subject) >= level && !profile.gallerySeen.includes(id)
  const waiting = entries.filter(newItem)
  const visible = unread ? waiting : entries
  const { shelf, ready } = useShelf(visible)
  const relic = relics04[inspect]
  const listed = catalog.find(({ id }) => id === inspect)
  const extra = listed ? listed.level - points(listed.subject) : 0
  const partners = Object.values(buildUI).filter((b) => [b.starter, b.partner].includes(inspect))
  const alias = (relicUI[inspect] ?? cardUI[inspect])?.legacyName
  const count = entries.filter((row) => points(row.subject) >= row.level).length
  return (
    <Modal title="카드 · 유물 도감" close={close}>
      <section className="gallery" data-testid="collection" style={colors041}>
        <div className="lookup041" role="search">
          <MintIcon name="UI.search" />
          <input
            data-testid="gallery-search"
            type="search"
            placeholder="카드나 유물 이름 · 이전 이름도 검색돼요"
            aria-label="카드와 유물 이름 또는 이전 이름 검색"
            value={query}
            onChange={(e) => {
              search(e.currentTarget.value)
              onlyNew(false)
            }}
          />
          {query && <button onClick={() => search('')}>지우기</button>}
        </div>
        <nav aria-label="도감 종류">
          <button
            data-mint-button="secondary"
            aria-pressed={!legends && !term}
            onClick={() => {
              search('')
              showLegends(false)
              onlyNew(false)
            }}
          >
            과목 카드
          </button>
          <button
            data-testid="legends"
            data-mint-button="secondary"
            aria-pressed={legends && !term}
            onClick={() => {
              search('')
              showLegends(true)
              onlyNew(false)
            }}
          >
            학교 전설
          </button>
        </nav>
        {!legends && !term && (
          <>
            <nav aria-label="도감 과목">
              {courses.map((k) => (
                <button
                  key={k}
                  data-testid={'gallery-' + k}
                  data-course={k}
                  data-mint-button="secondary"
                  aria-pressed={k === subject}
                  onClick={() => {
                    select(k)
                    onlyNew(false)
                  }}
                >
                  {subjects[k]}
                  {cardsData04.some((c) => c.id.startsWith(k) && newItem(c)) && <i aria-label="새 카드" />}
                </button>
              ))}
            </nav>
            <div className="gallery-study">
              <RoomArt id="research" />
              <div>
                <Research subject={subject} xp={profile.xp[subject]} />
                <small>첫 수업 승리 +1점 · 시험 승리 +2점</small>
                <details className="partners">
                  <summary>첫 짝꿍 보기</summary>
                  {Object.values(buildUI)
                    .filter((b) => b.id.startsWith(subject))
                    .map((b) => (
                      <div key={b.id}>
                        <b>{b.name}</b> {itemName(b.starter)} + {itemName(b.partner)}
                      </div>
                    ))}
                </details>
              </div>
            </div>
          </>
        )}
        {legends && !term && <p>한 판 동안 소장 · 전투마다 한 번</p>}
        <div className="shelf-label">
          <b role="status">
            {term ? '검색 결과 ' + entries.length + '개' : count + ' / ' + entries.length + ' 열림'}
          </b>
          <button aria-pressed={unread} onClick={() => onlyNew(!unread)}>
            새로 열린 것 {waiting.length}
          </button>
        </div>
        <div ref={shelf} className="shelf shelf041">
          {!visible.length && (
            <p>{unread ? '읽지 않은 항목이 없어요.' : '이름과 일치하는 카드나 유물이 없어요.'}</p>
          )}
          {visible.map((row) => {
            const left = row.level - points(row.subject)
            const fresh = newItem(row)
            const artifact = relics04[row.id]
            return (
              <button
                key={row.id}
                data-entry={row.id}
                data-testid={'entry-' + row.id}
                data-locked={left > 0}
                onClick={() => {
                  pick(row.id)
                  if (fresh) markSeen(row.id)
                }}
              >
                <Illustration id={row.id} ready={ready(row.id)} />
                <span>
                  <small>
                    {left > 0 ? (
                      <>
                        <Glyph icon="lock" />
                        {row.subject} {left}점 더
                      </>
                    ) : fresh ? (
                      <strong>새로 열림</strong>
                    ) : (
                      '열림'
                    )}
                    {!artifact ? ' · ' + cardUI[row.id].role + ' · 정신력 ' + cards[row.id].cost : ''}
                  </small>
                  <b>{itemName(row.id)}</b>
                  {!artifact && (
                    <span className="sr">
                      {cardUI[row.id].rarity} · {targetName(cardUI[row.id].target)}
                    </span>
                  )}
                  {term && <small>{artifact ? '학교 전설' : row.subject + ' 카드'}</small>}
                  <span>
                    {artifact ? (
                      <Rich text={relicUI[row.id].effectText} />
                    ) : (
                      <CardCopy id={row.id} ruleset={runRuleset04} />
                    )}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </section>
      {inspect && (
        <Modal title={itemName(inspect)} close={() => pick('')}>
          <div style={colors041}>
            {listed && extra > 0 && (
              <p className="locked-note">
                <Glyph icon="lock" /> {listed.subject} 연구점 {listed.level}점에 해금 · {extra}점 더
              </p>
            )}
            {inspect === 'BA01' && <p className="alias041">학생 외형에 따라 {penAliases.join(' · ')}</p>}
            {inspect !== 'BA01' && alias && alias !== itemName(inspect) && (
              <p className="alias041">이전 이름 · {alias}</p>
            )}
            {relic ? (
              <div className="legend">
                <Illustration id={inspect} />
                <strong>전투마다 한 번</strong>
                <p>
                  <Rich text={relicUI[inspect].effectText} />
                </p>
                <blockquote>{relicUI[inspect].lore}</blockquote>
                <small>
                  {relic.subject} · {relic.level ? relic.level + '점에 해금' : '기본 개방'}
                </small>
              </div>
            ) : (
              <CardInfo id={inspect} ruleset={runRuleset04} />
            )}
            {partners.map((b) => (
              <p key={b.id}>
                <b>{b.name} · 첫 짝꿍</b> {itemName(b.starter)} + {itemName(b.partner)}
              </p>
            ))}
            <button data-mint-button="secondary" onClick={() => pick('')}>
              <Icon name="left" />
              도감으로
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  )
}
