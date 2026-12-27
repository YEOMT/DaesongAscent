import { createRoot } from 'react-dom/client'
import { useLayoutEffect, useRef } from 'react'
import type { Prefs } from '../../app/preferences'
import { is071, isPageRun, type RunState, type RunAction, type PageRun, type Room05 } from '../../run/types'
import { playSfx } from '../../audio/sound'
import { Prop071, Picture071, Changes071, hasProp, type Side, type SceneId } from './Note071'
import { mintURL } from '../mintCassette/integration/assets'
import { sheet } from '../mintCassette/integration/mint'
import direction from '../../data071/direction071.json'
import { personalize } from './staging071'

const [, peak, returnAt, end] = direction.beatMs
type Move = keyof typeof direction.peak
const effects: Record<Move, string> = {
  wave: 'ring',
  settle: 'puff',
  flip: 'paper',
  tap: 'pop',
  shake: 'puff',
  dip: 'ring',
  slide: 'paper',
  spin: 'zap',
  hop: 'pop',
  sway: 'ring',
  stash: 'puff',
  kick: 'kick',
}
type Pos = { x: number; y: number }
type Cue = {
  id?: SceneId
  icon?: string
  side?: Side
  flags?: string[]
  move?: Move
  from: Pos
  center: Pos
  gain: NonNullable<Room05['gain']>
  delivery: boolean
  seq: string
  prefs: Pick<Prefs, 'speed' | 'reduced'>
}
function visitor(id?: SceneId) {
  return id === 'E83' ? 'milk071' : id === 'E92' ? 'cat071' : id === 'E96' ? 'clock071' : undefined
}
// These guests are drawn from the atlas using the original uneven crops.
// Neither of the two visitors has an encounter of its own.
function Guest({ actor }: { actor: NonNullable<ReturnType<typeof visitor>> }) {
  return (
    <svg aria-hidden="true" className="guest071" data-visitor={actor} viewBox="0 40 256 195">
      {(['idle', 'attack', 'hurt'] as const).map((pose) => {
        const { src, dst, path, size } = sheet(actor, pose)
        return (
          <svg
            key={pose}
            data-pose={pose}
            viewBox={src.join(' ')}
            overflow="hidden"
            preserveAspectRatio="none"
            x={dst[0]}
            y={dst[1]}
            width={dst[2]}
            height={dst[3]}
          >
            <image href={mintURL(path)} width={size[0]} height={size[1]} />
          </svg>
        )
      })}
    </svg>
  )
}
function center(node: Element | null, fallback: Pos = { x: innerWidth / 2, y: innerHeight / 2 }) {
  if (!node) return fallback
  const rect = node.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}
function sound(c: Cue) {
  if (c.delivery && !c.move) return
  playSfx(
    c.gain.relic ? 'guard.gain' : c.gain.won ? 'clip.open' : c.move === 'kick' ? 'launch.PE' : 'launch.paper',
    c.seq,
    0.68,
  )
}
const targets: Record<string, string> = {
  hp: '.book05 header > span:first-of-type',
  won: '[data-testid="balance"]',
  relic: '.book05 header [aria-label="유물"]',
  card: '[data-testid="run-deck"]',
  block: '.player [data-block-icon]',
  hand: '.hand',
  focus: '.energy',
}

function play(stage: HTMLElement, c: Cue) {
  const speed = c.prefs.speed || 1
  function tween(node: Element | null, frames: Keyframe[], duration = end, delay = 0) {
    return node?.animate(frames, {
      duration: duration / speed,
      delay: delay / speed,
      easing: 'ease-in-out',
      fill: 'both',
    })
  }
  function one(selector: string) {
    return stage.querySelector(selector)
  }
  const action = one('.action071')
  const motion = c.move
  if (motion) {
    const [x, y, r, z] = direction.peak[motion]
    const shift = (p: number) =>
      'translate(' + x * p + 'px,' + y * p + 'px) rotate(' + r * p + 'deg) scale(' + (1 + (z - 1) * p) + ')'
    const prop = one('.prop071')
    tween(prop, [
      { transform: 'none', offset: 0 },
      { transform: shift(1), offset: peak / end },
      { transform: shift(-0.4), offset: returnAt / end },
      { transform: 'none', offset: 1 },
    ])
    tween(
      action,
      [
        {
          transform: 'translate(' + (c.from.x - c.center.x) + 'px,' + (c.from.y - c.center.y) + 'px)',
          opacity: 1,
        },
        { transform: 'translate(0,0) scale(.98)', opacity: 1 },
      ],
      peak,
    )
    tween(
      one('.action071 .ink071'),
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(1.12)', opacity: 0 },
      ],
      returnAt - peak,
      peak,
    )
    tween(
      one('.spark071'),
      [
        { opacity: 0, transform: 'scale(.45)' },
        { opacity: 1, transform: 'scale(.9)' },
        { opacity: 0, transform: 'scale(1.2)' },
      ],
      returnAt - peak,
      peak,
    )
    if (c.id && c.side) personalize(stage, c.id, c.side, tween)
  }
  stage.querySelectorAll<HTMLElement>('[data-change071]').forEach((n) => {
    const dest = document.querySelector(targets[n.dataset.change071!])
    if (!dest || (!c.delivery && ['block', 'hand', 'focus'].includes(n.dataset.change071!))) return
    const p = center(n),
      q = center(dest)
    tween(
      n, // fly toward the real current HUD slot
      [
        { opacity: 1, transform: 'none' },
        {
          opacity: 1,
          transform:
            'translate(' + (q.x - p.x) * 0.52 + 'px,' + ((q.y - p.y) * 0.52 - 33) + 'px) scale(1.15)',
        },
        { opacity: 0, transform: 'translate(' + (q.x - p.x) + 'px,' + (q.y - p.y) + 'px) scale(.55)' },
      ],
      c.delivery || !c.move ? end : end - returnAt,
      c.delivery || !c.move ? 0 : returnAt,
    )
  })
}

function Layer({ cue: c, remove }: { cue: Cue; remove: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const actor = visitor(c.id)
  useLayoutEffect(() => {
    const stage = ref.current!
    const speed = c.prefs.speed || 1
    play(stage, c)
    const soundTimer = window.setTimeout(() => sound(c), c.move ? peak / speed : 0)
    const timeout = window.setTimeout(remove, end / speed)
    return () => {
      clearTimeout(soundTimer)
      clearTimeout(timeout)
    }
  }, [c, remove])
  return (
    <div
      className="stage071"
      ref={ref}
      style={
        {
          left: c.center.x,
          top: c.center.y,
          '--duration071': end / (c.prefs.speed || 1) + 'ms',
        } as React.CSSProperties
      }
    >
      {c.id && <Prop071 id={c.id} flags={c.flags} />}
      {c.id === 'E81' && c.side === 'B' && (
        <span className="drawer071">
          <Prop071 id="E82" />
        </span>
      )}
      {c.id && c.side && (
        <span className="after071">
          <Prop071 id={c.id} flags={c.flags} choice={c.side} />
        </span>
      )}
      {actor && <Guest actor={actor} />}
      {c.icon && (
        <span className="action071">
          <Picture071 icon={c.icon} />
        </span>
      )}
      {c.move && <img className="spark071" alt="" src={mintURL('vfx/' + effects[c.move] + '071.svg')} />}
      <Changes071 gain={c.gain} />
    </div>
  )
}
let stop: (() => void) | undefined
// The caller invokes this *after* the save succeeds. The layer is detached
// from navigation: no callback here awards anything or advances the run.
export function playStory071(before: RunState, after: RunState, action: RunAction, prefs: Prefs) {
  if (!isPageRun(before) || !isPageRun(after)) return
  stop?.()
  const r = before.room
  const event = before.phase === 'SCHOOL' && r?.kind === 'event' && action.kind === 'SCHOOL'
  const side =
    event && r.step === 'choose' && (action.action === 'A' || action.action === 'B')
      ? action.action
      : undefined
  const id = side && hasProp(r?.eventId) ? r.eventId : undefined
  const arrival = is071(before) && before.phase !== 'BATTLE' && after.phase === 'BATTLE'
  const award = after.phase === 'SCHOOL' && after.room?.step === 'award'
  const victory = before.phase === 'BATTLE' && award && after.room?.eventId === 'E83'
  // A saved receipt accumulates all rewards. Animate only new changes, so
  // declining a card can't replay the relic that arrived with the offer.
  const gain =
    after.phase === 'SCHOOL' && (event || victory) && after.room?.gain
      ? (Object.fromEntries(
          Object.entries(after.room.gain).filter(
            ([key, value]) => value !== r?.gain?.[key as keyof Cue['gain']],
          ),
        ) as Cue['gain'])
      : {}
  const delivery =
    arrival && !!(before.pendingEffects.hand || before.pendingEffects.block || before.pendingEffects.energy)
  if (!side && !delivery && !Object.keys(gain).length) return
  const note = document.querySelector('.event05')
  const prop = note?.querySelector('.prop071') ?? null
  const source = note?.querySelector('[data-choice071="' + side + '"]') ?? null
  const move = side && id ? (direction.actions[id][side] as Move) : side ? 'tap' : undefined
  const cue: Cue = {
    side,
    id,
    flags: r?.flags,
    icon: side ? r?.eventId + '-' + side : undefined,
    move,
    from: center(source),
    center: center(prop ?? note),
    prefs,
    seq: 'story/' + before.runId + '/' + before.visitId + '/' + before.rev,
    delivery,
    gain:
      delivery && is071(before)
        ? {
            hand: before.pendingEffects.hand,
            block: before.pendingEffects.block,
            focus: before.pendingEffects.energy,
          }
        : gain,
  }
  if (victory) {
    arrivalCue = { key: arrivalKey(after), cue }
    return
  }
  if (side && source) guardRepeat(source)
  showStory(cue)
}

// Combat publishes its saved state only once the exit pose has finished.
// An award loaded directly from disk has no pending visual or audio cue.
const arrivalKey = (s: PageRun) => [s.runId, s.visitId, s.rev].join('/')
let arrivalCue: { key: string; cue: Cue } | undefined
export function useStoryArrival071(s: PageRun) {
  useLayoutEffect(() => {
    if (s.phase !== 'SCHOOL' || s.room?.step !== 'award' || arrivalCue?.key !== arrivalKey(s)) return
    const { cue } = arrivalCue
    arrivalCue = undefined
    showStory(cue)
  }, [s])
}

function guardRepeat(source: Element) {
  const b = source.getBoundingClientRect()
  const once = (e: MouseEvent) => {
    if (!e.detail || e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      return
    if (e.target instanceof Element && e.target.closest('[data-testid=leave]')) return
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  window.addEventListener('click', once, { once: true, capture: true })
  window.setTimeout(() => window.removeEventListener('click', once, true), 215)
}

function showStory(cue: Cue) {
  const { prefs, move, delivery } = cue
  if (!prefs.speed || prefs.reduced) {
    sound(cue)
    return
  }
  const host = document.createElement('div')
  host.className = 'story071'
  host.setAttribute('aria-hidden', 'true')
  host.inert = true
  if (move) host.dataset.move = move
  if (!delivery) host.dataset.gain = 'true'
  document.body.append(host)
  const root = createRoot(host)
  const remove = () => {
    if (!host.isConnected) return
    root.unmount()
    host.remove()
    window.removeEventListener('pointerdown', remove, true)
    window.removeEventListener('keydown', remove, true)
    if (stop === remove) stop = undefined
  }
  stop = remove
  window.addEventListener('pointerdown', remove, true)
  window.addEventListener('keydown', remove, true)
  root.render(<Layer cue={cue} remove={remove} />)
}
