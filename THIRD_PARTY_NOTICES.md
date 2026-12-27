# 대송 등반 · 외부 자료 고지

이 문서의 라이선스는 표에 기재한 구성 요소에 적용된다. 게임 기획, 소스 코드와 원화 전체에 적용할 공개 라이선스는 정하지 않았다.

## 실행 파일과 함께 제공하는 자료

버전은 [package-lock.json](package-lock.json)의 설치본 기준이다. 이름에 연결한 링크는 해당 버전의 npm 배포 파일이다. 고지 원문은 [public/licenses](public/licenses)에 있으며 정적 빌드 시 `dist/licenses/`로 복사된다. 플레이 중에는 패키지 저장소나 글꼴 서버에 접속하지 않는다.

| 출처와 버전 | 포함되는 내용과 용도 | 라이선스 원문 |
|---|---|---|
| Pretendard Variable · Kil Hyung-jin, 2021 | 민트 카세트의 한글과 숫자, 동봉 WOFF2 | [SIL OFL 1.1](public/licenses/Pretendard-OFL.txt) |
| [react 19.3.1](https://registry.npmjs.org/react/-/react-19.3.1.tgz) | 컴포넌트와 상태 관리 | [MIT](public/licenses/react.txt) |
| [react-dom 19.3.1](https://registry.npmjs.org/react-dom/-/react-dom-19.3.1.tgz) | 브라우저 렌더링과 이벤트 처리 | [MIT](public/licenses/react.txt) |
| [scheduler 0.28.0](https://registry.npmjs.org/scheduler/-/scheduler-0.28.0.tgz) | React DOM이 사용하는 작업 예약 코드 | [MIT](public/licenses/react.txt) |
| [vite 8.4.6](https://registry.npmjs.org/vite/-/vite-8.4.6.tgz) | 빌드 시 삽입되는 모듈 사전 로딩 호환 코드 | [MIT](public/licenses/vite.txt) |
| [rolldown 1.6.0](https://registry.npmjs.org/rolldown/-/rolldown-1.6.0.tgz) | Vite 번들에 삽입되는 모듈 변환 코드 | [MIT 및 Rollup·esbuild 고지](public/licenses/rolldown.txt) |

### 글꼴의 출처와 용량

민트 카세트 키트의 Pretendard Variable 원본(2,057,688바이트)을 사용한다. 글꼴의 이름과 윤곽을 유지하며 OFL 전문은 웹의 `licenses`와 단일 HTML에 포함한다.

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

## 게임 그림과 연출

[기획 원본](docs/brief/README.md)과 v0.4.2 민트 카세트의 원화, 아이콘, 프레임, 좌표와 연출 자료는 사용자가 제공했다. [민트 카세트](src/ui/mintCassette)와 [전투 연출](src/presentation)은 이 자료를 본편의 상태와 사건에 연결한다. 아트북과 시연 HTML, 영상, 원음은 배포 파일에 포함하지 않는다.
