import type { Place } from './integration/mint'

// Source coordinates in the 2001 × 786 plates. Destination feet sit 88.2% down
// the battle field. In the second section the lockers meet a slightly lower skirting board.
export function roomWindow(ratio: number, zone: number, place: Place, ground = 0.882) {
  const slices: { x: number; left: number; width: number; span: number }[] = []
  const base = zone === 1 && place === 'indoor' ? 701 : 693
  const height = Math.min(
    zone === 1 && place === 'indoor' ? 708 : 765,
    place === 'indoor' ? Math.max(735, 2001 / ratio) : 2001 / ratio,
  )
  const width = height * ratio
  const upper = base - ground * height
  if (place !== 'indoor' || ratio < 2.02) {
    // Keep the bench and radio on the visible side of each narrow view.
    const x = place === 'alley' ? 2001 - width : 0
    return { viewBox: [x, upper, width, height], slices }
  }
  // Splice only at a pair of painted mullions. Avoid every sun, moon,
  // paper plane, end prop and curtain, even on very wide landscape screens.
  const hallway = zone === 1
  const a = hallway ? 586 : 584
  const b = hallway ? 1000 : 994
  const c = hallway ? 1212 : 1195
  const d = hallway ? 1645 : 1612
  if (width < 2001) {
    const wideCut = width < 1690
    const seam = wideCut && !hallway ? 355 : a
    // Sunset and dawn contain a sun across the central sash. Crop to
    // the left of it, keeping both the plane and the disc intact.
    if (width < 1900) {
      const target = wideCut && hallway ? b : hallway ? 787 : 785
      const remove = target - seam
      const join = (seam * width) / (2001 - remove)
      slices.push(
        { x: 0, left: 0, width: join, span: seam },
        { x: join, left: target, width: width - join, span: 2001 - target },
      )
    } else slices.push({ x: 0, left: 0, width, span: 2001 })
  } else {
    const span = d - c
    const copies = Math.max(1, Math.round((width - 2001) / span) + 1)
    const panel = (width - 2001 + span) / copies
    slices.push({ x: 0, left: 0, width: c, span: c })
    for (let i = 0; i < copies; i++) slices.push({ x: c + i * panel, left: c, width: panel, span })
    slices.push({ x: width - (2001 - d), left: d, width: 2001 - d, span: 2001 - d })
  }
  return { viewBox: [0, upper, width, height], slices }
}
