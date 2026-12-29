import { relics091 } from '../../../content/relics091'

// Keep the supplied PNGs intact. The two sheets have uneven margins and
// slightly different row heights, so the square crops follow the ink.
type Cell = [number, number, number]
const concept: Record<string, Cell> = {
  R62: [96, 99, 496],
  R66: [652, 75, 525],
  B06: [94, 678, 498],
  B08: [647, 653, 535],
}
const second: Record<string, Cell> = {
  B13: [39, 59, 315],
  B14: [385, 59, 315],
  B15: [744, 61, 316],
  B16: [1088, 56, 324],
  B17: [33, 385, 331],
  B18: [380, 377, 334],
  B19: [724, 378, 330],
  B20: [1089, 383, 325],
  B21: [32, 718, 330],
  B22: [373, 705, 347],
  B23: [730, 718, 336],
  B24: [1080, 721, 348],
}

export function relicCell091(id: string) {
  const cell = concept[id] ?? second[id]
  if (!cell) return
  const [x, y, size] = cell
  return {
    path: concept[id] ? 'relicSheets/Concepts.png' : 'relicSheets/Second.png',
    width: concept[id] ? 1254 : 1448,
    height: concept[id] ? 1254 : 1086,
    viewBox: [x, y, size, size].join(' '),
  }
}

export function relicArt091(id: string) {
  return relics091[id]?.art === '후속 승계' ? relics091[id].origin : id
}
