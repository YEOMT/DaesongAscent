import { useEffect, useRef, useState } from 'react'
import { runRuleset07, type Subject07 as Subject } from '../core'
import {
  builds04,
  subjects07 as courses,
  unlocks07,
  type FestivalRun,
  type Profile,
  type Run04,
  type Run05,
} from '../run'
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
  return relicUI[id] ? relicName(id, runRuleset07) : cardName(id, runRuleset07)
}
const searchKey = (name: string) =>
  name
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s!?,.]/g, '')
// Basics are searchable, but are not unlocks or a research subject.
const basics = ['BA01', 'BA02', 'BA03'].map((id) => ({ id, subject: '기본', level: 0 }))
const cardsData = Object.values(cardUI)
  .filter((c) => c.unlockPoints !== null && !c.id.startsWith('BA'))
  .map((c) => ({ ...c, level: c.unlockPoints ?? 0 }))
const relics = Object.values(relicUI).map((c) => ({ ...c, level: c.unlockPoints }))
const souvenir = (id: string) => relicUI[id]?.subject === '사건'
const special = (id: string) => id.startsWith('SP_')
const fusions = Object.values(cardUI)
  .filter((c) => c.rarity === '융합')
  .map((c) => ({ ...c, level: 0 }))
const catalog = [...cardsData, ...relics, ...basics, ...fusions]
function matchedAlias(id: string, term: string) {
  if (!term || searchKey(itemName(id)).includes(term)) return
  const previous = (relicUI[id] ?? cardUI[id])?.legacyName
  return [previous, ...(id === 'BA01' ? penAliases : [])].find(
    (name) => name && searchKey(name).includes(term),
  )
}
function nextUnlock(subject: Subject, points: number) {
  const next = Object.entries(unlocks07[subject]).find(([level]) => Number(level) > points)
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
    <span className={relicUI[id] ? 'legend041' : 'mini041'}>
      {ready && (relicUI[id] ? <RelicPicture id={id} lazy /> : <Card041 id={id} size="mini" upgrade={0} />)}
    </span>
  )
}
export function TermReport({
  s,
  profile,
  opened,
}: {
  s: Run04 | Run05 | FestivalRun
  profile: Profile
  opened: string[]
}) {
  if (s.mode !== 'regular') return <p>연습 · 연구점 0점</p>
  return (
    <section className="term-report" data-testid="research-result">
      {s.enrolled.map((subject) => (
        <Research
          key={subject}
          subject={subject}
          xp={profile.xp[subject] ?? 0}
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
  const [tab, setTab] = useState<'regular' | 'fusion' | 'relic' | 'intern' | 'story'>('regular')
  const legends = tab === 'relic'
  const trophies = profile.graduated ?? []
  const [inspect, pick] = useState('')
  const [unread, onlyNew] = useState(false)
  const [query, search] = useState('')
  const term = searchKey(query)
  const unseen = (id: string) => souvenir(id) && !profile.gallerySeen.includes(id)
  const entries = term
    ? catalog
        .filter(
          (c) => !unseen(c.id) && (searchKey(itemName(c.id)).includes(term) || matchedAlias(c.id, term)),
        )
        .sort((a, b) => Number(!!matchedAlias(a.id, term)) - Number(!!matchedAlias(b.id, term)))
    : tab === 'fusion'
      ? fusions
      : tab === 'intern'
        ? relics.filter((r) => special(r.id))
        : tab === 'story'
          ? relics.filter((r) => souvenir(r.id))
          : legends
            ? relics.filter((r) => !special(r.id) && !souvenir(r.id))
            : cardsData.filter((c) => c.id.startsWith(subject))
  const points = (title: string) => profile.xp[courses.find((s) => subjects[s] === title) ?? subject] ?? 0
  const newItem = ({ level, id, subject }: { level: number; id: string; subject: string }) =>
    level > 0 && points(subject) >= level && !profile.gallerySeen.includes(id)
  const waiting = entries.filter(newItem)
  const visible = unread ? waiting : entries
  const { shelf, ready } = useShelf(visible)
  const relic = relics.find((r) => r.id === inspect)
  const listed = catalog.find(({ id }) => id === inspect)
  const extra = listed ? listed.level - points(listed.subject) : 0
  const alias = inspect ? matchedAlias(inspect, term) : undefined
  const count = entries.filter((row) => !unseen(row.id) && points(row.subject) >= row.level).length
  return (
    <Modal title="카드 · 유물 도감" close={close}>
      <section className="gallery" data-testid="collection" style={colors041}>
        <div className="lookup041" role="search">
          <MintIcon name="UI.search" />
          <input
            data-testid="gallery-search"
            type="search"
            placeholder="카드·유물 검색"
            aria-label="카드·유물 검색"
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
            aria-pressed={tab === 'regular' && !term}
            onClick={() => {
              search('')
              setTab('regular')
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
              setTab('relic')
              onlyNew(false)
            }}
          >
            유물
          </button>
          <button
            data-mint-button="secondary"
            data-testid="fusion-gallery"
            aria-pressed={tab === 'fusion' && !term}
            onClick={() => {
              search('')
              setTab('fusion')
              onlyNew(false)
            }}
          >
            융합
          </button>
          <button
            data-mint-button="secondary"
            data-testid="intern-gallery"
            aria-pressed={tab === 'intern' && !term}
            onClick={() => {
              search('')
              setTab('intern')
              onlyNew(false)
            }}
          >
            심화 유물
          </button>
          <button
            data-testid="story-gallery"
            data-mint-button="secondary"
            aria-pressed={tab === 'story' && !term}
            onClick={() => {
              search('')
              setTab('story')
              onlyNew(false)
            }}
          >
            사건 유물
          </button>
        </nav>
        {tab === 'intern' && !term && (
          <p>
            연구실 인턴 전용 · 졸업 {profile.graduations ?? 0}회 · 심화 졸업 과목 {trophies.length} / 12
          </p>
        )}
        {tab === 'regular' && !term && (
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
                  {cardsData.some((c) => c.id.startsWith(k) && newItem(c)) && <i aria-label="새 카드" />}
                </button>
              ))}
            </nav>
            <div className="gallery-study">
              <RoomArt id="research" />
              <div>
                <Research subject={subject} xp={profile.xp[subject] ?? 0} />
                <small>
                  1~4구간 새 과목 첫 승리 +1점 · 시험 승리 +2점 {trophies.includes(subject) && ' · 졸업'}
                </small>
              </div>
            </div>
            <small>공동 수강은 두 과목 모두 받아요. 연구로 열린 카드와 유물은 다음 등반부터 나와요.</small>
          </>
        )}
        {legends && !term && <p>한 판 동안 소장 · 전투마다 한 번</p>}
        <div className="shelf-label">
          <b role="status">
            {!term && (tab === 'intern' || tab === 'fusion')
              ? entries.length + '종'
              : term
                ? '검색 결과 ' + entries.length + '개'
                : count + ' / ' + entries.length + ' 열림'}
          </b>
          {(term || legends || tab === 'regular') && (
            <button aria-pressed={unread} onClick={() => onlyNew(!unread)}>
              새로 열린 것 {waiting.length}
            </button>
          )}
        </div>
        <div ref={shelf} className="shelf shelf041">
          {!visible.length && (
            <p>{unread ? '읽지 않은 항목이 없어요.' : '이름과 일치하는 카드나 유물이 없어요.'}</p>
          )}
          {visible.map((row) => {
            if (unseen(row.id))
              return (
                <button key={row.id} disabled data-locked="true" aria-label="미발견 유물">
                  <span className="legend041">
                    <Glyph icon="lock" />
                  </span>
                  <span>미발견</span>
                </button>
              )
            const left = row.level - points(row.subject)
            const fresh = newItem(row)
            const artifact = relicUI[row.id]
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
                    {special(row.id) ? (
                      row.subject +
                      (trophies.some((k) => subjects[k] === row.subject) ? ' · 졸업' : ' · 인턴')
                    ) : row.id.includes('_') ? (
                      '융합'
                    ) : left > 0 ? (
                      <>
                        <Glyph icon="lock" />
                        {row.subject} {left}점 더
                      </>
                    ) : fresh ? (
                      <strong>새로 열림</strong>
                    ) : (
                      '열림'
                    )}
                    {!artifact ? ' · ' + cardUI[row.id].role + ' · 정신력 ' + cardUI[row.id].cost : ''}
                  </small>
                  <b>{itemName(row.id)}</b>
                  {!artifact && (
                    <span className="sr">
                      {cardUI[row.id].rarity} · {targetName(cardUI[row.id].target)}
                    </span>
                  )}
                  {term && <small>{artifact ? '유물' : row.subject + ' 카드'}</small>}
                  <span>
                    {artifact ? (
                      <Rich text={relicUI[row.id].effectText} />
                    ) : (
                      <CardCopy id={row.id} ruleset={runRuleset07} />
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
            {alias && <p className="alias041">이전 이름 · {alias}</p>}
            {relic ? (
              <div className="legend">
                <Illustration id={inspect} />
                <strong>전투마다 한 번</strong>
                <p>
                  <Rich text={relicUI[inspect].effectText} />
                </p>
                {!souvenir(inspect) && (
                  <>
                    <blockquote>{relicUI[inspect].lore}</blockquote>
                    <small>
                      {relic.subject} ·{' '}
                      {special(relic.id)
                        ? '연구실 인턴 전용'
                        : relic.level
                          ? relic.level + '점에 해금'
                          : '기본 개방'}
                    </small>
                  </>
                )}
              </div>
            ) : (
              <CardInfo lore id={inspect} ruleset={runRuleset07} />
            )}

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
