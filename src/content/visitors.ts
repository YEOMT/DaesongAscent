// Keep the frozen lab fixtures independent of optional encounters.
export const visitorGroups = {
  classroom: ['CLEAT', 'TORN_BOOK', 'BROOM'],
  campus: ['POLLOCK', 'COMIC', 'SIGN', 'HORNET'],
  street: ['SENIOR', 'TAXI', 'HUSTLER'],
} as const
export type VisitorEncounter = (typeof visitorGroups)[keyof typeof visitorGroups][number]
export const visitorSlots = {
  POLLOCK: ['pollock'],
  CLEAT: ['cleat'],
  TORN_BOOK: ['tornBook'],
  BROOM: ['broom'],
  COMIC: ['comic'],
  SIGN: ['sign'],
  HORNET: ['hornet'],
  SENIOR: ['senior'],
  TAXI: ['taxi'],
  HUSTLER: ['hustler'],
} as const satisfies Record<VisitorEncounter, readonly [string]>
export type VisitorId = (typeof visitorSlots)[VisitorEncounter][0]
export const moveNames = {
  crust: '굳은 양념',
  simmer: '다시 졸이기',
  splash: '물 튀기기',
  slide: '미끄럼 태클',
  shred: '낱장 베기',
  rebind: '테이프 수선',
  sweep: '쓸어 담기',
  dust: '먼지 털기',
  bookmark: '책갈피 탈환',
  spoiler: '결말 폭로',
  pledge: '절약 캠페인',
  rally: '전력 응원',
  buzz: '경고 비행',
  sting: '벌집 건드리기',
  mirror: '한 수 되돌리기',
  freestyle: '엇박자',
  meter: '미터기 켜기',
  speed: '과속 돌진',
  skid: '급회전',
  cushion: '쓰리 쿠션',
  chalk: '역회전',
} as const
export type VisitorMove = keyof typeof moveNames
export const shell = 12
export const visitors = {
  pollock: {
    id: 'pollock',
    name: '딱딱한 코다리조림',
    hp: 48,
    loop: ['crust', 'simmer'],
    moves: { crust: [16], simmer: [9] },
  },
  cleat: {
    id: 'cleat',
    name: '축축한 축구화',
    hp: 40,
    loop: ['splash', 'slide'],
    moves: { splash: [9], slide: [7, 7] },
  },
  tornBook: {
    id: 'tornBook',
    name: '찢어진 교과서',
    hp: 39,
    loop: ['shred', 'rebind'],
    moves: { shred: [5, 5, 5], rebind: [8] },
  },
  broom: {
    id: 'broom',
    name: '벌청소용 빗자루',
    hp: 42,
    loop: ['sweep', 'dust'],
    moves: { sweep: [4], dust: [8] },
  },
  comic: {
    id: 'comic',
    name: '도둑맞은 만화책',
    hp: 51,
    loop: ['bookmark', 'spoiler'],
    moves: { bookmark: [16], spoiler: [6, 6] },
  },
  sign: {
    id: 'sign',
    name: '캠페인 팻말',
    hp: 55,
    loop: ['pledge', 'rally'],
    moves: { pledge: [16], rally: [16] },
  },
  hornet: {
    id: 'hornet',
    name: '교실로 날아든 말벌',
    hp: 53,
    loop: ['buzz', 'sting'],
    moves: { buzz: [7], sting: [5] },
  },
  senior: {
    id: 'senior',
    name: '자퇴한 선배',
    hp: 86,
    loop: ['mirror', 'freestyle'],
    moves: { mirror: [5], freestyle: [5, 5, 5] },
  },
  taxi: {
    id: 'taxi',
    name: '폭주 택시',
    hp: 94,
    loop: ['meter', 'speed', 'skid'],
    moves: { meter: [], speed: [10], skid: [14] },
  },
  hustler: {
    id: 'hustler',
    name: '당구장 불량배',
    hp: 88,
    loop: ['cushion', 'chalk'],
    moves: { cushion: [7, 7, 7], chalk: [11] },
  },
} satisfies Record<
  VisitorId,
  {
    id: VisitorId
    name: string
    hp: number
    loop: VisitorMove[]
    moves: Partial<Record<VisitorMove, number[]>>
  }
>
export const visitorNames = Object.fromEntries(
  Object.entries(visitorSlots).map(([key, [id]]) => [key, visitors[id].name]),
) as Record<VisitorEncounter, string>
export const visitorRules: Record<VisitorMove, string> = {
  crust: '양념 방어 12를 모두 깨면 16이 4로 줄어요.',
  simmer: '양념 방어 12를 다시 두르고 9로 공격해요.',
  splash: '9를 전부 막거나 피하면 다음 태클이 취소돼요.',
  slide: '물 튀기기에 체력을 잃었다면 7씩 두 번 공격해요.',
  shred: '직접 맞힐 때마다 5짜리 낱장이 하나씩 떨어져요. 마지막 한 장은 남아요.',
  rebind: '8로 공격하고 다음 턴 낱장 세 장을 다시 붙여요.',
  sweep: '기본 피해 4에 남긴 손패 한 장당 3을 더해요. 최대 16.',
  dust: '먼지로 방어 5를 얻고 8로 공격해요.',
  bookmark: '책갈피 카드를 쓰면 한 장을 더 뽑고 16이 6으로 줄어요.',
  spoiler: '결말을 먼저 읽어요. 6씩 두 번 공격해요.',
  pledge: '정신력을 1 이상 남기면 16이 5로 줄어요.',
  rally: '정신력을 다 쓰면 16이 5로 줄어요.',
  buzz: '7로 한 번 공격해요. 다음 턴엔 공격 카드 수에 주의하세요.',
  sting: '기본 한 타에 이번 턴 공격 카드 한 장마다 한 타가 더 붙어요. 최대 5타.',
  mirror: '이번 턴 직접 맞힌 가장 강한 한 타의 피해에 5를 더해 돌려줘요. 최대 24.',
  freestyle: '엇박자로 5씩 세 번 공격해요.',
  meter: '지금은 시동만 걸어요. 이번 턴 쓴 정신력 1당 다음 돌진이 10에서 4씩 올라요.',
  speed: '미터기에 찍힌 위력으로 한 번 돌진해요. 지금 쓴 정신력은 무관해요.',
  skid: '14로 한 번 공격한 뒤 미터기를 초기화해요.',
  cushion: '카드를 정확히 세 장 쓰면 7씩 세 번 대신 4로 한 번만 공격해요.',
  chalk: '카드를 정확히 세 장 쓰면 11이 24로 커져요. 두 장에서 멈추거나 네 장을 노리세요.',
}
export function isVisitorMove(key: string | null): key is VisitorMove {
  return !!key && Object.hasOwn(moveNames, key)
}
export function isVisitorId(key: string): key is VisitorId {
  return Object.hasOwn(visitors, key)
}
