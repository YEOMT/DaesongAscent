import { type Summary } from './measure'

const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + '%' : '해당 없음')
const fixed = (n: number | null) => (n === null ? '해당 없음' : n.toFixed(2))
const ratio = (n: number, d: number) => (!d ? '해당 없음' : fixed(n / d))
const table = (columns: string[], values: (string | number)[][]) =>
  [
    '| ' + columns.join(' | ') + ' |',
    '|' + columns.map(() => '---').join('|') + '|',
    ...values.map((r) => '| ' + r.join(' | ') + ' |'),
  ].join('\n')

export function report(all: Summary[], seeds: number) {
  const rows = all.filter((s) => !s.common)
  const common = all.filter((s) => s.common)
  const data = all.flatMap((r) => Object.values(r.rows))
  const sum = data.reduce((n, r) => n + r.n, 0)
  const timeout = data.reduce((n, r) => n + r.timeout, 0)
  const keys = (s: Summary) => [s.starter, s.route === 'NOISE' ? '일반' : '정예']
  const route = (label: string, r: string) => rows.filter((x) => x.route === r).map((x) => x.rows[label])
  const groups = [
    'G0',
    'G1',
    'G1a',
    'G1b',
    'G2-8',
    'G2-7',
    'G3-greedy',
    'G3-sequence',
    'G4-greedy',
    'G4-sequence',
    'G5-greedy',
    'G5-sequence',
  ]
  const sections = [
    '# 네 과목 자동 플레이 결과 · v0.2-B',
    '각 조건에서 시드 0~' +
      (seeds - 1) +
      '를 공유했다. 총 ' +
      sum.toLocaleString('en') +
      '회 실행했고 ' +
      timeout +
      '회가 계산 한도를 넘었다. [조건별 원자료](results.json)에는 시험 진입 횟수, 사망 교시, 생존자와 사망자 포함 체력, 사용 원형, 제안과 수령, 카드 지불, 교사 주기, 위험 노출, 전투 길이와 재현 명령을 기록했다. 과목·대표·길을 바꿔 같은 시드를 여러 번 사용했으므로 사람의 승률을 추정하는 자료로 쓸 수 없다.',
    '## 재현과 대조군',
    '```sh\nnpm run simulate:b -- --seeds ' +
      seeds +
      ' --workers 4 --out docs/verification/v0.2-b/simulation\nnpm run replay:run -- docs/verification/v0.2-b/simulation/proof/G4-EN-0-NOISE.json\n```',
    '시드 100개를 빠르게 검토할 때는 --seeds 100을 쓰고 --out을 별도의 폴더로 지정한다. 이전 규칙판의 [A 실험](../../v0.2-a/simulation.md)은 npm run simulate:run -- --seeds 1000으로 재현할 수 있다.',
    'G0은 펜만 쓴다. G1은 강화 펜 → 펜 → 필통 → 방어 순이다. G1a는 필통을 먼저 내고 G1b는 이에 더해 17교시 강화 대상을 필통으로 바꾼다. 이 네 가지는 첫 생존 적을 지목한다. G2-8은 대표를 쓰지 않는 8장, G2-7은 첫 전투 전 제거한 가상 7장 대조군이다. G3는 대표까지 쓰고 모든 보상을 거절한다. G4는 대표에 맞춘 세 보상을 모두 고른다. G0~G4는 상담을 건너뛰고 급식 회복, 정비 펜 강화를 고른다. 정예 추가 강화도 펜에 쓴다. G1b의 17교시만 예외다.',
    'G5는 G4에서 편집 정책을 바꾼 한 가지 예다. 일반에서는 교과서 한 장을 제거하고, 정예에서는 필통을 미리 강화하고 첫 강화 펜을 복제한다. 체력 68 초과 때는 필통을 예약하고 그 외에는 회복한다. 일반의 정비는 필통에 쓴다. 모든 편집의 최적 조합은 조사하지 않았다.',
    'greedy는 기존 한 장 선택기로 현재 실제 적 체력 손실, 동률이면 더 적게 맞는 카드를 선호한다. 사용 가능한 카드가 없을 때 보류 후 종료한다. sequence는 모든 과목에서 같은 예산으로 현재 공개된 손패의 서로 다른 명령열을 비교한다. 분기 32개까지 대상·선택 자원·모드·보류와 각 지점의 턴 종료를 평가한다. 드로우가 발생하면 뽑힌 원형을 평가에 쓰지 않고 실제 선택으로 손에 들어온 뒤 다시 판단한다. 처치와 생존, 실제로 주고받는 피해, 다음 공격과 장치·열 관리에 점수를 준다. 전체 게임 최적해를 구하는 정책은 아니다. [정책 코드](../../../../scripts/ascent/decide.ts)와 [등반 실행 코드](../../../../scripts/ascent/run.ts)를 함께 둔다.',
    '## 결과',
    '완주율과 최종 체력 평균을 병기했다. 평균은 사망 시 0을 넣었다. 생존자만 집계한 값은 원자료의 survivorMean이다. 한 칸의 분모는 ' +
      (seeds * 8).toLocaleString('en') +
      '회다.',
    table(
      ['정책', '일반 완주', '일반 체력', '정예 완주', '정예 체력'],
      groups.map((name) => [
        name,
        ...['NOISE', 'BROADCAST'].flatMap((r) => {
          const a = route(name, r)
          return [
            pct(
              a.reduce((n, x) => n + x.wins, 0),
              seeds * a.length,
            ),
            fixed(a.reduce((n, x) => n + x.meanHp!, 0) / a.length),
          ]
        }),
      ]),
    ),
    '## 같은 시드에서 세 보상의 효과',
    'sequence 기준이다. 공통 생존자의 시험 턴은 양쪽에서 모두 통과한 시드만 추려 각 조건의 중앙값을 뺀 수치다. 비교 셋은 완주율 차이(%p) · 사망 포함 체력 차이 · 공통 생존자 시험 턴 차이다. 시험 핵심 행동은 시험에 진입한 판을 분모로 삼았다.',
    table(
      [
        '대표',
        '경로',
        'G4 완주',
        'G4 체력',
        'G2-7 체력',
        'G4 − G3',
        'G4 − G2-7',
        '시험 핵심 행동',
        '승리 재현',
      ],
      rows.map((s) => {
        const g = s.rows['G4-sequence']
        const diff = (p: typeof g.pairG3) =>
          p
            ? [fixed(100 * p.winDelta!), fixed(p.hpDelta), p.turnDelta ?? '해당 없음'].join(' · ')
            : '해당 없음'
        return [
          ...keys(s),
          pct(g.wins, seeds),
          fixed(g.meanHp),
          fixed(s.rows['G2-7'].meanHp),
          diff(g.pairG3),
          diff(g.pairG2),
          pct(g.signature, g.entries),
          g.firstWin
            ? '[시드 ' + g.firstWin.seed + '](proof/G4-' + s.subject + '-' + s.path + '-' + s.route + '.json)'
            : '없음',
        ]
      }),
    ),
    '핵심 행동은 EN06 방출, EN05 반격, SC05 열을 쓴 분출, SC03 열 소비 냉각, TE02 가공된 기본기 사용, TE01 장치 방어 발동, PE05 기세를 사용한 착지, PE06 역전 조건의 득점·스파이크다. 시험까지 오기 전에 사용한 횟수는 이 비율에서 제외했다. 원자료의 effects는 전체 효과 횟수, exam. 접두사는 시험 중 횟수다.',
    '## 전투 길이와 위험',
    '각 교시의 중앙값 / 90백분위수를 진입한 판에서 구했다. 강공은 턴 시작에 보인 타격 합 20 이상이며 조건부 복제도 포함한다. 직전 턴부터 준비할 수 있었던 경우를 구별하려고 이전 행동을 함께 저장한다. 강공 전후 손실에는 자기 지불이 포함된다. 한 단계 20 이상 피격 판 수는 적 피해만 센다.',
    table(
      [
        '대표',
        '경로',
        '1교시',
        '4교시',
        '7교시',
        '시험',
        '시험 진입',
        '6턴 전 승리',
        '필통 후속 가능',
        '강공 전 체력',
        '강공 턴 손실',
        '20 이상 피격 판',
      ],
      rows.map((s) => {
        const g = s.rows['G4-sequence'],
          c = g.counts
        return [
          ...keys(s),
          ...[1, 4, 7, 20].map((p) => [g.turns[p].median, g.turns[p].p90].join(' / ')),
          g.entries,
          pct(g.short, g.entries),
          pct(c.canFollow ?? 0, c.seenCase),
          ratio(c.dangerHp, c.danger),
          ratio(c.dangerLoss, c.danger),
          g.peak20,
        ]
      }),
    ),
    '필통 후속 가능 비율은 첫 두 전투의 턴 시작 손패에 필통이 있을 때 같은 손에 다른 직접 공격을 쓸 수 있는 비율이다. 실제 손실 차가 20 이상인 선택지, 조사한 최선에서도 20 이상을 잃는 경우는 원자료의 risks를 본다. alternative는 서로 다른 두 선택지, forced는 현재 손의 모든 분기를 다 본 경우, unresolved는 탐색 한도나 새 드로우 때문에 판정을 유보한 경우다. 다음 위협에 투자하거나 역전을 준비할 수 있으므로 어느 선택을 실수로 규정하지 않았다.',
    '## 공통 적 대조',
    '시드와 수강 선택을 유지하고 각 전투의 첫 행동을 시작할 때마다 체력을 80으로 맞췄다. 1·4교시는 양 경로가 같아 일반만 사용했다. 7교시 두 경로는 스피커와 방송 사고다. 각 칸에 G3 → G4의 전투 턴 중앙값을 적었다.',
    table(
      ['대표', '교과서', '킥보드', '스피커', '방송 사고'],
      common
        .filter((s) => s.route === 'NOISE')
        .map((s) => {
          const val = (x: Summary, p: number) =>
            ['G3-sequence', 'G4-sequence'].map((g) => x.rows[g].turns[p].median).join(' → ')
          return [
            s.starter,
            val(s, 1),
            val(s, 4),
            val(s, 7),
            val(common.find((x) => x.starter === s.starter && x.route === 'BROADCAST')!, 7),
          ]
        }),
    ),
    '## 수치 하나씩 바꾸기',
    '기본 펜을 7에서 8로 바꾼 G1과 기본 빈틈 지속 시간·정예 가속 문턱을 바꾼 G1a다. 강화 펜은 10으로 고정했다. 가로 또는 세로로 한 변수씩 비교한다. 시험까지 진행한 전체 완주율이다.',
    table(
      ['비교', '일반', '정예'],
      [
        ['펜 7', 'G1'],
        ['펜 8', 'pen8'],
        ['빈틈 1 · 문턱 14', 'o1e14'],
        ['빈틈 1 · 문턱 18', 'G1a'],
        ['빈틈 2 · 문턱 14', 'o2e14'],
        ['빈틈 2 · 문턱 18', 'o2e18'],
      ].map(([label, name]) => [
        label,
        ...['NOISE', 'BROADCAST'].map((r) => {
          const a = route(name, r).filter(Boolean)
          return pct(
            a.reduce((n, x) => n + x.wins, 0),
            seeds * a.length,
          )
        }),
      ]),
    ),
    '## 측정 항목',
    '제안된 이름별 횟수는 offered, 채택은 adopted, 획득 실물을 실제 한 번이라도 쓴 횟수는 used다. 같은 이름의 복제본 사용으로 원본의 수를 늘리지 않는다. G4의 채택은 추천 경로를 따르도록 고정했다. 대표 첫 사용 시점은 starterTurn에 교시.턴별로 집계했다. 교사별로 두 번째 행동을 끝낸 주기와 완전 해결 횟수는 counts.cycles와 counts.solved다. 실제 플레이어 선호·조작 난도·재미는 측정하지 않았다.',
  ]
  return sections.join('\n\n') + '\n'
}
