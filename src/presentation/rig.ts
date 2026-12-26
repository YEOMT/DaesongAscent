import { isVisitorId } from '../content/visitors'
import { isClassmate, regularMotion } from './regularMotion'
import { visitorMotion } from './visitorMotion'
import type { ActorKind } from './Actor'

export const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (n: number) => {
  const x = clamp(n)
  return x * x * (3 - 2 * x)
}
export const EXIT = 395
type Expression = 'focus' | 'brace' | 'hurtFace' | 'defeat'
type Tool = 'pen' | 'case' | 'book' | 'fist'
const point = (x: number, y: number) => new DOMPoint(x, y)

/** All transforms are from rest in the actor's 256-unit pose space. Only
 * touched joints are cleared between samples. JSX owns the static rests. */
export function rig(svg: SVGSVGElement) {
  const kind = svg.dataset.kind as ActorKind
  const parts: Record<string, SVGGraphicsElement> = {}
  const anchors: Record<string, SVGCircleElement> = {}
  for (const part of svg.querySelectorAll<SVGGraphicsElement>('[data-part]')) parts[part.dataset.part!] = part
  for (const node of svg.querySelectorAll<SVGCircleElement>('[data-anchor]'))
    anchors[node.dataset.anchor!] ??= node
  const body = (parts.body = svg.querySelector<SVGGElement>('[data-body]')!)
  const shadows = svg.querySelectorAll<SVGGraphicsElement>('ellipse[cy="227"]')
  const touched = new Set<SVGGraphicsElement>()
  let tool: Tool = 'pen'
  function transform(part: SVGGraphicsElement, attr: string) {
    touched.add(part)
    part.setAttribute('transform', attr)
  }
  function set(name: string, x: number, y: number, dx: number, dy: number, angle = 0, sx = 1, sy = 1) {
    transform(
      parts[name],
      `translate(${x + dx} ${y + dy}) rotate(${angle}) scale(${sx} ${sy}) translate(${-x} ${-y})`,
    )
  }
  const visitor = isVisitorId(kind) ? visitorMotion(kind, set) : undefined
  function alpha(name: string, opacity: number) {
    touched.add(parts[name])
    parts[name].style.opacity = String(opacity)
  }
  const regular = isClassmate(kind) ? regularMotion(kind, set, alpha) : undefined
  function at(anchor: string) {
    const node = anchors[anchor] ?? anchors.hurt
    return point(node.cx.baseVal.value, node.cy.baseVal.value).matrixTransform(node.getScreenCTM()!)
  }
  function reset() {
    for (const part of touched) {
      part.removeAttribute('transform')
      part.style.removeProperty('opacity')
      part.style.removeProperty('filter')
    }
    touched.clear()
    if (svg.dataset.pose) {
      delete svg.dataset.pose
      delete svg.dataset.expression
      delete svg.dataset.tool
    }
    tool = 'pen'
    svg.style.removeProperty('translate')
    svg.style.removeProperty('opacity')
  }
  function face(expression: Expression) {
    if (!parts.idle) return
    svg.dataset.expression = expression
    for (const name of ['idle', 'focus', 'brace', 'hurtFace', 'defeat'])
      alpha(name, Number(name === expression))
  }
  function hold(name: Tool) {
    tool = name
    svg.dataset.tool = tool
    for (const key of ['pen', 'case', 'book']) alpha(key, Number(name === key))
    const open = name === 'case' || name === 'book'
    alpha('palm', Number(open))
    alpha('grip', Number(!open))
  }
  // Place the forearm between elbow and wrist. Sleeve lengths may stretch,
  // while the hand, nib and palm keep their proportions.
  function arm(ex: number, ey: number, wx: number, wy: number) {
    const bone = (
      name: string,
      x: number,
      y: number,
      X: number,
      Y: number,
      ox: number,
      oy: number,
      angle: number,
      len: number,
    ) => {
      const tilt = (Math.atan2(Y - y, X - x) * 180) / Math.PI
      transform(
        parts[name],
        `translate(${x} ${y}) rotate(${tilt}) scale(${Math.hypot(X - x, Y - y) / len} 1) rotate(${-angle}) translate(${-ox} ${-oy})`,
      )
    }
    bone('arm', 95, 142, ex, ey, 95, 142, 51, 30)
    bone('forearm', ex, ey, wx, wy, 114, 165, -22, 39)
    set('wrist', 149, 151, wx - 149, wy - 151)
  }
  function defend(amount: number, push: number) {
    hold('book')
    set('pelvis', 135, 173, -4 * amount, 4 * amount, -5 * amount)
    set('shin', 149, 211, 0, 0, -4 * amount)
    set('heel', 149, 211, 0, 0, 4 * amount)
    set('backThigh', 77, 215, 0, 0, 4 * amount)
    set('torso', 114, 164, -3 * amount, 4 * amount, 4 * amount)
    set('head', 126, 110, -7 * amount, -5 * amount, -6 * amount)
    set('rearArm', 130, 137, 22 * amount, 6 * amount, -9 * amount)
    arm(116 - 8 * amount, 165 + 3 * amount, 149 + 8 * amount - 6 * push, 151 - 10 * amount + 2 * push)
    set('book', 0, 0, 0, 0, 5 - 10 * amount)
    set('cover', 36, 21, 0, 0, 0, 0.32 + 0.68 * amount)
  }
  function brace(age: number, reduced: boolean) {
    svg.dataset.pose = 'brace'
    face('brace')
    const p = reduced ? 1 : ease((age + 45) / 45) * (1 - ease((age - 50) / 84))
    if (kind === 'student') defend(p, reduced || age < 0 ? 0 : 1 - ease((age - 20) / 74))
    else if (kind === 'textbook' && !reduced) {
      set('front', 128, 137, 0, 0, -5 * p, 1 - 0.26 * p)
      set('binding', 129, 155, 3 * p, 7 * p)
    }
  }
  function dodge(age: number, reduced: boolean, cheap = false) {
    svg.dataset.pose = 'dodge'
    face('focus')
    if (reduced) return
    hold('fist')
    const k = ease((age + 45) / 45) * (1 - ease(age / 128))
    set('body', 107, 200, -29 * k, -5 * Math.sin(k * Math.PI))
    if (!cheap) body.style.filter = `drop-shadow(${k * 15}px 0 #55dfff99) drop-shadow(${k * 7}px 0 #f0ffff88)`
    set('torso', 110, 163, 0, 0, -12 * k)
    set('backFoot', 92, 178, 0, -6 * k, -17 * k)
    set('bag', 82, 135, 11 * k, 0, -15 * k)
  }
  function attack(
    ms: number,
    heavy: boolean,
    reduced: boolean,
    id: string,
    reach?: DOMPoint,
    second = false,
    bounced = false,
  ) {
    svg.dataset.pose = 'attack'
    face('focus')
    const isCase = id === 'BA03'
    const guard = id === 'BA02'
    const [pull, impact, release, total] = heavy ? [90, 190, 255, 520] : [55, 105, isCase ? 133 : 125, 240]
    if (reduced) {
      if (kind === 'student') {
        hold(isCase ? 'case' : guard ? 'book' : id === 'BA01' ? 'pen' : 'fist')
        if (isCase) set('case', 0, 0, 0, 0, 16)
        if (guard) set('book', 0, 0, 11, 0)
      }
      return
    }
    const push = (lag = 0) =>
      ease((ms - lag - pull) / (impact - pull - lag)) - ease((ms - lag - release) / (total - release - lag))
    const wind = ease(ms / pull) * (1 - ease((ms - pull) / (impact - pull)))
    const p = push(),
      a = p - 0.62 * wind
    const recoil = ease((ms - release) / 45) * (1 - ease((ms - release - 45) / 60))
    const foot = ease(ms / pull) * (1 - ease((ms - release) / (total - release)))
    if (regular) {
      regular.attack(id, p, wind, push(17))
      if ((kind === 'paper' || kind === 'candy') && reach && p > 0) {
        // Solve against the folded tip or stretched wrapper, not the idle pose.
        const inverse = svg.getScreenCTM()!.inverse()
        const dest = reach.matrixTransform(inverse)
        const tip = at('emit').matrixTransform(inverse)
        const dx = (dest.x - tip.x) * p
        const lift = id === 'balloon' ? 69 : id === 'grade' ? 42 : 10
        const dy = (dest.y - tip.y) * p - lift * Math.sin(Math.PI * p)
        set('body', 0, 0, dx, dy)
        shadows.forEach((el) => transform(el, `translate(${dx} 0)`))
      }
      return
    }
    if (visitor) {
      const sweep = Math.sin(ms * 0.09) * Math.min(1, p + wind)
      const skid = id === 'skid'
      visitor.attack(p, wind, push(15), sweep, skid)
      if (kind === 'taxi' && reach && p > 0) {
        // Solve from the bumper after the suspension and skid have been posed.
        const inverse = svg.getScreenCTM()!.inverse()
        const dest = reach.matrixTransform(inverse)
        const bumper = at('emit').matrixTransform(inverse)
        const dx = (dest.x - bumper.x) * p
        const dy = (dest.y - bumper.y) * p - (skid ? 23 * Math.sin(Math.PI * p) : 0)
        transform(body, `translate(${dx} ${dy})`)
        shadows.forEach((el) => transform(el, `translate(${dx} 0)`))
      }
      return
    }
    switch (kind) {
      case 'student': {
        if (guard) {
          defend(foot, 0)
          return
        }
        const pen = id === 'BA01'
        const runner = ['PE01', 'PE05', 'PE06', 'PE07'].includes(id)
        const spike = id === 'PE03' || id === 'PE08'
        const land = id === 'PE04'
        const air = spike ? wind * 33 + 14 * p : land ? wind * 31 : runner ? wind * 7 : 0
        const dx = runner ? 56 * p - 8 * wind : spike ? 12 * p : 0
        const lean = (isCase ? 11 : runner ? 17 : 10) * a
        const bag = push(28)
        hold(pen ? 'pen' : isCase ? 'case' : 'fist')
        set('body', 119, 215, dx, -air)
        set('torso', 110, 165, a * 13, wind * 6 + 7 * (land ? p : 0), lean)
        set('head', 121, 110, 2 * a, -4 * p, -0.7 * lean)
        set('fringe', 87, 75, 0, -3 * (bag - p), 3 * (bag - p))
        set('bag', 82, 131, -11 * bag, -6 * bag, 14 * bag - 10 * wind)
        set('pelvis', 121, 169, 6 * a, 4 * wind, 4 * a)
        set('backThigh', 97, 171, -3 * p, -4 * foot, runner ? 26 * p : -9 * p)
        set('backShin', 76, 188, 0, 0, (spike ? 19 : 6) * wind)
        set('backFoot', 77, 219, 0, -5 * foot, 14 * foot)
        set('rearArm', 130, 137, -7 * a, -4 * a, 24 * a)
        if (pen) {
          arm(
            114 + 19 * p - 30 * wind,
            165 - 18 * p - 7 * wind,
            149 + 30 * p - 58 * wind - 8 * recoil,
            151 - 8 * p - 9 * wind,
          )
          set('pen', 0, 0, 0, 0, 18 * p + 32 * wind - 6 * recoil)
        } else if (isCase) {
          arm(
            114 + 18 * p + 21 * wind,
            165 - 23 * wind - 24 * p,
            149 + 33 * wind + 18 * p,
            151 - 40 * wind - 5 * p - 13 * recoil,
          )
          set('case', 0, 0, 0, 0, -70 * wind + 24 * p - 20 * recoil)
          set('palm', 0, 0, 0, 0, -37 * wind)
        } else if (id === 'PE02') {
          arm(114 + 13 * p, 165 - 5 * p, 149 - 10 * p, 151 - 26 * p)
          set('torso', 110, 165, 0, -2 * p, -6 * a, 1 + 0.04 * p, 1)
        } else if (spike) {
          arm(
            114 + 28 * wind + 7 * p,
            165 - 28 * wind - 21 * p,
            149 + 38 * wind + 26 * p,
            151 - 56 * wind - 32 * p,
          )
        } else {
          arm(114 + 16 * p - 10 * wind, 165 - 12 * p, 149 + 22 * p - 20 * wind, 151 - 10 * p)
        }
        break
      }
      case 'teacher':
        set('teacherBody', 139, 163, -10 * a, 3 * wind, -7 * a)
        set('teacherHead', 122, 102, 2 * p, 3 * wind, 5 * a)
        set('glasses', 120, 80, 0, 4 * wind, 2 * wind)
        set('penArm', 109, 128, -10 * push(11) + 10 * wind, 0, 5 * p + 8 * wind)
        set('penSleeve', 77, 126, 2 * a, -4 * p, -5 * p)
        set('redPen', 65, 119, 0, 0, -53 * push(16) + 9 * wind)
        set('notebook', 173, 182, 10 * a, -3 * wind, 8 * a)
        set('rightPage', 167, 148, 0, 0, 0, 1 - 0.13 * a)
        break
      case 'science':
        set('teacherBody', 148, 171, -10 * a, 7 * wind, -11 * a)
        set('teacherHead', 127, 113, 5 * a, 5 * wind, 7 * a)
        set('penArm', 113, 136, -7 * a, -8 * p, 5 * a)
        set('vessel', 74, 151, -4 * p, -9 * p, 6 * a)
        set('liquid', 51, 146, 0, -4 * push(26), 10 * (push(26) - p))
        set('foam', 49, 90, 0, -10 * p, 0, 1 + 0.3 * p, 1 + 0.3 * p)
        break
      case 'technology':
        set('teacherBody', 147, 175, -12 * a, 7 * wind + 5 * p, (id === 'assemble' ? -17 : -9) * a)
        set('teacherHead', 130, 110, -3 * a, 0, 4 * p)
        set('penArm', 113, 144, 6 * wind, -11 * wind, 17 * wind - 22 * p)
        set('ruler', 64, 144, 0, 0, 8 * wind - 27 * push(12))
        set('toolbox', 212, 140, -2 * a, -10 * p, 7 * p)
        break
      case 'pe': {
        const height = id === 'spike' ? 34 : id === 'land' ? 17 : 6
        const lift =
          height * ease((ms - pull * 0.5) / (impact - pull * 0.5)) * (1 - ease((ms - release) / 136))
        set('body', 126, 210, -20 * p, -lift)
        set('frontKnee', 0, -32, 13 * wind, -9 * wind, 25 * wind - 6 * p)
        set('backKnee', 0, -36, -7 * wind, -13 * p, 22 * p)
        set('teacherBody', 148, 170, -16 * a, 12 * wind, -13 * a)
        set('penArm', 112, 131, 5 * p, -11 * wind, 42 * push(14) + 58 * wind)
        set('ball', 50, 118, -10 * p, -53 * wind - 30 * p, 55 * a)
        set('ponytail', 167, 44, -15 * a, 4 * wind, -18 * push(24))
        set('whistle', 133, 116, -13 * p, 0, 7 * push(22))
        break
      }
      case 'textbook':
        set('binding', 126, 161, -24 * p, 9 * wind, -8 * a, 1 + 0.05 * p, 1 - 0.07 * wind)
        set(second ? 'back' : 'front', 128, 150, 0, 0, 6 * a, 1 - 0.71 * p + 0.17 * wind)
        set(second ? 'front' : 'back', 128, 150, 0, 0, -4 * a, 1 - 0.28 * a)
        set(second ? 'frontLeaf' : 'backLeaf', 128, 150, 0, 0, 12 * a, 1 - 0.16 * a)
        set('ribbon', 113, 189, 0, 0, 58 * push(14) - 28 * wind)
        set('pages', 128, 57, 0, -18 * a, -9 * a)
        break
      case 'scooter': {
        const local = reach?.matrixTransform(svg.getScreenCTM()!.inverse())
        const heel = id === 'follow'
        const flip = heel ? ease(ms / pull) * (1 - ease((ms - release) / (total - release))) : 0
        const tilt = bounced ? ease((ms - release) / 85) * (1 - ease((ms - total + 86) / 86)) : 0
        const dx = (local ? local.x - (heel ? 31 : 36) : -26) * p + wind * 9 + 14 * tilt
        const dy = (local ? local.y - 196 : 0) * p
        const roll = ((dx / 34) * 180) / Math.PI
        set('engine', 128, 201, dx, dy, tilt * 31, 1 - 2 * flip)
        shadows.forEach((el) => transform(el, `translate(${dx} 0)`))
        set('deck', 89, 180, 0, 10 * wind, -4 * p)
        set('stem', 75, 166, -5 * p, 0, -4 * a)
        set('handle', 80, 72, 4 * p, 7 * wind + 15 * p, -4 * a)
        set('frontWheel', 0, 0, 0, 5 * wind, roll, 1 + 0.14 * wind - 0.12 * p, 1 - 0.27 * wind + 0.12 * p)
        set('backWheel', 0, 0, 0, 7 * wind, roll / 0.84, 1 + 0.16 * wind, 1 - 0.23 * wind)
        set('fire', 145, 174, 0, 0, 3 * a, 1 + 0.67 * a, 1 + 0.19 * a)
        break
      }
      case 'speaker':
        set('cabinet', 123, 208, 0, wind * 6, 10 * a)
        set('cone', 98, 151, -29 * a, 0, -6 * a, 1 + 0.36 * a, 1 + 0.25 * a)
        set('wire', 175, 120, 18 * a, 15 * wind, 16 * push(21))
        set('signal', 175, 121, -12 * p, -4 * a, -8 * p)
        break
    }
  }

  function hit(
    ms: number,
    fatal: boolean,
    reduced: boolean,
    heavy: boolean,
    first = true,
    release = heavy ? 65 : 20,
    intermediate = false,
  ) {
    const exitTime = fatal ? Math.max(0, ms - 45) : 0
    const d = ease(exitTime / EXIT)
    svg.dataset.pose = exitTime > 0 ? 'death' : 'hit'
    face(d > 0 ? 'defeat' : 'hurtFace')
    if (reduced) {
      if (fatal && exitTime > 0) svg.style.opacity = '.38'
      return
    }
    const peak = (t: number) =>
      ease(t / 45) * (1 - ease((t - 45) / 50)) - 0.14 * ease((t - 45) / 50) * (1 - ease((t - 95) / 47))
    const h = fatal ? (1 - ease(exitTime / 190)) * 0.85 : peak(ms - release) * (intermediate ? 0.52 : 1)
    const lag = fatal ? ease((ms - 25) / 45) * (1 - ease((ms - 70) / 135)) : peak(ms - release - 26)
    const rebound = Math.sin(d * Math.PI)
    const depth = intermediate ? 0.025 : heavy ? 0.08 : 0.04
    const squeeze = depth * (1 - ease((ms - (fatal ? 45 : release)) / 45))
    const squash = (name: string, x: number, y: number, dx: number, dy: number, angle: number) =>
      set(name, x, y, dx, dy, angle, 1 - squeeze, 1 + squeeze * 0.75)
    const zone =
      isVisitorId(kind) || isClassmate(kind)
        ? 'core'
        : {
            student: 'arm',
            textbook: 'back',
            speaker: 'cone',
            scooter: 'deck',
            teacher: 'penArm',
            science: 'penArm',
            pe: 'penArm',
            technology: 'penArm',
            stand: 'leftBeam',
          }[kind]
    if (first && ms < 44) {
      const part = parts[zone]
      touched.add(part)
      part.style.filter = `brightness(${1 + 0.45 * (1 - ms / 44)}) sepia(.25)`
    }
    const scripted = regular ?? visitor
    if (scripted) {
      scripted.hit(h, lag, d, rebound)
      if (fatal) svg.style.opacity = String(1 - ease((exitTime - 251) / 144))
      return
    }
    switch (kind) {
      case 'student': {
        const fall = ease(exitTime / 270)
        hold(d > 0.01 ? 'fist' : tool)
        set('backFoot', 91, 174, -9 * h, 0, 14 * h - 10 * d)
        set('knees', 124, 224, 0, 0, 0, 1, 1 - 0.43 * d)
        squash('torso', 106, 166, -9 * h + 11 * d, 5 * h + 28 * d, -13 * h + 29 * d)
        set('head', 109, 117, -9 * h, 4 * h + 13 * d, -9 * h + 21 * d)
        set('fringe', 92, 73, -3 * lag, -3 * lag, -4 * lag)
        arm(114 - 6 * h, 165, 149 - 16 * h, 151 + 4 * h)
        set('pen', 0, 0, 0, 0, 12 * h)
        set('bag', 70, 130, -10 * lag - 4 * d, -14 * lag + 19 * d, 17 * lag - 22 * d)
        alpha('nearArm', 1 - fall)
        alpha('rearArm', 1 - fall)
        alpha('slump', fall)
        alpha('desk', ease(exitTime / 126))
        set('desk', 126, 173, 0, 16 * (1 - fall))
        alpha('dropped', Number(d > 0.01))
        set('dropped', 126, 211, 20 * (1 - fall), -55 * (1 - fall) - 9 * rebound, -14 * (1 - fall))
        break
      }
      case 'teacher':
      case 'science':
      case 'technology':
      case 'pe': {
        squash('teacherBody', 145, 164, 10 * h - 8 * d, 2 * h + 11 * d, 9 * h - 9 * d)
        set('teacherHead', 138, 108, 5 * h, 4 * d, 9 * h - 16 * d)
        set('paperArm', 171, 124, 4 * lag, 7 * d, -7 * lag)
        set('penArm', 110, 132, 4 * h, 5 * d, -12 * h - 21 * d)
        set('stance', 145, 225, 0, 0, 0, 1, 1 - 0.2 * d)
        if (parts.glasses) set('glasses', 123, 80, 1 * lag, 5 * lag + 3 * d, -4 * lag)
        if (kind === 'teacher') {
          set('redPen', 65, 119, 0, 0, 14 * h - 48 * d)
          set('notebook', 172, 179, -10 * h, 6 * h + 10 * d, -10 * h - 5 * d)
          const turn = ease(exitTime / 250)
          alpha('leftPage', Number(turn < 0.5))
          set('leftPage', 166, 146, 0, 0, 7 * h, Math.max(0.3, 1 - 0.34 * h - 1.4 * turn))
          alpha('backPage', Number(turn >= 0.5))
          set('backPage', 166, 146, 0, 0, 0, 0.3 + 0.7 * clamp((turn - 0.5) * 2))
          set('rightPage', 166, 146, 0, 0, -12 * h, 1 - 0.19 * h)
          for (let i = 0; i < 3; i++) {
            const leaf = 'sheet' + (i + 1),
              phase = clamp((exitTime - 28 * i) / 315)
            alpha(leaf, ease(phase * 5))
            set(
              leaf,
              174,
              154,
              (i * 63 - 90) * phase,
              23 * phase - (105 - 20 * i) * Math.sin(phase * Math.PI),
              (i % 2 ? 111 : -123) * phase,
            )
          }
        } else if (kind === 'science') {
          set('vessel', 73, 149, 3 * h, 2 * h, 3 * h + 30 * d)
          set('liquid', 51, 132, 0, -3 * lag, 14 * lag)
          alpha('lid', ease(exitTime / 125))
          set('lid', 50, 75, 0, -32 * (1 - ease(exitTime / 240)))
          if (d > 0) {
            alpha('foam', 1 - d)
            set('foam', 47, 75, 0, -64 * d, -25 * d, 1 - 0.4 * d, 1 - 0.4 * d)
          }
        } else if (kind === 'technology') {
          set('ruler', 58, 140, 0, -9 * h, 21 * h - 19 * d)
          set('toolLid', 138, 160, 0, 0, -7 * lag, 1, 1 - 0.92 * d)
          set('toolbox', 209, 152, -6 * h, 10 * d, -6 * d)
        } else {
          set('frontKnee', 0, -32, -12 * h, -2 * h, -13 * h)
          set('backKnee', 0, -32, 12 * h, -2 * h, 12 * h)
          set('ponytail', 163, 43, 16 * h - 17 * d, 22 * d, 13 * lag - 20 * d)
          set('ball', 49, 118, 7 * h + 131 * d, 3 * h + 21 * d, 45 * d)
          set('whistle', 131, 118, 0, 13 * d, 33 * lag + 8 * d)
        }
        break
      }
      case 'textbook':
        squash('binding', 127, 205, 4 * h, 18 * d - 16 * rebound, 8 * h - 2 * d)
        set('front', 128, 162, 0, 0, -10 * d, 1 + 0.08 * h - 0.7 * d)
        set('back', 128, 162, 0, 0, 16 * d, 1 - 0.34 * h - 0.63 * d)
        set('pages', 135, 108, 7 * h + 5 * d, -26 * h - 91 * rebound, 18 * h + 65 * d)
        set('backLeaf', 96, 106, 15 * lag - 23 * d, 9 * lag - 42 * rebound, 7 * lag - 32 * d)
        set('frontLeaf', 96, 106, 0, -13 * lag - 37 * rebound, -10 * lag + 28 * d)
        set('ribbon', 101, 193, 0, 0, -42 * h - 35 * d)
        alpha('binding', 1 - ease((d - 0.32) / 0.32))
        alpha('shut', ease((d - 0.37) / 0.26))
        set('shut', 129, 213, 0, -28 * rebound, 8 * rebound)
        break
      case 'scooter':
        squash('deck', 76, 198, 7 * h, 15 * d - 11 * h, 7 * h)
        set('stem', 81, 165, -10 * d, -16 * d, -7 * h + 79 * d)
        set('handle', 90, 68, 0, 0, 28 * lag - 75 * d)
        set('cable', 88, 80, 3 * lag, -6 * lag, 16 * lag)
        set(
          'frontWheel',
          0,
          0,
          14 * h - 24 * d,
          -11 * rebound,
          38 * h - 110 * d,
          1 - 0.16 * h - squeeze,
          1 + 0.14 * h + squeeze,
        )
        set('backWheel', 0, 0, 6 * h, -8 * lag, 18 * h)
        if (fatal) alpha('fire', 1 - ease(exitTime / 120))
        break
      case 'speaker':
        squash('cabinet', 105, 214, 65 * d, -33 * d, 8 * h - 78 * d)
        set('base', 119, 212, 0, 3 * d, -4 * d)
        set('wire', 180, 154, 13 * lag - 24 * d, 31 * d, -20 * lag + 32 * d, 1, 1 - 0.4 * d)
        set('cone', 93, 141, 21 * h - 3 * d, 10 * h - 150 * d, -28 * h + 126 * d, 1 - 0.42 * h, 1 + 0.15 * h)
        alpha('led', 1 - ease(exitTime / 70))
        if (fatal) alpha('signal', 0)
        break
      case 'stand':
        set('leftBeam', 58, 190, 5 * h, -3 * lag, 8 * h - 34 * d, 1, 1 - 0.47 * d)
        set('rightBeam', 58, 190, -3 * lag, 0, -6 * h - 31 * d, 1, 1 - 0.47 * d)
        squash('crossbeam', 110, 70, 10 * h, -4 * lag + 106 * d, 5 * h + 21 * d)
        alpha('crack', 1)
        break
    }
  }
  return {
    attack,
    hit,
    dodge,
    brace,
    reset,
    kind,
    shake(dx: number) {
      svg.style.translate = dx + 'px 0'
    },
    retire() {
      svg.style.opacity = '0'
    },
    emit: (second = false) =>
      at(kind === 'student' && tool !== 'pen' ? tool : second && anchors.second ? 'second' : 'emit'),
    unit: () => Math.abs(svg.getScreenCTM()!.a),
    hurt: () => at('hurt'),
    guard: () => at('guard'),
    note: () => at('note'),
    foot: () => at('foot'),
    label: (index: number) =>
      point(
        kind === 'student' ? (index === 1 ? 6 : 234) : index === 1 ? 14 : 232,
        kind === 'stand' ? 108 : 116,
      ).matrixTransform(svg.getScreenCTM()!),
  }
}
export type Rig = ReturnType<typeof rig>
