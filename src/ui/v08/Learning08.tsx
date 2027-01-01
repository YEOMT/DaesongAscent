import { useState, type CSSProperties } from 'react'
import { RelicPicture } from '../Art041'
import { relics093 as relics092 } from '../../content/relics093'
import { steps092 as entries } from '../../run/unlock08'
import layout from '../../data08/layout.json'
import { nodes092 as nodes08, parent092 as parent08, route08, visible08 } from '../../run/study08'
import { useStudyCamera08, direction08, xy08 } from './studyCamera08'
import { Cassette08, Symbol08, hue08, courseName08, useExit08, type StudyProps08 } from './StudyArt08'

type Step = (typeof entries)[number]
const branch = (id: string) => id.split('.')[0]
function tint(id: string) {
  const subject = branch(id)
  if (courseName08(subject)) return hue08(subject)
  if (id === 'mind') return '#a4edcf'
  if (id.startsWith('m')) return '#7ae4d7'
  return id.startsWith('cash') ? '#ffcd78' : '#ffa68d'
}
function symbol(id: string) {
  if (id.includes('.')) return id.split('.')[1]
  if (id.startsWith('m')) return 'bolt'
  if (id.startsWith('cash')) return 'cash'
  if (id.startsWith('gp')) return 'relic'
  return id
}
function name(n: Step) {
  if (n.subject) return courseName08(n.subject) + ' 수강'
  return (n.id.includes('.') ? courseName08(branch(n.id)) + ' ' : '') + n.title
}
function detail(n: Step) {
  if (n.id === 'mind') return '가지를 따라 목표를 선택하세요. 학습한 내용은 다음 등반부터 적용돼요.'
  if (n.id === 'carry') return '첫 수업에서 기본 공용 유물 4개 중 하나를 골라 시작해요.'
  if (n.energy) return '첫 턴 정신력 ' + (n.energy - 1) + ' → ' + n.energy + ' · 다음 턴부터 기본 5'
  if (n.cash) return '등반 시작 자금 ' + (n.cash - 50) + '원 → ' + n.cash + '원'
  if (n.subject) return n.reward
  if (n.fusionKey) return '두 과목 모두 융합을 연구하면 함께 수강한 뒤 자습에서 융합할 수 있어요.'
  if (n.cards)
    return courseName08(branch(n.id)) + ' ' + n.title + ' ' + n.cards.length + '장을 보상 후보에 추가해요.'
  return n.reward + ' · 다음 등반에서 만날 수 있어요.'
}
const tags: Record<string, string> = { m4: '정신력', gp1: '공용 유물', cash1: '용돈' }
const [cx, cy] = layout.center
function face(n: Step, cover: string, big = false) {
  return n.id === 'mind' ? (
    <Cassette08 width={big ? 58 : 62} cover={cover} />
  ) : (
    <Symbol08 name={symbol(n.id)} size={big ? 36 : n.subject ? 32 : 29} />
  )
}

export function Learning08({ study, send, busy, close, reduced }: StudyProps08) {
  const [selected, setSelected] = useState('mind')
  const camera = useStudyCamera08(setSelected)
  useExit08(close)
  const current = nodes08.get(selected)!
  const known = visible08(study)
  const revealed = (current.relics ?? current.carryFrom ?? []).filter((id) => known.has(id))
  const learned = new Set(study.owned)
  const { path, remaining, cost, first } = route08(study, selected)
  const highlight = new Set(path)
  const head = nodes08.get(first)
  const later = remaining.length > 1
  function jump(id: string, focus = false) {
    setSelected(id)
    camera.locate(id)
    if (focus)
      camera.world.current
        ?.querySelector<HTMLButtonElement>('[data-node="' + id + '"]')
        ?.focus({ preventScroll: true })
  }
  return (
    <section className="learn08" data-reduced={!!reduced} aria-label="학습">
      <div className="lessonHead08">
        <button data-testid="study-close" onClick={close} aria-label="학습 닫기">
          <Symbol08 name="back" />
        </button>
        <h1>학습</h1>
        <span className="lessonCount08">
          {learned.size} / {entries.length}
        </span>
        <div className="key08">
          <span>
            <Symbol08 name="check" size={18} />
            완료
          </span>
          <span>학습 가능</span>
          <span>점수 부족</span>
          <span>
            <Symbol08 name="lock" size={16} />
            잠김
          </span>
        </div>
        <div className="points08">
          학습 포인트 <b data-testid="study-lp">{study.lp}</b>
        </div>
      </div>
      <div
        className="tree08"
        ref={camera.windowRef}
        {...camera.pointers}
        data-testid="study-board"
        aria-label="학습 나무"
        role="group"
        onKeyDown={(e) => {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return
          e.preventDefault()
          jump(direction08(selected, e.key), true)
        }}
      >
        <div className="treeWorld08" ref={camera.world}>
          <svg
            className="wires08"
            aria-hidden="true"
            viewBox="-740 -428 1480 856"
            strokeLinecap="round"
            fill="none"
          >
            {[...entries]
              .sort((a, b) => Number(highlight.has(a.id)) - Number(highlight.has(b.id)))
              .map(({ id }) => {
                const parent = parent08(id)
                if (!parent) return null
                const [x, y] = xy08[id],
                  [u, v] = xy08[parent]
                const lit = highlight.has(id),
                  done = learned.has(id),
                  near = learned.has(parent)
                return (
                  <path
                    key={id}
                    d={
                      'M' +
                      u +
                      ' ' +
                      v +
                      (id === 'PE' ? ' L 278 59 L 278 148 L 217 193' : '') +
                      ' L' +
                      x +
                      ' ' +
                      y
                    }
                    className={lit ? 'path08' : ''}
                    stroke={lit ? '#ffda8e' : done ? tint(id) : near ? '#86d7c8' : '#4e6c7d'}
                    strokeWidth={lit ? 6 : done ? 4.5 : 3.3}
                    strokeDasharray={!lit && near && !done ? '7 6' : undefined}
                  />
                )
              })}
          </svg>
          {entries.map((n) => {
            const { id } = n,
              [x, y] = xy08[id],
              subject = branch(id)
            const seen =
              !courseName08(subject) ||
              learned.has(subject) ||
              highlight.has(subject) ||
              subject === branch(selected)
            const done = learned.has(id),
              near = learned.has(n.parent ?? ''),
              far = !done && !near
            const label = n.subject ? (seen ? n.title : '') : tags[id]
            const aria =
              (!seen && n.subject ? '새 교과' : seen ? name(n) : n.title) +
              ' · ' +
              (done ? '학습 완료' : (far ? '잠김 · ' : '') + n.lp + '점')
            return (
              <button
                key={id}
                type="button"
                data-testid={'node-' + id}
                data-node={id}
                className={
                  'step08 ' +
                  (done ? 'done' : far ? 'far' : n.lp <= study.lp ? 'able' : 'need') +
                  (n.subject ? ' course' : '') +
                  (highlight.has(id) ? ' lit' : '') +
                  (id === 'mind' ? ' center' : '')
                }
                aria-label={aria}
                aria-pressed={id === selected}
                tabIndex={id === selected ? 0 : -1}
                onClick={(e) => {
                  if (!e.detail) setSelected(id)
                }}
                style={
                  { left: cx + x, top: cy + y, '--step-color': seen ? tint(id) : '#b7c7d3' } as CSSProperties
                }
              >
                <span className="face08">
                  {n.subject && !seen ? <Symbol08 name="lock" size={27} /> : face(n, study.cover)}
                </span>
                {label && <span className="tag08">{label}</span>}
                {id !== 'mind' && (
                  <span className="mark08">
                    {done ? (
                      <Symbol08 name="check" size={17} />
                    ) : far ? (
                      <Symbol08 name="lock" size={14} />
                    ) : (
                      n.lp
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
      <div className="tools08">
        <span>드래그로 이동 · 휠로 확대 · 방향키로 선택</span>
        <button data-testid="study-zoom-out" aria-label="축소" onClick={() => camera.zoomBy(0.8)}>
          <Symbol08 name="minus" size={20} />
        </button>
        <output ref={camera.zoomText} aria-label="확대율" />
        <button data-testid="study-zoom-in" aria-label="확대" onClick={() => camera.zoomBy(1.25)}>
          <Symbol08 name="plus" size={20} />
        </button>
        <button data-testid="study-fit" onClick={camera.fit}>
          <Symbol08 name="fit" size={20} />
          전체 보기
        </button>
        <button data-testid="study-locate" onClick={() => camera.locate(selected)}>
          <Symbol08 name="locate" size={20} />
          선택 위치
        </button>
      </div>
      <div className="route08">
        <div className="badge08" style={{ background: tint(selected) }}>
          {revealed.length ? (
            <span
              className="studied091"
              role="img"
              aria-label={revealed.map((id) => relics092[id].name).join(', ')}
            >
              {revealed.map((id) => (
                <RelicPicture key={id} id={id} />
              ))}
            </span>
          ) : (
            face(current, study.cover, true)
          )}
        </div>
        <div className="desc08" aria-live="polite">
          <h2>
            {name(current)}
            {current.lp > 0 && !learned.has(selected) && <span> · {current.lp}점</span>}
          </h2>
          <div>{detail(current)}</div>
        </div>
        <div className="cta08">
          {!head ? (
            <strong>
              <Symbol08 name="check" />
              학습 완료
            </strong>
          ) : later ? (
            <>
              <b data-testid="study-remaining">
                목표까지 {remaining.length}단계 · {cost}점
              </b>
              <button data-testid="study-first" onClick={() => jump(head.id)}>
                첫 단계 보기 · {head.lp}점
              </button>
            </>
          ) : (
            <>
              <b>다음 등반부터 적용</b>
              <button
                data-testid="study-buy"
                disabled={busy || study.lp < cost}
                onClick={() => void send({ kind: 'BUY', id: selected })}
              >
                {study.lp < cost ? cost - study.lp + '점 부족' : '학습하기 · ' + cost + '점'}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
