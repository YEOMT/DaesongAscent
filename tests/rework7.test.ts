import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { anchor076 } from '../src/ui/mintCassette/integration/anchors076'
import { mintURL } from '../src/ui/mintCassette/integration/assets'
import { anchors } from '../src/ui/mintCassette/integration/draw'
import { actorVisual, isEliteVisual, sheet, type Pose } from '../src/ui/mintCassette/integration/mint'
import actors from '../src/ui/mintCassette/mint/actors.json'

// Values from the delivered asset map, independent of the runtime registry.
const approved = [
  [
    'technology',
    undefined,
    'technology',
    39,
    51,
    '4dcd16e7316c18ff65caf39c8aa85793deaaf62852555c5c6753b29ce616fd7f',
  ],
  ['music', undefined, 'music', 34, 193, 'e5734709fde95da70f7b0d066d2628d3368987aab3ead0c6087414b51c35e1e6'],
  ['math', undefined, 'math', 31, 225, 'd963fec5a07c63a8cd91773572917f4a0a517ff0029fff7abf15b0bd95130230'],
  [
    'gradCamera',
    'DAWN_PHOTO',
    'gradCamera',
    56,
    171,
    '194bd4c81aecd32fa7e9ed61572ac1f6567c46f7db52aed8833808f1faffbb1d',
  ],
  [
    'tornBook',
    'DAWN_PHOTO',
    'tornBookElite',
    69,
    133,
    '50d0ef89b5e61f1292aa85c85dd75cff5e23d8f9b91f7a0e7d8c500faccfd435',
  ],
  [
    'broom',
    'DAWN_HALL',
    'broomElite',
    51,
    191,
    'a88955594a22031c724f1fa974ecac1c02c7a104eda1d298aaca7a2c96215e77',
  ],
  [
    'gradBanner',
    'DAWN_HALL',
    'gradBanner',
    55,
    146,
    '9812161e46d0a82dc1bbf42189217d1d8c94bfb77bad0846a9ad2debcde28566',
  ],
] as const
const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex')
const read = (path: string) => readFileSync('src/ui/mintCassette/mint/' + path)

it('리워크 7종의 원화와 640셀 30컷, 위치와 도구별 기준점이 적용본과 일치한다', () => {
  const rows: unknown[] = []
  for (const [id, encounter, stem, ex, ey, digest] of approved) {
    const actor = actorVisual(id, encounter)
    const path = 'actors/rework7/' + stem + '.png'
    const png = read(path)
    expect(mintURL(path)).toBeTruthy()
    expect(sha(png)).toBe(digest)
    expect(actor.sheet).toBe(path)
    expect(actor.size).toEqual([1920, encounter ? 640 : 1280])
    expect(actor.size).toEqual([png.readUInt32BE(16), png.readUInt32BE(20)])
    expect(png[25]).toBe(6)
    expect(actor.exit).toBe(actors[id].exit)
    expect(actor.emit).toEqual([ex, ey])
    expect(anchor076(id, 'attack', encounter)?.emit).toEqual([ex, ey])
    const idle = anchor076(id, 'idle', encounter)!
    expect(actor.hurt).toEqual(idle.hurt)
    expect(anchors(id, encounter)).toMatchObject({ ...idle, second: idle.emit })
    const poses: Pose[] = encounter
      ? ['idle', 'attack', 'hurt']
      : ['idle', 'windup', 'attack', 'follow', 'guard', 'hurt']
    expect(Object.keys(actor.frames).sort()).toEqual([...poses].sort())
    for (const [i, pose] of poses.entries()) {
      const { src, dst, path: url, size } = sheet(id, pose, encounter)
      expect(url).toBe(path)
      expect(size).toEqual(actor.size)
      const [x, y, w, h] = src
      const [l, t, width, height] = dst
      const col = (i % 3) * 640,
        row = Math.floor(i / 3) * 640
      expect(x >= col && y >= row && w > 0 && h > 0 && x + w <= col + 640 && y + h <= row + 640).toBe(true)
      expect(l >= 0 && t >= 0 && width > 0 && height > 0 && l + width <= 256 && t + height <= 256).toBe(true)
      expect(Math.abs(width / w - height / h)).toBeLessThan(0.00005)
      const { emit, hurt, guard, grip } = anchor076(id, pose, encounter)!
      for (const [u, v] of [emit, hurt, guard, ...(encounter ? [] : [grip!])]) {
        expect(u >= l - 1 && u <= l + width + 1 && v >= t - 1 && v <= t + height + 1).toBe(true)
      }
      rows.push([id, pose, src, dst, emit, hurt, guard, grip])
    }
  }
  // Hash ordered tuples from frames.json + anchors-256.json, retaining decimal precision.
  expect(rows).toHaveLength(30)
  expect(sha(JSON.stringify(rows))).toBe('27082df28e9ce0d8a870d4d6367707e53fb182a33d27db8d904f135562d66f86')
})

it('두 정예 편성에서만 시트와 기준점을 함께 바꾸고, 일반전·축제·도감으로 돌아오면 복구한다', () => {
  for (const [id, required] of approved) {
    const original = actors[id]
    for (const encounter of [
      undefined,
      'DAWN_PHOTO',
      'BROOM',
      'DAWN_HALL',
      'TORN_BOOK',
      'FEST_SWEEP',
      required,
      undefined,
    ]) {
      const elite = !!required && encounter === required
      expect(isEliteVisual(id, encounter)).toBe(elite)
      if (!elite) {
        expect(actorVisual(id, encounter)).toBe(original)
        expect(sheet(id, 'attack', encounter).path).toBe(original.sheet)
        if (required) {
          expect(anchor076(id, 'idle', encounter)).toBeUndefined()
          expect(anchors(id, encounter).emit).toEqual(original.emit)
        }
        continue
      }
      expect(sheet(id, 'idle', encounter).path).not.toBe(original.sheet)
      for (const pose of ['windup', 'follow', 'guard'] as const) {
        expect(sheet(id, pose, encounter)).toEqual(sheet(id, 'idle', encounter))
        expect(anchor076(id, pose, encounter)).toEqual(anchor076(id, 'idle', encounter))
      }
    }
  }
})

it('여학생과 국어, 일반전 소품의 공유 원화를 유지하면서 기술과 수학의 구 단독 시트만 제외한다', () => {
  for (const [id, path, digest] of [
    ['girl', 'actors/girl.png', '52e662cf0db6fbb354ed172741bafa8c6e3307eeb5b5a37f59cf9aabcf252477'],
    ['korean', 'actors/teachers05.png', 'e1cbe0204a93f1c54f744e03202e902294eb511a0cf7b3a63cae3b0da66908d9'],
    [
      'gradCamera',
      'actors/objects07.png',
      '3454ec7055b609ebb925259c95058bfa61e6d2ba323f3fc66437a0f930ea5778',
    ],
    ['tornBook', 'actors/library.png', 'b1a623ee25354717701dd0734ea50fe7d0ee67ff7a48e969abb05dd74c560ace'],
    ['broom', 'actors/lunch.png', 'ac4a2a28a5ebc69d208ba71473ec8717017c2ab37e05a5999a24a0fb350a6341'],
  ] as const) {
    expect(sheet(id).path).toBe(path)
    expect(mintURL(path)).toBeTruthy()
    expect(sha(read(path))).toBe(digest)
  }
  expect(sheet('gradBanner').path).toBe(sheet('lateSheets').path)
  expect(sheet('gradBanner').path).toBe('actors/objects07.png')
  expect(() => mintURL('actors/math.png')).toThrow('Missing Mint Cassette asset')
  expect(() => mintURL('actors/technology076.png')).toThrow('Missing Mint Cassette asset')
})
