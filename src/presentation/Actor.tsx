import visual from '../data07/visual07.json'
import { motion07 } from './dawn'
import './bell.css'
import { useId } from 'react'
import inkR4 from './inkR4.json'
import { Faculty, Elite } from './Faculty'
import { currentIntent, isAscentRuleset, plan, type CombatState, type EnemyId } from '../core'
import { useHero } from '../ui/mintCassette/Hero'
import { anchors } from '../ui/mintCassette/integration/draw'
import { heroKey, sheet, type ActorID } from '../ui/mintCassette/integration/mint'
import { mintURL } from '../ui/mintCassette/integration/assets'

export type ActorKind = 'student' | EnemyId

/** The atlas is shared. Each instance clips its own tightly packed rectangle.
 * Only the viewport (never the image URL) is changed by the rig. */
function Frame({ actor }: { actor: ActorID }) {
  const { src, dst, size, path } = sheet(actor)
  const inkId = useId()
  const ink =
    actor === 'teacher' && path === 'actors/englishR4.png'
      ? inkR4.teacher
      : actor === 'homeEc' && path === 'actors/homeEcR4.png'
        ? inkR4.homeEc
        : actor === 'pe' && path === 'actors/peR4.png'
          ? inkR4.pe
          : undefined
  return (
    <svg
      data-crop=""
      viewBox={src.join(' ')}
      x={dst[0]}
      y={dst[1]}
      width={dst[2]}
      height={dst[3]}
      preserveAspectRatio="none"
      overflow="hidden"
      style={{ overflow: 'hidden' }}
    >
      {ink && (
        <defs>
          <clipPath id={inkId} clipPathUnits="userSpaceOnUse">
            <path d={ink} clipRule="evenodd" />
          </clipPath>
        </defs>
      )}
      <image
        width={size[0]}
        height={size[1]}
        href={mintURL(path)}
        clipPath={ink ? 'url(#' + inkId + ')' : undefined}
      />
    </svg>
  )
}

export function Portrait({ actor, className }: { actor: ActorID; className?: string }) {
  const {
    dst: [x, y, w, h],
  } = sheet(actor)
  const human = actor === 'boy' || actor === 'girl'
  const side = Math.max(w, h) * (human ? 0.64 : 1.06)
  return (
    <svg
      data-portrait={actor}
      className={className}
      aria-hidden="true"
      viewBox={[x + (w - side) / 2, human ? y - 3 : y + (h - side) / 2, side, side].join(' ')}
      width="100%"
      height="100%"
      style={{ overflow: 'hidden' }}
    >
      <Frame actor={actor} />
    </svg>
  )
}

// The pen/pencil is part of the sheet. When switching tools, clip only the
// protruding tip, leaving the original hand in front of its sleeve.
function Props() {
  return (
    <g stroke="#212e48" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
      <g data-prop="case" display="none">
        <path d="M-17-14Q-24-12-22 4L-19 13 38 13Q49 8 44-10L40-14Z" fill="#f98c70" />
        <path d="M-22 3H39L41-10H-21" strokeWidth="2" fill="#ffb6a5" />
        <path d="M-10-9V-3M-21 6H40" strokeWidth="2" />
        <path d="M3-2H13" stroke="#fff6e0" strokeWidth="4" />
        <path d="M28-9V10" strokeWidth="2" stroke="#b62032" />
      </g>
      <g data-prop="book" display="none">
        <path d="M-15-32L23-38Q32-40 34-31L39 29 0 35Q-9 36-10 28Z" fill="#397575" />
        <path d="M-15-31Q-14-39-4-39L26-44 31-34-7-26Q-15-24-15-31" fill="#faf9f2" />
        <path d="M-8-25L-2 32M2 9L22 6" fill="none" strokeWidth="2" />
        <path d="M0-16L22-20 23-8 1-5Z" fill="#fffef9" strokeWidth="2" />
        <path d="M8-37L15-38L17-24 13-27 10-22Z" fill="#f98c70" strokeWidth="1.5" />
      </g>
    </g>
  )
}

export function Actor({ id, kind, state }: { id: string; kind: ActorKind; state?: CombatState }) {
  const skin = useHero()
  const clip = useId()
  const actor = heroKey(kind, skin)
  const enemy = state?.enemies.find((e) => e.instanceId === id)
  const ascent = isAscentRuleset(state?.ruleset)
  const current = ascent && state && enemy?.intent && enemy.hp ? currentIntent(state, enemy) : undefined
  const action = !ascent && state && enemy?.intent && enemy.hp ? plan(state, enemy) : undefined
  const ready =
    current?.heavy ??
    (!!action &&
      !action.cancelled &&
      (action.hits.some((n) => n >= 20) || ['spike', 'rush', 'echo'].includes(action.move ?? '')))
  const faculty = enemy && (kind === 'music' || kind === 'korean')
  const weak = enemy?.intent === 'weakRush' || (enemy?.intent === 'charge' && action?.next === 10)
  const linked = enemy?.intent === 'echo' && ready
  const fallen = enemy?.intent === 'fall'
  const base = sheet(actor)
  const radius = kind === 'piece' ? 40 : Math.min(84, base.dst[2] * 0.49)
  const points = { ...anchors(actor), top: [128, 10], foot: [128, motion07(actor)?.anchorY ?? 227] }
  return (
    <svg
      data-actor={id}
      data-kind={kind}
      data-ready={ready || undefined}
      data-move={ascent ? undefined : (enemy?.intent ?? undefined)}
      data-weak={weak || undefined}
      data-linked={linked || undefined}
      data-beaker={enemy?.beaker}
      data-fallen={fallen || undefined}
      aria-hidden="true"
      viewBox="0 0 256 256"
      width="100%"
      height="100%"
      style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
    >
      <g data-shadow="" fill="#212e48">
        <ellipse cx="128" cy="227" rx={radius} ry="9" opacity=".17" />
        <ellipse cx="128" cy="227" rx={radius * 0.7} ry="5" opacity=".21" />
      </g>
      {kind === 'milk071' && (
        <g data-retire-drawer="" opacity="0" stroke="#212e48" strokeWidth="3" strokeLinejoin="round">
          <path fill="#bc7857" d="M139 194h84v34h-84z" />
          <path fill="#ecbd89" d="M136 190h90v11h-90zM144 229l-12-14h98l-11 14z" />
          <rect x="132" y="213" width="98" height="22" rx="4" fill="#efc399" />
          <path d="M173 222h16" strokeLinecap="round" />
        </g>
      )}
      <g data-body="">
        <g
          key={actor}
          data-sprite={actor}
          data-frame="idle"
          data-bell-slots={kind === 'lastBell' ? (state?.dawn?.slots ?? 0) : undefined}
        >
          {(kind === 'student' || kind === 'pe') && (
            <defs>
              <clipPath id={clip} data-grip="">
                <path d="M0 0H256V256H0Z" />
              </clipPath>
            </defs>
          )}
          {faculty && (
            <defs>
              <clipPath id={clip}>
                <path
                  d={
                    kind === 'music'
                      ? 'M0 0H256V256H0V82H86L90 78 67 42 0 42Z'
                      : 'M0 0H256V256H0V75H95L92 50 0 50Z'
                  }
                />
              </clipPath>
            </defs>
          )}
          <g data-art="" clipPath={faculty ? 'url(#' + clip + ')' : undefined}>
            <Frame actor={actor} />
          </g>
          {kind === 'student' && <Props />}
          <g stroke="#212e48" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none">
            {kind === 'lastBell' &&
              Object.entries(visual.lights).map(([pose, lights]) => (
                <g key={pose} data-bell-pose={pose} stroke="none" fill={visual.lightColor}>
                  {lights.map(([cx, cy], i) => (
                    <circle
                      key={i}
                      cx={cx}
                      cy={cy}
                      r={visual.lightRadius}
                      data-on={i < (state?.dawn?.slots ?? 0)}
                    />
                  ))}
                </g>
              ))}
            {faculty && <Faculty enemy={enemy} />}
            {current && enemy && <Elite enemy={enemy} hits={current.hits} />}
            {linked && <path d="M34 117q-17 18 0 36m-10-44q-28 26 0 52" stroke="#006b82" strokeWidth="5" />}
            {kind === 'scooter' &&
              (weak || fallen ? (
                <path d="M203 132l-10 18 11-1-8 18" stroke="#7842af" strokeWidth="6" />
              ) : (
                enemy?.intent === 'charge' && <path d="M190 177l36-13-8 13 16 7-42 13Z" fill="#f98c70" />
              ))}
            {kind === 'science' &&
              Array.from({ length: enemy?.beaker ?? 0 }, (_, i) => (
                <circle key={i} cx={46 + (i % 2) * 14} cy={101 - i * 13} r={5 + i} fill="#a6e1c7" />
              ))}
            {kind === 'stand' && enemy && enemy.hp < enemy.maxHp && (
              <path d="M97 132l18 13-9 8 32 15-18-15 7-8Z" fill="#ffe261" />
            )}
            {kind === 'pollock' && !!enemy?.block && (
              <path d="M76 92q48-48 109-5" stroke="#b62032" strokeWidth={Math.min(12, 2 + enemy.block)} />
            )}
            {kind === 'teacher' && !!enemy?.note && <path d="M173 91l12-8 3 16-9-4-5 10Z" fill="#ffb15b" />}
          </g>
          {Object.entries(points).map(([name, [x, y]]) => (
            <circle key={name} data-anchor={name} cx={x} cy={y} r="0" />
          ))}
        </g>
      </g>
    </svg>
  )
}
