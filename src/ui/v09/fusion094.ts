import { ink09 } from './copy09'

// Only changed clauses are versioned here. The five repriced attacks and
// skills already publish their full descriptions through effectiveCard.
const short: Record<string, string> = {
  TE_EN: '방어 8 · 최대 12 사용|쓴 만큼 피해 · 다음 턴 반환',
  SC_PE: '피해 13 · 낸 체력 6까지|회복 또는 피해 추가',
  TE_SC: '방어 10 · 체력 비용 면제|또는 지불 후 다음 방어 9',
  EN_SC: '체력 −4 · 피해 21|한 타 이상 모두 막으면 환급',
  EN_PE: '피해 14 또는 한 타 −8|후자면 다음 공격 각 타 +6',
  ET_MU: '방어 9 · 둘째로 내고 종료|다음 턴 방어 6',
  HO_MA: '방어 8 · 도시락 −1|다음 고정 비용 −2 · 최소 1',
  HO_KO: '방어 9 · 공격 원고면 7 피해|원고와 정신력 1로 보관',
  HO_AR: '방어 9 · 빨강 도시락 1로 10 피해|노랑 정신력 1 보관',
  HO_SC: '전체 피해 7 · 열 1로 +4|식히면 정신력 1 보관',
  HO_SO: '방어 9 · 교역권당 1 보관|가득 차면 1장 뽑기',
}
export const fusionHand094 = (id: string) => short[id]?.split('|').map(ink09)
