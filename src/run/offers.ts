import type { Subject } from './types'

// The three roles are deliberately internal. Display the winning permutation
// without reordering, including after a reload or a declined reward.
export const firstOffers: Record<string, readonly string[]> = {
  EN05: ['EN07', 'EN03', 'EN01'],
  EN06: ['EN03', 'EN07', 'EN01'],
  EN08: ['EN04', 'EN03', 'EN01'],
  SC03: ['SC05', 'SC04', 'SC02'],
  SC05: ['SC02', 'SC03', 'SC08'],
  SC08: ['SC05', 'SC04', 'SC03'],
  TE01: ['TE05', 'TE07', 'TE04'],
  TE02: ['TE07', 'TE05', 'TE04'],
  TE03: ['TE04', 'TE07', 'TE05'],
  PE05: ['PE07', 'PE03', 'PE01'],
  PE06: ['PE03', 'PE07', 'PE01'],
  PE04: ['PE05', 'PE06', 'PE01'],
}
export const lines = {
  EN: [
    ['EN06', 'EN03', 'EN02', 'EN05'],
    ['EN05', 'EN07', 'EN08', 'EN04'],
  ],
  SC: [
    ['SC05', 'SC02', 'SC01', 'SC08'],
    ['SC03', 'SC04', 'SC07', 'SC06'],
  ],
  TE: [
    ['TE02', 'TE05', 'TE04', 'TE03'],
    ['TE01', 'TE07', 'TE06', 'TE08'],
  ],
  PE: [
    ['PE05', 'PE04', 'PE07', 'PE08'],
    ['PE06', 'PE03', 'PE02', 'PE01'],
  ],
}
for (const row of Object.values(firstOffers)) Object.freeze(row)
Object.freeze(firstOffers)
const parts = ['TE01', 'TE04', 'TE05']
const producers: Record<Subject, string[]> = {
  SC: ['SC01', 'SC04', 'SC05'],
  TE: [...parts, 'TE07'],
  EN: [],
  PE: [],
}

function tie(seed: number, period: number, slot: number, id: string) {
  let x = seed ^ Math.imul(period, 0x9e3779b9) ^ Math.imul(slot + 1, 0x52dce729)
  for (const c of id) x = Math.imul(x ^ c.charCodeAt(0), 0x01000193)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32
}

export interface OfferInput {
  subject: Subject
  starter: string
  owned: readonly string[]
  previous?: readonly string[]
  period: 1 | 4 | 7
  seed: number
}

// Mirrors docs/brief/v0.2-c/model/offers.mjs. Tie values never consume a
// shuffle, encounter roll or other stateful random stream.
export function offer({ subject, starter, owned, previous = [], period, seed }: OfferInput): string[] {
  if (
    !Object.hasOwn(lines, subject) ||
    typeof starter !== 'string' ||
    !Object.hasOwn(firstOffers, starter) ||
    !starter.startsWith(subject)
  )
    throw new RangeError('수강 과목과 첫 카드 불일치')
  if (![1, 4, 7].includes(period) || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError('보상 교시 또는 시드가 잘못됐습니다.')
  if (!Array.isArray(owned) || !Array.isArray(previous) || ![0, 3].includes(previous.length))
    throw new TypeError('보유 카드와 직전 제안을 확인하세요.')
  const have = new Set(owned),
    last = new Set(previous)
  const first = firstOffers[starter]
  if (period === 1 && first.every((id) => !have.has(id) && !last.has(id))) return [...first]
  const count = (ids: string[]) => ids.reduce((n, id) => n + Number(have.has(id)), 0)
  const devices = have.has('TE07') || count(parts) >= 2
  const needSupply = !!producers[subject].length && !count(producers[subject])
  const eligible = Array.from({ length: 8 }, (_, i) => subject + '0' + (i + 1)).filter((id) => {
    if (id === 'TE06' || id === 'TE08') return devices
    if (id === 'SC06' || id === 'SC07') return !needSupply
    return true
  })
  const fresh = eligible.filter((id) => !have.has(id))
  const pool = fresh.length >= 3 ? fresh : eligible
  const pair = lines[subject]
  const gap = count(pair[1]) - count(pair[0])
  const main = gap > 0 || (!gap && pair[1].includes(starter)) ? 1 : 0
  const choices = pool.map((id) => {
    const changed = Number(!last.has(id))
    let role = Number(pair[main].includes(id))
    if (needSupply && producers[subject].includes(id)) role += 4
    if (devices && (id === 'TE06' || id === 'TE08')) role += 2
    return {
      id,
      fresh: Number(!have.has(id)),
      changed,
      a: 100 * role + 5 * changed + tie(seed, period, 0, id),
      b: 100 * Number(pair[1 - main].includes(id)) + 5 * changed + tie(seed, period, 1, id),
      c: 5 * changed + tie(seed, period, 2, id),
    }
  })
  let best = -Infinity
  let result: string[] = []
  for (const a of choices)
    for (const b of choices)
      if (b !== a)
        for (const c of choices) {
          if (c === a || c === b) continue
          const score =
            (a.fresh + b.fresh + c.fresh) * 10000 +
            Math.min(2, a.changed + b.changed + c.changed) * 1000 +
            a.a +
            b.b +
            c.c
          if (score > best) {
            result = [a.id, b.id, c.id]
            best = score
          }
        }
  return result
}
