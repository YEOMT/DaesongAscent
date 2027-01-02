// Input cells partition the visible part of the hand. Only the drawing
// overlaps its neighbours. The first and last cells never need scrolling.
export function handLayout(width: number, height: number, count: number) {
  if (!count || !width || !height) return []
  const gutter = Math.min(15, Math.ceil(width * 0.02))
  const room = width - 2 * gutter
  const landscape = height < 178 && width > 350
  const space = height - (height >= 165 ? 24 : 17)
  const w = Math.floor(
    Math.min(
      room,
      Math.max(106, Math.min(landscape ? space * 0.98 : space * 0.72, width < 510 ? width * 0.36 : 199)),
    ),
  )
  const h = Math.min(space, Math.round(w * 1.4))
  const step = count < 2 ? 0 : Math.min(w + Math.min(12, w * 0.08), (room - w) / (count - 1))
  const x = (width - w - step * (count - 1)) / 2
  const arc = count > 1 && step < w ? Math.min(8, height * 0.03) : 0
  return Array.from({ length: count }, (_, i) => {
    const pos = count === 1 ? 0 : (2 * i) / (count - 1) - 1
    const hit = i === count - 1 ? w : Math.min(step, w)
    return {
      left: x + step * i,
      hit,
      w,
      h,
      top: (height - h) * 0.55 + arc * 0.72 * pos ** 2,
      tilt: pos * arc * 0.22,
    }
  })
}
