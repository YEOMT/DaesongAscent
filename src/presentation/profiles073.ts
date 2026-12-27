// Verified against YEOMT/DaesongAscent a06aeaad. Presentation hints only.
// Card art, rules, target count, timing and contact outcomes stay in their own sources.
export type Style073 = 'melee' | 'shot' | 'arc' | 'wave' | 'area' | 'guard' | 'status' | 'special'

export const cards073: Readonly<Partial<Record<string, Style073>>> = {
  BA01: 'melee', // 펜 찌르기
  BA02: 'guard', // 교과서 방어
  BA03: 'melee', // 필통 후려치기
  EN01: 'shot', // 지각동사
  EN02: 'guard', // 수동태
  EN03: 'shot', // 본문 해석
  EN04: 'guard', // 간접 의문문
  EN05: 'shot', // 주어 찾기
  EN06: 'shot', // 목적어 바꾸기
  EN07: 'guard', // 빈칸 추론
  EN08: 'guard', // 시험 범위 밖
  EN09: 'guard', // 교과서 엄폐
  EN10: 'guard', // 듣기 평가
  EN11: 'melee', // 말 끊기
  EN12: 'shot', // 직역
  EN13: 'guard', // 받아쓰기
  EN14: 'guard', // 쉼표
  EN15: 'guard', // 괄호 열기
  EN16: 'guard', // 복도까지 들리게
  EN17: 'shot', // 다음 페이지요
  EN18: 'area', // 동시통역
  EN19: 'guard', // 따라 읽기
  EN20: 'guard', // 듣기평가 음소거
  SC01: 'wave', // 핵분열
  SC02: 'area', // 화산 모형 발표
  SC03: 'guard', // 수도꼭지 잠갔니?
  SC04: 'melee', // 작용 반작용
  SC05: 'shot', // 실험복 단추 발사
  SC06: 'special', // 재실험 사유서
  SC07: 'special', // 얼음물 중탕
  SC08: 'melee', // 도시락통 강타
  SC09: 'melee', // 압력계 강타
  SC10: 'shot', // 급속 냉각
  SC11: 'shot', // 마그네슘 리본
  SC12: 'arc', // 뚜껑 발사
  SC13: 'area', // 불꽃 실험
  SC14: 'wave', // 부채질
  SC15: 'guard', // 보온병 방패
  SC16: 'special', // 창문 열어!
  SC17: 'guard', // 냉각 코일
  SC18: 'shot', // 손발전기 돌리기
  SC19: 'wave', // 수증기 분사
  SC20: 'wave', // 산소 과다 공급
  TE01: 'guard', // 책상 다리 받치기
  TE02: 'arc', // 급조한 투석기
  TE03: 'guard', // 아치 방벽
  TE04: 'shot', // 나노 로봇 출동
  TE05: 'special', // 글루건 떡칠
  TE06: 'guard', // 자동 방어 의자
  TE07: 'special', // 선풍기 뜯기
  TE08: 'guard', // 고무줄 발사대
  TE09: 'guard', // 볼트 조이기
  TE10: 'shot', // 불량 판정
  TE11: 'guard', // 분리수거
  TE12: 'special', // 폭주 연필깎이
  TE13: 'guard', // 코팅 방패
  TE14: 'arc', // 캔 던지기
  TE15: 'melee', // 망치 내려치기
  TE16: 'special', // 공구 대여
  TE17: 'guard', // 합판 방패
  TE18: 'melee', // 톱니바퀴 펀치
  TE19: 'special', // 사포질
  TE20: 'area', // 고철 압축기
  PE01: 'melee', // 셔틀런
  PE02: 'special', // 근육 펌핑
  PE03: 'arc', // 강스파이크
  PE04: 'melee', // 매트 착지
  PE05: 'melee', // 도움닫기 킥
  PE06: 'melee', // 넘어져도 득점
  PE07: 'guard', // 낙법 구르기
  PE08: 'arc', // 버저비터
  PE09: 'melee', // 줄넘기 채찍
  PE10: 'guard', // 작전 시간
  PE11: 'guard', // 사이드 스텝
  PE12: 'special', // 준비, 땅!
  PE13: 'guard', // 백스텝
  PE14: 'melee', // 받아치기
  PE15: 'melee', // 멀리뛰기 킥
  PE16: 'guard', // 무릎 보호대
  PE17: 'melee', // 막판 추격
  PE18: 'arc', // 원반 던지기
  PE19: 'arc', // 끝내기 슛
  PE20: 'arc', // 원투 패스
  TE_EN: 'shot', // 패시브 하우스
  SC_PE: 'shot', // 젖산 역치
  TE_SC: 'special', // 안전 밸브
  EN_SC: 'shot', // 가정법 실험
  TE_PE: 'guard', // 탄성 바닥
  EN_PE: 'melee', // 페인트 모션
  KO_EN: 'shot', // 오역 정정
  KO_SC: 'shot', // 관찰 일지
  KO_TE: 'guard', // 활자 조립
  KO_PE: 'shot', // 응원 문구
  EN_MU: 'wave', // 듣기평가 B면
  SC_MU: 'area', // 불꽃 합주
  TE_MU: 'wave', // 태엽 오르골
  PE_MU: 'wave', // 단체 줄넘기
  KO_MU: 'shot', // 교내 방송 대본
  KO01: 'melee', // 빨간 펜
  KO02: 'guard', // 지우개 구멍
  KO03: 'guard', // 단락 나누기
  KO04: 'shot', // 굵은 글씨
  KO05: 'shot', // 반대말
  KO06: 'arc', // 어제 쓴 일기
  KO07: 'guard', // 원고지 방패
  KO08: 'special', // 제목부터 쓰기
  KO09: 'melee', // 밑줄 쫙
  KO10: 'special', // 뒷장에 계속
  KO11: 'guard', // 줄 바꿈
  KO12: 'shot', // 결말 바꾸기
  KO13: 'shot', // 세 줄 요약
  KO14: 'area', // 전교생이 읽은 내 일기
  KO15: 'guard', // 책갈피
  KO16: 'shot', // 오타 발견
  KO17: 'special', // 한 칸 띄우기
  KO18: 'special', // 글자 수 채우기
  KO19: 'shot', // 원고지 한 칸 부족
  KO20: 'shot', // 교과서에 실린 한 줄
  MU01: 'wave', // 리코더 삑사리
  MU02: 'guard', // 지휘봉 멈춤
  MU03: 'wave', // 둘이서 듀엣
  MU04: 'wave', // 탁자 두드리기
  MU05: 'wave', // 숨 고르기
  MU06: 'guard', // 악보 넘겨 줘
  MU07: 'area', // 심벌즈 꽝
  MU08: 'guard', // 보면대 뒤로
  MU09: 'guard', // 쉬는 시간
  MU10: 'wave', // 고장 난 볼륨
  MU11: 'wave', // 후렴 한 번 더
  MU12: 'special', // 파트 바꾸기
  MU13: 'guard', // 객석은 조용히
  MU14: 'area', // 전교 방송 사고
  MU15: 'wave', // 손뼉 치기
  MU16: 'guard', // 음악실 슬리퍼
  MU17: 'special', // 지휘자 눈치 보기
  MU18: 'wave', // 음이탈
  MU19: 'guard', // 반주 부탁해
  MU20: 'guard', // 앙코르 금지 방송
  MA_KO: 'shot', // 풀이 과정 생략
  MA_EN: 'shot', // 부등호의 방향
  MA_SC: 'shot', // 끓는점 계산
  MA_TE: 'guard', // 남는 나사 한 개
  MA_PE: 'arc', // 포물선 슛
  MA_MU: 'wave', // 박자도 분수다
  AR_KO: 'shot', // 삽화 한 컷
  AR_EN: 'guard', // 파란 밑줄
  AR_SC: 'shot', // 불꽃 물감
  AR_TE: 'guard', // 실크스크린
  AR_PE: 'guard', // 운동장 라인 긋기
  AR_MU: 'wave', // 앨범 재킷
  MA_AR: 'shot', // 황금비
  MA01: 'shot', // 답은 맞았는데
  MA02: 'shot', // 합동 조건
  MA03: 'shot', // 중간 계산 생략
  MA04: 'shot', // 영점 조정
  MA05: 'shot', // 데칼코마니 시험지
  MA06: 'guard', // 거스름돈
  MA07: 'guard', // 모눈종이
  MA08: 'arc', // 분필 두 동강
  MA09: 'special', // 반값 계산기
  MA10: 'guard', // 등차 방패
  MA11: 'special', // 짝수 반장
  MA12: 'special', // 눈금 건너뛰기
  MA13: 'shot', // 주판 연타
  MA14: 'area', // 마지막 한 문제
  MA15: 'guard', // 양변에 같은 수
  MA16: 'special', // 줄 세우기
  MA17: 'guard', // 깎아 주세요
  MA18: 'area', // 평행선
  MA19: 'area', // 부피 구하기
  MA20: 'special', // 수학 여행 경비
  AR01: 'shot', // 빨간 물감 뚜껑 실종
  AR02: 'area', // 수채화 번짐
  AR03: 'guard', // 두껍게 덧칠
  AR04: 'shot', // 크레용 미사일
  AR05: 'shot', // 점묘화 수행평가
  AR06: 'special', // 한 장 더 찍어도 돼요?
  AR07: 'special', // 물통에 붓 담그기
  AR08: 'area', // 단체 벽화
  AR09: 'melee', // 잉크 묻은 손바닥
  AR10: 'guard', // 마스킹 테이프
  AR11: 'special', // 노란 조명
  AR12: 'shot', // 삼원색
  AR13: 'guard', // 양면 인쇄
  AR14: 'area', // 미술관은 휴관
  AR15: 'melee', // 붓 끝 정리
  AR16: 'shot', // 색연필 열두 자루
  AR17: 'special', // 고정 스프레이
  AR18: 'guard', // 탁한 물도 색이다
  AR19: 'guard', // 종이 오리기
  AR20: 'shot', // 한정판 첫 인쇄
  HI_KO: 'melee', // 사관의 빨간 펜
  HI_MA: 'shot', // 연도는 순서대로
  HI_EN: 'guard', // 과거완료
  HI_SC: 'shot', // 불타는 실록
  HI_TE: 'area', // 측우기 과부하
  HI_AR: 'shot', // 벽화 복원
  HI_MU: 'wave', // 왕조 암기송
  HI_PE: 'shot', // 봉화 릴레이
  HO_KO: 'shot', // 급식표 한 줄 평
  HO_MA: 'guard', // 정량 배식
  HO_EN: 'guard', // 테이크아웃
  HO_SC: 'area', // 압력솥 뚜껑
  HO_TE: 'shot', // 전동 김밥 말이
  HO_AR: 'shot', // 도시락 데코
  HO_MU: 'wave', // 급식실 난타
  HO_PE: 'arc', // 하프타임 간식
  ET_KO: 'guard', // 반성문 두 장
  ET_MA: 'shot', // 공평하게 반씩
  ET_EN: 'guard', // 신사의 약속
  ET_SC: 'shot', // 안전 서약
  ET_TE: 'guard', // 공구 반납일
  ET_AR: 'shot', // 선 넘지 않기
  ET_MU: 'guard', // 묵음 구간
  ET_PE: 'melee', // 페어플레이
  SO_KO: 'shot', // 학생회 성명서
  SO_MA: 'shot', // 거스름돈 검산
  SO_EN: 'shot', // 환전 창구
  SO_SC: 'area', // 에너지 수출
  SO_TE: 'guard', // 부품 공동구매
  SO_AR: 'area', // 공공미술
  SO_MU: 'wave', // 지역 축제 앙코르
  SO_PE: 'shot', // 선수 이적 시장
  HI_HO: 'guard', // 백 년 묵은 장독
  HI_ET: 'shot', // 역사의 증인
  HI_SO: 'shot', // 교과서 국경선
  HO_ET: 'shot', // 남기지 않겠습니다
  HO_SO: 'guard', // 반찬 자유무역
  ET_SO: 'area', // 학급 회의 정족수
  HI01: 'shot', // 사료 발굴
  HI02: 'guard', // 유물 주의
  HI03: 'area', // 잉크가 샜다
  HI04: 'shot', // 작년에도 나왔어
  HI05: 'shot', // 역사에 만약은
  HI06: 'wave', // 역사 신문 호외
  HI07: 'guard', // 연표 접어 오기
  HI08: 'special', // 방부 처리
  HI09: 'guard', // 실록 사본
  HI10: 'guard', // 시대 구분
  HI11: 'melee', // 구석기 필기구
  HI12: 'arc', // 안 썩은 타임캡슐
  HI13: 'guard', // 봉수대 긴급 점검
  HI14: 'arc', // 역사의 수레바퀴
  HI15: 'area', // 빗살무늬 필통
  HI16: 'special', // 족보 찾기
  HI17: 'special', // 유적지 출입 금지
  HI18: 'wave', // 속보 정정
  HI19: 'guard', // 사라진 한 페이지
  HI20: 'area', // 오늘부로 종강
  HO01: 'guard', // 급식실 마지막 식판
  HO02: 'melee', // 한 숟갈만
  HO03: 'melee', // 젓가락 뽑기
  HO04: 'shot', // 간식 검사 5분 전
  HO05: 'arc', // 뷔페 접시 탑
  HO06: 'special', // 반찬 바꾸기
  HO07: 'guard', // 보냉 가방
  HO08: 'melee', // 사과 깎기 대회
  HO09: 'arc', // 제육 남았어요?
  HO10: 'special', // 밀폐 용기
  HO11: 'special', // 냉장고 털기
  HO12: 'special', // 급식 당번의 특권
  HO13: 'arc', // 김밥 열 줄
  HO14: 'area', // 오늘은 잔칫날
  HO15: 'guard', // 뚜껑 좀 열어 줘
  HO16: 'guard', // 빵 끝은 내 거
  HO17: 'arc', // 조리 실습
  HO18: 'guard', // 냉동실 유물
  HO19: 'special', // 도시락 검사
  HO20: 'area', // 남은 건 볶음밥
  ET01: 'guard', // 딱 한 장만 더
  ET02: 'shot', // 솔선수범
  ET03: 'shot', // 발표는 제가
  ET04: 'shot', // 침묵은 금
  ET05: 'guard', // 입장 바꿔 보기
  ET06: 'area', // 우리 반 헌법
  ET07: 'guard', // 양심 우산
  ET08: 'special', // 먼저 들어가
  ET09: 'shot', // 거수 표결
  ET10: 'special', // 분쟁 조정
  ET11: 'guard', // 공약 발표
  ET12: 'shot', // 오늘은 여기까지
  ET13: 'shot', // 공정한 판정
  ET14: 'shot', // 만장일치
  ET15: 'guard', // 말을 아낀다
  ET16: 'special', // 반성문 한 줄
  ET17: 'melee', // 화해의 악수
  ET18: 'special', // 학급 회의록
  ET19: 'shot', // 찬반 토론
  ET20: 'guard', // 약속 도장
  SO01: 'shot', // 반 대항 벼룩시장
  SO02: 'shot', // 통학 버스
  SO03: 'guard', // 당번 구역 재편
  SO04: 'shot', // 지역 축제 예산안
  SO05: 'guard', // 환승 정류장
  SO06: 'arc', // 세금 고지서
  SO07: 'special', // 중고 거래
  SO08: 'special', // 조별 발표 분업
  SO09: 'guard', // 무상 급식
  SO10: 'arc', // 경매 시작
  SO11: 'shot', // 자매 학교
  SO12: 'special', // 근로 장학생
  SO13: 'shot', // 부의 재분배
  SO14: 'area', // 대송 자유무역항
  SO15: 'guard', // 개점 행사
  SO16: 'melee', // 합동 체육대회
  SO17: 'wave', // 마을 방송
  SO18: 'guard', // 복지 예산
  SO19: 'special', // 매점 마감 세일
  SO20: 'special', // 국경 없는 교실
}

export const actors073: Readonly<Partial<Record<string, Style073>>> = {
  textbook: 'shot', // 뒤틀린 교과서
  scooter: 'melee', // 지옥의 킥보드
  speaker: 'wave', // 고장난 스피커
  chalk: 'arc', // 분필가루의 악마
  candy: 'melee', // 융합된 담라 캔디
  piece: 'shot', // 담라 캔디 조각
  paper: 'melee', // 조작된 시험지
  teacher: 'shot', // 영어 선생님
  science: 'area', // 과학 선생님
  technology: 'shot', // 기술 선생님
  pe: 'arc', // 체육 선생님
  stand: 'shot', // 지지대
  sign: 'wave', // 캠페인 팻말
  pollock: 'shot', // 딱딱한 코다리조림
  cleat: 'melee', // 축축한 축구화
  broom: 'melee', // 벌청소용 빗자루
  tornBook: 'shot', // 찢어진 교과서
  comic: 'shot', // 도둑맞은 만화책
  hornet: 'melee', // 교실로 날아든 말벌
  senior: 'melee', // 자퇴한 선배
  taxi: 'melee', // 폭주 택시
  hustler: 'arc', // 당구장 불량배
  music: 'wave', // 음악 선생님
  korean: 'shot', // 국어 선생님
  math: 'shot', // 수학 선생님
  art: 'shot', // 미술 선생님
  ethics: 'shot', // 도덕 선생님
  homeEc: 'arc', // 가정 선생님
  social: 'shot', // 사회 선생님
  history: 'shot', // 역사 선생님
  gradeHead: 'area', // 학년부장
  vice: 'wave', // 교감
  principal: 'wave', // 교장
  lastBell: 'wave', // 마지막 종
  lateSheets: 'shot', // 아직 안 걷은 시험지
  gradCamera: 'shot', // 졸업사진기
  gradBanner: 'melee', // 졸업식 현수막
  milk071: 'shot', // 김우유
}

export const moves073: Readonly<Partial<Record<string, Style073 | 'actor'>>> = {
  sticky: 'melee',
  balloon: 'melee',
  grade: 'melee',
  close: 'melee',
  rush: 'melee',
  weakRush: 'melee',
  follow: 'melee',
  slide: 'melee',
  sweep: 'melee',
  sting: 'melee',
  freestyle: 'melee',
  speed: 'melee',
  skid: 'melee',
  milkKick: 'melee',
  toss: 'arc',
  drop: 'arc',
  spike: 'arc',
  crust: 'arc',
  cushion: 'arc',
  chalk: 'arc',
  powder: 'wave',
  noise: 'wave',
  echo: 'wave',
  burst: 'wave',
  loud: 'wave',
  intro: 'wave',
  lead: 'wave',
  ensemble: 'wave',
  splash: 'wave',
  dust: 'wave',
  spoiler: 'wave',
  pledge: 'wave',
  rally: 'wave',
  buzz: 'wave',
  explosion: 'area',
  land: 'area',
  recital: 'area',
  simmer: 'area',
  fizz: 'shot',
  redLine: 'shot',
  read: 'shot',
  flip: 'shot',
  example: 'shot',
  writing: 'shot',
  switch: 'shot',
  weld: 'shot',
  dictation: 'shot',
  shred: 'shot',
  rebind: 'shot',
  bookmark: 'shot',
  mirror: 'shot',
  milkStraw: 'shot',
  fall: 'special',
  charge: 'special',
  edit: 'special',
  return: 'special',
  preheat: 'special',
  assemble: 'special',
  jump: 'special',
  meter: 'special',
  milkFold: 'special',
  prepare: 'special',
  dawn: 'actor',
  festival: 'actor',
  question: 'actor',
  joint: 'actor',
  solo: 'actor',
  measure: 'actor',
  submit: 'actor',
}
