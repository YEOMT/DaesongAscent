# 0.9.2 과열과 학급회의 검증

기준은 0.9.1 Rev B 병합본 [0972f44](https://github.com/YEOMT/DaesongAscent/commit/0972f449d0721034f48c2f20146c821ebb0f451f)이다. Node.js 24.24.0과 npm 11.9.0을 사용했다. 새 등반은 run-0.9.2와 카탈로그 09.3을 사용한다.

## 변경 범위

|영역|주요 경로|확인한 동작|
|---|---|---|
|카드와 시험|src/data092, src/content/cards092.ts, src/core/science092.ts, society092.ts, lesson09.ts, battle09.ts, engine.ts, exam09.ts|[과학 20장](science.md) · [사회 20장과 판정표](society.md) · 각 교과 첫 세 쌍, 실패 20×3, 과열 사망과 복습|
|유물과 보상|src/content/relics092.ts, src/run/eligibility09.ts, eligibility091.ts, reward06.ts, gifts091.ts, src/core/ordinary091.ts|관련 유물 13종과 선물 24종, 66개 융합, 전공 자격, 첫 짝과 10층 체험|
|학습과 저장|src/run/device.ts, save.ts, study08.ts, unlock08.ts, progress08.ts, src/app/App.tsx|[이관과 1,000시드 전이 검사](profile.md) · [학습 화면](study092.png) · 사회 28 LP 한 번 환급, 체육·가정·SO19 보존, 도감 418 RP|
|표시와 연출|src/ui/Art041.tsx, src/ui/v09, src/ui/v08, src/ui/Selection09.tsx, src/presentation|[원화와 화면](art.md) · 49개 재사용, Mint092.png 네 칸, 360×800·768×1024·1366×768·1920×1080|
|비교 실험|scripts/simulate092.ts|[시드](seeds.json) · [결과표](balance.md) · [전략별 차이와 패배 재현](policy.md)|

## 검사

|실행|결과|
|---|---|
|패키지에서 DAESONG_ROOT를 저장소 경로로 설정 후 `node --test qa/*.test.cjs`|39개 통과|
|`npm run check`|타입 검사, ESLint, 87개 파일 1,639건 통과. 웹과 108,133,931바이트 단일 HTML 생성. 압축 전 JS 청크 크기 경고가 남았다.|
|`npm run test:golden`|전투 40건 통과|
|`npm run test:e2e -- --workers=2`|첫 실행 279개 통과, Chromium 12개 실패, 기존 조건부 제외 8개|
|`npm run test:e2e -- --last-failed --workers=1`|실패했던 12건 모두 통과|
|`npm run test:smoke -- --workers=2`|Chromium 14건과 WebKit 3건 통과. E2E 건수와 중복된다.|
|MOTION_EVIDENCE=1로 `npm run test:e2e -- tests/motion.spec.ts:538 tests/motion.spec.ts:833 --workers=1`|녹화 7건 통과. 전체 299건 중 최종 298건 통과, Chromium 원격 입력 전용 WebKit 1건은 기존 제외 조건 유지.|
|`node --import tsx scripts/simulate092.ts report`와 `inspect`|양쪽 판본과 학습 2단계, 행동 2종, 첫 선택 6종, 각각 200시드. 9,600판 중 9,597판 종료, 65턴 중단 3판은 별도 재현.|

## 실패 원인과 재검사

- 구판 전투실이 쓰는 빈 규칙 문자열과 도감의 생략된 규칙을 구별해 SC08의 구판 그림을 복구했다. 새 그림 경로는 변경하지 않았다.
- 360px 단열 수치가 가려지고 투표와 시험 띠가 겹치던 배치를 수정했다. 변경 전 스타일을 캐시한 장시간 실행 서버의 실패 건은 서버를 새로 열어 검증했다.
- 등반 패배 원인을 적 타격으로만 처리하던 경로에 잔열 사망을 추가했다. 잔열은 직접 지불, 피격, 회복과 구분한다. [시드 12](SC04-12.json)를 복습해 다시 저장한 내용이 일치했다.
- 메모리 부족으로 중단된 시뮬레이션은 저장된 시드 경계부터 재개했다. 881판의 교역권 소비 통계에서 종료 시 남은 수량을 제외하고 그 밖의 결과가 모두 일치하는지 비교했다. 동시 실행 중 시간 제한을 넘긴 시드 400~499 구간을 포함해 최종 단위 검사를 통과했다. 검증 조건과 시간 제한은 유지했다.

최종 통합 검사에 4분 7초, 스모크에 2분 45초, 전체 E2E 첫 실행에 34분 41초, 실패 사례 재검사에 2분 16초, 별도 녹화 검사에 1분 21초가 걸렸다. 여러 작업을 병렬로 실행해 소요 시간은 시스템 부하의 영향을 받았다.

## 범위

터치와 화면 크기는 브라우저에서 모의 입력으로 확인했다. 실제 휴대 기기의 진동과 OS별 저장 공간 정책은 확인하지 않았다. 웹 서버와 로컬 파일에서 실행했고 원격 병합과 배포는 수행하지 않았다. 1,000개 시드의 후반 진행은 승리 처리를 이용한 경계 검사다. 9,600판은 실제 게임 명령으로 첫 20층만 플레이했다. 자동 정책이 선택한 카드에 따라 결과가 크게 달라져 사람의 승률로 해석하지 않는다.
