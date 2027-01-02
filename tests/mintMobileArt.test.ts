import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mintURL } from '../src/ui/mintCassette/integration/assets'
import { sheet } from '../src/ui/mintCassette/integration/mint'
import { anchor076 } from '../src/ui/mintCassette/integration/anchors076'
import { roomWindow } from '../src/ui/mintCassette/roomWindow'
import { propMotion } from '../src/ui/mintCassette/props'

it('복사기와 줄넘기 원본 및 6개 자세, 공용 원화와 독립된 접점', () => {
  for (const [id, encounter, stem, hash] of [
    ['textbook', 'PRINT94', 'copier', '3be97d31aea93723f368e70c52921ab83c89aef078223d5e8fb7db154ed650e9'],
    ['senior', 'ROPE94', 'jump-rope', '2da902db84b2074e5d6f5f92a706230b3e462a62ec26c3c7d5625a7f503b9acb'],
  ] as const) {
    const path = 'actors/' + stem + '.png'
    const png = readFileSync('src/ui/mintCassette/mint/' + path)
    expect(createHash('sha256').update(png).digest('hex')).toBe(hash)
    expect(mintURL(path)).toBeTruthy()
    for (const pose of ['idle', 'attack', 'hurt'] as const) {
      const frame = sheet(id, pose, encounter)
      expect(frame.path).toBe(path)
      expect(frame.size).toEqual([2172, 724])
      const [x, y, w, h] = frame.src,
        [left, top, width, height] = frame.dst
      expect(x >= 0 && y >= 0 && x + w <= 2172 && y + h <= 724).toBe(true)
      expect(width / height).toBeCloseTo(w / h, 6)
      expect(left + width / 2).toBeCloseTo(128)
      expect(top + height).toBeCloseTo(227)
      const { emit, hurt } = anchor076(id, pose, encounter)!
      for (const [u, v] of [emit, hurt])
        expect(u >= left && u <= left + width && v >= top && v <= top + height).toBe(true)
    }
    expect(sheet(id, 'windup', encounter)).toEqual(sheet(id, 'idle', encounter))
  }
  expect(sheet('senior', 'attack', 'MIC94')).toEqual(sheet('senior', 'attack'))
  expect(sheet('textbook', 'hurt', 'BOOK')).toEqual(sheet('textbook', 'hurt'))
  expect(sheet('gradCamera', 'idle', 'CAM94')).toEqual(sheet('gradCamera', 'idle'))
})

it('강타는 지연 후 한 번 뛰고 작게 반동, 약타와 완전 방어는 정지', () => {
  const hit = { loss: 25, age: 184, teacher: false, x: 0.78 }
  expect(propMotion(hit)?.height).toBeCloseTo(41.6, 1)
  expect(propMotion({ ...hit, age: 82 })?.height).toBe(0)
  expect(propMotion({ ...hit, age: 350 })?.height).toBeCloseTo(5.75, 1)
  expect(propMotion({ ...hit, age: 405 })?.height).toBe(0)
  expect(propMotion({ ...hit, loss: 14 })).toBeUndefined()
  expect(propMotion({ ...hit, teacher: true, loss: 0 })).toBeUndefined()
  expect(propMotion({ ...hit, x: 0.2, age: 158, teacher: true, loss: 20 })?.height).toBeCloseTo(35.55, 1)
})
it('세로 자르기, 가로 창틀 확장 시 양 끝 소품 및 해와 달은 한 개', () => {
  // Distinctive props, sun, moon and paper plane in each original plate.
  const motifs = [
    [117, 1898, 1958],
    [82, 1810, 1940],
    [110, 987, 1880],
    [116, 1709, 1902],
    [116, 966, 1020, 1712, 1900],
  ]
  for (let zone = 0; zone < 5; zone++)
    for (const ratio of [0.8, 1.2, 2.03, 2.3, 2.5, 2.7, 3.5, 5.3, 7.1]) {
      const {
        slices,
        viewBox: [, y, width, height],
      } = roomWindow(ratio, zone, 'indoor')
      expect(y + height * 0.882).toBeCloseTo(zone === 1 ? 701 : 693)
      expect(y >= 0 && y + height <= 786).toBe(true)
      if (ratio < 2.02) {
        expect(slices).toHaveLength(0)
        continue
      }
      expect(slices.reduce((n, row) => n + row.width, 0)).toBeCloseTo(width)
      for (const x of motifs[zone])
        expect(slices.filter((s) => s.left <= x && s.left + s.span > x)).toHaveLength(1)
    }
})
