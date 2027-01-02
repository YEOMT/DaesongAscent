// A contact is sampled from the battle's real-time clock, not an independent animation.
export type RoomHit = { age: number; loss: number; teacher: boolean; x: number }
const damped = (t: number, d = 166, period = 245) => {
  if (t <= 0 || t >= 740) return 0
  const fade = Math.max(0, (t - 485) / 255)
  return Math.exp(-t / d) * Math.sin((2 * Math.PI * t) / period) * (1 - fade * fade * (3 - 2 * fade))
}
function hop(t: number, h: number, period: number) {
  if (t <= 0) return 0
  const a = t / period
  if (a < 1) return 4 * a * (1 - a) * h
  const b = (a - 1) / 0.37
  return b < 1 ? 4 * b * (1 - b) * h * 0.137 : 0
}
export function propMotion({ age, loss, teacher, x }: RoomHit) {
  if (age < 0 || age > 822 || loss <= 0) return
  const k = teacher ? (loss >= 25 ? 1.08 : loss >= 15 ? 0.92 : 0.32) : loss >= 25 ? 1 : loss >= 15 ? 0.34 : 0
  if (!k) return
  const side = x < 0.5 ? -1 : 1
  const left = age - (side > 0 ? 82 : 48),
    right = age - (side > 0 ? 44 : 78)
  const period = 163 + 63 * k
  const height = hop(left, 42 * k * k, period)
  const turn = side * (height * 0.0032 + 0.059 * k * damped(left - period, 98, 132))
  return { k, side, left, right, height, turn, dx: side * 8 * k * damped(left, 205, 367) }
}
const degrees = (angle: number) => (angle * 180) / Math.PI
export function respondProps(room: SVGSVGElement, hit?: RoomHit) {
  if (room.dataset.place !== 'indoor') return
  const pulse = hit && room.dataset.hushed !== 'true' && propMotion(hit)
  const wasActive = room.hasAttribute('data-pulse')
  if (!pulse && !wasActive) return
  room.toggleAttribute('data-pulse', !!pulse)
  for (const layer of room.querySelectorAll<SVGGElement>('[data-prop-side]')) {
    const isLeft = layer.dataset.propSide === 'left'
    const live = pulse && (isLeft ? pulse.left > 0 && pulse.left < 560 : pulse.right > 0 && pulse.right < 740)
    layer.setAttribute('display', live ? 'inline' : 'none')
    if (!live || !pulse) continue
    const { k, side, right: t, height, turn, dx } = pulse
    const force = side * k,
      rattle = force * damped(t)
    for (const node of layer.querySelectorAll<SVGGElement>('[data-room-prop]')) {
      const idx = Number(node.dataset.index ?? 0)
      const pivot = node.dataset.pivot ?? ''
      let transform = ''
      switch (node.dataset.roomProp) {
        case 'radio':
          transform = `translate(${dx} ${-height - Math.abs(turn) * 17}) rotate(${degrees(turn)} ${pivot})`
          break
        case 'clock':
          transform = `rotate(${degrees(0.104 * force * damped(t, 297, 402))} ${pivot})`
          break
        case 'chalk': {
          const time = t - idx * 21
          const rise = hop(time, (idx ? 23 : 15) * k, 180 + idx * 23)
          const angle = side * ((idx ? -0.014 : 0.007) * rise + damped(time - 185) * 0.025 * k)
          transform = `translate(${(idx ? 5 : 2) * force * damped(time)} ${-rise}) rotate(${degrees(angle)} ${pivot})`
          break
        }
        case 'diploma':
          transform = `translate(${rattle * 3} ${-hop(t - 14, 14 * k, 204)}) rotate(${degrees(-rattle * 0.04)} ${pivot})`
          break
        case 'locker': {
          const swing = force * damped(t - 27 * idx, 112, 95)
          const x = 1803 + 64 * idx
          transform = `translate(${x + 1.7 * swing} ${387 + Math.abs(swing) * 2}) scale(${1 - (6 * Math.abs(swing)) / 61} ${1 - (Math.abs(swing) * 2) / 289}) translate(${-x} -387)`
          break
        }
        case 'guitar':
          transform = `rotate(${degrees(0.035 * force * damped(t, 285, 353))} ${pivot})`
          break
        case 'box':
          transform = `translate(${rattle * 8} ${-hop(t, 17 * k * k, 183)}) rotate(${degrees(-0.035 * rattle)} ${pivot})`
          break
      }
      node.setAttribute('transform', transform)
    }
  }
}
