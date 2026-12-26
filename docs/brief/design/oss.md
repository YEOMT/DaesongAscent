# 오픈소스 참고 노트 · 전투 표현과 자산 제작

이 문서는 구현 담당자가 비교 실험을 재현하기 위한 읽기 목록이다. 링크는 각 저장소가 공개한 코드·README·공식 문서를 가리킨다. 라이선스 열은 검토한 프로젝트의 표기다. 아래 패키지를 설치하거나 예제 자산을 들여왔다는 의미는 없다.

## 1. 도입 순서

1. v0.1은 TypeScript와 React, Vite 위에서 원본 SVG 파츠, CSS, Web Animations API로 네 캐릭터를 움직인다. 아래 후보를 한꺼번에 설치하지 않는다. 전투 규칙은 표시 기술을 전혀 참조하지 않는다.
2. 두 개 이상의 SVG를 한 번에 띄우고 관절 이름과 마스크가 유지되는지 확인한다. 최적화가 필요해지면 SVGO를 빌드 단계에서 시험한다.
3. 실제 저사양 기기에서 다중 피격·연속 타격·카드 추가가 겹친 장면을 측정한다. 레이어 수, 불필요한 필터, 전체 화면 재렌더를 먼저 줄인다. 성능 문제가 계속되고 전장 렌더링이 원인으로 확인되면 전장만 PixiJS로 대체해 같은 입력으로 비교한다.
4. 화면 변화가 많은 보스 하나를 기준으로 전환 전후의 입력 지연, 프레임 시간 분포, 전투 시작까지의 시간과 다운로드 크기를 기록한다. 표시 계층을 바꿔도 전투 기록과 저장 상태는 같아야 한다.

## 2. 실제 참고할 공개 저장소 10개

| 프로젝트와 저장소 | 표기 | 어디를 볼지 | 대송 등반에 적용할 실험과 경계 |
|---|---|---|---|
| [PixiJS](https://github.com/pixijs/pixijs) | MIT | [AnimatedSprite 구현](https://github.com/pixijs/pixijs/blob/dev/src/scene/sprite-animated/AnimatedSprite.ts)의 프레임 교체, 기준점 갱신, `onFrameChange` | 스프라이트 시트로 넘어갈 때 발 고정과 타격 시점 표시에 활용한다. 프레임 콜백으로 전투 피해를 발생시키지 않는다. 링크의 `dev`는 열람용이다. |
| [PixiJS Filters](https://github.com/pixijs/filters) | MIT | [호환표](https://github.com/pixijs/filters#compatibility)와 [필터 목록](https://github.com/pixijs/filters#filters)의 Shockwave, Glow, MotionBlur, Outline | 체육 강타 접점의 충격파와 과학 반응광을 개별 영역에만 적용한다. README에서 PixiJS 8.x와 Filters 6.x 조합을 명시한다. 실제 도입 시점에 양쪽의 호환표와 백엔드 지원을 재확인한다. |
| [AssetPack](https://github.com/pixijs/assetpack) | MIT | [Texture Packer](https://pixijs.io/assetpack/docs/guide/pipes/texture-packer/)의 padding, trim, rotation, resolution 설정 | 배우별 프레임을 묶을 때 여백 2px로 시작한다. 첫 시험은 잘라내기와 회전을 끄고 발 떨림을 확인한다. 이후 다시 켤 때 잘라낸 원래 좌표 복원 테스트를 추가한다. |
| [Phaser](https://github.com/phaserjs/phaser) | MIT | [카메라 Shake 문서](https://phaser.io/oss/docs/api-documentation/class/cameras-scene2d-effects-shake)의 축별 진폭과 지속 시간 | 돌진은 수평, 내려찍기는 수직 반동으로 구별한다. 전장 레이어만 옮긴다. 카메라 반동 하나를 위해 전체 엔진을 탑재할 필요는 없다. 서로 다른 메이저 버전의 렌더러 예제도 혼용하지 않는다. |
| [Tween.js](https://github.com/tweenjs/tween.js) | [MIT](https://github.com/tweenjs/tween.js/blob/main/LICENSE) | README의 `update(time)`과 `Group` 관리 | 캐릭터별로 동작 묶음을 멈추고 취소하는 방식을 비교한다. 두 개의 시간 루프가 같은 속성을 갱신하지 않게 관리한다. |
| [Anime.js](https://github.com/juliangarnier/anime) | MIT | [Timeline 문서](https://animejs.com/documentation/timeline/)의 `createTimeline`과 상대 배치 | 필통을 들고 내려치면 상대 표지가 접히고 숫자가 따라오는 순서를 설계할 때 참고한다. 메이저 버전에 따라 사용법이 달라지므로 README의 마이그레이션 안내를 확인한다. Tween.js와 같은 범위의 도구를 중복 도입하지 않는다. |
| [Rough.js](https://github.com/rough-stuff/rough) | [MIT](https://github.com/rough-stuff/rough/blob/master/LICENSE) | [generator.ts](https://github.com/rough-stuff/rough/blob/master/src/generator.ts)의 도형 생성 옵션과 seed | 교과 노트의 불규칙한 연필선과 지도 동선을 만든다. 시각 전용 고정값으로 한 번 생성해 캐시하고, 손패를 갱신할 때마다 선의 모양이 바뀌지 않게 한다. |
| [canvas-confetti](https://github.com/catdad/canvas-confetti) | ISC | README의 `origin`, `spread`, `ticks`, `disableForReducedMotion` | 졸업식 색종이나 개조 시 종이 조각의 분포를 실험한다. 일반 타격마다 효과를 쓰지 않는다. 감소 모션에서는 생성 생략을 직접 확인한다. |
| [Howler.js](https://github.com/goldfire/howler.js) | MIT | README의 audio sprite와 개별 재생 ID | 추후 사용 권한이 확인된 자체 효과음을 묶고 같은 연타음이 과하게 겹치지 않게 한다. 재생기의 라이선스와 음원 사용 허가는 별도다. v0.1 전투 판정과 음성 재생 사이의 의존성은 0이다. |
| [SVGO](https://github.com/svg/svgo) | MIT | [cleanupIds](https://svgo.dev/docs/plugins/cleanupIds/), [prefixIds](https://svgo.dev/docs/plugins/prefixIds/) | 합쳐진 SVG에서 마스크·그라디언트 ID 충돌과 관절 표식 소실을 막는다. 같은 SVG를 두 번 쓰면 파일 단위 접두사에 인스턴스 구분까지 필요하다. 최적화 전후 테스트는 실제 빌드에서 한다. |

## 3. 네이티브 구현의 근거

- [Element.animate](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate)와 [Animation.finished](https://developer.mozilla.org/en-US/docs/Web/API/Animation/finished)를 이용해 파츠별 애니메이션 핸들을 보관한다. 수명 관리자는 현재 전투의 핸들만 종료한다.
- [Animation.cancel](https://developer.mozilla.org/en-US/docs/Web/API/Animation/cancel)로 재생을 취소하면 진행 중인 `finished`가 `AbortError`로 거부될 수 있다. 의도한 취소만 처리하고 나머지 실패는 기록한다. 취소 시에도 애니메이션 대기열을 풀고 최신 전투 화면을 표시한다.
- [SVGGraphicsElement.getScreenCTM](https://developer.mozilla.org/en-US/docs/Web/API/SVGGraphicsElement/getScreenCTM)으로 로컬 접점을 화면 좌표에 옮긴다. 화면과 전장 좌표가 다른 경우에만 전장 변환의 역행렬을 적용한다.
- [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)을 초기 설정에 반영한다. 게임 내 즉시 모드와 감소 모션은 서로 독립적으로 시험한다.

## 4. 외부 자료 사용 이력

실제 채택을 제안하는 PR마다 아래 한 줄을 채운다. 원본 링크가 브랜치라면 채택 시점의 릴리스 또는 커밋 링크로 고정한다.

| 이름·버전·정확한 출처 | 용도·포함 범위 | 코드·자산별 라이선스와 고지 위치 | 설치 전후 전송량·지연 | 유지 또는 철회 근거 |
|---|---|---|---|---|
| 입력 예시용 빈 행 | 기술 아이디어 참고, 개발 도구, 런타임 의존성, 직접 포함 코드, 시각 자산 중 선택 | 실제 배포본의 고지 위치와 원문 경로를 함께 기록 | 기기와 측정 장면을 함께 기록 | 동일 입력 비교 결과를 첨부 |

- 패키지를 채택하면 잠금 파일을 커밋하고 해당 버전의 LICENSE, 별도 고지, 포함된 추가 자료의 사용 조건을 확인한다. 배포에 포함되는 오픈소스는 필요한 저작권·라이선스 고지를 배포물에 제공한다.
- 프레임워크의 예제 캐릭터, 데모 삽화, 게임 로고, 샘플 음원은 직접 제작한 캐릭터와 자산으로 대체한다. 출처와 사용 권한이 확인되지 않은 시안은 배포 묶음에서 제외한다.
- 저장소 링크만 읽고 독립적으로 만든 동작과 원문 코드·파일을 직접 들여온 경우를 분리해 기록한다. 모든 런타임 파일은 빌드에서 해석되는 로컬 경로로 구성한다.

## 5. 규칙과 검증을 참고할 저장소

- [boardgame.io](https://github.com/boardgameio/boardgame.io) · MIT. 게임을 단계와 행동으로 나누는 구성을 참고한다. 여기서는 싱글 플레이 명령과 상태 전환을 직접 작성한다. 원격 서버를 추가할 이유는 없다.
- [fast-check](https://github.com/dubzzz/fast-check) · MIT. 입력 조합을 생성해 항상 성립해야 하는 조건을 검사하는 방식을 본다. 카드 개수 보존이나 잘못된 입력에서의 상태 불변 실패를 더 작은 예로 줄이는 용도다. 첫 버전은 반복 가능한 자체 시드 검사만으로도 충분하다.
- [Playwright](https://github.com/microsoft/playwright) · Apache-2.0. 개발 의존성으로만 사용한다. 터치 모드에서 손패 선택 후 회전·스크롤 및 재개를 검증한다. 자동화가 실제 학교 기기의 성능을 보증하지 않으므로 기록을 분리한다.

설치 시 [Vite 시작 문서](https://vite.dev/guide/)와 [GitHub CLI 저장소 생성 옵션](https://cli.github.com/manual/gh_repo_create)을 확인한다. 공개 저장소의 루트 라이선스 표기는 각 에셋 사용 허가를 대신하지 않는다.
