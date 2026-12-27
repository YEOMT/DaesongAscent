import { Classroom } from '../src/ui/Classroom'
import { flushSync } from 'react-dom'
import type { Root } from 'react-dom/client'
import {
  applyCommand,
  cardsB,
  createRunBattle,
  plan,
  runRulesetB,
  type CombatState,
  type Command,
} from '../src/core'
import { Actor, animateBattle } from '../src/presentation'
import { scene } from '../src/presentation/scene'
import { storyboard, type Cue } from '../src/presentation/timeline'
import { CardArt, SubjectArt } from '../src/ui/CardArt'

type Subject = keyof typeof names
const subjects: Subject[] = ['EN', 'SC', 'TE', 'PE']
const names = { EN: '영어', SC: '과학', TE: '기술', PE: '체육' }
const opts = { speed: 1 as const, shake: true, reduced: false }
const defaultSet = ['BA03', 'BA01', 'BA02', 'BA01', 'BA02']
function make(encounter: 'BOOK' | 'EXAM' | 'NOISE' | 'BROADCAST', subject: Subject = 'EN', ids = defaultSet) {
  return createRunBattle({
    seed: 0,
    hp: 80,
    subject,
    encounter,
    ruleset: runRulesetB,
    period: encounter === 'EXAM' ? 20 : encounter === 'BOOK' ? 1 : 7,
    deck: ids.map((id, i) => ({ uid: 'q' + i, id, upgrade: 0 })),
  })
}
function step(s: CombatState, id: string, target = 'e1') {
  const card = cardsB[id]
  const cmd: Command =
    id === 'end'
      ? { kind: 'END_TURN', rev: s.rev }
      : {
          kind: 'PLAY',
          rev: s.rev,
          uid: s.hand.find((u) => s.cards[u].id === id)!,
          ...(card.target === 'one' ? { target } : {}),
        }
  const r = applyCommand(s, cmd)
  if (!r.ok) throw Error(id + ' / ' + r.error)
  return { before: s, after: r.state, events: r.events }
}
type Sample = ReturnType<typeof step>
function combo(s: CombatState, ids: string[], target = 'e1') {
  return ids.map((id) => {
    const res = step(s, id, target)
    s = res.after
    return res
  })
}
function exam(subject: Subject, pass: boolean) {
  const s = make('EXAM', subject)
  const second = combo(s, ['BA02', 'end'])[1].after
  const ids =
    subject === 'EN'
      ? pass
        ? ['BA02', 'BA01']
        : ['BA01', 'BA02']
      : subject === 'SC'
        ? pass
          ? ['BA03', 'BA01']
          : ['BA01', 'BA01']
        : subject === 'TE'
          ? pass
            ? ['BA01', 'BA03']
            : []
          : pass
            ? ['BA02', 'BA02']
            : ['BA02']
  const r = combo(second, [...ids, 'end'], subject === 'TE' ? 'e2' : 'e1')
  const after = r.at(-1)!.after
  const next = plan(after, after.enemies[0])
  return {
    second,
    played: r[ids.length - 1],
    result: r.at(-1)!,
    end: step(after, 'end'),
    damage: next.hits[0] ?? 0,
    ids,
  }
}
function contact(block: number, evade = 0, pair = false) {
  const s = make(pair ? 'NOISE' : 'BOOK')
  s.student.block = block
  s.student.dodge = evade
  if (pair) {
    s.enemies[0].intent = 'burst'
    s.enemies[0].index = 1
  }
  return step(s, 'end')
}
function elite(block: number, counter = false) {
  const s = make('BROADCAST')
  s.student.block = block
  Object.assign(s.enemies[0], { intent: 'rush', index: 1, hp: counter ? 6 : 52 })
  Object.assign(s.enemies[1], { intent: 'echo', linked: 'e1' })
  if (counter) s.student.counter = { uid: 'q2', amount: 10 }
  return step(s, 'end')
}
const frames = (s: Sample) => storyboard(s.before, s.events)
type Panel = { data: Sample; time: number; tag: string; detail?: string }
const row = (data: Sample, time: number, tag: string, detail?: string) => ({ data, time, tag, detail })
function stills(sheet: string) {
  const turn = combo(make('BOOK'), ['BA03', 'BA01', 'BA02', 'end'])
  switch (sheet) {
    case 'vitals':
      return [
        row(contact(8), 137, '방어 8 · 잔량 1'),
        row(contact(7), 192, '방어 7 · 전부 소모'),
        row(contact(5), 137, '방어 5 · 부분 차단'),
        row(contact(0), 137, '방어 0 · 직격'),
        row(contact(8, 1), 137, '회피 1 · 방어 8 보존'),
        row(contact(8, 0, true), 134, '이중 울림 · 첫째 타격'),
        row(contact(8, 0, true), 227, '이중 울림 · 둘째 타격'),
        row(eligible('chair'), 140, '복귀 의자 · 발사 전'),
      ]
    case 'links':
      return [
        row(elite(20), 89, '돌진 준비 · 방어 20'),
        row(elite(20), 212, '원본 완전 차단 · 복제 취소'),
        row(elite(19), 232, '방어 19 · 체력 1 손실'),
        row(elite(19), 648, '연결 유지 · 복제 10'),
        row(elite(20, true), 658, '반격 · 킥보드 퇴장'),
        row(eligible('launcher'), 348, '고무줄 발사대'),
      ]
    case 'exams':
      return subjects.flatMap((subject) =>
        [true, false].map((pass) => {
          const { result, end, damage, ids } = exam(subject, pass)
          const cut = frames(end).cuts[0]
          return row(
            end,
            damage ? cut.impact + 36 : 0,
            names[subject] + ' · ' + (pass ? '대응' : '대조'),
            (ids.map((id) => cardsB[id].name).join(' → ') || '대기') +
              '  /  ' +
              (damage || '취소') +
              '  ·  ' +
              result.after.turn +
              '턴',
          )
        }),
      )
    case 'answers':
      return subjects.flatMap((subject) => {
        const { second, played, result } = exam(subject, true)
        const real = subject === 'PE' ? result : played
        const cut = frames(real).cuts.at(-1)!
        return [
          row(step(second, 'end'), 0, names[subject] + ' · 준비'),
          row(
            real,
            cut.start + cut.impact + 18,
            names[subject] +
              ' · ' +
              { EN: '반환', SC: '비커 냉각', TE: '파괴 후 추가타', PE: '약한 착지 준비' }[subject],
          ),
        ]
      })
    case 'stand': {
      const s = make('EXAM', 'TE')
      const start = step(s, 'end')
      const damaged = step(start.after, 'BA01', 'e2')
      const broken = step(damaged.after, 'BA03', 'e2')
      return [
        row(start, 142, '버팀대 전개'),
        row(damaged, 0, '설치 · 내구 11'),
        row(broken, 0, '펜 직후 · 내구 4'),
        row(broken, 350, '파괴'),
        row(broken, 675, '본체에 8'),
      ]
    }
    default:
      return turn.flatMap((data, i) =>
        [55, 105, 178, 239].map((time, index) =>
          row(
            data,
            time,
            ['필통', '펜', '교과서', '버팀'][i] + ' · ' + ['준비', '접촉', '반동', '회복'][index],
          ),
        ),
      )
  }
}
function eligible(cause: 'chair' | 'launcher') {
  const s = make('BOOK', 'TE', [...defaultSet, cause === 'chair' ? 'TE06' : 'TE08'])
  if (cause === 'chair') s.student.chair = { uid: 'q5', amount: 12, stages: 2 }
  else {
    s.student.block = 8
    s.student.launcher = { uid: 'q5', amount: 18 }
  }
  return step(s, 'end')
}

function Stage({ state: s }: { state: CombatState }) {
  return (
    <section>
      <div>
        <Actor id="student" kind="student" state={s} />
      </div>
      {s.enemies.map((e) => (
        <div key={e.instanceId}>
          <Actor id={e.instanceId} kind={e.id} state={s} />
        </div>
      ))}
    </section>
  )
}
function renderPanels(root: Root, host: HTMLElement, sheet: string) {
  const titles: Record<string, string> = {
    basics: '같은 학생, 다른 도구',
    vitals: '버팀과 체력 손실',
    links: '방송 사고와 장치',
    answers: '두 번째 행동의 조건',
    exams: '같은 손, 다른 강공',
    stand: '기술 시험 · 지지대',
  }
  const rows: Panel[] = stills(sheet)
  host.className = sheet === 'basics' ? 'basics' : 'wide'
  flushSync(() =>
    root.render(
      <>
        <h1>
          {titles[sheet]}
          <span>v0.2-B / 1×</span>
        </h1>
        {rows.map(({ data, time, tag, detail }, i) => (
          <article key={i}>
            <header>
              {tag}
              <b>{time} ms</b>
            </header>
            <Stage state={frames(data).frames.findLast(([at]) => at <= time)?.[1] ?? data.before} />
            {detail && <footer>{detail}</footer>}
          </article>
        ))}
      </>,
    ),
  )
  const stages = host.querySelectorAll('section')
  for (const [i, r] of rows.entries()) {
    const { before, events } = r.data,
      stage = stages[i]
    const sequence = scene(stage, before, events, (s) => {
      stage.dataset.hp = String(s.student.hp)
      stage.dataset.block = String(s.student.block)
    })
    sequence.render(r.time, opts)
  }
}
function drawCards(root: Root, host: HTMLElement, sheet: string) {
  host.className = 'catalog'
  const upgraded = sheet === 'glints'
  flushSync(() =>
    root.render(
      <>
        <h1>
          대송 등반 · {upgraded ? '강화 재질' : '원화 35장'}
          <span>v0.2-B</span>
        </h1>
        {Object.values(cardsB).map((card) => (
          <article key={card.id} data-subject={card.id.slice(0, 2)}>
            <header>
              {card.name}
              <b>{card.id}</b>
            </header>
            <div className="artwork">
              <CardArt id={card.id} upgrade={upgraded ? 1 : 0} />
            </div>
          </article>
        ))}
        {subjects.map((subject) => (
          <article key={subject} data-subject={subject}>
            <header>
              {names[subject]} <b>세 장 중 한 장</b>
            </header>
            <div className="artwork">
              <SubjectArt subject={subject} />
            </div>
          </article>
        ))}
      </>,
    ),
  )
}

function install(root: Root, host: HTMLElement, sheet: string) {
  const stageOf = (s: CombatState, caption: string, speed: number) => {
    const visible = s.enemies
      .map((e) => (e.intent ? plan(s, e).hits : []))
      .flat()
      .join(' + ')
    flushSync(() =>
      root.render(
        <article>
          <header>
            {caption}
            <b>{speed}×</b>
          </header>
          <Stage state={s} />
          <footer>
            <span>
              학생 {s.student.hp} · 방어 {s.student.block}
            </span>
            <b>{visible}</b>
            <span>{s.enemies.map((e) => e.hp).join(' / ')}</span>
          </footer>
        </article>,
      ),
    )
    return host.querySelector('section')!
  }
  host.className = 'proof-film'
  const turn = combo(make('BOOK'), ['BA03', 'BA01', 'BA02', 'end'])
  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
  stageOf(sheet === 'perf' ? elite(20).before : turn[0].before, '수업 준비', 1)
  Object.assign(window, {
    async motionFilm(speed: 1 | 2) {
      for (const [i, r] of [...turn, elite(20)].entries()) {
        const caption = [
          '필통 후려치기',
          '펜 찌르기',
          '교과서 방어',
          '강제 독해 · 완전 차단',
          '방송 사고 · 연결 취소',
        ][i]
        const stage = stageOf(r.before, caption, speed)
        await sleep(480)
        await animateBattle(stage, r.before, r.after, r.events, { ...opts, speed }, (s) =>
          stageOf(s, caption, speed),
        ).done
        await sleep(470)
      }
    },
    contactProbe() {
      return [
        contact(8),
        contact(7),
        contact(5),
        contact(0),
        contact(8, 1),
        contact(8, 0, true),
        contact(6, 1, true),
        elite(20),
        elite(19),
        elite(20, true),
        eligible('chair'),
        eligible('launcher'),
        ...turn,
      ].map(({ before, events, after }) => {
        const stage = stageOf(before, '검증', 1)
        let state = before
        const heard: Cue[] = []
        const timeline = scene(
          stage,
          before,
          events,
          (s) => {
            state = s
          },
          (cue) => heard.push(cue),
        )
        const results = []
        const { cues } = storyboard(before, events)
        const times = cues
          .filter((cue) => ['guard.full', 'guard.partial', 'evade', 'hit.hp', 'guard.gain'].includes(cue.key))
          .map((c) => c.at)
        for (const time of times) {
          timeline.render(time - 1, opts)
          const previous = { hp: state.student.hp, block: state.student.block, count: heard.length }
          timeline.render(time, opts)
          const firstCount = heard.length
          timeline.render(time, opts)
          timeline.render(time + 1, opts)
          const player = stage.querySelector<SVGSVGElement>('[data-actor=student]')!
          const shield = stage.querySelector('[data-verdict]')?.getAttribute('data-verdict')
          results.push({
            previous,
            hp: state.student.hp,
            block: state.student.block,
            count: heard.length,
            firstCount,
            pose: player.dataset.pose,
            expression: player.dataset.expression,
            shield,
            flash: !!player.querySelector('[style*="brightness"]'),
            shake: player.style.translate,
          })
        }
        timeline.render(timeline.duration, opts)
        timeline.dispose()
        return { results, heard, expected: cues, after: after.student.hp, events: events.map((e) => e.type) }
      })
    },
    async profile() {
      const data = elite(19)
      const stage = stageOf(data.before, '방송 사고', 2)
      const layers = () => stage.querySelectorAll('svg[data-effects],svg[data-effects] *').length
      const initial = layers(),
        delays: number[] = []
      let last = performance.now(),
        handle: number,
        peak = 0
      function collect(now: number) {
        if (now > last) delays.push(now - last)
        last = now
        peak = Math.max(peak, layers())
        handle = requestAnimationFrame(collect)
      }
      handle = requestAnimationFrame(collect)
      let residue = 0
      for (let i = 0; i < 30; i++) {
        await animateBattle(stage, data.before, data.after, data.events, { ...opts, speed: 2 }, () => {}).done
        residue += layers()
      }
      cancelAnimationFrame(handle)
      const sorted = delays.sort((a, b) => a - b)
      return {
        runs: 30,
        initial,
        peak,
        final: layers(),
        residue,
        frames: delays.length,
        medianMs: sorted[Math.floor(sorted.length * 0.5)],
        p95Ms: sorted[Math.floor(sorted.length * 0.95)],
        maxMs: sorted.at(-1),
      }
    },
  })
}
function drawBoard(root: Root, host: HTMLElement) {
  const rows = [18, 6, 0, undefined].map((landing, i) => {
    const s = make('EXAM', 'PE')
    s.turn = [6, 9, 3, 5][i]
    s.enemies[0].intent = landing === undefined ? 'spike' : 'land'
    s.enemies[0].landing = landing
    return s
  })
  host.className = 'boards'
  flushSync(() =>
    root.render(
      <>
        <h1>
          체육 시험 · 착지와 시간 경고<span>v0.2-B</span>
        </h1>
        {rows.map((s, i) => (
          <article key={i}>
            <header>
              {['강한 착지', '약한 착지', '착지 취소', '스파이크 전'][i]}
              <b>{s.turn}턴</b>
            </header>
            <Classroom state={s} />
          </article>
        ))}
      </>,
    ),
  )
}
export function motionB(root: Root, host: HTMLElement, sheet: string) {
  if (sheet === 'boards') drawBoard(root, host)
  else if (sheet === 'cards' || sheet === 'glints') drawCards(root, host, sheet)
  else if (
    sheet === 'vitals' ||
    sheet === 'links' ||
    sheet === 'exams' ||
    sheet === 'answers' ||
    sheet === 'stand' ||
    sheet === 'basics'
  )
    renderPanels(root, host, sheet)
  else install(root, host, sheet)
}
