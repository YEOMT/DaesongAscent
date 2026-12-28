import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { useState } from 'react'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'
import { start071, blankProfile } from '../src/run'
import { applyCommand, type CombatEvent, type Command } from '../src/core'
import { setDisplayHero } from '../src/ui/catalog041'
import { defaultAudio } from '../src/audio/sound'
import { type Prefs } from '../src/app/preferences'
import { prepare076, type Case076 } from './verify076-fixtures'

// Only the test page can opt into a stepped clock. The production Battle
// component still owns targeting, command admission, playback and disposal.
const manual = new URLSearchParams(location.search).has('manual')
const queue = new Map<number, FrameRequestCallback>()
let stamp = performance.now(),
  counter = 0
if (manual) {
  performance.now = () => stamp
  window.requestAnimationFrame = (cb) => {
    queue.set(++counter, cb)
    return counter
  }
  window.cancelAnimationFrame = (id) => {
    queue.delete(id)
  }
}
const root = createRoot(document.getElementById('root')!)
const turn = () =>
  new Promise<void>((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => {
      channel.port1.close()
      channel.port2.close()
      resolve()
    }
    channel.port2.postMessage(0)
  })
const clicked = (selector: string) => {
  const node = document.querySelector<HTMLButtonElement>(selector)
  if (!node || node.disabled) throw Error('선택할 수 없는 입력 ' + selector)
  flushSync(() => node.click())
}
const click = (name: string) => clicked('[data-testid="' + name + '"]')
const card = (uid: string) => clicked('.hand [data-uid="' + uid + '"]')
const busy = () => !!document.querySelector('.battle[data-busy=true]')
type Stamp = { phase: string; shapes: number; width: number; height: number; ms: number }
function session(spec: Case076) {
  const { s, cmd } = prepare076(spec)
  const commands: Command[] = []
  const events: CombatEvent[] = []
  let state = s
  const marks: Record<string, Stamp[]> = {}
  let start = performance.now()
  const activations: string[] = []
  const contacts: { id: string; to: string; beat: string; auto: boolean; power: number }[] = []
  const conditions = new Set<string>()
  let active = new Set<string>()
  const idle = () => !busy()
  const floor = spec.duo ? 7 : 88
  const initial = {
    ...start071(11, 'verify076', blankProfile('verify')),
    floor,
    period: floor,
    rev: s.rev,
    battle: s,
  }
  function Harness() {
    const [run, update] = useState(initial)
    const [prefs, change] = useState<Prefs>({
      ...defaultAudio,
      masterMuted: true,
      speed: spec.speed ?? 1,
      shake: true,
      haptics: false,
      reduced: spec.reduced ?? false,
      hero: spec.hero ?? 'boy',
    })
    return (
      <HeroProvider prefs={prefs} change={change}>
        <Battle
          prefs={prefs}
          change={change}
          gear={null}
          home={() => {}}
          run={run}
          execute={async (command) => {
            const result = applyCommand(state, command)
            if (!result.ok) throw Error('거절된 명령 ' + result.error)
            state = result.state
            commands.push(command)
            events.push(...result.events)
            return {
              after: state,
              events: result.events,
              finish: () => update({ ...run, rev: state.rev, battle: state }),
            }
          }}
        />
      </HeroProvider>
    )
  }
  setDisplayHero(spec.hero ?? 'boy')
  document.body.dataset.reduced = String(!!spec.reduced)
  flushSync(() => root.render(<Harness />))
  const shown = document.querySelector<HTMLElement>('.battle')?.dataset.mintHero
  if (shown !== (spec.hero ?? 'boy')) throw Error('학생 외형 불일치')
  function observe() {
    const phases: string[] = []
    const live = new Set<string>()
    for (const group of document.querySelectorAll<SVGGraphicsElement>('.stage [data-attack076]')) {
      const key = group.dataset.attack076!
      const phase = group.dataset.phase ?? 'unknown'
      const { receiver, beat, origin, power, branch, paid } = group.dataset
      if (receiver && beat && phase === 'contact') {
        const identity = [key, receiver, beat, origin].join('/')
        live.add(identity)
        if (!active.has(identity))
          contacts.push({ id: key, to: receiver, beat, auto: !!origin, power: Number(power ?? 0) })
        conditions.add([key, receiver, branch, paid].join('/'))
      }
      if (key === spec.id) phases.push(phase)
      const seen = (marks[key] ??= [])
      if (seen.some((x) => x.phase === phase)) continue
      const shapes = group.querySelectorAll('path,circle,polygon,line,polyline,ellipse,rect,use').length
      if (!shapes) continue
      const { width, height } = group.getBBox()
      if (width > 0 && height > 0) {
        seen.push({
          phase,
          shapes,
          width: Math.round(width),
          height: Math.round(height),
          ms: Math.round(performance.now() - start),
        })
        activations.push(key + '-' + phase)
      }
    }
    active = live
    return phases
  }
  function frame(ms = 25) {
    if (!manual) throw Error('수동 프레임 전용')
    stamp += ms
    const list = [...queue.keys()]
    flushSync(() => {
      for (const id of list) {
        const callback = queue.get(id)
        queue.delete(id)
        callback?.(stamp)
      }
    })
    return observe()
  }
  async function drain() {
    for (let i = 0; busy() && i < 640; i++) {
      if (manual) {
        frame(spec.low ? 45 : 25)
        if (!queue.size || i % 24 === 23) await turn()
        else await Promise.resolve()
      } else {
        await new Promise(requestAnimationFrame)
        observe()
      }
    }
    if (!idle()) throw Error('재생 미종료')
  }
  async function play() {
    start = performance.now()
    if (spec.fixture === 'turn') click('end')
    else {
      card('u0')
      if (cmd) {
        if (cmd.targetUid) card(cmd.targetUid)
        else
          click(
            cmd.target ??
              (document.querySelector('[data-testid=e1][data-actionable=true]') ? 'e1' : 'student'),
          )
        if (!commands.length) {
          const choice = cmd.spend !== undefined ? 'spend-' + cmd.spend : cmd.mode
          if (choice) click(choice)
        }
      }
    }
    await Promise.resolve()
    if (!!cmd !== !!commands.length) throw Error('UI와 엔진의 승인 불일치 ' + JSON.stringify(cmd))
    if (spec.fixture !== 'turn' && cmd) {
      const c = commands[0]
      if (c.kind !== 'PLAY' || c.mode !== cmd.mode || c.spend !== cmd.spend || c.target !== cmd.target)
        throw Error('명령 불일치 ' + JSON.stringify([c, cmd]))
    }
    observe()
  }
  async function choose() {
    await drain()
    const pending = state.festival?.pending
    if (pending) {
      if (pending.kind === 'HO20') {
        if (marks.HO20?.some((x) => x.phase === 'contact')) throw Error('선택 확정 전에 명중')
        for (const uid of pending.candidates.slice(
          0,
          spec.discard ?? (spec.fixture === 'empty' ? 0 : pending.max),
        ))
          card(uid)
        click('discard-submit')
      } else card(pending.candidates[0])
      if (state.festival?.pending) throw Error('버림 미확정')
    }
  }
  async function end() {
    if (spec.fixture === 'skip') {
      if (manual) frame(50)
      click('skip')
    }
    await choose()
    await drain()
    const follow = ['refund', 'break', 'lost', 'evade', 'disrupt'].includes(spec.fixture ?? '')
    if (follow && state.phase === 'PLAYER') {
      if (spec.fixture === 'break') {
        card('u2')
        click('student')
        await drain()
      }
      click('end')
      await drain()
    }
    const clean =
      idle() &&
      !document.querySelector(
        '.stage [data-attack076],.stage [data-contact],.stage [data-flight],.stage [data-effect]',
      )
    const hits = events.flatMap((e) =>
      e.type === 'DAMAGE'
        ? [
            {
              from: e.source,
              id: e.cardId,
              to: e.target,
              cause: e.cause,
              raw: e.raw,
              damage: e.damage,
              block: e.blocked,
              dodge: e.dodged,
              disrupt: e.disrupted,
              kill: e.hpAfter === 0,
            },
          ]
        : [],
    )
    const extra = events.flatMap((e) =>
      e.type === 'ADVANCED'
        ? [e.effect + (e.amount !== undefined ? '=' + e.amount : '')]
        : e.type === 'TRIGGERED'
          ? [e.cause]
          : e.type === 'BLOCK_GAINED'
            ? ['guard=' + e.amount]
            : e.type === 'RESOURCE_CHANGED' && e.resource !== 'energy'
              ? [e.resource + '=' + e.after]
              : [],
    )
    return {
      commands,
      hits,
      extra,
      clean,
      marks,
      activations,
      contacts,
      conditions: [...conditions],
      phase: state.phase,
      poison: state.enemies.map((e) => e.poison ?? 0),
      draw: events.filter((e) => e.type === 'DRAW').length,
    }
  }
  return { play, end, frame, choose }
}
let current: ReturnType<typeof session>
const api = {
  load(spec: Case076) {
    current = session(spec)
  },
  play() {
    return current.play()
  },
  end() {
    return current.end()
  },
  choose() {
    return current.choose()
  },
  frame(ms: number) {
    return current.frame(ms)
  },
}
declare global {
  interface Window {
    verify076: typeof api
  }
}
window.verify076 = api
