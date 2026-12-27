import { hasTeacherPoses, teacherPose072 } from './poses072'
import { motion07, attack07, hit07, milkMs } from './dawn'
import { subjects as teacher06 } from '../data06/visual06.json'
import type { ActorKind } from './Actor'
import {
  atRest,
  recoil,
  sheet,
  swing,
  type ActorID,
  type FrameState,
  type Pose,
} from '../ui/mintCassette/integration/mint'
import actorData from '../ui/mintCassette/mint/actors.json'

export const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (n: number) => {
  const t = clamp(n)
  return t * t * (3 - 2 * t)
}
export const EXIT = 395
type Tool = 'book' | 'case' | 'pen' | 'pencil'
const origin = (x: number, y: number) => new DOMPoint(x, y)
const tip: Partial<Record<Pose, number[]>> = {
  idle: [174, 43],
  windup: [52, 17],
  attack: [212, 197],
  follow: [209, 195],
  guard: [201, 53],
  hurt: [155, 197],
}

/** Each rig is bound to one instance, not one enemy kind. Measure in local SVG
 * units so viewBox letterboxing and mirrored/fractional CSS scales are harmless.
 * The sheet URL and image node never change during a cut. */
export function rig(svg: SVGSVGElement) {
  const kind = svg.dataset.kind as ActorKind
  const host = svg.querySelector<SVGGElement>('[data-sprite]')!
  const id = host.dataset.sprite as ActorID
  const motion = motion07(id),
    pivot = motion?.anchorY ?? 227
  const shadow = svg.querySelector<SVGGElement>('[data-shadow]')!
  const drawer = svg.querySelector<SVGGElement>('[data-retire-drawer]')
  const viewport = host.querySelector<SVGSVGElement>('[data-crop]')!
  const art = host.querySelector<SVGGElement>('[data-art]')!
  const anchors: Record<string, SVGCircleElement> = {}
  for (const anchor of host.querySelectorAll<SVGCircleElement>('[data-anchor]'))
    anchors[anchor.dataset.anchor!] = anchor
  const clip = host.querySelector<SVGClipPathElement>('[data-grip]')
  const props = Array.from(host.querySelectorAll<SVGGElement>('[data-prop]'))
  const girl = id === 'girl',
    student = kind === 'student'
  const pen = girl ? 'pencil' : 'pen'
  let tool: Tool = pen
  svg.dataset.playing = ''
  function at(key: string) {
    const node = anchors[key]
    return origin(node.cx.baseVal.value, node.cy.baseVal.value).matrixTransform(node.getScreenCTM()!)
  }
  function place(key: string, x: number, y: number) {
    anchors[key].setAttribute('cx', String(x))
    anchors[key].setAttribute('cy', String(y))
  }
  function frame(pose: Pose) {
    if (host.dataset.frame !== pose) {
      const { src, dst } = sheet(id, pose)
      viewport.setAttribute('viewBox', src.join(' '))
      ;['x', 'y', 'width', 'height'].forEach((attr, i) => viewport.setAttribute(attr, String(dst[i])))
      host.dataset.frame = pose
    }
    if (student) {
      const [x, y] = girl
        ? tip[pose]!
        : pose === 'attack'
          ? [229, 102]
          : pose === 'hurt'
            ? [138, 193]
            : [186, 189]
      place('emit', x, y)
      place('second', x, y)
    }
  }
  function hold(name: Tool, pose: Pose) {
    tool = name
    if (!clip) return
    if (id === 'pe') {
      art.removeAttribute('clip-path')
      return
    }
    if (!student) return
    svg.dataset.tool = name
    art.removeAttribute('clip-path')
    for (const prop of props) {
      if (prop.dataset.prop !== name) {
        prop.setAttribute('display', 'none')
        continue
      }
      const striking = pose === 'attack'
      const [x, y] = girl ? (striking ? [158, 147] : [146, 103]) : striking ? [177, 106] : [148, 151]
      // The pencil in the guard pose points up; in the attack pose it points down.
      const edge = girl
        ? striking
          ? 'M0 0H256V139H169L157 151 209 201H256V256H0Z'
          : 'M0 0H157V91H256V256H0Z'
        : striking
          ? 'M0 0H179V121H256V256H0Z'
          : 'M0 0H256V148H153L147 154 181 192H256V256H0Z'
      clip.firstElementChild!.setAttribute('d', edge)
      art.setAttribute('clip-path', 'url(#' + clip.id + ')')
      prop.removeAttribute('display')
      prop.setAttribute(
        'transform',
        'translate(' + x + ' ' + y + ') rotate(' + (name === 'book' ? -5 : girl ? 12 : 0) + ')',
      )
      place(name, x + (name === 'case' ? 44 : 33), y + (name === 'case' && girl ? 9 : -3))
    }
  }
  function sample(f: FrameState, pose: string, expression: string, held: Tool = pen) {
    svg.dataset.pose = pose
    svg.dataset.expression = expression
    frame(f.pose)
    hold(held, f.pose)
    host.setAttribute(
      'transform',
      `translate(${f.x} ${f.y}) translate(128 ${pivot}) rotate(${f.rotate}) scale(${f.sx} ${f.sy}) translate(-128 -${pivot})`,
    )
    shadow.setAttribute(
      'transform',
      `translate(${f.x} 0) translate(128 227) scale(${f.sx * (1 - clamp(-f.y / 150) * 0.35)} 1) translate(-128 -227)`,
    )
    host.style.opacity = String(f.opacity)
    const teacher = motion || id === 'music' || id === 'korean' || id === 'math' || id === 'art'
    shadow.style.opacity = String(teacher && pose === 'death' ? f.opacity * f.opacity : f.opacity)
  }
  function reset() {
    if (drawer) drawer.style.opacity = '0'
    if (id === 'lastBell') delete svg.dataset.resonating
    if (svg.dataset.pose) {
      frame('idle')
      hold(pen, 'idle')
      host.removeAttribute('transform')
      shadow.removeAttribute('transform')
      host.style.removeProperty('opacity')
      shadow.style.removeProperty('opacity')
      delete svg.dataset.pose
      delete svg.dataset.expression
      delete svg.dataset.tool
    }
    svg.style.removeProperty('translate')
    svg.style.removeProperty('opacity')
  }
  function dispose() {
    reset()
    delete svg.dataset.playing
  }
  function brace(age: number, reduced: boolean) {
    const f = atRest()
    if (girl || hasTeacherPoses(id)) f.pose = 'guard'
    const press = reduced ? 0 : ease((age + 45) / 45) * (1 - ease((age - 42) / 92))
    f.x = (student ? -6 : 4) * press
    f.sy -= 0.055 * press
    f.rotate = (student ? -3 : 2) * press
    sample(f, 'brace', 'brace', 'book')
  }
  function dodge(age: number, reduced: boolean) {
    const f = atRest()
    const move = reduced ? 0 : ease((age + 45) / 45) * (1 - ease(age / 128))
    f.x = (student ? -34 : 32) * move
    f.y = -9 * Math.sin(move * Math.PI)
    f.rotate = -5 * move
    sample(f, 'dodge', 'focus')
  }
  // The gym sheet contains the volleyball. It leaves the hand only once:
  // crop the detached ball out of the batting pose for the flight interval.
  function serve(drop = false) {
    if (id !== 'pe' || !clip) return
    if (drop) sample({ ...atRest(), pose: 'attack' }, 'cancel', 'brace')
    else frame('attack')
    clip.firstElementChild!.setAttribute('d', 'M0 0H256V256H0V109.705H48.918V63.23H0Z')
    art.setAttribute('clip-path', 'url(#' + clip.id + ')')
  }
  function attack(
    ms: number,
    impact: number,
    end: number,
    pause: number,
    reduced: boolean,
    move: string,
    reach?: DOMPoint,
    pulse = 0,
  ) {
    if (motion) {
      const f = attack07(id, motion, ms, impact, pulse, reduced)
      if (id === 'homeEc') f.pose = teacherPose072(ms, impact, end, reduced, motion)
      const milk = id === 'milk071'
      const fold = milk && move === 'milkFold'
      if (fold) {
        f.pose = 'idle'
        if (!reduced) {
          const t = ease(ms / impact) * (1 - ease((ms - impact - 38) / (motion.recoverMs - impact - 38)))
          f.sy = 1 - 0.32 * t
          f.sx = 1 + 0.16 * t
        }
      }
      sample(f, fold ? 'brace' : 'attack', fold ? 'brace' : 'focus')
      if (milk && move === 'milkKick' && reach && !reduced && f.pose === 'attack') {
        const inverse = svg.getScreenCTM()!.inverse()
        const toe = at('emit').matrixTransform(inverse)
        const dest = reach.matrixTransform(inverse)
        const lunge =
          ease((ms - impact + 85) / 85) * (1 - ease((ms - impact - 10) / 136)) * (1 - pulse * 0.48)
        f.x += (dest.x - toe.x) * lunge
        f.y += (dest.y - toe.y) * lunge
        sample(f, 'attack', 'focus')
      }
      return
    }
    const guard = move === 'BA02'
    const melee = student && (move === 'BA01' || move === 'BA03')
    const direct = reach && (melee || ['taxi', 'paper', 'candy', 'scooter', 'cleat'].includes(id))
    const physical = !!direct && !reduced
    const age = ms - impact
    const sampleTime = age <= 0 ? ms : impact + Math.max(0, age - pause)
    // A KO extends the receiving animation only. Do not stretch the attacker.
    const timing = id === 'math' ? teacher06.MA : id === 'art' ? teacher06.AR : undefined
    const rest = Math.min(end, timing?.returnMs ?? (impact === 190 ? 520 : 240)) - pause
    const f = swing(id, sampleTime, impact, rest, physical ? 0 : student ? 8 : -12, reduced)
    const p = reduced
      ? 0
      : ease((ms / impact - 0.35) / 0.65) *
        (1 - ease((Math.max(0, age - pause) / (rest - impact) - 0.21) / 0.76))
    const w = reduced ? 0 : Math.sin(Math.PI * clamp(ms / (impact === 190 ? 90 : 55)))
    const held = ms >= end - 23 ? pen : guard ? 'book' : move === 'BA03' ? 'case' : pen
    if (ms === 0) f.pose = 'idle'
    if (student && !melee) {
      // Subject effects and blocks are cast in place, never a second pen stab.
      f.pose = girl && ms > 0 && (age < 0 || sampleTime < rest * 0.87) ? 'guard' : 'idle'
      f.x = guard ? -5 * p : 4 * p
      f.sy -= 0.034 * p
      f.rotate = (guard ? -3 : 2) * p
    } else if (reduced && age >= 0 && age < 70) f.pose = 'attack'
    if (!reduced) {
      f.sy -= 0.045 * pulse
      f.rotate += (student ? -2 : 2) * pulse
      if (physical) f.x = (student ? -6 : 6) * w
      if (id === 'taxi' && !reach) {
        f.x = f.y = f.rotate = 0
        f.pose = 'idle'
      }
      if (id === 'textbook') {
        f.rotate += -9 * p
        f.sx += 0.12 * p
        f.sy -= 0.07 * w
      }
      if (id === 'scooter' || id === 'cleat') {
        f.rotate += (move === 'weakRush' ? -2 : 9) * w
        f.sy -= 0.07 * p
      }
      if (id === 'speaker') {
        f.sx += 0.15 * p
        f.sy -= 0.09 * p
      }
      if (id === 'pe') {
        f.y -= move === 'jump' ? 22 * p : move === 'spike' ? 19 * w : 0
        f.sy -= move === 'land' ? 0.12 * p : 0
      }
      if (id === 'technology') f.rotate -= 8 * p
      if (id === 'paper' || id === 'tornBook') f.rotate += 5 * w
      if (id === 'chalk' || id === 'broom') f.rotate += 9 * w - 8 * p
      if (id === 'piece' || id === 'hornet') f.y -= 12 * w
      if (id === 'pollock' || id === 'candy') {
        f.sx += 0.1 * p
        f.sy += move === 'balloon' ? 0.13 * p : -0.1 * p
      }
      if (id === 'sign' || id === 'comic') f.rotate = 9 * w - 10 * p
      if (id === 'senior' || id === 'hustler') f.rotate = 3 * w - 4 * p
      if (id === 'korean' || id === 'music') {
        // Hold a single attack drawing across repeated contacts. The little
        // rebound hinges at the wrist, without scaling the figure.
        const red = id === 'korean'
        f.sx = f.sy = 1
        f.rotate = (red ? 4 : 2.8) * w - (red ? 3 : 1.5) * p + 2.6 * pulse
        f.x += (red ? -8 : -2) * p + 3 * pulse
        f.y -= red ? 3 * w : 2 * pulse
      }
      if (id === 'teacher' || id === 'science') f.rotate = 2 * w - 4 * p
    }
    if (timing && impact === timing.contactMs) {
      const { anticipationMs, returnMs } = timing
      f.pose = ms >= anticipationMs && ms < returnMs - 58 ? 'attack' : 'idle'
      f.sx = f.sy = 1
      if (!reduced) {
        const gather = Math.sin(Math.PI * clamp(ms / anticipationMs))
        const swing =
          ease((ms - anticipationMs) / (impact - anticipationMs)) *
          (1 - ease((ms - impact - pause) / (rest - impact)))
        const angle = id === 'math' ? 2.3 : 3.5
        f.rotate = angle * (gather - swing) + pulse * 1.4
        f.x = 3 * gather - (id === 'math' ? 6 : 11) * swing
        f.y = -1.5 * gather + 1.5 * pulse
      }
    }
    if (id === 'teacher' || id === 'pe') {
      f.pose = teacherPose072(ms, impact, end, reduced)
      // Jumping or bracing without a live target must not leave a ball in midair.
      if (id === 'pe' && !reach && f.pose !== 'idle') f.pose = reduced ? 'idle' : 'windup'
    }
    if (girl && held === 'case' && f.pose !== 'attack') f.pose = 'guard'
    sample(f, 'attack', 'focus', held)
    if (physical && reach && p) {
      const inverse = svg.getScreenCTM()!.inverse()
      const a = at(held === 'case' ? 'case' : 'emit').matrixTransform(inverse),
        b = reach.matrixTransform(inverse)
      // Compensate for the actual tool tip, not the centre of the sheet.
      // A diagonal slash crosses the receiver on its way down to the floor.
      f.x += (b.x - a.x - (student ? 36 : 0)) * p
      const dy = b.y - a.y
      f.y += (student ? Math.min(5, Math.max(-9, dy)) : dy) * p
      sample(f, 'attack', 'focus', held)
    }
  }
  function deploy(age: number, reduced: boolean) {
    if (age < 0 || age >= 124 || reduced) return
    const f = atRest()
    f.pose = 'attack'
    f.sy = 0.72 + 0.28 * ease(age / 55)
    sample(f, 'deploy', 'focus')
  }
  function hit(age: number, fatal: boolean, reduced: boolean, pause: number) {
    // The milk carton lands on both feet before the drawer closes.
    if (motion) {
      if (id === 'milk071' && !fatal && age >= milkMs.hurt) return
      if (drawer && fatal && !reduced) {
        const t = clamp((age - milkMs.hurt) / milkMs.exit)
        drawer.style.opacity = String(ease(t / 0.25) * (1 - ease((t - 0.85) / 0.15)))
      }
      if (id === 'lastBell' && fatal) svg.dataset.resonating = ''
      sample(hit07(id, motion, age, fatal, reduced), fatal ? 'death' : 'hit', fatal ? 'defeat' : 'hurtFace')
      return
    }
    const elapsed = fatal ? age : Math.max(0, age - pause)
    const f = recoil(id, elapsed, fatal, reduced, EXIT)
    if (reduced) f.pose = 'hurt'
    else if (id === 'music' || id === 'korean' || id === 'math' || id === 'art') {
      const path = clamp((elapsed - 45) / EXIT)
      const fall = ease(elapsed / 35) * (1 - ease((elapsed - 62) / 115))
      f.sx = f.sy = 1
      f.rotate = 3.4 * fall
      if (fatal && path > 0.22) {
        const step = ease((path - 0.22) / 0.78)
        f.pose = 'idle'
        f.rotate = (id === 'korean' ? -9 : 2.7) * Math.sin(Math.PI * step)
        f.y = -4 * Math.sin(Math.PI * step)
      }
    }
    sample(f, fatal ? 'death' : 'hit', fatal ? 'defeat' : 'hurtFace')
  }
  return {
    attack,
    deploy,
    serve,
    hit,
    dodge,
    brace,
    reset,
    dispose,
    kind,
    id,
    exit: actorData[id].exit,
    shake(dx: number) {
      svg.style.translate = dx + 'px 0'
    },
    resonate() {
      svg.dataset.resonating = ''
    },
    retire() {
      svg.style.opacity = '0'
    },
    emit: (second = false) => at(tool === 'case' || tool === 'book' ? tool : second ? 'second' : 'emit'),
    unit: () => Math.hypot(svg.getScreenCTM()!.a, svg.getScreenCTM()!.b),
    hurt: () => at('hurt'),
    guard: () => at('guard'),
    note: () => at('note'),
    foot: () => at('foot'),
    label: (index: number) =>
      origin(student ? 16 : 225, (kind === 'stand' ? 127 : 103) + (index % 2 ? 0 : 53)).matrixTransform(
        svg.getScreenCTM()!,
      ),
  }
}
export type Rig = ReturnType<typeof rig>
