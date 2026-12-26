# 대송 등반 · 전투실 0.1.0 외부 자료 고지

이 문서의 라이선스는 표에 기재한 구성 요소에 적용된다. 게임 기획, 소스 코드와 원화 전체에 적용할 공개 라이선스는 정하지 않았다.

## 실행 파일과 함께 제공하는 자료

버전은 [package-lock.json](package-lock.json)의 설치본 기준이다. 이름에 연결한 링크는 해당 버전의 npm 배포 파일이다. 고지 원문은 [public/licenses](public/licenses)에 있으며 정적 빌드 시 `dist/licenses/`로 복사된다. 플레이 중에는 패키지 저장소나 글꼴 서버에 접속하지 않는다.

| 출처와 버전 | 포함되는 내용과 용도 | 라이선스 원문 |
|---|---|---|
| [react 19.3.1](https://registry.npmjs.org/react/-/react-19.3.1.tgz) | 컴포넌트와 상태 관리 | [MIT](public/licenses/react.txt) |
| [react-dom 19.3.1](https://registry.npmjs.org/react-dom/-/react-dom-19.3.1.tgz) | 브라우저 렌더링과 이벤트 처리 | [MIT](public/licenses/react.txt) |
| [scheduler 0.28.0](https://registry.npmjs.org/scheduler/-/scheduler-0.28.0.tgz) | React DOM이 사용하는 작업 예약 코드 | [MIT](public/licenses/react.txt) |
| [@fontsource/black-han-sans 5.2.5](https://registry.npmjs.org/@fontsource/black-han-sans/-/black-han-sans-5.2.5.tgz) | 제목용 Black Han Sans 400의 한글·라틴 CSS 및 WOFF2·WOFF | [SIL OFL 1.1](public/licenses/fonts.txt) |
| [@fontsource-variable/noto-sans-kr 5.2.5](https://registry.npmjs.org/@fontsource-variable/noto-sans-kr/-/noto-sans-kr-5.2.5.tgz) | 본문과 수치용 Noto Sans KR 가변 굵기 CSS 및 WOFF2 | [SIL OFL 1.1](public/licenses/fonts.txt) |
| [vite 8.4.6](https://registry.npmjs.org/vite/-/vite-8.4.6.tgz) | 빌드 시 삽입되는 모듈 사전 로딩 호환 코드 | [MIT](public/licenses/vite.txt) |
| [rolldown 1.6.0](https://registry.npmjs.org/rolldown/-/rolldown-1.6.0.tgz) | Vite 번들에 삽입되는 모듈 변환 코드 | [MIT 및 Rollup·esbuild 고지](public/licenses/rolldown.txt) |

### 글꼴의 출처와 용량

두 Fontsource 패키지가 가리키는 원천은 [Google Fonts 저장소](https://github.com/google/fonts)다. 각 설치본의 `metadata.json`, `LICENSE`와 WOFF2 내부 이름 표의 저작권 문구를 함께 확인했다. 글꼴의 윤곽과 이름을 그대로 사용한다.

- [Black Han Sans](https://fontsource.org/fonts/black-han-sans) 1.001은 [The Black Han Sans Project Authors](https://github.com/zesstype/Black-Han-Sans)의 2015년 저작물이다. 패키지 메타데이터의 글꼴 판본은 v23이다.
- [Noto Sans KR](https://fontsource.org/fonts/noto-sans-kr) 2.004-H2에는 2014~2021 Adobe의 저작권과 예약 글꼴 이름 `Source`가 표기돼 있다. 패키지 메타데이터의 글꼴 판본은 v36이다.

검수 빌드에서 Black Han Sans의 4개 파일은 합계 493,420바이트, Noto Sans KR의 124개 파일은 합계 3,499,200바이트였다. 이 값은 정적 출력 폴더에 포함된 파일의 크기다. 브라우저는 지원 형식과 표시할 문자 범위에 따라 파일을 선택한다. 신규 프로젝트여서 교체 전 대조군과 실제 기기의 전송 지연은 측정하지 않았다. 한글 자폭과 제목의 일관성을 위해 로컬 글꼴을 채택했다.

## 개발과 검증에 사용한 도구

다음은 직접 고정한 개발 의존성이다. 설치한 브라우저나 개발 서버를 게임과 함께 배포하지 않는다. 각 패키지의 고지 파일은 `npm ci` 후 `node_modules/<패키지명>/` 아래에서 확인한다.

| 용도 | 패키지와 버전 | 라이선스 및 파일 |
|---|---|---|
| 개발 서버와 빌드 | [vite 8.4.6](https://www.npmjs.com/package/vite/v/8.4.6), [@vitejs/plugin-react 6.4.0](https://www.npmjs.com/package/@vitejs/plugin-react/v/6.4.0) | MIT · `LICENSE.md`, `LICENSE` |
| 정적 형식 검사 | [typescript 5.9.3](https://www.npmjs.com/package/typescript/v/5.9.3) | Apache-2.0 · `LICENSE.txt`, `ThirdPartyNoticeText.txt` |
| 형식 선언 | [@types/node 24.10.9](https://www.npmjs.com/package/@types/node/v/24.10.9), [@types/react 19.3.4](https://www.npmjs.com/package/@types/react/v/19.3.4), [@types/react-dom 19.3.0](https://www.npmjs.com/package/@types/react-dom/v/19.3.0) | MIT · 각 `LICENSE` |
| 코드 규칙 검사 | [eslint 10.17.0](https://www.npmjs.com/package/eslint/v/10.17.0), [@eslint/js 10.0.1](https://www.npmjs.com/package/@eslint/js/v/10.0.1), [typescript-eslint 8.77.0](https://www.npmjs.com/package/typescript-eslint/v/8.77.0) | MIT · 각 `LICENSE` |
| 서식 | [prettier 3.8.1](https://www.npmjs.com/package/prettier/v/3.8.1) | MIT · `LICENSE`, `THIRD-PARTY-NOTICES.md` |
| 단위·통합 검사 | [vitest 5.1.2](https://www.npmjs.com/package/vitest/v/5.1.2) | MIT · `LICENSE.md` |
| 브라우저 검증 | [@playwright/test 1.66.1](https://www.npmjs.com/package/@playwright/test/v/1.66.1) | Apache-2.0 · `LICENSE`, `NOTICE`의 Puppeteer 고지 포함 |
| 검수 어댑터와 재현·시뮬레이션 | [esbuild 0.28.2](https://www.npmjs.com/package/esbuild/v/0.28.2), [tsx 4.23.16](https://www.npmjs.com/package/tsx/v/4.23.16) | MIT · `LICENSE.md`, `LICENSE` |

## 자체 제작 범위

기획 원본과 검증 데이터는 사용자가 제공한 [개발 패키지](docs/brief/README.md)에 보존했다. 학생과 적의 SVG, 관절 동작, 궤적과 타격 효과, 교실 배경, 카드별 소품 19점, 아이콘과 배지는 이 전투실을 위해 제작했다. [기술 검토 목록](docs/brief/design/oss.md)의 예제 게임과 데모 그림을 가져오지 않았다. 외부 이미지, 음악, 효과음과 음성은 포함하지 않았다.
