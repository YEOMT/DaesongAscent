# 대송 등반 · 100교시의 전설

**v0.2-C · 첫 카드와 두 턴 복습**에서 먼저 영어·과학·기술·체육 중 한 과목을 신청한다. 선생님이 제시한 세 장에서 한 장을 골라 기본기 7장에 더한다. 선택한 카드는 첫 실전 손패에 들어온다. 1·4·7·10·13·17·20교시를 오른다. 보상을 거절하거나 중간에 다른 풀이로 바꿔도 된다. 정예를 통과하면 추가 강화와 정비 선사용 기회가 생긴다. 마지막에는 수강 과목의 선생님이 기다린다.

![7교시 정예 채점 오류](docs/verification/v0.2-c/screens/elite-1366.png)

[과학 선생님의 첫 제안](docs/verification/v0.2-c/screens/starter-1366.png) · [검증 보고](docs/verification/v0.2-c/README.md) · [12가지 시작 카드별 결과](docs/verification/v0.2-c/simulation/README.md)

1교시 승리 후 받은 한 장은 4교시 첫 손에 들어온다. 4·7교시에는 직전에 거절한 제안도 기억한다. 10·13·17교시에는 **덱 → 두 턴 복습**에서 함께 쓸 두 장을 골라 본다. 연습의 체력과 손패는 등반에 남지 않는다.

정규 수업에서 첫 실습을 거치면 4교시에 킥보드를 만난다. 이후 새 판에서는 킥보드, 캔디, 분필가루, 시험지 중 하나를 만난다. 시드 0에서 실습을 이미 마친 상태라면 분필가루의 악마와 7교시 정예 후보인 채점 오류를 확인할 수 있다. 정예에서 빨간 줄 카드를 세 번째로 쓰면 다음 턴 뽑기 감소가 취소된다. 두 공격은 그대로 들어온다.

## 방과 후

네 과목 모두 **정규 수업**과 **방과 후 코스**를 지원한다. 방과 후에는 1·4·7교시의 상대가 바뀐다. 시드 3에서는 찢어진 교과서와 교실로 날아든 말벌을 만난 다음, 교내의 캠페인 팻말과 교외 정예 폭주 택시 중 하나를 고른다. 개별 상대는 전투실의 적 편성에서 선택한다.

[방과 후 10종과 대응법](docs/verification/v0.2-a.1/README.md) · [통합 검증과 조작 예시](docs/verification/v0.2-b-integration/README.md)

## 실행

Node 24.24.0과 npm 11.9.0을 기준으로 개발하고 CI에서 같은 버전을 쓴다. 저장소 루트에서 실행한다.

```sh
npm ci
npm run dev
```

터미널에 나온 로컬 주소를 연다. `npm run build` 뒤 `npm run preview`로 정적 빌드를 확인할 수 있다. **오프라인 검토**는 빌드 후 `dist/DaesongAscent-v0.2.0-alpha.3.html` 파일 하나를 브라우저에서 열면 된다. 빌드에는 로컬 글꼴과 고지가 포함된다. 파일로 열 때의 저장 허용 여부와 위치는 브라우저마다 다르다. 개발 서버, 미리보기 서버, 로컬 파일의 저장 공간은 서로 분리될 수 있다.

## 공개 플레이테스트

웹에서는 전투실의 전투 기록에서 **도전 링크 복사**를 누른다. 복사가 차단되면 표시된 주소를 직접 복사할 수 있다. 받은 사람은 같은 덱·적·시드 또는 고정 실험에서 시작한다. 진행 기록과 저장본은 보내지 않는다. 링크를 열어도 전투는 자동으로 시작되지 않는다. 기기에서 HTML 파일을 직접 열면 링크 복사 기능은 표시하지 않는다.

이전 전투실을 체험하려면 주소 끝에 `?lab=WALL`을 붙여 **방어 전환**을 선택한다. 아치 구조와 수동태로 만든 방어 34를 지키거나 본문 해석으로 한 적에게 쏜다. 적의 다음 행동이 어떻게 달라지는지 비교한다. `?lab=THRESHOLD&hp=46`, `?lab=PARTS`, `?deck=TE&enemy=RUSH&seed=0`도 지원한다.

배포할 때는 병합된 `main`에서 `npm ci`와 `npm run build:web`을 실행하고 `dist/`만 게시한다. 기본 경로는 상대 주소다. 웹 빌드에는 오프라인 검토용 HTML이 들어가지 않는다. PR에서는 빌드와 검증만 한다. 같은 기기에서도 서비스 주소가 바뀌면 기존 저장을 불러올 수 없으니 교실에는 같은 주소를 안내한다.

## 새 등반에서 처음 할 일

1. 첫 등반을 누른 뒤 시드와 과목, 수업 코스를 정한다. 선생님의 첫 제안은 상세 보기로 먼저 확인할 수 있다. 카드 본체를 누르면 확정된다. 실습에서는 필통 → 펜 → 교과서 순으로 써 본다. 필통이 4를 때린 뒤 만든 빈틈으로 펜이 7에서 10으로 오른다. 교과서는 적의 7을 막는다. 자유롭게 다른 순서를 시험하고 턴을 마치면 실제 첫 수업이 시작된다. 설정에서 연습만 따로 열 수 있다.
2. 적의 행동 아이콘에 마우스를 올리면 행동 종류와 이름, 효과, 다음 행동이 보인다. 단발은 `7 피해`, 연타는 `6×3 피해`로 읽는다. 행동과 상태는 0.15초, 손패는 1초 머물면 읽을 수 있다. 터치로는 의도를 누르거나 카드를 1초 눌러 고정한다. 같은 카드를 다시 누르면 상세가 열린다. 우클릭이나 I도 쓸 수 있다.
3. 카드를 목표로 끌거나 카드와 대상을 차례로 누른다. 결정할 게 없는 카드는 빠르게 두 번 눌러 발동한다. 가공·분해는 손의 다른 카드를 고른다. 글루건을 학생에게 놓으면 부품을 저장한다. 체력 지불이나 열·부품 소비는 선택 칩을 확인한다.
4. 숫자 1~9로 선택하고 Tab·방향키로 이동한다. Enter 또는 Space로 확정하고 Esc로 한 단계씩 닫는다. 상단 기록에는 타격마다 빈틈·차단·손실·만료가 남는다. 하단 더미의 뽑기 목록은 다음 순서를 숨긴다.

![첫 수업에서 필통 뒤에 강해진 펜](docs/verification/v0.2-b/screens/opening.png)

## 전투실

적 편성에서 캔디, 분필가루, 시험지와 채점 오류를 바로 고를 수 있다. 원래 전투실 덱과 기본 실험의 판정은 유지한다.

| 고정 실험 | 비교할 선택 |
|---|---|
| 방어 전환 | 아치 구조 → 수동태 후 방어 34를 유지하거나 본문 해석으로 킥보드 또는 스피커에 쓴다. |
| 체력의 경계 | 시작 체력 45와 46에서 핵분열 → 근육 펌핑 → 강 스파이크를 킥보드에 시도한다. 원피해와 실제 피해를 비교한다. |
| 부품과 투석기 | 첫 카드의 소비량을 0, 1, 2로 바꾸며 교과서의 체력이 얼마나 남는지 확인한다. |

## 저장과 재현

첫 화면의 이어하기는 마지막으로 성공한 행동까지 복구한다. 결과에서 같은 조건으로 재도전하면 초기 설정, 실험 체력과 시드를 유지한다. 전투 기록에서 JSON을 내보낼 수 있다. 저장본이 손상된 경우 원본을 내보낸 뒤 새 전투로 덮어쓸지 결정한다. 저장 불가 안내가 나오면 창을 닫기 전에 내보낸다.

```sh
npm run replay -- daesong-battle.json
npm run replay:run -- daesong-run.json
```

수강 신청과 첫 카드 선택을 따로 저장한다. 카드를 고르기 전에 나가면 같은 세 장을 다시 제시한다. 이전 A·A.1과 기존 B 저장의 선택도 그대로 복원한다. 등반은 저장한 모든 단계와 명령을 처음부터 재현해 검증한다. 전투실은 내보낸 JSON 또는 시작 설정과 명령만 담은 `{config, commands}` 파일을 읽고 최종 상태, 통계와 사건을 출력한다. 시드는 셔플을 결정한다. 완전히 같은 전투를 보려면 시작 설정과 대상·소비량을 포함한 명령도 같아야 한다.

## 검증

```sh
node docs/brief/tools/check-pack.mjs
node --import tsx docs/brief/v0.2-a/tools/check-lab.mjs
node docs/brief/v0.2-b/tools/check-design.mjs
node docs/brief/v0.2-b/tools/check-feedback.mjs
node docs/brief/v0.2-c/model/check-offers.mjs
npm run check:audio
npm run check
npm run test:golden
npx playwright install chromium webkit
npm run test:e2e
npm run simulate -- --seeds 1000
npm run simulate:run -- --seeds 1000 --secondary 50
npm run simulate:c -- --seeds 100 --workers 2 --out .cache/c-recheck
npm run simulate:b -- --seeds 1000 --workers 4 --out docs/verification/v0.2-b/simulation
npm run evidence
npm run build:web
```

`check`는 `typecheck`, `lint`, `npm test`, `build`를 순서대로 실행한다. 브라우저 검사는 빌드 후 실행하며 루프백의 12573·12574 포트를 쓴다. Linux에서는 Playwright 설치 시 `--with-deps`를 사용한다. `UI_EVIDENCE=1`이면 기기별 검사용 캡처를 `test-results/screens`에 남긴다. `MOTION_EVIDENCE=1`은 동작 검수용 영상과 자세표를 갱신한다. 실제 화면 캡처 스크립트는 12609 포트에서 정적 빌드를 읽는다. 마지막 `build:web`은 배포용 디렉터리에서 단일 HTML을 제외한다. 오프라인 파일도 다시 만들려면 `npm run build`를 실행한다.

기존 여덟 경로를 비교하는 B의 100개 시드 빠른 검사는 `npm run simulate:b -- --seeds 100 --workers 4 --out .cache/quick`로 실행한다. [실측 및 예시 명령](docs/verification/v0.2-b/simulation/README.md)과 [브라우저·모션 검증](docs/verification/v0.2-b/README.md)을 함께 검토한다. 이전 [A 결과](docs/verification/v0.2-a/README.md)와 구분한다.

## 원곡 및 효과음

효과음은 사용자 입력 후 Web Audio에서 만들어 재생한다. 기본 음량은 배경음악 35%, 효과음 70%다. 설정의 두 스위치와 전체 음소거는 따로 저장된다. 현재 원곡은 미연결이다. 사용과 배포 권한을 확인한 원본 파일만 `public/audio/bgm/`에 아래 이름으로 두고 다시 빌드한다. 이 폴더는 Git에서 제외한다. Vite는 해당 폴더를 웹 빌드에 복사하며 단일 HTML에는 연결한 원곡까지 들어간다. 배포 전 파일 권한을 확인한다.

| 파일 | 장면 |
|---|---|
| `_MainMenu.mp3` | 로비와 수강 신청 |
| `Normal-Classes1.mp3` | 연습, 전투실, 일반 교시와 시험 예고까지 |
| `2040BOSS.mp3` | 네 과목의 20교시 실제 전투 |
| `_Legendary-Student.mp3` | 통과 결과 한 번 |
| `_GameOver.mp3` | 패배 결과 한 번 |

`npm run check:audio`는 누락, 크기, HTML 응답과 디코드 실패를 구분한다. 다섯 개의 연결을 모두 요구할 때는 `npm run check:audio -- --require-bgm`을 쓴다. 외부 스트림이나 대체곡은 없다.

## 다음 개발자에게

[개발 원칙](AGENTS.md) · [12과목과 v1.0 방향](docs/direction.md) · [원본 설계 패키지](docs/brief/README.md) · [판정과 저장 결정](docs/decisions.md) · [변경 이력](CHANGELOG.md) · [외부 자료 고지](THIRD_PARTY_NOTICES.md)

[v0.2 첫 수강부터 20교시 시험까지](docs/next-v0.2.md)에 다음 구현 순서와 플레이테스트 가설을 정리했다.

전투실은 `daesongAscent.lab.v1`과 `lab-0.1.0`, 등반은 `daesongAscent.run.v1`을 쓴다. 진행 중인 A는 `run-0.2-a.1`로 재현하고 B는 `run-0.2-b.1`, 새 등반은 `run-0.2-c.1`로 시작한다. 실습 완료는 `daesongAscent.tutorial.v1`에 별도로 남긴다. 기기에서 저장이 차단되면 현재 창에서 진행하고 JSON을 내보낸다. 다른 탭이 먼저 진행하면 최신 기록을 다시 읽는다.

두 번째 수강과 분기 지도, 융합·심화·영구 해금과 졸업 시험은 후속 범위다. 실명과 접속 설정, 외부 음원을 저장소에 추가하지 않는다.
