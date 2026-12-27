// Same Vite URL strategy as mintCassette/integration/assets.ts.
// The 200x280 registry remains the source for fusion, mini and legacy frames.
const frames074 = import.meta.glob<string>('./frames/*/*.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})
const grades = new Map([
  ['일반', 'common'],
  ['고급', 'advanced'],
  ['희귀', 'rare'],
  ['전설', 'legend'],
])
export function frame074(grade: string) {
  const key = grades.get(grade)
  if (!key) return undefined
  const portrait = frames074['./frames/portrait/' + key + '.svg']
  const compact = frames074['./frames/compact/' + key + '.svg']
  if (!portrait || !compact) return undefined
  return {
    '--portrait074': 'url("' + portrait + '")',
    '--compact074': 'url("' + compact + '")',
  }
}
