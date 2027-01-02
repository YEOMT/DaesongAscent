import { wall094 } from '../content/wall094'
import { Wall094 } from './Wall094'
import visual from '../data07/visual07.json'
import { DawnFlash, dawnAttributes } from './rework7Dawn'
import { motion07 } from './dawn'
import './bell.css'
import './rework7Dawn.css'
import { useId } from 'react'
import inkR4 from './inkR4.json'
import { history as historyInk } from './ink073.json'
import { Faculty, Elite } from './Faculty'
import { currentIntent, isAscentRuleset, plan, type CombatState, type EnemyId } from '../core'
import { useHero } from '../ui/mintCassette/Hero'
import { anchors } from '../ui/mintCassette/integration/draw'
import { heroKey, sheet, wallSheet, type ActorID } from '../ui/mintCassette/integration/mint'
import { mintURL } from '../ui/mintCassette/integration/assets'

export type ActorKind = 'student' | EnemyId

/** The atlas is shared. Each instance clips its own tightly packed rectangle.
 * Only the viewport (never the image URL) is changed by the rig. */
function Frame({ actor, encounter }: { actor: ActorID; encounter?: string }) {
  const { src, dst, size, path } = sheet(actor, 'idle', encounter)
  const inkId = useId()
  const ink =
    actor === 'teacher' && path === 'actors/englishR4.png'
      ? inkR4.teacher
      : actor === 'homeEc' && path === 'actors/homeEcR4.png'
        ? inkR4.homeEc
        : actor === 'pe' && path === 'actors/peR4.png'
          ? inkR4.pe
          : actor === 'history' && path === 'actors/historyR4.png'
            ? historyInk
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

export function Portrait({
  actor,
  className,
  encounter,
}: {
  actor: ActorID
  className?: string
  encounter?: string
}) {
  const {
    dst: [x, y, w, h],
  } = sheet(actor, 'idle', encounter)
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
      <Frame actor={actor} encounter={encounter} />
    </svg>
  )
}

// The pen/pencil is part of the sheet. When switching tools, clip only the
// protruding tip, leaving the original hand in front of its sleeve.
function Props({ girl }: { girl: boolean }) {
  return (
    <g data-props="" stroke="#212e48" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
      <g data-prop="case" display="none">
        <path d="M-17-14Q-24-12-22 4L-19 13 38 13Q49 8 44-10L40-14Z" fill="#f98c70" />
        <path d="M-22 3H39L41-10H-21" strokeWidth="2" fill="#ffb6a5" />
        <path d="M-10-9V-3M-21 6H40" strokeWidth="2" />
        <path d="M3-2H13" stroke="#fff6e0" strokeWidth="4" />
        <path d="M28-9V10" strokeWidth="2" stroke="#b62032" />
      </g>
      <g data-prop="hammer" display="none">
        <path d="M-14-5H58V5H-14Q-20 0-14-5Z" fill="#dc9d60" />
        <path d="M7-4H38V4H7M13-4L16 4M22-4L25 4" strokeWidth="2" fill="#ffcf90" />
        <path d="M39-8L31-22Q47-26 64-16L66 14H39Z" fill="#397575" />
        <path d="M40-8H65L67 13H40Z" fill="#7cc8bf" strokeWidth="2" />
        <path d="M34 10H70V23Q53 27 34 23Z" fill="#ffe1a8" />
        <circle cx="52" cy="0" r="5.5" fill="#fff6e0" />
        <path d="M40 15H61M38-18L51-15" stroke="#fffef9" strokeWidth="2.5" />
      </g>
      <g data-prop="lunch" display="none">
        <path d="M-16-13H44V13Q44 19 38 19H-11Q-16 19-16 13Z" fill="#76cbb3" />
        <path d="M-18-6V-15Q-18-20-12-20H38Q46-20 46-13V-6Z" fill="#ffd9b3" />
        <path d="M8-20H20V19H8Z" fill="#f98c70" />
        <path d="M-10-14H2M26-14H36" stroke="#fffef9" />
      </g>
      <g data-prop="kick" display="none">
        <path
          d={girl ? 'M-2-7L63-6L68 9L-1 12' : 'M-19-11L5-20L61-13L61 13L-4 15'}
          fill={girl ? '#403952' : '#2d3c59'}
        />
        <path d="M54-10L63-10L68-6L78-15Q84-22 90-17L92 11Q76 17 58 11Z" fill="#fff6e0" />
        <path d="M85-16Q91-23 94-16V11L87 12Z" fill="#ffa67d" />
        <path d="M65-6L71 0M69-9L75-4M59 1L67 10" fill="none" strokeWidth="2" />
      </g>
      <g data-prop="book" display="none">
        <g data-cover="">
          <path d="M-12-27L-43-36Q-49-37-49-29L-45 24L-8 34Z" fill="#68b3a8" />
          <path d="M-12-26L-39-30L-35 18L-8 30Z" fill="#fff6e0" strokeWidth="2" />
          <path d="M-32-19L-20-17M-31-11L-18-8M-30-3L-22-1" strokeWidth="2" />
        </g>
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
  const encounter = state?.config.encounter
  const enemy = state?.enemies.find((e) => e.instanceId === id)
  const wall = enemy && encounter && wall094(encounter) ? encounter : undefined
  const ascent = isAscentRuleset(state?.ruleset)
  const current = ascent && state && enemy?.intent && enemy.hp ? currentIntent(state, enemy) : undefined
  const action = !ascent && state && enemy?.intent && enemy.hp ? plan(state, enemy) : undefined
  const ready =
    current?.heavy ??
    (!!action &&
      !action.cancelled &&
      (action.hits.some((n) => n >= 20) || ['spike', 'rush', 'echo'].includes(action.move ?? '')))
  const faculty = enemy && kind === 'korean'
  const weak = enemy?.intent === 'weakRush' || (enemy?.intent === 'charge' && action?.next === 10)
  const linked = enemy?.intent === 'echo' && ready
  const fallen = enemy?.intent === 'fall'
  const base = sheet(actor, 'idle', encounter)
  const replaced = wallSheet(actor, encounter)
  const radius = kind === 'piece' ? 40 : Math.min(84, base.dst[2] * 0.49)
  const points: Record<string, number[]> = {
    ...anchors(actor, encounter),
    top: [128, 10],
    foot: [128, motion07(actor)?.anchorY ?? 227],
  }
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
          key={base.path + ':' + actor}
          data-sprite={actor}
          data-encounter={encounter}
          {...dawnAttributes(state, actor)}
          data-frame="idle"
          data-bell-slots={kind === 'lastBell' ? (state?.dawn?.slots ?? 0) : undefined}
        >
          {(kind === 'student' || kind === 'pe') && (
            <defs>
              <clipPath id={clip} data-grip="">
                <path clipRule="evenodd" d="M0 0H256V256H0Z" />
              </clipPath>
              {actor === 'boy' && (
                <clipPath id={clip + '-palm'} data-palm="">
                  <path clipRule="evenodd" d="M0 0H256V256H0Z" />
                </clipPath>
              )}
            </defs>
          )}
          {faculty && (
            <defs>
              <clipPath id={clip}>
                <path d="M0 0H256V256H0V75H95L92 50 0 50Z" />
              </clipPath>
            </defs>
          )}
          {actor === 'boy' && (
            <g
              data-repair=""
              stroke="#181c30"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* The pen crosses the waist during preparation and the knee
                  during recovery. These repairs sit behind the fingers. */}
              <g display="none" data-under="windup">
                <path d="M60 116L72 119L74 132L60 133Z" fill="#bc976f" />
                <path d="M83 121L114 124L117 130L117 138L97 138L76 144L75 137Z" fill="#f7ead0" />
                <path d="M97 138L110 134L116 128L116 141L95 142Z" fill="#293550" stroke="none" />
              </g>
              <g display="none" data-under="follow">
                <path
                  d="M113 154L118 146L134 155L129 168Z M136 170L146 162Q152 166 158 181L168 199L158 204L140 187Z"
                  fill="#303b58"
                />
                <path
                  d="M117 155L131 168L129 161L120 152Z M145 174L158 190L166 195L156 194L143 184Z"
                  stroke="none"
                  fill="#242e48"
                />
              </g>
              <path
                display="none"
                data-under="kick"
                d="M97 163L107 145L119 146L130 155L120 172L111 169L105 168Z"
                fill="#2c3856"
              />
            </g>
          )}
          <g data-art="" clipPath={faculty ? 'url(#' + clip + ')' : undefined}>
            {(!wall || replaced || wall === 'CAM94' || actor === 'senior') && (
              <Frame actor={actor} encounter={encounter} />
            )}
            {wall && !replaced && enemy && <Wall094 encounter={wall} e={enemy} />}
          </g>
          <DawnFlash state={state} actor={actor} />
          {kind === 'student' && <Props girl={actor === 'girl'} />}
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
            {kind === 'science' && !!enemy?.beaker && (
              <g data-reagent="" transform={'translate(' + points.emit.join(' ') + ')'}>
                {Array.from({ length: enemy.beaker }, (_, i) => (
                  <circle key={i} cx={-9 - (i % 2) * 9} cy={-7 - i * 11} r={4 + i} fill="#a6e1c7" />
                ))}
              </g>
            )}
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
