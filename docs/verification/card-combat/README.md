# 대송등반 카드 가독성과 공격 동작 검증

> 이 문서는 동봉된 수정안의 사전 검증 기록이다. 이 브랜치의 실행 결과는 [통합본 검사](../v0.7.5/README.md)에서 확인할 수 있다.

기준은 v0.7.4 병합본 815ee3058c5deb31d7a67659a04f4041747f2375이다. 규칙판·저장 형식·카드 수치·난수·캐릭터 원화는 유지한다.

## 작은 카드

Chromium의 844×390 화면에서 손패 아홉 장을 놓고 각 항목의 가장 작은 글꼴을 측정했다. 아래 값은 CSS 픽셀이다.

| 항목 | 기준판 | 수정안 |
| --- | ---: | ---: |
| 카드명 | 9.4 | 13 |
| 주요 효과 | 11 | 13 |
| 보조 조건 | 9.8 | 12 |

가로 손패는 한 줄을 유지한다. 긴 문구는 줄을 바꾸고 필요한 만큼만 그림 높이를 줄인다. 320×568에서는 강화 비교를 세로로 쌓는다. 상세 설명과 실시간 수치는 16px 이상으로 표시한다.

별도 검수 화면에서 도감 309종을 자원이 없는 상태와 자원이 있는 상태로 렌더링했다. 후자는 강화면이 있으면 적용했다. 손패 폭 110·113·118px과 높이 390px, 손패 폭 110·140px과 높이 740px, 타일과 상세 카드 폭 120·150·224px을 확인했다. 각 조건에서 618개 표본의 이름·주요 효과·보조 조건이 가로 또는 아래로 넘치거나 인접 행과 겹친 사례는 없었다. 모든 실전 수치 조합을 망라한 검사는 아니다.

## 공격

- 정규 등반의 재생 시간을 원래 장면 시각에 매핑한다. 기본 공격은 1배속에서 250ms에 명중하고 500ms에 돌아온다. 기존 값은 105ms와 240ms다. 첫 타 이후의 일반 연타에는 최소 155ms 간격을 준다. 광역은 대상 수와 관계없이 한 동작을 공유한다.
- 남학생은 펜을 뻗은 상태로 후퇴를 시작한다. 여학생은 기존 준비·공격·후속·방어·대기 자세를 차례로 사용한다. 낮은 목표를 향해 몸 전체가 바닥 밑으로 따라가지 않게 했다.
- 공격 유형에 따라 선, 곡선, 파동, 충격환을 쓰고 과목에 따라 파편을 구별했다. 뚜껑 발사에는 회전하는 주황색 뚜껑을, 불꽃 실험에는 솟는 불길을 그린다. 완전 방어와 회피에는 실제 피해가 났을 때의 폭발을 그리지 않는다.
- 즉시 재생과 동작 줄이기는 새 궤적을 생략한다. 기존 명중 사건으로 체력과 소리를 제어한다. 전투 엔진의 계산과 저장은 재생 시점에 다시 실행하지 않는다.

## 확인한 범위

| 검사 | 결과 |
| --- | --- |
| 타입 검사, ESLint | 통과 |
| 전투 골든 | 40건 통과 |
| 관련 단위 검사 | 9개 파일 38건 통과 |
| Chromium | 중복을 제외한 관련 시나리오 25건 통과 |
| Vite 웹 빌드 및 단일 HTML | 통과 |
| 오프라인 브라우저 | 네트워크 차단 후 전투, 수강, 실습, 새로고침, 이어하기 통과 |

브라우저 테스트는 Linux Chromium에서 실행했다. 실기기, WebKit, 전체 회귀 검사는 수행하지 않았다. 60fps 비교 영상은 같은 전투를 고정된 시각마다 그린 자료다. 실제 장치의 프레임 속도 측정치가 아니다.

## 재검사

```sh
npm run typecheck
npm run lint
npm run test:golden
npx vitest run tests/contact073.test.ts tests/rig073.test.ts tests/effects.test.ts tests/hand074.test.ts tests/cards074.test.ts tests/motion071.test.ts tests/motion42.test.ts tests/poses072.test.ts tests/cardFeel073.test.ts
npm run build
npx playwright test --project=chromium --workers=1 tests/attackCard.spec.ts tests/hand041.spec.ts tests/hand074.spec.ts tests/mint.spec.ts tests/motion071.spec.ts tests/offline.spec.ts
npx playwright test --project=chromium --workers=1 tests/motion.spec.ts tests/pages073.spec.ts -g '민트 카세트 · 여학생|B06 · (materials|contacts|접점 시각|student|체력의)|0.7.3 · 프로젝트|V01 · V02'
```
