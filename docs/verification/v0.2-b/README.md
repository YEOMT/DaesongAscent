# v0.2-B · 네 과목과 여덟 풀이 검증

[손패 1초·의도·드래그](video/help.webm)　[4교시 필통과 펜 순서](video/order.webm)　[7교시 방어 20과 19](video/guard.webm)

Playwright의 화면 녹화는 무음이다. 같은 실행의 게임 출력만 Web Audio에서 분기해 Opus로 기록했다. [완전 방어 믹스](video/guard0.webm)와 [부분 방어 믹스](video/guard1.webm), [차단 시각](video/guard0.json)과 [파손·직격 시각](video/guard1.json)을 비교한다. 다섯 녹음 모두 [다시 디코드해 실제 신호를 확인](video/signals.json)했다. 원곡은 들어 있지 않다.

![대응하기 전 방송 사고](screens/elite-1366.png)

## 재현 조건

기준은 main 1e9a0ae, 패키지는 0.2.0-alpha.2, 새 등반은 run-0.2-b.1이다. Windows에서 Node 24.24.0, npm 11.9.0, Playwright Chromium·WebKit으로 확인했다. Linux 검사는 GitHub Actions에서 같은 잠금 파일을 사용한다.

- 실제 새 등반의 [대표 선택](screens/enrollment.png)과 여덟 대표의 첫 손 복구는 정식 진입 화면으로 검증했다. 실습을 끝내거나 건너뛴 기록은 존중한다. 새 연습은 필통·펜·교과서를 자유 순서로 쓰며, 기존 A의 진행 중 실습은 A 방식으로 마친다.
- 비교 영상과 화면은 게임의 전투 화면을 개발 전용 [고정 상태](../../../tests/lesson.tsx)로 열었다. 시드는 실제 플레이 도중에 바꾸지 않는다. 전투 명령, 조준·드롭, 체력 갱신과 연출은 실전과 같다. 이 진입점은 배포 번들에 포함하지 않는다.
- 개발 서버에서 `/tests/lesson.html?scene=book`, `?scene=rush`, `?scene=elite&shield=12`, `?scene=elite&shield=11`을 차례로 연다. 마지막 두 장면은 2턴 돌진 직전의 방어만 다르다. 교과서 8을 더한 뒤 전자는 차단 20, 후자는 차단 19와 체력 손실 1에 이어 복제 10이다.
- `?scene=exam&course=EN`의 과목을 EN·SC·TE·PE로 바꾼다. 자세, 실제 방어와 타격별 수치의 접촉 전후는 [연출 검수](motion/README.md)에 따로 남겼다. 아래 마지막 열은 적 단계까지 처리한 뒤 다음 의도를 볼 수 있는 장면이다.

| 장면 | 위협 예고 | 학생의 대응 | 적 단계 정산 |
|---|---|---|---|
| 정예 | [돌진과 복제](screens/elite-before.png) | [완전 방어 준비](screens/elite-response.png) | [연결 해제](screens/elite-after.png) |
| 영어 | [기록 8](screens/EN-before.png) | [두 번째 카드로 반환](screens/EN-response.png) | [영작](screens/EN-after.png) |
| 과학 | [비커 두 눈금](screens/SC-before.png) | [두 종류 공격](screens/SC-response.png) | [폭발](screens/SC-after.png) |
| 기술 | [내구 11](screens/TE-before.png) | [지지대 파괴](screens/TE-response.png) | [낙하](screens/TE-after.png) |
| 체육 | [스파이크 18](screens/PE-before.png) | [방어 16](screens/PE-response.png) | [착지](screens/PE-after.png) |

## 인수 항목

| 범위 | 확인한 내용과 근거 |
|---|---|
| L01~03, D01~05 | [A 저장 6종](../../../tests/fixtures/run-a), [버전별 재현](../../../tests/run-b.test.ts), [수강·재개 UI](../../../tests/course.spec.ts), [실물 편집·충돌](../../../tests/ascent.spec.ts). 진행 중 전투, 보상, 급식, 시험, 결과를 원래 규칙으로 복구한다. 손상된 저장은 원본 내보내기를 유지한다. 전투실의 40개 골든과 13개 검산을 유지했다. |
| E01~03, S01~03, T01~05, P01~03, F01~02, B01~05 | [엔진 검증](../../../tests/engine-b.test.ts)에서 35장과 두 강화 단계, 차단·지불·보류·가공·예약·취소, 연쇄 사망 및 시험의 시간 가산과 상한을 검사한다. |
| U01~03, H01~09 | [실제 버튼과 타이머](../../../tests/course.spec.ts), [손패 터치와 상세](../../../tests/touch.spec.ts), [기기별 입력](../../../tests/device.spec.ts). 149/150ms, 999/1,000ms, 9/10px와 탭 이탈을 비교했다. 장시간 실제 터치 이벤트 주입은 Chromium CDP를 사용했다. |
| W01~05 | [순서 비교 영상](video/order.webm)에서 14와 11을 비교한다. [필통 먼저](video/order0.webm), [펜 먼저](video/order1.webm)의 실제 믹스를 제공한다. 엔진 검증에는 빈틈 갱신과 만료, 다단 내림, 13/14·17/18, 펌핑 순서가 포함된다. |
| V01~05 | [기본기·교사·카드·접점·속도별 검수](motion/README.md), [18·24·32px 아이콘 도판](screens/icons.png). 업로드한 R2 SVG 20종과 직접 그린 추가 기호, 편집 가능한 배우와 소품을 사용한다. 30회 정예전 재생 후 매번 잔여 효과 노드는 0개였다. |
| A01~04 | [파형·장면·재생기 검사](../../../tests/audio.test.ts), [연습 믹스](video/help0.webm)와 [접점](video/help0.json). 파일 오류와 음소거·효과음·재생 거부·지연 로드·같은 곡 유지와 일회곡을 분리했다. 곡이 있는 상황의 전환은 모의 플레이어로 검증했다. |

[의도](screens/intent.png) · [손패 요약](screens/card.png) · [빈틈과 펜 10](screens/opening.png) · [휴대폰 세로](screens/hand-390.png) · [가로](screens/hand-844.png)

[96개 검사 결과](viewports.json)는 Chromium과 WebKit에서 각각 1366×768, 1024×768, 800×1280, 390×844, 360×740, 844×390을 사용했다. 각 크기에서 정예 9장, 의도, 장치 설명, 가공 대상과 네 교사 화면을 검사했다. 공개 정보 영역이 화면을 벗어나거나 서로 가리는지, 44px 입력 영역과 카드 글자 잘림을 확인했다. 처음 확인한 긴 카드명, 가로 화면의 체력 가림, 다른 요약으로 이동할 때 이전 닫기 타이머가 새 타이머를 없애는 현상을 수정했다.

## 같은 시드의 선택 비교

[266,000회 원자료와 조건](simulation/README.md) · [민감도 분석](simulation/analysis.md) · [승리 18건과 손실 대조 40쌍](simulation/proof-check.md) · [GitHub 실측 실행](https://github.com/YEOMT/DaesongAscent/actions/runs/51915035085)

시드 0~999에서 등반 234,000회와 체력을 맞춘 공통 적 비교 32,000회를 실행했다. 시간 초과는 없었다. 100개 시드의 빠른 검사는 전체와 겹친다. 영어·과학·기술·체육의 두 풀이가 일반·정예에서 한 번 이상 이겼고, 모든 보상을 거절한 두 경로도 재현했다. 승리 기록에서 실제 공격 223타와 예고가 일치했다.

일반에서 펜을 먼저 쓰는 고정 정책은 3.5%, 필통을 먼저 쓰면 71.5%였다. 정예에서 필통 우선은 43.0%, 필통 강화는 41.9%였다. 같은 손의 명령열을 비교한 기본기 7장 대조군은 일반·정예에서 사망 포함 최종 체력이 28.06·18.46, 권장 세 보상을 사용한 경우는 38.31·21.07이었다. 정예의 권장 조합 완주율은 84.9%로 기본기 7장의 98.2%보다 낮았다.

기술 설치의 정예 완주는 탐색 한도만 32에서 160으로 바꾼 20개 시드에서 6회에서 20회로 늘었다. 자동 선택의 한도가 결과에 영향을 미쳐 명세의 초기 수치를 유지했다. 체육 역전은 정예에서 시험 1,000회 중 978회가 6턴 전에 끝났다. C에서는 필통 순서의 학습과 체육의 조기 종료를 먼저 확인한다. 이 수치는 사람의 승률이나 선호도를 뜻하지 않는다.

## 실행 명령

```sh
npm ci
node docs/brief/tools/check-pack.mjs
node docs/brief/v0.2-b/tools/check-design.mjs
node docs/brief/v0.2-b/tools/check-feedback.mjs
npm run check:audio
npm run check
npm run test:golden
node --import tsx docs/brief/v0.2-a/tools/check-lab.mjs
npx playwright install --with-deps chromium webkit
npm run test:e2e
npm run evidence
npm run simulate -- --seeds 1000
npm run simulate:run -- --seeds 1000
npm run simulate:b -- --seeds 1000 --workers 4 --out docs/verification/v0.2-b/simulation
node --import tsx scripts/audit-runs.ts
node --import tsx scripts/budget-study.ts
npm run build:web
```

`npm run check`에서 TypeScript, ESLint, 단위 테스트 312건, 웹과 단일 HTML 빌드가 통과했다. 단일 JS 압축 전송 크기는 약 175kB다. 단일 HTML도 만들기 때문에 자바스크립트 파일이 하나이며 Vite의 500kB 크기 권고가 표시된다. 로컬 폰트가 포함된 오프라인판은 약 6MB다. 연출 전용 비교 도판과 영상은 [별도 실행법](motion/README.md)을 따른다.

## 미검증과 제한

- 원곡 연결은 **0/5**다. `_MainMenu.mp3`, `Normal-Classes1.mp3`, `2040BOSS.mp3`, `_Legendary-Student.mp3`, `_GameOver.mp3`가 없었다. `npm run check:audio -- --require-bgm`은 누락을 알리며 종료 코드 1을 반환했다. 원곡의 실제 재생과 상대 음량은 확인하지 못했다. [로컬 연결 방법](../../../README.md#원곡-및-효과음)을 따른다.
- 기기 크기와 터치는 브라우저에서 모사했다. 물리 기기와 스피커 출력 지연, 8인 체험은 확인하지 않았다. 학생 자료와 외부 음원은 수집하지 않았다.
