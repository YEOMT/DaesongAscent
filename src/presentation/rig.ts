import { hitFlash, knockback, type Impact } from './impactFeedback'
import { cast073, flightMs073, recoil073 } from './choreography073'
import type { Style073 } from './profiles073'
export { flightMs073 } from './choreography073'
import { hasTeacherPoses, teacherPose072 } from './poses072'
import { motion07, attack07, hit07, milkMs } from './dawn'
import { subjects as teacher06 } from '../data06/visual06.json'
import type { ActorKind } from './Actor'
import {
  atRest,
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
type Tool = 'book' | 'case' | 'pen' | 'pencil' | 'hammer' | 'lunch' | 'kick' | 'hand' | 'shoe' | 'shoulder'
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
  const cover = host.querySelector<SVGGElement>('[data-cover]')
  let tool: Tool = pen
  let angle = 0
  let spread = 0
  let pointing = false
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
    for (const prop of props) prop.setAttribute('display', 'none')
    if (name === pen) return
    const striking = pose === 'attack' || pose === 'follow'
    const raised = pose === 'windup'
    const [x, y] = girl
      ? raised
        ? [90, 55]
        : striking
          ? [158, 147]
          : [146, 103]
      : striking
        ? [177, 106]
        : [148, 151]
    // Only mask the protruding pencil or nib. Keep the original sleeve and fingers.
    const edge = girl
      ? raised
        ? 'M0 42L76 42 86 50 96 38 68 0H256V256H0Z'
        : striking
          ? 'M0 0H256V139H169L157 151 208 202H256V256H0Z'
          : 'M0 0H157V91H256V256H0Z'
      : striking
        ? 'M0 0H179V121H256V256H0Z'
        : 'M0 0H256V148H153L147 154 181 192H256V256H0Z'
    const cut =
      name !== 'kick'
        ? edge
        : girl
          ? 'M0 0H256V139H169L157 151 208 202H256V256H0V242H206V191L138 167 115 174 138 226H0Z'
          : 'M0 0H179V121H256V256H0V240H184V181L112 134 89 151 122 226H0Z'
    clip.firstElementChild!.setAttribute('d', cut)
    art.setAttribute('clip-path', 'url(#' + clip.id + ')')
    const prop = props.find((p) => p.dataset.prop === name)
    if (prop) prop.removeAttribute('display')
    if (name === 'kick') {
      const hip = girl ? 128 : 102,
        height = girl ? 170 : 151
      prop!.setAttribute('transform', `translate(${hip} ${height}) rotate(-12)`)
      place('emit', hip + 92, height - 20)
    } else if (name === 'shoe') {
      place('emit', girl ? 183 : 170, 222)
    } else if (name === 'shoulder') {
      place('emit', girl ? 151 : 143, girl ? 114 : 107)
    } else if (name === 'hand') {
      place('emit', x + 6, y + 2)
    } else {
      const tilt = name === 'hammer' ? angle : name === 'book' ? -5 : girl ? 12 : 0
      const r = (tilt * Math.PI) / 180
      prop!.setAttribute('transform', `translate(${x} ${y}) rotate(${tilt})`)
      if (name === 'book')
        cover?.setAttribute('transform', `translate(-10 0) scale(${spread} 1) translate(10 0)`)
      const dx = name === 'hammer' ? 54 : name === 'book' ? 35 : 44
      const dy = name === 'hammer' ? 24 : 0
      place('emit', x + dx * Math.cos(r) - dy * Math.sin(r), y + dy * Math.cos(r) + dx * Math.sin(r))
      if (name === 'book' || name === 'case')
        place(name, anchors.emit.cx.baseVal.value, anchors.emit.cy.baseVal.value)
    }
    place('second', anchors.emit.cx.baseVal.value, anchors.emit.cy.baseVal.value)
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
    pointing = false
    spread = angle = 0
    art.style.removeProperty('filter')
    delete svg.dataset.ink
    delete svg.dataset.style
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
  function brace(age: number, reduced: boolean, hold = 0, inkMs = 0) {
    const f = atRest()
    if (girl || hasTeacherPoses(id)) f.pose = 'guard'
    // The shield takes the hit. Do not also displace the protected actor.
    spread = reduced ? 0.45 : 0.45 * ease((age + 45) / 45) * (1 - ease((age - hold) / 96))
    if (!reduced && age >= 0 && age < inkMs) svg.dataset.ink = 'shield'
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
    style: Style073 = move === 'BA02' ? 'guard' : reach ? 'melee' : 'special',
  ) {
    svg.dataset.style = style
    pointing = id === 'principal' && !reach
    const guard = style === 'guard'
    const melee = style === 'melee'
    const physical = melee && !!reach && !reduced
    if (motion) {
      const f = attack07(id, motion, ms, impact, pulse, reduced)
      if (id === 'homeEc' || id === 'history' || id === 'principal') {
        f.pose = teacherPose072(ms, impact, end, reduced, motion)
      }
      if (guard && hasTeacherPoses(id) && ms > 0 && ms < motion.recoverMs) f.pose = 'guard'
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
      if (physical && reach && f.pose === 'attack') {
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
    const age = ms - impact
    const sampleTime = age <= 0 ? ms : impact + Math.max(0, age - pause)
    // A KO extends the receiving animation only. Do not stretch the attacker.
    const timing = id === 'math' ? teacher06.MA : id === 'art' ? teacher06.AR : undefined
    const rest = Math.max(
      impact + 1,
      Math.min(end, timing?.returnMs ?? (impact === 190 ? 520 : 240)) - (reduced ? 0 : pause),
    )
    const release = impact - flightMs073(move, id, style, impact)
    if (student && !melee) {
      const c = cast073(girl ? 'girl' : 'boy', style, sampleTime, release, impact, rest, pulse, reduced)
      const book = guard && ms > 0 && sampleTime < rest
      spread = reduced ? 1 : ease(ms / impact) * (1 - ease((sampleTime - impact) / (rest - impact)))
      const thrown = c.pose === 'attack'
      sample(c, 'attack', 'focus', book ? 'book' : thrown ? 'hand' : pen)
      return
    }
    const f = swing(id, sampleTime, impact, rest, physical || student ? 0 : -12, reduced)
    const p = reduced
      ? 0
      : ease((ms / impact - 0.35) / 0.65) *
        (1 - ease((Math.max(0, age - pause) / (rest - impact) - 0.21) / 0.76))
    const w = reduced ? 0 : Math.sin(Math.PI * clamp(ms / (impact === 190 ? 90 : 55)))
    if (ms === 0) f.pose = 'idle'
    if (reduced && age >= 0 && age < 70) f.pose = 'attack'
    const kick = move === 'PE05' || move === 'PE15'
    const land = move === 'PE04' || move === 'PE06'
    const hammer = move === 'TE15'
    const shoulder = move === 'PE01' || move === 'PE17' || move === 'SO16'
    const carry = move === 'BA03' || move === 'SC08' || hammer
    if (student && physical && !carry && !shoulder) {
      // Shift weight before changing the drawing. Keep the arm extended
      // during the first part of the retreat, especially on the three-pose boy.
      const recovery = (sampleTime - impact) / (rest - impact)
      if (ms >= impact * 0.68 && (girl ? recovery <= 0 : recovery < 0.73)) f.pose = 'attack'
      if (move === 'BA01') {
        f.rotate += (girl ? 5 : 10) * p - (girl ? 1.4 : 6) * w
        f.sy -= (girl ? 0.018 : 0.05) * w + (girl ? 0 : 0.06) * p
      }
    }
    const lowered = reduced ? age < 0 || age >= 70 : sampleTime >= rest - 12 || ms <= 0
    if (student && carry && !lowered) {
      const striking = ms >= impact * 0.72 && sampleTime < impact + 0.67 * (rest - impact)
      f.pose = striking ? 'attack' : girl ? (hammer && age < 0 ? 'windup' : 'guard') : 'idle'
      angle = reduced
        ? girl
          ? 20
          : 8
        : striking
          ? (girl ? 20 : 8) - 38 * (1 - ease((ms / impact - 0.72) / 0.28)) - 22 * pulse
          : girl && age < 0
            ? -136
            : -45 - 19 * w
    }
    let held: Tool = pen
    if (student && !lowered) {
      if (hammer) held = 'hammer'
      else if (move === 'BA03') held = 'case'
      else if (move === 'SC08') held = 'lunch'
      else if (shoulder) {
        held = 'shoulder'
        f.pose = girl ? 'guard' : 'idle'
        f.rotate += 11 * p
      } else if (f.pose === 'attack') {
        if (kick) held = 'kick'
        else if (land) held = 'shoe'
        else if (['TE18', 'AR09', 'ET17'].includes(move)) held = 'hand'
      }
    }
    if (!reduced) {
      f.sy -= 0.045 * pulse
      f.rotate += (student ? -2 : 2) * pulse
      if (physical) {
        f.x = (student ? -6 : 6) * w
        f.sy -= 0.038 * w
        if (student) {
          const jump = land ? 44 : kick ? 32 : girl && move === 'BA01' ? 22 : hammer ? 13 : 4
          f.y -=
            jump * Math.sin(Math.PI * clamp((ms / impact - 0.22) / 0.78)) +
            (land ? 45 : kick ? 19 : 6) * pulse
          f.rotate += (kick ? -15 : hammer ? 7 : land ? 4 : 0) * p
          f.sy -=
            (land ? 0.13 : hammer ? 0.07 : 0) *
            ease((ms - impact + 18) / 18) *
            (1 - ease((sampleTime - impact) / 60)) *
            (1 - pulse)
        }
      }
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
    if (id === 'teacher' || id === 'pe' || id === 'technology') {
      f.pose = teacherPose072(ms, impact, end, reduced)
      // Jumping or bracing without a live target must not leave a ball in midair.
      if (id === 'pe' && !reach && f.pose !== 'idle') f.pose = reduced ? 'idle' : 'windup'
    }
    if (guard && hasTeacherPoses(id) && ms > 0 && sampleTime < rest) f.pose = 'guard'
    if (id === 'technology' && move === 'assemble' && !reach && ms > 0 && sampleTime < rest)
      f.pose = reduced ? 'idle' : sampleTime <= impact ? 'windup' : 'follow'
    if (!reduced && style === 'shot')
      f.rotate += 2 * Math.sin(Math.PI * clamp((ms - release) / Math.max(1, impact - release + 24)))
    sample(f, 'attack', 'focus', held)
    if (physical && reach && p) {
      const inverse = svg.getScreenCTM()!.inverse()
      const a = at('emit').matrixTransform(inverse)
      const b = reach.matrixTransform(inverse)
      // Use the extended tool for approach as well, so the body does not teleport
      // when a lifted arm switches to its striking drawing.
      const coming = student && !shoulder && f.pose !== 'attack' && f.pose !== 'follow'
      const x = coming ? (kick ? 210 : land ? 180 : girl ? 212 : 229) : a.x
      const y = coming ? (kick ? 143 : land ? 222 : girl ? 197 : 102) : a.y
      const weight = p * (1 - (land ? 0.04 : 0.22) * pulse)
      const nib = student && move === 'BA01'
      // The school desk and the smallest enemies sit below a straight pen
      // thrust. Keep the feet on the floor; the ink carries the last few pixels.
      const dx = b.x - x
      const dy = b.y - y
      f.x += (nib ? dx - Math.sign(dx) * Math.min(24, Math.abs(dx) * 0.13) : dx) * weight
      f.y += (student ? Math.min(0, dy) : dy) * weight
      // The first landing descends from above the actual contact height.
      if (land) f.y -= 52 * Math.sin(Math.PI * clamp((ms / impact - 0.52) / 0.48)) ** 2 + pulse * 40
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
  function hit(
    age: number,
    fatal: boolean,
    reduced: boolean,
    pause: number,
    response?: {
      recoilScale: number
      inkMs: number
      impact?: Impact
      style: Style073
      final: boolean
      windowMs: number
    },
  ) {
    const { recoilScale = 1, inkMs = 0, impact, style, final = true, windowMs = 135 } = response ?? {}
    if (impact && !reduced && age >= 0 && age < inkMs) {
      svg.dataset.ink = 'hurt'
      art.style.filter = hitFlash(impact, age / inkMs, final)
    } else {
      delete svg.dataset.ink
      art.style.removeProperty('filter')
    }
    // Fit the full response between contacts. Never let a short cut drop
    // the receiver halfway through its return, or delay a scripted defeat.
    const active = !reduced && impact
    const localAge = active && !fatal ? 140 * clamp((age - pause) / Math.max(1, windowMs - pause)) : age
    function receive(f: FrameState) {
      if (active) knockback(f, active, student, style, age, pause, windowMs, fatal, final)
      sample(f, fatal ? 'death' : 'hit', fatal ? 'defeat' : 'hurtFace')
    }
    // The milk carton lands on both feet before the drawer closes.
    if (motion) {
      if (id === 'milk071' && !fatal && localAge >= milkMs.hurt) return
      if (drawer && fatal && !reduced) {
        const t = clamp((age - milkMs.hurt) / milkMs.exit)
        drawer.style.opacity = String(ease(t / 0.25) * (1 - ease((t - 0.85) / 0.15)))
      }
      if (id === 'lastBell' && fatal) svg.dataset.resonating = ''
      receive(hit07(id, motion, localAge, fatal, reduced))
      return
    }
    const elapsed = fatal ? age : Math.max(0, localAge - (active ? 0 : pause))
    const f = recoil073(id, localAge, fatal, reduced, EXIT, active ? 0 : pause, recoilScale, style)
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
    receive(f)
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
    shake(dx: number, dy: number) {
      svg.style.translate = dx + 'px ' + dy + 'px'
    },
    resonate() {
      svg.dataset.resonating = ''
    },
    retire() {
      svg.style.opacity = '0'
    },
    emit: (second = false) =>
      at(pointing ? 'point' : tool === 'case' || tool === 'book' ? tool : second ? 'second' : 'emit'),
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
