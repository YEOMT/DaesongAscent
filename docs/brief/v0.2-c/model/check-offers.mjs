import assert from 'node:assert/strict'
import { starters, firstOffers, offer } from './offers.mjs'

const counts = { starters: 0, partialPlans: 0, fullPlans: 0, saturation: 0 }
const basic = ['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03']
const setKey = (ids) => [...ids].sort().join(',')
const seeds = [...Array.from({ length: 64 }, (_, i) => i), 20261226, 0xffffffff]

function check(input) {
  const { subject, owned, previous, period, starter } = input
  const allowed = Array.from({ length: 8 }, (_, i) => subject + '0' + (i + 1)).filter((id) => {
    if (['SC06', 'SC07'].includes(id)) return ['SC01', 'SC04', 'SC05'].some((k) => owned.includes(k))
    if (['TE06', 'TE08'].includes(id))
      return owned.includes('TE07') || ['TE01', 'TE04', 'TE05'].filter((k) => owned.includes(k)).length >= 2
    return true
  })
  const available = allowed.filter((id) => !owned.includes(id))
  const got = offer(input)
  assert.deepEqual(got, offer({ ...input, owned: [...owned].reverse(), previous: [...previous].reverse() }))
  assert.equal(got.length, 3)
  assert.equal(new Set(got).size, 3)
  assert.ok(got.every((x) => allowed.includes(x)))
  assert.equal(got.filter((x) => !owned.includes(x)).length, Math.min(available.length, 3))
  if (available.length >= 3) {
    const k = available.filter((id) => !previous.includes(id)).length
    assert.ok(got.filter((id) => !previous.includes(id)).length >= Math.min(2, k))
    if (available.length >= 4) assert.notEqual(setKey(got), setKey(previous))
  }
  if (period === 1 && owned.length === 8) {
    assert.deepEqual(got, firstOffers[starter])
    assert.notEqual(got, firstOffers[starter])
  }
  if (subject === 'SC' || subject === 'TE') {
    const sources = subject === 'SC' ? ['SC01', 'SC04', 'SC05'] : ['TE01', 'TE04', 'TE05', 'TE07']
    if (!sources.some((id) => owned.includes(id))) assert.ok(got.some((x) => sources.includes(x)))
  }
  return got
}
for (const [subject, opts] of Object.entries(starters)) {
  assert.equal(new Set(opts).size, 3)
  for (const starter of opts) {
    counts.starters++
    for (const seed of seeds) {
      function visit(owned, previous, index) {
        const period = [1, 4, 7][index]
        const cards = check({ subject, starter, owned, previous, seed, period })
        counts.partialPlans++
        if (period === 7) {
          counts.fullPlans += 4
          return
        }
        for (const pick of [...cards, null]) visit(pick ? [...owned, pick] : owned, cards, index + 1)
      }
      visit([...basic, starter], [], 0)
    }
    // 미보유 원형의 고갈과 같은 원형 여러 장도 별도 검증한다.
    for (let mask = 0; mask < 256; mask++) {
      const owned = Array.from({ length: 8 }, (_, i) => subject + '0' + (i + 1)).filter(
        (_, i) => mask & (1 << i),
      )
      check({
        subject,
        starter,
        owned: [...owned, ...owned],
        previous: firstOffers[starter],
        seed: mask,
        period: 7,
      })
      counts.saturation++
    }
  }
}
for (const bad of [
  { period: 20 },
  { starter: 'TE01' },
  { subject: 'XX' },
  { seed: -1 },
  { seed: 4294967296 },
  { previous: ['SC02'] },
]) {
  assert.throws(() =>
    offer({ subject: 'SC', starter: 'SC03', owned: ['SC03'], previous: [], period: 4, seed: 0, ...bad }),
  )
}
const repeats = { sameSet: 0, atLeastOneChanged: 0 }
for (let seed = 0; seed < 1000; seed++) {
  const s = { subject: 'SC', starter: 'SC03', seed }
  const first = offer({ ...s, owned: ['SC03'], period: 1 })
  assert.ok(first.includes('SC02'))
  const owned = ['SC03', 'SC02']
  const fourth = offer({ ...s, owned, period: 4, previous: first })
  const seventh = offer({ ...s, owned, period: 7, previous: fourth })
  if (setKey(fourth) === setKey(seventh)) repeats.sameSet++
  else repeats.atLeastOneChanged++
}
assert.equal(repeats.sameSet, 0)
console.log('PASS', counts, repeats)
