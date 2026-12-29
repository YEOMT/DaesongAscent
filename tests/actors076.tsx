import { useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Actor } from '../src/presentation/Actor'
import { motion07 } from '../src/presentation/dawn'
import { actors073, cards073 } from '../src/presentation/profiles073'
import { subjects } from '../src/data06/visual06.json'
import { rig } from '../src/presentation/rig'

const lineup = {
  student: '남학생',
  ethics: '도덕',
  social: '사회',
  math: '수학',
  music: '음악',
  gradeHead: '학생부장',
  senior: '자퇴한 선배',
  hustler: '당구장 불량배',
  science: '과학',
  technology: '기술',
  vice: '교감',
  principal: '교장',
} as const
type ActorId = keyof typeof lineup
const props = ['BA01', 'BA02', 'BA03', 'SC08', 'TE15', 'PE05', 'PE15', 'EN01']
const frames = {
  idle: '대기',
  windup: '준비',
  attack: '접촉',
  follow: '회수',
  guard: '방어',
  hurt: '피격',
  reset: '해제',
}
const tools = new URLSearchParams(location.search).has('tools')
const cells = tools
  ? (['windup', 'attack', 'follow', 'reset'] as const)
  : (['idle', 'windup', 'attack', 'follow', 'guard', 'hurt'] as const)
const rows = tools
  ? props
  : location.search === '?comparison'
    ? ['social', 'math', 'gradeHead', 'senior', 'hustler']
    : Object.keys(lineup)

// Mount the normal combat component, then sample its real clock. No atlas is
// rendered by the fixture itself and no requested frame is set by hand.
function Cast() {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const clocks = Array.from(root.current!.querySelectorAll<SVGSVGElement>('svg[data-actor]')).map((svg) => {
      const clock = rig(svg)
      const cell = svg.parentElement!
      const shot = svg.dataset.actor
      const student = clock.id === 'boy'
      const move = tools ? cell.dataset.shot! : student ? 'BA01' : 'normal'
      const style = student ? cards073[move] : actors073[clock.id]
      const { contactMs: hit, recoverMs: end } =
        motion07(clock.id) ??
        (clock.id === 'math'
          ? { contactMs: subjects.MA.contactMs, recoverMs: subjects.MA.returnMs }
          : { contactMs: 105, recoverMs: 240 })
      const time = shot === 'windup' ? 32 : shot === 'follow' ? hit + 103 : hit
      const local = (pt: DOMPoint) => {
        const p = pt.matrixTransform(
          svg.querySelector<SVGGElement>('[data-sprite]')!.getScreenCTM()!.inverse(),
        )
        return [p.x, p.y].map((x) => Math.round(x * 1000) / 1000).join(',')
      }
      cell.dataset.receiver = local(clock.receiver())
      if (shot === 'guard') clock.brace(12, false)
      else if (shot === 'hurt') clock.hit(18, false, false, 24)
      else if (shot !== 'idle') {
        if ((clock.id === 'principal' || clock.id === 'vice') && shot === 'attack') {
          clock.attack(hit, hit, end, 24, false, 'command', undefined, 0, style)
          cell.dataset.point = local(clock.emit())
          clock.reset()
        }
        clock.attack(time, hit, end, 24, false, move, student ? undefined : clock.emit(), 0, style)
        if (student && style === 'melee')
          clock.attack(time, hit, end, 24, false, move, clock.emit(), 0, style)
        if (shot === 'reset') clock.dispose()
      }
      cell.dataset.shield = local(clock.guard())
      const grip = svg.querySelector<SVGCircleElement>('[data-anchor=grip]')!
      cell.dataset.grip = [grip.cx.baseVal.value, grip.cy.baseVal.value]
        .map((x) => Math.round(x * 1000) / 1000)
        .join(',')
      cell.dataset.source = local(clock.emit())
      cell.dataset.second = local(clock.emit(true))
      cell.dataset.torso = local(clock.hurt())
      cell.dataset.floor = local(clock.foot())
      return clock
    })
    root.current!.dataset.ready = 'true'
    return () => clocks.forEach((clock) => clock.dispose())
  }, [])
  return (
    <main ref={root} style={{ gridTemplateColumns: '108px repeat(' + cells.length + ', 232px)' }}>
      <header>{tools ? '남학생' : '전투 배우'}</header>
      {cells.map((key) => (
        <header key={key}>{frames[key]}</header>
      ))}
      {rows.map((row) => (
        <section key={row}>
          <strong>{tools ? row : lineup[row as ActorId]}</strong>
          {cells.map((shot) => (
            <div key={shot} data-shot={row}>
              <Actor id={shot} kind={tools ? 'student' : (row as ActorId)} />
            </div>
          ))}
        </section>
      ))}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Cast />)
