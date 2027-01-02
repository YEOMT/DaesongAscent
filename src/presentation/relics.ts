import type { CombatState } from '../core'
import type { MotionOptions } from './scene'

export type RelicCue = { at: number; id: string; icon: boolean; target?: string }
const actor = (id: string) => '[data-actor="' + id + '"]'
const student = actor('student')
const opening: Record<string, string> = {
  R10: 'heat',
  R13: 'parts',
  R16: 'momentum',
  R19: 'block',
  R49: 'block',
}
const animationId = 'relic-activation'
const ns = 'http://www.w3.org/2000/svg'

// Anchor the glint to the actual beneficiary. Newly dealt cards and resources
// may not have mounted yet, so retain the student's silhouette as a fallback.
function targetOf(page: Element, { id, target }: RelicCue) {
  const resource = id === 'R04' ? 'parts' : opening[id]
  const find = (q: string) => page.querySelector(q)
  if (id === 'R54') return find(student)
  if (id === 'R51' || id === 'R53') return find('.energy') ?? find(student)
  if (id === 'R52') return find('.hand') ?? find(student)
  if (target && target !== 'student') return find(actor(target))
  const anchor =
    resource && resource !== 'block'
      ? find('[data-resource="' + resource + '"]')
      : id === 'R23' || id === 'R18'
        ? find('.energy')
        : ['R03', 'R06', 'R14', 'R15', 'R20', 'R24'].includes(id)
          ? find('[data-pile="discard"]')
          : find('.player [data-block-icon]')
  return anchor ?? find(student)
}

function sparkle(stage: HTMLElement, where: Element, id: string) {
  const origin = stage.getBoundingClientRect(),
    box = where.getBoundingClientRect()
  if (!box.width || !box.height) return
  const spark = document.createElementNS(ns, 'svg')
  spark.dataset.pulse = id
  spark.setAttribute('aria-hidden', 'true')
  spark.setAttribute('viewBox', '0 0 60 54')
  spark.style.cssText =
    'position:absolute;width:60px;height:54px;pointer-events:none;z-index:10;overflow:visible'
  spark.style.left = box.left - origin.left + box.width * 0.55 - 30 + 'px'
  spark.style.top = box.top - origin.top + box.height * 0.4 - 27 + 'px'
  const stars = document.createElementNS(ns, 'path')
  stars.setAttribute(
    'd',
    'M32 1 36 17 50 22 36 26 32 43 27 27 13 22 28 17Z M10 29 13 36 20 39 13 41 10 50 7 42 1 39 8 36Z M52 28 54 34 60 36 54 38 52 44 50 38 44 36 50 34Z',
  )
  stars.setAttribute('fill', '#fff6a1')
  stars.setAttribute('stroke', '#aa590f')
  stars.setAttribute('stroke-width', '1.8')
  stars.setAttribute('stroke-linejoin', 'round')
  spark.append(stars)
  stage.append(spark)
  const action = spark.animate(
    [
      { opacity: 0, transform: 'scale(.45)' },
      { opacity: 1, transform: 'scale(1)', offset: 0.34 },
      { opacity: 0, transform: 'translateY(-9px) scale(.72)' },
    ],
    { id: animationId, duration: 180, easing: 'ease-out' },
  )
  action.oncancel = action.onfinish = () => spark.remove()
}

export function activateRelic(stage: HTMLElement, cue: RelicCue) {
  const page = stage.closest('.battle')
  if (!page || page.getAttribute('data-reduced') === 'true') return
  const icon =
    page.querySelector<HTMLElement>('.relic-rail [data-relic="' + cue.id + '"]>span') ??
    page.querySelector<HTMLElement>('[data-testid=relic-list]')
  if (!icon) return
  if (cue.icon)
    icon.animate(
      page.hasAttribute('data-gifts')
        ? [
            { filter: 'none' },
            { filter: 'brightness(1.45) drop-shadow(0 0 4px #57f0c2)' },
            { filter: 'none' },
          ]
        : [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
      {
        id: animationId,
        duration: 180,
        easing: 'ease-in-out',
      },
    )
  if (cue.target) {
    const target = targetOf(page, cue)
    if (target) sparkle(stage, target, cue.id)
  }
}

export function stopRelics(stage: HTMLElement) {
  for (const a of (stage.closest('.battle') ?? stage).getAnimations({ subtree: true }))
    if (a.id === animationId) a.cancel()
}

// Opening relics are settled in setup, before the first combat command.
// Called by a successful entry only, never by mount, reload or relic pickup.
export function openingRelics(s: CombatState, options: MotionOptions) {
  if (options.reduced || !options.speed || s.rev !== 0) return
  const activated = s.advanced?.usedRelics.filter((id) => opening[id])
  if (!activated?.length) return
  requestAnimationFrame(() => {
    const stage = document.querySelector<HTMLElement>('.battle .stage')
    if (!stage || document.hidden) return
    for (const id of activated) activateRelic(stage, { at: 0, id, icon: true, target: 'student' })
  })
}
