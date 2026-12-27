import cards from '../../data05/cards05.json'
import relics from '../../data05/relics05.json'
import pairs from '../../data05/pairs05.json'

// {base/upgrade} variants are display copy only. Combat never parses these lines.
const faces: Record<string, [string, string, string?]> = {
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
  MU01: ['6 피해', '셋째면 전체 {4/6} 피해 추가', '선택한 적도 살아 있으면 추가 피해를 받는다.'],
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
function ink(text: string) {
  return text.replace(
    /(\d+(?:×\d+)? 피해|방어 \d+|\d+장 뽑기|빈틈 1|정신력 \+1|첫 타 회피)/g,
    (t) =>
      '[' +
      (t.includes('피해')
        ? 'hit'
        : t.includes('방어') || t.includes('회피')
          ? 'guard'
          : t.includes('빈틈')
            ? 'debuff'
            : 'flow') +
      '|' +
      t +
      ']',
  )
}
const korean =
  '이번 턴 마지막으로 기록한 공격이나 방어 한 줄이 원고다. 보관하면 덮어쓰지 않고 다음 턴 끝까지 유지한다.'
const music =
  '직접 낸 카드 세 장마다 셋째 박자다. 턴이 끝나면 처음으로 돌아간다. 다른 과목은 음악 이외의 수강 과목 카드만 센다.'
export const newCards = Object.fromEntries(
  [...cards, ...pairs].map((row) => {
    const { id, displayName, cost } = row
    const pair = 'subjects' in row
    const role = pair ? (['KO_TE', 'EN_MU'].includes(id) ? '방어' : '공격') : row.role
    const subject = pair ? row.subjects.replace('·', ' × ') : id.startsWith('KO') ? '국어' : '음악'
    const [a, b, note] = faces[id]
    const lines = (up: boolean) =>
      [a, b].map((x) =>
        ink(x.replace(/\{([^/]*)\/([^}]*)\}/g, (_, base: string, plus: string) => (up ? plus : base))),
      )
    const face = lines(false),
      plusFace = pair ? null : lines(true)
    const target = ['MU07', 'KO14', 'SC_MU'].includes(id)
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
        detail: pair ? ink(row.rule) : [note, subject === '국어' ? korean : music].filter(Boolean).join(' '),
        lore: '',
        art: 'cards/' + id + '.svg',
      },
    ]
  }),
)
const notes = [
  '잉크가 먼저 닳을까, 내 틀린 답이 먼저 줄어들까.',
  '한쪽 모서리만큼은 새것이다.',
  '접힌 자리에 아직도 운동장 모래가 있다.',
  '의자 위로 발끝이 똑같이 흔들렸다.',
  '악보 뒤로 눈 두 개가 빼꼼.',
  '뒤집었더니 작년 우리 반 목소리가 났다.',
]
export const newRelics = Object.fromEntries(
  relics.map(({ id, displayName, subject, unlockPoints, rule, perBattle }, i) => [
    id,
    {
      id,
      displayName,
      legacyName: displayName,
      subject,
      unlockPoints,
      effectText: ink(rule),
      usesPerBattle: perBattle,
      lore: notes[i],
      art: 'relics/' + id + '.svg',
    },
  ]),
)
