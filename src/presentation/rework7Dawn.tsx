import type { CombatState } from '../core'
import { atRest, isEliteVisual, sheet, type ActorID, type Pose } from '../ui/mintCassette/integration/mint'
import { attack07, motion07 } from './dawn'
import type { painter } from './paint'
import type { Cut } from './timeline'

function paired(state: CombatState) {
  return !state.dawn?.soloSince && state.enemies.every((enemy) => enemy.hp > 0)
}

export function dawnAttributes(state: CombatState | undefined, actor: ActorID) {
  if (!state || !isEliteVisual(actor, state.config.encounter)) return {}
  if (actor === 'gradBanner') return { 'data-cloth': state.dawn?.open ? 'open' : 'closed' }
  if (actor === 'gradCamera' && paired(state)) {
    if (state.dawn?.flashBroken) return { 'data-flash': 'broken' }
    if (state.turn % 3 === 1) return { 'data-flash': 'charging' }
  }
  return {}
}

// Lamp apertures in the supplied 1920px sheet. Leave the lens and its painted
// flare intact. The fracture drawing already shows two shattered lamps.
const lamps = {
  idle: ['M233 288L274 283V329L232 334Z', 'M283 282L326 277V323L282 328Z', 'M335 276L378 271V317L334 322Z'],
  attack: [
    'M931 278L966 274L963 321L927 325Z',
    'M975 273L1009 269L1006 317L971 321Z',
    'M1019 268L1055 263L1052 312L1016 316Z',
  ],
}
export function DawnFlash({ state, actor }: { state?: CombatState; actor: ActorID }) {
  if (actor !== 'gradCamera' || !isEliteVisual(actor, state?.config.encounter)) return null
  return (['idle', 'attack'] as const).map((pose) => {
    const {
      src: [l, t, w, h],
      dst: [x, y, width, height],
    } = sheet(actor, pose, state?.config.encounter)
    return (
      <g
        key={pose}
        data-lamps={pose}
        fill="#35334b"
        stroke="#35334b"
        strokeWidth="3"
        strokeLinejoin="round"
        transform={`translate(${x} ${y}) scale(${width / w} ${height / h}) translate(${-l} ${-t})`}
      >
        {lamps[pose].map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    )
  })
}

// Sample the engine's displayed snapshots. A cancelled charge is recorded
// in the committed turn, but its cue belongs to the camera's cancellation.
export function dawnSchedule(
  before: CombatState,
  frames: [number, CombatState][],
  cuts: Cut[],
  committed?: CombatState,
) {
  if (before.config.encounter !== 'DAWN_PHOTO' || !paired(before) || before.turn % 3 !== 1) return
  const camera = before.enemies.find((e) => e.id === 'gradCamera')
  const charge = cuts.find((c) => c.action.type === 'ENEMY_ACTED' && c.action.source === camera?.instanceId)
  const cancelled = charge?.action.type === 'ENEMY_ACTED' && charge.action.cancelled
  const fracture = before.dawn?.flashBroken
    ? undefined
    : cancelled && committed?.dawn?.flashBroken
      ? charge.start
      : frames.find(([, state]) => state.dawn?.flashBroken)?.[0]
  return { charge, fracture, cancelled }
}

const clamp = (t: number) => Math.max(0, Math.min(1, t))
function ease(t: number) {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

// Keep the attack crop through the contact group. Only the tool, pages or
// ribbon cross the lane, even if the broom is in the rear position.
function eliteAttack(
  actor: ActorID,
  ms: number,
  impact: number,
  end: number,
  pause: number,
  reduced: boolean,
  armed: boolean,
  pulse: number,
  flight: number,
) {
  const timing = motion07(actor)
  const f = timing ? attack07(actor, timing, ms, impact, pulse, reduced) : atRest()
  const release = impact - flight
  const recovery = clamp((ms - impact - pause) / Math.max(1, end - impact - pause))
  f.pose = armed && ms >= release && recovery < 0.63 ? 'attack' : 'idle'
  if (reduced || ms <= 0 || ms >= end) return f
  const gather = Math.sin(Math.PI * clamp(ms / Math.max(1, release)))
  const strike = armed
    ? ease((ms - release * 0.6) / Math.max(1, impact - release * 0.6)) * (1 - ease(recovery))
    : 0
  if (actor === 'gradBanner') {
    f.sx += 0.046 * gather + 0.065 * strike - 0.04 * pulse
    f.rotate += 2 * gather - 2 * strike
  } else if (actor === 'gradCamera') {
    f.x += 3 * strike + 3 * pulse
  } else if (actor === 'broom') {
    f.x = 6 * gather - 26 * strike + 8 * pulse
    f.rotate = 7 * gather - 6 * strike + 3 * pulse
    f.sy -= 0.035 * strike
  } else {
    f.rotate = 5 * gather - 4 * strike
    f.x = 3 * gather - 9 * strike
    f.y = -4 * gather + 2 * strike
  }
  return f
}

function trail(id: ActorID, x: number, y: number, p: number, hit: number) {
  const dx = x * p,
    dy = y * p
  const arc = Math.sin(Math.PI * p)
  if (id === 'gradBanner') {
    const bow = 22 * arc + 7
    return `<path d="M0 0Q${dx * 0.4} ${dy * 0.35 - bow} ${dx} ${dy}l11 2 -4 6Q${dx * 0.45} ${dy * 0.4 - bow + 10} 0 9Z" fill="#ed6d65" stroke="#31304d" stroke-width="2"/>
      <path d="M-2 2Q${dx * 0.4} ${dy * 0.35 - bow + 2} ${dx + 15} ${dy - 3}" fill="none" stroke="#ffb590" stroke-width="2"/>`
  }
  if (id === 'broom') {
    const lift = y * p * p * p + arc * 14
    const bend = hit % 2 ? 27 : 16
    return `<path d="M0 0 Q${dx * 0.67} ${bend} ${dx} ${lift} Q${dx * 0.7} ${bend + 17} 0 0Z" fill="#b7e1cc" stroke="#34445c" stroke-width="2"/>
      <path d="M-11 14 Q${dx * 0.52} ${bend + 13} ${dx * 0.83} ${lift * 0.55 + 8}" fill="none" stroke="#ffffe6" stroke-width="3"/>`
  }
  if (id === 'tornBook') {
    return `<g transform="translate(${dx} ${dy - 11 * arc}) rotate(${(Math.atan2(-y, -x) * 180) / Math.PI + 15 * arc})">
      <path d="M-11 0L7-10 4-6 27-3 17 1 20 6 3 8Z" fill="#ffedce" stroke="#31304d" stroke-width="2"/>
      <path d="M-6 0Q0-3 14-3" fill="none" stroke="#bb7862" stroke-width="2"/></g>`
  }
  return `<g transform="translate(${dx} ${dy}) rotate(${(Math.atan2(-y, -x) * 180) / Math.PI})">
    <path d="M9-15Q-8 0 9 15" fill="none" stroke="#493756" stroke-width="6"/>
    <path d="M9-15Q-8 0 9 15" fill="none" stroke="#fff4be" stroke-width="3"/>
    <path d="M7 0L30-4 26 0 30 4Z" fill="#ffbd64"/></g>`
}

export function dawnRig(
  host: SVGGElement,
  id: ActorID,
  encounter: string | undefined,
  frame: (pose: Pose) => void,
) {
  if (!isEliteVisual(id, encounter)) return
  let cracking = false
  function pose(request: Pose): Pose {
    if (request === 'attack') return request
    if (request === 'hurt' && (id !== 'gradCamera' || cracking)) return request
    return 'idle'
  }
  function sync(
    display: CombatState,
    ms: number,
    cut: Cut | undefined,
    reduced: boolean,
    schedule: ReturnType<typeof dawnSchedule>,
  ) {
    if (id !== 'gradCamera') return
    const { charge, fracture, cancelled } = schedule ?? {}
    const pair = paired(display)
    const broken = pair && (display.dawn?.flashBroken || (fracture !== undefined && ms >= fracture))
    const blink = broken && fracture !== undefined && ms >= fracture && ms < fracture + 110
    if (cracking !== blink) {
      cracking = blink
      if (cancelled) frame(blink ? 'hurt' : 'idle')
    }
    let cells: string | undefined
    if (broken) cells = 'broken'
    else if (pair && charge && !cancelled && ms >= charge.start) {
      const step = reduced
        ? Number(ms >= charge.start + charge.impact)
        : clamp((ms - charge.start) / charge.impact)
      cells = cut === charge ? String(Math.floor(step * 3)) : '3'
    }
    if (cells !== undefined) host.dataset.lit = cells
    else delete host.dataset.lit
  }
  return {
    pose,
    sync,
    attack: (
      ms: number,
      impact: number,
      end: number,
      pause: number,
      reduced: boolean,
      armed: boolean,
      pulse: number,
      flight: number,
    ) => eliteAttack(id, ms, impact, end, pause, reduced, armed, pulse, flight),
    travel(
      paint: Pick<ReturnType<typeof painter>, 'illustration'>,
      from: DOMPoint,
      to: DOMPoint,
      scale: number,
      elapsed: number,
      flight: number,
      hit: number,
    ) {
      if (elapsed < -flight || elapsed >= 42 || !scale) return false
      const p = clamp(1 + elapsed / flight)
      // A short glint at the lens on each scheduled beat. The target effect
      // is still drawn by the shared impact pass only for a real hit.
      const glint =
        id === 'gradCamera' && elapsed >= 0
          ? '<path d="M0-22L4-5 18 0 4 5 0 22 -4 5 -18 0 -4-5Z" fill="#fffbea" stroke="#ffcc74" stroke-width="2"/>'
          : ''
      const ink = glint + trail(id, (to.x - from.x) / scale, (to.y - from.y) / scale, p, hit)
      paint.illustration(
        from,
        scale,
        {
          'data-actor-origin': id,
          'data-flight': 'dawn',
          'data-flight-hit': hit,
          opacity: 1 - clamp(elapsed / 42),
        },
        ink,
      )
      return true
    },
    dispose() {
      delete host.dataset.lit
      if (cracking) frame('idle')
      cracking = false
    },
  }
}
