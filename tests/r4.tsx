import { useLayoutEffect, useRef } from 'react'
import { Actor, Portrait } from '../src/presentation/Actor'
import { rig } from '../src/presentation/rig'
import { usePrefs } from '../src/app/preferences'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import visual from '../src/data07/visual07.json'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import '../src/ui/mintCassette/theme'
import type { Pose } from '../src/ui/mintCassette/integration/mint'

const cast = ['teacher', 'homeEc', 'pe'] as const
const steps: Pose[] = ['idle', 'windup', 'attack', 'follow', 'guard', 'hurt']

// The same components as an enrollment portrait and an exam opponent, with
// the existing battle clock sampled at the six drawing changes.
export function Cast072() {
  const wrap = useRef<HTMLDivElement>(null)
  const prefs = usePrefs()
  useLayoutEffect(() => {
    const actors = Array.from(wrap.current!.querySelectorAll<SVGSVGElement>('svg[data-actor]')).map((el) => {
      const clock = rig(el)
      const { contactMs: hit, recoverMs: end } =
        clock.id === 'homeEc' ? visual.motions.homeEc : { contactMs: 105, recoverMs: 240 }
      const pose = el.dataset.actor
      if (pose === 'guard') clock.brace(12, false)
      if (pose === 'hurt') clock.hit(35, false, false, 45)
      if (pose === 'attack' || pose === 'windup' || pose === 'follow') {
        clock.attack(
          pose === 'attack' ? hit : pose === 'windup' ? 34 : hit + 90,
          hit,
          end,
          45,
          false,
          'normal',
          new DOMPoint(20, 200),
        )
      }
      if (pose === 'restored') {
        clock.serve(true)
        clock.reset()
      }
      if (pose === 'flight') clock.serve()
      return clock
    })
    return () => actors.forEach((c) => c.dispose())
  }, [])
  return (
    <HeroProvider {...prefs} prefs={{ ...prefs.prefs, hero: 'girl' }}>
      <div ref={wrap} data-cast072="">
        <style>{`body:has([data-cast072]){overflow:auto;background:#fbf8ed}.r4{display:grid;grid-template-columns:repeat(4,1fr);width:100%;background:#c2e9de}.r4.frames{grid-template-columns:repeat(6,1fr);background:#fff9eb}.r4.frames>svg:nth-child(n+7):nth-child(-n+12),.r4.extras{background:#293e57}.r4 svg[data-actor],.r4 svg[data-portrait]{width:100%;height:auto;aspect-ratio:1}`}</style>
        <div className="r4">
          <Actor id="student" kind="student" />
          {cast.map((kind) => (
            <Actor key={kind} id="idle" kind={kind} />
          ))}
        </div>
        <div className="r4 frames">
          {cast.map((kind) => steps.map((pose) => <Actor key={kind + pose} id={pose} kind={kind} />))}
        </div>
        <div className="r4 extras">
          <Portrait actor="pe" />
          <Portrait actor="pe" />
          <Actor id="flight" kind="pe" />
          <Actor id="restored" kind="pe" />
        </div>
      </div>
    </HeroProvider>
  )
}
