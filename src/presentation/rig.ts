import { isVisitorId } from '../content/visitors'
import { visitorMotion } from './visitorMotion'
import type { ActorKind } from './Actor'

export const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (t: number) => {
  const k = clamp(t)
  return k * k * (3 - 2 * k)
}
export const EXIT = 395

/** All poses are computed from rest, in the actor's 256-unit local space. */
export function rig(svg: SVGSVGElement) {
  const kind = svg.dataset.kind as ActorKind
  const originalOpacity = svg.style.opacity
  const parts: Record<string, SVGGElement> = {}
  for (const part of svg.querySelectorAll<SVGGElement>('[data-part]')) {
    parts[part.dataset.part!] = part
  }
  const marker = (what: string) => svg.querySelector<SVGCircleElement>(`[data-anchor="${what}"]`)!
  const emit = marker('emit'),
    hurt = marker('hurt')
  const guard = marker('guard') ?? hurt
  const note = marker('note') ?? hurt
  const body = svg.querySelector<SVGGElement>('[data-body]')!
  function at(point: SVGCircleElement) {
    const mat = point.getScreenCTM()!
    return new DOMPoint(point.cx.baseVal.value, point.cy.baseVal.value).matrixTransform(mat)
  }
  function set(name: string, x: number, y: number, dx: number, dy: number, angle = 0, sx = 1, sy = 1) {
    parts[name].setAttribute(
      'transform',
      `translate(${x + dx} ${y + dy}) rotate(${angle}) scale(${sx} ${sy}) translate(${-x} ${-y})`,
    )
  }
  const visitor = isVisitorId(kind) ? visitorMotion(kind, set) : undefined
  const drawShadow = svg.querySelectorAll('ellipse[cy="227"]')
  function reset() {
    for (const p of Object.values(parts)) {
      p.removeAttribute('transform')
      p.style.removeProperty('opacity')
    }
    drawShadow.forEach((p) => p.removeAttribute('transform'))
    body.removeAttribute('transform')
    body.style.removeProperty('filter')
    svg.style.opacity = originalOpacity
    delete svg.dataset.pose
  }

  function dodge(ms: number, reduced: boolean) {
    svg.dataset.pose = 'dodge'
    const sidestep = ease((ms + 50) / 50) * (1 - ease(ms / 128))
    if (reduced) return
    body.setAttribute('transform', `translate(${-28 * sidestep} ${-4 * Math.sin(sidestep * Math.PI)})`)
    body.style.filter = `drop-shadow(${17 * sidestep}px 0 #55dfff99) drop-shadow(${9 * sidestep}px 0 #dbfbff88)`
    set('torso', 110, 163, 0, 0, -12 * sidestep)
    set('backFoot', 92, 178, 0, -6 * sidestep, -17 * sidestep)
    set('bag', 82, 135, 11 * sidestep, 0, -15 * sidestep)
  }

  /** 55/105/125/240 ms for a basic attack. 65 ms of contact for a heavy one. */
  function attack(ms: number, heavy: boolean, reduced: boolean, reach?: DOMPoint, skid = false) {
    svg.dataset.pose = 'attack'
    const [pull, impact, release, total] = heavy ? [90, 190, 255, 520] : [55, 105, 125, 240]
    const depth = reduced ? 0.18 : 1
    const push = (delay = 0) => {
      const t = ms - delay
      return (
        depth * (ease((t - pull) / (impact - pull - delay)) - ease((t - release) / (total - release - delay)))
      )
    }
    const wind = depth * ease(ms / pull) * (1 - ease((ms - pull) / (impact - pull)))
    const p = push(),
      a = p - wind * 0.62,
      travel = heavy ? 1.15 : 1
    if (visitor) {
      if (reduced) return
      const sweep = Math.sin(ms * 0.09) * Math.min(1, p + wind)
      visitor.attack(p, wind, push(15), sweep, skid)
      if (kind === 'taxi' && reach && p > 0) {
        // Work in SVG space, even if the stage was resized mid-lunge.
        const inverse = svg.getScreenCTM()!.inverse()
        const dest = reach.matrixTransform(inverse)
        const bumper = at(emit).matrixTransform(inverse)
        const dx = (dest.x - bumper.x) * p
        const dy = (dest.y - bumper.y) * p - (skid ? 23 * Math.sin(Math.PI * p) : 0)
        body.setAttribute('transform', `translate(${dx} ${dy})`)
        drawShadow.forEach((el) => el.setAttribute('transform', `translate(${dx} 0)`))
      }
      return
    }
    switch (kind) {
      case 'teacher':
        set('teacherBody', 139, 163, -12 * a, 4 * wind, -8 * a)
        set('teacherHead', 122, 102, 0, 4 * wind, 5 * a)
        set('penArm', 109, 128, -12 * push(11) + 15 * wind, 0, 6 * p + 8 * wind)
        set('redPen', 65, 119, 0, 0, -52 * push(16) + 24 * wind)
        set('notebook', 199, 161, 10 * a, -3 * wind, 12 * a)
        set('rightPage', 167, 148, 0, 0, 0, 1 - 0.13 * a)
        break
      case 'student': {
        set('torso', 110, 163, a * 14, wind * 7, 11 * a * travel)
        set('head', 112, 122, 6 * a, wind * 6, -6 * a)
        set('arm', 92, 140, 22 * push(12) - wind * 17, -12 * p, 10 * a)
        set('forearm', 106, 144, 15 * push(19), -6 * p, 14 * push(19) - 35 * wind)
        set('pen', 143, 147, 0, -2 * a, 9 * push(24) - 17 * wind)
        set('bag', 82, 135, -20 * push(27), -8 * a, 18 * push(27) - 12 * wind)
        set('backFoot', 92, 178, 0, 0, -8 * a)
        break
      }
      case 'textbook':
        set('binding', 126, 161, -26 * p, 7 * wind, -8 * a, 1 + 0.05 * p, 1 - 0.07 * wind)
        set('front', 128, 150, 0, 0, 6 * a, 1 - 0.73 * p + 0.17 * wind)
        set('back', 128, 150, 0, 0, -4 * a, 1 - 0.28 * a)
        set('backLeaf', 128, 150, 0, 0, 13 * a, 1 - 0.16 * a)
        set('ribbon', 113, 189, 0, 0, 58 * push(14) - 28 * wind)
        set('pages', 128, 57, 0, -18 * a, -9 * a)
        break
      case 'scooter': {
        const local = reach?.matrixTransform(svg.getScreenCTM()!.inverse())
        const dx = (local ? local.x - 35 : -26) * p + wind * 9
        const dy = (local ? local.y - 196 : 0) * p
        const roll = ((dx / 34) * 180) / Math.PI
        set('engine', 72, 198, dx, dy, 0)
        drawShadow.forEach((el) => el.setAttribute('transform', `translate(${dx} 0)`))
        set('deck', 89, 180, 0, 13 * wind, -4 * p)
        set('stem', 75, 166, -5 * p, 0, -16 * a)
        set('handle', 80, 72, 4 * p, 7 * wind + 15 * p, -4 * a)
        set('frontWheel', 0, 0, 0, 5 * wind, roll, 1 + 0.14 * wind - 0.12 * p, 1 - 0.27 * wind + 0.12 * p)
        set('backWheel', 0, 0, 0, 7 * wind, roll / 0.84, 1 + 0.16 * wind, 1 - 0.23 * wind)
        set('fire', 145, 174, 0, 0, 3 * a, 1 + 0.8 * a, 1 + 0.19 * a)
        break
      }
      case 'speaker':
        set('cabinet', 123, 208, 0, wind * 6, 10 * a)
        set('cone', 98, 151, -29 * a, 0, -6 * a, 1 + 0.36 * a, 1 + 0.25 * a)
        set('wire', 175, 120, 18 * a, 15 * wind, 16 * push(21))
    }
  }

  /** Recoil reaches its peak in 45 ms. Lethal reactions branch directly into
   * the exit from that pose; the actor is never returned to idle in between. */
  function hit(ms: number, fatal: boolean, reduced: boolean) {
    const depth = reduced ? 0.2 : 1
    const exitTime = fatal ? Math.max(0, ms - 45) : 0
    const d = ease(exitTime / EXIT) * depth
    const h = ease(ms / 45) * (1 - ease((ms - 45) / (fatal ? 210 : 85))) * depth
    const lag = ease((ms - 24) / 35) * (1 - ease((ms - 59) / 83)) * depth
    const bounce = Math.sin(d * Math.PI)
    svg.dataset.pose = exitTime > 0 ? 'death' : 'hit'
    if (visitor) {
      if (!reduced) {
        const flash = 1 - clamp(ms / 63)
        if (flash) body.style.filter = `brightness(${1 + flash * 1.5})`
        visitor.hit(h, lag, d, bounce)
      }
      if (fatal) svg.style.opacity = String(1 - ease((exitTime - 251) / 144))
      return
    }
    // Crossing 50% inversion erases the entire outline. Use a short negative
    // frame and fade the highlight while retaining the original line work.
    if (!reduced && ms < 53)
      body.style.filter = ms < 17 ? 'invert(.81) brightness(1.13)' : `brightness(${1 + (53 - ms) / 105})`
    switch (kind) {
      case 'teacher':
        set('teacherBody', 144, 162, 9 * h - 6 * d, 3 * h + 17 * d, 9 * h - 9 * d)
        set('teacherHead', 137, 112, 6 * h, 5 * d, 9 * h - 22 * d)
        set('glasses', 127, 81, 0, 5 * lag + 3 * d, -4 * lag)
        set('penArm', 109, 128, 6 * h, 6 * d, -9 * h - 42 * d)
        set('redPen', 65, 119, 0, 0, 16 * h - 39 * d)
        set('notebook', 203, 159, -13 * h, 4 * h + 9 * d, -15 * h + 9 * d)
        set('leftPage', 166, 146, 0, 0, 7 * h, 1 - 0.87 * h - 0.85 * d)
        set('rightPage', 166, 146, 0, 0, -18 * h, 1 - 0.25 * h - 0.27 * d)
        set('stance', 144, 226, 0, 0, 0, 1, 1 - 0.32 * d)
        for (let i = 0; i < 3; i++) {
          const leaf = 'sheet' + (i + 1)
          const phase = clamp((exitTime - 28 * i) / 315)
          parts[leaf].style.opacity = String(reduced ? 0 : ease(phase * 5))
          set(
            leaf,
            174,
            154,
            (i * 74 - 100) * phase,
            30 * phase - (176 - 39 * i) * Math.sin(phase * Math.PI),
            (i % 2 ? 111 : -123) * phase,
          )
        }
        if (!reduced) svg.style.opacity = String(1 - 0.88 * ease((exitTime - 291) / 100))
        break
      case 'student':
        set('backFoot', 91, 174, -11 * h, 0, 14 * h - 36 * d)
        set('knees', 124, 224, 0, 0, 0, 1, 1 - 0.55 * d)
        set('torso', 106, 166, -10 * h + 9 * d, 5 * h + 9 * d, -14 * h + 39 * d)
        set('head', 108, 124, -6 * h, 9 * h + 9 * d, -8 * h + 23 * d)
        set('arm', 95, 144, 2 * h, 5 * d, -36 * h - 25 * d)
        set('forearm', 101, 145, -4 * h, 0, -13 * h)
        set('bag', 63, 147, -10 * lag - 4 * d, -14 * lag + 67 * d, 17 * lag - 47 * d)
        set('pen', 145, 145, -37 * d, 52 * d - 20 * bounce, -18 * h + 25 * d)
        parts.eyes.style.opacity = String(1 - ease(exitTime / 125))
        parts.asleep.style.opacity = String(ease(exitTime / 125))
        parts.desk.style.opacity = String(ease(exitTime / 125))
        set('desk', 126, 173, 0, 19 * (1 - d))
        break
      case 'textbook':
        set('binding', 127, 205, 3 * h, 19 * d - 15 * bounce, 8 * h - 2 * d, 1, 1 - 0.87 * d)
        set('front', 128, 162, 0, 0, -16 * d, 1 + 0.08 * h)
        set('back', 128, 162, 0, 0, 23 * d, 1 - 0.38 * h)
        set('pages', 135, 108, 7 * h + 5 * d, -25 * h - 190 * bounce, 18 * h + 65 * d)
        set('backLeaf', 96, 106, 16 * lag - 23 * d, 11 * lag - 123 * bounce, 7 * lag - 39 * d)
        set('frontLeaf', 96, 106, 0, -15 * lag - 90 * ease((exitTime - 110) / 190), -10 * lag + 32 * d)
        set('ribbon', 101, 193, 0, 0, -42 * h - 35 * d)
        break
      case 'scooter':
        set('deck', 76, 198, 7 * h, 27 * d - 16 * h, 7 * h)
        set('stem', 81, 165, -12 * d, -8 * d, -8 * h + 67 * d)
        set('handle', 90, 68, 0, 0, 28 * lag - 75 * d)
        set('frontWheel', 0, 0, 21 * h - 35 * d, -11 * bounce, 36 * h - 59 * d, 1 - 0.16 * h, 1 + 0.14 * h)
        set('backWheel', 0, 0, 6 * h, -8 * lag, 18 * h)
        parts.fire.style.opacity = String(1 - ease(exitTime / 120))
        break
      case 'speaker':
        set('cabinet', 105, 214, 63 * d, -26 * d, 8 * h - 82 * d, 1 - 0.29 * d, 1 - 0.34 * d)
        set('base', 119, 212, 0, 3 * d, -4 * d)
        set('wire', 180, 154, 13 * lag - 24 * d, 29 * d, -20 * lag + 32 * d, 1, 1 - 0.48 * d)
        set('cone', 93, 141, 21 * h - 2 * d, 10 * h - 158 * d, -28 * h + 126 * d, 1 - 0.46 * h, 1 + 0.16 * h)
        parts.led.style.opacity = String(1 - ease(exitTime / 70))
    }
    if (fatal && reduced) svg.style.opacity = String(1 - 0.75 * ease(exitTime / EXIT))
  }
  return {
    attack,
    hit,
    dodge,
    reset,
    kind,
    retire: () => {
      svg.style.opacity = '0'
    },
    emit: () => at(emit),
    hurt: () => at(hurt),
    guard: () => at(guard),
    note: () => at(note),
  }
}

export type Rig = ReturnType<typeof rig>
