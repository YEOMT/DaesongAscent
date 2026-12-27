import '../src/ui/mintCassette/theme'
import { regularEnemies } from '../src/content/regular'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import { defaultAudio } from '../src/audio/sound'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { motionB } from './motionB'
import {
  runRuleset05,
  runRuleset06,
  runRulesetB,
  type Subject06,
  createBattle,
  createRunBattle,
  applyCommand,
  type Command,
  type EncounterId,
} from '../src/core'
import { CardArt } from '../src/ui/CardArt'
import { animateBattle, Actor, type ActorKind as CurrentActor } from '../src/presentation'
import type dawnVisual from '../src/data07/visual07.json'
import { isVisitorId } from '../src/content/visitors'
import { scene } from '../src/presentation/scene'

// Dawn encounters have their own clock/fixture in motion07.
type ActorKind = Exclude<CurrentActor, keyof typeof dawnVisual.motions | 'milk071'>
const actors: ActorKind[] = [
  'student',
  'textbook',
  'scooter',
  'speaker',
  'teacher',
  'science',
  'technology',
  'pe',
]
const names = {
  candy: '융합된 담라 캔디',
  piece: '담라 캔디 조각',
  chalk: '분필가루의 악마',
  paper: '조작된 시험지',
  student: '학생',
  textbook: '뒤틀린 교과서',
  scooter: '지옥의 킥보드',
  speaker: '고장난 스피커',
  teacher: '영어 선생님',
  science: '과학 선생님',
  technology: '기술 선생님',
  pe: '체육 선생님',
  stand: '지지대',
  math: '수학 선생님',
  art: '미술 선생님',
  music: '음악 선생님',
  korean: '국어 선생님',
  pollock: '딱딱한 코다리조림',
  cleat: '축축한 축구화',
  tornBook: '찢어진 교과서',
  broom: '벌청소용 빗자루',
  comic: '도둑맞은 만화책',
  sign: '캠페인 팻말',
  hornet: '교실로 날아든 말벌',
  senior: '자퇴한 선배',
  taxi: '폭주 택시',
  hustler: '당구장 불량배',
}
const poses = { attack: '공격', hit: '피격', death: '퇴장' }
type Pose = keyof typeof poses
type TestAction =
  | Pose
  | 'EN03'
  | 'TE02'
  | 'SC01'
  | 'PE03'
  | 'BA03'
  | 'BA01'
  | 'block'
  | 'evade'
  | 'multi'
  | 'all'
  | 'counter'
  | 'reserve'
  | 'return'
  | 'partial'
  | 'guard'
  | 'counterFlip'
  | 'EN05'
  | 'EN06'
const opts = { speed: 1 as const, reduced: false, shake: false }
const sample = (subject: ActorKind, mode: TestAction) => {
  const encounters: Record<ActorKind, EncounterId | 'EXAM'> = {
    candy: 'M02',
    piece: 'M02',
    chalk: 'M05',
    paper: 'M07',
    student: 'BOOK',
    textbook: 'BOOK',
    scooter: 'RUSH',
    speaker: 'NOISE',
    teacher: 'EXAM',
    science: 'EXAM',
    technology: 'EXAM',
    pe: 'EXAM',
    stand: 'EXAM',
    math: 'EXAM',
    art: 'EXAM',
    music: 'EXAM',
    korean: 'EXAM',
    pollock: 'POLLOCK',
    cleat: 'CLEAT',
    tornBook: 'TORN_BOOK',
    broom: 'BROOM',
    comic: 'COMIC',
    sign: 'SIGN',
    hornet: 'HORNET',
    senior: 'SENIOR',
    taxi: 'TAXI',
    hustler: 'HUSTLER',
  }
  const encounter = mode === 'all' ? 'BROADCAST' : encounters[subject]
  const bSubject = (
    {
      science: 'SC',
      technology: 'TE',
      pe: 'PE',
      stand: 'TE',
      math: 'MA',
      art: 'AR',
      music: 'MU',
      korean: 'KO',
    } as Record<string, Subject06>
  )[subject]
  const b = !!bSubject || ['BA03', 'BA01'].includes(mode)
  const deck = ['BA01', 'BA02', 'EN06', 'EN07', 'EN08', 'EN05'].map((id, i) => ({
    id,
    uid: 'c0' + (i + 1),
    upgrade: 0 as const,
  }))
  let s = b
    ? createRunBattle({
        deck,
        encounter,
        seed: 0,
        hp: 80,
        reservedUid: 'c01',
        subject: bSubject ?? 'EN',
        period: encounter === 'EXAM' ? 20 : encounter === 'BOOK' ? 1 : 7,
        enrolled: bSubject ? [bSubject] : undefined,
        ruleset:
          bSubject === 'MA' || bSubject === 'AR'
            ? runRuleset06
            : bSubject === 'MU' || bSubject === 'KO'
              ? runRuleset05
              : runRulesetB,
      })
    : encounter === 'EXAM' || mode === 'counterFlip'
      ? createRunBattle({ deck, encounter, seed: 0, hp: 80, reservedUid: 'c01' })
      : createBattle({ deck: 'EN', encounter, seed: 0 })
  // Play through wind-up turns so the sheet always captures a real strike.
  if (isVisitorId(subject) && mode === 'attack') {
    let before = s
    for (let i = 0; i < 4; i++) {
      const result = applyCommand(before, { kind: 'END_TURN', rev: before.rev })
      if (!result.ok) throw new Error(result.error)
      if (result.events.some((event) => event.type === 'DAMAGE' && event.target === 'student'))
        return { before, after: result.state, events: result.events }
      before = result.state
    }
    throw new Error(subject + ' 공격 주기 확인')
  }
  if (subject === 'piece') {
    // These are the actual two children, after one harmless enemy phase.
    s.enemies[0].hp = 9
    const uid = s.hand[0]
    s.cards[uid] = { id: 'BA01' }
    const split = applyCommand(s, { kind: 'PLAY', uid, target: 'e1', rev: s.rev })
    if (!split.ok) throw Error(split.error)
    const wake = applyCommand(split.state, { kind: 'END_TURN', rev: split.state.rev })
    if (!wake.ok) throw Error(wake.error)
    s = wake.state
  }
  const e = s.enemies[0]
  if (isVisitorId(subject) && mode === 'hit') e.block = 0
  const power = mode === 'attack' || mode === 'death' || mode === 'hit'
  const outgoing = power
    ? (subject === 'student') === (mode === 'attack')
    : !['block', 'partial', 'evade', 'counter', 'counterFlip', 'reserve'].includes(mode)
  const cardId =
    power || mode === 'return'
      ? 'BA01'
      : mode === 'guard'
        ? 'BA02'
        : mode === 'multi'
          ? 'PE04'
          : mode === 'all'
            ? 'SC02'
            : mode
  if (mode === 'death') {
    if (subject === 'student') s.student.hp = 1
    else {
      e.hp = subject === 'candy' ? 9 : 1
      e.block = 0
    }
  }
  if (subject === 'scooter') {
    e.intent = 'rush'
    e.index = 1
  }
  if (mode === 'evade') s.student.dodge = 1
  if (mode === 'block') s.student.block = 8
  if (mode === 'partial') s.student.block = 5
  if (mode === 'counter' || mode === 'counterFlip') {
    s.student.block = 8
    s.student.counter = { uid: 'c04', amount: 10 }
    if (mode === 'counterFlip') {
      e.intent = 'flip'
      e.index = 2
    }
  }
  if (mode === 'reserve') {
    s.student.block = 11
    s.student.reserve = { uid: 'c05', target: 'e1', cap: 8 }
  }
  if (mode === 'return') {
    e.note = 8
    e.index = 1
    e.intent = 'return'
    s.turn = 2
  }
  if (mode === 'EN03') s.student.block = 17
  if (mode === 'TE02') s.student.parts = 2
  if (mode === 'PE03') {
    s.student.hp = 40
    s.student.primed = true
  }
  const uid = s.hand[0]
  if (outgoing) s.cards[uid] = { id: cardId }
  if (subject === 'piece' && mode === 'hit') s.cards[uid] = { id: 'PE01' }
  const cmd: Command = outgoing
    ? {
        kind: 'PLAY',
        uid,
        rev: s.rev,
        ...(mode === 'all' || mode === 'guard' ? {} : { target: e.instanceId }),
        ...(mode === 'EN06' ? { mode: 'convert' } : {}),
        ...(mode === 'TE02' ? { spend: 2 } : {}),
      }
    : { kind: 'END_TURN', rev: s.rev }
  const result = applyCommand(s, cmd)
  if (!result.ok) throw new Error(result.error)
  return { before: s, after: result.state, events: result.events }
}

const host = document.querySelector('main')!
const root = createRoot(host)
type Panel = { actor: ActorKind; action: TestAction; tag: string; time: number; gray?: boolean }
function display(title: string, subtitle: string, panels: Panel[], live = false) {
  const hero = new URLSearchParams(location.search).get('hero') === 'girl' ? 'girl' : 'boy'
  const rows = panels.map((p) => ({ ...p, ...sample(p.actor, p.action) }))
  flushSync(() =>
    root.render(
      <HeroProvider
        prefs={{ ...defaultAudio, speed: 1, reduced: false, shake: true, hero }}
        change={() => {}}
      >
        <h1>
          {title}
          <span>{subtitle}</span>
        </h1>
        {rows.map(({ before, tag, time, gray, action }, i) => (
          <article key={i} className={gray ? 'gray' : ''} data-action={action}>
            <header>
              {tag}
              <b>{live ? names[panels[i].actor] : time + ' ms'}</b>
            </header>
            <section>
              <div>
                <Actor id="student" kind="student" state={before} />
              </div>
              {before.enemies.map((e) => (
                <div key={e.instanceId}>
                  <Actor id={e.instanceId} kind={e.id} state={before} />
                </div>
              ))}
            </section>
          </article>
        ))}
      </HeroProvider>,
    ),
  )
  const stages = host.querySelectorAll('section')
  return rows.map((p, i) => ({ ...p, stage: stages[i] }))
}

const sheet = new URLSearchParams(location.search).get('sheet') ?? 'student'
const panels: Panel[] = []
const materials = {
  EN03: '영어 · 본문 해석',
  TE02: '기술 · 급조한 투석기',
  SC01: '과학 · 핵분열',
  PE03: '체육 · 강 스파이크',
}
const contacts = {
  BA01: '펜 찌르기',
  BA03: '필통 후려치기',
  block: '완전 방어',
  evade: '회피',
  multi: '매트 착지 · 다단',
  all: '화산 모형 발표 · 전체',
}
let title: string
if (
  [
    'cards',
    'boards',
    'glints',
    'basics',
    'vitals',
    'links',
    'exams',
    'answers',
    'stand',
    'probe',
    'perf',
    'phone',
  ].includes(sheet)
) {
  motionB(root, host, sheet)
} else if (sheet === 'english') {
  const titles = ['주어 찾기', '목적어 자리 바꾸기', '빈칸 추론', '시험 범위 밖 숙어']
  root.render(
    <>
      <h1>
        대송 등반 · 영어 수업<span>v0.2-B</span>
      </h1>
      {titles.map((name, i) => (
        <article key={name}>
          <header>
            {name}
            <b>EN0{i + 5}</b>
          </header>
          <div className="artwork">
            <CardArt id={'EN0' + (i + 5)} />
          </div>
        </article>
      ))}
    </>,
  )
} else if (sheet === 'reactions') {
  host.className = 'wide'
  const rows = display('대송 등반 · 시험과 반격', 'v0.2-B  /  1×', [
    { actor: 'teacher', action: 'guard', tag: '교과서 방어', time: 155 },
    { actor: 'teacher', action: 'block', tag: '예문 · 기록 8', time: 145 },
    { actor: 'teacher', action: 'counter', tag: '빈칸 추론 · 반격', time: 315 },
    { actor: 'teacher', action: 'reserve', tag: '시험 범위 밖 숙어 · 예약', time: 375 },
    { actor: 'teacher', action: 'return', tag: '고쳐쓰기 · 노트에서 반환', time: 310 },
    { actor: 'teacher', action: 'return', tag: '고쳐쓰기 · 별도 타격', time: 370 },
    { actor: 'teacher', action: 'partial', tag: '부분 방어', time: 160 },
    { actor: 'textbook', action: 'counterFlip', tag: '반격 직후 두 번째 타격', time: 610 },
  ])
  for (const { stage, before, events, time } of rows) {
    const timeline = scene(stage, before, events, (s) => {
      stage.dataset.hp = String(s.student.hp)
      stage.dataset.enemy = String(s.enemies[0].hp)
      stage.dataset.note = String(s.enemies[0].note)
    })
    timeline.render(time, opts)
  }
} else if (sheet === 'coordinates') {
  host.className = 'wide'
  const panels: Panel[] = [
    { actor: 'textbook', action: 'all', tag: '광역', time: 105 },
    { actor: 'textbook', action: 'multi', tag: '다단', time: 195 },
    { actor: 'textbook', action: 'SC01', tag: '강타', time: 190 },
    { actor: 'teacher', action: 'return', tag: '반환', time: 345 },
    { actor: 'teacher', action: 'counter', tag: '반격', time: 345 },
    { actor: 'teacher', action: 'reserve', tag: '예약', time: 345 },
  ]
  const rows = display('대송 등반 · 접점 위치', '좌표 대조', panels)
  const shots = rows.map(({ stage, before, events }) => {
    const hp: number[] = []
    const shot = scene(stage, before, events, (state) => hp.push(state.enemies[0].hp))
    return { stage, shot, hp }
  })
  Object.assign(window, {
    async replayReaction(index: number, speed: 0 | 1 | 2, reduced: boolean, skip: boolean) {
      shots[index].shot.dispose()
      const { before, after, events, stage } = rows[index]
      let display = before
      let completions = 0
      const sequence = animateBattle(stage, before, after, events, { speed, reduced, shake: true }, (s) => {
        display = s
        if (s === after) completions++
      })
      if (skip) sequence.skip()
      await sequence.done
      sequence.skip()
      return {
        expected: JSON.stringify(after) === JSON.stringify(display),
        completions,
        layers: stage.querySelectorAll('svg[data-effects]').length,
      }
    },
    checkPose(index: number, time: number, mirror = false, reduced = false) {
      const { stage, shot, hp } = shots[index]
      for (const node of stage.querySelectorAll<HTMLElement>('div'))
        node.style.transform = mirror ? 'scaleX(-1)' : ''
      shot.render(time, { ...opts, reduced })
      const svg = stage.querySelector('svg[data-effects]')!
      const points = stage.querySelectorAll<SVGCircleElement>('[data-actor^="e"] [data-anchor="hurt"]')
      const errors = Array.from(points, (marker) => {
        const id = marker.closest('svg')!.dataset.actor
        const flash = svg.querySelector<SVGGraphicsElement>(`[data-contact="${id}"]`)
        if (!flash) return null
        const origin = new DOMPoint(marker.cx.baseVal.value, marker.cy.baseVal.value).matrixTransform(
          marker.getScreenCTM()!,
        )
        const contact = new DOMPoint().matrixTransform(flash.getScreenCTM()!)
        return Math.hypot(origin.x - contact.x, origin.y - contact.y)
      })
      const parts = Array.from(
        stage.querySelectorAll('[data-actor="student"] :is([data-sprite],[data-shadow])'),
      ).map((n) => n.getAttribute('transform'))
      return { errors, hp, parts, count: svg.querySelectorAll('[data-material]').length }
    },
  })
} else if (sheet === 'film') {
  host.className = 'wide film'
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const show = (action: Pose) =>
    display(
      '대송 등반 · 전투 동작',
      'v0.2-B    /    1×',
      [
        ...actors.map((actor) => ({ actor, action, tag: poses[action], time: 0 })),
        {
          actor: 'teacher',
          action: action === 'attack' ? 'counter' : action === 'hit' ? 'reserve' : 'return',
          tag: action === 'attack' ? '반격' : action === 'hit' ? '예약' : '기록 반환',
          time: 0,
        },
      ],
      true,
    )
  show('attack')
  Object.assign(window, {
    async roll() {
      for (const action of ['attack', 'hit', 'death'] as const) {
        const rows = show(action)
        await sleep(510)
        for (const row of rows) {
          await animateBattle(row.stage, row.before, row.after, row.events, opts, () => {}).done
          await sleep(150)
        }
        await sleep(430)
      }
    },
  })
} else {
  if (sheet === 'pencil') {
    title = '연필 내려긋기'
    for (const time of [0, 55, 105, 174, 207, 239])
      panels.push({ actor: 'student', action: 'attack', tag: '연필', time })
    for (const action of ['BA03', 'guard', 'block', 'hit', 'death'] as const)
      panels.push({ actor: 'student', action, tag: action, time: action === 'death' ? 350 : 105 })
  } else if (sheet === 'materials' || sheet === 'contacts') {
    title = sheet === 'materials' ? '과목별 궤적과 재질' : '접점과 타격 판정'
    host.className = 'wide'
    const effects = sheet === 'materials' ? materials : contacts
    for (const [mode, tag] of Object.entries(effects)) {
      const action = mode as TestAction
      const time = mode === 'multi' ? 238 : mode === 'PE03' || mode === 'SC01' ? 208 : 123
      panels.push({ actor: 'textbook', action, tag, time })
      if (sheet === 'materials') panels.push({ actor: 'textbook', action, tag, time, gray: true })
    }
  } else {
    const actor = sheet as ActorKind
    title = names[actor]
    for (const action of ['attack', 'hit', 'death'] as const) {
      const times =
        action === 'attack'
          ? actor === 'scooter' || actor === 'taxi'
            ? [0, 90, 190, 519]
            : [0, 55, 105, 239]
          : action === 'hit'
            ? [0, 105, 150, 239]
            : [0, 150, 360, 544]
      const claim = actor === 'paper' && action === 'attack' ? 180 : 0
      times.forEach((time) => panels.push({ actor, action, tag: poses[action], time: time + claim }))
    }
  }
  for (const { stage, before, events, time } of display(
    '대송 등반 · ' + title,
    Object.hasOwn(regularEnemies, sheet) ? 'v0.2-C    /    1×' : 'v0.2-B    /    1×',
    panels,
  )) {
    scene(stage, before, events, () => {}).render(time, opts)
  }
}
host.dataset.ready = 'true'
