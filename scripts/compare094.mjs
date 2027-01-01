import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const directory = 'docs/verification/v0.9.4/'
const load = (name) => JSON.parse(readFileSync(directory + name + '.json', 'utf8'))
const key = (row) => [row.starter, row.seed, row.route].join('/')
const catalog = [
  ['base-0-80', '행동 후보 80개'],
  ['base-1-14', '집중 Ⅰ'],
  ['base-2-14', '집중 Ⅱ'],
  ['base-3-14', '집중 Ⅲ'],
  ['rare-0-14', '희귀 학습과 우선 수령'],
  ['skip-0-14', '짝 카드 뒤 보상 거절'],
  ['upgrade-0-14', '첫 카드 강화 우선'],
  ['trade-0-14', '사회 · 교역권 사용'],
  ['history-0-80', '역사 · 자연 쇠퇴 평가'],
  ['art6-0-14', '미술 · 재생 상한 6, 후보 14개'],
  ['art6-0-80', '미술 · 재생 상한 6, 후보 80개'],
]
const rows = [
  '# 같은 시드의 추가 비교',
  '',
  '교과별로 시작 카드 3종과 각각 같은 적격 시드를 사용했다. 각 행의 분모는 경로별 출발 수다. 각 칸은 기준 → 비교 순서의 판수다. 10층 승리 열은 위험 경로만 집계한다.',
  '',
  '변경 조건 | 출발 | 10층 위험 승리 | 일반 20층 도달 | 일반 격파 | 위험 20층 도달 | 위험 격파 | 중단',
  '---|---:|---:|---:|---:|---:|---:|---:',
]
for (const [name, title] of catalog) {
  const data = load(name)
  const baseName = /^(history|art6).*80$/.test(name) ? 'base-0-80' : 'base-0-14'
  const index = new Map(load(baseName).map((row) => [key(row), row]))
  const keys = new Set(data.map(key))
  assert.equal(keys.size, data.length)
  const before = data.map((r) => index.get(key(r)))
  assert.ok(before.every(Boolean), name + ' contains unpaired seed')
  const equal = new Set()
  for (const r of data) {
    assert.ok(keys.has(key({ ...r, route: r.route === 'elite' ? 'easy' : 'elite' })))
    const group = data.filter((x) => x.starter === r.starter && x.route === r.route)
    equal.add(group.length)
  }
  assert.equal(equal.size, 1)
  const count = (items, route, field) => items.filter((r) => r.route === route && r[field]).length
  const column = (route, field) => [before, data].map((t) => count(t, route, field)).join(' → ')
  rows.push(
    [
      '[' + title + '](' + name + '.md)',
      data.length / 2,
      column('elite', 'after'),
      column('easy', 'reached'),
      column('easy', 'win'),
      column('elite', 'reached'),
      column('elite', 'win'),
      data.filter((r) => r.stalled).length,
    ].join(' | '),
  )
}
rows.push(
  '',
  '기준은 집중 없음, 행동 후보 14개, 첫 보상 짝 카드와 펜 우선 강화다. 역사와 미술의 후보 80개 대조는 폭 80의 같은 표본을 기준으로 삼았다. 희귀 조건은 학습 경로 해금과 수령 선호를 함께 바꾼 플레이 방식이다. 어느 한 효과만 분리한 추정치는 아니다.',
  '',
  '역사의 자연 쇠퇴는 자동 선택의 턴 종료 평가에서만 반영했다. 미술 상한 6은 검증 전용 묶음에서만 변경했다. 제품의 실제 상한은 8이다. 기본 판정은 동일한 명세를 사용한다. 각 조건의 표본이 작아 실제 플레이어 성적이나 확정 변경의 근거로 쓰지 않는다.',
)
writeFileSync(directory + 'comparisons.md', rows.join('\n') + '\n')
