import type { Row } from './measure'

export function report(rows: Row[], seeds: number, proofs: Record<string, string>) {
  const total = rows.reduce((n, r) => n + r.n, 0)
  const output = [
    '# C 실제 엔진 검증',
    '',
    '시드 수 ' +
      seeds +
      '개, 총 ' +
      total +
      '판. 재생 가능한 승리 기록 ' +
      Object.keys(proofs).length +
      '건.',
    '',
    '| 출발 | 경로 | 조건 | 4교시 | 승리 | 전체 |',
    '|---|---|---|---|---:|---:|',
  ]
  for (const { trial: t, wins, n } of rows)
    output.push('| ' + [t.starter, t.route, t.kind, t.four ?? '기본', wins, n].join(' | ') + ' |')
  return output.join('\n') + '\n'
}
