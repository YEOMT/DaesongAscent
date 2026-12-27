import { Progress } from './Projects'
import { useState } from 'react'
import {
  is04,
  nextNodes,
  unknownChances,
  previewNode,
  type Run03,
  type MapNode,
  type RunAction,
} from '../run'
import { type Subject } from '../core'
import { copyLabel } from './Review'
import { Opponents } from './Offers'
import { encounterNames, Icon, subjects } from './common'
import { Portrait } from '../presentation/Actor'
import { MintIcon } from './mintCassette/MintIcon'
import { Exam } from './CardInfo'
import { RoomArt } from './SchoolArt'
import { Effect } from './Effects'
import './semester.css'

export type TermProps = { s: Run03; send: (action: RunAction) => void }
const rooms = {
  intro: '첫 수업',
  battle: '수업',
  elite: '정예',
  unknown: '물음표',
  shop: '매점',
  lunch: '급식',
  help: '상담',
  infirmary: '보건실',
  study: '자습',
  exam: '시험',
}
const labels: Record<string, string> = {
  event: '사건',
  battle: '수업',
  help: '상담',
  shop: '매점',
  empty: '빈 교실',
}
const guide = {
  intro: '시작 카드가 첫 손에 들어와요.',
  battle: '500원 · 과목 카드 3장 중 하나 선택',
  elite: '800원 · 카드와 유물, 이른 프로젝트',
  unknown: '학교 사건이나 수업, 다른 장소 중 한 곳으로 이어져요.',
  shop: '카드 두 장과 빵 · 유료 제거',
  help: '무료 서비스 두 가지 중 하나 선택',
  lunch: '체력 12 회복 또는 시험 첫 손 예약',
  infirmary: '체력 16 회복 또는 오염 제거',
  study: '프로젝트와 시험 전 정비',
  exam: '시험',
}
const teachers = { EN: 'teacher', SC: 'science', TE: 'technology', PE: 'pe' } as const
export const roomName = (node: MapNode) =>
  node.kind === 'battle' && node.encounter && node.encounter !== 'EXAM'
    ? encounterNames[node.encounter]
    : rooms[node.kind]
export function Faculty({ course, second }: { course: Subject; second: boolean }) {
  return (
    <div className="teacher term-teacher">
      <div className="portrait">
        <Portrait actor={teachers[course]} />
      </div>
      <div>
        <h3>
          {second ? 40 : 20}교시 · {subjects[course]} 선생님 · 체력 {second ? 132 : 116}
        </h3>
        <Exam course={course} advanced={second} />
      </div>
    </div>
  )
}
export function Reservation({ s }: { s: Run03 }) {
  const card = s.deck.find((v) => v.uid === s.reservedUid)
  const companion = is04(s) && s.deck.find((v) => v.uid === s.companionUid)
  return card ? (
    <span className="term-note">
      {s.reservation === 'lunch' ? '시험' : s.reservation === 'reward' ? '다음 수업' : '다음 전투'} 첫 손 ·{' '}
      {copyLabel(s.deck, card, s.ruleset)}
      {companion && ' + ' + copyLabel(s.deck, companion, s.ruleset)}
    </span>
  ) : null
}
function Preview({ s, n }: { s: Run03; n: MapNode }) {
  const fight = n.encounter && n.encounter !== 'EXAM'
  return (
    <>
      {n.kind === 'unknown' && (
        <strong className="chances">
          {Object.entries(unknownChances(s, n)).map(([id, p]) => (
            <span key={id}>
              {labels[id]} {p}%
            </span>
          ))}
        </strong>
      )}
      {fight && <Opponents battle={previewNode(s, n)} />}
      {n.time === 24 &&
        n.kind === 'battle' &&
        !s.deck.some((c) => c.subject === s.enrolled[0] && !c.copiedFrom) && (
          <b>
            <Icon name="cards" /> 이전 과목 추가 기회
          </b>
        )}
      {n.kind === 'exam' ? (
        <p>
          {s.region === 2
            ? '응용 시험을 넘으면 실습 수료'
            : is04(s)
              ? '합격하면 잃은 체력의 절반 회복 · 500원 · 첫 시험 기념품 · 두 번째 수강'
              : '합격하면 잃은 체력의 절반 회복 · 500원 · 두 번째 수강'}
        </p>
      ) : n.kind === 'lunch' ? (
        <p>
          <Effect kind="heal">체력 12 회복</Effect> 또는 시험 첫 손 예약
        </p>
      ) : n.kind === 'infirmary' ? (
        <p>
          <Effect kind="heal">체력 16 회복</Effect> 또는 오염 제거
        </p>
      ) : (
        <p>{n.kind === 'unknown' ? '지금 갈 수 있는 장소의 확률이에요.' : guide[n.kind]}</p>
      )}
      {n.encounter === 'GRADING' && <small>빨간 줄을 세 번째로 내면 뽑기 감소만 취소돼요.</small>}
      {n.encounter === 'BROADCAST' && <small>돌진에 체력을 잃으면 스피커가 절반의 위력으로 복제해요.</small>}
    </>
  )
}

export function Timetable({ s, send }: TermProps) {
  const [focus, select] = useState<string>()
  const available = nextNodes(s)
  const points = s.graph.flatMap((column, i) =>
    column.map((node, j) => ({
      node,
      x: 55 + (j - (column.length - 1) / 2) * 29,
      y: 100 - (100 * (i + 0.5)) / s.graph.length,
    })),
  )
  const current = points.find((p) => p.node.id === s.currentNode)!
  const highlight = points.find((p) => p.node.id === focus)?.node
  const visited = (n: MapNode) => s.path.includes(n.id) || s.currentNode === n.id
  const ready = (n: MapNode) => available.some((c) => c.id === n.id)
  return (
    <div className="journey">
      <div className="timetable-board">
        <div className="term-head">
          <h1>{s.region === 1 ? '등교' : '이동수업'}</h1>
          <strong>
            {s.region}구간 · {s.enrolled.map((v) => subjects[v]).join(' × ')}
          </strong>
          {s.region === 2 && <Progress s={s} />}
        </div>
        <div className="rail-scroll" role="group" aria-label="시간표 · 장소를 선택하면 자세히 볼 수 있어요">
          <div className="rail">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {points.flatMap((p) =>
                p.node.next.map((id) => {
                  const end = points.find((q) => q.node.id === id)!
                  const past = visited(p.node) && visited(end.node)
                  return (
                    <path
                      key={p.node.id + id}
                      className={past ? 'past' : p === current ? 'here' : focus === p.node.id ? 'trace' : ''}
                      d={`M${p.x} ${p.y} L${end.x} ${end.y}`}
                      vectorEffect="non-scaling-stroke"
                    />
                  )
                }),
              )}
            </svg>
            {s.graph.map((col, i) => (
              <b
                className="rail-hour"
                key={col[0].id}
                style={{ top: 100 - ((i + 0.5) * 100) / s.graph.length + '%' }}
              >
                {col[0].time}교시
              </b>
            ))}
            {points.map((p) => {
              const n = p.node
              return (
                <button
                  key={n.id}
                  className="rail-stop"
                  data-kind={n.kind}
                  data-access={p === current ? 'current' : visited(n) ? 'past' : ready(n) ? 'next' : 'later'}
                  data-testid={'node-' + n.id}
                  style={{ left: p.x + '%', top: p.y + '%' }}
                  aria-label={
                    n.time +
                    '교시 ' +
                    rooms[n.kind] +
                    (p === current ? ' · 현재 위치' : ready(n) ? ' · 이동 가능' : '')
                  }
                  aria-pressed={focus === n.id}
                  onClick={() => select(focus === n.id ? undefined : n.id)}
                >
                  <MintIcon
                    name={visited(n) ? 'Preview.check' : (('Room.' + n.kind) as `Room.${MapNode['kind']}`)}
                    size={24}
                  />
                  <span>{p === current ? '현재' : rooms[n.kind]}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div className="map-inspection">
        <header>
          <h2>{current.node.time}교시</h2>
          <span>다음 경로 선택</span>
        </header>
        <Reservation s={s} />
        {highlight && !ready(highlight) && (
          <aside data-mint-panel="" className="map-tip">
            <RoomArt id={highlight.kind} />
            <b>
              {highlight.time}교시 · {roomName(highlight)}
            </b>
            {highlight.kind === 'exam' ? (
              <Faculty course={s.currentTeacher!} second={s.region === 2} />
            ) : (
              <span>{guide[highlight.kind]}</span>
            )}
            <button className="square" onClick={() => select(undefined)} aria-label="설명 닫기">
              <Icon name="close" />
            </button>
          </aside>
        )}
        <div className="destinations">
          {available.map((n) => (
            <article key={n.id} data-mint-panel="" data-highlight={focus === n.id} data-kind={n.kind}>
              <RoomArt id={n.kind} />
              <div>
                <h3>
                  {n.time}교시 · {rooms[n.kind]}
                  {n.encounter && n.encounter !== 'EXAM' ? ' · ' + encounterNames[n.encounter] : ''}
                </h3>
                <Preview n={n} s={s} />
              </div>
              <button
                data-mint-button={focus === n.id || available.length === 1 ? 'primary' : 'secondary'}
                data-testid={'enter-' + n.kind}
                onClick={() => send({ kind: 'ENTER', nodeId: n.id })}
              >
                {n.kind === 'exam' ? '시험 시작' : rooms[n.kind] + ' 입장'} <Icon name="next" size={18} />
              </button>
            </article>
          ))}
        </div>
        {(available[0]?.kind === 'study' || available[0]?.kind === 'exam') && (
          <Faculty course={s.currentTeacher!} second={s.region === 2} />
        )}
      </div>
    </div>
  )
}
