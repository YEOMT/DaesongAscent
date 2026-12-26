# v0.2-C 검증 · 첫 카드의 다음 수

[캔디 분열](motion/M02.webm) · [시험지 압수와 반환](motion/M07.webm) · [채점 오류의 세 번째 카드](motion/GRADING.webm) · [원화, 비교 화면과 별도 효과음](motion/README.md)

![7교시 채점 오류](screens/elite-1366.png)

이번 검토 범위는 1~20교시다. PR #5가 병합된 main `36d3dee86df753e23da516b76c8bb156915f0861`에서 시작했다. 공개 표기는 v0.2-C, 패키지는 `0.2.0-alpha.3`, 새 등반은 `run-0.2-c.1`이다. 진행 중인 판은 원래 규칙으로 끝난다. 0.3의 지도와 두 번째 수강은 [후속 계획](../../next-v0.2.md)에 남겼다.

## 바로 해 볼 세 가지

1. 실습을 끝낸 상태에서 정규 수업 시드 0, 과학, 수도꼭지 잠갔니를 고른다. 첫 손에서는 열을 0 또는 1 쓰면 각각 방어 6, 11이다. 첫 승리 뒤 작용 반작용을 받으면 4교시 첫 손에 들어간다. 시드 0의 첫 실습에서는 가속을 배우기 위해 4교시에 킥보드를 만난다.
2. 7교시에서 정예 채점 오류를 고른다. 양쪽 적을 살려 두고 빨간 줄 카드를 두 번째와 세 번째로 써 본다. 세 장을 썼을 때 다음 턴 손패는 각각 4장과 5장이다. 취소되는 것은 먼지 효과뿐이다. 전투실 영어 시드 0으로 같은 규칙을 바로 확인할 수 있다.
3. 상담·급식·자습에서 덱을 열고 **두 턴 복습**을 누른다. 마지막으로 받은 과목 카드와 짝을 직접 고르거나 짝을 생략한다. 두 번째 적 단계가 끝나거나 승부가 확정되면 다시 연습하거나 복귀할 수 있다. 이전 단계로 돌아가도 등반의 체력·덱·명령·예약·다음 난수는 변하지 않는다.

## 화면·조작

Windows에서 Node 24.24.0과 npm 11.9.0, Playwright의 Chromium과 WebKit을 사용했다. 아래는 Chromium에서 실제 게임을 조작한 화면이다. 전투가 필요한 단계는 [실제 명령으로 만든 진행 기록](../../../scripts/screen-traces.ts)을 재생했다. 전투실 연타는 찢어진 교과서를 사용했다. 검증용 임의 값으로 본 저장을 덮어쓰지 않는다.

| 단계 | 1366×768 | 768×1024 | 360×740 | 667×375 |
|---|---|---|---|---|
| 과목과 첫 상대 | [1366](screens/register-1366.png) | [768](screens/register-768.png) | [360](screens/register-360.png) | [667](screens/register-667.png) |
| 첫 카드 | [1366](screens/starter-1366.png) | [768](screens/starter-768.png) | [360](screens/starter-360.png) | [667](screens/starter-667.png) |
| 강제 독해 | [1366](screens/single-1366.png) | [768](screens/single-768.png) | [360](screens/single-360.png) | [667](screens/single-667.png) |
| 탈장 빼기 | [1366](screens/multi-1366.png) | [768](screens/multi-768.png) | [360](screens/multi-360.png) | [667](screens/multi-667.png) |
| 열과 방어 | [1366](screens/cost-1366.png) | [768](screens/cost-768.png) | [360](screens/cost-360.png) | [667](screens/cost-667.png) |
| 보상과 4교시 | [1366](screens/reward-1366.png) | [768](screens/reward-768.png) | [360](screens/reward-360.png) | [667](screens/reward-667.png) |
| 일반·정예 선택 | [1366](screens/routes-1366.png) | [768](screens/routes-768.png) | [360](screens/routes-360.png) | [667](screens/routes-667.png) |
| 빨간 줄 | [1366](screens/elite-1366.png) | [768](screens/elite-768.png) | [360](screens/elite-360.png) | [667](screens/elite-667.png) |
| 세 번째 카드 | [1366](screens/powder-1366.png) | [768](screens/powder-768.png) | [360](screens/powder-360.png) | [667](screens/powder-667.png) |
| 시험 대비 | [1366](screens/exam-1366.png) | [768](screens/exam-768.png) | [360](screens/exam-360.png) | [667](screens/exam-667.png) |

[화면 검사](../../../tests/growth.spec.ts)는 두 브라우저에서 각 크기별로 열 장면을 확인했다. 총 80개 장면의 44px 입력 영역, 카드 배치, 버튼 경계와 도움말 가림 결과는 [화면 폴더](screens/)의 브라우저별 JSON에 남겼다. 최초에 667px 화면에서 선택지가 세로로 이어지고 1366×768에서 정예 시작과 정비 버튼이 아래로 벗어났다. 가로 휴대폰은 두 경로를 나란히 놓고 시험 준비에서는 교사와 행동 예고를 한 줄에 배치했다. PC는 화면 높이에 따라 초상과 여백을 조절했다. 수정 후 해당 크기들을 두 브라우저에서 다시 검사했다.

- [제안·복습](../../../tests/growth.spec.ts)에서는 상세·회전·재개 전후의 저장 원문, 연타 시 한 장 수령, 거절 시 덱 유지 및 복습 종료·재시작·새로고침을 검증했다. [방과 후 터치](../../../tests/touch.spec.ts)와 [정규 수강](../../../tests/course.spec.ts)으로 네 과목의 두 코스를 확인했다.
- [비용 선택](../../../tests/device.spec.ts)에서는 부품 0·1·2에 대한 11·15·19 피해와 취소를 대조했다. [전투실](../../../tests/visitors.spec.ts)에서 신규 네 편성을 선택하고 압수된 사본이 한 턴 뒤 돌아오는지 확인했다. 도움말 149/150ms, 999/1,000ms 및 9/10px 경계는 가상 시계를 사용했다. 정밀 터치 주입은 Chromium CDP에서 수행했다.
- [분열·먼지·압수 판정](../../../tests/engine-c.test.ts)은 초과 피해 0·4·5·7·10, 반격과 예약, 분열한 턴 공격 금지, 세 장 제한과 사망·취소, 재셔플·반환, 보류 및 실물 보존을 비교한다. [연출 검사](motion/README.md)의 기본·무음 2배속과 모션 감소·즉시 재생은 같은 체력과 다음 손 장수로 끝났다. 무음 영상, 같은 실행의 효과음 파일과 시각 기록을 따로 제공한다.

## 보상·난도

[과목별 제안표와 분모](simulation/README.md) · [시드별 손패](simulation/paired.md) · [위험 신호와 해석](simulation/analysis.md) · [원자료](simulation/results.json) · [분산 실행](https://github.com/YEOMT/DaesongAscent/actions/runs/51935755307)

- 참조 모형과 C 제안 함수를 12가지 출발, 66개 시드, 16,632개 상태와 50,688개 경로에서 대조했다. 후보 고갈 검사는 3,072건이다. 카드 제안 경로 수와 실제 등반 횟수는 따로 계산했다.
- 시드 0~999에서 SC03 시작, SC02 수령, 4교시 거절로 비교했다. 4·7교시 같은 세 장이 반복된 횟수는 B 488회, C 0회다. 4교시 첫 손에 SC02가 나온 횟수는 585회에서 1,000회로 늘었다. 두 카드를 모두 예약하지는 않는다.
- 시드 3의 [고정 손 비교](../../../tests/course.spec.ts)에서 열 0일 때 작용 반작용과 단열 용기 순으로 쓰면 학생 77, 킥보드 23이다. 유료 실험복 단추 하나로 바꾸면 각각 78, 30이다. 열이 이미 1이면 두 조합의 피해는 27과 28이다. C는 SC04의 체력 3 지불 직전 열이 0인 경우에만 +2를 적용한다. 나머지는 +1, 최대 3이다.
- 실제 엔진으로 744개 조건, 72,480판을 비교했다. 이 가운데 정상 추첨은 4,235/4,800판 완주, 합법적 기회가 있던 첫 보상의 2턴 이내 사용은 3,138/4,732건이다. 강제 편성 4×3에서는 13,251/14,400판을 완주했다. 실제 추첨에서 얻은 승리 명령 48건을 재생했다.
- 기술 선택 수령은 전부 거절보다 완주율이 26.58%p 낮았다. 그러나 같은 20개 시드에서 탐색 한도만 늘려도 145/240에서 235/240으로 늘었다. 과목 전체의 위력, 펜과 필통, 교사 체력은 유지했다. 다음에는 장치 보류와 가공 대상을 알아보는지, 체육에서 일찍 끝내는 선택이 스파이크 차단을 대체하는지 관찰한다.

## 검증과 재현

로컬 타입 검사·린트·단위 테스트 481건, 웹과 오프라인 빌드, 기존 골든 40건 및 전투실 검산 13건이 통과했다. 단일 HTML은 네트워크를 차단하고 새 게임·새로고침과 설정 실습을 확인했다. 전체 통합 검사와 빌드의 최종 커밋별 결과는 PR의 Battle lab 실행에서 확인한다. 화면·녹화 자료를 생성하려면 아래 환경 변수를 해당 검사에만 지정한다.

```sh
npm ci
node docs/brief/v0.2-c/model/check-offers.mjs
npm run check
npm run test:golden
node --import tsx docs/brief/v0.2-a/tools/check-lab.mjs
npm run check:audio
npx playwright install chromium webkit
npm run test:e2e
GROWTH_EVIDENCE=1 npx playwright test tests/growth.spec.ts
MOTION_EVIDENCE=1 npx playwright test tests/motion.spec.ts --project=chromium -g C02
npm run simulate -- --seeds 1000
npm run simulate:run -- --seeds 20 --secondary 5
npm run simulate:c -- --seeds 100 --workers 2 --out .cache/recheck-c
npm run replay:run -- docs/verification/v0.2-c/simulation/proof/SC03-NOISE.json
```

## 이전 저장과 되돌리기

[A 저장 6종](../../../tests/fixtures/run-a/)과 [A.1 및 B 저장 8종](../../../tests/fixtures/run-b/)을 보존했다. 단일 ENROLL, REGISTER 직후, 실습, 방과 후, 7교시 보상, 시험 중과 패배 결과를 [버전별로 재생](../../../tests/run-c.test.ts)한다. 명령·체력·실물·다음 손을 검증하고 오래된 탭의 입력은 거부한다. 손상된 저장은 자동으로 교체하지 않고 원본 내보내기를 제공한다.

병합 전에는 PR을 닫으면 기준 브랜치에 영향이 없다. 병합 후 되돌릴 경우 별도 브랜치에서 병합 커밋을 되돌리고 검증한다. B 빌드는 C 진행을 해석하지 못한다. C의 덱 또는 기록에서 JSON을 내보내고 저장 원문을 유지한다. 진행을 재개하려면 같은 저장소와 출처에서 C 규칙판을 지원하는 빌드를 다시 실행한다. B로 새 판을 확정하면 기존 등반 슬롯이 교체된다.

## 미검증

물리 휴대폰·태블릿, 실제 스피커 지연, 8명의 두 판 체험은 확인하지 않았다. 원곡 5개가 없어 로컬 연결 0/5이고 녹화에 음악은 없다. 누락 검사와 효과음은 별도로 검증했다. Vite는 단일 JS 묶음 약 624kB에 크기 권고를 표시한다. 브라우저 화면과 자동 선택의 성적은 사람의 이해도나 선호를 측정하지 않는다.
