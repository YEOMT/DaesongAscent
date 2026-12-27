import storyRelics from '../../data071/relics071.json'
import dawnCards from '../../data07/cards07.json'
import dawnPairs from '../../data07/pairs07.json'
import dawnRelics from '../../data07/relics07.json'
import visual from '../../data07/visual07.json'
import { faces07 } from './faces07'
import cards from '../../data05/cards05.json'
import relics from '../../data05/relics05.json'
import pairs from '../../data05/pairs05.json'

import mathArt from '../../data06/cards06.json'
import festivalPairs from '../../data06/pairs06.json'
import festivalRelics from '../../data06/relics06.json'

// {base/upgrade} variants are display copy only. Combat never parses these lines.
const faces: Record<string, [string, string, string?]> = {
  ...faces07,
  MA01: ['결산 · 7 피해', '수열 1칸당 +{4/5} · 3칸부터 방어 4'],
  MA02: ['방어 {10/13}', '직전 기본 비용 2면 6 피해'],
  MA03: ['{3/6} 피해', '다음 비용 2를 1 할인 · 턴당 1회'],
  MA04: ['{3/5} 피해', '소멸'],
  MA05: ['{10/13} 피해', '직전 기본 비용 2면 방어 6'],
  MA06: ['방어 {9/12}', '절약 1당 방어 4 추가 · 최대 8'],
  MA07: ['방어 {5/8}', '수열을 이으면 1장 뽑기'],
  MA08: ['{4/5} 피해', '직전과 같은 비용이면 한 번 더'],
  MA09: ['{1/2}장 뽑기', '손에서 한 장 1 할인 · 소멸'],
  MA10: ['결산 · 방어 {4/7}', '수열 1칸당 방어 3 추가'],
  MA11: ['2장 뽑기', '직전 기본 비용 2면 방어 {9/13}'],
  MA12: ['비용 3 이상 2 할인', '이번 턴 다음 1장{/ · 1장 뽑기} · 소멸'],
  MA13: ['{5/6}×2 피해', '절약 1당 1타 추가 · 최대 2타 추가'],
  MA14: ['결산 · 전체 {8/11} 피해', '칸당 +4 · 3칸부터 1장 뽑기'],
  MA15: ['방어 {5/8}', '같은 비용이면 다음 턴 방어 5'],
  MA16: ['2장 뽑기{/ · 방어 3}', '수열이 안 이어지면 1장 버리기'],
  MA17: ['방어 {5/8}', '다음 비용 2 이상 1 할인 · 턴당 1회'],
  MA18: ['전체 {7/9} 피해', '직전과 같은 비용이면 한 번 더'],
  MA19: ['방어 {16/20}', '수열을 이으면 전체 9 피해'],
  MA20: ['{3/4}장 뽑기 · 소멸', '기본 비용이 큰 두 장 각각 1 할인'],
  AR01: ['{6/8} 피해', '빨강 위에서 5 피해 추가'],
  AR02: ['방어 {6/8}', '빨강 위에서 전체 3 피해'],
  AR03: ['방어 {5/8}', '파랑 위에서 방어 8 추가'],
  AR04: ['{5/8} 피해', '빨강 위에서 1장 뽑기'],
  AR05: ['{10/13} 피해', '파랑 방어 8 · 노랑 다른 적 6 피해'],
  AR06: ['1장 뽑기{/ · 방어 3} · 소멸', '다음 한 장까지 밑색 유지'],
  AR07: ['1장 뽑기{/ · 방어 4}', '밑색 선택'],
  AR08: ['전체 {7/10} 피해', '파랑·노랑 위에서 4 피해 추가'],
  AR09: ['{6/9} 피해', '파랑 위에선 파랑 유지'],
  AR10: ['방어 {6/9}', '밑색 유지'],
  AR11: ['2장 뽑기', '노랑 위에서 방어 {6/9}'],
  AR12: ['{9/12} 피해 · 빨강 +7', '파랑 방어 9 · 노랑 2장 뽑기'],
  AR13: ['방어 {11/15}', '밑색 유지 · 다음 턴에도 복원'],
  AR14: ['전체 {10/13} 피해 · 소멸', '빨강 위에서 한 번 더'],
  AR15: ['{3/5} 피해 · 소멸', '파랑 위에서 1장 뽑기'],
  AR16: ['{4/5}×2 피해', '빨강 위에서 2타 추가'],
  AR17: ['{1/2}장 뽑기 · 소멸', '다음 두 장까지 밑색 유지'],
  AR18: ['방어 {10/14}', '빨강 전체 6 피해 · 노랑 2장 뽑기'],
  AR19: ['방어 {7/10}', '파랑이면 다음 턴 방어 9'],
  AR20: ['{12/16} 피해 · 밑색 유지', '빨강 +9 · 파랑 방어 12 · 노랑 3장 뽑기 · 소멸'],
  MA_KO: ['9 피해', '2칸부터 원고만큼 추가 · 최대 10'],
  MA_EN: ['방어 10', '2칸부터 방어 절반 피해 · 최대 12'],
  MA_SC: ['5×2 피해', '칸당 열 1을 식히고 그만큼 추가 타격'],
  MA_TE: ['결산 · 방어 10', '칸당 부품 1 · 최대 2'],
  MA_PE: ['결산 · 9 피해', '칸당 +2 · 기세 1로 +6'],
  MA_MU: ['결산 · 8 피해', '칸당 +4 · 셋째면 끝 숫자 유지'],
  AR_KO: ['9 피해 · 원고 삭제', '공격 원고 방어 8 · 방어 원고 +8 피해'],
  AR_EN: ['방어 11', '파랑이면 첫 완전 방어에 9 피해 반격'],
  AR_SC: ['9 피해', '열 1로 빨강 +9 · 파랑 방어 9'],
  AR_TE: ['방어 10', '부품 1로 다음 한 장까지 밑색 유지'],
  AR_PE: ['방어 7', '빨강 기세 2 · 파랑 회피 1'],
  AR_MU: ['8 피해 · 셋째면 색 효과 두 배', '빨강 +5 · 파랑 방어 5 · 노랑 1장 뽑기'],
  MA_AR: ['10 피해', '직전 기본 비용 1이면 +6 · 직전 방어면 방어 8'],
  KO01: ['{5/7} 피해', '원고를 지워 절반 추가 (최대 6)', '원고 수치를 반으로 나누고 소수점 이하는 버린다.'],
  KO02: ['방어 5', '공격 원고를 지워 방어 {5/8} 추가'],
  KO03: ['방어 {5/8} · 원고 보관', '없으면 방어 {5/8} 기록 후 보관'],
  KO04: ['{12/15} 피해', '공격 {12/15} 기록'],
  KO05: ['5 피해', '방어 원고를 지워 {6/9} 피해 추가'],
  KO06: [
    '6 피해',
    '보관 원고를 지워 {7/10} 피해 추가',
    '원고를 보관한 턴에는 이 카드를 손에 한 번 남긴다. 다음 시작 손패 한 칸을 차지한다.',
  ],
  KO07: ['방어 {13/16}', '방어 {13/16} 기록'],
  KO08: ['공격 {9/13} 기록', '1장 뽑기'],
  KO09: ['{6/9} 피해', '원고가 없으면 공격 {6/9} 기록'],
  KO10: ['1장 뽑기{/ · 방어 4}', '원고 보관'],
  KO11: ['방어 {6/9}', '원고의 공격과 방어 전환'],
  KO12: ['8 피해', '원고를 지워 그만큼 방어 (최대 {12/16})'],
  KO13: ['{3/4}×3 피해', '원고를 지워 첫 타에 최대 9 추가'],
  KO14: ['전체 {8/11} 피해', '보관 원고를 지워 전체 최대 10 추가'],
  KO15: ['방어 {6/9}', '보관한 원고가 있으면 1장 뽑기'],
  KO16: ['{5/8} 피해', '공격 원고를 지워 이번 턴 빈틈 1'],
  KO17: ['원고를 지워 {1/2}장 뽑기', '원고 필요 · 소멸'],
  KO18: ['원고 +{6/9} (최대 18) · 보관', '없으면 공격 {6/9}부터'],
  KO19: ['원고를 지워 피해 또는 방어 (최대 {15/19})', '없으면 방어 7'],
  KO20: [
    '{10/14} 피해 · 소멸',
    '원고를 지워 최대 12 추가 후 방어로 기록',
    '추가한 피해만큼 방어 원고를 남긴다.',
  ],
  MU01: ['6 피해', '셋째 박자면 이후 적 전체 {4/6} 피해', '선택한 적도 살아 있으면 추가 피해를 받는다.'],
  MU02: ['방어 {7/10}', '둘째로 끝내면 다음 턴 정신력 +1'],
  MU03: ['{6/8} 피해', '직전 방어 +4 · 다른 과목 +2', '두 조건이 맞으면 둘 다 더한다.'],
  MU04: ['{4/7} 피해', '첫 카드면 1장 뽑기'],
  MU05: ['{11/15} 피해', '첫 장으로 내고 두 장에 멈추면 다음 턴 +1장'],
  MU06: ['방어 {6/9}', '이번 턴 다음 공격 첫 타 +3'],
  MU07: ['전체 {7/10} 피해', '셋째면 5 피해 추가'],
  MU08: ['방어 6', '셋째면 방어 {6/9} 추가'],
  MU09: ['방어 6', '둘째로 끝내면 다음 턴 방어 {7/10}'],
  MU10: ['{12/15} 피해', '셋째면 4 피해 추가'],
  MU11: ['{6/7}×2 피해', '셋째면 1타 추가'],
  MU12: ['1장 뽑기', '직전이 다른 과목이면 방어 {7/10}'],
  MU13: ['방어 {12/16}', '둘째로 끝내면 첫 타 회피'],
  MU14: ['전체 9 피해', '직전이 다른 과목이면 한 적에 {9/14} 피해 추가'],
  MU15: ['{3/6} 피해', '소멸'],
  MU16: ['방어 {6/9}', '첫 카드면 다음 공격 첫 타 +4'],
  MU17: ['1장 뽑기', '둘째로 끝내면 다음 턴 방어 {10/14}'],
  MU18: ['{5/8} 피해', '셋째면 이번 턴 빈틈 1'],
  MU19: ['방어 {7/11}', '직전이 다른 과목이면 다음 턴 +1장'],
  MU20: ['방어 {12/16} · 소멸', '셋째면 1장 남김 · 다음 턴 정신력 +1'],
  KO_EN: ['방어 8', '원고를 지워 그만큼 피해 (최대 12)'],
  KO_SC: ['9 피해', '열 1 식히면 공격 12 기록'],
  KO_TE: ['방어 9', '부품 1로 방어 14 기록'],
  KO_PE: ['8 피해', '원고를 지워 기세당 3 피해 추가'],
  EN_MU: ['방어 10', '완전히 막은 타격마다 4 피해 반격'],
  SC_MU: ['전체 7 피해', '열 1 식히면 한 번 더'],
  TE_MU: ['4×2 피해', '부품 1로 다음 턴 같은 적에 4×2 피해'],
  PE_MU: ['4×3 피해', '셋째면 방어 8'],
  KO_MU: ['8 피해 · 원고를 지워 방어 8', '셋째에 지우면 피해와 방어 12'],
}
// Color complete, authored effect phrases. A number by itself (a turn,
// cap, condition or threshold) never chooses a tone or a game outcome.
export function ink(text: string) {
  const units = [
    ['hit', /\d+(?:×\d+)? 피해|피해 [−+]\d+|\d+ 반격|다음 공격 첫 타 \+\d+/],
    ['guard', /방어 [−+]?\d+|첫 타 회피|회피 [−+]?\d+|첫 타 −\d+/],
    ['dot', /독 [−+]?\d+|화상 \d+/],
    ['debuff', /빈틈 \+?\d+/],
    [
      'resource',
      /도시락 [−+]?\d+칸?|기세 [−+]?\d+|수열 \d+칸|열 [−+]?\d+|부품 [−+]?\d+|원고 (?:\d+ )?지우기|신뢰 [−+]?\d+|교역권 [−+]?\d+장?/,
    ],
    [
      'flow',
      /정신력 [−+]?\d+|기본 비용 \d+|\d+장 (?:더 )?(?:뽑기|뽑고|버리기|버리고)|소멸|다음 턴 뽑기 \+\d+|비용 −\d+/,
    ],
  ] as const
  return units.reduce(
    (copy, [key, expression]) =>
      copy.replace(new RegExp(expression, 'g'), (value) => '[' + key + '|' + value + ']'),
    text,
  )
}
const notes07: Record<string, string> = {
  HI: '연표에는 이 적이 최근 두 번의 적 턴에 독으로 잃은 체력을 기록한다.',
  HO: '도시락은 최대 2칸이며 다음 턴에도 남는다.',
  ET: '이번 턴 첫 약속만 적용한다. 지키면 신뢰를 얻는다. 신뢰는 최대 3이다.',
  SO: '직전 과목은 이번 턴에 마지막으로 낸 과목 카드로 정한다. 교역권은 최대 2장이고 턴이 끝나면 사라진다.',
}
const korean =
  '이번 턴 마지막으로 기록한 공격이나 방어 한 줄이 원고다. 보관하면 덮어쓰지 않고 다음 턴 끝까지 유지한다.'
const music =
  '직접 낸 카드로 박자를 센다. 심화 유물의 보정도 적용한다. 다른 과목은 음악 이외의 수강 과목 카드만 센다.'
export const newCards = Object.fromEntries(
  [...cards, ...pairs, ...mathArt, ...festivalPairs, ...dawnCards, ...dawnPairs].map((row) => {
    const { id, displayName, cost } = row
    const pair = 'subjects' in row
    const role = 'role' in row ? row.role : ['KO_TE', 'EN_MU'].includes(id) ? '방어' : '공격'
    const subject = pair
      ? row.subjects.replace('·', ' × ')
      : faces07[id]
        ? visual.subjects[id.slice(0, 2) as keyof typeof visual.subjects].name
        : id.startsWith('MA')
          ? '수학'
          : id.startsWith('AR')
            ? '미술'
            : id.startsWith('KO')
              ? '국어'
              : '음악'
    const [a, b, note] = faces[id]
    const lines = (up: boolean) =>
      [a, b].map((x) =>
        ink(x.replace(/\{([^/]*)\/([^}]*)\}/g, (_, base: string, plus: string) => (up ? plus : base))),
      )
    const face = lines(false),
      plusFace = pair ? null : lines(true)
    const target =
      'target' in row
        ? id === 'MA02' || id === 'MA_EN'
          ? '학생·단일'
          : row.target === 'all'
            ? '전체'
            : row.target === 'one'
              ? '단일'
              : '자신'
        : ['MU07', 'KO14', 'SC_MU'].includes(id)
          ? '전체'
          : id === 'KO19'
            ? '학생·단일'
            : role === '공격'
              ? '단일'
              : '자신'
    return [
      id,
      {
        id,
        displayName,
        legacyName: displayName,
        subject,
        cost,
        target,
        role,
        rarity: pair ? '융합' : row.rarity,
        kind04: role === '공격·방어' ? '선택' : role === '유틸' ? '보조' : role,
        unlockPoints: pair ? null : row.unlockPoints,
        face,
        plusFace,
        hand: face,
        plusHand: plusFace,
        detail: pair
          ? ink(row.rule)
          : 'build' in row && faces07[id]
            ? notes07[id.slice(0, 2)]
            : 'art' in row
              ? subject === '수학'
                ? '비용은 할인 전 숫자다. 1씩 오르면 수열이 이어진다. 결산하면 수열을 비운다. 절약과 할인은 이번 턴에만 적용된다.'
                : '공격은 빨강, 방어는 파랑, 유틸은 노랑을 남긴다. 이전 밑색을 먼저 확인한다.'
              : [note, subject === '국어' ? korean : music].filter(Boolean).join(' '),
        lore: '',
        art: 'cards/' + id + '.svg',
      },
    ]
  }),
)
// Compact descriptions for the inventory, gallery and battle tooltips.
const relicCopy: Record<string, string> = {
  R25: '[resource|원고]를 처음 지우면 [flow|1장 뽑기].',
  R31: '처음 [resource|수열 3칸]을 이으면 [guard|방어 5].',
  R47: '[resource|교역권]을 쓰면 다음 턴 [flow|2장 더 뽑기].',
  R49: '첫 턴 [guard|방어 8].',
  R50: '전투 시작 후 세 번째 카드를 내면 [guard|방어 9].',
  R51: '두 번째 턴 [flow|정신력 +1].',
  R52: '첫 방어 카드를 내면 [flow|1장 뽑기].',
  R53: '정신력을 쓴 첫 유틸 카드로 [flow|정신력 1 회복].',
  R54: '[guard|방어] 뒤에도 피해가 남는 첫 적 공격을 [guard|최대 7] 줄인다.',
}
const notes = [
  '잉크가 먼저 닳을까, 내 틀린 답이 먼저 줄어들까.',
  '한쪽 모서리만큼은 새것이다.',
  '접힌 자리에 아직도 운동장 모래가 있다.',
  '의자 위로 발끝이 똑같이 흔들렸다.',
  '악보 뒤로 눈 두 개가 빼꼼.',
  '뒤집었더니 작년 우리 반 목소리가 났다.',
]
export const newRelics = Object.fromEntries(
  [
    ...relics,
    ...festivalRelics,
    ...dawnRelics,
    ...storyRelics.map((row) => ({ ...row, subject: '사건', unlockPoints: 0 })),
  ].map(({ id, displayName, subject, unlockPoints, rule, perBattle }, i) => [
    id,
    {
      id,
      displayName,
      legacyName: displayName,
      subject,
      unlockPoints: unlockPoints ?? 0,
      effectText: relicCopy[id] ?? ink(rule),
      usesPerBattle: perBattle,
      lore: notes[i] ?? '',
      art: 'relics/' + id + '.svg',
    },
  ]),
)
