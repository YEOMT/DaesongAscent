import additions from '../data094/relics094.json'
const weight = new Map(additions.filter((x) => x.weight).map((x) => [x.id, x.weight!]))
export function relicRoll094<T>(
  options: readonly T[],
  id: (item: T) => string,
  roll: (max: number) => number,
) {
  const values = options.map((o) => weight.get(id(o)) ?? 4)
  let ticket = roll(values.reduce((a, b) => a + b, 0))
  for (const [i, v] of values.entries()) {
    ticket -= v
    if (ticket < 0) return options[i]
  }
  throw Error('유물 추첨 범위 오류')
}
