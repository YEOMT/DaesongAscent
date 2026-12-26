// 대송 등반 0.2-C 제안 모형. 브라우저와 Node에서 같은 입력에 같은 새 배열을 돌려준다.
export const starters = {
  EN: ['EN05', 'EN06', 'EN08'],
  SC: ['SC03', 'SC05', 'SC08'],
  TE: ['TE01', 'TE02', 'TE03'],
  PE: ['PE05', 'PE06', 'PE04'],
}

export const firstOffers = {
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

for (const table of [starters, firstOffers]) {
  for (const row of Object.values(table)) Object.freeze(row)
  Object.freeze(table)
}

// 같은 카드가 두 풀이를 이어 줄 수 있다. 경로는 선택을 강제하지 않는다.
const lines = {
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
const heat = ['SC01', 'SC04', 'SC05']
const parts = ['TE01', 'TE04', 'TE05']
const producers = { SC: heat, TE: [...parts, 'TE07'] }

// 보상 전용 동률 해소. 상태를 바꾸거나 전투·지도 난수를 소비하지 않는다.
function tie(seed, period, slot, id) {
  let x = seed ^ Math.imul(period, 0x9e3779b9) ^ Math.imul(slot + 1, 0x52dce729)
  for (const c of id) x = Math.imul(x ^ c.charCodeAt(0), 0x01000193)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}

export function offer({ subject, starter, owned, previous = [], seed, period }) {
  if (!Object.hasOwn(starters, subject) || !starters[subject].includes(starter))
    throw new RangeError('수강 과목과 첫 카드를 확인하세요.')
  if (![1, 4, 7].includes(period) || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError('교시 또는 시드 오류')
  if (!Array.isArray(owned) || !Array.isArray(previous) || ![0, 3].includes(previous.length))
    throw new TypeError('보유 카드와 직전 제안은 카드 ID 배열이어야 합니다.')
  const have = new Set(owned)
  const last = new Set(previous)
  const count = (row) => row.filter((id) => have.has(id)).length
  const hasHeat = count(heat) > 0
  const devices = have.has('TE07') || count(parts) >= 2
  const eligible = Array.from({ length: 8 }, (_, i) => subject + '0' + (i + 1)).filter((id) => {
    if (id === 'SC06' || id === 'SC07') return hasHeat
    if (id === 'TE06' || id === 'TE08') return devices
    return true
  })
  const first = firstOffers[starter]
  if (period === 1 && first.every((id) => !have.has(id) && !last.has(id))) return [...first]
  const fresh = eligible.filter((id) => !have.has(id))
  // 미보유 카드가 모자란 경우에만 보유 카드를 보충 후보로 허용한다.
  const pool = fresh.length >= 3 ? fresh : eligible
  const output = []
  const paths = lines[subject]
  const primary =
    count(paths[1]) > count(paths[0]) || (count(paths[1]) === count(paths[0]) && paths[1].includes(starter))
      ? 1
      : 0
  const supply = producers[subject] || []
  const need = supply.length > 0 && count(supply) === 0
  // 3장의 모든 순열을 점수화한다. 우선순위는 ① 미보유 ② 직전과 교체 최대 2장
  // ③ 생산자 단절 해소 ④ 연계와 다른 길 ⑤ 세 번째 새 얼굴 ⑥ 시드 순서.
  let best = -Infinity
  const score = (id, slot) => {
    const path = slot === 0 ? primary : 1 - primary
    let role = slot === 2 ? 0 : Number(paths[path].includes(id))
    if (slot === 0 && need && supply.includes(id)) role += 4
    if (slot === 0 && subject === 'TE' && devices && ['TE06', 'TE08'].includes(id)) role += 2
    return role * 100 + (last.has(id) ? 0 : 5) + tie(seed, period, slot, id) / 4294967296
  }
  const scores = pool.map((id) => [0, 1, 2].map((slot) => score(id, slot)))
  for (let i = 0; i < pool.length; i++)
    for (let j = 0; j < pool.length; j++) {
      if (i === j) continue
      for (let k = 0; k < pool.length; k++) {
        if (i === k || j === k) continue
        const ids = [pool[i], pool[j], pool[k]]
        const unused = ids.filter((id) => !have.has(id)).length
        const changed = ids.filter((id) => !last.has(id)).length
        const value =
          unused * 10000 + Math.min(2, changed) * 1000 + scores[i][0] + scores[j][1] + scores[k][2]
        if (value > best) {
          best = value
          output.splice(0, 3, ...ids)
        }
      }
    }
  return output
}
