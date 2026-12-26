import { it, expect } from 'vitest'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { firstOffers, subjects, starterOptions, offer } from '../src/run'

type Input = Parameters<typeof offer>[0]
it('C 첫 제안 12종과 66시드, 수령·거절 경로 50,688건, 보유 포화 3,072건의 순서까지 기준 모형과 같다', async () => {
  const reference = await import(pathToFileURL(resolve('docs/brief/v0.2-c/model/offers.mjs')).href)
  expect(firstOffers).toEqual(reference.firstOffers)
  const basic = ['BA01', 'BA01', 'BA01', 'BA02', 'BA02', 'BA02', 'BA03']
  const seeds = [...Array.from({ length: 64 }, (_, i) => i), 20261226, 0xffffffff]
  let partial = 0,
    leaves = 0,
    saturation = 0
  function match(input: Input) {
    const cards = offer(input)
    const model = reference.offer(input)
    const other = offer({
      ...input,
      owned: [...input.owned].reverse(),
      previous: [...(input.previous ?? [])].reverse(),
    })
    if (
      cards.join() !== model.join() ||
      cards.join() !== other.join() ||
      new Set(cards).size !== 3 ||
      cards === firstOffers[input.starter]
    )
      throw Error(JSON.stringify({ input, cards, model, other }))
    return cards
  }
  for (const subject of subjects) {
    expect(starterOptions(subject)).toEqual(reference.starters[subject])
    for (const starter of starterOptions(subject)) {
      for (const seed of seeds) {
        const visit = (owned: string[], previous: string[], period: 1 | 4 | 7) => {
          const cards = match({ subject, starter, seed, owned, previous, period })
          partial++
          if (period === 7) {
            leaves += 4
            return
          }
          for (const pick of [...cards, null])
            visit(pick ? [...owned, pick] : owned, cards, period === 1 ? 4 : 7)
        }
        visit([...basic, starter], [], 1)
      }
      for (let mask = 0; mask < 256; mask++) {
        const owned = Array.from({ length: 8 }, (_, i) => subject + '0' + (i + 1)).filter(
          (_, i) => mask & (1 << i),
        )
        match({
          subject,
          starter,
          seed: mask,
          owned: [...owned, ...owned],
          previous: firstOffers[starter],
          period: 7,
        })
        saturation++
      }
    }
  }
  expect({ partial, leaves, saturation }).toEqual({ partial: 16632, leaves: 50688, saturation: 3072 })
}, 90000)

it('다른 과목·교시·정수 범위·잘못된 직전 제안에는 추첨하지 않는다', () => {
  const input: Input = { subject: 'SC', starter: 'SC03', owned: ['SC03'], previous: [], period: 4, seed: 0 }
  for (const bad of [
    { subject: 'XX' },
    { period: 20 },
    { starter: 'TE01' },
    { seed: -1 },
    { seed: 2 ** 32 },
    { seed: 2.8 },
    { previous: ['SC02'] },
  ]) {
    expect(() => offer({ ...input, ...bad } as Input)).toThrow()
  }
})
