# 재검 시드의 손패와 실제 순서

아래 판들은 본 분석의 같은 시드를 다시 실행한 사례다. 최초 2턴에 첫 보상을 쓰지 않고 이긴 판, 기술 과목의 보상 선택 및 탐색 예산이 달라진 판, 체육 시험의 조기 승리를 따로 볼 수 있다. 통계 분모에 다시 넣지 않았다. 첫 손에는 턴 중 추가한 카드가 빠져 있으므로 실제 사용 목록에 다른 카드가 보일 수 있다.

## EN06 · 시드 1 · live · NOISE

수령 EN03 EN02 EN05 · 종료 HP 40 · 총 15턴 · 피해 52 · 지불 0 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | EN03 BA03 BA02 BA01 EN06 | BA03 → EN06(convert) → BA01 |
| 4.2 | BA01 BA02 BA01 BA02 EN06 | EN06(convert) → BA02 → BA01 |
| 4.3 | BA02 BA03 EN03 BA01 BA01 | BA01 → BA03 |

## TE01 · 시드 10 · live · NOISE

수령 TE07 TE06 TE08 · 종료 HP 9 · 총 19턴 · 피해 83 · 지불 0 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | TE07 BA02 BA02 BA01 TE01 | BA01 → TE01 |
| 4.2 | BA03 BA01 BA02 BA01 TE01 | BA03 → BA01 → BA01 |

## TE02 · 시드 1 · live · NOISE

수령 TE05 TE04 TE08 · 종료 HP 28 · 총 15턴 · 피해 60 · 지불 0 · 회복 8

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | TE05 BA03 BA02 BA01 TE02 | BA03 → TE02(0) |
| 4.2 | BA01 BA02 BA01 BA02 TE02 | TE02(0) → BA02 |
| 4.3 | BA01 BA03 BA02 TE05 BA01 | BA02 → BA01 |
| 4.4 | BA01 BA02 TE02 BA02 TE05 | TE02(0) → BA01 |

## TE03 · 시드 1 · live · NOISE

수령 TE05 TE02 TE04 · 종료 HP 34 · 총 19턴 · 피해 55 · 지불 0 · 회복 9

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | TE05 BA03 BA02 BA01 TE03 | BA03 → BA01 |
| 4.2 | BA01 BA02 BA01 BA02 BA01 | BA02 → BA01 |
| 4.3 | TE03 BA03 BA02 TE05 BA01 | TE03(0) → BA01 |
| 4.4 | BA02 BA01 BA02 BA01 BA02 | BA01 → BA01 |
| 4.5 | BA03 BA01 TE05 TE03 BA01 | BA01 → BA03 |

## TE01 · 시드 0 · selective · BROADCAST

수령 TE07 TE06 TE08 · 종료 HP 0 · 총 18턴 · 피해 92 · 지불 0 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | TE07 BA02 BA02 BA01 BA02 | BA01 → TE07 |
| 4.2 | BA03 TE01 BA01 BA01 BA02 | BA03 → BA01 → BA01 |
| 4.3 | BA02 TE07 BA02 BA01 BA01 | BA02 → BA01 → TE07 |
| 4.4 | BA01 TE01 BA03 BA02 BA02 | BA03 → BA01 |
| 20.1 | BA01 TE07 TE01 BA01 BA03 | BA03 → BA01 |
| 20.2 | TE08 BA02 BA01 TE06 BA02 | BA02 → BA01 → TE08(보류) |
| 20.3 | TE08 BA02 TE07 BA03 TE01 BA02 | BA03 → TE07 |

## TE01 · 시드 0 · decline · BROADCAST

수령 거절 거절 거절 · 종료 HP 15 · 총 21턴 · 피해 77 · 지불 0 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | BA02 BA02 BA01 BA02 BA03 | BA03 → BA01 |
| 4.2 | TE01 BA01 BA01 BA02 BA02 | BA02 → BA01 → TE01 |
| 4.3 | BA02 BA01 BA03 TE01 BA01 | BA03 → BA01 → BA01 |
| 4.4 | BA01 BA02 BA02 BA03 BA01 | BA01 |
| 20.1 | BA02 BA02 BA01 BA03 BA01 | BA03 → BA01 → BA01 |
| 20.2 | TE01 BA02 BA01 BA03 BA02 | BA02 → BA01 |
| 20.3 | BA02 BA01 BA01 TE01 BA01 | BA01 → BA01 → TE01 |
| 20.4 | BA02 BA03 BA02 BA01 BA02 | BA03 → BA01 → BA02 |
| 20.5 | BA01 TE01 BA01 BA02 BA01 | BA01 → BA01 |
| 20.6 | BA02 BA03 BA02 BA02 TE01 | BA02 → BA02 → TE01 |
| 20.7 | BA01 BA01 BA01 BA02 BA02 | BA01 → BA01 |
| 20.8 | TE01 BA03 BA02 BA01 BA01 | TE01 → BA03 |

## TE01 · 시드 0 · tech32 · BROADCAST

수령 TE05 TE06 TE08 · 종료 HP 0 · 총 17턴 · 피해 92 · 지불 0 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | TE05 BA02 BA02 BA01 BA02 | TE05(process → BA01) → BA01 |
| 4.2 | BA03 TE01 BA01 BA01 BA02 | BA03 → BA01 → BA01 |
| 4.3 | BA02 BA02 BA01 TE05 BA01 | BA01 → BA01 |
| 20.1 | BA01 TE05 TE01 BA01 BA03 | BA03 → BA01 |
| 20.2 | TE08 BA02 BA01 TE06 BA02 | BA02 → BA01 → TE08(보류) |
| 20.3 | TE08 BA02 TE05 BA03 TE01 BA02 | BA03 → TE05(store) |

## TE01 · 시드 0 · tech160 · BROADCAST

수령 TE05 TE06 TE08 · 종료 HP 8 · 총 19턴 · 피해 84 · 지불 0 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | TE05 BA02 BA02 BA01 BA02 | TE05(process → BA01) → BA01 |
| 4.2 | BA03 TE01 BA01 BA01 BA02 | BA03 → BA01 → BA01 |
| 4.3 | BA02 BA02 BA01 TE05 BA01 | BA01 → TE05(store) → BA01 |
| 20.1 | BA01 TE05 TE01 BA01 BA03 | BA03 → BA01 → BA01 |
| 20.2 | TE08 BA02 BA01 TE06 BA02 | BA01 → BA02 → TE08(보류) → TE06(보류) |
| 20.3 | TE08 TE06 BA02 BA03 BA01 TE01 TE05 | BA03 → BA01 → BA02 |
| 20.4 | BA01 BA02 BA02 BA01 TE08 | BA01 → BA01 |
| 20.5 | TE05 BA02 TE01 TE06 BA03 | TE05(process → BA03) → BA03 → BA02 → TE01 |
| 20.6 | BA01 BA01 BA03 TE01 BA02 | BA02 → BA03 → BA01 |
| 20.7 | TE06 BA02 TE05 TE08 BA01 | TE05(process → BA01) → BA01 |

## SC05 · 시드 0 · selective · BROADCAST

수령 SC02 SC01 SC08 · 종료 HP 0 · 총 14턴 · 피해 72 · 지불 20 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | SC02 BA02 BA02 BA01 BA02 | BA01 → SC02 |
| 4.2 | BA03 SC05 BA01 BA01 BA02 | BA03 → SC05(paid) → BA01 |
| 4.3 | BA02 BA02 SC02 BA01 BA01 | SC02 |
| 20.1 | BA01 SC02 SC05 BA01 BA03 | BA03 → BA01 |
| 20.2 | SC08 BA02 BA01 SC01 BA02 | BA01 → SC08 |
| 20.3 | BA02 BA01 SC05 BA03 BA02 | BA02 → BA02 → SC05(paid) |
| 20.4 | BA01 BA01 SC02 BA02 SC01 | BA02 → BA01 |
| 20.5 | SC08 BA01 BA03 BA01 SC05 | SC05(paid) → SC08 |

## SC05 · 시드 0 · decline · BROADCAST

수령 거절 거절 거절 · 종료 HP 18 · 총 16턴 · 피해 60 · 지불 14 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 4.1 | BA02 BA02 BA01 BA02 BA03 | BA03 → BA01 |
| 4.2 | SC05 BA01 BA01 BA02 BA02 | SC05(paid) → BA02 → BA01 |
| 4.3 | BA02 BA01 BA03 BA01 BA02 | BA01 → BA01 → BA03 |
| 20.1 | BA02 BA02 BA01 BA03 BA01 | BA03 → BA01 → BA01 |
| 20.2 | SC05 BA02 BA01 BA03 BA02 | BA03 → SC05(paid) → BA01 |
| 20.3 | BA02 BA01 BA01 BA01 SC05 | BA01 → BA01 → SC05(paid) |
| 20.4 | BA03 BA02 BA02 BA01 BA02 | BA03 → BA01 → BA02 |
| 20.5 | BA01 SC05 BA01 BA02 BA01 | BA01 |

## PE06 · 시드 0 · live · NOISE

수령 PE03 PE02 PE01 · 종료 HP 60 · 총 11턴 · 피해 32 · 지불 0 · 회복 12

| 교시.턴 | 시작 손패 | 카드 사용 및 보류 |
|---|---|---|
| 20.1 | BA01 PE03 PE06 BA01 BA03 | BA03 → PE03 → PE06 |
| 20.2 | PE01 BA02 BA01 PE02 BA02 | BA02 → BA02 → PE02 → PE01 |
| 20.3 | BA01 PE03 BA01 BA03 BA02 | BA03 → PE03 → BA01 |
| 20.4 | BA02 BA02 PE06 BA01 PE01 | PE06 → BA01 → PE01 → PE02 |
| 20.5 | BA01 PE06 PE02 PE03 BA02 | PE03 |
