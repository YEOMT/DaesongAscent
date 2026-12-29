import visual from '../../../data07/visual07.json'
import { actorVisual, sheet, type ActorID, type FrameState } from './mint'
import { anchor076 } from './anchors076'
// The React host owns a <g data-body="">. Reserve ONE empty child <g> for this helper.
// Call on mount, retain the returned writer for rig, and call destroy on unmount.
export function mountSprite(
  host: SVGGElement,
  id: ActorID,
  url: (path: string) => string,
  encounter?: string,
) {
  const ns = 'http://www.w3.org/2000/svg'
  const viewport = document.createElementNS(ns, 'svg')
  const art = document.createElementNS(ns, 'image')
  const { path, size } = sheet(id, 'idle', encounter)
  art.setAttribute('width', String(size[0]))
  art.setAttribute('height', String(size[1]))
  art.setAttribute('href', url(path))
  viewport.setAttribute('overflow', 'hidden')
  viewport.setAttribute('pointer-events', 'none')
  viewport.setAttribute('preserveAspectRatio', 'none')
  viewport.append(art)
  host.append(viewport)
  let prev = ''
  function sample(state: FrameState) {
    if (prev !== state.pose) {
      const { src, dst } = sheet(id, state.pose, encounter)
      viewport.setAttribute('viewBox', src.join(' '))
      const keys = ['x', 'y', 'width', 'height']
      keys.forEach((key, i) => viewport.setAttribute(key, String(dst[i])))
      prev = state.pose
    }
    host.setAttribute(
      'transform',
      `translate(${state.x} ${state.y}) translate(128 227) rotate(${state.rotate}) scale(${state.sx} ${state.sy}) translate(-128 -227)`,
    )
    host.style.opacity = String(state.opacity)
  }
  function destroy() {
    viewport.remove()
    host.removeAttribute('transform')
    host.style.removeProperty('opacity')
  }
  return { sample, destroy }
}
// Tune against the rendered pose in a single and dual encounter. Keep one named circle per anchor.
// foot and top already exist on Actor.tsx. Only add missing anchors, hidden via r=0.
export function anchors(id: ActorID, encounter?: string) {
  const pose = anchor076(id, 'idle', encounter)
  const { emit, hurt } = pose ?? actorVisual(id, encounter)
  const player = id === 'girl' || id === 'boy'
  return {
    emit,
    hurt,
    guard: pose?.guard ?? [player ? 179 : 75, hurt[1]],
    grip: pose?.grip ?? emit,
    point: pose?.second ?? emit,
    note: [player ? 168 : 153, hurt[1] - 19],
    second: pose
      ? (pose.second ?? emit)
      : id === 'milk071' || id === 'korean' || id in visual.motions
        ? emit
        : [emit[0], emit[1] - 14],
    case: [178, 138],
    fist: [176, 120],
    book: [171, 131],
  }
}
